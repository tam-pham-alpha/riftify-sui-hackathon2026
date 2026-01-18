import { SuiClient, getFullnodeUrl } from "@mysten/sui/client";
import { Transaction } from "@mysten/sui/transactions";

// Contract Package IDs - will be set after deployment
const USER_PROFILE_PACKAGE_ID =
  process.env.NEXT_PUBLIC_USER_PROFILE_PACKAGE_ID || "";
const BLOG_POST_NFT_PACKAGE_ID =
  process.env.NEXT_PUBLIC_BLOG_POST_NFT_PACKAGE_ID || "";
const POLICY_CORE_PACKAGE_ID =
  process.env.NEXT_PUBLIC_POLICY_CORE_PACKAGE_ID || "";

// Initialize Sui client
const network = (process.env.NEXT_PUBLIC_SUI_NETWORK || "testnet") as
  | "testnet"
  | "mainnet"
  | "devnet";
export const suiClient = new SuiClient({ url: getFullnodeUrl(network) });

// ===== Policy Types =====
export const POLICY_TYPES = {
  FREE: 0,
  TOKEN_GATE: 1,
  NFT_GATE: 2,
  SUBSCRIPTION: 3,
  OWNER: 4,
  TIME: 5,
  // Action policies
  MINT_EDITION: 100,
  REMIX: 101,
  COMMERCIAL_USE: 102,
  SUBLICENSE: 103,
  TRANSFER_RESTRICTED: 104,
} as const;

// PolicyRef interface matching Move struct
export interface PolicyRef {
  policy_type: number;
  policy_object: string; // address
}

// ===== Profile Functions =====

/**
 * Create a new user profile
 */
export function createProfileTx(username: string, bio: string): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: `${USER_PROFILE_PACKAGE_ID}::user_profile::create_profile_entry`,
    arguments: [tx.pure.string(username), tx.pure.string(bio)],
  });
  return tx;
}

/**
 * Update user profile
 */
export function updateProfileTx(
  profileId: string,
  username: string,
  bio: string,
): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: `${USER_PROFILE_PACKAGE_ID}::user_profile::update_profile_entry`,
    arguments: [
      tx.object(profileId),
      tx.pure.string(username),
      tx.pure.string(bio),
    ],
  });
  return tx;
}

/**
 * Get user profile by owner address
 * Returns profile with full ObjectRef for transaction building
 */
export async function getProfileByOwner(ownerAddress: string) {
  const objects = await suiClient.getOwnedObjects({
    owner: ownerAddress,
    filter: {
      StructType: `${USER_PROFILE_PACKAGE_ID}::user_profile::UserProfile`,
    },
    options: {
      showContent: true,
    },
  });

  if (objects.data.length === 0) {
    return null;
  }

  const profileData = objects.data[0];
  if (profileData.data?.content?.dataType === "moveObject") {
    const fields = profileData.data.content.fields as Record<string, unknown>;
    return {
      id: profileData.data.objectId,
      version: profileData.data.version,
      digest: profileData.data.digest,
      username: fields.username as string,
      bio: fields.bio as string,
      posts_created: Number(fields.posts_created),
      followers: Number(fields.followers),
      following: Number(fields.following),
    };
  }

  return null;
}

/**
 * Get fresh profile object reference (for transaction building)
 * This ensures we have the latest version to avoid object version mismatch errors
 */
export async function getFreshProfileRef(
  profileId: string,
): Promise<{ objectId: string; version: string; digest: string } | null> {
  try {
    const object = await suiClient.getObject({
      id: profileId,
      options: { showContent: true },
    });

    if (object.data) {
      return {
        objectId: object.data.objectId,
        version: object.data.version!,
        digest: object.data.digest!,
      };
    }
    return null;
  } catch (error) {
    console.error("Error fetching fresh profile ref:", error);
    return null;
  }
}

// ===== Post Functions =====

// ObjectRef type for transaction building
export interface ObjectRef {
  objectId: string;
  version: string;
  digest: string;
}

