# Sui Blockchain Data Structure & Object Model

This document explains Sui's unique object-oriented data model and how different contracts can interact with the same data in the Meranity ecosystem.

---

## 🏗️ Sui's Object Model

```
┌─────────────────────────────────────────────────────────────┐
│                    SUI BLOCKCHAIN                            │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              GLOBAL OBJECT STORAGE                    │  │
│  │                                                        │  │
│  │  Every object has:                                    │  │
│  │  • Unique ID (UID)                                    │  │
│  │  • Owner (address, shared, or immutable)              │  │
│  │  • Version number                                     │  │
│  │  • Type (defined by module)                           │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## 📦 Object Ownership Types

```
┌─────────────────────────────────────────────────────────────┐
│                    OBJECT OWNERSHIP                          │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  1. OWNED by Address                                        │
│     ┌─────────────┐                                         │
│     │ ContentNFT  │  ← Only owner can access/modify        │
│     │ id: 0x123   │                                         │
│     │ owner: 0xA  │                                         │
│     └─────────────┘                                         │
│                                                              │
│  2. SHARED (Multiple contracts can access)                  │
│     ┌─────────────┐                                         │
│     │ GameConfig  │  ← Anyone can read, consensus for write│
│     │ id: 0x456   │                                         │
│     │ shared: true│                                         │
│     └─────────────┘                                         │
│                                                              │
│  3. IMMUTABLE (Read-only by everyone)                       │
│     ┌─────────────┐                                         │
│     │ Constants   │  ← Cannot be modified                   │
│     │ id: 0x789   │                                         │
│     │ frozen: true│                                         │
│     └─────────────┘                                         │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔄 How Meranity Contracts Interact

```
┌────────────────────────────────────────────────────────────────┐
│                    MERANITY ECOSYSTEM                           │
└────────────────────────────────────────────────────────────────┘

        ┌─────────────────────────────────────┐
        │      SHARED GAME CONFIG             │
        │  (Shared Object - 0x456)            │
        │                                     │
        │  • User profiles map                │
        │  • Global settings                  │
        │  • Leaderboard data                 │
        └──────────┬──────────────────────────┘
                   │
                   │ Multiple contracts can access
                   │
        ┌──────────┴──────────┬───────────────┬──────────────┐
        │                     │               │              │
        ▼                     ▼               ▼              ▼
┌──────────────┐    ┌──────────────┐  ┌──────────────┐  ┌─────────┐
│ content_nft  │    │ pume_t2earn  │  │  pume_lfg    │  │ Future  │
│   Module     │    │   Module     │  │   Module     │  │ Modules │
└──────┬───────┘    └──────┬───────┘  └──────┬───────┘  └─────────┘
       │                   │                 │
       │ Creates           │ Manages         │ Verifies
       │                   │                 │
       ▼                   ▼                 ▼
┌──────────────┐    ┌──────────────┐  ┌──────────────┐
│ ContentNFT   │    │ UserProfile  │  │   LFG NFT    │
│ (Owned)      │    │ (in Config)  │  │  (Owned)     │
│              │    │              │  │              │
│ id: 0x123    │    │ username     │  │ id: 0xABC    │
│ owner: 0xA   │    │ posts: 5     │  │ owner: 0xA   │
│ author: 0xA  │    │ mera: 1000   │  │ tier: Gold   │
│ title: "..."  │    │ nft_id: 0x123│  │              │
│ access: 2    │    └──────────────┘  └──────────────┘
│ (LFG-only)   │
└──────────────┘
```

---

## 🔗 Cross-Contract Interaction Example

Here's how the `content_nft` module interacts with `pume_t2earn`:

```
┌─────────────────────────────────────────────────────────────┐
│  TRANSACTION: Mint Content NFT                               │
└─────────────────────────────────────────────────────────────┘

1. User calls: content_nft::mint_content_nft()

   ┌──────────────────────────────────────┐
   │ Parameters:                          │
   │ • game_config: &mut GameConfig       │  ← Shared object reference
   │ • title: String                      │
   │ • content_cid: String                │
   │ • access_type: u8                    │
   │ • ...                                │
   └──────────────────────────────────────┘

2. content_nft module accesses GameConfig:

   game_config (Shared Object 0x456)
        │
        ├─→ Read: Get user's profile
        │   pume_t2earn::borrow_user_profile_mut()
        │
        └─→ Write: Update stats
            pume_t2earn::increment_posts_created()

3. Create new ContentNFT object:

   ┌──────────────────────────────────────┐
   │ ContentNFT {                         │
   │   id: object::new(ctx),              │  ← New unique ID
   │   author: ctx.sender(),              │
   │   author_name: from_profile,         │  ← Data from GameConfig
   │   title: "My Post",                  │
   │   access_type: 2,                    │
   │   ...                                │
   │ }                                    │
   └──────────────────────────────────────┘

4. Transfer NFT to author:

   transfer::transfer(nft, ctx.sender())

   Now NFT is OWNED by author's address
```

