// Module: blog_post_nft
// Version: 7 - Policy-Based Access Control
module blog_post_nft::blog_post_nft {
  use std::string::{Self, String};
  use sui::package;
  use sui::display;
  use user_profile::user_profile::{Self as user_profile, UserProfile};
  use policy_core::policy_ref::{Self as policy_ref, PolicyRef};

  // ===== Error Codes =====
  const ERR_NO_ACCESS_POLICIES: u64 = 7;

  // Revenue split constants removed - handled by EditionPolicy

  // One-Time Witness for Display
  public struct BLOG_POST_NFT has drop {}

  // Every post is an NFT
  // Version 7: Policy-based access control with Walrus + Seal
  public struct ContentNFT has key, store {
    id: UID,

    // Author info
    author: address,
    author_name: String,

    // Content - Walrus storage
    title: String,
    content_cid: String,         // Walrus blob ID
    seal_id: String,             // Seal encryption ID (empty = public)
    content_size: u64,           // Original content size in bytes

    // Preview metadata (public, not encrypted) for OG tags / social sharing
    thumbnail: String,           // Thumbnail URL or Walrus blob ID
    summary: String,             // Short description/excerpt

    // Tags for on-chain querying (e.g., "type:music", "album:Summer Vibes", "mood:chill")
    tags: vector<String>,

    // Policy-based access control
    access_policies: vector<PolicyRef>,  // User can satisfy ANY policy to VIEW/decrypt
    action_policies: vector<PolicyRef>,  // What can be DONE (mint, remix, commercial use)
    is_transferable: bool,               // Whether NFT can be transferred

    // Metadata
    created_at: u64,
    edition_number: u64,         // 1 for unique, N for editions
    edition_size: u64,           // 1 for unique, >1 for editions
    royalty_percentage: u64,     // 0-20%
  }

  // PostMintConfig removed - replaced by EditionPolicy from access_policies package

  // ===== Init: Setup Display =====

  fun init(otw: BLOG_POST_NFT, ctx: &mut TxContext) {
    let keys = vector[
      string::utf8(b"name"),
      string::utf8(b"description"),
      string::utf8(b"image_url"),
      string::utf8(b"link"),
      string::utf8(b"project_url"),
      string::utf8(b"creator"),
    ];

    let values = vector[
      string::utf8(b"{title}"),
      string::utf8(b"Blog post by {author_name} on Meranity"),
      string::utf8(b"{thumbnail}"),
      string::utf8(b"https://meranity.com/post/{id}"),
      string::utf8(b"https://meranity.com"),
      string::utf8(b"{author_name}"),
    ];

    let publisher = package::claim(otw, ctx);
    let mut nft_display = display::new_with_fields<ContentNFT>(
      &publisher, keys, values, ctx
    );

    display::update_version(&mut nft_display);

    transfer::public_transfer(publisher, ctx.sender());
    transfer::public_transfer(nft_display, ctx.sender());
  }

  // ===== Seal Integration =====
  // SEAL reads access_policies from ContentNFT and calls the appropriate policy's seal_approve function
  // No dispatcher needed - SEAL routes directly to policies based on PolicyRef.policy_type

