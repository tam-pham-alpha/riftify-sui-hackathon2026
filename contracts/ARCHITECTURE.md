# Smart Contract Architecture

## Overview

This document describes the policy-based access control architecture for the Meranity NFT platform. The system is built with three independent packages that work together to provide flexible, modular access and action policies for content NFTs.

## Package Structure

```
contracts/move_sui/
├── policy_core/          # Core policy types and references
├── blog_post_nft/        # NFT contract (policy-agnostic)
└── access_policies/      # Policy implementations
```

## Dependency Graph

```
policy_core (no dependencies)
    ↓
blog_post_nft (depends on: policy_core, user_profile)
    ↓
access_policies (depends on: policy_core, blog_post_nft)
```

**Key Design:** No circular dependencies! Each package has a clear, one-way dependency chain.

---

## 1. policy_core Package

**Purpose:** Core policy types and references that all other packages depend on.

**Location:** `contracts/move_sui/policy_core/`

**Dependencies:** None (pure core types)

### Modules

#### `policy_types.move`

Defines policy type constants:

**Access Policies (0-99):** Who can view/decrypt content

- `FREE = 0` - Anyone can access
- `TOKEN_GATE = 1` - Token holders only
- `NFT_GATE = 2` - NFT holders only
- `SUBSCRIPTION = 3` - Active subscribers only
- `OWNER = 4` - Only NFT owner can access
- `TIME = 5` - Time-window based access

**Action Policies (100-199):** What can be done with content

- `MINT_EDITION = 100` - Edition minting control
- `REMIX = 101` - Remix/derivative rights
- `COMMERCIAL_USE = 102` - Commercial usage rights
- `SUBLICENSE = 103` - Sublicensing rights
- `TRANSFER_RESTRICTED = 104` - Transfer restrictions

**Composite Policies (200+):** Advanced access control

- `COMPOSITE = 200` - Combines multiple policies with AND logic
- `NEGATIVE = 6` - Inverts any policy (NOT logic) - _Future implementation_

#### `policy_ref.move`

Defines the `PolicyRef` struct:

```move
public struct PolicyRef has store, drop, copy {
    policy_type: u8,        // Type constant from policy_types
    policy_object: address, // Address of policy object (or @0x0 if stateless)
}
```

#### `policy_helpers.move`

Helper functions for creating policy references:

```move
public fun create_free_policy(): PolicyRef
public fun create_owner_policy(): PolicyRef
public fun free_policy_vector(): vector<PolicyRef>
public fun owner_policy_vector(): vector<PolicyRef>
```

---

## 2. blog_post_nft Package

**Purpose:** Content NFT contract - completely policy-agnostic.

**Location:** `contracts/move_sui/blog_post_nft/`

**Dependencies:** `policy_core`, `user_profile`

### Key Design Principles

✅ **Policy-Agnostic:** Only knows about `PolicyRef`, not specific policy implementations  
✅ **Flexible:** Accepts policy vectors as parameters  
✅ **Minimal Dependencies:** Only depends on `policy_core` for the `PolicyRef` type

### Main Struct

```move
public struct ContentNFT has key, store {
    id: UID,
    author: address,
    author_name: String,
    title: String,
    content_cid: String,      // Walrus blob ID
    seal_id: String,          // Seal encryption ID
    content_size: u64,
    thumbnail: String,
    summary: String,
    tags: vector<String>,
    access_policies: vector<PolicyRef>,  // Who can VIEW/decrypt
    action_policies: vector<PolicyRef>,  // What can be DONE
    is_transferable: bool,
    created_at: u64,
    edition_number: u64,
    edition_size: u64,
    royalty_percentage: u64,
}
```

### Key Functions

#### `mint_content_nft()`

Creates a new content NFT with specified policies.

#### `create_edition()`

Public helper function for creating edition NFTs:

```move
public fun create_edition(
    original: &ContentNFT,
    edition_number: u64,
    edition_size: u64,
    royalty_percentage: u64,
    access_policies: vector<PolicyRef>,  // Caller decides
    action_policies: vector<PolicyRef>,  // Caller decides
    ctx: &mut TxContext
): ContentNFT
```

**Design Note:** This function is policy-agnostic. The caller (like `edition_policy`) decides what policies to apply.

---

## 3. access_policies Package

**Purpose:** Implementation of all access and action policies.

