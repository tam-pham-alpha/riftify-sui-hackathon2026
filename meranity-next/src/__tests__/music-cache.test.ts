import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import JSZip from "jszip";
import type { Music } from "@/lib/music";

// ============================================================================
// Note: These tests focus on the getMusicMetadata function's behavior.
// The localStorage caching is tested implicitly through the function's behavior.
// ============================================================================

describe("getMusicMetadata", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should fetch and return metadata from a valid music blob", async () => {
    // Create a mock ZIP response
    const zip = new JSZip();
    const metadata = {
      contentType: "music",
      title: "Test Song",
      artist: "Test Artist",
      album: "Test Album",
      audioFileName: "song.mp3",
      audioFileSize: 1024,
      audioFileType: "audio/mpeg",
      hasThumbnail: false,
      createdAt: Date.now(),
      version: 1,
      tags: ["mood:chill", "album:Test Album"],
    };
    zip.file("metadata.json", JSON.stringify(metadata));
    zip.file("song.mp3", new Uint8Array([0x00]));
    const zipData = await zip.generateAsync({ type: "uint8array" });

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: () => Promise.resolve(zipData.buffer),
    });
    global.fetch = mockFetch;

    const { getMusicMetadata } = await import("@/lib/music");

    const result = await getMusicMetadata("test-blob-id");

    expect(mockFetch).toHaveBeenCalledWith("/api/walrus/upload?blobId=test-blob-id");
    expect(result).not.toBeNull();
    expect(result?.title).toBe("Test Song");
    expect(result?.artist).toBe("Test Artist");
    expect(result?.album).toBe("Test Album");
    expect(result?.tags).toContain("mood:chill");
    expect(result?.contentType).toBe("music");
  });

  it("should return null for fetch errors", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      statusText: "Not Found",
    });
    global.fetch = mockFetch;

    const { getMusicMetadata } = await import("@/lib/music");

    const result = await getMusicMetadata("nonexistent-blob-id");

    expect(result).toBeNull();
  });

  it("should return null for invalid ZIP data", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: () => Promise.resolve(new Uint8Array([0x00, 0x01, 0x02]).buffer),
    });
    global.fetch = mockFetch;

    const { getMusicMetadata } = await import("@/lib/music");

    const result = await getMusicMetadata("invalid-zip-blob-id");

    expect(result).toBeNull();
  });

  it("should return null for non-music content type", async () => {
    const zip = new JSZip();
    const metadata = {
      contentType: "video", // Wrong content type
      title: "Not Music",
      videoFileName: "video.mp4",
    };
    zip.file("metadata.json", JSON.stringify(metadata));
    zip.file("video.mp4", new Uint8Array([0x00]));
    const zipData = await zip.generateAsync({ type: "uint8array" });

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: () => Promise.resolve(zipData.buffer),
    });
    global.fetch = mockFetch;

    const { getMusicMetadata } = await import("@/lib/music");

    const result = await getMusicMetadata("video-blob-id");

    expect(result).toBeNull();
  });

  it("should return null for ZIP missing metadata.json", async () => {
    const zip = new JSZip();
    zip.file("song.mp3", new Uint8Array([0x00]));
    const zipData = await zip.generateAsync({ type: "uint8array" });

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: () => Promise.resolve(zipData.buffer),
    });
    global.fetch = mockFetch;

    const { getMusicMetadata } = await import("@/lib/music");

    const result = await getMusicMetadata("no-metadata-blob-id");

    expect(result).toBeNull();
  });
});

// ============================================================================
// enrichMusicWithMetadata Tests
// ============================================================================