  // Mint new content NFT with policy-based access control
  // Accepts raw policy data and constructs PolicyRef internally
  #[allow(lint(self_transfer))]
  public fun mint_content_nft(
    profile: &mut UserProfile,
    title: String,
    content_cid: String,
    seal_id: String,
    content_size: u64,
    thumbnail: String,
    summary: String,
    tags: vector<String>,
    access_policy_types: vector<u8>,
    access_policy_objects: vector<address>,
    action_policy_types: vector<u8>,
    action_policy_objects: vector<address>,
    is_transferable: bool,
    edition_size: u64,
    royalty_percentage: u64,
    ctx: &mut TxContext
  ) {
    // Verify at least one access policy is provided
    assert!(access_policy_types.length() > 0, ERR_NO_ACCESS_POLICIES);
    assert!(access_policy_types.length() == access_policy_objects.length(), ERR_NO_ACCESS_POLICIES);
    assert!(action_policy_types.length() == action_policy_objects.length(), ERR_NO_ACCESS_POLICIES);

    // Construct PolicyRef vectors from raw data
    let mut access_policies = vector::empty<PolicyRef>();
    let mut i = 0;
    while (i < access_policy_types.length()) {
      let policy_ref = policy_ref::new(
        *vector::borrow(&access_policy_types, i),
        *vector::borrow(&access_policy_objects, i)
      );
      vector::push_back(&mut access_policies, policy_ref);
      i = i + 1;
    };

    let mut action_policies = vector::empty<PolicyRef>();
    let mut j = 0;
    while (j < action_policy_types.length()) {
      let policy_ref = policy_ref::new(
        *vector::borrow(&action_policy_types, j),
        *vector::borrow(&action_policy_objects, j)
      );
      vector::push_back(&mut action_policies, policy_ref);
      j = j + 1;
    };

    let nft = ContentNFT {
      id: object::new(ctx),
      author: ctx.sender(),
      author_name: user_profile::get_username(profile),
      title,
      content_cid,
      seal_id,
      content_size,
      thumbnail,
      summary,
      tags,
      access_policies,
      action_policies,
      is_transferable,
      created_at: ctx.epoch(),
      edition_number: 1,
      edition_size,
      royalty_percentage,
    };

    let post_id = object::id(&nft);
    let author = ctx.sender();
    let author_name = user_profile::get_username(profile);
    let is_encrypted = seal_id.length() > 0;
    let created_at = ctx.epoch();

    // Update profile stats
    user_profile::increment_posts_created(profile);

    // Transfer NFT to author
    transfer::transfer(nft, ctx.sender());

    // Emit event for indexing
    sui::event::emit(PostCreated {
      post_id,
      author,
      author_name,
      title,
      content_cid,
      seal_id,
      is_encrypted,
      content_size,
      thumbnail,
      summary,
      tags,
      created_at,
    });
  }

  // Set any NFT as profile picture
  public fun set_nft_as_pfp<T: key + store>(
    profile: &mut UserProfile,
    nft: &T,
    _ctx: &mut TxContext
  ) {
    // Store the NFT ID (Sui enforces ownership automatically)
    user_profile::set_profile_nft_id(profile, object::id(nft));
  }

  // Remove profile picture
  public fun remove_pfp(
    profile: &mut UserProfile,
    _ctx: &mut TxContext
  ) {
    user_profile::clear_profile_nft_id(profile);
  }

  // View functions
  public fun get_author(nft: &ContentNFT): address {
    nft.author
  }

  public fun get_title(nft: &ContentNFT): String {
    nft.title
  }

  public fun get_content_cid(nft: &ContentNFT): String {
    nft.content_cid
  }

  public fun get_seal_id(nft: &ContentNFT): String {
    nft.seal_id
  }

  public fun get_content_size(nft: &ContentNFT): u64 {
    nft.content_size
  }

  public fun is_encrypted(nft: &ContentNFT): bool {
    string::length(&nft.seal_id) > 0
  }

  public fun get_access_policies(nft: &ContentNFT): vector<PolicyRef> {
    nft.access_policies
  }

  public fun get_action_policies(nft: &ContentNFT): vector<PolicyRef> {
    nft.action_policies
  }

  public fun access_policy_count(nft: &ContentNFT): u64 {
    nft.access_policies.length()
  }

  public fun action_policy_count(nft: &ContentNFT): u64 {
    nft.action_policies.length()
  }

  public fun is_transferable(nft: &ContentNFT): bool {
    nft.is_transferable
  }

  public fun get_thumbnail(nft: &ContentNFT): String {
    nft.thumbnail
  }

  public fun get_summary(nft: &ContentNFT): String {
    nft.summary
  }

  public fun get_tags(nft: &ContentNFT): vector<String> {
    nft.tags
  }

  // ===== Events =====

  public struct PostCreated has copy, drop {
    post_id: ID,
    author: address,
    author_name: String,
    title: String,
    content_cid: String,         // Walrus blob ID
    seal_id: String,             // Seal encryption ID (empty = public)
    is_encrypted: bool,          // Convenience field
    content_size: u64,
    thumbnail: String,           // Thumbnail URL or Walrus blob ID (public)
    summary: String,             // Short description (public)
    tags: vector<String>,        // Tags for on-chain querying
    created_at: u64,
  }

  // EditionMinted and MintConfigCreated events removed
  // EditionPolicy emits its own events:
  // - EditionPolicyCreatedEvent
  // - EditionMintedEvent

  public struct PostDeleted has copy, drop {
    post_id: ID,
    author: address,
    title: String,
    content_cid: String,
  }

  public struct PostUpdated has copy, drop {
    post_id: ID,
    author: address,
    title: String,
    content_cid: String,
    updated_at: u64,
  }

  // ===== Entry Functions =====

