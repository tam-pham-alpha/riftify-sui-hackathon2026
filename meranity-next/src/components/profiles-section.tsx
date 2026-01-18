"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ArrowRight, Users, Loader2 } from "lucide-react";
import { getProfilesFromEvents, type ProfileFromEvent } from "@/lib/sui";

export function ProfilesSection() {
  const [profiles, setProfiles] = useState<ProfileFromEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchProfiles() {
      try {
        const data = await getProfilesFromEvents(12);
        setProfiles(data);
      } catch (error) {
        console.error("Error fetching profiles:", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchProfiles();
  }, []);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-screen-2xl sys-container">
        <div className="flex items-center justify-between mb-6 md:mb-8 px-4 md:px-0">
          <h2 className="text-2xl md:text-3xl font-bold">Creators</h2>
        </div>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (profiles.length === 0) {
    return (
      <div className="mx-auto max-w-screen-2xl sys-container">
        <div className="flex items-center justify-between mb-6 md:mb-8 px-4 md:px-0">
          <h2 className="text-2xl md:text-3xl font-bold">Creators</h2>
        </div>
        <div className="text-center py-12 text-muted-foreground">
          <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No creators yet. Be the first to create a profile!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-screen-2xl sys-container">
      <div className="flex items-center justify-between mb-6 md:mb-8 px-4 md:px-0">
        <div className="flex items-center gap-3">
          <Users className="h-6 w-6 text-purple-500" />
          <h2 className="text-2xl md:text-3xl font-bold">Creators</h2>
        </div>
        <Link href="/users">
          <Button variant="ghost" size="sm" className="text-sm">
            View All
            <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </Link>
      </div>

      <div className="px-4 md:px-0">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {profiles.map((profile) => (
            <Link key={profile.id} href={`/u/${profile.username}`}>
              <Card className="overflow-hidden hover:shadow-lg transition-all hover:scale-105 cursor-pointer h-full">
                <CardHeader className="p-4 text-center">
                  <Avatar className="h-16 w-16 md:h-20 md:w-20 mx-auto mb-3 ring-2 ring-purple-500/20">
                    <AvatarImage
                      src={`https://avatar.vercel.sh/${profile.username}`}
                    />
                    <AvatarFallback className="text-lg md:text-xl bg-gradient-to-br from-purple-500 to-blue-500 text-white">
                      {profile.username.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <CardTitle className="text-sm md:text-base truncate">
                    {profile.username}
                  </CardTitle>
                  {profile.bio && (
                    <CardDescription className="text-xs line-clamp-2 mt-1">
                      {profile.bio}
                    </CardDescription>
                  )}
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
