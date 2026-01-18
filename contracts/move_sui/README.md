# Meranity Move Packages

This directory contains the Move smart contracts for the Meranity platform, organized into independent, upgradeable packages.

## 📦 Package Structure

```
move/
├── pume/             # PUME token definition (independent)
├── user_profile/     # User profile management (independent)
├── pume_vault/       # PUME token vault (depends on pume)
├── pume_lfg/         # LFG NFT system (depends on pume)
├── content_nft/      # Content NFT system (depends on user_profile)
└── pume_t2earn/      # Tap-to-earn game (depends on user_profile, pume_vault, pume_lfg)
```

## 🧪 Testing

### Test All Packages

Run all tests across all packages in dependency order:

```bash
./test-all.sh
```

This script will:

- Test packages in the correct dependency order
- Show colored output for easy reading
- Provide a summary of results
- Exit with error code if any tests fail

### Test Individual Packages

To test a specific package:

```bash
cd <package-name>
sui move test
```

For example:

```bash
cd user_profile
sui move test
```

### Build Individual Packages

To build a specific package:

```bash
cd <package-name>
sui move build
```

## 📋 Package Details

### 1. pume

**Status:** ✅ Independent  
**Dependencies:** None (only Sui framework)  
**Purpose:** PUME token definition and core token functionality

**Key Features:**

- Token creation and minting
- One-time witness pattern
- Treasury management

### 2. user_profile

**Status:** ✅ Independent  
**Dependencies:** None (only Sui framework)  
**Purpose:** Manages user profiles, usernames, bios, and social stats

**Key Features:**

- Profile creation and management
- Username and bio updates
- Posts counter
- Profile NFT association
- Follower/following tracking

### 3. pume_vault

**Status:** ✅ Independent from game logic  
**Dependencies:** `pume`  
**Purpose:** Manages PUME token treasury and distribution

**Key Features:**

- Secure token storage
- Admin-controlled deposits/withdrawals
- Token distribution to users
- Balance tracking

### 4. pume_lfg

**Status:** ✅ Independent  
**Dependencies:** `pume`  
**Purpose:** LFG (Let's F\*\*\*ing Go) NFT system

**Key Features:**

- LFG NFT minting and management
- Access control for premium features
- NFT-based gating

### 5. content_nft

**Status:** ✅ Refactored (Independent from game logic)  
**Dependencies:** `user_profile`  
**Purpose:** Content creation and NFT minting

**Key Features:**

- Mint content as NFTs
- Access control (public/gated/LFG-only)
- Pricing and royalties
- Profile picture management
- Edition support

### 6. pume_t2earn

**Status:** ✅ Core game logic  
**Dependencies:** `user_profile`, `pume_vault`, `pume_lfg`  
**Purpose:** Tap-to-earn game mechanics and orchestration

**Key Features:**

- User registration with referrals
- Tap submission and rewards
- Referral system
- Game configuration
- LFG NFT integration

## 🔄 Dependency Graph

```
pume (independent)          user_profile (independent)
  ↓                              ↓
  ├─→ pume_vault                content_nft
  └─→ pume_lfg
       ↓
    pume_t2earn ←──────────────┘
```

## 🚀 Deployment

See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for detailed deployment instructions.

**Deployment Order:**

1. `pume`
2. `user_profile`
3. `pume_vault`
4. `pume_lfg`
5. `content_nft`
6. `pume_t2earn`

## 📝 Development Guidelines

### Adding New Features

1. Identify which package the feature belongs to
2. Consider dependencies and keep them minimal
3. Add tests for all new functionality
4. Run `./test-all.sh` before committing
5. Update this README if adding new packages

### Upgrading Packages

Each package can be upgraded independently:

```bash
sui client upgrade --gas-budget 100000000 <package-path>
```

See the deployment guide for upgrade policies and best practices.

## 🧰 Useful Commands

```bash
# Test all packages
./test-all.sh

# Build all packages (manual)
cd pume && sui move build && cd ..
cd user_profile && sui move build && cd ..
cd pume_vault && sui move build && cd ..
cd pume_lfg && sui move build && cd ..
cd content_nft && sui move build && cd ..
cd pume_t2earn && sui move build && cd ..

# Clean build artifacts
find . -name "build" -type d -exec rm -rf {} +

# Check package dependencies
cd <package> && cat Move.toml
```

## 📚 Additional Documentation

- [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) - Comprehensive deployment instructions
- [PACKAGE_SPLIT_SUMMARY.md](./PACKAGE_SPLIT_SUMMARY.md) - Details on the package refactoring
- [../docs/sui-data-structure.md](../docs/sui-data-structure.md) - Sui blockchain architecture

## ✅ Test Results

Last test run: All packages passing ✅

```
pume:          ✓ All tests passed
user_profile:  ✓ 3/3 tests passed
pume_vault:    ✓ 4/4 tests passed
pume_lfg:      ✓ All tests passed
content_nft:   ✓ 8/8 tests passed
pume_t2earn:   ✓ 7/7 tests passed
```

Total: **6 packages, all tests passing** 🎉
