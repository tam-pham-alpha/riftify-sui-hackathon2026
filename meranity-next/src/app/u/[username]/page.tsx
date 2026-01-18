"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  getProfileByUsername,
  getProfilesFromEvents,
  getPostsByAuthor,
  type ProfileFromEvent,
  type PostFromEvent,
} from "@/lib/sui";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  MapPin,
  Calendar,
  Link as LinkIcon,
  Share2,
  MoreHorizontal,
  BookOpen,
  Music,
  Video,
  Clock,
  Play,
  Bell,
  User,
} from "lucide-react";

function formatAddress(address: string): string {
  if (address.length <= 12) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function formatJoinedDate(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function estimateReadTime(summary?: string): number {
  if (!summary) return 5;
  const words = summary.split(" ").length;
  return Math.max(3, Math.min(15, Math.ceil(words / 50) + 3));
}

export default function ProfilePage() {
  const params = useParams();
  const username = params.username as string;

  const [profile, setProfile] = useState<ProfileFromEvent | null>(null);
  const [posts, setPosts] = useState<PostFromEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeTab, setActiveTab] = useState<"blogs" | "music" | "videos">("blogs");

  useEffect(() => {
    async function loadProfile() {
      try {
        let foundProfile = await getProfileByUsername(username);

        if (!foundProfile) {
          const allProfiles = await getProfilesFromEvents(100);
          foundProfile = allProfiles.find(
            (p) => p.owner.toLowerCase() === username.toLowerCase()
          ) || null;
        }

        if (foundProfile) {
          setProfile(foundProfile);
          const authorPosts = await getPostsByAuthor(foundProfile.owner);
          setPosts(authorPosts);
        } else {
          setNotFound(true);
        }
      } catch (error) {
        console.error("Error loading profile:", error);
        setNotFound(true);
      } finally {
        setIsLoading(false);
      }
    }
    loadProfile();
  }, [username]);

  if (isLoading) {
    return (
      <MainLayout>
        <div className="w-full">
          {/* Cover skeleton */}
          <div className="w-full h-[200px] md:h-[300px] bg-muted animate-pulse" />
          <div className="mx-auto max-w-screen-2xl sys-container px-4 md:px-8">
            <div className="relative">
              <div className="absolute -top-16 md:-top-20">
                <div className="h-32 w-32 md:h-40 md:w-40 rounded-full bg-muted border-4 border-background animate-pulse" />
              </div>
            </div>
            <div className="mt-20 md:mt-24 space-y-3 animate-pulse">
              <div className="h-8 bg-muted rounded w-48" />
              <div className="h-4 bg-muted rounded w-32" />
              <div className="h-4 bg-muted rounded w-96 max-w-full" />
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (notFound) {
    return (
      <MainLayout>
        <div className="w-full px-4 md:px-8 py-16">
          <div className="mx-auto max-w-lg text-center">
            <User className="h-20 w-20 mx-auto text-muted-foreground mb-6" />
            <h2 className="text-2xl font-bold mb-3">Profile not found</h2>
            <p className="text-muted-foreground mb-8">
              The user &quot;{username}&quot; doesn&apos;t exist or hasn&apos;t created a profile yet.
            </p>
            <Link href="/">
              <Button>Back to Home</Button>
            </Link>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="w-full">
        {/* Cover Image */}
        <div className="w-full h-[200px] md:h-[300px] relative overflow-hidden bg-gradient-to-br from-blue-500 to-purple-600">
          <img
            src="https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=1200&h=300&fit=crop"
            alt="Cover"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Profile Header */}
        <div className="mx-auto max-w-screen-2xl sys-container px-4 md:px-8">
          <div className="relative">
            {/* Avatar */}
            <div className="absolute -top-16 md:-top-20">
              <Avatar className="h-32 w-32 md:h-40 md:w-40 border-4 border-background">
                <AvatarImage src={`https://avatar.vercel.sh/${profile?.username || profile?.owner}`} />
                <AvatarFallback className="text-4xl">
                  {profile?.username
                    ? profile.username.slice(0, 2).toUpperCase()
                    : "U"}
                </AvatarFallback>
              </Avatar>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end pt-4 gap-2 flex-wrap">
              <Button variant="outline" size="sm">
                <Share2 className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                className="gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                <Bell className="h-4 w-4" />
                Subscribe
              </Button>
              <Button size="sm" variant="outline">
                Follow
              </Button>
            </div>
          </div>

          {/* User Info */}
          <div className="mt-4 md:mt-12 mb-6">
            <div className="mb-3">
              <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
                {profile?.username || formatAddress(profile?.owner || "")}
                <svg
                  className="h-6 w-6 text-blue-500"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                </svg>
              </h1>
              <p className="text-muted-foreground">
                @{profile?.username || formatAddress(profile?.owner || "")}
              </p>
            </div>

            {profile?.bio && (
              <p className="text-base mb-4 max-w-2xl">{profile.bio}</p>
            )}

            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-4">
              <div className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                <span>Decentralized</span>
              </div>
              <div className="flex items-center gap-1">
                <LinkIcon className="h-4 w-4" />
                <a
                  href="#"
                  className="hover:underline text-blue-600"
                >
                  {formatAddress(profile?.owner || "")}
                </a>
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                <span>Joined {formatJoinedDate(profile?.timestamp || Date.now())}</span>
              </div>
            </div>

            <div className="flex items-center gap-6 text-sm">
              <div>
                <span className="font-semibold">0</span>
                <span className="text-muted-foreground ml-1">Followers</span>
              </div>
              <div>
                <span className="font-semibold">0</span>
                <span className="text-muted-foreground ml-1">Following</span>
              </div>
            </div>
          </div>

          <Separator className="mb-6" />

          {/* Content Tabs */}
          <div className="w-full mb-12">
            {/* Tab Navigation */}
            <div className="flex items-center gap-2 mb-6 border-b">
              <Button
                variant={activeTab === "blogs" ? "default" : "ghost"}
                className="gap-2 rounded-b-none"
                onClick={() => setActiveTab("blogs")}
              >
                <BookOpen className="h-4 w-4" />
                Blogs ({posts.length})
              </Button>
              <Button
                variant={activeTab === "music" ? "default" : "ghost"}
                className="gap-2 rounded-b-none"
                onClick={() => setActiveTab("music")}
              >
                <Music className="h-4 w-4" />
                Music (0)
              </Button>
              <Button
                variant={activeTab === "videos" ? "default" : "ghost"}
                className="gap-2 rounded-b-none"
                onClick={() => setActiveTab("videos")}
              >
                <Video className="h-4 w-4" />
                Videos (0)
              </Button>
            </div>

            {/* Blogs Content */}
            {activeTab === "blogs" && (
              <div>
                {posts.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                    {posts.map((post) => (
                      <Link key={post.id} href={`/post/${post.id}`} className="h-full">
                        <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer pt-0 gap-0 py-0 h-full flex flex-col">
                          <div
                            className="relative aspect-video bg-cover bg-center bg-no-repeat"
                            style={{
                              backgroundImage: post.thumbnail
                                ? `url(${post.thumbnail})`
                                : "linear-gradient(to bottom right, rgba(59, 130, 246, 0.2), rgba(168, 85, 247, 0.2))",
                            }}
                          >
                            <div className="absolute top-2 right-2 bg-white/90 text-black text-xs px-2 py-1 rounded flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {estimateReadTime(post.summary)} min read
                            </div>
                          </div>
                          <CardHeader className="p-4 md:p-6 flex-1 flex flex-col">
                            <CardTitle className="text-base md:text-lg line-clamp-2">
                              {post.title}
                            </CardTitle>
                            {post.summary && (
                              <CardDescription className="text-xs md:text-sm line-clamp-2 mt-auto pt-2">
                                {post.summary}
                              </CardDescription>
                            )}
                          </CardHeader>
                        </Card>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <Card className="text-center py-12">
                    <CardContent>
                      <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">No blogs yet</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {/* Music Content */}
            {activeTab === "music" && (
              <div>
                <Card className="text-center py-12">
                  <CardContent>
                    <Music className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No music yet</p>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Videos Content */}
            {activeTab === "videos" && (
              <div>
                <Card className="text-center py-12">
                  <CardContent>
                    <Video className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No videos yet</p>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