  /// Create a new post with Walrus storage
  /// seal_id: empty string for public posts, Seal ID for encrypted posts
  /// thumbnail/summary: public metadata for OG tags (not encrypted)
  /// tags: vector of tags for on-chain querying (e.g., ["type:music", "album:Summer"])
  #[allow(lint(self_transfer))]
  entry fun create_post_entry(
    profile: &mut UserProfile,
    title: String,
    content_cid: String,
    seal_id: String,
    content_size: u64,
    thumbnail: String,
    summary: String,
    tags: vector<String>,
    ctx: &mut TxContext
  ) {
    // Determine access type based on seal_id
    let is_encrypted = string::length(&seal_id) > 0;
    let edition_size = 1u64;      // unique
    let royalty_percentage = 0u64; // no royalty

    // Policies should be passed by caller, use empty for now
    let access_policies = vector::empty<PolicyRef>();
    let action_policies = vector::empty<PolicyRef>();
    
    // Determine if transferable (public NFTs are not transferable)
    let is_transferable = is_encrypted;

    let nft = ContentNFT {
      id: object::new(ctx),
      author: ctx.sender(),
      author_name: user_profile::get_username(profile),
      title,
      content_cid,
      seal_id,
      content_size,
      thumbnail,
      summary,
      tags,
      access_policies,
      action_policies,
      is_transferable,
      created_at: ctx.epoch(),
      edition_number: 1,
      edition_size,
      royalty_percentage,
    };

    let post_id = object::id(&nft);

    // Update profile stats
    user_profile::increment_posts_created(profile);

    // Emit event for indexing
    sui::event::emit(PostCreated {
      post_id,
      author: ctx.sender(),
      author_name: user_profile::get_username(profile),
      title,
      content_cid,
      seal_id,
      is_encrypted,
      content_size,
      thumbnail,
      summary,
      tags,
      created_at: ctx.epoch(),
    });

    // Transfer NFT to author
    transfer::transfer(nft, ctx.sender());
  }

  /// Create a collectible post that others can mint editions of
  /// Creator gets Edition #1, others can mint more editions
  #[allow(lint(self_transfer))]
  entry fun create_collectible_post(
    profile: &mut UserProfile,
    title: String,
    content_cid: String,
    seal_id: String,
    content_size: u64,
    thumbnail: String,
    summary: String,
    tags: vector<String>,
    max_editions: u64,       // Maximum editions (stored in NFT metadata)
    ctx: &mut TxContext
  ) {
    let author_name = user_profile::get_username(profile);
    let is_encrypted = string::length(&seal_id) > 0;

    // Policies should be passed by caller, use empty for now
    let access_policies = vector::empty<PolicyRef>();
    let action_policies = vector::empty<PolicyRef>();

    // Create Edition #1 for creator
    let nft = ContentNFT {
      id: object::new(ctx),
      author: ctx.sender(),
      author_name,
      title,
      content_cid,
      seal_id,
      content_size,
      thumbnail,
      summary,
      tags,
      access_policies,
      action_policies,
      is_transferable: true,       // collectibles are transferable
      created_at: ctx.epoch(),
      edition_number: 1,
      edition_size: max_editions,
      royalty_percentage: 5,       // 5% royalty on secondary sales
    };

    let post_id = object::id(&nft);

    // Update profile stats
    user_profile::increment_posts_created(profile);

    // Emit event
    sui::event::emit(PostCreated {
      post_id,
      author: ctx.sender(),
      author_name,
      title,
      content_cid,
      seal_id,
      is_encrypted,
      content_size,
      thumbnail,
      summary,
      tags,
      created_at: ctx.epoch(),
    });

    // Transfer NFT to creator
    transfer::transfer(nft, ctx.sender());

    // Note: Creator should separately create an EditionPolicy if they want to enable edition minting
    // This keeps the NFT contract policy-agnostic
  }

  /// Create an edition NFT by copying metadata from original
  /// This is a public function that can be called by policy modules (like edition_policy)
  /// to create edition NFTs without the blog_post_nft contract knowing about policies
  public fun create_edition(
    original: &ContentNFT,
    edition_number: u64,
    edition_size: u64,
    royalty_percentage: u64,
    access_policies: vector<PolicyRef>,
    action_policies: vector<PolicyRef>,
    ctx: &mut TxContext
  ): ContentNFT {
    // Copy metadata from original

    ContentNFT {
      id: object::new(ctx),
      author: original.author,
      author_name: original.author_name,
      title: original.title,
      content_cid: original.content_cid,
      seal_id: original.seal_id,
      content_size: original.content_size,
      thumbnail: original.thumbnail,
      summary: original.summary,
      tags: original.tags,
      access_policies,
      action_policies,
      is_transferable: true,
      created_at: ctx.epoch(),
      edition_number,
      edition_size,
      royalty_percentage,
    }
  }

