/**
 * Zip compression utilities
 * Handles creating and extracting zip files for post content
 */

import JSZip from "jszip";
import type { Block } from "@blocknote/core";

export interface PostZipContent {
  // BlockNote document blocks (JSON)
  blocks: Block[];
  // Post metadata
  metadata: {
    title: string;
    author: string;
    createdAt: number;
    version: number; // For future compatibility
    // Optional: thumbnail and summary for display on other platforms
    thumbnail?: string; // Walrus blob ID or URL
    summary?: string; // Short description/excerpt
  };
  // Optional: image blob IDs that were uploaded separately
  imageRefs?: Array<{
    blockId: string;
    walrusBlobId: string;
  }>;
}

/**
 * Create a zip file from post content
 * @param content - The post content to zip
 * @returns Uint8Array of the zip file
 */
export async function createPostZip(
  content: PostZipContent
): Promise<Uint8Array> {
  console.log("   📦 [ZIP] Creating ZIP archive...");
  const zip = new JSZip();

  // Add blocks.json - the BlockNote document
  const blocksJson = JSON.stringify(content.blocks, null, 2);
  zip.file("blocks.json", blocksJson);
  console.log("   📄 [ZIP] Added blocks.json:", blocksJson.length, "chars,", content.blocks.length, "blocks");

  // Add metadata.json
  const metadataJson = JSON.stringify(
    {
      ...content.metadata,
      version: 1,
    },
    null,
    2
  );
  zip.file("metadata.json", metadataJson);
  console.log("   📄 [ZIP] Added metadata.json:", metadataJson.length, "chars");

  // Add image references if any
  if (content.imageRefs && content.imageRefs.length > 0) {
    zip.file("images.json", JSON.stringify(content.imageRefs, null, 2));
    console.log("   🖼️  [ZIP] Added images.json:", content.imageRefs.length, "image refs");
  }

  // Generate zip as Uint8Array
  console.log("   🗜️  [ZIP] Compressing with DEFLATE (level 6)...");
  const zipData = await zip.generateAsync({
    type: "uint8array",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  const originalSize = blocksJson.length + metadataJson.length;
  const ratio = ((1 - zipData.length / originalSize) * 100).toFixed(1);
  console.log(`   ✅ [ZIP] Created successfully: ${zipData.length} bytes (${ratio}% smaller)`);
  return zipData;
}

/**
 * Detect content type from a zip file
 * @param zipData - The zip file data as Uint8Array
 * @returns Content type: "blog", "music", "video", or "unknown"
 */
export async function detectZipContentType(
  zipData: Uint8Array
): Promise<"blog" | "music" | "video" | "unknown"> {
  const zip = await JSZip.loadAsync(zipData);

  // Blog posts have blocks.json
  if (zip.file("blocks.json")) {
    return "blog";
  }

  // Music/Video have metadata.json with contentType field
  const metadataFile = zip.file("metadata.json");
  if (metadataFile) {
    try {
      const metadataJson = await metadataFile.async("string");
      const metadata = JSON.parse(metadataJson);
      if (metadata.contentType === "music") return "music";
      if (metadata.contentType === "video") return "video";
    } catch {
      // Ignore parse errors
    }
  }

  return "unknown";
}

/**
 * Extract post content from a zip file
 * @param zipData - The zip file data as Uint8Array
 * @returns The extracted post content
 */
export async function extractPostZip(
  zipData: Uint8Array
): Promise<PostZipContent> {
  console.log("   📦 [ZIP] Extracting ZIP archive...");
  console.log("   📏 [ZIP] ZIP size:", zipData.length, "bytes");

  const zip = await JSZip.loadAsync(zipData);
  const files = Object.keys(zip.files);
  console.log("   📂 [ZIP] Files in ZIP:", files.join(", "));

  // Extract blocks.json
  const blocksFile = zip.file("blocks.json");
  if (!blocksFile) {
    // Check if it's a music/video post
    const contentType = await detectZipContentType(zipData);
    if (contentType === "music") {
      throw new Error("CONTENT_TYPE_MUSIC: This is a music post, not a blog post");
    }
    if (contentType === "video") {
      throw new Error("CONTENT_TYPE_VIDEO: This is a video post, not a blog post");
    }
    throw new Error("Invalid post zip: missing blocks.json");
  }
  const blocksJson = await blocksFile.async("string");
  const blocks = JSON.parse(blocksJson) as Block[];
  console.log("   📄 [ZIP] Extracted blocks.json:", blocksJson.length, "chars →", blocks.length, "blocks");

  // Extract metadata.json
  const metadataFile = zip.file("metadata.json");
  if (!metadataFile) {
    throw new Error("Invalid post zip: missing metadata.json");
  }
  const metadataJson = await metadataFile.async("string");
  const metadata = JSON.parse(metadataJson);
  console.log("   📄 [ZIP] Extracted metadata.json:", metadata.title);

  // Extract image references if present
  let imageRefs: PostZipContent["imageRefs"];
  const imagesFile = zip.file("images.json");
  if (imagesFile) {
    const imagesJson = await imagesFile.async("string");
    imageRefs = JSON.parse(imagesJson);
    console.log("   🖼️  [ZIP] Extracted images.json:", imageRefs?.length, "refs");
  }

  console.log("   ✅ [ZIP] Extraction complete!");

  return {
    blocks,
    metadata,
    imageRefs,
  };
}

/**
 * Create a simple zip from raw data (for non-BlockNote content)
 * @param data - Object to zip
 * @param filename - Name for the JSON file inside zip
 * @returns Uint8Array of the zip file
 */
export async function createSimpleZip(
  data: unknown,
  filename: string = "content.json"
): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file(filename, JSON.stringify(data, null, 2));

  return await zip.generateAsync({
    type: "uint8array",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
}

/**
 * Extract content from a simple zip
 * @param zipData - The zip file data
 * @param filename - Name of the JSON file to extract
 * @returns Parsed JSON content
 */
export async function extractSimpleZip<T = unknown>(
  zipData: Uint8Array,
  filename: string = "content.json"
): Promise<T> {
  const zip = await JSZip.loadAsync(zipData);

  const file = zip.file(filename);
  if (!file) {
    throw new Error(`Invalid zip: missing ${filename}`);
  }

  const json = await file.async("string");
  return JSON.parse(json) as T;
}

/**
 * Get the compressed size ratio
 * @param original - Original data size
 * @param compressed - Compressed data size
 * @returns Compression ratio as percentage string
 */
export function getCompressionRatio(
  original: number,
  compressed: number
): string {
  const ratio = ((1 - compressed / original) * 100).toFixed(1);
  return `${ratio}% smaller`;
}
