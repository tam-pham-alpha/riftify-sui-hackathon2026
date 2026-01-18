# Deployment Guide

This guide explains how to deploy and upgrade all Move packages in the correct dependency order.

## Quick Reference

```bash
# Deploy all packages
./deploy.sh --network testnet

# Deploy specific packages
./deploy.sh --packages mera,mera_vault

# Upgrade all packages
./upgrade.sh --network testnet

# Upgrade specific packages
./upgrade.sh --packages game_t2earn

# Test all packages
./test-all.sh
```

## Package Dependency Graph

```
Independent:
├── mera (MERA token)
└── user_profile (User profiles)

Depends on mera:
├── mera_vault (Token vault)
└── mera_lfg_nft (LFG NFTs)

Depends on user_profile:
└── blog_post_nft (Blog post NFTs)

Depends on multiple:
└── game_t2earn (Game mechanics)
    ├── mera
    ├── user_profile
    ├── mera_vault
    └── mera_lfg_nft
```

## Deployment Order

The scripts automatically deploy packages in the correct order:

1. `mera`
2. `user_profile`
3. `mera_vault`
4. `mera_lfg_nft`
5. `blog_post_nft`
6. `game_t2earn`

## Scripts

### `deploy.sh` - Initial Deployment

Deploys packages to a network for the first time.

**Usage:**

```bash
# Deploy all packages to testnet (default)
./deploy.sh

# Deploy to mainnet
./deploy.sh --network mainnet

# Deploy specific packages only
./deploy.sh --packages mera,mera_vault

# Deploy specific packages to mainnet
./deploy.sh --network mainnet --packages mera,user_profile,game_t2earn

# Backward compatible - network as positional arg
./deploy.sh testnet
```

**Flags:**

- `--network <network>` - Target network (testnet, mainnet, devnet)
- `--packages <pkg1,pkg2,...>` - Comma-separated list of packages to deploy

**What it does:**

1. Checks if Sui CLI is installed
2. Shows active Sui environment
3. Asks for confirmation
4. Deploys each package in specified order
5. Saves all package IDs to `deployments.<network>.env`
6. Shows deployment summary

**Output:**

- Creates `deployments.<network>.env` with all package addresses
- Example: `deployments.testnet.env`

### `upgrade.sh` - Upgrade Existing Packages

Upgrades packages that have already been deployed.

**Usage:**

```bash
# Upgrade all packages on testnet (default)
./upgrade.sh

# Upgrade on mainnet
./upgrade.sh --network mainnet

# Upgrade specific packages only
./upgrade.sh --packages mera_vault,game_t2earn

# Upgrade specific packages on mainnet
./upgrade.sh --network mainnet --packages user_profile,blog_post_nft

# Backward compatible - network as positional arg
./upgrade.sh testnet
```

**Flags:**

- `--network <network>` - Target network (testnet, mainnet, devnet)
- `--packages <pkg1,pkg2,...>` - Comma-separated list of packages to upgrade

**What it does:**

1. Loads existing package IDs from `deployments.<network>.env`
2. Asks for confirmation
3. Upgrades each package in specified order
4. Backs up old deployment file
5. Updates `deployments.<network>.env` with new package IDs
6. Shows upgrade summary

**Important:**

- Must run `deploy.sh` first to create initial deployment
- Automatically backs up previous deployment file
- Upgrades in the same order as deployment (respects dependencies)
- When using `--packages`, ensure you include dependencies!

### `test-all.sh` - Test All Packages

Runs tests for all packages (already exists).

**Usage:**

```bash
./test-all.sh
```

## Deployment Files

### `deployments.<network>.env`

Contains all deployed package addresses for a specific network.

**Example:**

```bash
# Deployment to testnet
# Generated at: Sat Nov 23 14:16:00 UTC 2025
# Network: testnet

MERA_PACKAGE_ID=0xabc123...
USER_PROFILE_PACKAGE_ID=0xdef456...
MERA_VAULT_PACKAGE_ID=0x789ghi...
MERA_LFG_NFT_PACKAGE_ID=0x012jkl...
BLOG_POST_NFT_PACKAGE_ID=0x345mno...
GAME_T2EARN_PACKAGE_ID=0x678pqr...
```

**Usage in scripts:**

```bash
# Load deployment addresses
source deployments.testnet.env

# Use in your scripts
echo "MERA token: $MERA_PACKAGE_ID"
```

## Workflow

### First Time Deployment

```bash
# 1. Test all packages
./test-all.sh

# 2. Switch to correct network
sui client switch --env testnet

# 3. Deploy all packages
./deploy.sh --network testnet

# 4. Verify deployment
cat deployments.testnet.env
```

### Upgrading Packages

```bash
# 1. Make your changes to the Move code

# 2. Test all packages
./test-all.sh

# 3. Switch to correct network
sui client switch --env testnet

# 4. Upgrade all packages
./upgrade.sh --network testnet

# 5. Verify upgrade
cat deployments.testnet.env
```

### Selective Deployment

Deploy or upgrade only specific packages using the `--packages` flag:

```bash
# Deploy single package (Sui handles dependencies automatically)
./deploy.sh --packages game_t2earn

# Deploy multiple packages
./deploy.sh --packages mera,mera_vault

# Upgrade single package
./upgrade.sh --packages mera_vault

# Upgrade multiple packages
./upgrade.sh --packages mera_vault,game_t2earn
```

**How it works:**

- **Deploy:** Sui automatically compiles with local dependencies, only publishes the specified package(s)
- **Upgrade:** Uses existing on-chain addresses for dependencies, only upgrades the specified package(s)

**Important for upgrades:** If you upgrade a core package (like `mera`), remember to upgrade dependent packages afterward:

```bash
./upgrade.sh --packages mera              # Upgrade core package
./upgrade.sh --packages mera_vault        # Upgrade dependent
./upgrade.sh --packages game_t2earn       # Upgrade dependent
```

## Troubleshooting

### "sui client not found"

Install Sui CLI: https://docs.sui.io/build/install

### "Deployment file not found"

Run `deploy-all.sh` first before running `upgrade-all.sh`

### "Failed to extract package ID"

Check the error output. Common issues:

- Insufficient gas
- Compilation errors
- Network issues

### Wrong network

Check active environment:

```bash
sui client active-env
sui client switch --env <network>
```

## Adding New Packages

To add a new package to the deployment:

1. Add the package directory to `move_sui/`
2. Update `DEPLOY_ORDER` in both scripts
3. Place it in the correct position based on dependencies
4. Run `./deploy-all.sh` or `./upgrade-all.sh`

**Example:**

```bash
DEPLOY_ORDER=(
  "mera"
  "user_profile"
  "my_new_package"    # Add here if it depends on user_profile
  "mera_vault"
  "mera_lfg_nft"
  "blog_post_nft"
  "game_t2earn"
)
```

## Best Practices

1. **Always test first** - Run `./test-all.sh` before deploying
2. **Use correct network** - Double-check active environment
3. **Backup deployment files** - Keep copies of `deployments.*.env`
4. **Deploy to testnet first** - Test on testnet before mainnet
5. **Document changes** - Note what changed in each upgrade
6. **Keep dependencies updated** - Upgrade dependent packages after upgrading core packages

## Gas Budget

Default gas budget: `100000000` (100M MIST = 0.1 SUI)

To change, edit the scripts:

```bash
GAS_BUDGET=200000000  # 0.2 SUI
```

## Security Notes

- Never commit `deployments.*.env` files with mainnet addresses to public repos
- Keep private keys secure
- Use different accounts for testnet and mainnet
- Verify package IDs before using in production