**Location:** `contracts/move_sui/access_policies/`

**Dependencies:** `policy_core`, `blog_post_nft`

### Access Policies (Who Can View)

#### `free_policy.move`

- **Type:** Stateless
- **Rule:** Anyone can access
- **SEAL Function:** `seal_approve()` - Always passes

#### `owner_policy.move`

- **Type:** Stateless
- **Rule:** Only NFT owner can access
- **SEAL Function:** `seal_approve()` - Checks `ctx.sender() == nft.author`

#### `subscription_policy.move`

- **Type:** Stateful (has policy object)
- **Rule:** Must hold valid subscription NFT
- **Features:**
  - Time-based subscriptions
  - Creator management
  - Subscription NFT minting

#### `time_policy.move`

- **Type:** Stateful (has policy object)
- **Rule:** Access only within time window
- **Features:**
  - Start/end timestamps
  - Creator management
  - Time window updates

### Composite Policies (Advanced Access Control)

#### `composite_policy.move`

- **Type:** Stateful (has policy object)
- **Purpose:** Combines multiple policies with AND logic
- **Features:**
  - Stores vector of PolicyRef (max 10 policies)
  - All policies must pass for access
  - Verification happens in SEAL backend
  - Enables complex access patterns

**Structure:**

```move
public struct CompositePolicy has key {
    id: UID,
    creator: address,
    policies: vector<PolicyRef>,  // ALL must pass (AND logic)
}
```

**Usage Examples:**

```move
// Time-limited subscriber access: SUBSCRIPTION AND TIME
let policies = vector[
    subscription_policy_ref,
    time_policy_ref
];
let composite = composite_policy::create_and_share(policies, ctx);

// Use in NFT
mint_content_nft(
    ...,
    vector[composite_policy_ref],
    ...,
);
```

**Access Patterns:**

- **A AND B**: `CompositePolicy([A, B])`
- **(A OR B) AND C**: NFT with `[Composite(A,C), Composite(B,C)]`
- **A AND B AND C**: `CompositePolicy([A, B, C])`

### Action Policies (What Can Be Done)

#### `edition_policy.move`

- **Type:** Stateful (has policy object)
- **Purpose:** Controls edition minting
- **Features:**
  - Mint price in SUI
  - Max editions (0 = unlimited)
  - Edition counter
  - Royalty percentage
  - Active/paused state
  - Total revenue tracking

**Key Function:**

```move
entry fun mint_edition(
    policy: &mut EditionPolicy,
    original: &ContentNFT,
    payment: Coin<SUI>,
    ctx: &mut TxContext
)
```

**Flow:**

1. Validates minting rules (active, not sold out, correct payment)
2. Increments edition counter
3. Sends payment to creator
4. Calls `blog_post_nft::create_edition()` with owner policy
5. Transfers edition to buyer

**Default Behavior:** Editions use `owner_policy` - only the buyer can access their edition.

---

## Policy Integration with SEAL

All access policies implement a `seal_approve()` function that SEAL calls to verify access:

```move
public fun seal_approve(
    policy: &PolicyObject,  // or &ContentNFT for stateless policies
    user: address,
    ctx: &TxContext
)
```

**SEAL Flow:**

1. User requests encrypted content
2. SEAL reads NFT's `access_policies` vector
3. For each `PolicyRef`, SEAL calls the corresponding `seal_approve()` function
4. If ANY policy approves, access is granted
5. SEAL decrypts and returns content

---

## Usage Examples

### Example 1: Public Content

```move
// Create free-access NFT
mint_content_nft(
    profile,
    title,
    content_cid,
    seal_id,
    // ...
    policy_core::policy_helpers::free_policy_vector(),  // Anyone can view
    vector::empty(),                                     // No action restrictions
    // ...
);
```

### Example 2: Owner-Only Content

```move
// Create owner-only NFT
mint_content_nft(
    profile,
    title,
    content_cid,
    seal_id,
    // ...
    policy_core::policy_helpers::owner_policy_vector(), // Only owner can view
    vector::empty(),
    // ...
);
```

### Example 3: Collectible with Editions

