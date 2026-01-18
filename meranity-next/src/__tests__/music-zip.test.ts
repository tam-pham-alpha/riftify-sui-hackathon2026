import { describe, it, expect, vi, beforeEach } from "vitest";
import JSZip from "jszip";
import {
  createMusicZip,
  extractMusicZip,
  createAudioBlobUrl,
  createThumbnailBlobUrl,
  type MusicMetadata,
} from "@/lib/music";

// ============================================================================
// Mock File helper
// ============================================================================

function createMockFile(
  content: string | Uint8Array,
  name: string,
  type: string
): File {
  const data = typeof content === "string" ? new TextEncoder().encode(content) : content;
  const blob = new Blob([data], { type });

  // Create a File-like object with arrayBuffer support
  const file = new File([blob], name, { type });

  // In jsdom, File.arrayBuffer might not work correctly, so we override it
  Object.defineProperty(file, "arrayBuffer", {
    value: async () => data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
  });

  return file;
}

// ============================================================================
// createMusicZip Tests
// ============================================================================

describe("createMusicZip", () => {
  it("should create a valid ZIP with audio and metadata", async () => {
    const audioContent = new Uint8Array([0x49, 0x44, 0x33]); // ID3 header start
    const audioFile = createMockFile(audioContent, "test_song.mp3", "audio/mpeg");

    const metadata = {
      title: "Test Song",
      artist: "Test Artist",
      album: "Test Album",
      genre: "Electronic",
      releaseYear: 2024,
      duration: 180,
      description: "Test description",
      summary: "Test summary",
      tags: ["mood:chill", "album:Test Album"],
    };

    const zipData = await createMusicZip(audioFile, metadata);

    // Verify it's a valid ZIP
    expect(zipData).toBeInstanceOf(Uint8Array);
    expect(zipData.length).toBeGreaterThan(0);

    // Extract and verify contents
    const zip = await JSZip.loadAsync(zipData);

    // Check metadata.json exists
    const metadataFile = zip.file("metadata.json");
    expect(metadataFile).not.toBeNull();

    const metadataJson = await metadataFile!.async("string");
    const parsedMetadata = JSON.parse(metadataJson) as MusicMetadata;

    expect(parsedMetadata.contentType).toBe("music");
    expect(parsedMetadata.title).toBe("Test Song");
    expect(parsedMetadata.artist).toBe("Test Artist");
    expect(parsedMetadata.album).toBe("Test Album");
    expect(parsedMetadata.tags).toContain("mood:chill");
    expect(parsedMetadata.audioFileName).toBe("test_song.mp3");
    expect(parsedMetadata.version).toBe(1);

    // Check audio file exists
    const audioInZip = zip.file("test_song.mp3");
    expect(audioInZip).not.toBeNull();
  });

  it("should sanitize filenames with spaces", async () => {
    const audioFile = createMockFile(
      new Uint8Array([0x00]),
      "my song file.mp3",
      "audio/mpeg"
    );

    const metadata = {
      title: "Test",
      artist: "Artist",
    };

    const zipData = await createMusicZip(audioFile, metadata);
    const zip = await JSZip.loadAsync(zipData);

    // Should have underscores instead of spaces
    const audioInZip = zip.file("my_song_file.mp3");
    expect(audioInZip).not.toBeNull();

    const metadataFile = zip.file("metadata.json");
    const metadataJson = await metadataFile!.async("string");
    const parsedMetadata = JSON.parse(metadataJson);
    expect(parsedMetadata.audioFileName).toBe("my_song_file.mp3");
  });

  it("should include thumbnail when provided", async () => {
    const audioFile = createMockFile(new Uint8Array([0x00]), "song.mp3", "audio/mpeg");
    const thumbnailFile = createMockFile(
      new Uint8Array([0xFF, 0xD8, 0xFF]), // JPEG magic bytes
      "cover.jpg",
      "image/jpeg"
    );

    const metadata = {
      title: "Test",
      artist: "Artist",
    };

    const zipData = await createMusicZip(audioFile, metadata, thumbnailFile);
    const zip = await JSZip.loadAsync(zipData);

    // Check thumbnail exists with prefix
    const thumbnailInZip = zip.file("thumbnail_cover.jpg");
    expect(thumbnailInZip).not.toBeNull();

    // Check metadata reflects thumbnail
    const metadataFile = zip.file("metadata.json");
    const metadataJson = await metadataFile!.async("string");
    const parsedMetadata = JSON.parse(metadataJson);
    expect(parsedMetadata.hasThumbnail).toBe(true);
    expect(parsedMetadata.thumbnailFileName).toBe("thumbnail_cover.jpg");
  });

  it("should set hasThumbnail to false when no thumbnail", async () => {
    const audioFile = createMockFile(new Uint8Array([0x00]), "song.mp3", "audio/mpeg");

    const metadata = {
      title: "Test",
      artist: "Artist",
    };

    const zipData = await createMusicZip(audioFile, metadata);
    const zip = await JSZip.loadAsync(zipData);

    const metadataFile = zip.file("metadata.json");
    const metadataJson = await metadataFile!.async("string");
    const parsedMetadata = JSON.parse(metadataJson);
    expect(parsedMetadata.hasThumbnail).toBe(false);
    expect(parsedMetadata.thumbnailFileName).toBeUndefined();
  });

  it("should record correct file size", async () => {
    const audioContent = new Uint8Array(1024); // 1KB
    const audioFile = createMockFile(audioContent, "song.mp3", "audio/mpeg");

    const metadata = {
      title: "Test",
      artist: "Artist",
    };

    const zipData = await createMusicZip(audioFile, metadata);
    const zip = await JSZip.loadAsync(zipData);

    const metadataFile = zip.file("metadata.json");
    const metadataJson = await metadataFile!.async("string");
    const parsedMetadata = JSON.parse(metadataJson);
    expect(parsedMetadata.audioFileSize).toBe(1024);
  });

  it("should record correct file type", async () => {
    const audioFile = createMockFile(new Uint8Array([0x00]), "song.wav", "audio/wav");

    const metadata = {
      title: "Test",
      artist: "Artist",
    };

    const zipData = await createMusicZip(audioFile, metadata);
    const zip = await JSZip.loadAsync(zipData);

    const metadataFile = zip.file("metadata.json");
    const metadataJson = await metadataFile!.async("string");
    const parsedMetadata = JSON.parse(metadataJson);
    expect(parsedMetadata.audioFileType).toBe("audio/wav");
  });
});

