#!/usr/bin/env tsx

import { SuiClient, getFullnodeUrl } from "@mysten/sui/client";
import { Transaction } from "@mysten/sui/transactions";
import { loadTestAccount } from "./test-utils.js";
import { PACKAGE_IDS, TEST_ACCOUNT_SEEDS, ENV_KEYS } from "./test-config.js";

async function main() {
  const client = new SuiClient({ url: getFullnodeUrl("devnet") });

  const account1 = await loadTestAccount(
    process.env[ENV_KEYS.ACCOUNT_1_PRIVATE_KEY],
    TEST_ACCOUNT_SEEDS.ACCOUNT_1,
  );

  console.log("Account:", account1.address);
  console.log("Package IDs:", PACKAGE_IDS);

  // Try to create a profile
  const tx = new Transaction();
  const [profile] = tx.moveCall({
    target: `${PACKAGE_IDS.USER_PROFILE}::user_profile::create_profile`,
    arguments: [
      tx.pure.u64(0),
      tx.pure.option("address", null),
      tx.pure.string("DebugUser"),
      tx.pure.string("Debug bio"),
    ],
  });
  tx.transferObjects([profile], account1.address);

  try {
    const result = await client.signAndExecuteTransaction({
      signer: account1.keypair,
      transaction: tx,
      options: {
        showEffects: true,
        showObjectChanges: true,
        showEvents: true,
      },
    });

    console.log("\n✓ Profile created successfully");
    console.log("Digest:", result.digest);
    console.log(
      "Object changes:",
      JSON.stringify(result.objectChanges, null, 2),
    );

    const profileObj = result.objectChanges?.find(
      (obj: any) =>
        obj.type === "created" && obj.objectType?.includes("UserProfile"),
    );

    if (profileObj && profileObj.type === "created") {
      console.log("\nProfile ID:", profileObj.objectId);

      // Now try to create a post
      const tx2 = new Transaction();
      tx2.moveCall({
        target: `${PACKAGE_IDS.BLOG_POST_NFT}::blog_post_nft::create_post_entry`,
        arguments: [
          tx2.object(profileObj.objectId),
          tx2.pure.string("Test Post"),
          tx2.pure.string("walrus://test"),
          tx2.pure.string(""),
          tx2.pure.u64(100),
          tx2.pure.string("https://example.com/thumb.jpg"),
          tx2.pure.string("Test summary"),
          tx2.pure.vector("string", ["test"]),
        ],
      });

      const result2 = await client.signAndExecuteTransaction({
        signer: account1.keypair,
        transaction: tx2,
        options: {
          showEffects: true,
          showObjectChanges: true,
          showEvents: true,
        },
      });

      console.log("\n✓ Post created successfully");
      console.log("Digest:", result2.digest);
      console.log("Events:", JSON.stringify(result2.events, null, 2));
    }
  } catch (error: any) {
    console.error("\n✗ Error:", error.message);
    if (error.cause) {
      console.error("Cause:", JSON.stringify(error.cause, null, 2));
    }
  }
}

main().catch(console.error);
