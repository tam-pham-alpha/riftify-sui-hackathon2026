module policy_core::policy_helpers {
    use policy_core::policy_ref::{Self, PolicyRef};
    use policy_core::policy_types;

    /// Helper: Create a free policy reference
    /// For public content that anyone can access
    public fun create_free_policy(): PolicyRef {
        // Free policy doesn't need an object address, use @0x0
        policy_ref::new(policy_types::free(), @0x0)
    }

    /// Helper: Create an owner policy reference
    /// Only the NFT owner can access content
    public fun create_owner_policy(): PolicyRef {
        // Owner policy doesn't need an object address, use @0x0
        policy_ref::new(policy_types::owner(), @0x0)
    }

    /// Helper: Create a vector with a single free policy
    /// Useful for public content migration
    public fun free_policy_vector(): vector<PolicyRef> {
        vector[create_free_policy()]
    }

    /// Helper: Create a vector with a single owner policy
    /// For content that only the owner can access
    public fun owner_policy_vector(): vector<PolicyRef> {
        vector[create_owner_policy()]
    }

    /// Helper: Create an NFT gate policy reference
    /// Points to an NFTGatePolicy object
    public fun create_nft_gate_policy(policy_address: address): PolicyRef {
        policy_ref::new(policy_types::nft_gate(), policy_address)
    }

    /// Helper: Create a vector with a single NFT gate policy
    /// For content that requires owning a specific NFT
    public fun nft_gate_policy_vector(policy_address: address): vector<PolicyRef> {
        vector[create_nft_gate_policy(policy_address)]
    }
}
