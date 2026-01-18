# Meranity Move Integration Tests

TypeScript integration tests for Meranity Move contracts on Sui devnet.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Fund test accounts (required before first test run):

```bash
npm run fund
# or directly:
./fund-accounts.sh
```

## Running Tests

### Run all tests:

```bash
npm test
```

### Run tests with tsx (recommended):

```bash
npx tsx blog_post_nft.test.ts
```

### Run tests in watch mode:

```bash
npm run test:watch
```

### Full workflow:

```bash
# 1. Fund accounts (only needed once or when balance is low)
npm run fund

# 2. Wait ~30 seconds for tokens to arrive, then run tests
npm test
```

## Test Coverage

### `blog_post_nft.test.ts`

Tests for the blog_post_nft module:

- ✅ **Create user profile** - Creates a new UserProfile with username, bio, and avatar
- ✅ **Create public blog post** - Creates a public ContentNFT (no encryption)
- ✅ **Create encrypted blog post** - Creates an encrypted ContentNFT with Seal integration
- ✅ **Query user profile stats** - Verifies posts_created counter increments
- ✅ **Query owned NFTs** - Lists all ContentNFT objects owned by the test user

## Package IDs (Devnet)

Current deployment package IDs:

```typescript
POLICY_CORE: "0x99a1cce6f4c7994a2f0897f251d926fe714183f0bb9a0cf57f0e52e91e00e491";
USER_PROFILE: "0x36429ef5904f5f7d0f500f231d3fc258b240e2c57f8c3073e2438769ffefbb3c";
BLOG_POST_NFT: "0x31b1257f5c33cbdeaf70cf7efa85328c704d6456856acef3e933875331d8a529";
ACCESS_POLICIES: "0x792883e1a2fdb11770e2221f1d42d1cb8abbc4443187b8d619f56e31ce461bb6";
```

**Note:** Update these IDs if you redeploy the contracts.

## Test Wallet

Each test run generates a new Ed25519 keypair and requests devnet tokens from the faucet. The test wallet address is printed at the start of the test run.

## Architecture

The tests use:

- **@mysten/sui** - Official Sui TypeScript SDK
- **Node.js test runner** - Built-in test framework (Node 20+)
- **Devnet** - Sui devnet for testing

## Adding New Tests

1. Create a new `.test.ts` file
2. Import the Sui SDK and test utilities
3. Use the same pattern as `blog_post_nft.test.ts`
4. Update package.json scripts if needed

## Troubleshooting

### Faucet errors (rate limits)

The devnet faucet has rate limits. If you see "Bad Request" errors:

**Option 1: Manual funding via CLI**

```bash
# Fund account 1
sui client faucet --address 0x13f96da7e499a3af444e4c056833033cddaa54946940a606c5efd359544c832e

# Fund account 2
sui client faucet --address 0xa2e58475d84023e3f43ecd27e0a2b2677495df085f2715a750175d55c60fd005
```

**Option 2: Discord faucet**
Visit the Sui Discord faucet channel:
https://discord.com/channels/916379725201563759/971488439931392130

**Option 3: Use persistent accounts**
Create a `.env` file with funded accounts:

```bash
cp .env.example .env
# Add your private keys to .env
TEST_ACCOUNT_1_PRIVATE_KEY=your_hex_private_key
TEST_ACCOUNT_2_PRIVATE_KEY=your_hex_private_key
```

**Check balance:**

```bash
sui client balance --address <ADDRESS>
```

### Package ID mismatches

If you get "function not found" errors:

- Update package IDs in `test-config.ts` after redeployment
- Verify you're connected to the correct network
- Check that contracts are deployed: `sui client object <PACKAGE_ID>`

### Transaction failures

- Check gas balance: `sui client balance`
- Verify object ownership: `sui client object <OBJECT_ID>`
- Check transaction effects for detailed error messages
- Increase gas budget if needed (see `test-config.ts`)
