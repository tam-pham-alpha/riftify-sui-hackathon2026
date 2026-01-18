/**
 * Posts CRUD layer with Walrus storage
 *
 * Phase 1: Mock with localStorage (deprecated)
 * Phase 2: Real Sui contract calls with Walrus storage
 *
 * Automatically switches based on contract configuration
 */

import { Block } from "@blocknote/core";
import { uploadToWalrus, downloadFromWalrus, getWalrusUrl } from "./walrus";
import { createPostZip, extractPostZip, type PostZipContent } from "./zip";
import {
  encryptWithSeal,
  decryptWithSeal,
  createSessionKey,
  canDecrypt,
} from "./seal";
import { toHex, fromHex } from "@mysten/sui/utils";
import {
  isContractsConfigured,
  getPostsFromEvents,
  getPostById,
  getProfileByOwner,
  getFreshProfileRef,
  createProfileTx,
  createPostTx,
  createCollectiblePostTx,
  updatePostTx,
  mintEditionWithAmountTx,
  getMintConfigByPostId,
  burnPostTx,
  isWalrusBlobId,
  suiClient,
  getPackageIds,
  type MintConfig,
  type PostFromEvent,
  type ObjectRef,
} from "./sui";

export interface Post {
  id: string;
  author: string; // wallet address
  author_name?: string;
  title: string;
  cid: string; // Walrus blob ID (or IPFS CID for old posts)
  seal_id?: string; // Seal encryption ID (empty = public)
  is_encrypted?: boolean;
  content_size?: number;
  thumbnail: string; // Thumbnail URL or Walrus blob ID (stored on-chain, public)
  summary: string; // Short description/excerpt (stored on-chain, public)
  tags?: string[]; // On-chain tags (e.g., ["type:blog", "topic:tech"])
  access_policies?: Array<{ policy_type: number; policy_object: string }>; // PolicyRef array
  created_at: number;
}

export interface CreatePostInput {
  title: string;
  blocks: Block[]; // BlockNote document blocks
  author: string; // wallet address
  isEncrypted?: boolean; // Optional encryption
  thumbnail?: string; // Walrus blob ID or URL for thumbnail
  summary?: string; // Short description/excerpt
  tags?: string[]; // On-chain tags for querying (e.g., ["type:blog", "topic:tech"])
  accessPolicies?: Array<{ policy_type: number; policy_object: string }>; // PolicyRef array
}

export interface CreateCollectiblePostInput extends CreatePostInput {
  mintPrice: number; // in SUI (will be converted to MIST)
  maxEditions: number; // 0 = unlimited
}

// Re-export types
export type { MintConfig, PostFromEvent };

// Type for wallet signAndExecute function
export type SignAndExecuteFunction = (params: {
  transaction: unknown;
}) => Promise<{
  digest: string;
  effects?: { created?: Array<{ reference: { objectId: string } }> };
}>;

// Type for wallet signPersonalMessage function
export type SignPersonalMessageFunction = (params: {
  message: Uint8Array;
}) => Promise<{ signature: string }>;

// Progress callback for tracking publish steps
export type PublishProgressCallback = (step: PublishStep) => void;

export type PublishStep =
  | { step: 1; label: "Preparing content"; status: "active" | "completed" }
  | { step: 2; label: "Compressing data"; status: "active" | "completed" }
  | {
      step: 3;
      label: "Encrypting content";
      status: "active" | "completed" | "skipped";
    }
  | { step: 4; label: "Uploading to Walrus"; status: "active" | "completed" }
  | { step: 5; label: "Minting NFT"; status: "active" | "completed" }
  | { step: 6; label: "Done"; status: "active" | "completed" };

/**
 * Check if using on-chain mode
 */
export function isOnChainMode(): boolean {
  return isContractsConfigured();
}

/**
 * Get all posts from storage
 * Phase 2: Query chain events
 */
