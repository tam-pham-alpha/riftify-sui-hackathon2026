# Deployment Guide - Meranity Move Packages

**Date:** November 23, 2025  
**Branch:** feat/blogging-platform

## 📦 Package Structure

The Meranity smart contracts are now split into **3 independent packages** for better upgradeability and maintainability:

```
backend/move/
├── user_profile/          # Package 1: User profile management
│   ├── sources/
│   │   └── user_profile.move
│   └── Move.toml
│
├── pume_vault/            # Package 2: PUME token treasury
│   ├── sources/
│   │   └── pume_vault.move
│   └── Move.toml
│
└── pume_t2earn/           # Package 3: Game mechanics (depends on 1 & 2)
    ├── sources/
    │   └── pume_t2earn.move
    └── Move.toml
```

---

## 🎯 Deployment Order

**CRITICAL:** Packages must be deployed in dependency order!

```
1. user_profile  (no dependencies)
2. pume_vault    (no dependencies)
3. pume_t2earn   (depends on user_profile & pume_vault)
```

---

## 🚀 Step-by-Step Deployment

### Prerequisites

```bash
# Ensure you have Sui CLI installed
sui --version

# Check your active address
sui client active-address

# Check your balance (need SUI for gas)
sui client gas
```

---

### Step 1: Deploy `user_profile` Package

```bash
cd backend/move/user_profile

# Build to verify
sui move build

# Run tests
sui move test

# Deploy to testnet
sui client publish --gas-budget 100000000

# IMPORTANT: Save the Package ID from output!
# Example output:
# ╭─────────────────────────────────────────────────────────────────────────╮
# │ Package ID: 0x1234...abcd                                                │
# ╰─────────────────────────────────────────────────────────────────────────╯
```

**Save this Package ID as `USER_PROFILE_PACKAGE_ID`**

---

### Step 2: Deploy `pume_vault` Package

```bash
cd ../pume_vault

# Build to verify
sui move build

# Run tests
sui move test

# Deploy to testnet
sui client publish --gas-budget 100000000

# IMPORTANT: Save the Package ID from output!
```

**Save this Package ID as `PUME_VAULT_PACKAGE_ID`**

**Also save the `PumeVault` shared object ID and `VaultAdminCap` object ID from the transaction effects!**

---

### Step 3: Update `pume_t2earn` Dependencies

Before deploying `pume_t2earn`, update its `Move.toml` with the actual deployed package addresses:

```toml
# backend/move/pume_t2earn/Move.toml

[addresses]
pume_t2earn = "0x0"
user_profile = "0x1234...abcd"  # Replace with actual USER_PROFILE_PACKAGE_ID
pume_vault = "0x5678...efgh"    # Replace with actual PUME_VAULT_PACKAGE_ID
```

---

### Step 4: Deploy `pume_t2earn` Package

```bash
cd ../pume_t2earn

# Build with updated addresses
sui move build

# Run tests
sui move test

# Deploy to testnet
sui client publish --gas-budget 100000000

# IMPORTANT: Save the Package ID, GameConfig object ID, and AdminCap object ID!
```

**Save these IDs:**

- `PUME_T2EARN_PACKAGE_ID`
- `GAME_CONFIG_OBJECT_ID` (shared object)
- `ADMIN_CAP_OBJECT_ID` (owned by deployer)

---

## 📝 Post-Deployment Configuration

### 1. Fund the PumeVault

The vault needs PUME tokens to distribute rewards:

```bash
# Assuming you have PUME tokens
sui client call \
  --package $PUME_VAULT_PACKAGE_ID \
  --module pume_vault \
  --function deposit_to_vault \
  --args $VAULT_ADMIN_CAP_OBJECT_ID $PUME_VAULT_OBJECT_ID $PUME_COIN_OBJECT_ID \
  --gas-budget 10000000
```

### 2. Verify Deployment

Check that all objects are created correctly:

```bash
# Check GameConfig
sui client object $GAME_CONFIG_OBJECT_ID

# Check PumeVault
sui client object $PUME_VAULT_OBJECT_ID

# Check AdminCap (should be owned by you)
sui client object $ADMIN_CAP_OBJECT_ID
```