```move
// 1. Create original NFT
create_collectible_post(
    profile,
    title,
    content_cid,
    // ...
    max_editions: 100,
    ctx
);

// 2. Create EditionPolicy
edition_policy::create_and_share(
    nft_id,
    1_000_000_000,  // 1 SUI per edition
    100,            // Max 100 editions
    5,              // 5% royalty
    ctx
);

// 3. User mints edition
edition_policy::mint_edition(
    policy,    // EditionPolicy object
    original,  // Original ContentNFT
    payment,   // Coin<SUI> with 1 SUI
    ctx
);
// → Edition created with owner_policy (only buyer can access)
```

### Example 4: Time-Limited Subscriber Access (Composite)

```move
// 1. Create subscription policy
let sub_policy = subscription_policy::create(creator, 30_000, ctx);
transfer::share_object(sub_policy);

// 2. Create time policy (e.g., weekly release window)
let time_policy = time_policy::create(
    start_time,
    end_time,
    ctx
);
transfer::share_object(time_policy);

// 3. Create composite policy (SUBSCRIPTION AND TIME)
let policies = vector[
    policy_helpers::create_subscription_policy(sub_policy_addr),
    policy_helpers::create_time_policy(time_policy_addr)
];
let composite = composite_policy::create_and_share(policies, ctx);

// 4. Create NFT with composite policy
mint_content_nft(
    profile,
    title,
    content_cid,
    // ...
    vector[policy_helpers::create_composite_policy(composite_addr)],
    vector::empty(),
    // ...
);
// → User needs BOTH active subscription AND access during time window
```

### Example 5: Subscription Content

```move
// 1. Create subscription policy
let policy = subscription_policy::create(
    creator_address,
    30_000,  // 30 days in ms
    ctx
);

// 2. Create NFT with subscription policy
mint_content_nft(
    profile,
    title,
    content_cid,
    // ...
    vector[policy_ref::new(policy_types::subscription(), policy_address)],
    vector::empty(),
    // ...
);

// 3. User subscribes
subscription_policy::mint_subscription(policy, payment, ctx);
// → User receives subscription NFT
// → Can access content while subscription is active
```

---

## Architecture Benefits

### 1. No Circular Dependencies

- Clean, one-way dependency chain
- Each package has clear responsibilities
- Easy to understand and maintain

### 2. Policy-Agnostic NFT Contract

- `blog_post_nft` doesn't know about specific policies
- Only depends on `PolicyRef` type
- Can work with any policy implementation

### 3. Modular Policy System

- Add new policies without modifying NFT contract
- Policies are independent and reusable
- Mix and match policies as needed

### 4. Flexible Edition Minting

- `edition_policy` lives in `access_policies`
- Can import and use `ContentNFT`
- Caller decides edition policies via parameters

### 5. SEAL Integration

- Policies implement standard `seal_approve()` interface
- SEAL can verify any policy type
- Extensible for future policy types

---

## Adding New Policies

To add a new access policy:

1. **Add constant to `policy_core/policy_types.move`:**

   ```move
   const MY_POLICY: u8 = 6;
   ```

2. **Create policy module in `access_policies/`:**

   ```move
   module access_policies::my_policy {
       public fun seal_approve(
           policy: &MyPolicy,
           user: address,
           ctx: &TxContext
       ) {
           // Validation logic
       }
   }
   ```

3. **Add helper to `policy_core/policy_helpers.move`:**

   ```move
   public fun create_my_policy(policy_addr: address): PolicyRef {
       policy_ref::new(policy_types::my_policy(), policy_addr)
   }
   ```

4. **Use in NFT creation:**
   ```move
   mint_content_nft(..., my_policy_vector(), ...)
   ```

---

## Future Enhancements

- **Negative policy:** Invert any policy (NOT logic) - structure ready, SEAL backend needed
- **Token-gate policy:** Require specific token holdings
- **NFT-gate policy:** Require specific NFT ownership
- **Remix policy:** Control derivative work creation
- **Commercial use policy:** License commercial usage
- **Policy templates:** Pre-configured composites for common scenarios
- **Nested composites:** Composite of composites for complex logic
- **Policy marketplace:** Trade/sell policy objects

---

## Summary

This architecture provides a clean, modular, and extensible system for managing access and action policies on content NFTs. The separation into three packages (`policy_core`, `blog_post_nft`, `access_policies`) ensures no circular dependencies while maintaining maximum flexibility. The NFT contract remains completely policy-agnostic, allowing for unlimited policy combinations and future extensions without modifying core contracts.