export async function getPosts(): Promise<Post[]> {
  // Query from chain if contracts configured
  if (isOnChainMode()) {
    try {
      const posts = await getPostsFromEvents(50);
      return posts.map((p) => ({
        id: p.id,
        author: p.author,
        author_name: p.author_name,
        title: p.title,
        cid: p.cid,
        seal_id: p.seal_id,
        is_encrypted: p.is_encrypted,
        content_size: p.content_size,
        thumbnail: p.thumbnail || "",
        summary: p.summary || "",
        created_at: p.timestamp || p.created_at * 1000,
      }));
    } catch (error) {
      console.error("Error fetching on-chain posts:", error);
      return [];
    }
  }

  return [];
}

/**
 * Get a single post by ID
 * Queries the NFT object directly for better performance on detail pages
 */
export async function getPost(id: string): Promise<Post | null> {
  if (isOnChainMode()) {
    try {
      const postDetails = await getPostById(id);
      if (!postDetails) return null;

      // Convert PostDetails to Post format
      return {
        id: postDetails.id,
        author: postDetails.author,
        author_name: postDetails.author_name,
        title: postDetails.title,
        cid: postDetails.cid,
        seal_id: postDetails.seal_id || "",
        content_size: postDetails.content_size,
        thumbnail: postDetails.thumbnail || "",
        summary: postDetails.summary || "",
        tags: postDetails.tags || [],
        access_policies: postDetails.access_policies || [],
        created_at: postDetails.created_at,
        is_encrypted: postDetails.is_encrypted,
      };
    } catch (error) {
      console.error("Error fetching post by ID:", error);
      // Fallback to event-based search
      const posts = await getPosts();
      return posts.find((p) => p.id === id) || null;
    }
  }

  // Mock mode fallback
  const posts = await getPosts();
  return posts.find((p) => p.id === id) || null;
}

/**
 * Get posts by author address
 */
export async function getPostsByAuthor(author: string): Promise<Post[]> {
  const posts = await getPosts();
  return posts.filter((p) => p.author.toLowerCase() === author.toLowerCase());
}

/**
 * Upload content to Walrus via API (to avoid CORS)
 */
