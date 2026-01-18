# Meranity Move Contracts Overview

This document explains the purpose and functionality of the three Move smart contracts in the Meranity ecosystem.

---

## 🎯 Three-Contract Ecosystem Overview

### 1️⃣ **`mera` - Token Contract** 💰

**Location:** `/backend/move/pume/sources/token.move`

**Purpose:** The core ERC-20 style token for the Meranity ecosystem

#### Key Features:

- Creates the **MERA token** with 6 decimals
- **Total Supply:** 21 billion tokens (21,000,000,000,000,000 with decimals)
- Mints entire supply at initialization to deployer
- Includes `TreasuryCap` for additional minting capability
- Token metadata with IPFS image

#### Functions:

```move
init()  // Deploy token, mint total supply
mint()  // Mint additional tokens (requires TreasuryCap)
```

**Role:** Foundation currency for the entire Meranity ecosystem

---

### 2️⃣ **`mera_lfg` - NFT Collection Contract** 🎨

**Location:** `/backend/move/pume_lfg/sources/pume_lfg.move`

**Purpose:** Early access NFT collection for community members

#### Key Features:

- Mints **"Meranity LFG" NFTs** (Let's F\*\*\*ing Go!)
- Max supply: 100,000 NFTs
- Free minting for users
- NFT metadata with Display standard
- Admin-controlled supply limits

#### Functions:

```move
mint_lfg()              // Anyone can mint (if under max supply)
update_max_suply()      // Admin can adjust supply cap
get_mintable()          // Check if minting is still available
get_config_index()      // Get current minted count
get_config_max_supply() // Get maximum supply
```

**Role:** Community badge/early access pass - gives users special status in the ecosystem

---

### 3️⃣ **`mera_t2earn` - Tap-to-Earn Game Contract** 🎮

**Location:** `/backend/move/pume_t2earn/sources/pume_t2earn.move`

**Purpose:** Gamified earning mechanism with referral system

#### Key Features:

- **Tap-to-earn** game mechanics (like Telegram clicker games)
- **Referral system** with rewards
- Registration fee: 1 SUI
- Cooldown period: 2 hours between taps
- Max taps per session: 1,000
- Rewards paid in MERA tokens from vault

#### Core Mechanics:

```move
register_with_ref()     // Register with referral code
register_without_ref()  // Register without referral
submit_tap()            // Submit taps to earn MERA
withdraw()              // Admin withdraws SUI fees
deposit_to_vault()      // Admin deposits MERA to vault
withdraw_all_mera()     // Admin withdraws MERA from vault
```

#### Configuration Functions:

```move
update_next_tap_diff()        // Update cooldown period
update_claimable_status()     // Enable/disable claiming
update_register_fee()         // Update registration fee
update_referral_reward()      // Update referral reward %
update_referral_fee()         // Update referral fee %
update_max_tap_per_session()  // Update max taps per session
```

#### Referral Economics:

- 50% of registration fee goes to referrer
- 20% of tap rewards go to referrer
- Initial bonus: 100,000 MERA on registration

**Role:** User acquisition and engagement engine with viral referral mechanics

---

## 🔄 How They Work Together

```
┌─────────────────────────────────────────────────┐
│               Meranity Ecosystem                │
└─────────────────────────────────────────────────┘

1. Token Layer
   ├─> MERA Token (existing)
   └─> Multi-Purpose Vault (NEW)
       ├─> Staking
       ├─> Governance
       └─> Creator Benefits

2. NFT Layer
   ├─> LFG NFT (existing)
   └─> Content NFTs (NEW)
       ├─> Premium posts as NFTs
       └─> Collectible articles

3. Game Layer
   └─> T2Earn (existing)

4. Content Layer (NEW)
   ├─> Blog Contract
   ├─> Post Contract
   ├─> Comment Contract
   └─> Tipping System
```

### Integration Flow:

**Current (v1.0):**

1. **User Registers** → Pays 1 SUI → Gets LFG NFT + 100k MERA
2. **User Taps** → Earns MERA tokens from vault
3. **Referrer Benefits** → Gets 50% of SUI fee + 20% of tap rewards
4. **Admin Controls** → Manages supply, fees, cooldowns

**Future (v2.0):**

1. **Token Utility** → Stake MERA → Earn rewards + governance power
2. **Content Creation** → Write posts → Tip in MERA or mint as NFT
3. **Premium Access** → LFG holders get early access to content
4. **NFT Monetization** → Mint posts as NFTs → Earn from sales + royalties
5. **Engagement Loop** → Read content → Earn MERA (T2Earn) → Stake or spend

---

## 💡 Business Model

**Current Revenue Streams:**

- **Registration Fees:** 1 SUI per user (50% protocol, 50% referrers)
- **User Acquisition:** Viral referral system
- **Engagement:** Tap-to-earn game with cooldowns

**Future Revenue Streams:**

- **Content NFT Sales:** Primary sales + 10% royalties
- **Staking Fees:** Small fee on vault deposits/withdrawals
- **Premium Subscriptions:** Monthly MERA for unlimited access
- **Tipping Economy:** Platform fee on tips (1-2%)

**Token Utility:**

- Earn MERA through T2Earn
- Stake MERA for rewards + governance
- Tip creators in MERA
- Buy Content NFTs with MERA
- Premium access with MERA

This is a **Web3 gamified growth engine** combining:

- 🎮 GameFi (tap-to-earn)
- 🔗 Referral marketing
- 🎨 NFT collectibles
- 💰 Token economics
- 📝 Content monetization

---

## 📊 Contract Statistics

### Test Coverage:

#### mera_t2earn

- ✅ 23/23 tests passed
- Covers registration, tapping, referrals, admin functions

#### mera_lfg

- ✅ 9/9 tests passed
- Covers minting, configuration, admin controls

#### mera

- Token contract (no tests in file)

---

## 🚀 Deployment Order

1. **Deploy `mera`** → Get MERA token and TreasuryCap
2. **Deploy `mera_lfg`** → Get NFT collection ready
3. **Deploy `mera_t2earn`** → Connect to MERA vault
4. **Fund vault** → Deposit MERA tokens for rewards
5. **Launch** → Users can register and start earning

---

## 🔐 Security Considerations

- Admin capabilities are protected by `AdminCap`
- User profiles prevent duplicate registrations
- Cooldown periods prevent spam
- Vault balance checks prevent over-distribution
- Referral validation ensures referrer exists

---

## 📝 Notes

- All contracts use Sui framework `2024.beta` edition
- Framework version: `framework/mainnet`
- Tested with Sui CLI version 1.60.0
- All tests passing with comprehensive coverage