/**
 * Create a new post with Walrus storage and policy-based access control
 * @param profileRef - User's profile object reference (with version for consistency)
 * @param title - Post title
 * @param contentCid - Walrus blob ID
 * @param sealId - Seal encryption ID (empty string for public posts)
 * @param contentSize - Original content size in bytes
 * @param thumbnail - Thumbnail URL or Walrus blob ID (public, for OG tags)
 * @param summary - Short description (public, for OG tags)
 * @param tags - Array of tags for on-chain querying (e.g., ["type:music", "album:Summer"])
 * @param accessPolicies - Array of PolicyRef for access control (defaults to FREE policy)
 * @param actionPolicies - Array of PolicyRef for action permissions (defaults to empty)
 */
export function createPostTx(
  profileRef: ObjectRef | string,
  title: string,
  contentCid: string,
  sealId: string = "",
  contentSize: number = 0,
  thumbnail: string = "",
  summary: string = "",
  tags: string[] = [],
  accessPolicies: PolicyRef[] = [],
  actionPolicies: PolicyRef[] = [],
): Transaction {
  const tx = new Transaction();

  // Use tx.object for mutable reference (mint_content_nft requires &mut UserProfile)
  const profileArg =
    typeof profileRef === "string"
      ? tx.object(profileRef)
      : tx.object(profileRef.objectId);

  // Extract policy types and objects into separate vectors
  // The Move contract constructs PolicyRef internally
  const accessPolicyTypes = accessPolicies.map((p) => p.policy_type);
  const accessPolicyObjects = accessPolicies.map((p) => p.policy_object);
  const actionPolicyTypes = actionPolicies.map((p) => p.policy_type);
  const actionPolicyObjects = actionPolicies.map((p) => p.policy_object);

  tx.moveCall({
    target: `${BLOG_POST_NFT_PACKAGE_ID}::blog_post_nft::mint_content_nft`,
    arguments: [
      profileArg,
      tx.pure.string(title),
      tx.pure.string(contentCid),
      tx.pure.string(sealId),
      tx.pure.u64(contentSize),
      tx.pure.string(thumbnail),
      tx.pure.string(summary),
      tx.pure.vector("string", tags),
      tx.pure.vector("u8", accessPolicyTypes),
      tx.pure.vector("address", accessPolicyObjects),
      tx.pure.vector("u8", actionPolicyTypes),
      tx.pure.vector("address", actionPolicyObjects),
      tx.pure.bool(true), // is_transferable
      tx.pure.u64(1), // edition_size (1 for unique)
      tx.pure.u64(0), // royalty_percentage
    ],
  });
  return tx;
}

/**
 * Create a collectible post that others can mint editions of with policy-based access control
 * @param profileRef - User's profile object reference (with version for consistency)
 * @param title - Post title
 * @param contentCid - Walrus blob ID
 * @param sealId - Seal encryption ID (empty string for public posts)
 * @param contentSize - Original content size in bytes
 * @param thumbnail - Thumbnail URL or Walrus blob ID (public, for OG tags)
 * @param summary - Short description (public, for OG tags)
 * @param tags - Array of tags for on-chain querying (e.g., ["type:music", "album:Summer"])
 * @param mintPrice - Price in MIST (1 SUI = 1_000_000_000 MIST)
 * @param maxEditions - Maximum editions allowed (0 = unlimited)
 * @param accessPolicies - Array of PolicyRef for access control (defaults to FREE policy)
 * @param actionPolicies - Array of PolicyRef for action permissions (defaults to empty)
 */
export function createCollectiblePostTx(
  profileRef: ObjectRef | string,
  title: string,
  contentCid: string,
  sealId: string,
  contentSize: number,
  thumbnail: string,
  summary: string,
  tags: string[],
  mintPrice: bigint,
  maxEditions: bigint,
  accessPolicies: PolicyRef[] = [],
  actionPolicies: PolicyRef[] = [],
): Transaction {
  const tx = new Transaction();

  // Use tx.object for mutable reference (mint_content_nft requires &mut UserProfile)
  const profileArg =
    typeof profileRef === "string"
      ? tx.object(profileRef)
      : tx.object(profileRef.objectId);

  // Extract policy types and objects into separate vectors
  // The Move contract constructs PolicyRef internally
  const accessPolicyTypes = accessPolicies.map((p) => p.policy_type);
  const accessPolicyObjects = accessPolicies.map((p) => p.policy_object);
  const actionPolicyTypes = actionPolicies.map((p) => p.policy_type);
  const actionPolicyObjects = actionPolicies.map((p) => p.policy_object);

  tx.moveCall({
    target: `${BLOG_POST_NFT_PACKAGE_ID}::blog_post_nft::mint_content_nft`,
    arguments: [
      profileArg,
      tx.pure.string(title),
      tx.pure.string(contentCid),
      tx.pure.string(sealId),
      tx.pure.u64(contentSize),
      tx.pure.string(thumbnail),
      tx.pure.string(summary),
      tx.pure.vector("string", tags),
      tx.pure.vector("u8", accessPolicyTypes),
      tx.pure.vector("address", accessPolicyObjects),
      tx.pure.vector("u8", actionPolicyTypes),
      tx.pure.vector("address", actionPolicyObjects),
      tx.pure.bool(true), // is_transferable
      tx.pure.u64(Number(maxEditions)), // edition_size
      tx.pure.u64(0), // royalty_percentage
    ],
  });
  return tx;
}

