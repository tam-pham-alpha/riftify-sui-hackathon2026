module access_policies::subscription_policy {
    use policy_core::policy_types;
    use sui::clock::Clock;

    /// Error codes
    const E_NOT_CREATOR: u64 = 1;
    const E_SUBSCRIPTION_EXPIRED: u64 = 2;
    const E_INVALID_CREATOR: u64 = 3;

    /// Subscription-based access policy (OnlyFans-style)
    /// This is the policy object that NFTs reference
    public struct SubscriptionPolicy has key {
        id: UID,
        creator: address,
    }

    /// Subscription NFT - proof of subscription
    /// Users receive this when they subscribe
    public struct SubscriptionNFT has key, store {
        id: UID,
        policy_id: ID,        // Which SubscriptionPolicy this is for
        creator: address,     // Creator address (for verification)
        subscriber: address,  // Who subscribed
        expires_at: u64,      // Expiry timestamp
        created_at: u64,      // When subscription was created
    }

    /// Event when subscription policy is created
    public struct SubscriptionPolicyCreatedEvent has copy, drop {
        policy_id: ID,
        creator: address,
    }

    /// Event when user subscribes
    public struct UserSubscribedEvent has copy, drop {
        policy_id: ID,
        subscription_nft_id: ID,
        subscriber: address,
        expires_at: u64,
    }

    /// Create a new subscription policy
    public fun create(ctx: &mut TxContext): SubscriptionPolicy {
        let policy = SubscriptionPolicy {
            id: object::new(ctx),
            creator: ctx.sender(),
        };

        sui::event::emit(SubscriptionPolicyCreatedEvent {
            policy_id: object::id(&policy),
            creator: ctx.sender(),
        });

        policy
    }

    /// Subscribe a user - mints a SubscriptionNFT and sends to subscriber
    /// Only creator can call this
    public fun subscribe(
        policy: &SubscriptionPolicy,
        subscriber: address,
        expires_at: u64,
        clock: &Clock,
        ctx: &mut TxContext
    ) {
        assert!(ctx.sender() == policy.creator, E_NOT_CREATOR);
        
        let subscription_nft = SubscriptionNFT {
            id: object::new(ctx),
            policy_id: object::id(policy),
            creator: policy.creator,
            subscriber,
            expires_at,
            created_at: clock.timestamp_ms(),
        };

        sui::event::emit(UserSubscribedEvent {
            policy_id: object::id(policy),
            subscription_nft_id: object::id(&subscription_nft),
            subscriber,
            expires_at,
        });

        // Transfer subscription NFT to subscriber
        transfer::public_transfer(subscription_nft, subscriber);
    }

    /// SEAL approval function - verifies subscription NFT is valid for this policy
    /// This is the standard SEAL integration point
    /// Called by SEAL when user presents their subscription NFT for content access
    public fun seal_approve(
        policy: &SubscriptionPolicy,
        subscription_nft: &SubscriptionNFT,
        clock: &Clock
    ) {
        // 1. Verify the subscription NFT is for this policy
        assert!(subscription_nft.policy_id == object::id(policy), E_INVALID_CREATOR);
        
        // 2. Verify the creator matches
        assert!(subscription_nft.creator == policy.creator, E_INVALID_CREATOR);
        
        // 3. Verify subscription hasn't expired
        let now = clock.timestamp_ms();
        assert!(now < subscription_nft.expires_at, E_SUBSCRIPTION_EXPIRED);
    }

    /// Check if subscription is still valid (view function)
    public fun is_valid(subscription_nft: &SubscriptionNFT, clock: &Clock): bool {
        let now = clock.timestamp_ms();
        now < subscription_nft.expires_at
    }

    /// View functions for SubscriptionNFT
    public fun policy_id(nft: &SubscriptionNFT): ID {
        nft.policy_id
    }

    public fun creator(nft: &SubscriptionNFT): address {
        nft.creator
    }

    public fun subscriber(nft: &SubscriptionNFT): address {
        nft.subscriber
    }

    public fun expires_at(nft: &SubscriptionNFT): u64 {
        nft.expires_at
    }

    public fun created_at(nft: &SubscriptionNFT): u64 {
        nft.created_at
    }

    /// Get policy creator
    public fun policy_creator(policy: &SubscriptionPolicy): address {
        policy.creator
    }
}
