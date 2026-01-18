import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  filterMusicByAlbum,
  filterMusicByTag,
  getUniqueAlbums,
  getUniqueTags,
  groupMusicByAlbum,
  type Music,
  type MusicMetadata,
} from "@/lib/music";

// ============================================================================
// Test Data
// ============================================================================

const mockMusicList: Music[] = [
  {
    id: "music1",
    author: "0x123",
    title: "Summer Breeze",
    cid: "blob1",
    thumbnail: "",
    summary: "",
    created_at: Date.now(),
    artist: "DJ Cool",
    album: "Summer Vibes",
    genre: "Electronic",
    duration: 180,
    tags: ["album:Summer Vibes", "mood:chill", "vibe:summer"],
  },
  {
    id: "music2",
    author: "0x123",
    title: "Night Drive",
    cid: "blob2",
    thumbnail: "",
    summary: "",
    created_at: Date.now(),
    artist: "DJ Cool",
    album: "Summer Vibes",
    genre: "Electronic",
    duration: 210,
    tags: ["album:Summer Vibes", "mood:energetic"],
  },
  {
    id: "music3",
    author: "0x123",
    title: "Winter Song",
    cid: "blob3",
    thumbnail: "",
    summary: "",
    created_at: Date.now(),
    artist: "DJ Cool",
    album: "Winter Collection",
    genre: "Ambient",
    duration: 240,
    tags: ["album:Winter Collection", "mood:chill", "vibe:winter"],
  },
  {
    id: "music4",
    author: "0x456",
    title: "Single Track",
    cid: "blob4",
    thumbnail: "",
    summary: "",
    created_at: Date.now(),
    artist: "Solo Artist",
    // No album - this is a single
    genre: "Pop",
    duration: 200,
    tags: ["mood:happy"],
  },
  {
    id: "music5",
    author: "0x456",
    title: "No Tags Track",
    cid: "blob5",
    thumbnail: "",
    summary: "",
    created_at: Date.now(),
    artist: "Mystery Artist",
    // No album, no tags
    genre: "Rock",
    duration: 180,
  },
];

// ============================================================================
// filterMusicByAlbum Tests
// ============================================================================

describe("filterMusicByAlbum", () => {
  it("should filter music by album name from tags", () => {
    const result = filterMusicByAlbum(mockMusicList, "Summer Vibes");

    expect(result).toHaveLength(2);
    expect(result[0].title).toBe("Summer Breeze");
    expect(result[1].title).toBe("Night Drive");
  });

  it("should filter music by album field directly", () => {
    // Test case-insensitive matching on album field
    const result = filterMusicByAlbum(mockMusicList, "winter collection");

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Winter Song");
  });

  it("should return empty array when album not found", () => {
    const result = filterMusicByAlbum(mockMusicList, "Non-existent Album");

    expect(result).toHaveLength(0);
  });

  it("should handle empty music list", () => {
    const result = filterMusicByAlbum([], "Summer Vibes");

    expect(result).toHaveLength(0);
  });

  it("should handle music without tags or album", () => {
    const musicWithoutAlbum: Music[] = [
      {
        id: "test1",
        author: "0x123",
        title: "Test Track",
        cid: "blob",
        thumbnail: "",
        summary: "",
        created_at: Date.now(),
        artist: "Test",
      },
    ];

    const result = filterMusicByAlbum(musicWithoutAlbum, "Any Album");
    expect(result).toHaveLength(0);
  });
});

// ============================================================================
// filterMusicByTag Tests
// ============================================================================

describe("filterMusicByTag", () => {
  it("should filter music by exact tag match", () => {
    const result = filterMusicByTag(mockMusicList, "mood:chill");

    expect(result).toHaveLength(2);
    expect(result.map(m => m.title)).toContain("Summer Breeze");
    expect(result.map(m => m.title)).toContain("Winter Song");
  });

  it("should filter music by vibe tag", () => {
    const result = filterMusicByTag(mockMusicList, "vibe:summer");

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Summer Breeze");
  });

  it("should return empty array when tag not found", () => {
    const result = filterMusicByTag(mockMusicList, "mood:sad");

    expect(result).toHaveLength(0);
  });

  it("should handle music without tags", () => {
    const result = filterMusicByTag(mockMusicList, "mood:happy");

    // Only music4 has mood:happy
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Single Track");
  });

  it("should not match partial tags", () => {
    const result = filterMusicByTag(mockMusicList, "mood:chi"); // partial "chill"

    expect(result).toHaveLength(0);
  });
});