/**
 * Mint an edition of a collectible post
 * @param mintConfigId - The PostMintConfig object ID
 * @param paymentCoinId - The SUI coin object ID to pay with
 */
export function mintEditionTx(
  mintConfigId: string,
  paymentCoinId: string,
): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: `${BLOG_POST_NFT_PACKAGE_ID}::blog_post_nft::mint_edition`,
    arguments: [tx.object(mintConfigId), tx.object(paymentCoinId)],
  });
  return tx;
}

/**
 * Mint edition with exact SUI amount split from wallet
 */
export function mintEditionWithAmountTx(
  mintConfigId: string,
  amount: bigint,
): Transaction {
  const tx = new Transaction();

  // Split exact amount from gas coin
  const [paymentCoin] = tx.splitCoins(tx.gas, [tx.pure.u64(amount)]);

  tx.moveCall({
    target: `${BLOG_POST_NFT_PACKAGE_ID}::blog_post_nft::mint_edition`,
    arguments: [tx.object(mintConfigId), paymentCoin],
  });
  return tx;
}

/**
 * Update an existing post NFT (owner only)
 * @param postNftId - The ContentNFT object ID to update
 * @param title - Updated post title
 * @param contentCid - Updated Walrus blob ID
 * @param sealId - Updated Seal encryption ID (empty string for public)
 * @param contentSize - Updated content size in bytes
 * @param thumbnail - Updated thumbnail URL or Walrus blob ID
 * @param summary - Updated short description
 * @param tags - Updated array of tags
 */
export function updatePostTx(
  postNftId: string,
  title: string,
  contentCid: string,
  sealId: string,
  contentSize: number,
  thumbnail: string,
  summary: string,
  tags: string[],
): Transaction {
  const tx = new Transaction();

  // Create vector of tags
  const tagsVector = tx.pure.vector("string", tags);

  tx.moveCall({
    target: `${BLOG_POST_NFT_PACKAGE_ID}::blog_post_nft::update_post_entry`,
    arguments: [
      tx.object(postNftId),
      tx.pure.string(title),
      tx.pure.string(contentCid),
      tx.pure.string(sealId),
      tx.pure.u64(contentSize),
      tx.pure.string(thumbnail),
      tx.pure.string(summary),
      tagsVector,
    ],
  });
  return tx;
}
/**
 * Burn/delete a post NFT (owner only)
 * @param postNftId - The ContentNFT object ID to burn
 */
export function burnPostTx(postNftId: string): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: `${BLOG_POST_NFT_PACKAGE_ID}::blog_post_nft::burn_post`,
    arguments: [tx.object(postNftId)],
  });
  return tx;
}

export interface PostFromEvent {
  id: string;
  author: string;
  author_name: string;
  title: string;
  cid: string; // Walrus blob ID (or IPFS CID for old posts)
  seal_id: string; // Seal encryption ID (empty = public)
  is_encrypted: boolean;
  content_size: number;
  thumbnail: string; // Thumbnail URL or Walrus blob ID (public)
  summary: string; // Short description (public)
  tags: string[]; // On-chain tags for querying (e.g., ["type:music", "album:Summer"])
  created_at: number;
  timestamp: number;
}

/**
 * Query all posts from events (filters out deleted posts)
 * Supports both v5 (IPFS) and v6 (Walrus) posts
 */
