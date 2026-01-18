/**
 * Video content utilities
 * Handles creating and extracting zip files for video content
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

export interface VideoMetadata {
  contentType: "video";
  title: string;
  category?: string;
  tags?: string;
  duration?: number; // seconds
  description?: string;
  summary?: string;
  videoFileName: string;
  videoFileSize: number;
  videoFileType: string;
  hasThumbnail: boolean;
  thumbnailFileName?: string;
  createdAt: number;
  version: number;
}

export interface VideoZipContent {
  metadata: VideoMetadata;
  videoData: Uint8Array;
  thumbnailData?: Uint8Array;
}

export interface CreateVideoInput {
  title: string;
  category?: string;
  tags?: string;
  duration?: number;
  description?: string;
  videoFile: File;
  author: string;
  thumbnail?: string; // Walrus URL for thumbnail
  summary?: string;
  isEncrypted?: boolean;
  mintPrice?: number;
  maxEditions?: number;
}

export interface Video {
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
  // Video-specific (from metadata)
  category?: string;
  tags?: string;
  duration?: number;
}

// Progress callback type
export type VideoPublishStep =
  | { step: 1; label: "Preparing content"; status: "active" | "completed" }
  | { step: 2; label: "Compressing data"; status: "active" | "completed" }
  | { step: 3; label: "Encrypting content"; status: "active" | "completed" | "skipped" }
  | { step: 4; label: "Uploading to Walrus"; status: "active" | "completed" }
  | { step: 5; label: "Minting NFT"; status: "active" | "completed" }
  | { step: 6; label: "Done"; status: "active" | "completed" };

export type VideoPublishProgressCallback = (step: VideoPublishStep) => void;

// ============================================================================
// ZIP Functions
// ============================================================================

/**
 * Create a zip file from video content
 */
export async function createVideoZip(
  videoFile: File,
  metadata: Omit<VideoMetadata, "videoFileName" | "videoFileSize" | "videoFileType" | "hasThumbnail" | "createdAt" | "version" | "contentType">,
  thumbnailFile?: File
): Promise<Uint8Array> {
  console.log("   📦 [VIDEO ZIP] Creating ZIP archive...");
  const zip = new JSZip();

  // Read video file as array buffer
  const videoBuffer = await videoFile.arrayBuffer();
  const videoData = new Uint8Array(videoBuffer);

  // Sanitize filename
  const videoFileName = videoFile.name.replace(/ /g, "_");
  zip.file(videoFileName, videoData);
  console.log(`   🎬 [VIDEO ZIP] Added video: ${videoFileName} (${(videoData.length / 1024 / 1024).toFixed(2)} MB)`);

  // Add thumbnail if provided
  let thumbnailFileName: string | undefined;
  if (thumbnailFile) {
    const thumbnailBuffer = await thumbnailFile.arrayBuffer();
    thumbnailFileName = `thumbnail_${thumbnailFile.name.replace(/ /g, "_")}`;
    zip.file(thumbnailFileName, new Uint8Array(thumbnailBuffer));
    console.log(`   🖼️  [VIDEO ZIP] Added thumbnail: ${thumbnailFileName}`);
  }

  // Create metadata
  const fullMetadata: VideoMetadata = {
    contentType: "video",
    ...metadata,
    videoFileName,
    videoFileSize: videoData.length,
    videoFileType: videoFile.type,
    hasThumbnail: !!thumbnailFile,
    thumbnailFileName,
    createdAt: Date.now(),
    version: 1,
  };

  const metadataJson = JSON.stringify(fullMetadata, null, 2);
  zip.file("metadata.json", metadataJson);
  console.log("   📄 [VIDEO ZIP] Added metadata.json");

  // Generate zip (lower compression for video since it's already compressed)
  console.log("   🗜️  [VIDEO ZIP] Compressing with DEFLATE (level 1)...");
  const zipData = await zip.generateAsync({
    type: "uint8array",
    compression: "DEFLATE",
    compressionOptions: { level: 1 }, // Lower level for video (already compressed)
  });

  console.log(`   ✅ [VIDEO ZIP] Created: ${(zipData.length / 1024 / 1024).toFixed(2)} MB`);
  return zipData;
}

/**
 * Extract video content from a zip file
 */
export async function extractVideoZip(zipData: Uint8Array): Promise<VideoZipContent> {
  console.log("   📦 [VIDEO ZIP] Extracting ZIP archive...");
  const zip = await JSZip.loadAsync(zipData);

  // Extract metadata
  const metadataFile = zip.file("metadata.json");
  if (!metadataFile) {
    throw new Error("Invalid video zip: missing metadata.json");
  }
  const metadataJson = await metadataFile.async("string");
  const metadata = JSON.parse(metadataJson) as VideoMetadata;
  console.log(`   📄 [VIDEO ZIP] Metadata: ${metadata.title}`);

  // Extract video file
  const videoFile = zip.file(metadata.videoFileName);
  if (!videoFile) {
    throw new Error(`Invalid video zip: missing video file ${metadata.videoFileName}`);
  }
  const videoData = await videoFile.async("uint8array");
  console.log(`   🎬 [VIDEO ZIP] Video: ${(videoData.length / 1024 / 1024).toFixed(2)} MB`);

  // Extract thumbnail if present
  let thumbnailData: Uint8Array | undefined;
  if (metadata.hasThumbnail && metadata.thumbnailFileName) {
    const thumbnailFile = zip.file(metadata.thumbnailFileName);
    if (thumbnailFile) {
      thumbnailData = await thumbnailFile.async("uint8array");
      console.log(`   🖼️  [VIDEO ZIP] Thumbnail extracted`);
    }
  }

  console.log("   ✅ [VIDEO ZIP] Extraction complete!");
  return { metadata, videoData, thumbnailData };
}

