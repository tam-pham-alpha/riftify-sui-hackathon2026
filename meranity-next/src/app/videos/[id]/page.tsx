"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Heart,
  Share2,
  Video,
  Sparkles,
  Loader2,
  ArrowLeft,
  Lock,
  Unlock,
  AlertTriangle,
  Trash2,
  CheckCircle2,
  MessageCircle,
  ThumbsUp,
  Pencil,
} from "lucide-react";
import { useState, useEffect, useRef, use } from "react";
import { VideoPlayer } from "@/components/video/VideoPlayer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWallet } from "@suiet/wallet-kit";
import {
  getPost,
  getPostMintConfig,
  mintEdition,
  deletePost,
  formatMistToSui,
  isOnChainMode,
  checkCanDecrypt,
  type Post,
  type MintConfig,
} from "@/lib/posts";
import { getPostsByContentType, type PostFromEvent } from "@/lib/sui";
import {
  getVideoContent,
  createVideoBlobUrl,
  type VideoZipContent,
} from "@/lib/video";

function formatAddress(address: string): string {
  if (address.length <= 12) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatDuration(seconds?: number): string {
  if (!seconds) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function formatViews(count: number): string {
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return count.toString();
}

function NotFound() {
  return (
    <MainLayout>
      <div className="w-full px-4 md:px-8 py-8 md:py-12">
        <div className="mx-auto max-w-3xl text-center">
          <Video className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h1 className="text-2xl md:text-4xl font-bold mb-3 md:mb-4">
            Video Not Found
          </h1>
          <p className="text-sm md:text-base text-muted-foreground mb-6 md:mb-8">
            The video you&apos;re looking for doesn&apos;t exist or has been
            removed.
          </p>
          <Link href="/videos">
            <Button>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Videos
            </Button>
          </Link>
        </div>
      </div>
    </MainLayout>
  );
}

function LoadingState() {
  return (
    <MainLayout>
      <div className="w-full py-4 md:py-8">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <div className="aspect-video bg-muted animate-pulse rounded-lg mb-4" />
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-3/4" />
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-muted rounded-full" />
              <div className="space-y-2">
                <div className="h-4 bg-muted rounded w-32" />
                <div className="h-3 bg-muted rounded w-48" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

export default function VideoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: postId } = use(params);
  const wallet = useWallet();
  const router = useRouter();

  // Post state
  const [post, setPost] = useState<Post | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Video content state
  const [videoContent, setVideoContent] = useState<VideoZipContent | null>(
    null
  );
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [contentLoading, setContentLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Player state
  const [isTheaterMode, setIsTheaterMode] = useState(false);

  // Encryption states
  const [isEncrypted, setIsEncrypted] = useState(false);
  const [canUserDecrypt, setCanUserDecrypt] = useState(false);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [decryptError, setDecryptError] = useState<string | null>(null);

  // Collectible minting state
  const [mintConfig, setMintConfig] = useState<MintConfig | null>(null);
  const [isMinting, setIsMinting] = useState(false);
  const [mintSuccess, setMintSuccess] = useState(false);
  const [mintError, setMintError] = useState<string | null>(null);

  // Delete state
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Related content
  const [moreEpisodes, setMoreEpisodes] = useState<PostFromEvent[]>([]);
  const [relatedVideos, setRelatedVideos] = useState<PostFromEvent[]>([]);

  // Cleanup video URL on unmount
  useEffect(() => {
    return () => {
      if (videoUrl) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [videoUrl]);

  // Load post data
  useEffect(() => {
    async function loadPost() {
      try {
        const loadedPost = await getPost(postId);
        setPost(loadedPost);
        setIsLoading(false);

        if (loadedPost) {
          // Check if post is encrypted
          const encrypted =
            loadedPost.is_encrypted ||
            (loadedPost.seal_id && loadedPost.seal_id.length > 0);
          setIsEncrypted(encrypted || false);

          // For encrypted posts, check if user can decrypt
          if (encrypted) {
            if (wallet.connected && wallet.address) {
              try {
                const canDecrypt = await checkCanDecrypt(
                  loadedPost.id,
                  wallet.address
                );
                setCanUserDecrypt(canDecrypt);
              } catch (err) {
                console.error("Failed to check decrypt permission:", err);
              }
            }
          } else {
            // Load public content immediately
            await loadVideoContent(loadedPost.cid);
          }

          // Check if post is collectible
          if (isOnChainMode()) {
            try {
              const config = await getPostMintConfig(postId);
              setMintConfig(config);
            } catch (err) {
              console.error("Failed to load mint config:", err);
            }
          }

          // Load more episodes from same author
          try {
            const allVideos = await getPostsByContentType("video", 20);
            const authorVideos = allVideos.filter(
              (v) => v.author === loadedPost.author && v.id !== loadedPost.id
            );
            setMoreEpisodes(authorVideos.slice(0, 5));

            // Related videos (other authors)
            const otherVideos = allVideos.filter(
              (v) => v.author !== loadedPost.author && v.id !== loadedPost.id
            );
            setRelatedVideos(otherVideos.slice(0, 5));
          } catch (err) {
            console.error("Failed to load related videos:", err);
          }
        }
      } catch (err) {
        console.error("Failed to load post:", err);
        setIsLoading(false);
      }
    }
    loadPost();
  }, [postId, wallet.connected, wallet.address]);

  // Load video content from Walrus
  async function loadVideoContent(blobId: string) {
    setContentLoading(true);
    setError(null);

    try {
      const content = await getVideoContent(blobId);
      setVideoContent(content);

      // Create video blob URL
      const url = createVideoBlobUrl(
        content.videoData,
        content.metadata.videoFileType
      );
      setVideoUrl(url);
    } catch (err) {
      console.error("Failed to load video content:", err);
      setError("Failed to load video content");
    } finally {
      setContentLoading(false);
    }
  }

  // Handle minting
  const handleMint = async () => {
    if (!wallet.connected || !mintConfig) return;

    setIsMinting(true);
    setMintError(null);

    try {
      const signAndExecute = async (params: { transaction: unknown }) => {
        const result = await wallet.signAndExecuteTransaction({
          transaction: params.transaction as Parameters<
            typeof wallet.signAndExecuteTransaction
          >[0]["transaction"],
        });
        return {
          digest: result.digest,
          effects: result.effects as {
            created?: Array<{ reference: { objectId: string } }>;
          },
        };
      };

      await mintEdition(mintConfig.id, mintConfig.mint_price, signAndExecute);
      setMintSuccess(true);

      // Refresh mint config
      const updatedConfig = await getPostMintConfig(postId);
      setMintConfig(updatedConfig);
      setCanUserDecrypt(true);
    } catch (err) {
      console.error("Mint error:", err);
      setMintError(err instanceof Error ? err.message : "Failed to mint");
    } finally {
      setIsMinting(false);
    }
  };

  // Handle delete
  const handleDelete = async () => {
    if (!wallet.connected || !post) return;

    setIsDeleting(true);

    try {
      const signAndExecute = async (params: { transaction: unknown }) => {
        const result = await wallet.signAndExecuteTransaction({
          transaction: params.transaction as Parameters<
            typeof wallet.signAndExecuteTransaction
          >[0]["transaction"],
        });
        return {
          digest: result.digest,
          effects: result.effects as {
            created?: Array<{ reference: { objectId: string } }>;
          },
        };
      };

      await deletePost(post.id, signAndExecute);
      router.push("/videos");
    } catch (err) {
      console.error("Delete error:", err);
      setError(err instanceof Error ? err.message : "Failed to delete");
      setShowDeleteConfirm(false);
    } finally {
      setIsDeleting(false);
    }
  };

  // Handle decryption
  const handleDecrypt = async () => {
    if (!wallet.connected || !post || !wallet.address) return;

    setIsDecrypting(true);
    setDecryptError(null);

    try {
      // TODO: Implement Seal decryption for video
      await loadVideoContent(post.cid);
      setIsEncrypted(false);
    } catch (err) {
      console.error("Decryption error:", err);
      setDecryptError(err instanceof Error ? err.message : "Failed to decrypt");
    } finally {
      setIsDecrypting(false);
    }
  };

  const isAuthor =
    wallet.connected &&
    post &&
    wallet.address?.toLowerCase() === post.author.toLowerCase();

  if (isLoading) {
    return <LoadingState />;
  }

  if (!post) {
    return <NotFound />;
  }

  const authorName = post.author_name || formatAddress(post.author);
  const metadata = videoContent?.metadata;

  return (
    <MainLayout>
      {/* Theater Mode Video - Full Width */}
      {isTheaterMode && videoUrl && !isEncrypted && (
        <div className="w-full bg-black">
          <VideoPlayer
            url={videoUrl}
            poster={post.thumbnail || undefined}
            isTheaterMode={true}
            onTheaterModeToggle={() => setIsTheaterMode(false)}
            className="aspect-video max-h-[80vh] mx-auto"
          />
        </div>
      )}

      <div className="w-full py-4 md:py-8">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <div
            className={`flex flex-col gap-6 ${
              isTheaterMode ? "" : "lg:flex-row"
            }`}
          >
            {/* Main Content */}
            <div className="flex-1 min-w-0">
              {/* Video Player - Normal Mode */}
              {!isTheaterMode && (
                <div className="relative aspect-video bg-black rounded-lg overflow-hidden mb-4">
                  {videoUrl && !isEncrypted ? (
                    <VideoPlayer
                      url={videoUrl}
                      poster={post.thumbnail || undefined}
                      isTheaterMode={false}
                      onTheaterModeToggle={() => setIsTheaterMode(true)}
                      className="w-full h-full"
                    />
                  ) : isEncrypted ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-cyan-500/20 to-blue-500/20">
                      <div className="text-center">
                        <Lock className="h-16 w-16 mx-auto mb-4 text-cyan-400" />
                        <h3 className="text-xl font-semibold text-white mb-2">
                          Encrypted Video
                        </h3>
                        <p className="text-sm text-white/70 mb-4">
                          Only NFT owners can watch this video
                        </p>
                        {wallet.connected ? (
                          canUserDecrypt ? (
                            <Button
                              onClick={handleDecrypt}
                              disabled={isDecrypting}
                              variant="secondary"
                            >
                              {isDecrypting ? (
                                <>
                                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  Decrypting...
                                </>
                              ) : (
                                <>
                                  <Unlock className="mr-2 h-4 w-4" />
                                  Unlock Video
                                </>
                              )}
                            </Button>
                          ) : (
                            <p className="text-sm text-amber-400">
                              Mint an edition to watch
                            </p>
                          )
                        ) : (
                          <p className="text-sm text-white/50">
                            Connect wallet to unlock
                          </p>
                        )}
                      </div>
                    </div>
                  ) : contentLoading ? (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Loader2 className="h-12 w-12 animate-spin text-white" />
                    </div>
                  ) : post.thumbnail ? (
                    <img
                      src={post.thumbnail}
                      alt={post.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-red-500/20 to-orange-500/20">
                      <Video className="h-16 w-16 text-muted-foreground" />
                    </div>
                  )}
                </div>
              )}

              {/* Error messages */}
              {decryptError && (
                <Card className="mb-4 border-red-500/50 bg-red-500/5">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-2 text-red-600">
                      <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                      <span className="text-sm">{decryptError}</span>
                    </div>
                  </CardContent>
                </Card>
              )}

              {error && (
                <Card className="mb-4 border-red-500/50 bg-red-500/5">
                  <CardContent className="p-4">
                    <p className="text-red-600">{error}</p>
                  </CardContent>
                </Card>
              )}

              {/* Video Title */}
              <h1 className="text-xl md:text-2xl font-bold mb-2">
                {post.title}
              </h1>

              {/* Views & Date */}
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground mb-4">
                <span>
                  {formatViews(Math.floor(Math.random() * 10000 + 1000))} views
                </span>
                <span>•</span>
                <span>{formatDate(post.created_at)}</span>
              </div>

              {/* Action Buttons Row */}
              <div className="flex flex-wrap items-center gap-2 mb-6">
                {/* Mint as NFT - Primary Action */}
                {mintConfig && mintConfig.is_active && !mintSuccess ? (
                  <Button
                    className="gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                    onClick={handleMint}
                    disabled={!wallet.connected || isMinting}
                  >
                    {isMinting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    {isMinting ? "Minting..." : "Mint as NFT"}
                  </Button>
                ) : mintSuccess ? (
                  <Button
                    variant="outline"
                    className="gap-2 text-green-600"
                    disabled
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Minted
                  </Button>
                ) : (
                  <Button
                    className="gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                    disabled
                  >
                    <Sparkles className="h-4 w-4" />
                    Mint as NFT
                  </Button>
                )}

                <Button variant="outline" size="default" className="gap-2">
                  <ThumbsUp className="h-4 w-4" />
                  <span>
                    {formatViews(Math.floor(Math.random() * 2000 + 100))}
                  </span>
                </Button>

                <Button variant="outline" size="default" className="gap-2">
                  <MessageCircle className="h-4 w-4" />
                  Comment
                </Button>

                <Button variant="outline" size="default" className="gap-2">
                  <Share2 className="h-4 w-4" />
                  Share
                </Button>

                <div className="flex-1" />

                <Button variant="outline" size="default" className="gap-2">
                  <Heart className="h-4 w-4" />
                  Save
                </Button>

                {isAuthor && (
                  <>
                    <Link href={`/videos/${post.id}/edit`}>
                      <Button variant="outline" size="icon">
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="icon"
                      className="text-red-500 hover:text-red-600 hover:bg-red-500/10"
                      onClick={() => setShowDeleteConfirm(true)}
                      disabled={isDeleting}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </div>

              {/* Mint Error */}
              {mintError && (
                <Card className="mb-4 border-red-500/50 bg-red-500/5">
                  <CardContent className="p-4">
                    <p className="text-sm text-red-600">{mintError}</p>
                  </CardContent>
                </Card>
              )}

              {/* Delete Confirmation */}
              {showDeleteConfirm && (
                <Card className="mb-4 border-red-500/50 bg-red-500/5">
                  <CardContent className="p-4 md:p-6">
                    <h3 className="font-semibold text-red-600 dark:text-red-400 mb-2">
                      Delete this video?
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      This will burn the NFT on-chain. Content on Walrus is
                      immutable.
                    </p>
                    <div className="flex gap-3">
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={handleDelete}
                        disabled={isDeleting}
                      >
                        {isDeleting ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Deleting...
                          </>
                        ) : (
                          <>
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowDeleteConfirm(false)}
                        disabled={isDeleting}
                      >
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              <Separator className="my-4" />

              {/* Creator Info */}
              <div className="flex items-center gap-3 mb-6">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={`https://avatar.vercel.sh/${authorName}`} />
                  <AvatarFallback>{authorName.slice(0, 2)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/u/${post.author}`}
                    className="font-semibold hover:underline block"
                  >
                    {authorName}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {formatViews(Math.floor(Math.random() * 100000 + 10000))}{" "}
                    subscribers
                  </p>
                </div>
                {!isAuthor && <Button variant="outline">Subscribe</Button>}
              </div>

              {/* Description */}
              <Card className="mb-6 bg-muted/30 border-0">
                <CardContent className="p-4">
                  {/* Duration and Views info */}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                    <span>
                      ⏱{" "}
                      {formatDuration(
                        metadata?.duration ||
                          Math.floor(Math.random() * 900 + 60)
                      )}
                    </span>
                    <span>•</span>
                    <span>
                      {formatViews(Math.floor(Math.random() * 15000 + 1000))}{" "}
                      views
                    </span>
                  </div>

                  {(metadata?.description || post.summary) && (
                    <p className="text-sm whitespace-pre-wrap">
                      {metadata?.description ||
                        post.summary?.replace(/^\[type:video\]\s*/, "")}
                    </p>
                  )}

                  {metadata?.tags && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {metadata.tags.split(",").map((tag, i) => (
                        <span
                          key={i}
                          className="text-xs text-blue-500 hover:text-blue-600 cursor-pointer"
                        >
                          #{tag.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div
              className={`space-y-6 ${
                isTheaterMode
                  ? "w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                  : "lg:w-80 xl:w-96"
              }`}
            >
              {/* More Episodes from Creator */}
              {moreEpisodes.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-4">More Episodes</h3>
                  <div className="space-y-3">
                    {moreEpisodes.map((video) => (
                      <Link key={video.id} href={`/videos/${video.id}`}>
                        <Card className="overflow-hidden hover:bg-muted/50 transition-colors cursor-pointer">
                          <div className="flex gap-3 p-3">
                            <div
                              className="relative w-32 h-20 rounded-lg bg-cover bg-center flex-shrink-0 overflow-hidden"
                              style={{
                                backgroundImage: video.thumbnail
                                  ? `url(${video.thumbnail})`
                                  : "linear-gradient(to bottom right, rgba(239, 68, 68, 0.2), rgba(249, 115, 22, 0.2))",
                              }}
                            >
                              {!video.thumbnail && (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Video className="h-6 w-6 text-muted-foreground" />
                                </div>
                              )}
                              {/* Duration badge */}
                              <div className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded">
                                {formatDuration(
                                  Math.floor(Math.random() * 900 + 60)
                                )}
                              </div>
                            </div>
                            <div className="flex-1 min-w-0 py-1">
                              <h4 className="font-medium text-sm line-clamp-2 mb-1">
                                {video.title}
                              </h4>
                              <p className="text-xs text-muted-foreground">
                                {video.author_name ||
                                  formatAddress(video.author)}
                              </p>
                            </div>
                          </div>
                        </Card>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Related Videos */}
              {relatedVideos.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-4">Related Videos</h3>
                  <div className="space-y-3">
                    {relatedVideos.map((video) => (
                      <Link key={video.id} href={`/videos/${video.id}`}>
                        <Card className="overflow-hidden hover:bg-muted/50 transition-colors cursor-pointer">
                          <div className="flex gap-3 p-3">
                            <div
                              className="relative w-32 h-20 rounded-lg bg-cover bg-center flex-shrink-0 overflow-hidden"
                              style={{
                                backgroundImage: video.thumbnail
                                  ? `url(${video.thumbnail})`
                                  : "linear-gradient(to bottom right, rgba(239, 68, 68, 0.2), rgba(249, 115, 22, 0.2))",
                              }}
                            >
                              {!video.thumbnail && (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Video className="h-6 w-6 text-muted-foreground" />
                                </div>
                              )}
                              {/* Duration badge */}
                              <div className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded">
                                {formatDuration(
                                  Math.floor(Math.random() * 900 + 60)
                                )}
                              </div>
                            </div>
                            <div className="flex-1 min-w-0 py-1">
                              <h4 className="font-medium text-sm line-clamp-2 mb-1">
                                {video.title}
                              </h4>
                              <p className="text-xs text-muted-foreground">
                                {video.author_name ||
                                  formatAddress(video.author)}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {formatViews(
                                  Math.floor(Math.random() * 10000 + 500)
                                )}{" "}
                                views
                              </p>
                            </div>
                          </div>
                        </Card>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Show empty state only if no episodes and no related */}
              {moreEpisodes.length === 0 && relatedVideos.length === 0 && (
                <Card>
                  <CardContent className="p-4 text-center">
                    <Video className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">
                      No related videos yet
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
