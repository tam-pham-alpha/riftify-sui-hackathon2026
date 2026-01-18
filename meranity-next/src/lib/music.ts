/**
 * Music content utilities
 * Handles creating and extracting zip files for music content
 */

import JSZip from "jszip";
import { uploadToWalrus } from "./walrus";
import { encryptWithSeal } from "./seal";
import {
  getProfileByOwner,
  createProfileTx,
  createPostTx,
  createCollectiblePostTx,
  getFreshProfileRef,
  suiClient,
  getPackageIds,
} from "./sui";
import { toHex, fromHex } from "@mysten/sui/utils";

// ============================================================================
// Types
// ============================================================================

export interface MusicMetadata {
  contentType: "music";
  title: string;
  artist: string;
  album?: string;
  genre?: string;
  releaseYear?: number;
  duration?: number; // seconds
  description?: string;
  summary?: string;
  tags?: string[]; // For album grouping and categorization: ["album:Summer Vibes", "mood:chill"]
  audioFileName: string;
  audioFileSize: number;
  audioFileType: string;
  hasThumbnail: boolean;
  thumbnailFileName?: string;
  createdAt: number;
  version: number;
}

export interface MusicZipContent {
  metadata: MusicMetadata;
  audioData: Uint8Array;
  thumbnailData?: Uint8Array;
}

export interface CreateMusicInput {
  title: string;
  artist: string;
  album?: string;
  genre?: string;
  releaseYear?: number;
  duration?: number;
  description?: string;
  tags?: string[]; // For album grouping: ["album:Summer Vibes", "mood:chill"]
  audioFile: File;
  author: string;
  thumbnail?: string; // Walrus URL for thumbnail
  summary?: string;
  isEncrypted?: boolean;
  mintPrice?: number;
  maxEditions?: number;
}

export interface Music {
  id: string;
  author: string;
  author_name?: string;
  title: string;
  cid: string; // Walrus blob ID
  seal_id?: string;
  is_encrypted?: boolean;
  content_size?: number;
  thumbnail: string;
  summary: string;
  created_at: number;
  // Music-specific (from metadata)
  artist?: string;
  album?: string;
  genre?: string;
  duration?: number;
  tags?: string[]; // For album grouping and queries
}

// Progress callback type
export type MusicPublishStep =
  | { step: 1; label: "Preparing content"; status: "active" | "completed" }
  | { step: 2; label: "Compressing data"; status: "active" | "completed" }
  | { step: 3; label: "Encrypting content"; status: "active" | "completed" | "skipped" }
  | { step: 4; label: "Uploading to Walrus"; status: "active" | "completed" }
  | { step: 5; label: "Minting NFT"; status: "active" | "completed" }
  | { step: 6; label: "Done"; status: "active" | "completed" };

export type MusicPublishProgressCallback = (step: MusicPublishStep) => void;

// ============================================================================
// ZIP Functions
// ============================================================================

/**
 * Create a zip file from music content
 */
