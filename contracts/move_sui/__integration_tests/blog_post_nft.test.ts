import { describe, it, before } from "node:test";
import assert from "node:assert";
import { SuiClient, getFullnodeUrl } from "@mysten/sui/client";
import { Transaction } from "@mysten/sui/transactions";
import {
  loadTestAccount,
  printTestAccounts,
  type TestAccount,
} from "./test-utils.js";
import {
  PACKAGE_IDS,
  TEST_ACCOUNT_SEEDS,
  ENV_KEYS,
  TEST_DATA,
  NETWORK,
} from "./test-config.js";

describe("Blog Post NFT Tests", () => {
  let client: SuiClient;
  let account1: TestAccount;
  let account2: TestAccount;

  before(async () => {
    // Initialize Sui client
    client = new SuiClient({ url: getFullnodeUrl(NETWORK as any) });

    // Load or create test accounts from environment or deterministic seeds
    account1 = await loadTestAccount(
      process.env[ENV_KEYS.ACCOUNT_1_PRIVATE_KEY],
      TEST_ACCOUNT_SEEDS.ACCOUNT_1,
    );

    account2 = await loadTestAccount(
      process.env[ENV_KEYS.ACCOUNT_2_PRIVATE_KEY],
      TEST_ACCOUNT_SEEDS.ACCOUNT_2,
    );

    // Print account information
    printTestAccounts([
      { label: "Account 1", account: account1 },
      { label: "Account 2", account: account2 },
    ]);

    console.log("\n💡 Tip: Run 'npm run fund' to fund accounts if needed\n");
  });

  it("should create user profiles for both accounts", async () => {
    // Create profile for account 1
    const tx1 = new Transaction();
    const [profile1] = tx1.moveCall({
      target: `${PACKAGE_IDS.USER_PROFILE}::user_profile::create_profile`,
      arguments: [
        tx1.pure.u64(0), // total_tap
        tx1.pure.option("address", null), // nominated_by
        tx1.pure.string(TEST_DATA.USER_PROFILES.ACCOUNT_1.username),
        tx1.pure.string(TEST_DATA.USER_PROFILES.ACCOUNT_1.bio),
      ],
    });
    tx1.transferObjects([profile1], account1.address);

    const result1 = await client.signAndExecuteTransaction({
      signer: account1.keypair,
      transaction: tx1,
      options: { showEffects: true, showObjectChanges: true },
    });

    const profile1Object = result1.objectChanges?.find(
      (obj: any) =>
        obj.type === "created" && obj.objectType?.includes("UserProfile"),
    );
    assert.ok(
      profile1Object && profile1Object.type === "created",
      "Account 1 profile should be created",
    );
    account1.profileId = profile1Object.objectId;
    console.log("Account 1 profile created:", account1.profileId);

    // Create profile for account 2
    const tx2 = new Transaction();
    const [profile2] = tx2.moveCall({
      target: `${PACKAGE_IDS.USER_PROFILE}::user_profile::create_profile`,
      arguments: [
        tx2.pure.u64(0), // total_tap
        tx2.pure.option("address", null), // nominated_by
        tx2.pure.string(TEST_DATA.USER_PROFILES.ACCOUNT_2.username),
        tx2.pure.string(TEST_DATA.USER_PROFILES.ACCOUNT_2.bio),
      ],
    });
    tx2.transferObjects([profile2], account2.address);

    const result2 = await client.signAndExecuteTransaction({
      signer: account2.keypair,
      transaction: tx2,
      options: { showEffects: true, showObjectChanges: true },
    });

    const profile2Object = result2.objectChanges?.find(
      (obj: any) =>
        obj.type === "created" && obj.objectType?.includes("UserProfile"),
    );
    assert.ok(
      profile2Object && profile2Object.type === "created",
      "Account 2 profile should be created",
    );
    account2.profileId = profile2Object.objectId;
    console.log("Account 2 profile created:", account2.profileId);
  });

  it("should create a public blog post NFT (account 1)", async () => {
    assert.ok(account1.profileId, "Account 1 profile must exist");

    const tx = new Transaction();

    // Create a public post (no seal_id)
    const post = TEST_DATA.BLOG_POSTS.PUBLIC;
    tx.moveCall({
      target: `${PACKAGE_IDS.BLOG_POST_NFT}::blog_post_nft::create_post_entry`,
      arguments: [
        tx.object(account1.profileId), // Pass as mutable reference
        tx.pure.string(post.title),
        tx.pure.string(post.content_cid),
        tx.pure.string(post.seal_id),
        tx.pure.u64(post.content_size),
        tx.pure.string(post.thumbnail),
        tx.pure.string(post.summary),
        tx.pure.vector("string", post.tags),
      ],
    });

    const result = await client.signAndExecuteTransaction({
      signer: account1.keypair,
      transaction: tx,
      options: {
        showEffects: true,
        showObjectChanges: true,
        showEvents: true,
      },
    });

    console.log("Account 1 - Create post result:", result.digest);

    // Check for PostCreated event
    const postCreatedEvent = result.events?.find((event) =>
      event.type.includes("PostCreated"),
    );

    assert.ok(postCreatedEvent, "PostCreated event should be emitted");
    console.log("Post created event:", postCreatedEvent.parsedJson);

    // Check for created ContentNFT object
    const createdObjects = result.objectChanges?.filter(
      (change) => change.type === "created",
    );

    const nftObject = createdObjects?.find((obj) =>
      obj.objectType?.includes("ContentNFT"),
    );

    assert.ok(nftObject, "ContentNFT should be created");
    console.log("NFT created:", nftObject.objectId);
  });

  it("should create an encrypted blog post NFT (account 2)", async () => {
    assert.ok(account2.profileId, "Account 2 profile must exist");

    const tx = new Transaction();

    // Create an encrypted post (with seal_id)
    const post = TEST_DATA.BLOG_POSTS.ENCRYPTED;
    tx.moveCall({
      target: `${PACKAGE_IDS.BLOG_POST_NFT}::blog_post_nft::create_post_entry`,
      arguments: [
        tx.object(account2.profileId), // Pass as mutable reference
        tx.pure.string(post.title),
        tx.pure.string(post.content_cid),
        tx.pure.string(post.seal_id),
        tx.pure.u64(post.content_size),
        tx.pure.string(post.thumbnail),
        tx.pure.string(post.summary),
        tx.pure.vector("string", post.tags),
      ],
    });

    const result = await client.signAndExecuteTransaction({
      signer: account2.keypair,
      transaction: tx,
      options: {
        showEffects: true,
        showObjectChanges: true,
        showEvents: true,
      },
    });

    console.log("Account 2 - Create encrypted post result:", result.digest);

    // Check for PostCreated event
    const postCreatedEvent = result.events?.find((event) =>
      event.type.includes("PostCreated"),
    );

    assert.ok(postCreatedEvent, "PostCreated event should be emitted");

    const eventData = postCreatedEvent.parsedJson as any;
    assert.ok(eventData.is_encrypted, "Post should be marked as encrypted");
    console.log("Encrypted post created:", eventData);
  });

  it("should query user profile stats", async () => {
    assert.ok(account1.profileId, "Account 1 profile must exist");

    // Get the user profile object
    const profileObject = await client.getObject({
      id: account1.profileId,
      options: {
        showContent: true,
      },
    });

    assert.ok(profileObject.data, "Profile object should exist");
    console.log("Account 1 profile data:", profileObject.data);

    // Check that posts_created count increased
    const content = profileObject.data.content as any;
    if (content?.fields) {
      console.log("Account 1 posts created:", content.fields.posts_created);
      assert.ok(
        Number(content.fields.posts_created) >= 1,
        "Account 1 should have created at least 1 post",
      );
    }
  });

  it("should query all ContentNFT objects owned by both accounts", async () => {
    // Query objects owned by account 1
    const ownedObjects1 = await client.getOwnedObjects({
      owner: account1.address,
      filter: {
        StructType: `${PACKAGE_IDS.BLOG_POST_NFT}::blog_post_nft::ContentNFT`,
      },
      options: {
        showContent: true,
        showType: true,
      },
    });

    console.log("Account 1 owned NFTs:", ownedObjects1.data.length);
    assert.ok(
      ownedObjects1.data.length >= 1,
      "Account 1 should own at least 1 NFT",
    );

    // Query objects owned by account 2
    const ownedObjects2 = await client.getOwnedObjects({
      owner: account2.address,
      filter: {
        StructType: `${PACKAGE_IDS.BLOG_POST_NFT}::blog_post_nft::ContentNFT`,
      },
      options: {
        showContent: true,
        showType: true,
      },
    });

    console.log("Account 2 owned NFTs:", ownedObjects2.data.length);
    assert.ok(
      ownedObjects2.data.length >= 1,
      "Account 2 should own at least 1 NFT",
    );

    // Display NFT details for both accounts
    console.log("\n=== Account 1 NFTs ===");
    ownedObjects1.data.forEach((obj, index) => {
      const content = obj.data?.content as any;
      if (content?.fields) {
        console.log(`NFT ${index + 1}:`, {
          id: obj.data?.objectId,
          title: content.fields.title,
          is_encrypted: content.fields.seal_id !== "",
          content_cid: content.fields.content_cid,
          tags: content.fields.tags,
        });
      }
    });

    console.log("\n=== Account 2 NFTs ===");
    ownedObjects2.data.forEach((obj, index) => {
      const content = obj.data?.content as any;
      if (content?.fields) {
        console.log(`NFT ${index + 1}:`, {
          id: obj.data?.objectId,
          title: content.fields.title,
          is_encrypted: content.fields.seal_id !== "",
          content_cid: content.fields.content_cid,
          tags: content.fields.tags,
        });
      }
    });
  });
});
