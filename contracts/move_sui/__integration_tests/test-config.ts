/**
 * Test configuration for Meranity Move contracts
 * Update package IDs after each deployment by running:
 * ./extract-package-ids.sh
 */

import packageIds from "./package-ids.json";

// Package IDs from latest deployment
// Automatically loaded from package-ids.json
export const PACKAGE_IDS = {
  POLICY_CORE: packageIds.POLICY_CORE,
  USER_PROFILE: packageIds.USER_PROFILE,
  BLOG_POST_NFT: packageIds.BLOG_POST_NFT,
  ACCESS_POLICIES: packageIds.ACCESS_POLICIES,
};

// Test account seeds (deterministic key generation)
export const TEST_ACCOUNT_SEEDS = {
  ACCOUNT_1: "meranity-test-account-1-seed",
  ACCOUNT_2: "meranity-test-account-2-seed",
};

// Network configuration
export const NETWORK = process.env.SUI_NETWORK || "devnet";

// Gas budget defaults
export const GAS_BUDGET = {
  DEFAULT: 100_000_000, // 0.1 SUI
  HIGH: 200_000_000, // 0.2 SUI
};

// Test data templates
export const TEST_DATA = {
  USER_PROFILES: {
    ACCOUNT_1: {
      username: "TestUser1",
      bio: "Test bio for account 1",
      avatar: "https://example.com/avatar1.png",
    },
    ACCOUNT_2: {
      username: "TestUser2",
      bio: "Test bio for account 2",
      avatar: "https://example.com/avatar2.png",
    },
  },
  BLOG_POSTS: {
    PUBLIC: {
      title: "My First Blog Post",
      content_cid: "walrus://blob123456",
      seal_id: "",
      content_size: 1024,
      thumbnail: "https://example.com/thumbnail.jpg",
      summary: "This is a test blog post",
      tags: ["test", "blog", "public"],
    },
    ENCRYPTED: {
      title: "Private Blog Post",
      content_cid: "walrus://blob789012",
      seal_id: "seal://encrypted123",
      content_size: 2048,
      thumbnail: "https://example.com/private-thumb.jpg",
      summary: "This is a private encrypted post",
      tags: ["test", "blog", "encrypted", "premium"],
    },
  },
};

// Environment variable keys
export const ENV_KEYS = {
  ACCOUNT_1_PRIVATE_KEY: "TEST_ACCOUNT_1_PRIVATE_KEY",
  ACCOUNT_2_PRIVATE_KEY: "TEST_ACCOUNT_2_PRIVATE_KEY",
  SUI_NETWORK: "SUI_NETWORK",
};
