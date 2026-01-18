"use client";

import { useState, useEffect } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Users as UsersIcon,
  PenLine,
  BookOpen,
  Loader2,
  Music,
  Video,
} from "lucide-react";
import Link from "next/link";
import { CTASection } from "@/components/cta-section";
import {
  getProfilesFromEvents,
  getPostsFromEvents,
  type ProfileFromEvent,
  type PostFromEvent,
} from "@/lib/sui";

// Profile with post counts
interface ProfileWithCounts extends ProfileFromEvent {
  blogCount: number;
  musicCount: number;
  videoCount: number;
}

export default function UsersPage() {
  const [profiles, setProfiles] = useState<ProfileWithCounts[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchProfiles() {
      try {
        // Fetch profiles and posts in parallel
        const [profilesData, postsData] = await Promise.all([
          getProfilesFromEvents(50),
          getPostsFromEvents(100),
        ]);

        // Count posts per author
        const postCountsByAuthor: Record<string, number> = {};
        postsData.forEach((post: PostFromEvent) => {
          const author = post.author.toLowerCase();
          postCountsByAuthor[author] = (postCountsByAuthor[author] || 0) + 1;
        });

        // Merge counts into profiles
        const profilesWithCounts: ProfileWithCounts[] = profilesData.map(
          (profile) => ({
            ...profile,
            blogCount: postCountsByAuthor[profile.owner.toLowerCase()] || 0,
            musicCount: 0, // TODO: implement when music is available
            videoCount: 0, // TODO: implement when videos are available
          })
        );

        setProfiles(profilesWithCounts);
      } catch (error) {
        console.error("Error fetching profiles:", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchProfiles();
  }, []);

  return (
    <MainLayout>
      {/* Hero Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-20">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <div className="text-center mb-10 md:mb-16">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mx-auto mb-6">
              <UsersIcon className="h-8 w-8 md:h-10 md:w-10 text-white" />
            </div>
            <h1 className="text-3xl md:text-5xl font-bold mb-4">
              Discover Creators
            </h1>
            <p className="text-base md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              Connect with talented creators building the future of
              decentralized content. Discover blogs, music, and videos from
              artists shaping the Web3 ecosystem.
            </p>
            <Link href="/create">
              <Button size="lg" className="text-base">
                <PenLine className="mr-2 h-5 w-5" />
                Become a Creator
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-16 bg-muted/50">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-blue-500/10 flex items-center justify-center mb-3">
                  <UsersIcon className="h-6 w-6 text-blue-600" />
                </div>
                <CardTitle className="text-lg">Follow Creators</CardTitle>
                <CardDescription>
                  Build your network and stay updated with your favorite
                  creators' latest content
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-0 shadow-sm">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-purple-500/10 flex items-center justify-center mb-3">
                  <PenLine className="h-6 w-6 text-purple-600" />
                </div>
                <CardTitle className="text-lg">Support Directly</CardTitle>
                <CardDescription>
                  Tip creators, subscribe to exclusive content, and mint their
                  work as NFTs
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-0 shadow-sm">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-amber-500/10 flex items-center justify-center mb-3">
                  <BookOpen className="h-6 w-6 text-amber-600" />
                </div>
                <CardTitle className="text-lg">Explore Content</CardTitle>
                <CardDescription>
                  Discover blogs, music, and videos from creators across the
                  platform
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Users Grid Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-16">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <h2 className="text-2xl md:text-3xl font-bold mb-6 md:mb-8">
            Featured Creators
          </h2>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : profiles.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <UsersIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No creators yet. Be the first to create a profile!</p>
              <Link href="/create">
                <Button className="mt-4">
                  <PenLine className="mr-2 h-4 w-4" />
                  Create Profile
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
              {profiles.map((profile) => (
                <Link
                  key={profile.id}
                  href={`/u/${profile.username}`}
                  className="h-full"
                >
                  <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer h-full flex flex-col">
                    <CardHeader className="p-6 flex-1 flex flex-col items-center text-center">
                      {/* Avatar */}
                      <Avatar className="h-16 w-16 mb-4">
                        <AvatarImage
                          src={`https://avatar.vercel.sh/${profile.username}`}
                        />
                        <AvatarFallback className="text-lg bg-gradient-to-br from-purple-500 to-blue-500 text-white">
                          {profile.username.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>

                      {/* Name & Username */}
                      <CardTitle className="text-xl mb-1">
                        {profile.username}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground mb-4">
                        @{profile.username}
                      </p>

                      {/* Bio */}
                      <CardDescription className="text-sm line-clamp-2 mb-4 min-h-[40px]">
                        {profile.bio || "No bio yet"}
                      </CardDescription>

                      {/* Stats */}
                      <div className="flex items-center justify-center gap-6 mb-4">
                        <div className="text-center">
                          <p className="font-semibold">0</p>
                          <p className="text-xs text-muted-foreground">
                            Followers
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="font-semibold">0</p>
                          <p className="text-xs text-muted-foreground">
                            Following
                          </p>
                        </div>
                      </div>

                      {/* Content counts - only show items with count > 0 */}
                      <div className="flex items-center justify-center gap-4 text-muted-foreground mb-4">
                        {profile.blogCount > 0 && (
                          <div className="flex items-center gap-1">
                            <BookOpen className="h-4 w-4" />
                            <span className="text-sm">{profile.blogCount}</span>
                          </div>
                        )}
                        {profile.musicCount > 0 && (
                          <div className="flex items-center gap-1">
                            <Music className="h-4 w-4" />
                            <span className="text-sm">
                              {profile.musicCount}
                            </span>
                          </div>
                        )}
                        {profile.videoCount > 0 && (
                          <div className="flex items-center gap-1">
                            <Video className="h-4 w-4" />
                            <span className="text-sm">
                              {profile.videoCount}
                            </span>
                          </div>
                        )}
                        {profile.blogCount === 0 &&
                          profile.musicCount === 0 &&
                          profile.videoCount === 0 && (
                            <span className="text-sm text-muted-foreground">
                              No content yet
                            </span>
                          )}
                      </div>

                      {/* View Profile Button */}
                      <Button className="w-full mt-auto">View Profile</Button>
                    </CardHeader>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-20 pb-24 md:pb-20">
        <CTASection ctaLink="/blogs/create" />
      </section>
    </MainLayout>
  );
}
