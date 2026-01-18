// Module: user_profile
// Manages user profiles for the Meranity blogging platform
module user_profile::user_profile {
  use std::option::{Self, Option};
  use std::string::String;

  // ===== Structs =====

  public struct UserProfile has key, store {
    id: UID,
    total_tap: u64,
    nominated_by: Option<address>,
    last_tap: u64,
    // Blogging fields
    username: String,
    bio: String,
    posts_created: u64,
    followers: u64,
    following: u64,
    profile_nft_id: Option<ID>,
  }

  // ===== Public Functions =====

  /// Create a new user profile
  public fun create_profile(
    total_tap: u64,
    nominated_by: Option<address>,
    username: String,
    bio: String,
    ctx: &mut TxContext
  ): UserProfile {
    UserProfile {
      id: object::new(ctx),
      total_tap,
      nominated_by,
      last_tap: 0,
      username,
      bio,
      posts_created: 0,
      followers: 0,
      following: 0,
      profile_nft_id: option::none(),
    }
  }

  // ===== Getters =====

  public fun get_username(profile: &UserProfile): String {
    profile.username
  }

  public fun get_bio(profile: &UserProfile): String {
    profile.bio
  }

  public fun get_total_tap(profile: &UserProfile): u64 {
    profile.total_tap
  }

  public fun get_nominated_by(profile: &UserProfile): &Option<address> {
    &profile.nominated_by
  }

  public fun get_last_tap(profile: &UserProfile): u64 {
    profile.last_tap
  }

  public fun get_posts_created(profile: &UserProfile): u64 {
    profile.posts_created
  }

  public fun get_followers(profile: &UserProfile): u64 {
    profile.followers
  }

  public fun get_following(profile: &UserProfile): u64 {
    profile.following
  }

  public fun get_profile_nft_id(profile: &UserProfile): &Option<ID> {
    &profile.profile_nft_id
  }

  // ===== Setters =====

  public fun set_total_tap(profile: &mut UserProfile, amount: u64) {
    profile.total_tap = amount;
  }

  public fun increment_total_tap(profile: &mut UserProfile, amount: u64) {
    profile.total_tap = profile.total_tap + amount;
  }

  public fun set_last_tap(profile: &mut UserProfile, timestamp: u64) {
    profile.last_tap = timestamp;
  }

  public fun set_username(profile: &mut UserProfile, username: String) {
    profile.username = username;
  }

  public fun set_bio(profile: &mut UserProfile, bio: String) {
    profile.bio = bio;
  }

  public fun increment_posts_created(profile: &mut UserProfile) {
    profile.posts_created = profile.posts_created + 1;
  }

  public fun increment_followers(profile: &mut UserProfile) {
    profile.followers = profile.followers + 1;
  }

  public fun decrement_followers(profile: &mut UserProfile) {
    if (profile.followers > 0) {
      profile.followers = profile.followers - 1;
    }
  }

  public fun increment_following(profile: &mut UserProfile) {
    profile.following = profile.following + 1;
  }

  public fun decrement_following(profile: &mut UserProfile) {
    if (profile.following > 0) {
      profile.following = profile.following - 1;
    }
  }

  public fun set_profile_nft_id(profile: &mut UserProfile, nft_id: ID) {
    profile.profile_nft_id = option::some(nft_id);
  }

  public fun clear_profile_nft_id(profile: &mut UserProfile) {
    profile.profile_nft_id = option::none();
  }

  // ===== Helper Functions =====

  /// Get the referral address, returns @0x0 if no referral
  public fun get_ref_address(profile: &UserProfile): address {
    if (option::is_some(&profile.nominated_by)) {
      *option::borrow(&profile.nominated_by)
    } else {
      @0x0
    }
  }

  // ===== Events =====

  public struct ProfileCreated has copy, drop {
    profile_id: ID,
    owner: address,
    username: String,
  }

  // ===== Entry Functions =====

  /// Create a new profile and transfer to sender
  entry fun create_profile_entry(
    username: String,
    bio: String,
    ctx: &mut TxContext
  ) {
    let profile = create_profile(0, option::none(), username, bio, ctx);
    let profile_id = object::id(&profile);

    sui::event::emit(ProfileCreated {
      profile_id,
      owner: ctx.sender(),
      username,
    });

    transfer::transfer(profile, ctx.sender());
  }

  /// Update profile username and bio
  entry fun update_profile_entry(
    profile: &mut UserProfile,
    username: String,
    bio: String,
    _ctx: &mut TxContext
  ) {
    set_username(profile, username);
    set_bio(profile, bio);
  }

