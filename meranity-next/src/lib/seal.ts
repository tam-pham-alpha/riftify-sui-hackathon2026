/**
 * Seal encryption utilities for NFT-gated content
 *
 * Seal is a threshold encryption system on Sui that allows
 * content to be encrypted so only NFT holders can decrypt.
 */

import { SuiClient } from "@mysten/sui/client";
import { hasGateNFT } from "./access-gates";

// Session key type
export interface SessionKey {
  id: string;
  packageId: string;
  address: string;
}

// Encryption result type
export interface EncryptionResult {
  encryptedData: Uint8Array;
  sealId: string;
}

// Sign personal message function type
export type SignPersonalMessageFunction = (params: {
  message: Uint8Array;
}) => Promise<{ signature: string }>;

/**
 * Create a session key for decryption
 * This allows the user to prove NFT ownership for decryption
 */
export async function createSessionKey(
  suiClient: SuiClient,
  userAddress: string,
  packageId: string,
  signPersonalMessage: SignPersonalMessageFunction,
): Promise<SessionKey> {
  // TODO: Implement actual Seal session key creation
  // For now, return a placeholder
  console.log("[Seal] Creating session key for:", userAddress);
  return {
    id: `session_${userAddress}_${Date.now()}`,
    packageId,
    address: userAddress,
  };
}

/**
 * Encrypt content with Seal so only NFT holders can decrypt
 * @param suiClient - Sui client instance
 * @param data - The data to encrypt
 * @param packageId - The package ID
 * @param policyId - The policy ID for encryption
 * @returns Encrypted data and seal ID
 */
export async function encryptWithSeal(
  suiClient: SuiClient,
  data: Uint8Array,
  packageId: string,
  policyId: string,
): Promise<EncryptionResult> {
  // TODO: Implement actual Seal encryption
  // For now, return data with a simple marker (NOT secure, placeholder only)
  console.log(`[Seal] Encrypting data for policy: ${policyId}`);

  // Generate a unique seal ID
  const sealId = `seal_${policyId}_${Date.now()}`;

  // Use length-prefixed format to avoid issues with binary data
  // Format: [4 bytes header length][header bytes][data bytes]
  const headerStr = `SEAL:${sealId}`;
  const headerBytes = new TextEncoder().encode(headerStr);
  const headerLength = headerBytes.length;

  // Create length prefix (4 bytes, big-endian)
  const lengthPrefix = new Uint8Array(4);
  lengthPrefix[0] = (headerLength >> 24) & 0xff;
  lengthPrefix[1] = (headerLength >> 16) & 0xff;
  lengthPrefix[2] = (headerLength >> 8) & 0xff;
  lengthPrefix[3] = headerLength & 0xff;

  // Combine: [4 bytes length][header][data]
  const encryptedData = new Uint8Array(4 + headerLength + data.length);
  encryptedData.set(lengthPrefix, 0);
  encryptedData.set(headerBytes, 4);
  encryptedData.set(data, 4 + headerLength);

  console.log(
    `[Seal] Header length: ${headerLength}, Total size: ${encryptedData.length}`,
  );

  return {
    encryptedData,
    sealId,
  };
}

/**
 * Decrypt Seal-encrypted content
 * @param suiClient - Sui client instance
 * @param encryptedData - The encrypted data
 * @param packageId - The package ID
 * @param sealId - The seal ID
 * @param sessionKey - The session key proving NFT ownership
 * @returns Decrypted data as Uint8Array
 */
