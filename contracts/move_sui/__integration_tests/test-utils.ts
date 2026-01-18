import { SuiClient } from "@mysten/sui/client";
import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { fromHex } from "@mysten/sui/utils";

// Test account interface
export interface TestAccount {
  keypair: Ed25519Keypair;
  address: string;
  profileId: string | null;
}

/**
 * Load or create a test account
 * @param privateKey - Optional hex-encoded private key (64 chars)
 * @param seed - Seed string for deterministic key generation if privateKey not provided
 * @returns TestAccount with keypair, address, and profileId
 */
export async function loadTestAccount(
  privateKey: string | undefined,
  seed: string,
): Promise<TestAccount> {
  let keypair: Ed25519Keypair;

  if (privateKey) {
    // Load from private key (hex format)
    const privateKeyBytes = fromHex(privateKey);
    keypair = Ed25519Keypair.fromSecretKey(privateKeyBytes);
  } else {
    // Generate deterministic keypair from seed
    // For testing only - in production use proper key management
    const seedBytes = new TextEncoder().encode(seed);
    const hash = await crypto.subtle.digest("SHA-256", seedBytes);
    keypair = Ed25519Keypair.fromSecretKey(new Uint8Array(hash));
  }

  return {
    keypair,
    address: keypair.getPublicKey().toSuiAddress(),
    profileId: null,
  };
}

/**
 * Request devnet tokens from faucet
 * @param address - Sui address to fund
 * @param retries - Number of retry attempts (default: 2)
 */
export async function requestDevnetTokens(
  address: string,
  retries: number = 2,
): Promise<void> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch("https://faucet.devnet.sui.io/gas", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          FixedAmountRequest: {
            recipient: address,
          },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Faucet request failed (${response.status}): ${errorText}`,
        );
      }

      const data = await response.json();
      console.log("✓ Faucet request successful");

      // Wait for tokens to arrive
      await new Promise((resolve) => setTimeout(resolve, 3000));
      return;
    } catch (error) {
      if (attempt < retries) {
        console.log(
          `Faucet request failed (attempt ${attempt + 1}/${retries + 1}), retrying in 5s...`,
        );
        await new Promise((resolve) => setTimeout(resolve, 5000));
      } else {
        console.warn(
          `\n⚠️  Faucet request failed after ${retries + 1} attempts`,
        );
        console.warn(`   Address: ${address}`);
        console.warn(
          `   Please fund manually using: sui client faucet --address ${address}`,
        );
        console.warn(
          `   Or visit: https://discord.com/channels/916379725201563759/971488439931392130\n`,
        );
        // Don't throw - allow tests to continue if account already has funds
      }
    }
  }
}

/**
 * Get gas balance for an address
 * @param client - Sui client
 * @param address - Address to check
 * @returns Total SUI balance in MIST
 */
export async function getGasBalance(
  client: SuiClient,
  address: string,
): Promise<bigint> {
  const balance = await client.getBalance({
    owner: address,
    coinType: "0x2::sui::SUI",
  });
  return BigInt(balance.totalBalance);
}

/**
 * Export private key as hex string (for saving to .env)
 * @param keypair - Ed25519Keypair
 * @returns Hex-encoded private key
 */
export function exportPrivateKey(keypair: Ed25519Keypair): string {
  return keypair.getSecretKey();
}

/**
 * Print test account information
 * @param accounts - Array of test accounts with labels
 */
export function printTestAccounts(
  accounts: Array<{ label: string; account: TestAccount }>,
): void {
  console.log("\n=== Test Accounts ===");
  accounts.forEach(({ label, account }) => {
    console.log(`${label}:`, account.address);
    if (account.profileId) {
      console.log(`  Profile ID: ${account.profileId}`);
    }
  });
  console.log("====================\n");
}
