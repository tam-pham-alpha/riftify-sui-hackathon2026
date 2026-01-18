/**
 * Walrus decentralized storage utilities
 */

const WALRUS_PUBLISHER_URL =
  process.env.NEXT_PUBLIC_WALRUS_PUBLISHER_URL ||
  "https://publisher.walrus-testnet.walrus.space";
const WALRUS_AGGREGATOR_URL =
  process.env.NEXT_PUBLIC_WALRUS_AGGREGATOR_URL ||
  "https://aggregator.walrus-testnet.walrus.space";

/**
 * Upload data to Walrus storage
 * @param data - The data to upload (Uint8Array or string)
 * @returns The blob ID from Walrus
 */
export async function uploadToWalrus(data: Uint8Array | string): Promise<string> {
  const body = typeof data === "string" ? new TextEncoder().encode(data) : data;

  // Use epochs=5 for longer storage duration
  const response = await fetch(`${WALRUS_PUBLISHER_URL}/v1/blobs?epochs=5`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/octet-stream",
    },
    body: body as BodyInit,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to upload to Walrus: ${response.status} - ${errorText}`);
  }

  const result = await response.json();

  // Handle both newlyCreated and alreadyCertified responses
  if (result.newlyCreated) {
    return result.newlyCreated.blobObject.blobId;
  } else if (result.alreadyCertified) {
    return result.alreadyCertified.blobId;
  }

  throw new Error("Unexpected Walrus response format");
}

/**
 * Download data from Walrus storage
 * @param blobId - The blob ID to download
 * @returns The downloaded data as Uint8Array
 */
export async function downloadFromWalrus(blobId: string): Promise<Uint8Array> {
  // Use /v1/blobs/{blobId} endpoint
  const response = await fetch(`${WALRUS_AGGREGATOR_URL}/v1/blobs/${blobId}`);

  if (!response.ok) {
    throw new Error(`Failed to download from Walrus: ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

/**
 * Get the public URL for a Walrus blob
 * @param blobId - The blob ID
 * @returns The public URL
 */
export function getWalrusUrl(blobId: string): string {
  return `${WALRUS_AGGREGATOR_URL}/v1/blobs/${blobId}`;
}
