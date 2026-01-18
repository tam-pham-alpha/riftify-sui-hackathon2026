# Access Policies Package

Independent, reusable access control system for Sui Move contracts.

## Overview

This package provides a flexible policy-based access control system that can be used by any contract requiring content access management. Policies are referenced by NFTs/objects, and SEAL calls them directly for verification.

## Architecture

```
access_policies (standalone package)
├── policy_types.move      - Policy type constants
├── policy_ref.move        - Lightweight policy references
├── free_policy.move       - Public content policy
├── subscription_policy.move - NFT-based subscriptions
└── policy_helpers.move    - Helper functions
```

## Modules

### `policy_types`

Defines policy type constants:

- **Access Policies (0-99)**: FREE, TOKEN_GATE, NFT_GATE, SUBSCRIPTION, OWNER, TIME
- **Action Policies (100-199)**: MINT_EDITION, REMIX, COMMERCIAL_USE, etc.
- **Composite Policies (200+)**: COMPOSITE

### `policy_ref`

Lightweight reference struct containing:

- `policy_type: u8` - Which policy to use
- `policy_object: address` - Address of policy instance

### `free_policy`

Simplest policy - allows anyone to access content.

```move
public fun seal_approve(_policy_object: address, _user: address)
```

### `subscription_policy`

NFT-based subscription system (OnlyFans-style):

- Issues `SubscriptionNFT` to subscribers
- Time-based expiration
- Creator-managed subscriptions

```move
public fun create(ctx: &mut TxContext): SubscriptionPolicy
public fun subscribe(policy, subscriber, expires_at, clock, ctx)
public fun seal_approve(policy, subscription_nft, clock)
```

### `time_policy`

Time-window based access control:

- Content accessible only within specific time window
- Configurable start and end times
- Useful for scheduled releases, embargoes, time-limited content

```move
public fun create(start_time, end_time, ctx): TimePolicy
public fun seal_approve(policy, clock, ctx)
public fun is_accessible(policy, clock): bool
public fun update_start_time(policy, new_start_time, ctx)
public fun update_end_time(policy, new_end_time, ctx)
```

### `policy_helpers`

Convenience functions:

```move
public fun free_policy_vector(): vector<PolicyRef>
public fun create_subscription_policy(address): PolicyRef
public fun create_time_policy(address): PolicyRef
```

## Usage

### In Your Contract

**Add dependency in Move.toml:**

```toml
[dependencies]
access_policies = { local = "../access_policies" }

[addresses]
access_policies = "0x0"
```

**Import in your module:**

```move
use access_policies::policy_ref::PolicyRef;
use access_policies::policy_helpers;
```

**Store policies in your NFT:**

```move
public struct MyNFT has key, store {
    id: UID,
    access_policies: vector<PolicyRef>,  // User can satisfy ANY
    // ... other fields
}
```

### Examples

**Public content:**

```move
access_policies: policy_helpers::free_policy_vector()
```

**Subscription-only:**

```move
// 1. Creator creates policy
let policy = subscription_policy::create(ctx);
transfer::share_object(policy);

// 2. Add to NFT
access_policies: vector[
    policy_ref::new(policy_types::subscription(), policy_address)
]

// 3. Subscribe users
subscription_policy::subscribe(policy, user_addr, expires_at, clock, ctx);
```

**Time-limited content:**

```move
// 1. Create time policy (available for 7 days)
let now = clock.timestamp_ms();
let start_time = now;
let end_time = now + (7 * 24 * 60 * 60 * 1000); // 7 days in ms
let policy = time_policy::create(start_time, end_time, ctx);
transfer::share_object(policy);

// 2. Add to NFT
access_policies: vector[
    policy_ref::new(policy_types::time(), policy_address)
]
```

**Scheduled release (subscribers get early access):**

```move
// Subscribers: immediate access
// Public: access after 24 hours
let now = clock.timestamp_ms();
let public_release = now + (24 * 60 * 60 * 1000);
let time_policy = time_policy::create(public_release, 0, ctx);

access_policies: vector[
    policy_ref::new(SUBSCRIPTION, sub_policy),  // OR subscribe (immediate)
    policy_ref::new(TIME, time_policy_addr),    // OR wait 24h (public)
]
```

**Multiple access methods:**

```move
access_policies: vector[
    policy_ref::new(SUBSCRIPTION, sub_policy),  // OR subscribe
    policy_ref::new(TOKEN_GATE, ppv_policy),    // OR pay-per-view
]
```

## SEAL Integration

1. SEAL reads `access_policies` from NFT
2. User chooses which policy to satisfy
3. SEAL calls chosen policy's `seal_approve()` directly
4. Policy validates access
5. If valid, SEAL provides decryption key

## Deployment

**Deploy access_policies first:**

```bash
cd access_policies
sui client publish --gas-budget 100000000
```

**Then deploy your contract:**

```bash
cd ../your_contract
sui client publish --gas-budget 100000000
```

## Benefits

- **Independent deployment** - Update policies without touching dependent contracts
- **Reusable** - Multiple contracts can use same policy system
- **Extensible** - Add new policies without breaking existing ones
- **Flexible** - Contracts choose which policies to support

## Implemented Policies

✅ **free_policy** - Public content (anyone can access)
✅ **subscription_policy** - NFT-based subscriptions with expiration
✅ **time_policy** - Time-window based access control

## Future Policies

Ready to implement:

- `token_gate_policy` - Require token balance for access
- `nft_gate_policy` - Require NFT ownership from specific collection
- `composite_policy` - Combine multiple policies with AND logic
- `owner_policy` - Only NFT owner can access
- `edition_action_policy` - Control minting/remixing actions

## License

Same as parent project