// ============================================================================
// extractMusicZip Tests
// ============================================================================

describe("extractMusicZip", () => {
  it("should extract audio and metadata from valid ZIP", async () => {
    // First create a valid ZIP
    const audioContent = new Uint8Array([0x49, 0x44, 0x33, 0x04]);
    const audioFile = createMockFile(audioContent, "test.mp3", "audio/mpeg");

    const metadata = {
      title: "Extract Test",
      artist: "Test Artist",
      album: "Test Album",
      tags: ["tag1", "tag2"],
    };

    const zipData = await createMusicZip(audioFile, metadata);

    // Now extract it
    const result = await extractMusicZip(zipData);

    expect(result.metadata.title).toBe("Extract Test");
    expect(result.metadata.artist).toBe("Test Artist");
    expect(result.metadata.album).toBe("Test Album");
    expect(result.metadata.tags).toContain("tag1");
    expect(result.audioData).toBeInstanceOf(Uint8Array);
    expect(result.audioData.length).toBe(audioContent.length);
  });

  it("should extract thumbnail when present", async () => {
    const audioFile = createMockFile(new Uint8Array([0x00]), "song.mp3", "audio/mpeg");
    const thumbnailContent = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0]);
    const thumbnailFile = createMockFile(thumbnailContent, "cover.jpg", "image/jpeg");

    const metadata = {
      title: "Test",
      artist: "Artist",
    };

    const zipData = await createMusicZip(audioFile, metadata, thumbnailFile);
    const result = await extractMusicZip(zipData);

    expect(result.thumbnailData).toBeInstanceOf(Uint8Array);
    expect(result.thumbnailData!.length).toBe(thumbnailContent.length);
  });

  it("should return undefined thumbnailData when no thumbnail", async () => {
    const audioFile = createMockFile(new Uint8Array([0x00]), "song.mp3", "audio/mpeg");

    const metadata = {
      title: "Test",
      artist: "Artist",
    };

    const zipData = await createMusicZip(audioFile, metadata);
    const result = await extractMusicZip(zipData);

    expect(result.thumbnailData).toBeUndefined();
  });

  it("should throw error for invalid ZIP (missing metadata)", async () => {
    // Create a ZIP without metadata.json
    const zip = new JSZip();
    zip.file("song.mp3", new Uint8Array([0x00]));
    const invalidZipData = await zip.generateAsync({ type: "uint8array" });

    await expect(extractMusicZip(invalidZipData)).rejects.toThrow(
      "Invalid music zip: missing metadata.json"
    );
  });

  it("should throw error for invalid ZIP (missing audio file)", async () => {
    // Create a ZIP with metadata but wrong audio filename
    const zip = new JSZip();
    const metadata: MusicMetadata = {
      contentType: "music",
      title: "Test",
      artist: "Artist",
      audioFileName: "missing.mp3",
      audioFileSize: 0,
      audioFileType: "audio/mpeg",
      hasThumbnail: false,
      createdAt: Date.now(),
      version: 1,
    };
    zip.file("metadata.json", JSON.stringify(metadata));
    zip.file("wrong.mp3", new Uint8Array([0x00]));
    const invalidZipData = await zip.generateAsync({ type: "uint8array" });

    await expect(extractMusicZip(invalidZipData)).rejects.toThrow(
      "Invalid music zip: missing audio file missing.mp3"
    );
  });

  it("should round-trip complex metadata correctly", async () => {
    const audioFile = createMockFile(new Uint8Array([0x00]), "song.mp3", "audio/mpeg");

    const originalMetadata = {
      title: "Complex Track",
      artist: "Multi-word Artist Name",
      album: "Album (Deluxe Edition) [2024 Remaster]",
      genre: "Electronic/Dance",
      releaseYear: 2024,
      duration: 245,
      description: "A track with special chars: é, ñ, 中文",
      summary: "Summary with \"quotes\" and 'apostrophes'",
      tags: ["mood:chill", "vibe:night", "album:Album (Deluxe Edition) [2024 Remaster]"],
    };

    const zipData = await createMusicZip(audioFile, originalMetadata);
    const result = await extractMusicZip(zipData);

    expect(result.metadata.title).toBe(originalMetadata.title);
    expect(result.metadata.artist).toBe(originalMetadata.artist);
    expect(result.metadata.album).toBe(originalMetadata.album);
    expect(result.metadata.genre).toBe(originalMetadata.genre);
    expect(result.metadata.releaseYear).toBe(originalMetadata.releaseYear);
    expect(result.metadata.duration).toBe(originalMetadata.duration);
    expect(result.metadata.description).toBe(originalMetadata.description);
    expect(result.metadata.summary).toBe(originalMetadata.summary);
    expect(result.metadata.tags).toEqual(originalMetadata.tags);
  });
});