---

## 🎯 Key Concepts in Meranity Code

### 1. Shared Object Pattern (GameConfig)

```move
// In pume_t2earn module
public struct GameConfig has key {
    id: UID,
    user_profiles: Table<address, UserProfile>,  // Map of users
    // ... other fields
}

// Made shared during initialization
public fun init(ctx: &mut TxContext) {
    let config = GameConfig { ... };
    transfer::share_object(config);  // ← Makes it accessible to all
}
```

**Characteristics:**

- Accessible by any contract
- Requires consensus for writes (slower)
- Perfect for global state like user profiles
- Multiple transactions can read simultaneously

### 2. Owned Object Pattern (ContentNFT)

```move
// In content_nft module
public struct ContentNFT has key, store {
    id: UID,
    author: address,
    // ... fields
}

// Transferred to specific owner
transfer::transfer(nft, owner_address);  // ← Only owner can use it
```

**Characteristics:**

- Only owner can pass as transaction parameter
- Fast execution (no consensus needed)
- Can be transferred or sold
- Parallel processing possible

### 3. Cross-Module Access

```move
// content_nft can call pume_t2earn functions
use pume_t2earn::pume_t2earn::{
    Self as pume_t2earn,
    GameConfig  // Import the type
};

// Access shared object
let user_profile = pume_t2earn::borrow_user_profile_mut(
    game_config,  // Shared object
    ctx.sender()
);
```

**Key Points:**

- Modules can call public functions from other modules
- Type safety enforced at compile time
- No runtime overhead for cross-module calls

---

## 🔐 Access Control & Capabilities

```
┌─────────────────────────────────────────────────────────────┐
│              WHO CAN ACCESS WHAT?                            │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Shared Object (GameConfig):                                │
│  ✓ Any contract can read                                    │
│  ✓ Any contract can write (with proper function access)     │
│  ✓ Requires consensus (slower but shared state)             │
│                                                              │
│  Owned Object (ContentNFT):                                 │
│  ✓ Only owner can pass as parameter                         │
│  ✓ Fast transactions (no consensus needed)                  │
│  ✓ Can be transferred to others                             │
│                                                              │
│  Object with 'store' ability:                               │
│  ✓ Can be stored inside other objects                       │
│  ✓ Can be wrapped/composed                                  │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 Transaction Flow Example

**Scenario:** User wants to set ContentNFT as profile picture

```
┌─────────────────────────────────────────────────────────────┐
│ Transaction Inputs:                                          │
│ • game_config (Shared Object 0x456)                         │
│ • nft (Owned Object 0x123, owned by sender)                 │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│ content_nft::set_nft_as_pfp<ContentNFT>(                    │
│     game_config: &mut GameConfig,  ← Borrow shared object   │
│     nft: &ContentNFT,              ← Borrow owned object    │
│     ctx: &mut TxContext            ← Transaction context    │
│ )                                                            │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│ 1. Verify sender owns the NFT (automatic by Sui)            │
│ 2. Get user profile from GameConfig                         │
│ 3. Store NFT's ID in profile                                │
│ 4. NFT remains owned by user (just borrowed, not moved)     │
└─────────────────────────────────────────────────────────────┘
```

**Important Notes:**

- Sui automatically verifies ownership before allowing access
- Objects can be borrowed (`&` or `&mut`) without transferring ownership
- Transaction fails if sender doesn't own required objects

---

## 💡 Why This Design is Powerful

### 1. Parallel Execution

- Owned objects can be processed in parallel (no conflicts)
- Transactions touching different objects don't block each other
- Massive scalability improvement over account-based blockchains

### 2. Composability

- Different modules can work with the same shared state
- No need to redeploy contracts to add new features
- Ecosystem grows organically

### 3. Type Safety

- Sui ensures only valid operations at compile time
- Impossible to pass wrong object types
- Catches bugs before deployment

### 4. No Double-Spend

- Object ownership prevents double-spending automatically
- No need for explicit checks in code
- Guaranteed by the blockchain layer

### 5. Gas Efficiency

- Only pay for objects you touch
- Parallel execution reduces congestion
- Predictable gas costs

---

## 🔮 Future Expansion Example

You could add a new `marketplace` module that interacts with existing objects:

```move
module marketplace::marketplace {
    use content_nft::content_nft::ContentNFT;
    use pume_t2earn::pume_t2earn::GameConfig;

