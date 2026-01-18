"use client";

import { useState, useEffect, useCallback } from "react";
import { useWallet } from "@suiet/wallet-kit";
import { getProfileByOwner } from "@/lib/sui";

export interface UserProfile {
  id: string;
  username: string;
  bio: string;
  posts_created: number;
  followers: number;
  following: number;
}

export function useUserProfile() {
  const wallet = useWallet();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    if (!wallet.connected || !wallet.address) {
      setProfile(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const userProfile = await getProfileByOwner(wallet.address);
      setProfile(userProfile);
    } catch (err) {
      console.error("Failed to fetch profile:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch profile");
      setProfile(null);
    } finally {
      setIsLoading(false);
    }
  }, [wallet.connected, wallet.address]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return {
    profile,
    isLoading,
    error,
    refetch: fetchProfile,
    isConnected: wallet.connected,
    address: wallet.address,
  };
}
