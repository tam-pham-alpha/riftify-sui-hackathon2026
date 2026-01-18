# Content NFT Features - Meranity

This document details how Content NFTs integrate with the Meranity blogging platform to enable premium content monetization.

---

## 📝 Overview

All blog posts in Meranity are minted as NFTs. This creates a unified system where every piece of content is:

- Owned by the author
- Tradeable on secondary markets
- Protected by built-in royalties
- Monetizable from day one

**Key Principle:** Every post is an NFT. Authors control access levels and pricing.

---

## 🎯 Content Access Levels

Authors can choose how their NFT posts are accessed:

### **1. Public (Free)**

- Anyone can read
- Author still owns NFT
- Can receive tips in MERA
- Good for building audience

### **2. Gated (Premium)**

- Must own NFT to read
- Transferable ownership
- Collectible content
- Higher monetization

### **3. Limited Edition**

- Multiple editions (e.g., 1/100)
- Each edition is a separate NFT
- Scarcity drives value
- Collector market

### **4. LFG Exclusive**

- Only LFG NFT holders can access
- Community-gated content
- Rewards early supporters
- Free for LFG holders

---

## 🔄 Content Creation Flow

```
Author writes post
       ↓
Mint as NFT (always)
       ↓
Set Access Level
       ↓
   ┌───┴───┬───────┬──────────┐
   ↓       ↓       ↓          ↓
Public  Gated  Limited    LFG Only
(Free)  (Premium) Edition  (Exclusive)
   ↓       ↓       ↓          ↓
 Tips   Ownership Multiple   Community
 Only    Transfer  Owners     Access
```

---

## 💡 Use Cases by Access Level

### **Public NFTs (Free to Read):**

- Daily articles & updates
- Community content
- Audience building
- Tip-based monetization
- Author retains NFT ownership

### **Gated NFTs (Premium):**

- Exclusive research/analysis
- Premium guides/tutorials
- In-depth technical content
- Must buy NFT to access

### **Limited Edition NFTs:**

- Collectible articles
- Milestone posts (e.g., "First Post")
- Special series (e.g., "Web3 Guide 1/10")
- Numbered editions create scarcity

### **LFG Exclusive NFTs:**

- Early supporter rewards
- Community-only content
- Behind-the-scenes access
- Free for LFG holders, paid for others

---

## 🏗️ Architecture

### **Unified NFT System**

```move
// Every post is an NFT
struct ContentNFT has key, store {
  id: UID,
  blog_id: ID,
  title: String,
  content_cid: String,         // IPFS hash
  author: address,
  mint_number: u64,
  edition_size: u64,           // 1 for unique, >1 for editions
  access_type: u8,             // 0=public, 1=gated, 2=LFG-only
  price: u64,                  // 0 for free, >0 for paid
  royalty_percentage: u64,
  created_at: u64,
  is_transferable: bool,       // false for public NFTs
}
```

**Key Design Decisions:**

1. **Everything is an NFT** - Simplifies architecture
2. **Access via metadata** - `access_type` field controls visibility
3. **Flexible pricing** - Can be free (public) or paid (gated)
4. **Optional transfer** - Public NFTs stay with author
5. **Edition support** - Single or multiple copies

### **Configuration Reference**

#### **Public NFT (Free):**

```
access_type = 0
price = 0
is_transferable = false
edition_size = 1
```

- Anyone can read
- Author keeps NFT
- Tips only

#### **Gated NFT (Premium):**

```
access_type = 1
price > 0
is_transferable = true
edition_size = 1
```

- Must buy NFT to read
- Can resell with royalties
- Single owner

#### **Limited Edition:**

```
access_type = 1
price > 0
is_transferable = true
edition_size > 1
```

- Multiple copies (e.g., 1/100)
- Each edition is separate NFT
- Collectors can own different editions

#### **LFG Exclusive:**

```
access_type = 2
price = 0 (or > 0)
is_transferable = false (or true)
edition_size = 1
```

- Only LFG NFT holders can access
- Community-gated content
- Rewards early supporters

---

## 🎨 Core Features

### **1. Mint Posts as NFTs**

```move
public entry fun mint_content_nft(
  blog_id: ID,
  title: String,
  content_cid: String,
  access_type: u8,           // 0=public, 1=gated, 2=LFG-only
  edition_size: u64,         // 1 for unique, >1 for editions
  price: u64,                // 0 for free, >0 for paid (in MERA)
  royalty_percentage: u64,   // 0-20%
  is_transferable: bool,     // false for public posts
  ctx: &mut TxContext
) {
  // Validate author owns blog
  // Create NFT with all metadata
  // Set access controls
  // Transfer to author (or first buyer if gated)
  // Emit mint event
}
```