export async function createMusicZip(
  audioFile: File,
  metadata: Omit<MusicMetadata, "audioFileName" | "audioFileSize" | "audioFileType" | "hasThumbnail" | "createdAt" | "version" | "contentType">,
  thumbnailFile?: File
): Promise<Uint8Array> {
  console.log("   📦 [MUSIC ZIP] Creating ZIP archive...");
  const zip = new JSZip();

  // Read audio file as array buffer
  const audioBuffer = await audioFile.arrayBuffer();
  const audioData = new Uint8Array(audioBuffer);

  // Sanitize filename (replace spaces with underscores)
  const audioFileName = audioFile.name.replace(/ /g, "_");
  zip.file(audioFileName, audioData);
  console.log(`   🎵 [MUSIC ZIP] Added audio: ${audioFileName} (${(audioData.length / 1024 / 1024).toFixed(2)} MB)`);

  // Add thumbnail if provided
  let thumbnailFileName: string | undefined;
  if (thumbnailFile) {
    const thumbnailBuffer = await thumbnailFile.arrayBuffer();
    thumbnailFileName = `thumbnail_${thumbnailFile.name.replace(/ /g, "_")}`;
    zip.file(thumbnailFileName, new Uint8Array(thumbnailBuffer));
    console.log(`   🖼️  [MUSIC ZIP] Added thumbnail: ${thumbnailFileName}`);
  }

  // Create metadata
  const fullMetadata: MusicMetadata = {
    contentType: "music",
    ...metadata,
    audioFileName,
    audioFileSize: audioData.length,
    audioFileType: audioFile.type,
    hasThumbnail: !!thumbnailFile,
    thumbnailFileName,
    createdAt: Date.now(),
    version: 1,
  };

  const metadataJson = JSON.stringify(fullMetadata, null, 2);
  zip.file("metadata.json", metadataJson);
  console.log("   📄 [MUSIC ZIP] Added metadata.json");

  // Generate zip
  console.log("   🗜️  [MUSIC ZIP] Compressing with DEFLATE (level 6)...");
  const zipData = await zip.generateAsync({
    type: "uint8array",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  console.log(`   ✅ [MUSIC ZIP] Created: ${(zipData.length / 1024 / 1024).toFixed(2)} MB`);
  return zipData;
}

/**
 * Extract music content from a zip file
 */
export async function extractMusicZip(zipData: Uint8Array): Promise<MusicZipContent> {
  console.log("   📦 [MUSIC ZIP] Extracting ZIP archive...");
  const zip = await JSZip.loadAsync(zipData);

  // Extract metadata
  const metadataFile = zip.file("metadata.json");
  if (!metadataFile) {
    throw new Error("Invalid music zip: missing metadata.json");
  }
  const metadataJson = await metadataFile.async("string");
  const metadata = JSON.parse(metadataJson) as MusicMetadata;
  console.log(`   📄 [MUSIC ZIP] Metadata: ${metadata.title} by ${metadata.artist}`);

  // Extract audio file
  const audioFile = zip.file(metadata.audioFileName);
  if (!audioFile) {
    throw new Error(`Invalid music zip: missing audio file ${metadata.audioFileName}`);
  }
  const audioData = await audioFile.async("uint8array");
  console.log(`   🎵 [MUSIC ZIP] Audio: ${(audioData.length / 1024 / 1024).toFixed(2)} MB`);

  // Extract thumbnail if present
  let thumbnailData: Uint8Array | undefined;
  if (metadata.hasThumbnail && metadata.thumbnailFileName) {
    const thumbnailFile = zip.file(metadata.thumbnailFileName);
    if (thumbnailFile) {
      thumbnailData = await thumbnailFile.async("uint8array");
      console.log(`   🖼️  [MUSIC ZIP] Thumbnail extracted`);
    }
  }

  console.log("   ✅ [MUSIC ZIP] Extraction complete!");
  return { metadata, audioData, thumbnailData };
}

// ============================================================================
// Publishing Functions
// ============================================================================

/**
 * Create and publish a music post
 */
export async function createMusic(
  input: CreateMusicInput,
  signAndExecute: (params: { transaction: unknown }) => Promise<{
    digest: string;
    effects?: { created?: Array<{ reference: { objectId: string } }> };
  }>,
  onProgress?: MusicPublishProgressCallback
): Promise<Music> {
  console.log("\n🎵 [MUSIC] Starting music creation...");
  console.log("   📝 Title:", input.title);
  console.log("   🎤 Artist:", input.artist);
  console.log("   🔐 Encrypted:", input.isEncrypted ? "Yes" : "No");

  // Step 1: Prepare content
  onProgress?.({ step: 1, label: "Preparing content", status: "active" });

  // Read audio file for duration if not provided
  // (In a real app, you might use Web Audio API to get duration)

  onProgress?.({ step: 1, label: "Preparing content", status: "completed" });

  // Step 2: Create ZIP
  onProgress?.({ step: 2, label: "Compressing data", status: "active" });

  // Auto-generate album tag if album is provided but not in tags
  const tags = input.tags ? [...input.tags] : [];
  if (input.album && !tags.some(t => t.startsWith("album:"))) {
    tags.push(`album:${input.album}`);
  }

  let zipData = await createMusicZip(
    input.audioFile,
    {
      title: input.title,
      artist: input.artist,
      album: input.album,
      genre: input.genre,
      releaseYear: input.releaseYear,
      duration: input.duration,
      description: input.description,
      summary: input.summary,
      tags: tags.length > 0 ? tags : undefined,
    }
  );

  const contentSize = zipData.length;
  console.log(`   📦 [MUSIC] ZIP created: ${(contentSize / 1024 / 1024).toFixed(2)} MB`);
  onProgress?.({ step: 2, label: "Compressing data", status: "completed" });

  // Step 3: Encrypt if needed
  let sealId = "";
  if (input.isEncrypted) {
    onProgress?.({ step: 3, label: "Encrypting content", status: "active" });
    console.log("   🔐 [MUSIC] Encrypting with Seal...");

    const packageId = getPackageIds().blogPostNft;
    if (!packageId) {
      throw new Error("Blog post contract not configured");
    }

    // Generate a unique policy ID (must be valid hex bytes)
    const authorBytes = fromHex(input.author);
    const timestampBytes = new TextEncoder().encode(Date.now().toString());
    const nonceBytes = crypto.getRandomValues(new Uint8Array(8));
    const policyIdBytes = new Uint8Array([...authorBytes, ...timestampBytes, ...nonceBytes]);
    const policyId = toHex(policyIdBytes);

    const encrypted = await encryptWithSeal(suiClient, zipData, packageId, policyId);
    zipData = encrypted.encryptedData;
    sealId = encrypted.sealId;

    console.log("   ✅ [MUSIC] Encryption complete, sealId:", sealId.slice(0, 20) + "...");
    onProgress?.({ step: 3, label: "Encrypting content", status: "completed" });
  } else {
    onProgress?.({ step: 3, label: "Encrypting content", status: "skipped" });
  }

  // Step 4: Upload to Walrus
  onProgress?.({ step: 4, label: "Uploading to Walrus", status: "active" });
  console.log("   ☁️  [MUSIC] Uploading to Walrus...");

  const blobId = await uploadToWalrus(zipData);
  console.log("   ✅ [MUSIC] Uploaded to Walrus, blobId:", blobId.slice(0, 20) + "...");
  onProgress?.({ step: 4, label: "Uploading to Walrus", status: "completed" });

  // Step 5: Mint NFT
  onProgress?.({ step: 5, label: "Minting NFT", status: "active" });
  console.log("   ⛓️  [MUSIC] Minting NFT on Sui...");

  // Get or create profile
  let profile = await getProfileByOwner(input.author);
  if (!profile) {
    console.log("   → User has no profile, creating automatically...");
    const profileTx = createProfileTx("Anonymous", "");
    await signAndExecute({ transaction: profileTx });
    profile = await getProfileByOwner(input.author);
    if (!profile) {
      throw new Error("Failed to create profile");
    }
    console.log("   ✅ Profile created:", profile.id);
  }

  const freshProfileRef = await getFreshProfileRef(profile.id);
  if (!freshProfileRef) {
    throw new Error("Failed to get fresh profile reference");
  }

  // Build transaction
  // Add content type marker to summary for filtering (backwards compat)
  const markedSummary = `[type:music] ${input.summary || ""}`.trim();

  // Prepare on-chain tags
  // Always include type:music tag
  const onChainTags = ["type:music", ...tags];

  let tx;
  if (input.mintPrice !== undefined && input.maxEditions !== undefined) {
    // Collectible music
    // Convert SUI to MIST
    const mintPriceMist = BigInt(Math.floor((input.mintPrice || 0) * 1_000_000_000));
    tx = createCollectiblePostTx(
      freshProfileRef,
      input.title,
      blobId,
      sealId,
      contentSize,
      input.thumbnail || "",
      markedSummary,
      onChainTags,
      mintPriceMist,
      BigInt(input.maxEditions || 0)
    );
  } else {
    // Regular music
    tx = createPostTx(
      freshProfileRef,
      input.title,
      blobId,
      sealId,
      contentSize,
      input.thumbnail || "",
      markedSummary,
      onChainTags
    );
  }

  const result = await signAndExecute({ transaction: tx });
  console.log("   ✅ [MUSIC] Transaction digest:", result.digest);

  // Extract post ID from transaction effects
  let postId = "";
  if (result.effects?.created) {
    const createdObjects = result.effects.created;
    if (createdObjects.length > 0) {
      postId = createdObjects[0].reference.objectId;
    }
  }

  if (!postId) {
    // Fallback: use digest as ID
    postId = result.digest;
  }

  onProgress?.({ step: 5, label: "Minting NFT", status: "completed" });
  onProgress?.({ step: 6, label: "Done", status: "completed" });

  console.log("   🎉 [MUSIC] Music created successfully!");
  console.log("   📍 Post ID:", postId);

  return {
    id: postId,
    author: input.author,
    title: input.title,
    cid: blobId,
    seal_id: sealId || undefined,
    is_encrypted: input.isEncrypted,
    content_size: contentSize,
    thumbnail: input.thumbnail || "",
    summary: input.summary || "",
    created_at: Date.now(),
    artist: input.artist,
    album: input.album,
    genre: input.genre,
    duration: input.duration,
    tags: tags.length > 0 ? tags : undefined,
  };
}

/**
 * Get music content from Walrus
 */
export async function getMusicContent(blobId: string): Promise<MusicZipContent> {
  console.log("\n🎵 [MUSIC] Fetching music content...");
  console.log("   📍 Blob ID:", blobId.slice(0, 20) + "...");

  // Download from Walrus
  const response = await fetch(`/api/walrus/upload?blobId=${blobId}`);
  if (!response.ok) {
    throw new Error(`Failed to download music: ${response.statusText}`);
  }

  const zipData = new Uint8Array(await response.arrayBuffer());
  console.log(`   📦 [MUSIC] Downloaded: ${(zipData.length / 1024 / 1024).toFixed(2)} MB`);

  // Extract ZIP
  return extractMusicZip(zipData);
}

/**
 * Create audio blob URL from music content
 */
export function createAudioBlobUrl(audioData: Uint8Array, mimeType: string = "audio/mpeg"): string {
  const blob = new Blob([audioData], { type: mimeType });
  return URL.createObjectURL(blob);
}

/**
 * Create thumbnail blob URL from music content
 */
export function createThumbnailBlobUrl(thumbnailData: Uint8Array): string {
  const blob = new Blob([thumbnailData], { type: "image/jpeg" });
  return URL.createObjectURL(blob);
}

// ============================================================================
// Metadata Cache
// ============================================================================

// In-memory cache for metadata (survives page navigation within session)
const metadataCache = new Map<string, MusicMetadata>();

// LocalStorage cache key prefix
const CACHE_PREFIX = "meranity_music_metadata_";
const CACHE_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Get cached metadata from localStorage
 */
function getCachedMetadata(blobId: string): MusicMetadata | null {
  // Check in-memory cache first
  if (metadataCache.has(blobId)) {
    return metadataCache.get(blobId)!;
  }

  // Check localStorage
  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(CACHE_PREFIX + blobId);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        if (Date.now() - timestamp < CACHE_EXPIRY) {
          // Store in memory cache for faster subsequent access
          metadataCache.set(blobId, data);
          return data;
        }
        // Expired, remove from localStorage
        localStorage.removeItem(CACHE_PREFIX + blobId);
      }
    } catch (e) {
      console.warn("[Music Cache] Error reading cache:", e);
    }
  }

  return null;
}

