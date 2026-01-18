module access_policies::nft_gate_policy {
    use sui::coin::{Self, Coin};
    use sui::sui::SUI;

    /// Error codes
    const E_NOT_CREATOR: u64 = 1;
    const E_POLICY_NOT_ACTIVE: u64 = 2;
    const E_INCORRECT_PAYMENT: u64 = 3;
    const E_NOT_NFT_HOLDER: u64 = 4;

    /// NFT Gate Policy - grants access to anyone who owns a specific NFT
    /// Users mint a gate NFT to prove ownership and gain access
    public struct NFTGatePolicy has key {
        id: UID,
        creator: address,
        mint_price: u64,        // Price to mint the gate NFT (can be 0 for free)
        total_minted: u64,      // Counter for total NFTs minted
        is_active: bool,        // Can be paused by creator
    }

    /// Gate NFT - proof of ownership for accessing content
    /// Anyone who holds this NFT can access content with this policy
    public struct GateNFT has key, store {
        id: UID,
        policy_id: ID,          // Reference to the NFTGatePolicy
        holder: address,        // Current holder
        minted_at: u64,         // Timestamp when minted
    }

    /// Event when policy is created
    public struct NFTGatePolicyCreatedEvent has copy, drop {
        policy_id: ID,
        creator: address,
        mint_price: u64,
    }

    /// Event when gate NFT is minted
    public struct GateNFTMintedEvent has copy, drop {
        policy_id: ID,
        nft_id: ID,
        minter: address,
        price_paid: u64,
    }

    /// Create a new NFT gate policy
    public fun create(
        mint_price: u64,
        ctx: &mut TxContext
    ): NFTGatePolicy {
        let policy = NFTGatePolicy {
            id: object::new(ctx),
            creator: ctx.sender(),
            mint_price,
            total_minted: 0,
            is_active: true,
        };

        sui::event::emit(NFTGatePolicyCreatedEvent {
            policy_id: object::id(&policy),
            creator: ctx.sender(),
            mint_price,
        });

        policy
    }

    /// Create and share NFT gate policy
    public fun create_and_share(
        mint_price: u64,
        ctx: &mut TxContext
    ) {
        let policy = create(mint_price, ctx);
        transfer::share_object(policy);
    }

    /// Mint a gate NFT - anyone can mint to gain access
    public entry fun mint_gate_nft(
        policy: &mut NFTGatePolicy,
        payment: Coin<SUI>,
        ctx: &mut TxContext
    ) {
        // Check policy is active
        assert!(policy.is_active, E_POLICY_NOT_ACTIVE);

        // Verify payment
        let payment_amount = coin::value(&payment);
        assert!(payment_amount == policy.mint_price, E_INCORRECT_PAYMENT);

        // Send payment to creator
        if (payment_amount > 0) {
            transfer::public_transfer(payment, policy.creator);
        } else {
            coin::destroy_zero(payment);
        };

        // Increment counter
        policy.total_minted = policy.total_minted + 1;

        // Create gate NFT
        let gate_nft = GateNFT {
            id: object::new(ctx),
            policy_id: object::id(policy),
            holder: ctx.sender(),
            minted_at: ctx.epoch(),
        };

        let nft_id = object::id(&gate_nft);

        // Emit event
        sui::event::emit(GateNFTMintedEvent {
            policy_id: object::id(policy),
            nft_id,
            minter: ctx.sender(),
            price_paid: payment_amount,
        });

        // Transfer to minter
        transfer::transfer(gate_nft, ctx.sender());
    }

    /// SEAL approval function - verify user owns a gate NFT for this policy
    public fun seal_approve(
        policy: &NFTGatePolicy,
        gate_nft: &GateNFT,
        _user: address,
        _ctx: &TxContext
    ) {
        // Verify the gate NFT belongs to this policy
        assert!(gate_nft.policy_id == object::id(policy), E_NOT_NFT_HOLDER);
        
        // If user owns the gate NFT, they can access
        // Ownership is verified by the fact they can pass the reference
    }

    /// Toggle policy active status (creator only)
    public entry fun set_active(
        policy: &mut NFTGatePolicy,
        is_active: bool,
        ctx: &TxContext
    ) {
        assert!(ctx.sender() == policy.creator, E_NOT_CREATOR);
        policy.is_active = is_active;
    }

    /// View functions
    public fun creator(policy: &NFTGatePolicy): address {
        policy.creator
    }

    public fun mint_price(policy: &NFTGatePolicy): u64 {
        policy.mint_price
    }

    public fun total_minted(policy: &NFTGatePolicy): u64 {
        policy.total_minted
    }

    public fun is_active(policy: &NFTGatePolicy): bool {
        policy.is_active
    }

    public fun gate_nft_policy_id(nft: &GateNFT): ID {
        nft.policy_id
    }

    public fun gate_nft_holder(nft: &GateNFT): address {
        nft.holder
    }
}