**Features:**

- **Unified minting** - One function for all post types
- **Flexible access** - Public, gated, or LFG-exclusive
- **Edition support** - Single (1/1) or multiple (1/100)
- **Dynamic pricing** - Free or paid in MERA
- **Royalty config** - 0-20% on secondary sales
- **Transfer control** - Public posts stay with author

---

### **2. Premium Content Gating**

```move
public fun can_read_content(
  nft: &ContentNFT,
  reader: address,
  lfg_nft: Option<&LFG_NFT>
): bool {
  // Check access_type
  match nft.access_type {
    0 => true,  // Public - anyone can read
    1 => {      // Gated - must own NFT
      nft.owner == reader || owns_any_edition(reader, nft.id)
    },
    2 => {      // LFG-only - must have LFG NFT
      is_some(&lfg_nft)
    },
    _ => false
  }
}
```

**Access Control:**

- **Type 0 (Public):** Anyone can read, author keeps NFT
- **Type 1 (Gated):** Must own NFT or any edition to read
- **Type 2 (LFG-only):** Must hold LFG NFT to access
- **Transferable flag:** Controls if NFT can be sold

---

### **3. Royalties on Resales**

```move
public entry fun transfer_content_nft(
  nft: ContentNFT,
  payment: Coin<MERA>,
  ctx: &mut TxContext
) {
  // Check if NFT is transferable
  assert!(nft.is_transferable, ERR_NOT_TRANSFERABLE);

  let sale_price = coin::value(&payment);
  let royalty_amount = sale_price * nft.royalty_percentage / 100;

  // Take royalty for original author
  let royalty_coin = coin::split(&mut payment, royalty_amount, ctx);
  transfer::public_transfer(royalty_coin, nft.author);

  // Transfer remaining to seller
  transfer::public_transfer(payment, nft.owner);

  // Transfer NFT to buyer
  transfer::public_transfer(nft, ctx.sender());
}
```

**Royalty Features:**

- **Perpetual royalties** - Author earns forever
- **Configurable** - 0-20% (typically 10%)
- **Automatic** - Built into transfer function
- **On-chain tracking** - All sales recorded
- **Transfer control** - Public NFTs can't be sold

---

### **4. Collector Badges**

```move
struct CollectorBadge has key, store {
  id: UID,
  collector: address,
  nfts_collected: u64,
  unique_authors: u64,
  tier: String,  // Bronze, Silver, Gold, Platinum
  perks: vector<String>,
}

public fun update_collector_badge(
  badge: &mut CollectorBadge,
  nft_count: u64
) {
  badge.nfts_collected = nft_count;

  // Update tier based on collection size
  if (nft_count >= 100) {
    badge.tier = utf8(b"Platinum");
  } else if (nft_count >= 50) {
    badge.tier = utf8(b"Gold");
  } else if (nft_count >= 20) {
    badge.tier = utf8(b"Silver");
  } else if (nft_count >= 5) {
    badge.tier = utf8(b"Bronze");
  }
}
```

**Badge Tiers:**

- **Bronze:** 5+ NFTs collected
- **Silver:** 20+ NFTs collected
- **Gold:** 50+ NFTs collected
- **Platinum:** 100+ NFTs collected

**Perks:**

- Discounts on future NFT mints
- Early access to new drops
- Exclusive community access
- Governance voting power

---

## 💰 Monetization Models

### **For Authors:**

#### **1. Primary Sales**

```
Mint 100 editions at 10 MERA each
= 1,000 MERA upfront revenue
```

#### **2. Royalties**

```
10% on all secondary sales
= Passive income forever
```

#### **3. Tiered Access**

```
- Free preview (first 500 words)
- Full content requires NFT ownership
- Upsell to NFT collectors
```

#### **4. Limited Editions**

```
- First 10 readers get special edition
- Signed by author (on-chain signature)
- Increased scarcity = higher value
```

---

### **For Collectors:**

#### **1. Speculation**

```
Buy early from promising authors
→ Author becomes popular
→ Resell at higher price
```

#### **2. Access**

```
Own NFT = Read premium content
+ Exclusive community access
+ Author Q&A sessions
```

#### **3. Status**

```
Collector badges
+ Early supporter recognition
+ Display in profile
```

#### **4. Utility**

```
NFT holders get:
- Governance rights
- Priority access to new content
- Discounts on future mints
```

---

## 🔗 Integration with Existing System

### **With MERA Token:**

- ✅ Pay for NFT mints in MERA
- ✅ Tip NFT posts in MERA
- ✅ Stake MERA to unlock premium content
- ✅ Earn MERA from NFT sales

### **With LFG NFT:**