/**
 * Store metadata in cache
 */
function setCachedMetadata(blobId: string, metadata: MusicMetadata): void {
  // Store in memory cache
  metadataCache.set(blobId, metadata);

  // Store in localStorage
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(
        CACHE_PREFIX + blobId,
        JSON.stringify({
          data: metadata,
          timestamp: Date.now(),
        })
      );
    } catch (e) {
      console.warn("[Music Cache] Error writing cache:", e);
    }
  }
}

/**
 * Fetch metadata for a music blob (with caching)
 */
export async function getMusicMetadata(blobId: string): Promise<MusicMetadata | null> {
  // Check cache first
  const cached = getCachedMetadata(blobId);
  if (cached) {
    console.log(`   📋 [MUSIC] Metadata cache hit for ${blobId.slice(0, 12)}...`);
    return cached;
  }

  console.log(`   📥 [MUSIC] Fetching metadata for ${blobId.slice(0, 12)}...`);

  try {
    // Download the ZIP from Walrus
    const response = await fetch(`/api/walrus/upload?blobId=${blobId}`);
    if (!response.ok) {
      console.warn(`[Music] Failed to fetch blob ${blobId}: ${response.statusText}`);
      return null;
    }

    const zipData = new Uint8Array(await response.arrayBuffer());

    // Extract only metadata.json (don't load the full audio)
    const JSZip = (await import("jszip")).default;
    const zip = await JSZip.loadAsync(zipData);

    const metadataFile = zip.file("metadata.json");
    if (!metadataFile) {
      console.warn(`[Music] No metadata.json in blob ${blobId}`);
      return null;
    }

    const metadataJson = await metadataFile.async("string");
    const metadata = JSON.parse(metadataJson) as MusicMetadata;

    // Verify it's music content
    if (metadata.contentType !== "music") {
      console.warn(`[Music] Blob ${blobId} is not music content`);
      return null;
    }

    // Cache for future use
    setCachedMetadata(blobId, metadata);

    return metadata;
  } catch (e) {
    console.error(`[Music] Error fetching metadata for ${blobId}:`, e);
    return null;
  }
}

