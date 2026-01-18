"use client";

import { useState, useEffect } from "react";
import { useWallet } from "@suiet/wallet-kit";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { createProfileTx, updateProfileTx } from "@/lib/sui";
import type { UserProfile } from "@/hooks/useUserProfile";

interface EditProfileModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: UserProfile | null;
  onSuccess: () => void;
}

export function EditProfileModal({
  open,
  onOpenChange,
  profile,
  onSuccess,
}: EditProfileModalProps) {
  const wallet = useWallet();
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync form with profile data when modal opens
  useEffect(() => {
    if (open) {
      setUsername(profile?.username || "");
      setBio(profile?.bio || "");
      setError(null);
    }
  }, [open, profile]);

  const handleSave = async () => {
    if (!wallet.connected) return;

    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      setError("Username is required");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const signAndExecute = async (params: { transaction: unknown }) => {
        const result = await wallet.signAndExecuteTransaction({
          transaction: params.transaction as Parameters<
            typeof wallet.signAndExecuteTransaction
          >[0]["transaction"],
        });
        return { digest: result.digest };
      };

      if (profile) {
        // Update existing profile
        const tx = updateProfileTx(profile.id, trimmedUsername, bio.trim());
        await signAndExecute({ transaction: tx });
      } else {
        // Create new profile
        const tx = createProfileTx(trimmedUsername, bio.trim());
        await signAndExecute({ transaction: tx });
      }

      // Wait for indexing
      await new Promise((resolve) => setTimeout(resolve, 2000));

      onSuccess();
      onOpenChange(false);
    } catch (err) {
      console.error("Failed to save profile:", err);
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {profile ? "Edit Profile" : "Create Profile"}
          </DialogTitle>
          <DialogDescription>
            {profile
              ? "Update your username and bio."
              : "Set up your profile to get started."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              disabled={isLoading}
              maxLength={32}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell us about yourself..."
              disabled={isLoading}
              rows={3}
              maxLength={200}
            />
            <p className="text-xs text-muted-foreground text-right">
              {bio.length}/200
            </p>
          </div>

          {error && (
            <p className="text-sm text-red-500 bg-red-500/10 p-2 rounded">
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isLoading || !username.trim()}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