export async function getPostsFromEvents(
  limit: number = 50,
): Promise<PostFromEvent[]> {
  if (!BLOG_POST_NFT_PACKAGE_ID) {
    console.warn("BLOG_POST_NFT_PACKAGE_ID not set, returning empty array");
    return [];
  }

  try {
    // Query PostCreated events
    const createdEvents = await suiClient.queryEvents({
      query: {
        MoveEventType: `${BLOG_POST_NFT_PACKAGE_ID}::blog_post_nft::PostCreated`,
      },
      order: "descending",
      limit,
    });

    // Query PostDeleted events to filter them out
    const deletedEvents = await suiClient.queryEvents({
      query: {
        MoveEventType: `${BLOG_POST_NFT_PACKAGE_ID}::blog_post_nft::PostDeleted`,
      },
      order: "descending",
      limit: 100,
    });

    // Create set of deleted post IDs
    const deletedPostIds = new Set(
      deletedEvents.data.map((event) => {
        const parsed = event.parsedJson as {
          post_id: string | { id?: string };
        };
        return typeof parsed.post_id === "string"
          ? parsed.post_id
          : parsed.post_id?.id || "";
      }),
    );

    // Filter out deleted posts and map to PostFromEvent
    return createdEvents.data
      .filter((event) => {
        const parsed = event.parsedJson as {
          post_id: string | { id?: string };
        };
        const postId =
          typeof parsed.post_id === "string"
            ? parsed.post_id
            : parsed.post_id?.id || "";
        return !deletedPostIds.has(postId);
      })
      .map((event) => {
        const parsed = event.parsedJson as {
          post_id: string | { id?: string }; // ID type can be string or object
          author: string;
          author_name: string;
          title: string;
          content_cid: string;
          seal_id?: string; // v6+ field
          is_encrypted?: boolean; // v6+ field
          content_size?: string; // v6+ field
          thumbnail?: string; // v7 field
          summary?: string; // v7 field
          tags?: string[]; // v8 field - on-chain tags
          created_at: string;
        };

        // Handle ID type - can be string "0x..." or object { id: "0x..." }
        const postId =
          typeof parsed.post_id === "string"
            ? parsed.post_id
            : parsed.post_id?.id || "";

        console.log("[DEBUG] Post event:", {
          raw_post_id: parsed.post_id,
          resolved_id: postId,
          title: parsed.title,
          tags: parsed.tags,
        });

        return {
          id: postId,
          author: parsed.author,
          author_name: parsed.author_name,
          title: parsed.title,
          cid: parsed.content_cid,
          seal_id: parsed.seal_id || "",
          is_encrypted: parsed.is_encrypted || false,
          content_size: Number(parsed.content_size || 0),
          thumbnail: parsed.thumbnail || "",
          summary: parsed.summary || "",
          tags: parsed.tags || [],
          created_at: Number(parsed.created_at),
          timestamp: Number(event.timestampMs),
        };
      });
  } catch (error) {
    console.error("Error fetching posts from events:", error);
    return [];
  }
}

// Content type markers for filtering
export type ContentType = "music" | "video" | "blog";

/**
 * Extract content type from summary field
 * Format: [type:music] or [type:video] prefix in summary
 */
export function getContentTypeFromSummary(summary: string): ContentType | null {
  const match = summary.match(/^\[type:(music|video|blog)\]/);
  return match ? (match[1] as ContentType) : null;
}

/**
 * Remove content type marker from summary for display
 */
export function getCleanSummary(summary: string): string {
  return summary.replace(/^\[type:(music|video|blog)\]\s*/, "");
}

/**
 * Get posts filtered by content type
 */
export async function getPostsByContentType(
  contentType: ContentType,
  limit: number = 50,
): Promise<PostFromEvent[]> {
  const allPosts = await getPostsFromEvents(limit * 3); // Fetch more to ensure we get enough after filtering

  return allPosts
    .filter((post) => {
      const type = getContentTypeFromSummary(post.summary);
      return type === contentType;
    })
    .slice(0, limit)
    .map((post) => ({
      ...post,
      summary: getCleanSummary(post.summary), // Return clean summary without marker
    }));
}

export interface PostDetails {
  id: string;
  author: string;
  author_name: string;
  title: string;
  cid: string;
  seal_id: string;
  is_encrypted: boolean;
  content_size: number;
  thumbnail: string;
  summary: string;
  tags: string[];
  access_policies: Array<{ policy_type: number; policy_object: string }>;
  access_type: number;
  price: number;
  created_at: number;
}