// ============================================================================
// Album & Tag Query Functions
// ============================================================================

/**
 * Get all music tracks that belong to a specific album
 * @param musicList - List of Music objects to filter
 * @param albumName - The album name to filter by
 * @returns Filtered list of music in the album
 */
export function filterMusicByAlbum(musicList: Music[], albumName: string): Music[] {
  const albumTag = `album:${albumName}`;
  return musicList.filter((music) => {
    // Check tags array
    if (music.tags?.includes(albumTag)) {
      return true;
    }
    // Also check album field directly
    if (music.album?.toLowerCase() === albumName.toLowerCase()) {
      return true;
    }
    return false;
  });
}

/**
 * Get all music tracks that have a specific tag
 * @param musicList - List of Music objects to filter
 * @param tag - The tag to filter by (e.g., "mood:chill", "genre:electronic")
 * @returns Filtered list of music with the tag
 */
export function filterMusicByTag(musicList: Music[], tag: string): Music[] {
  return musicList.filter((music) => music.tags?.includes(tag));
}

/**
 * Get all unique albums from a list of music
 * @param musicList - List of Music objects
 * @returns Array of unique album names
 */
export function getUniqueAlbums(musicList: Music[]): string[] {
  const albums = new Set<string>();

  for (const music of musicList) {
    // Check album field
    if (music.album) {
      albums.add(music.album);
    }
    // Check tags for album: prefix
    if (music.tags) {
      for (const tag of music.tags) {
        if (tag.startsWith("album:")) {
          albums.add(tag.slice(6)); // Remove "album:" prefix
        }
      }
    }
  }

  return Array.from(albums).sort();
}

