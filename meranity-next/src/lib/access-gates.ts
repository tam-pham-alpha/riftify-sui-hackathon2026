/**
 * Access Gates - NFT Gate Policy interactions
 * Allows creators to gate content behind NFT ownership
 */

import { SuiClient } from "@mysten/sui/client";
import { Transaction } from "@mysten/sui/transactions";
import { suiClient } from "./sui";

// Access Policies Package ID
const ACCESS_POLICIES_PACKAGE_ID =
  process.env.NEXT_PUBLIC_ACCESS_POLICIES_PACKAGE_ID || "";

export interface NFTGatePolicy {
  id: string;
  creator: string;
  mint_price: bigint;
  total_minted: number;
  is_active: boolean;
}

export interface GateNFT {
  id: string;
  policy_id: string;
  holder: string;
  minted_at: number;
}

/**
 * Create a new NFT Gate Policy
 * @param mintPrice - Price in SUI (will be converted to MIST)
 * @returns Transaction to create and share the policy
 */
export function createNFTGatePolicyTx(mintPrice: number): Transaction {
  const tx = new Transaction();

  // Convert SUI to MIST (1 SUI = 1_000_000_000 MIST)
  const mintPriceMist = BigInt(Math.floor(mintPrice * 1_000_000_000));

  tx.moveCall({
    target: `${ACCESS_POLICIES_PACKAGE_ID}::nft_gate_policy::create_and_share`,
    arguments: [tx.pure.u64(mintPriceMist)],
  });

  return tx;
}

/**
 * Mint a Gate NFT to gain access
 * @param policyId - The NFT Gate Policy object ID
 * @param mintPrice - Payment amount in MIST
 * @returns Transaction to mint the gate NFT
 */
export function mintGateNFTTx(
  policyId: string,
  mintPrice: bigint,
): Transaction {
  const tx = new Transaction();

  // Split coin for payment
  const [coin] = tx.splitCoins(tx.gas, [tx.pure.u64(mintPrice)]);

  tx.moveCall({
    target: `${ACCESS_POLICIES_PACKAGE_ID}::nft_gate_policy::mint_gate_nft`,
    arguments: [tx.object(policyId), coin],
  });

  return tx;
}

/**
 * Toggle policy active status (creator only)
 */
export function setActiveTx(policyId: string, isActive: boolean): Transaction {
  const tx = new Transaction();

  tx.moveCall({
    target: `${ACCESS_POLICIES_PACKAGE_ID}::nft_gate_policy::set_active`,
    arguments: [tx.object(policyId), tx.pure.bool(isActive)],
  });

  return tx;
}

/**
 * Get NFT Gate Policy details by ID
 */
export async function getNFTGatePolicy(
  policyId: string,
): Promise<NFTGatePolicy | null> {
  try {
    const object = await suiClient.getObject({
      id: policyId,
      options: { showContent: true },
    });

    if (object.data?.content?.dataType === "moveObject") {
      const fields = object.data.content.fields as Record<string, unknown>;
      return {
        id: object.data.objectId,
        creator: fields.creator as string,
        mint_price: BigInt(fields.mint_price as string),
        total_minted: Number(fields.total_minted),
        is_active: fields.is_active as boolean,
      };
    }

    return null;
  } catch (error) {
    console.error("Failed to fetch NFT Gate Policy:", error);
    return null;
  }
}

/**
 * Get all Gate NFTs owned by a user for a specific policy
 */
export async function getUserGateNFTs(
  userAddress: string,
  policyId?: string,
): Promise<GateNFT[]> {
  try {
    const objects = await suiClient.getOwnedObjects({
      owner: userAddress,
      filter: {
        StructType: `${ACCESS_POLICIES_PACKAGE_ID}::nft_gate_policy::GateNFT`,
      },
      options: {
        showContent: true,
      },
    });

    const gateNFTs: GateNFT[] = [];

    for (const obj of objects.data) {
      if (obj.data?.content?.dataType === "moveObject") {
        const fields = obj.data.content.fields as Record<string, unknown>;
        const nftPolicyId = fields.policy_id as string;

        // Filter by policy ID if specified
        if (!policyId || nftPolicyId === policyId) {
          gateNFTs.push({
            id: obj.data.objectId,
            policy_id: nftPolicyId,
            holder: fields.holder as string,
            minted_at: Number(fields.minted_at),
          });
        }
      }
    }

    return gateNFTs;
  } catch (error) {
    console.error("Failed to fetch Gate NFTs:", error);
    return [];
  }
}

/**
 * Check if user owns a Gate NFT for a specific policy
 */
export async function hasGateNFT(
  userAddress: string,
  policyId: string,
): Promise<boolean> {
  const gateNFTs = await getUserGateNFTs(userAddress, policyId);
  return gateNFTs.length > 0;
}

/**
 * Get user's GateNFT object ID for a specific policy
 * Returns the first GateNFT found (users typically have one per policy)
 */
export async function getUserGateNFTId(
  userAddress: string,
  policyId: string,
): Promise<string | null> {
  const gateNFTs = await getUserGateNFTs(userAddress, policyId);
  return gateNFTs.length > 0 ? gateNFTs[0].id : null;
}

/**
 * Format MIST to SUI for display
 */
export function formatMistToSui(mist: bigint): string {
  const sui = Number(mist) / 1_000_000_000;
  return sui.toFixed(sui < 1 ? 4 : 2);
}

/**
 * Check if access policies package is configured
 */
export function isAccessPoliciesConfigured(): boolean {
  return ACCESS_POLICIES_PACKAGE_ID.length > 0;
}

/**
 * Get all NFT Gate Policies created by a user
 * NFTGatePolicy is a shared object, so we query events instead of owned objects
 */
export async function getUserCreatedPolicies(
  userAddress: string,
): Promise<NFTGatePolicy[]> {
  try {
    // Query NFTGatePolicyCreatedEvent events where creator = userAddress
    const events = await suiClient.queryEvents({
      query: {
        MoveEventType: `${ACCESS_POLICIES_PACKAGE_ID}::nft_gate_policy::NFTGatePolicyCreatedEvent`,
      },
    });

    const policies: NFTGatePolicy[] = [];

    for (const event of events.data) {
      const parsedJson = event.parsedJson as {
        policy_id: string;
        creator: string;
        mint_price: string;
      };

      // Filter by creator
      if (parsedJson.creator !== userAddress) continue;

      // Fetch the actual policy object to get current state
      try {
        const policyObj = await suiClient.getObject({
          id: parsedJson.policy_id,
          options: {
            showContent: true,
          },
        });

        if (policyObj.data?.content?.dataType === "moveObject") {
          const fields = policyObj.data.content.fields as Record<
            string,
            unknown
          >;
          policies.push({
            id: parsedJson.policy_id,
            creator: fields.creator as string,
            mint_price: BigInt(fields.mint_price as string),
            total_minted: Number(fields.total_minted),
            is_active: fields.is_active as boolean,
          });
        }
      } catch (err) {
        console.error(`Failed to fetch policy ${parsedJson.policy_id}:`, err);
      }
    }

    return policies;
  } catch (error) {
    console.error("Failed to fetch user's gate policies:", error);
    return [];
  }
}