// ============================================================================
// Blob URL Tests
// ============================================================================

describe("createAudioBlobUrl", () => {
  it("should create a valid blob URL for audio", () => {
    const audioData = new Uint8Array([0x49, 0x44, 0x33]);

    // Mock URL.createObjectURL
    const mockUrl = "blob:http://localhost/test-audio";
    const createObjectURLMock = vi.spyOn(URL, "createObjectURL").mockReturnValue(mockUrl);

    const url = createAudioBlobUrl(audioData);

    expect(createObjectURLMock).toHaveBeenCalledWith(expect.any(Blob));
    expect(url).toBe(mockUrl);

    createObjectURLMock.mockRestore();
  });

  it("should create blob with correct MIME type", () => {
    const audioData = new Uint8Array([0x00]);
    let capturedBlob: Blob | null = null;

    const createObjectURLMock = vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
      capturedBlob = blob as Blob;
      return "blob:test";
    });

    createAudioBlobUrl(audioData, "audio/wav");

    expect(capturedBlob).not.toBeNull();
    expect(capturedBlob!.type).toBe("audio/wav");

    createObjectURLMock.mockRestore();
  });

  it("should default to audio/mpeg MIME type", () => {
    const audioData = new Uint8Array([0x00]);
    let capturedBlob: Blob | null = null;

    const createObjectURLMock = vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
      capturedBlob = blob as Blob;
      return "blob:test";
    });

    createAudioBlobUrl(audioData);

    expect(capturedBlob!.type).toBe("audio/mpeg");

    createObjectURLMock.mockRestore();
  });
});

describe("createThumbnailBlobUrl", () => {
  it("should create a valid blob URL for thumbnail", () => {
    const thumbnailData = new Uint8Array([0xFF, 0xD8, 0xFF]);

    const mockUrl = "blob:http://localhost/test-thumbnail";
    const createObjectURLMock = vi.spyOn(URL, "createObjectURL").mockReturnValue(mockUrl);

    const url = createThumbnailBlobUrl(thumbnailData);

    expect(createObjectURLMock).toHaveBeenCalledWith(expect.any(Blob));
    expect(url).toBe(mockUrl);

    createObjectURLMock.mockRestore();
  });

  it("should create blob with image/jpeg MIME type", () => {
    const thumbnailData = new Uint8Array([0x00]);
    let capturedBlob: Blob | null = null;

    const createObjectURLMock = vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
      capturedBlob = blob as Blob;
      return "blob:test";
    });

    createThumbnailBlobUrl(thumbnailData);

    expect(capturedBlob!.type).toBe("image/jpeg");

    createObjectURLMock.mockRestore();
  });
});