describe("enrichMusicWithMetadata", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should enrich music objects with metadata from blobs", async () => {
    const createZipWithMetadata = async (title: string, artist: string, tags: string[]) => {
      const zip = new JSZip();
      const metadata = {
        contentType: "music",
        title,
        artist,
        audioFileName: "song.mp3",
        audioFileSize: 1024,
        audioFileType: "audio/mpeg",
        hasThumbnail: false,
        createdAt: Date.now(),
        version: 1,
        tags,
        album: tags.find(t => t.startsWith("album:"))?.slice(6),
        genre: "Electronic",
        duration: 180,
      };
      zip.file("metadata.json", JSON.stringify(metadata));
      zip.file("song.mp3", new Uint8Array([0x00]));
      return zip.generateAsync({ type: "uint8array" });
    };

    const zip1 = await createZipWithMetadata("Song 1", "Artist 1", ["album:Album A", "mood:chill"]);
    const zip2 = await createZipWithMetadata("Song 2", "Artist 2", ["album:Album B", "mood:energetic"]);

    const mockFetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes("blob1")) {
        return Promise.resolve({
          ok: true,
          arrayBuffer: () => Promise.resolve(zip1.buffer),
        });
      }
      if (url.includes("blob2")) {
        return Promise.resolve({
          ok: true,
          arrayBuffer: () => Promise.resolve(zip2.buffer),
        });
      }
      return Promise.resolve({ ok: false });
    });
    global.fetch = mockFetch;

    const { enrichMusicWithMetadata } = await import("@/lib/music");

    const basicMusicList: Music[] = [
      {
        id: "music1",
        author: "0x123",
        title: "Basic Title 1",
        cid: "blob1",
        thumbnail: "",
        summary: "",
        created_at: Date.now(),
      },
      {
        id: "music2",
        author: "0x456",
        title: "Basic Title 2",
        cid: "blob2",
        thumbnail: "",
        summary: "",
        created_at: Date.now(),
      },
    ];

    const enriched = await enrichMusicWithMetadata(basicMusicList);

    expect(enriched).toHaveLength(2);

    // First track should be enriched
    expect(enriched[0].artist).toBe("Artist 1");
    expect(enriched[0].album).toBe("Album A");
    expect(enriched[0].genre).toBe("Electronic");
    expect(enriched[0].duration).toBe(180);
    expect(enriched[0].tags).toContain("mood:chill");

    // Second track should be enriched
    expect(enriched[1].artist).toBe("Artist 2");
    expect(enriched[1].album).toBe("Album B");
    expect(enriched[1].tags).toContain("mood:energetic");
  });

  it("should preserve original data when metadata fetch fails", async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: false });
    global.fetch = mockFetch;

    const { enrichMusicWithMetadata } = await import("@/lib/music");

    const basicMusicList: Music[] = [
      {
        id: "music1",
        author: "0x123",
        title: "Original Title",
        cid: "nonexistent-blob",
        thumbnail: "original-thumbnail",
        summary: "original-summary",
        created_at: 12345,
      },
    ];

    const enriched = await enrichMusicWithMetadata(basicMusicList);

    expect(enriched).toHaveLength(1);
    expect(enriched[0].title).toBe("Original Title");
    expect(enriched[0].thumbnail).toBe("original-thumbnail");
    expect(enriched[0].summary).toBe("original-summary");
    expect(enriched[0].created_at).toBe(12345);
    // These should remain undefined since fetch failed
    expect(enriched[0].artist).toBeUndefined();
    expect(enriched[0].album).toBeUndefined();
  });

  it("should handle mixed success and failure gracefully", async () => {
    const zip1 = new JSZip();
    const metadata1 = {
      contentType: "music",
      title: "Working Song",
      artist: "Working Artist",
      audioFileName: "song.mp3",
      audioFileSize: 1024,
      audioFileType: "audio/mpeg",
      hasThumbnail: false,
      createdAt: Date.now(),
      version: 1,
    };
    zip1.file("metadata.json", JSON.stringify(metadata1));
    zip1.file("song.mp3", new Uint8Array([0x00]));
    const zipData1 = await zip1.generateAsync({ type: "uint8array" });

    const mockFetch = vi.fn().mockImplementation((url: string) => {
      if (url.includes("working-blob")) {
        return Promise.resolve({
          ok: true,
          arrayBuffer: () => Promise.resolve(zipData1.buffer),
        });
      }
      return Promise.resolve({ ok: false });
    });
    global.fetch = mockFetch;

    const { enrichMusicWithMetadata } = await import("@/lib/music");

    const basicMusicList: Music[] = [
      {
        id: "music1",
        author: "0x123",
        title: "Will Be Enriched",
        cid: "working-blob",
        thumbnail: "",
        summary: "",
        created_at: Date.now(),
      },
      {
        id: "music2",
        author: "0x456",
        title: "Will Stay Original",
        cid: "broken-blob",
        thumbnail: "kept-thumbnail",
        summary: "kept-summary",
        created_at: 99999,
      },
    ];

    const enriched = await enrichMusicWithMetadata(basicMusicList);

    expect(enriched).toHaveLength(2);

    // First track should be enriched
    expect(enriched[0].artist).toBe("Working Artist");

    // Second track should keep original data
    expect(enriched[1].title).toBe("Will Stay Original");
    expect(enriched[1].thumbnail).toBe("kept-thumbnail");
    expect(enriched[1].artist).toBeUndefined();
  });
});