---

## 🔄 Upgrading Packages

### Upgrade Policy Setup

During deployment, each package gets an `UpgradeCap`. You need to set upgrade policies:

**Option 1: Compatible Upgrades (Recommended)**

```bash
# Allows adding new functions, but not modifying existing ones
sui client call \
  --package 0x2 \
  --module package \
  --function make_compatible \
  --args $UPGRADE_CAP_OBJECT_ID \
  --gas-budget 10000000
```

**Option 2: Immutable (Most Secure)**

```bash
# Cannot be upgraded - use for pume_vault for security
sui client call \
  --package 0x2 \
  --module package \
  --function make_immutable \
  --args $UPGRADE_CAP_OBJECT_ID \
  --gas-budget 10000000
```

### Recommended Policies

| Package        | Policy         | Reason                               |
| -------------- | -------------- | ------------------------------------ |
| `user_profile` | **Compatible** | May need to add new profile features |
| `pume_vault`   | **Immutable**  | Security-critical, should not change |
| `pume_t2earn`  | **Compatible** | Game mechanics will evolve           |

---

## 🔧 Upgrading Individual Packages

### Example: Upgrade `user_profile`

```bash
cd backend/move/user_profile

# Make your code changes
# ... edit sources/user_profile.move ...

# Build
sui move build

# Test
sui move test

# Upgrade (requires UpgradeCap)
sui client upgrade \
  --upgrade-capability $USER_PROFILE_UPGRADE_CAP \
  --gas-budget 100000000
```

**Important:** After upgrading, the package ID changes! You need to:

1. Update `pume_t2earn/Move.toml` with the new package ID
2. Rebuild and upgrade `pume_t2earn` if needed

---

## 📊 Deployment Checklist

### Pre-Deployment

- [ ] All tests pass for all 3 packages
- [ ] Code reviewed and audited
- [ ] Gas budget calculated
- [ ] Deployer wallet has sufficient SUI

### During Deployment

- [ ] Deploy `user_profile` first
- [ ] Save `USER_PROFILE_PACKAGE_ID`
- [ ] Deploy `pume_vault` second
- [ ] Save `PUME_VAULT_PACKAGE_ID`, `PUME_VAULT_OBJECT_ID`, `VAULT_ADMIN_CAP_OBJECT_ID`
- [ ] Update `pume_t2earn/Move.toml` with actual package IDs
- [ ] Deploy `pume_t2earn` third
- [ ] Save `PUME_T2EARN_PACKAGE_ID`, `GAME_CONFIG_OBJECT_ID`, `ADMIN_CAP_OBJECT_ID`

### Post-Deployment

- [ ] Set upgrade policies for each package
- [ ] Fund PumeVault with PUME tokens
- [ ] Verify all objects are accessible
- [ ] Test registration flow
- [ ] Test tap-to-earn flow
- [ ] Document all object IDs in a secure location

---

## 🔐 Security Best Practices

### 1. Secure Admin Capabilities

```bash
# Transfer AdminCap to a secure multisig wallet
sui client transfer \
  --object-id $ADMIN_CAP_OBJECT_ID \
  --to $MULTISIG_ADDRESS \
  --gas-budget 10000000
```

### 2. Monitor Vault Balance

```bash
# Check vault balance regularly
sui client object $PUME_VAULT_OBJECT_ID --json | jq '.content.fields.balance'
```

### 3. Set Reasonable Limits

Update game config with safe parameters:

```bash
# Set max tap per session to prevent abuse
sui client call \
  --package $PUME_T2EARN_PACKAGE_ID \
  --module pume_t2earn \
  --function update_max_tap_per_session \
  --args $ADMIN_CAP_OBJECT_ID $GAME_CONFIG_OBJECT_ID 1000 \
  --gas-budget 10000000
```

---

## 🧪 Testing on Testnet

### 1. Deploy to Testnet First

```bash
# Switch to testnet
sui client switch --env testnet

# Follow deployment steps above
```