/**
 * Get post NFT by ID
 */
export async function getPostById(postId: string): Promise<PostDetails | null> {
  try {
    const object = await suiClient.getObject({
      id: postId,
      options: {
        showContent: true,
      },
    });

    if (object.data?.content?.dataType === "moveObject") {
      const fields = object.data.content.fields as Record<string, unknown>;
      const sealId = (fields.seal_id as string) || "";

      // Parse access_policies - it's a vector of PolicyRef structs
      const accessPoliciesRaw = fields.access_policies as
        | Array<{
            fields: { policy_type: number; policy_object: string };
          }>
        | undefined;

      const access_policies = (accessPoliciesRaw || []).map((policy) => ({
        policy_type: policy.fields.policy_type,
        policy_object: policy.fields.policy_object,
      }));

      return {
        id: object.data.objectId,
        author: fields.author as string,
        author_name: fields.author_name as string,
        title: fields.title as string,
        cid: fields.content_cid as string,
        seal_id: sealId,
        is_encrypted: sealId.length > 0,
        content_size: Number(fields.content_size || 0),
        thumbnail: (fields.thumbnail as string) || "",
        summary: (fields.summary as string) || "",
        tags: (fields.tags as string[]) || [],
        access_policies,
        access_type: Number(fields.access_type),
        price: Number(fields.price),
        created_at: Number(fields.created_at),
      };
    }

    return null;
  } catch (error) {
    console.error("Error fetching post by ID:", error);
    return null;
  }
}

// ===== Mint Config Functions =====

export interface MintConfig {
  id: string;
  original_post_id: string;
  content_cid: string;
  seal_id: string;
  title: string;
  author_name: string;
  creator: string;
  mint_price: bigint;
  max_editions: bigint;
  editions_minted: bigint;
  is_active: boolean;
  total_revenue: bigint;
}

/**
 * Get mint config for a post by querying MintConfigCreated events
 */
export async function getMintConfigByPostId(
  postId: string,
): Promise<MintConfig | null> {
  if (!BLOG_POST_NFT_PACKAGE_ID) return null;

  try {
    // Query MintConfigCreated events
    const events = await suiClient.queryEvents({
      query: {
        MoveEventType: `${BLOG_POST_NFT_PACKAGE_ID}::blog_post_nft::MintConfigCreated`,
      },
      order: "descending",
      limit: 100,
    });

    // Find the config for this post
    for (const event of events.data) {
      const parsed = event.parsedJson as {
        config_id: string;
        post_id: string;
        creator: string;
        mint_price: string;
        max_editions: string;
      };

      if (parsed.post_id === postId) {
        // Fetch the actual config object for current state
        return getMintConfigById(parsed.config_id);
      }
    }

    return null;
  } catch (error) {
    console.error("Error fetching mint config:", error);
    return null;
  }
}

/**
 * Get mint config object by ID
 */
export async function getMintConfigById(
  configId: string,
): Promise<MintConfig | null> {
  try {
    const object = await suiClient.getObject({
      id: configId,
      options: {
        showContent: true,
      },
    });

    if (object.data?.content?.dataType === "moveObject") {
      const fields = object.data.content.fields as Record<string, unknown>;
      return {
        id: object.data.objectId,
        original_post_id: fields.original_post_id as string,
        content_cid: fields.content_cid as string,
        seal_id: (fields.seal_id as string) || "",
        title: fields.title as string,
        author_name: fields.author_name as string,
        creator: fields.creator as string,
        mint_price: BigInt(fields.mint_price as string),
        max_editions: BigInt(fields.max_editions as string),
        editions_minted: BigInt(fields.editions_minted as string),
        is_active: fields.is_active as boolean,
        total_revenue: BigInt(fields.total_revenue as string),
      };
    }

    return null;
  } catch (error) {
    console.error("Error fetching mint config by ID:", error);
    return null;
  }
}

/**
 * Get all collectible posts with their mint configs
 */
