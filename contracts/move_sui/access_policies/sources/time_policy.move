module access_policies::time_policy {
    use policy_core::policy_types;
    use sui::clock::Clock;

    /// Error codes
    const E_TOO_EARLY: u64 = 1;
    const E_TOO_LATE: u64 = 2;
    const E_NOT_CREATOR: u64 = 3;

    /// Time-based access policy
    /// Content can only be accessed within a specific time window
    /// Useful for: scheduled releases, time-limited content, embargoes
    public struct TimePolicy has key {
        id: UID,
        creator: address,
        start_time: u64,      // Timestamp when access starts (0 = no start limit)
        end_time: u64,        // Timestamp when access ends (0 = no end limit)
    }

    /// Event when time policy is created
    public struct TimePolicyCreatedEvent has copy, drop {
        policy_id: ID,
        creator: address,
        start_time: u64,
        end_time: u64,
    }

    /// Create a new time policy
    /// start_time: Access allowed after this timestamp (0 = immediate access)
    /// end_time: Access denied after this timestamp (0 = never expires)
    public fun create(
        start_time: u64,
        end_time: u64,
        ctx: &mut TxContext
    ): TimePolicy {
        let policy = TimePolicy {
            id: object::new(ctx),
            creator: ctx.sender(),
            start_time,
            end_time,
        };

        sui::event::emit(TimePolicyCreatedEvent {
            policy_id: object::id(&policy),
            creator: ctx.sender(),
            start_time,
            end_time,
        });

        policy
    }

    /// SEAL approval function - verifies current time is within allowed window
    /// This is the standard SEAL integration point
    public fun seal_approve(
        policy: &TimePolicy,
        clock: &Clock,
        _ctx: &TxContext
    ) {
        let now = clock.timestamp_ms();

        // Check if access has started (if start_time is set)
        if (policy.start_time > 0) {
            assert!(now >= policy.start_time, E_TOO_EARLY);
        };

        // Check if access has expired (if end_time is set)
        if (policy.end_time > 0) {
            assert!(now < policy.end_time, E_TOO_LATE);
        };

        // If both checks pass (or are disabled), access is granted
    }

    /// Update start time (only creator)
    public fun update_start_time(
        policy: &mut TimePolicy,
        new_start_time: u64,
        ctx: &TxContext
    ) {
        assert!(ctx.sender() == policy.creator, E_NOT_CREATOR);
        policy.start_time = new_start_time;
    }

    /// Update end time (only creator)
    public fun update_end_time(
        policy: &mut TimePolicy,
        new_end_time: u64,
        ctx: &TxContext
    ) {
        assert!(ctx.sender() == policy.creator, E_NOT_CREATOR);
        policy.end_time = new_end_time;
    }

    /// Check if access is currently allowed (view function)
    public fun is_accessible(policy: &TimePolicy, clock: &Clock): bool {
        let now = clock.timestamp_ms();
        
        // Check start time
        if (policy.start_time > 0 && now < policy.start_time) {
            return false
        };
        
        // Check end time
        if (policy.end_time > 0 && now >= policy.end_time) {
            return false
        };
        
        true
    }

    /// View functions
    public fun creator(policy: &TimePolicy): address {
        policy.creator
    }

    public fun start_time(policy: &TimePolicy): u64 {
        policy.start_time
    }

    public fun end_time(policy: &TimePolicy): u64 {
        policy.end_time
    }

    /// Check if content has started (is past start time)
    public fun has_started(policy: &TimePolicy, clock: &Clock): bool {
        if (policy.start_time == 0) {
            return true // No start time = always started
        };
        clock.timestamp_ms() >= policy.start_time
    }

    /// Check if content has expired (is past end time)
    public fun has_expired(policy: &TimePolicy, clock: &Clock): bool {
        if (policy.end_time == 0) {
            return false // No end time = never expires
        };
        clock.timestamp_ms() >= policy.end_time
    }

    /// Get time remaining until access starts (0 if already started)
    public fun time_until_start(policy: &TimePolicy, clock: &Clock): u64 {
        if (policy.start_time == 0) {
            return 0 // No start time
        };
        
        let now = clock.timestamp_ms();
        if (now >= policy.start_time) {
            0 // Already started
        } else {
            policy.start_time - now
        }
    }

    /// Get time remaining until access ends (0 if no end time or already expired)
    public fun time_until_end(policy: &TimePolicy, clock: &Clock): u64 {
        if (policy.end_time == 0) {
            return 0 // No end time (unlimited)
        };
        
        let now = clock.timestamp_ms();
        if (now >= policy.end_time) {
            0 // Already expired
        } else {
            policy.end_time - now
        }
    }
}