### 2. Test All Flows

```bash
# Test user registration without referral
sui client call \
  --package $PUME_T2EARN_PACKAGE_ID \
  --module pume_t2earn \
  --function register_without_ref \
  --args $GAME_CONFIG_OBJECT_ID $PUME_VAULT_OBJECT_ID $SUI_COIN_OBJECT_ID "testuser" "Test bio" $LFG_CONFIG_OBJECT_ID \
  --gas-budget 50000000

# Test tap submission
sui client call \
  --package $PUME_T2EARN_PACKAGE_ID \
  --module pume_t2earn \
  --function submit_tap \
  --args $GAME_CONFIG_OBJECT_ID $PUME_VAULT_OBJECT_ID 100 $CLOCK_OBJECT_ID \
  --gas-budget 50000000
```

### 3. Monitor Gas Costs

Track gas usage for optimization:

- Registration: ~X SUI
- Tap submission: ~Y SUI
- Admin operations: ~Z SUI

---

## 📋 Environment Variables Template

Create a `.env` file to track deployed addresses:

```bash
# User Profile Package
USER_PROFILE_PACKAGE_ID=0x...
USER_PROFILE_UPGRADE_CAP=0x...

# Pume Vault Package
PUME_VAULT_PACKAGE_ID=0x...
PUME_VAULT_OBJECT_ID=0x...
VAULT_ADMIN_CAP_OBJECT_ID=0x...
PUME_VAULT_UPGRADE_CAP=0x...

# Pume T2Earn Package
PUME_T2EARN_PACKAGE_ID=0x...
GAME_CONFIG_OBJECT_ID=0x...
ADMIN_CAP_OBJECT_ID=0x...
PUME_T2EARN_UPGRADE_CAP=0x...

# Other Dependencies
PUME_PACKAGE_ID=0x...
PUME_LFG_PACKAGE_ID=0x...
LFG_CONFIG_OBJECT_ID=0x...
```

---

## 🆘 Troubleshooting

### Issue: "Package not found"

**Solution:** Ensure you deployed dependencies first and updated Move.toml addresses.

### Issue: "Insufficient gas"

**Solution:** Increase `--gas-budget` parameter. Typical values:

- Build: 10000000 (10M)
- Publish: 100000000 (100M)
- Calls: 10000000-50000000 (10M-50M)

### Issue: "Object not found"

**Solution:** Verify object IDs are correct and objects are shared (not owned by another address).

### Issue: "Upgrade failed"

**Solution:**

1. Check upgrade policy allows the changes
2. Ensure you have the UpgradeCap
3. Verify compatibility with dependent packages

---

## 🔗 Integration with Frontend

Update your frontend configuration with deployed addresses:

```typescript
// frontend/config/contracts.ts
export const CONTRACTS = {
  userProfile: {
    packageId: "0x...",
  },
  pumeVault: {
    packageId: "0x...",
    vaultObjectId: "0x...",
  },
  pumeT2Earn: {
    packageId: "0x...",
    gameConfigId: "0x...",
  },
};
```

---

## 📚 Additional Resources

- [Sui Move Documentation](https://docs.sui.io/build/move)
- [Sui Package Upgrades](https://docs.sui.io/build/package-upgrades)
- [Sui CLI Reference](https://docs.sui.io/references/cli)

---

## 🎉 Success Criteria

Your deployment is successful when:

✅ All 3 packages deployed without errors  
✅ All tests pass on testnet  
✅ Users can register successfully  
✅ Users can submit taps and receive PUME  
✅ Referral system works correctly  
✅ Admin functions are accessible  
✅ Vault has sufficient PUME balance  
✅ All object IDs documented  
✅ Upgrade capabilities secured

---

## 📞 Support

If you encounter issues during deployment:

1. Check the troubleshooting section above
2. Review Sui documentation
3. Check transaction details on Sui Explorer
4. Verify all prerequisites are met

---

**Last Updated:** November 23, 2025  
**Version:** 1.0.0  
**Network:** Testnet/Mainnet
