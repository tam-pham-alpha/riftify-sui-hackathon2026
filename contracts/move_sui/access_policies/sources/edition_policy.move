module access_policies::edition_policy {
    use sui::coin::{Self, Coin};
    use sui::sui::SUI;
    use policy_core::policy_types;

    /// Error codes
    const E_MINTING_PAUSED: u64 = 1;
    const E_SOLD_OUT: u64 = 2;
    const E_INSUFFICIENT_PAYMENT: u64 = 3;
    const E_NOT_CREATOR: u64 = 4;
    const E_INVALID_ROYALTY: u64 = 5;
    const E_WRONG_CONTENT: u64 = 6;

    /// Edition action policy - defines rules for minting editions
    /// This is an ACTION POLICY that controls who can mint editions
    public struct EditionPolicy has key {
        id: UID,
        original_content_id: ID,      // Which content this is for
        creator: address,             // Original creator (receives payments)
        mint_price: u64,              // Price in MIST (1 SUI = 1_000_000_000)
        max_editions: u64,            // 0 = unlimited
        editions_minted: u64,         // Counter (starts at 1 for creator's edition)
        royalty_percentage: u8,       // For secondary sales (0-100)
        total_revenue: u64,           // Total revenue from minting
        is_active: bool,              // Can pause/resume minting
    }

    /// Event when edition policy is created
    public struct EditionPolicyCreatedEvent has copy, drop {
        policy_id: ID,
        original_content_id: ID,
        creator: address,
        mint_price: u64,
        max_editions: u64,
    }

    /// Event when edition is minted
    public struct EditionMintedEvent has copy, drop {
        policy_id: ID,
        original_content_id: ID,
        edition_number: u64,
        minter: address,
        price_paid: u64,
    }

    /// Create a new edition policy
    public fun create(
        original_content_id: ID,
        mint_price: u64,
        max_editions: u64,
        royalty_percentage: u8,
        ctx: &mut TxContext
    ): EditionPolicy {
        assert!(royalty_percentage <= 100, E_INVALID_ROYALTY);

        let policy = EditionPolicy {
            id: object::new(ctx),
            original_content_id,
            creator: ctx.sender(),
            mint_price,
            max_editions,
            editions_minted: 1,  // Creator gets edition #1
            royalty_percentage,
            total_revenue: 0,
            is_active: true,
        };

        sui::event::emit(EditionPolicyCreatedEvent {
            policy_id: object::id(&policy),
            original_content_id,
            creator: ctx.sender(),
            mint_price,
            max_editions,
        });

        policy
    }

    /// Create and share edition policy in one call
    public fun create_and_share(
        original_content_id: ID,
        mint_price: u64,
        max_editions: u64,
        royalty_percentage: u8,
        ctx: &mut TxContext
    ) {
        let policy = create(
            original_content_id,
            mint_price,
            max_editions,
            royalty_percentage,
            ctx
        );
        
        transfer::share_object(policy);
    }

    /// SEAL approval function - called by SEAL to verify minting is allowed
    /// This is the policy check function that SEAL uses
    public fun seal_approve(
        policy: &EditionPolicy,
        _content_id: ID,
        _user: address,
        _ctx: &TxContext
    ) {
        // Check if minting is active
        assert!(policy.is_active, E_MINTING_PAUSED);

        // Check if not sold out
        if (policy.max_editions > 0) {
            assert!(policy.editions_minted < policy.max_editions, E_SOLD_OUT);
        };
    }

    /// Mint an edition of a blog post NFT
    /// This is the main entry point for users to mint editions
    entry fun mint_edition(
        policy: &mut EditionPolicy,
        original: &blog_post_nft::blog_post_nft::ContentNFT,
        payment: Coin<SUI>,
        ctx: &mut TxContext
    ) {
        // Verify minting is active
        assert!(policy.is_active, E_MINTING_PAUSED);

        // Verify content matches
        let content_id = object::id(original);
        assert!(content_id == policy.original_content_id, E_WRONG_CONTENT);

        // Verify not sold out
        if (policy.max_editions > 0) {
            assert!(policy.editions_minted < policy.max_editions, E_SOLD_OUT);
        };

        // Verify payment
        let payment_amount = coin::value(&payment);
        assert!(payment_amount >= policy.mint_price, E_INSUFFICIENT_PAYMENT);

        // Increment counter
        policy.editions_minted = policy.editions_minted + 1;
        policy.total_revenue = policy.total_revenue + payment_amount;

        let edition_number = policy.editions_minted;

        // Send payment to creator
        transfer::public_transfer(payment, policy.creator);

        // Create edition NFT using blog_post_nft's helper function
        // Editions use owner policy - only the buyer can access their edition
        let edition = blog_post_nft::blog_post_nft::create_edition(
            original,
            edition_number,
            policy.max_editions,
            policy.royalty_percentage as u64,
            policy_core::policy_helpers::owner_policy_vector(),
            vector::empty(), // No action policies for editions
            ctx
        );

        // Emit event
        sui::event::emit(EditionMintedEvent {
            policy_id: object::id(policy),
            original_content_id: policy.original_content_id,
            edition_number,
            minter: ctx.sender(),
            price_paid: payment_amount,
        });

        // Transfer edition to minter
        transfer::public_transfer(edition, ctx.sender());
    }

    /// Pause minting (only creator)
    public fun pause(policy: &mut EditionPolicy, ctx: &TxContext) {
        assert!(ctx.sender() == policy.creator, E_NOT_CREATOR);
        policy.is_active = false;
    }

    /// Resume minting (only creator)
    public fun resume(policy: &mut EditionPolicy, ctx: &TxContext) {
        assert!(ctx.sender() == policy.creator, E_NOT_CREATOR);
        policy.is_active = true;
    }

    /// Update mint price (only creator)
    public fun update_price(policy: &mut EditionPolicy, new_price: u64, ctx: &TxContext) {
        assert!(ctx.sender() == policy.creator, E_NOT_CREATOR);
        policy.mint_price = new_price;
    }

    /// View functions
    public fun original_content_id(policy: &EditionPolicy): ID {
        policy.original_content_id
    }

    public fun creator(policy: &EditionPolicy): address {
        policy.creator
    }

    public fun mint_price(policy: &EditionPolicy): u64 {
        policy.mint_price
    }

    public fun max_editions(policy: &EditionPolicy): u64 {
        policy.max_editions
    }

    public fun editions_minted(policy: &EditionPolicy): u64 {
        policy.editions_minted
    }

    public fun royalty_percentage(policy: &EditionPolicy): u8 {
        policy.royalty_percentage
    }

    public fun total_revenue(policy: &EditionPolicy): u64 {
        policy.total_revenue
    }

    public fun is_active(policy: &EditionPolicy): bool {
        policy.is_active
    }

    /// Check if sold out
    public fun is_sold_out(policy: &EditionPolicy): bool {
        if (policy.max_editions == 0) {
            false // Unlimited editions
        } else {
            policy.editions_minted >= policy.max_editions
        }
    }

    /// Get remaining editions
    public fun remaining_editions(policy: &EditionPolicy): u64 {
        if (policy.max_editions == 0) {
            0 // Unlimited (return 0 to indicate unlimited)
        } else {
            policy.max_editions - policy.editions_minted
        }
    }
}
