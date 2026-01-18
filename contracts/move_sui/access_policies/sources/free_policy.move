module access_policies::free_policy {
    /// Free access policy - allows anyone to access content
    /// This is the simplest policy, used for public content
    
    /// SEAL approval function for free policy (always passes)
    /// This is the standard SEAL integration point
    public fun seal_approve(_policy_object: address, _user: address) {
        // Free policy allows everyone
    }
}