  // Edition minting is handled by edition_policy module
  // See: blog_post_nft::edition_policy::mint_edition()

  /// Update an existing post (owner only)
  /// Allows updating content, metadata, and encryption status
  /// The NFT is passed by mutable reference, so only the owner can call this
  entry fun update_post_entry(
    nft: &mut ContentNFT,
    title: String,
    content_cid: String,
    seal_id: String,
    content_size: u64,
    thumbnail: String,
    summary: String,
    tags: vector<String>,
    ctx: &TxContext
  ) {
    // Update mutable fields
    nft.title = title;
    nft.content_cid = content_cid;
    nft.seal_id = seal_id;
    nft.content_size = content_size;
    nft.thumbnail = thumbnail;
    nft.summary = summary;
    nft.tags = tags;

    // Emit update event
    sui::event::emit(PostUpdated {
      post_id: object::id(nft),
      author: nft.author,
      title: nft.title,
      content_cid: nft.content_cid,
      updated_at: tx_context::epoch_timestamp_ms(ctx),
    });
  }

  /// Burn/delete a post (owner only)
  /// The NFT is passed by value, so only the owner can call this
  entry fun burn_post(
    nft: ContentNFT,
    ctx: &TxContext
  ) {
    let ContentNFT {
      id,
      author,
      author_name: _,
      title,
      content_cid,
      seal_id: _,
      content_size: _,
      thumbnail: _,
      summary: _,
      tags: _,
      access_policies: _,
      action_policies: _,
      is_transferable: _,
      created_at: _,
      edition_number: _,
      edition_size: _,
      royalty_percentage: _,
    } = nft;

    let post_id = object::uid_to_inner(&id);

    // Emit deletion event
    sui::event::emit(PostDeleted {
      post_id,
      author,
      title,
      content_cid,
    });

    // Delete the NFT
    object::delete(id);

    // Note: We don't decrement profile posts_created because
    // we want to preserve the total count of posts ever created
    let _ = ctx;
  }

  // PostMintConfig view functions removed - use EditionPolicy functions:
  // - edition_policy::mint_price(policy)
  // - edition_policy::max_editions(policy)
  // - edition_policy::editions_minted(policy)
  // - edition_policy::is_active(policy)
  // - edition_policy::creator(policy)
  // - edition_policy::original_content_id(policy)

  // ===TEST===

  #[test_only] use sui::test_scenario;
  #[test_only] use std::option;
  #[test_only] use std::vector;

  #[test_only]
  fun cleanup_profile(profile: UserProfile) {
    user_profile::test_destroy_profile(profile);
  }

  #[test]
  fun test_mint_public_post() {
    let user01 = @0x1;
    let mut scenario = test_scenario::begin(user01);
    let ctx = scenario.ctx();

    // Create user profile directly
    let mut profile = user_profile::create_profile(
      0,
      option::none(),
      string::utf8(b"alice"),
      string::utf8(b"Test bio"),
      ctx
    );

    // Mint a public content NFT (no seal_id)
    scenario.next_tx(user01);
    let ctx = scenario.ctx();

    mint_content_nft(
      &mut profile,
      string::utf8(b"My First Post"),
      string::utf8(b"walrus_blob_123"),
      string::utf8(b""),           // Empty = public
      1024,                         // 1KB content
      string::utf8(b""),           // No thumbnail
      string::utf8(b""),           // No summary
      vector[string::utf8(b"type:blog")], // Tags
      vector::empty(), // Policies
      vector::empty(), // No action policies
      false, // not transferable
      1, // unique
      10, // 10% royalty
      ctx
    );

    // Verify profile stats updated
    assert!(user_profile::get_posts_created(&profile) == 1, 0);

    // Verify NFT was created and transferred
    scenario.next_tx(user01);
    let nft = scenario.take_from_sender<ContentNFT>();

    assert!(get_author(&nft) == user01, 1);
    assert!(get_title(&nft) == string::utf8(b"My First Post"), 2);
    assert!(get_content_cid(&nft) == string::utf8(b"walrus_blob_123"), 3);
    assert!(!is_encrypted(&nft), 4);
    assert!(!is_transferable(&nft), 5);

    scenario.return_to_sender(nft);

    // Cleanup
    cleanup_profile(profile);
    scenario.end();
  }