// ============================================================================
// getUniqueAlbums Tests
// ============================================================================

describe("getUniqueAlbums", () => {
  it("should return unique album names from both album field and tags", () => {
    const result = getUniqueAlbums(mockMusicList);

    expect(result).toHaveLength(2);
    expect(result).toContain("Summer Vibes");
    expect(result).toContain("Winter Collection");
  });

  it("should return sorted album names", () => {
    const result = getUniqueAlbums(mockMusicList);

    // Should be alphabetically sorted
    expect(result[0]).toBe("Summer Vibes");
    expect(result[1]).toBe("Winter Collection");
  });

  it("should not duplicate albums that appear in both field and tag", () => {
    const result = getUniqueAlbums(mockMusicList);

    // Each album should appear only once even if in both album field and tags
    const summerVibesCount = result.filter(a => a === "Summer Vibes").length;
    expect(summerVibesCount).toBe(1);
  });

  it("should return empty array for music without albums", () => {
    const noAlbumMusic: Music[] = [
      {
        id: "test1",
        author: "0x123",
        title: "Test",
        cid: "blob",
        thumbnail: "",
        summary: "",
        created_at: Date.now(),
        artist: "Test",
        tags: ["mood:happy"],
      },
    ];

    const result = getUniqueAlbums(noAlbumMusic);
    expect(result).toHaveLength(0);
  });
});

// ============================================================================
// getUniqueTags Tests
// ============================================================================

describe("getUniqueTags", () => {
  it("should return unique tags excluding album tags", () => {
    const result = getUniqueTags(mockMusicList);

    expect(result).toContain("mood:chill");
    expect(result).toContain("mood:energetic");
    expect(result).toContain("mood:happy");
    expect(result).toContain("vibe:summer");
    expect(result).toContain("vibe:winter");
  });

  it("should not include album tags", () => {
    const result = getUniqueTags(mockMusicList);

    const albumTags = result.filter(t => t.startsWith("album:"));
    expect(albumTags).toHaveLength(0);
  });

  it("should return sorted tags", () => {
    const result = getUniqueTags(mockMusicList);

    // Verify sorting
    for (let i = 1; i < result.length; i++) {
      expect(result[i] >= result[i - 1]).toBe(true);
    }
  });

  it("should return empty array for music without non-album tags", () => {
    const onlyAlbumTags: Music[] = [
      {
        id: "test1",
        author: "0x123",
        title: "Test",
        cid: "blob",
        thumbnail: "",
        summary: "",
        created_at: Date.now(),
        artist: "Test",
        tags: ["album:Test Album"],
      },
    ];

    const result = getUniqueTags(onlyAlbumTags);
    expect(result).toHaveLength(0);
  });
});

// ============================================================================
// groupMusicByAlbum Tests
// ============================================================================

describe("groupMusicByAlbum", () => {
  it("should group music by album", () => {
    const result = groupMusicByAlbum(mockMusicList);

    expect(result.has("Summer Vibes")).toBe(true);
    expect(result.has("Winter Collection")).toBe(true);
    expect(result.get("Summer Vibes")?.length).toBe(2);
    expect(result.get("Winter Collection")?.length).toBe(1);
  });

  it("should put tracks without album in Singles group", () => {
    const result = groupMusicByAlbum(mockMusicList);

    expect(result.has("Singles")).toBe(true);
    const singles = result.get("Singles")!;
    expect(singles.length).toBe(2); // music4 and music5
    expect(singles.map(m => m.title)).toContain("Single Track");
    expect(singles.map(m => m.title)).toContain("No Tags Track");
  });

  it("should not have Singles group if all tracks have albums", () => {
    const allWithAlbums: Music[] = mockMusicList.filter(m => m.album);
    const result = groupMusicByAlbum(allWithAlbums);

    expect(result.has("Singles")).toBe(false);
  });

  it("should handle empty music list", () => {
    const result = groupMusicByAlbum([]);

    expect(result.size).toBe(0);
  });

  it("should use album from tags if album field is empty", () => {
    const musicWithTagAlbum: Music[] = [
      {
        id: "test1",
        author: "0x123",
        title: "Test Track",
        cid: "blob",
        thumbnail: "",
        summary: "",
        created_at: Date.now(),
        artist: "Test",
        // No album field, but has album tag
        tags: ["album:Tag Album"],
      },
    ];

    const result = groupMusicByAlbum(musicWithTagAlbum);

    expect(result.has("Tag Album")).toBe(true);
    expect(result.get("Tag Album")?.length).toBe(1);
  });
});