export async function getCollectiblePosts(limit: number = 50) {
  if (!BLOG_POST_NFT_PACKAGE_ID) return [];

  try {
    const events = await suiClient.queryEvents({
      query: {
        MoveEventType: `${BLOG_POST_NFT_PACKAGE_ID}::blog_post_nft::MintConfigCreated`,
      },
      order: "descending",
      limit,
    });

    const configs = await Promise.all(
      events.data.map(async (event) => {
        const parsed = event.parsedJson as {
          config_id: string;
          post_id: string;
          creator: string;
          mint_price: string;
          max_editions: string;
        };

        const config = await getMintConfigById(parsed.config_id);
        return config;
      }),
    );

    return configs.filter((c): c is MintConfig => c !== null);
  } catch (error) {
    console.error("Error fetching collectible posts:", error);
    return [];
  }
}

// ===== Profile Query Functions =====

export interface ProfileFromEvent {
  id: string;
  owner: string;
  username: string;
  bio: string;
  timestamp: number;
}

/**
 * Query all profiles from ProfileCreated events
 * Note: This returns data from creation time, use getProfilesWithCurrentData for current data
 */
export async function getProfilesFromEvents(
  limit: number = 50,
): Promise<ProfileFromEvent[]> {
  if (!USER_PROFILE_PACKAGE_ID) {
    console.warn("USER_PROFILE_PACKAGE_ID not set, returning empty array");
    return [];
  }

  try {
    // Query ProfileCreated events
    const createdEvents = await suiClient.queryEvents({
      query: {
        MoveEventType: `${USER_PROFILE_PACKAGE_ID}::user_profile::ProfileCreated`,
      },
      order: "descending",
      limit,
    });

    // Get profile IDs and timestamps from events
    const profileInfos = createdEvents.data.map((event) => {
      const parsed = event.parsedJson as {
        profile_id: string;
        owner: string;
        username: string;
        bio: string;
      };
      return {
        id: parsed.profile_id,
        owner: parsed.owner,
        timestamp: Number(event.timestampMs),
      };
    });

    // Fetch current profile data from chain objects
    if (profileInfos.length === 0) return [];

    const profileIds = profileInfos.map((p) => p.id);
    const objects = await suiClient.multiGetObjects({
      ids: profileIds,
      options: { showContent: true },
    });

    return objects
      .map((obj, index) => {
        if (obj.data?.content?.dataType === "moveObject") {
          const fields = obj.data.content.fields as Record<string, unknown>;
          return {
            id: profileInfos[index].id,
            owner: profileInfos[index].owner,
            username: fields.username as string,
            bio: fields.bio as string,
            timestamp: profileInfos[index].timestamp,
          };
        }
        return null;
      })
      .filter((p): p is ProfileFromEvent => p !== null);
  } catch (error) {
    console.error("Error fetching profiles from events:", error);
    return [];
  }
}

/**
 * Get profile by username (searches through all profiles with current data)
 */
export async function getProfileByUsername(
  username: string,
): Promise<ProfileFromEvent | null> {
  const profiles = await getProfilesFromEvents(100);
  return (
    profiles.find((p) => p.username.toLowerCase() === username.toLowerCase()) ||
    null
  );
}

/**
 * Get posts by author address
 */
export async function getPostsByAuthor(
  authorAddress: string,
): Promise<PostFromEvent[]> {
  const allPosts = await getPostsFromEvents(100);
  return allPosts.filter(
    (p) => p.author.toLowerCase() === authorAddress.toLowerCase(),
  );
}

// ===== Utility Functions =====

/**
 * Check if contracts are configured
 */
export function isContractsConfigured(): boolean {
  return Boolean(USER_PROFILE_PACKAGE_ID && BLOG_POST_NFT_PACKAGE_ID);
}

/**
 * Get package IDs for debugging
 */
export function getPackageIds() {
  return {
    userProfile: USER_PROFILE_PACKAGE_ID,
    blogPostNft: BLOG_POST_NFT_PACKAGE_ID,
  };
}

/**
 * Check if a content ID looks like a Walrus blob ID or IPFS CID
 * Used for backward compatibility with old posts
 */
export function isWalrusBlobId(contentId: string): boolean {
  // IPFS CIDs typically start with "Qm" (v0) or "baf" (v1: bafy, bafk, bafz, etc.)
  // Walrus blob IDs are different format (base64-like)
  return !contentId.startsWith("Qm") && !contentId.startsWith("baf");
}