// ============================================================================
// Publishing Functions
// ============================================================================

/**
 * Create and publish a video post
 */
export async function createVideo(
  input: CreateVideoInput,
  signAndExecute: (params: { transaction: unknown }) => Promise<{
    digest: string;
    effects?: { created?: Array<{ reference: { objectId: string } }> };
  }>,
  onProgress?: VideoPublishProgressCallback
): Promise<Video> {
  console.log("\n🎬 [VIDEO] Starting video creation...");
  console.log("   📝 Title:", input.title);
  console.log("   🔐 Encrypted:", input.isEncrypted ? "Yes" : "No");

  // Step 1: Prepare content
  onProgress?.({ step: 1, label: "Preparing content", status: "active" });
  onProgress?.({ step: 1, label: "Preparing content", status: "completed" });

  // Step 2: Create ZIP
  onProgress?.({ step: 2, label: "Compressing data", status: "active" });

  let zipData = await createVideoZip(
    input.videoFile,
    {
      title: input.title,
      category: input.category,
      tags: input.tags,
      duration: input.duration,
      description: input.description,
      summary: input.summary,
    }
  );

  const contentSize = zipData.length;
  console.log(`   📦 [VIDEO] ZIP created: ${(contentSize / 1024 / 1024).toFixed(2)} MB`);
  onProgress?.({ step: 2, label: "Compressing data", status: "completed" });

  // Step 3: Encrypt if needed
  let sealId = "";
  if (input.isEncrypted) {
    onProgress?.({ step: 3, label: "Encrypting content", status: "active" });
    console.log("   🔐 [VIDEO] Encrypting with Seal...");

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

    console.log("   ✅ [VIDEO] Encryption complete, sealId:", sealId.slice(0, 20) + "...");
    onProgress?.({ step: 3, label: "Encrypting content", status: "completed" });
  } else {
    onProgress?.({ step: 3, label: "Encrypting content", status: "skipped" });
  }

  // Step 4: Upload to Walrus
  onProgress?.({ step: 4, label: "Uploading to Walrus", status: "active" });
  console.log("   ☁️  [VIDEO] Uploading to Walrus...");

  const blobId = await uploadToWalrus(zipData);
  console.log("   ✅ [VIDEO] Uploaded to Walrus, blobId:", blobId.slice(0, 20) + "...");
  onProgress?.({ step: 4, label: "Uploading to Walrus", status: "completed" });

  // Step 5: Mint NFT
  onProgress?.({ step: 5, label: "Minting NFT", status: "active" });
  console.log("   ⛓️  [VIDEO] Minting NFT on Sui...");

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
  const markedSummary = `[type:video] ${input.summary || ""}`.trim();

  // Prepare on-chain tags
  // Parse tags from comma-separated string and add type:video
  const parsedTags = input.tags
    ? input.tags.split(",").map((t) => t.trim()).filter((t) => t.length > 0)
    : [];
  const onChainTags = ["type:video", ...parsedTags];

  let tx;
  if (input.mintPrice !== undefined && input.maxEditions !== undefined) {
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
  console.log("   ✅ [VIDEO] Transaction digest:", result.digest);

  // Extract post ID
  let postId = "";
  if (result.effects?.created) {
    const createdObjects = result.effects.created;
    if (createdObjects.length > 0) {
      postId = createdObjects[0].reference.objectId;
    }
  }

  if (!postId) {
    postId = result.digest;
  }

  onProgress?.({ step: 5, label: "Minting NFT", status: "completed" });
  onProgress?.({ step: 6, label: "Done", status: "completed" });

  console.log("   🎉 [VIDEO] Video created successfully!");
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
    category: input.category,
    tags: input.tags,
    duration: input.duration,
  };
}

/**
 * Get video content from Walrus
 */
export async function getVideoContent(blobId: string): Promise<VideoZipContent> {
  console.log("\n🎬 [VIDEO] Fetching video content...");
  console.log("   📍 Blob ID:", blobId.slice(0, 20) + "...");

  const response = await fetch(`/api/walrus/upload?blobId=${blobId}`);
  if (!response.ok) {
    throw new Error(`Failed to download video: ${response.statusText}`);
  }

  const zipData = new Uint8Array(await response.arrayBuffer());
  console.log(`   📦 [VIDEO] Downloaded: ${(zipData.length / 1024 / 1024).toFixed(2)} MB`);

  return extractVideoZip(zipData);
}

/**
 * Create video blob URL from video content
 */
export function createVideoBlobUrl(videoData: Uint8Array, mimeType: string = "video/mp4"): string {
  const blob = new Blob([videoData], { type: mimeType });
  return URL.createObjectURL(blob);
}

/**
 * Create thumbnail blob URL from video content
 */
export function createThumbnailBlobUrl(thumbnailData: Uint8Array): string {
  const blob = new Blob([thumbnailData], { type: "image/jpeg" });
  return URL.createObjectURL(blob);
}