  // ===== Test-Only Functions =====

  #[test_only]
  public fun test_create_user_profile(
    total_tap: u64,
    nominated_by: address,
    ctx: &mut TxContext
  ): UserProfile {
    use std::string;
    UserProfile {
      id: object::new(ctx),
      total_tap,
      nominated_by: option::some(nominated_by),
      last_tap: 0,
      username: string::utf8(b"test_user"),
      bio: string::utf8(b"test bio"),
      posts_created: 0,
      followers: 0,
      following: 0,
      profile_nft_id: option::none(),
    }
  }

  #[test_only]
  public fun test_get_posts_created(profile: &UserProfile): u64 {
    profile.posts_created
  }

  #[test_only]
  public fun test_get_profile_nft_id(profile: &UserProfile): &Option<ID> {
    &profile.profile_nft_id
  }

  #[test_only]
  public fun test_destroy_profile(profile: UserProfile) {
    let UserProfile { id, total_tap: _, nominated_by: _, last_tap: _, username: _, bio: _, posts_created: _, followers: _, following: _, profile_nft_id: _ } = profile;
    object::delete(id);
  }

  // ===== Tests =====

  #[test]
  fun test_create_profile() {
    use std::string;
    let ctx = &mut tx_context::dummy();
    
    let profile = create_profile(
      100,
      option::some(@0x1),
      string::utf8(b"alice"),
      string::utf8(b"Hello World"),
      ctx
    );

    assert!(get_username(&profile) == string::utf8(b"alice"), 0);
    assert!(get_bio(&profile) == string::utf8(b"Hello World"), 0);
    assert!(get_total_tap(&profile) == 100, 0);
    assert!(get_posts_created(&profile) == 0, 0);
    assert!(get_ref_address(&profile) == @0x1, 0);

    let UserProfile { id, total_tap: _, nominated_by: _, last_tap: _, username: _, bio: _, posts_created: _, followers: _, following: _, profile_nft_id: _ } = profile;
    object::delete(id);
  }

  #[test]
  fun test_increment_posts() {
    use std::string;
    let ctx = &mut tx_context::dummy();
    
    let mut profile = create_profile(
      0,
      option::none(),
      string::utf8(b"bob"),
      string::utf8(b""),
      ctx
    );

    assert!(get_posts_created(&profile) == 0, 0);
    
    increment_posts_created(&mut profile);
    assert!(get_posts_created(&profile) == 1, 0);
    
    increment_posts_created(&mut profile);
    assert!(get_posts_created(&profile) == 2, 0);

    let UserProfile { id, total_tap: _, nominated_by: _, last_tap: _, username: _, bio: _, posts_created: _, followers: _, following: _, profile_nft_id: _ } = profile;
    object::delete(id);
  }

  #[test]
  fun test_followers_following() {
    use std::string;
    let ctx = &mut tx_context::dummy();
    
    let mut profile = create_profile(
      0,
      option::none(),
      string::utf8(b"charlie"),
      string::utf8(b""),
      ctx
    );

    assert!(get_followers(&profile) == 0, 0);
    assert!(get_following(&profile) == 0, 0);
    
    increment_followers(&mut profile);
    increment_following(&mut profile);
    
    assert!(get_followers(&profile) == 1, 0);
    assert!(get_following(&profile) == 1, 0);
    
    decrement_followers(&mut profile);
    decrement_following(&mut profile);
    
    assert!(get_followers(&profile) == 0, 0);
    assert!(get_following(&profile) == 0, 0);

    let UserProfile { id, total_tap: _, nominated_by: _, last_tap: _, username: _, bio: _, posts_created: _, followers: _, following: _, profile_nft_id: _ } = profile;
    object::delete(id);
  }

  #[test]
  fun test_profile_nft() {
    use std::string;
    let ctx = &mut tx_context::dummy();
    
    let mut profile = create_profile(
      0,
      option::none(),
      string::utf8(b"dave"),
      string::utf8(b""),
      ctx
    );

    assert!(option::is_none(get_profile_nft_id(&profile)), 0);
    
    let nft_id = object::id_from_address(@0xABC);
    set_profile_nft_id(&mut profile, nft_id);
    
    assert!(option::is_some(get_profile_nft_id(&profile)), 0);
    
    clear_profile_nft_id(&mut profile);
    assert!(option::is_none(get_profile_nft_id(&profile)), 0);

    let UserProfile { id, total_tap: _, nominated_by: _, last_tap: _, username: _, bio: _, posts_created: _, followers: _, following: _, profile_nft_id: _ } = profile;
    object::delete(id);
  }
}