// ============================================================================
// Edge Cases Tests
// ============================================================================

describe("Edge Cases", () => {
  it("should handle music with undefined tags", () => {
    const musicWithUndefinedTags: Music[] = [
      {
        id: "test1",
        author: "0x123",
        title: "Test",
        cid: "blob",
        thumbnail: "",
        summary: "",
        created_at: Date.now(),
        artist: "Test",
        tags: undefined,
      },
    ];

    expect(() => filterMusicByTag(musicWithUndefinedTags, "any")).not.toThrow();
    expect(() => getUniqueTags(musicWithUndefinedTags)).not.toThrow();
    expect(() => groupMusicByAlbum(musicWithUndefinedTags)).not.toThrow();
  });

  it("should handle music with empty tags array", () => {
    const musicWithEmptyTags: Music[] = [
      {
        id: "test1",
        author: "0x123",
        title: "Test",
        cid: "blob",
        thumbnail: "",
        summary: "",
        created_at: Date.now(),
        artist: "Test",
        tags: [],
      },
    ];

    expect(filterMusicByTag(musicWithEmptyTags, "any")).toHaveLength(0);
    expect(getUniqueTags(musicWithEmptyTags)).toHaveLength(0);
  });

  it("should handle special characters in album names", () => {
    const musicWithSpecialChars: Music[] = [
      {
        id: "test1",
        author: "0x123",
        title: "Test",
        cid: "blob",
        thumbnail: "",
        summary: "",
        created_at: Date.now(),
        artist: "Test",
        album: "Album (Deluxe Edition) [Remastered]",
        tags: ["album:Album (Deluxe Edition) [Remastered]"],
      },
    ];

    const result = filterMusicByAlbum(musicWithSpecialChars, "Album (Deluxe Edition) [Remastered]");
    expect(result).toHaveLength(1);
  });

  it("should handle unicode characters in tags", () => {
    const musicWithUnicode: Music[] = [
      {
        id: "test1",
        author: "0x123",
        title: "Test",
        cid: "blob",
        thumbnail: "",
        summary: "",
        created_at: Date.now(),
        artist: "Test",
        tags: ["mood:行", "genre:日本語"],
      },
    ];

    const result = filterMusicByTag(musicWithUnicode, "mood:行");
    expect(result).toHaveLength(1);
  });
});

// ============================================================================
// Integration Tests
// ============================================================================

describe("Integration: Album workflow", () => {
  it("should correctly find all tracks in an album and verify metadata", () => {
    // Step 1: Get unique albums
    const albums = getUniqueAlbums(mockMusicList);
    expect(albums.length).toBeGreaterThan(0);

    // Step 2: Filter by first album
    const albumName = albums[0];
    const albumTracks = filterMusicByAlbum(mockMusicList, albumName);
    expect(albumTracks.length).toBeGreaterThan(0);

    // Step 3: Verify all tracks have the correct album
    albumTracks.forEach(track => {
      const hasAlbumField = track.album?.toLowerCase() === albumName.toLowerCase();
      const hasAlbumTag = track.tags?.includes(`album:${albumName}`);
      expect(hasAlbumField || hasAlbumTag).toBe(true);
    });
  });

  it("should correctly group and then filter", () => {
    // Step 1: Group by album
    const grouped = groupMusicByAlbum(mockMusicList);

    // Step 2: Get tracks from a specific album
    const summerTracks = grouped.get("Summer Vibes") || [];

    // Step 3: Filter those tracks by a tag
    const chillTracks = filterMusicByTag(summerTracks, "mood:chill");

    expect(chillTracks).toHaveLength(1);
    expect(chillTracks[0].title).toBe("Summer Breeze");
  });
});