export async function decryptWithSeal(
  suiClient: SuiClient,
  encryptedData: Uint8Array,
  packageId: string,
  sealId: string,
  sessionKey: SessionKey,
): Promise<Uint8Array> {
  console.log(`[Seal] Decrypting with seal ID: ${sealId}`);
  console.log(`[Seal] Encrypted data size: ${encryptedData.length} bytes`);

  // Extract policy ID from seal ID (format: seal_<policyId>_<timestamp>)
  const policyIdMatch = sealId.match(/^seal_([^_]+)_/);
  if (policyIdMatch && policyIdMatch[1]) {
    const policyId = policyIdMatch[1];
    console.log(`[Seal] Extracted policy ID: ${policyId}`);

    // Check if this is an NFT Gate Policy (starts with 0x and is a valid address)
    if (policyId.startsWith("0x") && policyId.length > 10) {
      console.log(`[Seal] Verifying NFT Gate Policy ownership...`);

      // Verify user owns a GateNFT for this policy
      const hasNFT = await hasGateNFT(sessionKey.address, policyId);

      if (!hasNFT) {
        console.error(
          `[Seal] Access denied: User does not own a GateNFT for policy ${policyId}`,
        );
        throw new Error(
          "Access denied: You need to own an Access Pass NFT to decrypt this content. Please mint one first.",
        );
      }

      console.log(`[Seal] ✅ NFT Gate Policy verification passed`);
    }
  }

  // Try new length-prefixed format first
  // Format: [4 bytes header length][header bytes][data bytes]
  if (encryptedData.length >= 4) {
    const headerLength =
      (encryptedData[0] << 24) |
      (encryptedData[1] << 16) |
      (encryptedData[2] << 8) |
      encryptedData[3];

    // Sanity check: header length should be reasonable (< 1KB for a seal ID)
    if (
      headerLength > 0 &&
      headerLength < 1024 &&
      encryptedData.length > 4 + headerLength
    ) {
      const headerBytes = encryptedData.slice(4, 4 + headerLength);
      const headerStr = new TextDecoder().decode(headerBytes);

      if (headerStr.startsWith("SEAL:")) {
        console.log(
          `[Seal] Found length-prefixed format, header: ${headerStr.substring(0, 50)}...`,
        );
        const data = encryptedData.slice(4 + headerLength);
        console.log(`[Seal] Decrypted data size: ${data.length} bytes`);
        return data;
      }
    }
  }

  // Fallback: try old colon-separated format for backward compatibility
  // Only check first 100 bytes to avoid scanning entire binary data
  const first100 = encryptedData.slice(0, Math.min(100, encryptedData.length));
  const first100Str = new TextDecoder().decode(first100);

  if (first100Str.startsWith("SEAL:")) {
    console.log(`[Seal] Found old colon-separated format`);
    // Old format: SEAL:sealId:data
    // Find the second colon in the header portion only
    const expectedHeader = `SEAL:${sealId}:`;
    const headerBytes = new TextEncoder().encode(expectedHeader);

    if (encryptedData.length > headerBytes.length) {
      // Verify header matches
      const actualHeader = new TextDecoder().decode(
        encryptedData.slice(0, headerBytes.length),
      );
      if (actualHeader === expectedHeader) {
        const data = encryptedData.slice(headerBytes.length);
        console.log(`[Seal] Decrypted data size: ${data.length} bytes`);
        return data;
      }
    }
  }

  // If not our format, return as-is (might be actually encrypted)
  console.log(`[Seal] Unknown format, returning as-is`);
  return encryptedData;
}

/**
 * Check if the current user can decrypt content
 * @param suiClient - Sui client instance
 * @param nftId - The NFT object ID
 * @param userAddress - The user's wallet address
 * @returns Whether the user can decrypt
 */
export async function canDecrypt(
  suiClient: SuiClient,
  nftId: string,
  userAddress: string,
): Promise<boolean> {
  // TODO: Implement actual NFT ownership check
  // For now, check if user owns the NFT
  try {
    const object = await suiClient.getObject({
      id: nftId,
      options: { showOwner: true },
    });

    const owner = object.data?.owner;
    if (owner && typeof owner === "object" && "AddressOwner" in owner) {
      const addressOwner = owner.AddressOwner;
      return addressOwner.toLowerCase() === userAddress.toLowerCase();
    }

    return false;
  } catch (error) {
    console.error("[Seal] Error checking ownership:", error);
    return false;
  }
}