- ✅ LFG holders get free access to some NFT content
- ✅ LFG holders get 20% discount on NFT mints
- ✅ Early access to new NFT drops (24h before public)
- ✅ Exclusive LFG-only content NFTs

### **With T2Earn:**

- ✅ Earn MERA by reading NFT content
- ✅ Earn bonus MERA for collecting NFTs (10% bonus)
- ✅ Referral rewards for sharing NFT posts (5% of sale)
- ✅ Daily quests: "Collect 3 NFTs this week"

### **With Vault:**

- ✅ Stake MERA to unlock all NFT content (subscription model)
- ✅ Creator vaults for NFT revenue management
- ✅ Governance on NFT policies (royalty %, platform fees)
- ✅ Vault stakers get 50% discount on NFTs

---

## 📊 Example User Journeys

### **Journey 1: Free Reader → Collector**

1. Reads free blog posts
2. Tips favorite author 100 MERA
3. Author announces NFT drop
4. Reader mints NFT for 10 MERA
5. Gets premium content access
6. Collects 5 NFTs → Earns Bronze badge
7. Gets 10% discount on future mints

---

### **Journey 2: Author Monetization**

1. Publishes 10 free posts (builds 1,000 followers)
2. Creates premium research post
3. Mints as NFT (100 editions, 10 MERA each)
4. Earns 1,000 MERA from primary sales
5. NFTs trade on secondary market (avg 20 MERA)
6. Earns 10% royalties on each trade (2 MERA per sale)
7. 50 secondary sales = 100 MERA passive income

**Total Revenue:** 1,100 MERA from one post

---

### **Journey 3: Speculator**

1. Discovers new author with 100 followers
2. Buys their first NFT post for 10 MERA
3. Author grows to 10,000 followers
4. NFT value increases to 100 MERA (10x)
5. Sells on secondary market
6. Original author gets 10 MERA royalty
7. Speculator profits 80 MERA (after royalty & fees)

---

## 🎯 Implementation Phases

### **Phase 2: NFT Blogging (Foundation)**

- 🔲 ContentNFT contract (unified system)
- 🔲 Mint all posts as NFTs
- 🔲 Access type system (public/gated/LFG)
- 🔲 IPFS integration
- 🔲 Basic tipping in MERA
- 🔲 Comment system

### **Phase 3: Monetization & Trading**

- 🔲 Edition support (1/100)
- 🔲 Primary sales in MERA
- 🔲 Royalty system on transfers
- 🔲 Transfer controls (public vs gated)
- 🔲 Price discovery mechanism

### **Phase 4: Advanced Features (Scale)**

- 🔲 Collector badges & tiers
- 🔲 NFT-gated communities
- 🔲 Cross-platform utility
- 🔲 Secondary marketplace integration
- 🔲 Auction system for rare NFTs
- 🔲 Bundling (buy multiple posts as set)

---

## 🔐 Security Considerations

### **Access Control:**

- Verify NFT ownership before content access
- Prevent unauthorized minting
- Validate royalty percentages (max 20%)

### **Royalty Protection:**

- Enforce royalty payments on all transfers
- Prevent royalty bypass attacks
- Track all secondary sales on-chain

### **Content Protection:**

- IPFS content is public but gated
- NFT ownership required to decrypt premium sections
- Watermark content with NFT ID

### **Economic Security:**

- Prevent spam minting (minimum price)
- Rate limit NFT creation per author
- Anti-manipulation measures for badges

---

## 📈 Success Metrics

### **Phase 3 Goals:**

- 100+ Content NFTs minted
- 50+ unique collectors
- 500+ MERA in NFT sales
- 10+ authors earning from NFTs

### **Phase 4 Goals:**

- 1,000+ Content NFTs minted
- 500+ unique collectors
- 10,000+ MERA in NFT sales
- 100+ authors earning from NFTs
- 50+ secondary market trades

---

## 🚀 Next Steps

1. **Design Phase:**

   - Finalize ContentNFT struct
   - Design royalty mechanism
   - Plan access control system

2. **Development Phase:**

   - Implement core NFT contract
   - Add minting functionality
   - Build access control
   - Integrate with blog system

3. **Testing Phase:**

   - Unit tests for all functions
   - Integration tests with blog
   - Security audit
   - Testnet deployment

4. **Launch Phase:**
   - Mainnet deployment
   - Author onboarding
   - Community education
   - Marketing campaign

---

## 📚 Additional Resources

- [Sui NFT Standard](https://docs.sui.io/standards/nft)
- [IPFS Documentation](https://docs.ipfs.tech/)
- [Content Monetization Best Practices](#)
- [NFT Royalty Standards](#)

---

**Last Updated:** November 16, 2025  
**Status:** Planning Phase  
**Target Launch:** Q1 2026