async function uploadToWalrusViaApi(data: Uint8Array): Promise<string> {
  const response = await fetch("/api/walrus/upload", {
    method: "POST",
    body: data,
    headers: {
      "Content-Type": "application/octet-stream",
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to upload to Walrus");
  }

  const result = await response.json();
  return result.blobId;
}

/**
 * Download content from Walrus via API (to avoid CORS)
 */
async function downloadFromWalrusViaApi(blobId: string): Promise<Uint8Array> {
  const response = await fetch(
    `/api/walrus/upload?blobId=${encodeURIComponent(blobId)}`,
  );

  if (!response.ok) {
    throw new Error("Failed to download from Walrus");
  }

  const arrayBuffer = await response.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

/**
 * Create a new post with Walrus storage
 * Supports optional Seal encryption
 */
export async function createPost(
  input: CreatePostInput,
  signAndExecute: SignAndExecuteFunction,
  onProgress?: PublishProgressCallback,
): Promise<Post> {
  const {
    title,
    blocks,
    author,
    isEncrypted = false,
    thumbnail,
    summary,
    tags = [],
    accessPolicies = [],
  } = input;
  const created_at = Date.now();

  console.log("\n" + "=".repeat(60));
  console.log("🚀 [CREATE POST] Starting post creation");
  console.log("=".repeat(60));
  console.log("📝 Title:", title);
  console.log("👤 Author:", author);
  console.log("🔒 Encrypted:", isEncrypted);
  console.log("📦 Blocks count:", blocks.length);
  if (thumbnail) console.log("🖼️  Thumbnail:", thumbnail);
  if (summary) console.log("📄 Summary:", summary.substring(0, 50) + "...");

  // Step 1: Preparing content
  onProgress?.({ step: 1, label: "Preparing content", status: "active" });
  console.log("\n📋 [STEP 1] Preparing ZIP content...");
  const zipContent: PostZipContent = {
    blocks,
    metadata: {
      title,
      author,
      createdAt: created_at,
      version: 1,
      // Note: thumbnail and summary are stored on-chain, not in ZIP
    },
  };
  console.log("✅ ZIP content ready:", JSON.stringify(zipContent.metadata));
  onProgress?.({ step: 1, label: "Preparing content", status: "completed" });

  // Step 2: Compressing data
  onProgress?.({ step: 2, label: "Compressing data", status: "active" });
  console.log("\n📦 [STEP 2] Compressing data with JSZip...");
  let zipData = await createPostZip(zipContent);
  const originalSize = zipData.length;
  console.log("✅ ZIP created:", originalSize, "bytes");
  onProgress?.({ step: 2, label: "Compressing data", status: "completed" });

  // Variables for on-chain storage
  let blobId: string;
  let sealId = "";

  // Step 3: Encrypt if requested
  if (isEncrypted) {
    onProgress?.({ step: 3, label: "Encrypting content", status: "active" });
    console.log("\n🔐 [STEP 3] Encrypting content with Seal SDK...");
    const packageId = getPackageIds().blogPostNft;
    if (!packageId) {
      throw new Error("Blog post contract not configured");
    }

    // Use NFT Gate Policy address as policy ID if available
    // This allows Seal to call seal_approve on the policy during decryption
    let policyId: string;
    const nftGatePolicy = accessPolicies.find((p) => p.policy_type === 2); // NFT_GATE = 2

    if (nftGatePolicy) {
      // Use the NFT Gate Policy address as the Seal policy ID
      policyId = nftGatePolicy.policy_object;
      console.log("🎫 Using NFT Gate Policy as Seal policy:", policyId);
    } else {
      // Generate a unique policy ID for this post (must be valid hex bytes)
      // Combine author address bytes with timestamp and nonce for uniqueness
      const authorBytes = fromHex(author);
      const timestampBytes = new TextEncoder().encode(created_at.toString());
      const nonceBytes = crypto.getRandomValues(new Uint8Array(8));
      const policyIdBytes = new Uint8Array([
        ...authorBytes,
        ...timestampBytes,
        ...nonceBytes,
      ]);
      policyId = toHex(policyIdBytes);
      console.log(
        "🔑 Using generated policy ID:",
        policyId.substring(0, 20) + "...",
      );
    }

    const encrypted = await encryptWithSeal(
      suiClient,
      zipData,
      packageId,
      policyId,
    );

    zipData = encrypted.encryptedData;
    sealId = encrypted.sealId;
    console.log("✅ Seal encryption complete!");
    console.log("   - Seal ID:", sealId.substring(0, 20) + "...");
    console.log("   - Encrypted size:", zipData.length, "bytes");
    onProgress?.({ step: 3, label: "Encrypting content", status: "completed" });
  } else {
    onProgress?.({ step: 3, label: "Encrypting content", status: "skipped" });
  }

  // Step 4: Upload to Walrus
  onProgress?.({ step: 4, label: "Uploading to Walrus", status: "active" });
  console.log("\n☁️  [STEP 4] Uploading to Walrus decentralized storage...");
  blobId = await uploadToWalrusViaApi(zipData);
  console.log("✅ Upload successful!");
  console.log("   - Blob ID:", blobId);
  onProgress?.({ step: 4, label: "Uploading to Walrus", status: "completed" });

  // Step 5: On-chain mode - mint NFT
  if (isOnChainMode()) {
    onProgress?.({ step: 5, label: "Minting NFT", status: "active" });
    console.log("\n⛓️  [STEP 5] Minting NFT on Sui blockchain...");
    // Check if user has profile, create if not
    let profile = await getProfileByOwner(author);

    if (!profile) {
      // Auto-create profile
      console.log("   → User has no profile, creating automatically...");
      const profileTx = createProfileTx("Anonymous", "");
      await signAndExecute({ transaction: profileTx });
      // Wait a bit for indexing
      await new Promise((resolve) => setTimeout(resolve, 2000));
      profile = await getProfileByOwner(author);

      if (!profile) {
        throw new Error("Failed to create profile");
      }
      console.log("   ✅ Profile created:", profile.id);
    } else {
      console.log("   → Profile found:", profile.id);
    }

    // Get fresh profile reference to avoid version mismatch
    console.log("   → Fetching fresh profile reference...");
    const freshProfileRef = await getFreshProfileRef(profile.id);
    if (!freshProfileRef) {
      throw new Error("Failed to get fresh profile reference");
    }
    console.log(
      "   ✅ Fresh profile ref:",
      freshProfileRef.objectId,
      "v",
      freshProfileRef.version,
    );

    // Create post on-chain with Walrus blob ID
    // thumbnail + summary are stored on-chain (public, for OG tags)
    // Add content type marker to summary for filtering (backwards compat)
    const markedSummary = `[type:blog] ${summary || ""}`.trim();
    // Prepare on-chain tags - always include type:blog
    const onChainTags = ["type:blog", ...(tags || [])];
    console.log("   → Calling mint_content_nft on contract...");
    console.log("   → Tags:", onChainTags);
    console.log("   → Access Policies:", accessPolicies);
    const postTx = createPostTx(
      freshProfileRef,
      title,
      blobId,
      sealId,
      originalSize,
      thumbnail || "",
      markedSummary,
      onChainTags,
      accessPolicies,
      [], // actionPolicies - empty for now
    );
    const result = await signAndExecute({ transaction: postTx });

    console.log("[DEBUG] Transaction digest:", result.digest);

    // Query transaction to get created object ID
    // The wallet only returns digest, we need to query for full effects
    const txResponse = await suiClient.waitForTransaction({
      digest: result.digest,
      options: { showEffects: true, showObjectChanges: true },
    });

    console.log(
      "[DEBUG] Transaction effects:",
      JSON.stringify(txResponse.effects, null, 2),
    );

    // Extract post ID from created objects
    let postId = result.digest; // fallback

    // Try objectChanges first (more reliable)
    if (txResponse.objectChanges) {
      const createdObject = txResponse.objectChanges.find(
        (change) =>
          change.type === "created" &&
          (change.objectType?.includes("ContentNFT") ||
            change.objectType?.includes("BlogPostNFT")),
      );
      if (createdObject && "objectId" in createdObject) {
        postId = createdObject.objectId;
        console.log("[DEBUG] Found post ID from objectChanges:", postId);
      }
    }

    // Fallback to effects.created if objectChanges didn't work
    if (postId === result.digest && txResponse.effects?.created) {
      const created = txResponse.effects.created;
      if (Array.isArray(created) && created.length > 0) {
        // Find the created object (usually the first one, or filter by type if needed)
        const firstCreated = created[0];
        if (firstCreated?.reference?.objectId) {
          postId = firstCreated.reference.objectId;
          console.log("[DEBUG] Found post ID from effects.created:", postId);
        }
      }
    }

    console.log("[DEBUG] Final postId:", postId);

    onProgress?.({ step: 5, label: "Minting NFT", status: "completed" });

    // Step 6: Done
    onProgress?.({ step: 6, label: "Done", status: "completed" });
    console.log("\n" + "=".repeat(60));
    console.log("🎉 [SUCCESS] Post created successfully!");
    console.log("=".repeat(60));
    console.log("📌 Post ID:", postId);
    console.log("📦 Walrus Blob ID:", blobId);
    console.log("🔒 Encrypted:", isEncrypted);
    if (sealId) console.log("🔐 Seal ID:", sealId.substring(0, 30) + "...");
    console.log("📏 Original size:", originalSize, "bytes");
    console.log("=".repeat(60) + "\n");

    return {
      id: postId,
      author,
      title,
      cid: blobId,
      seal_id: sealId,
      is_encrypted: isEncrypted,
      content_size: originalSize,
      thumbnail: thumbnail || "",
      summary: summary || "",
      created_at,
    };
  }

  // Fallback: no contract mode (shouldn't happen in production)
  console.log("⚠️ [WARNING] Running in offline mode (no contract)");
  return {
    id: blobId,
    author,
    title,
    cid: blobId,
    seal_id: sealId,
    is_encrypted: isEncrypted,
    content_size: originalSize,
    thumbnail: thumbnail || "",
    summary: summary || "",
    created_at,
  };
}

/**
 * Update an existing post with new content
 * Supports updating content, metadata, and encryption status
 */
export async function updatePost(
  postId: string,
  input: CreatePostInput,
  signAndExecute: SignAndExecuteFunction,
  onProgress?: PublishProgressCallback,
): Promise<Post> {
  const {
    title,
    blocks,
    author,
    isEncrypted = false,
    thumbnail,
    summary,
    tags = [],
  } = input;

  console.log("\n" + "=".repeat(60));
  console.log("🔄 [UPDATE POST] Starting post update");
  console.log("=".repeat(60));
  console.log("🆔 Post ID:", postId);
  console.log("📝 Title:", title);
  console.log("🔒 Encrypted:", isEncrypted);

  // Step 1: Preparing content
  onProgress?.({ step: 1, label: "Preparing content", status: "active" });
  console.log("\n📋 [STEP 1] Preparing ZIP content...");
  const zipContent: PostZipContent = {
    blocks,
    metadata: {
      title,
      author,
      createdAt: Date.now(),
      version: 1,
    },
  };
  onProgress?.({ step: 1, label: "Preparing content", status: "completed" });

  // Step 2: Compressing data
  onProgress?.({ step: 2, label: "Compressing data", status: "active" });
  console.log("\n📦 [STEP 2] Compressing data with JSZip...");
  let zipData = await createPostZip(zipContent);
  const originalSize = zipData.length;
  console.log("✅ ZIP created:", originalSize, "bytes");
  onProgress?.({ step: 2, label: "Compressing data", status: "completed" });

  // Variables for on-chain storage
  let blobId: string;
  let sealId = "";

  // Step 3: Encrypt if requested
  if (isEncrypted) {
    onProgress?.({ step: 3, label: "Encrypting content", status: "active" });
    console.log("\n🔐 [STEP 3] Encrypting content with Seal SDK...");
    const packageId = getPackageIds().blogPostNft;
    if (!packageId) {
      throw new Error("Blog post contract not configured");
    }

    // Use NFT Gate Policy address as policy ID if available
    // This allows Seal to call seal_approve on the policy during decryption
    let policyId: string;
    const nftGatePolicy = accessPolicies.find((p) => p.policy_type === 2); // NFT_GATE = 2

    if (nftGatePolicy) {
      // Use the NFT Gate Policy address as the Seal policy ID
      policyId = nftGatePolicy.policy_object;
      console.log("🎫 Using NFT Gate Policy as Seal policy:", policyId);
    } else {
      // Generate a unique policy ID for this post
      const authorBytes = fromHex(author);
      const timestampBytes = new TextEncoder().encode(Date.now().toString());
      const nonceBytes = crypto.getRandomValues(new Uint8Array(8));
      const policyIdBytes = new Uint8Array([
        ...authorBytes,
        ...timestampBytes,
        ...nonceBytes,
      ]);
      policyId = toHex(policyIdBytes);
      console.log(
        "🔑 Using generated policy ID:",
        policyId.substring(0, 20) + "...",
      );
    }

    const encrypted = await encryptWithSeal(
      suiClient,
      zipData,
      packageId,
      policyId,
    );

    zipData = encrypted.encryptedData;
    sealId = encrypted.sealId;
    console.log("✅ Seal encryption complete!");
    onProgress?.({ step: 3, label: "Encrypting content", status: "completed" });
  } else {
    onProgress?.({ step: 3, label: "Encrypting content", status: "skipped" });
  }

  // Step 4: Upload to Walrus
  onProgress?.({ step: 4, label: "Uploading to Walrus", status: "active" });
  console.log("\n☁️  [STEP 4] Uploading to Walrus...");
  blobId = await uploadToWalrusViaApi(zipData);
  console.log("✅ Upload successful! Blob ID:", blobId);
  onProgress?.({ step: 4, label: "Uploading to Walrus", status: "completed" });

  // Step 5: Update on-chain
  if (isOnChainMode()) {
    onProgress?.({ step: 5, label: "Minting NFT", status: "active" });
    console.log("\n⛓️  [STEP 5] Updating NFT on Sui blockchain...");

    const markedSummary = `${summary || ""}`.trim();
    const onChainTags = ["type:blog", ...tags];

    const updateTx = updatePostTx(
      postId,
      title,
      blobId,
      sealId,
      originalSize,
      thumbnail || "",
      markedSummary,
      onChainTags,
    );

    const result = await signAndExecute({ transaction: updateTx });
    console.log("✅ Post updated on-chain! Digest:", result.digest);

    onProgress?.({ step: 5, label: "Minting NFT", status: "completed" });

    // Step 6: Done
    onProgress?.({ step: 6, label: "Done", status: "completed" });
    console.log("\n" + "=".repeat(60));
    console.log("🎉 [SUCCESS] Post updated successfully!");
    console.log("=".repeat(60));

    return {
      id: postId,
      author,
      title,
      cid: blobId,
      seal_id: sealId,
      is_encrypted: isEncrypted,
      content_size: originalSize,
      thumbnail: thumbnail || "",
      summary: summary || "",
      created_at: Date.now(),
    };
  }

  throw new Error("Update only supported in on-chain mode");
}

/**
 * Get full post content from Walrus
 * Handles both encrypted and public posts
 */
export async function getPostContent(
  cid: string,
  sealId?: string,
  userAddress?: string,
  signPersonalMessage?: SignPersonalMessageFunction,
): Promise<PostZipContent> {
  console.log("\n" + "=".repeat(60));
  console.log("📖 [READ POST] Starting to read post");
  console.log("=".repeat(60));
  console.log("📦 Blob ID:", cid);
  console.log("🔒 Has Seal ID:", sealId ? "Yes" : "No");

  // Download from Walrus
  console.log("\n☁️  [STEP 1] Downloading from Walrus...");
  let data = await downloadFromWalrusViaApi(cid);
  console.log("✅ Downloaded:", data.length, "bytes");

  // Decrypt if encrypted
  if (sealId && sealId.length > 0) {
    console.log("\n🔐 [STEP 2] Decrypting content with Seal SDK...");
    if (!userAddress || !signPersonalMessage) {
      throw new Error("Authentication required to decrypt this post");
    }

    const packageId = getPackageIds().blogPostNft;
    if (!packageId) {
      throw new Error("Blog post contract not configured");
    }

    // Create session key for decryption
    const sessionKey = await createSessionKey(
      suiClient,
      userAddress,
      packageId,
      signPersonalMessage,
    );

    // Decrypt the data
    data = await decryptWithSeal(
      suiClient,
      data,
      packageId,
      sealId,
      sessionKey,
    );
    console.log("✅ Decryption successful!");
    console.log("   - Decrypted size:", data.length, "bytes");
  }

  // Extract zip content
  console.log("\n📦 [STEP 3] Extracting ZIP and parsing BlockNote content...");
  const content = await extractPostZip(data);
  console.log("✅ Extraction successful!");
  console.log("   - Blocks count:", content.blocks.length);
  console.log("   - Metadata:", JSON.stringify(content.metadata));
  console.log("\n" + "=".repeat(60));
  console.log("🎉 [SUCCESS] Post read complete!");
  console.log("=".repeat(60) + "\n");

  return content;
}

/**
 * Legacy: Get post content for old IPFS posts
 * For backward compatibility with posts created before Walrus migration
 */
export async function getLegacyPostContent(
  cid: string,
): Promise<{ content: string }> {
  // Check if this is an IPFS CID
  if (!isWalrusBlobId(cid)) {
    // Old IPFS post - fetch from gateway
    const response = await fetch(`https://gateway.pinata.cloud/ipfs/${cid}`);
    if (!response.ok) {
      throw new Error("Failed to fetch from IPFS");
    }
    return response.json();
  }

  throw new Error("Not a legacy IPFS post");
}

/**
 * Delete a post (burns NFT on-chain)
 * Note: Walrus content cannot be deleted, but the NFT is burned
 * @param postId - The post/NFT object ID
 * @param signAndExecute - Wallet sign function
 */
export async function deletePost(
  postId: string,
  signAndExecute: SignAndExecuteFunction,
): Promise<boolean> {
  try {
    // Burn the NFT on-chain
    if (isOnChainMode()) {
      const burnTx = burnPostTx(postId);
      await signAndExecute({ transaction: burnTx });
    }

    return true;
  } catch (error) {
    console.error("Error deleting post:", error);
    throw error;
  }
}

// ===== Collectible Post Functions =====

// 1 SUI = 1_000_000_000 MIST
const MIST_PER_SUI = BigInt(1_000_000_000);

/**
 * Create a collectible post that others can mint editions of
 */
export async function createCollectiblePost(
  input: CreateCollectiblePostInput,
  signAndExecute: SignAndExecuteFunction,
  onProgress?: PublishProgressCallback,
): Promise<Post> {
  const {
    title,
    blocks,
    author,
    isEncrypted = false,
    mintPrice,
    maxEditions,
    thumbnail,
    summary,
    tags = [],
    accessPolicies = [],
  } = input;
  const created_at = Date.now();

  // Step 1: Preparing content
  onProgress?.({ step: 1, label: "Preparing content", status: "active" });
  const zipContent: PostZipContent = {
    blocks,
    metadata: {
      title,
      author,
      createdAt: created_at,
      version: 1,
      // Note: thumbnail and summary are stored on-chain, not in ZIP
    },
  };
  onProgress?.({ step: 1, label: "Preparing content", status: "completed" });

  // Step 2: Compressing data
  onProgress?.({ step: 2, label: "Compressing data", status: "active" });
  let zipData = await createPostZip(zipContent);
  const originalSize = zipData.length;
  onProgress?.({ step: 2, label: "Compressing data", status: "completed" });

  // Variables for on-chain storage
  let blobId: string;
  let sealId = "";

  // Step 3: Encrypt if requested
  if (isEncrypted) {
    onProgress?.({ step: 3, label: "Encrypting content", status: "active" });
    const packageId = getPackageIds().blogPostNft;
    if (!packageId) {
      throw new Error("Blog post contract not configured");
    }

    // Generate a unique policy ID for this post (must be valid hex bytes)
    // Combine author address bytes with timestamp and nonce for uniqueness
    const authorBytes = fromHex(author);
    const timestampBytes = new TextEncoder().encode(created_at.toString());
    const nonceBytes = crypto.getRandomValues(new Uint8Array(8));
    const policyIdBytes = new Uint8Array([
      ...authorBytes,
      ...timestampBytes,
      ...nonceBytes,
    ]);
    const policyId = toHex(policyIdBytes);

    const encrypted = await encryptWithSeal(
      suiClient,
      zipData,
      packageId,
      policyId,
    );

    zipData = encrypted.encryptedData;
    sealId = encrypted.sealId;
    onProgress?.({ step: 3, label: "Encrypting content", status: "completed" });
  } else {
    onProgress?.({ step: 3, label: "Encrypting content", status: "skipped" });
  }

  // Step 4: Upload to Walrus
  onProgress?.({ step: 4, label: "Uploading to Walrus", status: "active" });
  blobId = await uploadToWalrusViaApi(zipData);
  onProgress?.({ step: 4, label: "Uploading to Walrus", status: "completed" });

  // Step 5: Minting NFT
  onProgress?.({ step: 5, label: "Minting NFT", status: "active" });

  // Check if user has profile, create if not
  let profile = await getProfileByOwner(author);

  if (!profile) {
    const profileTx = createProfileTx("Anonymous", "");
    await signAndExecute({ transaction: profileTx });
    await new Promise((resolve) => setTimeout(resolve, 2000));
    profile = await getProfileByOwner(author);

    if (!profile) {
      throw new Error("Failed to create profile");
    }
  }

  // Get fresh profile reference to avoid version mismatch
  const freshProfileRef = await getFreshProfileRef(profile.id);
  if (!freshProfileRef) {
    throw new Error("Failed to get fresh profile reference");
  }

  // Convert SUI to MIST
  const mintPriceMist = BigInt(Math.floor(mintPrice * 1_000_000_000));

  // Create collectible post on-chain (thumbnail + summary stored on-chain)
  // Add content type marker to summary for filtering (backwards compat)
  const markedSummary = `[type:blog] ${summary || ""}`.trim();
  // Prepare on-chain tags - always include type:blog
  const onChainTags = ["type:blog", ...tags];
  const postTx = createCollectiblePostTx(
    freshProfileRef,
    title,
    blobId,
    sealId,
    originalSize,
    thumbnail || "",
    markedSummary,
    onChainTags,
    mintPriceMist,
    BigInt(maxEditions),
    accessPolicies,
    [], // actionPolicies - empty for now
  );
  const result = await signAndExecute({ transaction: postTx });

  // Query transaction to get created object ID
  const txResponse = await suiClient.waitForTransaction({
    digest: result.digest,
    options: { showEffects: true, showObjectChanges: true },
  });

  // Extract post ID from created objects
  let postId = result.digest; // fallback

  // Try objectChanges first (more reliable)
  if (txResponse.objectChanges) {
    const createdObject = txResponse.objectChanges.find(
      (change) =>
        change.type === "created" &&
        (change.objectType?.includes("ContentNFT") ||
          change.objectType?.includes("BlogPostNFT")),
    );
    if (createdObject && "objectId" in createdObject) {
      postId = createdObject.objectId;
    }
  }

  // Fallback to effects.created if objectChanges didn't work
  if (postId === result.digest && txResponse.effects?.created) {
    const created = txResponse.effects.created;
    if (Array.isArray(created) && created.length > 0) {
      const firstCreated = created[0];
      if (firstCreated?.reference?.objectId) {
        postId = firstCreated.reference.objectId;
      }
    }
  }

  onProgress?.({ step: 5, label: "Minting NFT", status: "completed" });

  // Step 6: Done
  onProgress?.({ step: 6, label: "Done", status: "completed" });

  return {
    id: postId,
    author,
    title,
    cid: blobId,
    seal_id: sealId,
    is_encrypted: isEncrypted,
    content_size: originalSize,
    thumbnail: thumbnail || "",
    summary: summary || "",
    created_at,
  };
}

/**
 * Mint an edition of a collectible post
 */
export async function mintEdition(
  mintConfigId: string,
  mintPrice: bigint,
  signAndExecute: SignAndExecuteFunction,
): Promise<string> {
  const tx = mintEditionWithAmountTx(mintConfigId, mintPrice);
  const result = await signAndExecute({ transaction: tx });

  // Query transaction to get minted NFT ID
  const txResponse = await suiClient.waitForTransaction({
    digest: result.digest,
    options: { showEffects: true, showObjectChanges: true },
  });

  // Try objectChanges first
  if (txResponse.objectChanges) {
    const createdObject = txResponse.objectChanges.find(
      (change) =>
        change.type === "created" && change.objectType?.includes("EditionNFT"),
    );
    if (createdObject && "objectId" in createdObject) {
      return createdObject.objectId;
    }
  }

  // Fallback to effects.created
  if (txResponse.effects?.created && txResponse.effects.created.length > 0) {
    const firstCreated = txResponse.effects.created[0];
    if (firstCreated?.reference?.objectId) {
      return firstCreated.reference.objectId;
    }
  }

  return result.digest;
}

/**
 * Get mint config for a post
 */
export async function getPostMintConfig(
  postId: string,
): Promise<MintConfig | null> {
  return getMintConfigByPostId(postId);
}

/**
 * Format MIST to SUI for display
 */
export function formatMistToSui(mist: bigint): string {
  const sui = Number(mist) / Number(MIST_PER_SUI);
  return sui.toFixed(sui < 1 ? 4 : 2);
}

/**
 * Check if current user can decrypt a post
 */
export async function checkCanDecrypt(
  nftId: string,
  userAddress: string,
): Promise<boolean> {
  return canDecrypt(suiClient, nftId, userAddress);
}