/**
 * Get all unique tags from a list of music (excluding album: tags)
 * @param musicList - List of Music objects
 * @returns Array of unique tags
 */
export function getUniqueTags(musicList: Music[]): string[] {
  const tags = new Set<string>();

  for (const music of musicList) {
    if (music.tags) {
      for (const tag of music.tags) {
        // Exclude album tags, they're handled separately
        if (!tag.startsWith("album:")) {
          tags.add(tag);
        }
      }
    }
  }

  return Array.from(tags).sort();
}

/**
 * Enrich Music objects with metadata from their blobs
 * This fetches metadata for each music item and merges the tag/album info
 * @param musicList - List of Music objects (from Sui events)
 * @returns Enriched Music objects with metadata
 */
export async function enrichMusicWithMetadata(musicList: Music[]): Promise<Music[]> {
  console.log(`\n🎵 [MUSIC] Enriching ${musicList.length} tracks with metadata...`);

  const enriched = await Promise.all(
    musicList.map(async (music) => {
      const metadata = await getMusicMetadata(music.cid);
      if (metadata) {
        return {
          ...music,
          artist: metadata.artist,
          album: metadata.album,
          genre: metadata.genre,
          duration: metadata.duration,
          tags: metadata.tags,
        };
      }
      return music;
    })
  );

  console.log(`   ✅ [MUSIC] Enriched ${enriched.length} tracks`);
  return enriched;
}

/**
 * Group music by album
 * @param musicList - List of Music objects
 * @returns Map of album name to music tracks
 */
export function groupMusicByAlbum(musicList: Music[]): Map<string, Music[]> {
  const grouped = new Map<string, Music[]>();

  // Add a "Singles" group for tracks without album
  grouped.set("Singles", []);

  for (const music of musicList) {
    let albumName: string | null = null;

    // Check album field first
    if (music.album) {
      albumName = music.album;
    }
    // Check tags for album: prefix
    else if (music.tags) {
      const albumTag = music.tags.find((t) => t.startsWith("album:"));
      if (albumTag) {
        albumName = albumTag.slice(6);
      }
    }

    if (albumName) {
      if (!grouped.has(albumName)) {
        grouped.set(albumName, []);
      }
      grouped.get(albumName)!.push(music);
    } else {
      // No album, add to Singles
      grouped.get("Singles")!.push(music);
    }
  }

  // Remove Singles if empty
  if (grouped.get("Singles")!.length === 0) {
    grouped.delete("Singles");
  }

  return grouped;
}
