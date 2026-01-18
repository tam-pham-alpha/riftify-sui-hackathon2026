module policy_core::policy_types {
    // ===== Access Policies (0-99): Who can view/decrypt =====
    const FREE: u8 = 0;
    const TOKEN_GATE: u8 = 1;
    const NFT_GATE: u8 = 2;
    const SUBSCRIPTION: u8 = 3;
    const OWNER: u8 = 4;  // Only NFT owner can access
    const TIME: u8 = 5;
    
    // ===== Action Policies (100-199): What can be done =====
    const MINT_EDITION: u8 = 100;
    const REMIX: u8 = 101;
    const COMMERCIAL_USE: u8 = 102;
    const SUBLICENSE: u8 = 103;
    const TRANSFER_RESTRICTED: u8 = 104;
    
    /// Access policy getters
    public fun free(): u8 { FREE }
    public fun token_gate(): u8 { TOKEN_GATE }
    public fun nft_gate(): u8 { NFT_GATE }
    public fun subscription(): u8 { SUBSCRIPTION }
    public fun owner(): u8 { OWNER }
    public fun time(): u8 { TIME }
    
    /// Action policy getters
    public fun mint_edition(): u8 { MINT_EDITION }
    public fun remix(): u8 { REMIX }
    public fun commercial_use(): u8 { COMMERCIAL_USE }
    public fun sublicense(): u8 { SUBLICENSE }
    public fun transfer_restricted(): u8 { TRANSFER_RESTRICTED }
}
