module access_policies::owner_policy {
    use blog_post_nft::blog_post_nft::ContentNFT;
    
    /// Error codes
    const E_NOT_OWNER: u64 = 1;
    
    /// SEAL approval function - verify requester owns the NFT
    /// This is the simplest policy: only the NFT owner can access content
    /// 
    /// Flow:
    /// 1. User presents their ContentNFT
    /// 2. SEAL calls this function to verify ownership
    /// 3. Function checks if requester is the NFT owner
    /// 4. If yes, access granted; if no, abort
    /// 
    /// Note: This policy doesn't need a policy object - it just checks ownership
    /// The policy_ref can point to @0x0 since no state is needed
    public fun seal_approve(
        content_nft: &ContentNFT,
        _user: address,
        ctx: &TxContext
    ) {
        let nft_owner = blog_post_nft::blog_post_nft::get_author(content_nft);
        assert!(nft_owner == ctx.sender(), E_NOT_OWNER);
        
        // No other checks needed - ownership is sufficient
        // If you own the NFT, you can access the content
    }
}
