/**
 * IPFS utilities for uploading and fetching content
 * Uses Pinata as the IPFS provider
 */

export interface PostContent {
  title: string;
  content: string; // markdown
  author: string;
  created_at: number;
}

/**
 * Upload post content to IPFS via API route
 * Returns the CID of the uploaded content
 */
export async function uploadToIPFS(data: PostContent): Promise<string> {
  const response = await fetch("/api/ipfs/upload", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to upload to IPFS");
  }

  const result = await response.json();
  return result.cid;
}

/**
 * Fetch post content from IPFS gateway
 */
export async function fetchFromIPFS(cid: string): Promise<PostContent> {
  const gatewayUrl = process.env.NEXT_PUBLIC_GATEWAY_URL;

  // Try multiple gateways as fallback
  const gateways = [
    gatewayUrl ? `https://${gatewayUrl}/ipfs/${cid}` : null,
    `https://gateway.pinata.cloud/ipfs/${cid}`,
    `https://ipfs.io/ipfs/${cid}`,
    `https://cloudflare-ipfs.com/ipfs/${cid}`,
  ].filter(Boolean) as string[];

  let lastError: Error | null = null;

  for (const gateway of gateways) {
    try {
      const response = await fetch(gateway, {
        next: { revalidate: 60 }, // Cache for 60 seconds
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      return data as PostContent;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      continue; // Try next gateway
    }
  }

  throw lastError || new Error("Failed to fetch from IPFS");
}

/**
 * Get the IPFS gateway URL for a CID
 */
export function getIPFSUrl(cid: string): string {
  const gatewayUrl = process.env.NEXT_PUBLIC_GATEWAY_URL;
  if (gatewayUrl) {
    return `https://${gatewayUrl}/ipfs/${cid}`;
  }
  return `https://gateway.pinata.cloud/ipfs/${cid}`;
}

export interface IPFSFileInfo {
  cid: string;
  name: string;
  size: number;
  created_at: string;
  keyvalues: Record<string, string>;
}

export interface ListByWalletResponse {
  files: IPFSFileInfo[];
  count: number;
  groupId?: string;
  groupName?: string;
}

/**
 * List all posts from a specific wallet address
 */
export async function listPostsByWallet(walletAddress: string): Promise<ListByWalletResponse> {
  const response = await fetch(`/api/ipfs/list?wallet=${encodeURIComponent(walletAddress)}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to list posts");
  }

  return response.json();
}

export interface IPFSPost {
  id: string;
  cid: string;
  name: string;
  size: number;
  created_at: number;
  author: string;
  title: string;
}

export interface AllPostsResponse {
  posts: IPFSPost[];
  count: number;
}

/**
 * List all posts from Pinata (across all wallets)
 */
export async function listAllPosts(): Promise<AllPostsResponse> {
  const response = await fetch("/api/ipfs/posts");

  if (!response.ok) {
    console.error("Failed to fetch posts from IPFS");
    return { posts: [], count: 0 };
  }

  return response.json();
}
