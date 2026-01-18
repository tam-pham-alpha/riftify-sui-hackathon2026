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
  Music,
  Upload,
  Clock,
  Shield,
  Coins,
  Users,
  Loader2,
  Play,
  Tag,
  Disc,
  Filter,
  X,
} from "lucide-react";
import Link from "next/link";
import { CTASection } from "@/components/cta-section";
import { useEffect, useState } from "react";
import { getPostsByContentType, type PostFromEvent } from "@/lib/sui";
import {
  enrichMusicWithMetadata,
  filterMusicByAlbum,
  filterMusicByTag,
  getUniqueAlbums,
  getUniqueTags,
  type Music as MusicType,
} from "@/lib/music";

function formatAddress(address: string): string {
  if (address.length <= 12) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function formatDuration(seconds?: number): string {
  if (!seconds) return "3:00";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function MusicPage() {
  const [posts, setPosts] = useState<PostFromEvent[]>([]);
  const [enrichedPosts, setEnrichedPosts] = useState<MusicType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEnriching, setIsEnriching] = useState(false);

  // Filter state
  const [selectedAlbum, setSelectedAlbum] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [uniqueAlbums, setUniqueAlbums] = useState<string[]>([]);
  const [uniqueTags, setUniqueTags] = useState<string[]>([]);

  useEffect(() => {
    async function loadPosts() {
      try {
        const fetchedPosts = await getPostsByContentType("music", 20);
        setPosts(fetchedPosts);

        // Start enriching with metadata in background
        setIsEnriching(true);
        const musicList: MusicType[] = fetchedPosts.map((p) => ({
          id: p.id,
          author: p.author,
          title: p.title,
          cid: p.cid,
          thumbnail: p.thumbnail || "",
          summary: p.summary || "",
          created_at: p.created_at,
        }));

        const enriched = await enrichMusicWithMetadata(musicList);
        setEnrichedPosts(enriched);
        setUniqueAlbums(getUniqueAlbums(enriched));
        setUniqueTags(getUniqueTags(enriched));
        setIsEnriching(false);
      } catch (error) {
        console.error("Failed to load posts:", error);
      } finally {
        setIsLoading(false);
      }
    }
    loadPosts();
  }, []);

  // Apply filters
  const displayedPosts = (() => {
    if (!enrichedPosts.length) return posts;

    let filtered = enrichedPosts;
    if (selectedAlbum) {
      filtered = filterMusicByAlbum(filtered, selectedAlbum);
    }
    if (selectedTag) {
      filtered = filterMusicByTag(filtered, selectedTag);
    }
    return filtered;
  })();

  const clearFilters = () => {
    setSelectedAlbum(null);
    setSelectedTag(null);
  };

  const hasFilters = selectedAlbum || selectedTag;

  return (
    <MainLayout>
      {/* Hero Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-20">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <div className="text-center mb-10 md:mb-16">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mx-auto mb-6">
              <Music className="h-8 w-8 md:h-10 md:w-10 text-white" />
            </div>
            <h1 className="text-3xl md:text-5xl font-bold mb-4">
              Music & Audio
            </h1>
            <p className="text-base md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              Share your music, podcasts, and audio content. Own your sound,
              monetize directly, and connect with listeners worldwide.
            </p>
            <Link href="/music/create">
              <Button size="lg" className="text-base">
                <Upload className="mr-2 h-5 w-5" />
                Upload Music
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-16 bg-muted/50">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-8 md:mb-12">
            Why Musicians Choose Riftify
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            <Card className="border-0 shadow-sm">
              <CardHeader className="p-4 md:p-6">
                <div className="w-12 h-12 md:w-14 md:h-14 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mb-3 md:mb-4">
                  <Shield className="h-6 w-6 md:h-7 md:w-7 text-white" />
                </div>
                <CardTitle className="text-lg md:text-xl mb-2">
                  Own Your Music
                </CardTitle>
                <CardDescription className="text-sm">
                  Your tracks are stored on decentralized storage with on-chain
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
                  Fair Monetization
                </CardTitle>
                <CardDescription className="text-sm">
                  Earn directly from your fans through tips, sales, and
                  exclusive content. Keep more of what you earn.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardHeader className="p-4 md:p-6">
                <div className="w-12 h-12 md:w-14 md:h-14 rounded-lg bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center mb-3 md:mb-4">
                  <Users className="h-6 w-6 md:h-7 md:w-7 text-white" />
                </div>
                <CardTitle className="text-lg md:text-xl mb-2">
                  Build Your Fanbase
                </CardTitle>
                <CardDescription className="text-sm">
                  Connect directly with listeners who value your work. Build
                  loyal communities around your music.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Featured Music Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-16">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6 md:mb-8">
            <h2 className="text-2xl md:text-3xl font-bold">Featured Music</h2>

            {/* Active Filters */}
            {hasFilters && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm text-muted-foreground">Filters:</span>
                {selectedAlbum && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-7 gap-1"
                    onClick={() => setSelectedAlbum(null)}
                  >
                    <Disc className="h-3 w-3" />
                    {selectedAlbum}
                    <X className="h-3 w-3" />
                  </Button>
                )}
                {selectedTag && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-7 gap-1"
                    onClick={() => setSelectedTag(null)}
                  >
                    <Tag className="h-3 w-3" />
                    {selectedTag}
                    <X className="h-3 w-3" />
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7"
                  onClick={clearFilters}
                >
                  Clear all
                </Button>
              </div>
            )}
          </div>

          {/* Filter Options */}
          {(uniqueAlbums.length > 0 || uniqueTags.length > 0) && (
            <div className="mb-6 space-y-4">
              {/* Albums */}
              {uniqueAlbums.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 text-sm text-muted-foreground mr-2">
                    <Disc className="h-4 w-4" />
                    Albums:
                  </div>
                  {uniqueAlbums.map((album) => (
                    <Button
                      key={album}
                      size="sm"
                      variant={selectedAlbum === album ? "default" : "outline"}
                      className="h-7 text-xs"
                      onClick={() =>
                        setSelectedAlbum(selectedAlbum === album ? null : album)
                      }
                    >
                      {album}
                    </Button>
                  ))}
                </div>
              )}

              {/* Tags */}
              {uniqueTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 text-sm text-muted-foreground mr-2">
                    <Tag className="h-4 w-4" />
                    Tags:
                  </div>
                  {uniqueTags.slice(0, 10).map((tag) => (
                    <Button
                      key={tag}
                      size="sm"
                      variant={selectedTag === tag ? "default" : "outline"}
                      className="h-7 text-xs"
                      onClick={() =>
                        setSelectedTag(selectedTag === tag ? null : tag)
                      }
                    >
                      {tag}
                    </Button>
                  ))}
                  {uniqueTags.length > 10 && (
                    <span className="text-xs text-muted-foreground">
                      +{uniqueTags.length - 10} more
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Loading indicator for enrichment */}
          {isEnriching && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading metadata for filtering...
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : displayedPosts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
              {displayedPosts.map((post) => {
                const enrichedPost = post as MusicType;
                const authorName =
                  enrichedPost.artist || formatAddress(post.author);
                const duration = enrichedPost.duration;

                return (
                  <Link
                    key={post.id}
                    href={`/music/${post.id}`}
                    className="h-full"
                  >
                    <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer pt-0 gap-0 py-0 h-full flex flex-col group">
                      <div
                        className="relative aspect-square bg-cover bg-center bg-no-repeat"
                        style={{
                          backgroundImage: post.thumbnail
                            ? `url(${post.thumbnail})`
                            : "linear-gradient(to bottom right, rgba(168, 85, 247, 0.3), rgba(236, 72, 153, 0.3))",
                        }}
                      >
                        {/* Play Button Overlay */}
                        <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/30 transition-colors">
                          <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg">
                            <Play className="h-6 w-6 text-purple-600 ml-1" />
                          </div>
                        </div>
                        {/* Duration Badge */}
                        <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDuration(duration)}
                        </div>
                        {/* Album Badge */}
                        {enrichedPost.album && (
                          <div className="absolute top-2 left-2 bg-black/80 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                            <Disc className="h-3 w-3" />
                            {enrichedPost.album}
                          </div>
                        )}
                      </div>
                      <CardHeader className="p-4 md:p-6 flex-1 flex flex-col">
                        <CardTitle className="text-base md:text-lg line-clamp-1">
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
                        {/* Tags */}
                        {enrichedPost.tags &&
                          enrichedPost.tags.filter(
                            (t) => !t.startsWith("album:")
                          ).length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {enrichedPost.tags
                                .filter((t) => !t.startsWith("album:"))
                                .slice(0, 3)
                                .map((tag, i) => (
                                  <span
                                    key={i}
                                    className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary"
                                  >
                                    {tag}
                                  </span>
                                ))}
                            </div>
                          )}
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
                <Music className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">
                  No music yet. Be the first to upload!
                </p>
                <Link href="/music/create">
                  <Button>
                    <Upload className="mr-2 h-4 w-4" />
                    Upload Music
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-20 pb-24 md:pb-20">
        <CTASection ctaLink="/music/create" />
      </section>
    </MainLayout>
  );
}
