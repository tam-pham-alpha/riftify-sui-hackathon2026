"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Video,
  Upload,
  Clock,
  Shield,
  Coins,
  Users,
  Loader2,
  Play,
} from "lucide-react";
import Link from "next/link";
import { CTASection } from "@/components/cta-section";
import { useEffect, useState } from "react";
import { getPostsByContentType, type PostFromEvent } from "@/lib/sui";

function formatAddress(address: string): string {
  if (address.length <= 12) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function formatDuration(seconds?: number): string {
  if (!seconds) return "5:00";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function VideosPage() {
  const [posts, setPosts] = useState<PostFromEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadPosts() {
      try {
        const fetchedPosts = await getPostsByContentType("video", 12);
        setPosts(fetchedPosts);
      } catch (error) {
        console.error("Failed to load posts:", error);
      } finally {
        setIsLoading(false);
      }
    }
    loadPosts();
  }, []);

  return (
    <MainLayout>
      {/* Hero Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-20">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <div className="text-center mb-10 md:mb-16">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center mx-auto mb-6">
              <Video className="h-8 w-8 md:h-10 md:w-10 text-white" />
            </div>
            <h1 className="text-3xl md:text-5xl font-bold mb-4">
              Videos & Films
            </h1>
            <p className="text-base md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              Share your videos, documentaries, and visual content. Own your
              creations, monetize directly, and connect with viewers worldwide.
            </p>
            <Link href="/videos/create">
              <Button size="lg" className="text-base">
                <Upload className="mr-2 h-5 w-5" />
                Upload Video
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-16 bg-muted/50">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-8 md:mb-12">
            Why Creators Choose Riftify
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            <Card className="border-0 shadow-sm">
              <CardHeader className="p-4 md:p-6">
                <div className="w-12 h-12 md:w-14 md:h-14 rounded-lg bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center mb-3 md:mb-4">
                  <Shield className="h-6 w-6 md:h-7 md:w-7 text-white" />
                </div>
                <CardTitle className="text-lg md:text-xl mb-2">
                  Own Your Content
                </CardTitle>
                <CardDescription className="text-sm">
                  Your videos are stored on decentralized storage with on-chain
                  ownership. No platform can take them down.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardHeader className="p-4 md:p-6">
                <div className="w-12 h-12 md:w-14 md:h-14 rounded-lg bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center mb-3 md:mb-4">
                  <Coins className="h-6 w-6 md:h-7 md:w-7 text-white" />
                </div>
                <CardTitle className="text-lg md:text-xl mb-2">
                  Direct Monetization
                </CardTitle>
                <CardDescription className="text-sm">
                  Earn directly from your audience through tips, sales, and
                  exclusive content. Keep more of what you earn.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardHeader className="p-4 md:p-6">
                <div className="w-12 h-12 md:w-14 md:h-14 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center mb-3 md:mb-4">
                  <Users className="h-6 w-6 md:h-7 md:w-7 text-white" />
                </div>
                <CardTitle className="text-lg md:text-xl mb-2">
                  Build Your Audience
                </CardTitle>
                <CardDescription className="text-sm">
                  Connect directly with viewers who value your work. Build loyal
                  communities around your videos.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Featured Videos Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-16">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <h2 className="text-2xl md:text-3xl font-bold mb-6 md:mb-8">
            Featured Videos
          </h2>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : posts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
              {posts.map((post) => {
                const authorName =
                  post.author_name || formatAddress(post.author);

                return (
                  <Link
                    key={post.id}
                    href={`/videos/${post.id}`}
                    className="h-full"
                  >
                    <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer pt-0 gap-0 py-0 h-full flex flex-col group">
                      <div
                        className="relative aspect-video bg-cover bg-center bg-no-repeat"
                        style={{
                          backgroundImage: post.thumbnail
                            ? `url(${post.thumbnail})`
                            : "linear-gradient(to bottom right, rgba(239, 68, 68, 0.3), rgba(249, 115, 22, 0.3))",
                        }}
                      >
                        {/* Play Button Overlay */}
                        <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/30 transition-colors">
                          <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg">
                            <Play className="h-6 w-6 text-red-600 ml-1" />
                          </div>
                        </div>
                        {/* Duration Badge */}
                        <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDuration()}
                        </div>
                      </div>
                      <CardHeader className="p-4 md:p-6 flex-1 flex flex-col">
                        <CardTitle className="text-base md:text-lg line-clamp-2">
                          {post.title}
                        </CardTitle>
                        <div className="flex items-center gap-2 mt-2">
                          <Avatar className="h-6 w-6">
                            <AvatarImage
                              src={`https://avatar.vercel.sh/${authorName}`}
                            />
                            <AvatarFallback>
                              {authorName.slice(0, 2)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm text-muted-foreground">
                            {authorName}
                          </span>
                        </div>
                        {post.summary && (
                          <CardDescription className="text-xs md:text-sm line-clamp-2 mt-auto pt-2">
                            {post.summary}
                          </CardDescription>
                        )}
                      </CardHeader>
                    </Card>
                  </Link>
                );
              })}
            </div>
          ) : (
            <Card className="text-center py-12">
              <CardContent>
                <Video className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">
                  No videos yet. Be the first to upload!
                </p>
                <Link href="/create/video">
                  <Button>
                    <Upload className="mr-2 h-4 w-4" />
                    Upload Video
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-20 pb-24 md:pb-20">
        <CTASection ctaLink="/videos/create" />
      </section>
    </MainLayout>
  );
}
