module policy_core::policy_ref {
    /// Reference to a policy object
    /// ContentNFT only stores this, not the actual policy logic
    public struct PolicyRef has store, drop, copy {
        policy_type: u8,
        policy_object: address,
    }

    /// Create a new policy reference
    public fun new(
        policy_type: u8,
        policy_object: address
    ): PolicyRef {
        PolicyRef {
            policy_type,
            policy_object,
        }
    }

    /// Get policy type
    public fun policy_type(ref: &PolicyRef): u8 {
        ref.policy_type
    }

    /// Get policy object address
    public fun policy_object(ref: &PolicyRef): address {
        ref.policy_object
    }
}