  #[test]
  fun test_mint_encrypted_post() {
    let user01 = @0x1;
    let mut scenario = test_scenario::begin(user01);

    let mut profile = user_profile::create_profile(
      0,
      option::none(),
      string::utf8(b"bob"),
      string::utf8(b"Bio"),
      scenario.ctx()
    );

    scenario.next_tx(user01);
    mint_content_nft(
      &mut profile,
      string::utf8(b"Premium Content"),
      string::utf8(b"walrus_blob_456"),
      string::utf8(b"seal_id_xyz"),   // Encrypted
      2048,
      string::utf8(b"https://example.com/thumb.jpg"),
      string::utf8(b"Premium content summary"),
      vector[string::utf8(b"type:music"), string::utf8(b"mood:chill")], // Tags
      vector::empty(), // Policies
      vector::empty(), // No action policies
      true, // transferable
      5, // 5 editions
      15, // 15% royalty
      scenario.ctx()
    );

    scenario.next_tx(user01);
    let nft = scenario.take_from_sender<ContentNFT>();

    assert!(is_encrypted(&nft), 0);
    assert!(get_seal_id(&nft) == string::utf8(b"seal_id_xyz"), 1);
    assert!(is_transferable(&nft), 2);

    scenario.return_to_sender(nft);
    cleanup_profile(profile);
    scenario.end();
  }

  // Note: seal_approve is now handled by individual policy modules
  // SEAL calls policies directly based on PolicyRef

  #[test]
  fun test_set_nft_as_pfp() {
    let user01 = @0x1;
    let mut scenario = test_scenario::begin(user01);

    let mut profile = user_profile::create_profile(
      0,
      option::none(),
      string::utf8(b"eve"),
      string::utf8(b"Bio"),
      scenario.ctx()
    );

    scenario.next_tx(user01);
    mint_content_nft(
      &mut profile,
      string::utf8(b"Profile Picture"),
      string::utf8(b"walrus_pfp_123"),
      string::utf8(b""),
      512,
      string::utf8(b""),
      string::utf8(b""),
      vector[], // No tags
      vector::empty(), // Policies
      vector::empty(), // No action policies
      true, // transferable
      1,
      10,
      scenario.ctx()
    );

    scenario.next_tx(user01);
    let nft = scenario.take_from_sender<ContentNFT>();

    set_nft_as_pfp(&mut profile, &nft, scenario.ctx());

    // Verify profile NFT ID is set
    let profile_nft_id = user_profile::get_profile_nft_id(&profile);
    assert!(option::is_some(profile_nft_id), 0);
    assert!(*option::borrow(profile_nft_id) == object::id(&nft), 1);

    scenario.return_to_sender(nft);
    cleanup_profile(profile);
    scenario.end();
  }

  #[test]
  fun test_view_functions() {
    let user01 = @0x1;
    let mut scenario = test_scenario::begin(user01);

    let mut profile = user_profile::create_profile(
      0,
      option::none(),
      string::utf8(b"helen"),
      string::utf8(b"Bio"),
      scenario.ctx()
    );

    scenario.next_tx(user01);
    mint_content_nft(
      &mut profile,
      string::utf8(b"Test Title"),
      string::utf8(b"walrus_test_cid"),
      string::utf8(b"seal_test_id"),
      4096,
      string::utf8(b"test_thumbnail"),
      string::utf8(b"test summary"),
      vector[string::utf8(b"type:video"), string::utf8(b"album:Test Album")], // Tags
      vector::empty(), // Policies
      vector::empty(), // No action policies
      true, // transferable
      3, // edition size
      18, // royalty
      scenario.ctx()
    );

    // Test all view functions
    scenario.next_tx(user01);
    let nft = scenario.take_from_sender<ContentNFT>();

    assert!(get_author(&nft) == user01, 0);
    assert!(get_title(&nft) == string::utf8(b"Test Title"), 1);
    assert!(get_content_cid(&nft) == string::utf8(b"walrus_test_cid"), 2);
    assert!(get_seal_id(&nft) == string::utf8(b"seal_test_id"), 3);
    assert!(get_content_size(&nft) == 4096, 4);
    assert!(is_encrypted(&nft), 5);
    assert!(is_transferable(&nft), 6);

    // Test tags
    let tags = get_tags(&nft);
    assert!(vector::length(&tags) == 2, 9);
    assert!(*vector::borrow(&tags, 0) == string::utf8(b"type:video"), 10);
    assert!(*vector::borrow(&tags, 1) == string::utf8(b"album:Test Album"), 11);

    scenario.return_to_sender(nft);
    cleanup_profile(profile);
    scenario.end();
  }
}
