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
  BookOpen,
  PenLine,
  Clock,
  Shield,
  Coins,
  Users,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { CTASection } from "@/components/cta-section";
import { useEffect, useState } from "react";
import { getPostsByContentType, type PostFromEvent } from "@/lib/sui";

function formatAddress(address: string): string {
  if (address.length <= 12) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function estimateReadTime(summary?: string): number {
  if (!summary) return 5;
  const words = summary.split(" ").length;
  return Math.max(3, Math.min(15, Math.ceil(words / 50) + 3));
}

export default function BlogsPage() {
  const [posts, setPosts] = useState<PostFromEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadPosts() {
      try {
        const fetchedPosts = await getPostsByContentType("blog", 12);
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
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center mx-auto mb-6">
              <BookOpen className="h-8 w-8 md:h-10 md:w-10 text-white" />
            </div>
            <h1 className="text-3xl md:text-5xl font-bold mb-4">
              Blogs & Articles
            </h1>
            <p className="text-base md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              Share your thoughts, insights, and stories through written
              content. From personal blogs to in-depth articles, your words have
              power on Riftify.
            </p>
            <Link href="/blogs/create">
              <Button size="lg" className="text-base">
                <PenLine className="mr-2 h-5 w-5" />
                Start Writing
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-16 bg-muted/50">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-8 md:mb-12">
            Why Writers Choose Riftify
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            <Card className="border-0 shadow-sm">
              <CardHeader className="p-4 md:p-6">
                <div className="w-12 h-12 md:w-14 md:h-14 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center mb-3 md:mb-4">
                  <Shield className="h-6 w-6 md:h-7 md:w-7 text-white" />
                </div>
                <CardTitle className="text-lg md:text-xl mb-2">
                  Own Your Content
                </CardTitle>
                <CardDescription className="text-sm">
                  Your articles are stored on decentralized storage with
                  on-chain ownership. No platform can take them down or censor
                  you.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardHeader className="p-4 md:p-6">
                <div className="w-12 h-12 md:w-14 md:h-14 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mb-3 md:mb-4">
                  <Coins className="h-6 w-6 md:h-7 md:w-7 text-white" />
                </div>
                <CardTitle className="text-lg md:text-xl mb-2">
                  Monetize Directly
                </CardTitle>
                <CardDescription className="text-sm">
                  Earn through reader tips, subscriptions, and exclusive
                  content. Keep more of what you earn without middlemen.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardHeader className="p-4 md:p-6">
                <div className="w-12 h-12 md:w-14 md:h-14 rounded-lg bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center mb-3 md:mb-4">
                  <Users className="h-6 w-6 md:h-7 md:w-7 text-white" />
                </div>
                <CardTitle className="text-lg md:text-xl mb-2">
                  Build Your Audience
                </CardTitle>
                <CardDescription className="text-sm">
                  Connect directly with readers who value your work. Create
                  loyal communities around your writing.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Featured Blogs Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-16">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <h2 className="text-2xl md:text-3xl font-bold mb-6 md:mb-8">
            Featured Blogs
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
                const readTime = `${estimateReadTime(post.summary)} min read`;

                return (
                  <Link
                    key={post.id}
                    href={`/blogs/${post.id}`}
                    className="h-full"
                  >
                    <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer pt-0 gap-0 py-0 h-full flex flex-col">
                      <div
                        className="relative aspect-video bg-cover bg-center bg-no-repeat"
                        style={{
                          backgroundImage: post.thumbnail
                            ? `url(${post.thumbnail})`
                            : "linear-gradient(to bottom right, rgba(59, 130, 246, 0.2), rgba(168, 85, 247, 0.2))",
                        }}
                      >
                        {/* Reading Time Badge */}
                        <div className="absolute top-2 right-2 bg-white/90 text-black text-xs px-2 py-1 rounded flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {readTime}
                        </div>
                      </div>
                      <CardHeader className="p-4 md:p-6 flex-1 flex flex-col">
                        <div className="flex items-center gap-3 mb-2 md:mb-3">
                          <Avatar className="h-7 w-7 md:h-8 md:w-8">
                            <AvatarImage
                              src={`https://avatar.vercel.sh/${authorName}`}
                            />
                            <AvatarFallback>
                              {authorName.slice(0, 2)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="text-xs md:text-sm">
                            <p className="font-medium">{authorName}</p>
                            <p className="text-muted-foreground">{readTime}</p>
                          </div>
                        </div>
                        <CardTitle className="text-base md:text-lg line-clamp-2">
                          {post.title}
                        </CardTitle>
                        {post.summary && (
                          <CardDescription className="text-xs md:text-sm line-clamp-2 md:line-clamp-3 mt-auto pt-2">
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
                <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">
                  No blogs yet. Be the first to write!
                </p>
                <Link href="/blogs/create">
                  <Button>
                    <PenLine className="mr-2 h-4 w-4" />
                    Start Writing
                  </Button>
                </Link>
              </CardContent>
            </Card>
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