    // List NFT for sale
    public fun list_nft(
        game_config: &mut GameConfig,  // Same shared object!
        nft: ContentNFT,               // Takes ownership
        price: u64,
        ctx: &mut TxContext
    ) {
        // Create listing object
        let listing = Listing {
            id: object::new(ctx),
            nft_id: object::id(&nft),
            seller: ctx.sender(),
            price,
        };

        // Escrow the NFT
        transfer::transfer(nft, @marketplace);

        // Share the listing
        transfer::share_object(listing);
    }

    // Buy NFT from listing
    public fun buy_nft(
        game_config: &mut GameConfig,  // Update buyer's profile
        listing: Listing,
        payment: Coin<SUI>,
        ctx: &mut TxContext
    ) {
        // Verify payment amount
        // Transfer NFT to buyer
        // Pay seller
        // Update stats in GameConfig
        // ...
    }
}
```

**Benefits:**

- No need to modify `content_nft` or `pume_t2earn` modules
- Seamlessly integrates with existing data structures
- Can add royalty payments, auction features, etc.
- All while maintaining type safety and security

---

## 📊 Comparison with Other Blockchains

| Feature                  | Sui             | Ethereum            | Solana               |
| ------------------------ | --------------- | ------------------- | -------------------- |
| **Data Model**           | Object-oriented | Account-based       | Account-based        |
| **Parallel Execution**   | ✅ Native       | ❌ Sequential       | ⚠️ Limited           |
| **Ownership Model**      | Explicit        | Implicit            | Implicit             |
| **Cross-Contract Calls** | Type-safe       | ABI-based           | Program-based        |
| **Gas Efficiency**       | Pay per object  | Pay per computation | Pay per compute unit |
| **Composability**        | High            | Medium              | Medium               |

---

## 🎓 Best Practices for Meranity

### 1. Use Shared Objects for Global State

```move
// ✅ Good: GameConfig as shared object
transfer::share_object(game_config);
```

### 2. Use Owned Objects for User Assets

```move
// ✅ Good: ContentNFT owned by user
transfer::transfer(nft, user_address);
```

### 3. Borrow When Possible, Move When Necessary

```move
// ✅ Good: Borrow for reading
public fun get_nft_title(nft: &ContentNFT): String { ... }

// ✅ Good: Move for transferring ownership
public fun transfer_nft(nft: ContentNFT, recipient: address) { ... }
```

### 4. Use Generics for Flexibility

```move
// ✅ Good: Works with any NFT type
public fun set_nft_as_pfp<T: key + store>(
    game_config: &mut GameConfig,
    nft: &T,
    ctx: &mut TxContext
) { ... }
```

### 5. Keep Shared Object Updates Minimal

```move
// ✅ Good: Only update what's necessary
pume_t2earn::increment_posts_created(user_profile);

// ❌ Bad: Unnecessary writes to shared object
// Don't store data that could be in owned objects
```

---

## 🔍 Debugging Tips

### Check Object Ownership

```bash
# View object details
sui client object <OBJECT_ID>

# Check if object is shared
sui client object <OBJECT_ID> --json | jq '.owner'
```

### Verify Transaction Effects

```bash
# See what objects were created/modified
sui client tx-block <DIGEST> --json | jq '.effects'
```

### Test Cross-Module Interactions

```move
#[test]
fun test_cross_module_interaction() {
    // Create shared GameConfig
    let game_config = pume_t2earn::test_create_game_config(ctx);

    // Create ContentNFT using GameConfig
    content_nft::mint_content_nft(&mut game_config, ...);

    // Verify both modules updated correctly
}
```

---

## 📚 Additional Resources

- [Sui Object Model Documentation](https://docs.sui.io/concepts/object-model)
- [Move Language Book](https://move-language.github.io/move/)
- [Sui Examples Repository](https://github.com/MystenLabs/sui/tree/main/examples)
- [Meranity Architecture Docs](./README.md)

---

**Last Updated:** November 22, 2025
