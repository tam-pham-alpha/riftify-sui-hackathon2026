"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Play,
  Pause,
  Volume2,
  Heart,
  Share2,
  MoreHorizontal,
  Music,
  Sparkles,
  Loader2,
  ArrowLeft,
  Lock,
  Unlock,
  AlertTriangle,
  Trash2,
  CheckCircle2,
  Pencil,
  Clock,
  SkipBack,
  SkipForward,
  Tag,
} from "lucide-react";
import { useState, useEffect, useRef, use } from "react";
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
import { getMusicContent, createAudioBlobUrl, type MusicZipContent } from "@/lib/music";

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

function NotFound() {
  return (
    <MainLayout>
      <div className="w-full px-4 md:px-8 py-8 md:py-12">
        <div className="mx-auto max-w-3xl text-center">
          <Music className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h1 className="text-2xl md:text-4xl font-bold mb-3 md:mb-4">
            Music Not Found
          </h1>
          <p className="text-sm md:text-base text-muted-foreground mb-6 md:mb-8">
            The music you&apos;re looking for doesn&apos;t exist or has been
            removed.
          </p>
          <Link href="/music">
            <Button>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Music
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
      <div className="w-full py-8 md:py-12">
        <div className="mx-auto max-w-screen-2xl sys-container px-4 md:px-0">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 md:gap-12 mb-8 md:mb-12">
            <div className="lg:col-span-2">
              <div className="aspect-square rounded-lg bg-muted animate-pulse" />
            </div>
            <div className="lg:col-span-3 flex flex-col justify-end">
              <div className="animate-pulse space-y-4">
                <div className="h-4 bg-muted rounded w-16" />
                <div className="h-12 bg-muted rounded w-3/4" />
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
        </div>
      </div>
    </MainLayout>
  );
}

export default function MusicDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: postId } = use(params);
  const wallet = useWallet();
  const router = useRouter();
  const audioRef = useRef<HTMLAudioElement>(null);

  // Post state
  const [post, setPost] = useState<Post | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Music content state
  const [musicContent, setMusicContent] = useState<MusicZipContent | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [contentLoading, setContentLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Player state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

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

  // Cleanup audio URL on unmount
  useEffect(() => {
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  // Load post data
  useEffect(() => {
    async function loadPost() {
      try {
        const loadedPost = await getPost(postId);
        setPost(loadedPost);
        setIsLoading(false);

        if (loadedPost) {
          // Check if post is encrypted
          const encrypted = loadedPost.is_encrypted || (loadedPost.seal_id && loadedPost.seal_id.length > 0);
          setIsEncrypted(encrypted || false);

          // For encrypted posts, check if user can decrypt
          if (encrypted) {
            if (wallet.connected && wallet.address) {
              try {
                const canDecrypt = await checkCanDecrypt(loadedPost.id, wallet.address);
                setCanUserDecrypt(canDecrypt);
              } catch (err) {
                console.error("Failed to check decrypt permission:", err);
              }
            }
          } else {
            // Load public content immediately
            await loadMusicContent(loadedPost.cid);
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
        }
      } catch (err) {
        console.error("Failed to load post:", err);
        setIsLoading(false);
      }
    }
    loadPost();
  }, [postId, wallet.connected, wallet.address]);

  // Load music content from Walrus
  async function loadMusicContent(blobId: string) {
    setContentLoading(true);
    setError(null);

    try {
      const content = await getMusicContent(blobId);
      setMusicContent(content);

      // Create audio blob URL
      const url = createAudioBlobUrl(content.audioData, content.metadata.audioFileType);
      setAudioUrl(url);
    } catch (err) {
      console.error("Failed to load music content:", err);
      setError("Failed to load music content");
    } finally {
      setContentLoading(false);
    }
  }

  // Handle play/pause
  const togglePlay = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  // Audio event handlers
  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percent = x / rect.width;
    audioRef.current.currentTime = percent * duration;
  };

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
      router.push("/music");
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
      // TODO: Implement Seal decryption for music
      // For now, just load content (assuming it's not actually encrypted in demo)
      await loadMusicContent(post.cid);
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
  const metadata = musicContent?.metadata;

  return (
    <MainLayout>
      <div className="w-full py-8 md:py-12">
        <div className="mx-auto max-w-screen-2xl sys-container px-4 md:px-0">
          {/* Album Header */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 md:gap-12 mb-8 md:mb-12">
            {/* Album Cover */}
            <div className="lg:col-span-2">
              <div className="aspect-square rounded-lg overflow-hidden shadow-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20">
                {post.thumbnail ? (
                  <img
                    src={post.thumbnail}
                    alt={post.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Music className="h-24 w-24 text-muted-foreground" />
                  </div>
                )}
              </div>
            </div>

            {/* Album Info */}
            <div className="lg:col-span-3 flex flex-col justify-end">
              <div className="mb-4">
                <p className="text-sm md:text-base text-muted-foreground mb-2">
                  {metadata?.album || "Single"}
                </p>
                <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-4 md:mb-6">
                  {post.title}
                </h1>
                <div className="flex items-center gap-3 mb-4">
                  <Avatar className="h-8 w-8 md:h-10 md:w-10">
                    <AvatarImage
                      src={`https://avatar.vercel.sh/${authorName}`}
                    />
                    <AvatarFallback>{authorName.slice(0, 2)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <Link
                      href={`/u/${post.author}`}
                      className="font-semibold hover:underline"
                    >
                      {metadata?.artist || authorName}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      {metadata?.releaseYear || new Date(post.created_at).getFullYear()}
                      {" • 1 track"}
                      {metadata?.duration && ` • ${formatDuration(metadata.duration)}`}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 flex-wrap">
                {audioUrl && !isEncrypted && (
                  <Button
                    size="lg"
                    className="rounded-full h-14 px-8"
                    onClick={togglePlay}
                  >
                    {isPlaying ? (
                      <Pause className="h-6 w-6 mr-2" />
                    ) : (
                      <Play className="h-6 w-6 mr-2 ml-1" />
                    )}
                    {isPlaying ? "Pause" : "Play"}
                  </Button>
                )}

                {mintConfig && mintConfig.is_active && !mintSuccess && (
                  <Button
                    size="lg"
                    className="rounded-full h-14 px-8 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                    onClick={handleMint}
                    disabled={!wallet.connected || isMinting}
                  >
                    {isMinting ? (
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    ) : (
                      <Sparkles className="h-5 w-5 mr-2" />
                    )}
                    {isMinting ? "Minting..." : "Mint as NFT"}
                  </Button>
                )}

                {mintSuccess && (
                  <Button size="lg" variant="outline" className="rounded-full h-14 px-8 gap-2 text-green-600" disabled>
                    <CheckCircle2 className="h-5 w-5" />
                    Minted
                  </Button>
                )}

                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-full h-14 w-14 p-0"
                >
                  <Heart className="h-5 w-5" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-full h-14 w-14 p-0"
                >
                  <Share2 className="h-5 w-5" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-full h-14 w-14 p-0"
                >
                  <MoreHorizontal className="h-5 w-5" />
                </Button>

                {isAuthor && (
                  <>
                    <Link href={`/music/${postId}/edit`}>
                      <Button
                        size="lg"
                        variant="outline"
                        className="rounded-full h-14 w-14 p-0"
                      >
                        <Pencil className="h-5 w-5" />
                      </Button>
                    </Link>
                    <Button
                      size="lg"
                      variant="outline"
                      className="rounded-full h-14 w-14 p-0 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                      onClick={() => setShowDeleteConfirm(true)}
                      disabled={isDeleting}
                    >
                      <Trash2 className="h-5 w-5" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Delete Confirmation */}
          {showDeleteConfirm && (
            <Card className="mb-6 border-red-500/50 bg-red-500/5">
              <CardContent className="p-4 md:p-6">
                <h3 className="font-semibold text-red-600 dark:text-red-400 mb-2">
                  Delete this music?
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  This will burn the NFT on-chain. Content on Walrus is immutable.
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

          {/* Mint Error */}
          {mintError && (
            <Card className="mb-6 border-red-500/50 bg-red-500/5">
              <CardContent className="p-4">
                <p className="text-sm text-red-600 dark:text-red-400">{mintError}</p>
              </CardContent>
            </Card>
          )}

          {/* Encrypted Content */}
          {isEncrypted && !audioUrl && (
            <Card className="mb-6 border-cyan-500/30 bg-cyan-500/5">
              <CardContent className="p-6 md:p-8 text-center">
                <Lock className="h-12 w-12 mx-auto mb-4 text-cyan-500" />
                <h3 className="font-semibold text-lg mb-2">
                  This music is encrypted
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Only NFT owners can listen to this track.
                  {mintConfig && !canUserDecrypt && (
                    <span className="block mt-2">
                      Mint an edition above to gain access.
                    </span>
                  )}
                </p>

                {decryptError && (
                  <div className="flex items-start gap-2 text-red-600 dark:text-red-400 bg-red-500/10 p-3 rounded-lg text-sm mb-4 text-left">
                    <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                    <span>{decryptError}</span>
                  </div>
                )}

                {wallet.connected ? (
                  canUserDecrypt ? (
                    <Button
                      onClick={handleDecrypt}
                      disabled={isDecrypting}
                      className="w-full max-w-xs"
                    >
                      {isDecrypting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Decrypting...
                        </>
                      ) : (
                        <>
                          <Unlock className="mr-2 h-4 w-4" />
                          Unlock Music
                        </>
                      )}
                    </Button>
                  ) : (
                    <p className="text-sm text-amber-600 dark:text-amber-400">
                      You don&apos;t own an edition of this music yet.
                    </p>
                  )
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Connect your wallet to unlock
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Loading Content */}
          {contentLoading && (
            <div className="py-12 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">Loading music from Walrus...</p>
            </div>
          )}

          {/* Error */}
          {error && (
            <Card className="mb-6 border-red-500/50 bg-red-500/5">
              <CardContent className="p-4">
                <p className="text-red-600 dark:text-red-400">{error}</p>
              </CardContent>
            </Card>
          )}

          {/* Tracks Section */}
          {!isEncrypted && musicContent && (
            <div className="mb-8 md:mb-12">
              <h2 className="text-2xl md:text-3xl font-bold mb-4 md:mb-6">
                Tracks
              </h2>
              <Card className="border-0 shadow-sm overflow-hidden">
                <CardContent className="p-0">
                  {/* Track Row */}
                  <div
                    className={`flex items-center gap-4 px-4 md:px-6 py-4 hover:bg-muted/50 transition-colors cursor-pointer ${isPlaying ? "bg-muted/30" : ""}`}
                    onClick={togglePlay}
                  >
                    {/* Track Number / Playing indicator */}
                    <div className="w-8 text-center flex-shrink-0">
                      {isPlaying ? (
                        <Music className="h-4 w-4 text-primary mx-auto animate-pulse" />
                      ) : (
                        <span className="text-muted-foreground">1</span>
                      )}
                    </div>

                    {/* Track Info */}
                    <div className="flex-1 min-w-0">
                      <p className={`font-medium truncate ${isPlaying ? "text-primary" : ""}`}>
                        {post.title}
                      </p>
                      <p className="text-sm text-muted-foreground truncate">
                        {metadata?.artist || authorName}
                      </p>
                    </div>

                    {/* Duration */}
                    <div className="flex items-center gap-2 text-sm text-muted-foreground flex-shrink-0">
                      <Clock className="h-4 w-4" />
                      <span>{formatDuration(metadata?.duration || duration)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* About Section */}
              <div className="mt-8 md:mt-12">
                <h2 className="text-2xl md:text-3xl font-bold mb-4 md:mb-6">
                  About this album
                </h2>
                <Card className="border-0 shadow-sm">
                  <CardContent className="p-6 md:p-8">
                    {(metadata?.description || post.summary) && (
                      <p className="text-base md:text-lg text-muted-foreground leading-relaxed mb-6">
                        {metadata?.description || post.summary}
                      </p>
                    )}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Released</p>
                        <p className="font-semibold text-lg">
                          {metadata?.releaseYear || new Date(post.created_at).getFullYear()}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Tracks</p>
                        <p className="font-semibold text-lg">1</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Duration</p>
                        <p className="font-semibold text-lg">
                          {formatDuration(metadata?.duration || duration)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Type</p>
                        <p className="font-semibold text-lg">
                          {metadata?.album ? "Album" : "Single"}
                        </p>
                      </div>
                    </div>

                    {/* Tags Section */}
                    {metadata?.tags && metadata.tags.length > 0 && (
                      <div className="mt-6 pt-6 border-t border-border">
                        <div className="flex items-center gap-2 mb-3">
                          <Tag className="h-4 w-4 text-muted-foreground" />
                          <p className="text-sm text-muted-foreground">Tags</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {metadata.tags
                            .filter(tag => !tag.startsWith("album:"))
                            .map((tag, index) => (
                              <span
                                key={index}
                                className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer"
                              >
                                {tag}
                              </span>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* Genre Section */}
                    {metadata?.genre && (
                      <div className="mt-6 pt-6 border-t border-border">
                        <p className="text-sm text-muted-foreground mb-2">Genre</p>
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-secondary text-secondary-foreground">
                          {metadata.genre}
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* Hidden Audio Element */}
          {audioUrl && (
            <audio
              ref={audioRef}
              src={audioUrl}
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onEnded={() => setIsPlaying(false)}
            />
          )}

          {/* Fixed Bottom Player */}
          {audioUrl && !isEncrypted && (
            <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90 border-t border-border z-40">
              {/* Progress Bar at Top */}
              <div
                className="h-1 bg-muted cursor-pointer"
                onClick={handleSeek}
              >
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: duration ? `${(currentTime / duration) * 100}%` : "0%" }}
                />
              </div>

              <div className="mx-auto max-w-screen-2xl px-4 py-3">
                <div className="flex items-center gap-4">
                  {/* Track Info */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 md:w-12 md:h-12 rounded bg-muted flex-shrink-0 overflow-hidden">
                      {post.thumbnail ? (
                        <img
                          src={post.thumbnail}
                          alt={post.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-500/20 to-pink-500/20">
                          <Music className="h-5 w-5 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 hidden sm:block">
                      <p className="font-medium truncate text-sm">
                        {post.title}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {metadata?.artist || authorName}
                      </p>
                    </div>
                  </div>

                  {/* Center Controls */}
                  <div className="flex items-center gap-1 md:gap-2">
                    <Button size="sm" variant="ghost" className="flex-shrink-0 hidden sm:flex">
                      <Heart className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9"
                    >
                      <SkipBack className="h-4 w-4" />
                    </Button>
                    <Button
                      size="default"
                      className="rounded-full h-10 w-10 md:h-12 md:w-12 p-0"
                      onClick={togglePlay}
                    >
                      {isPlaying ? (
                        <Pause className="h-5 w-5" />
                      ) : (
                        <Play className="h-5 w-5 ml-0.5" />
                      )}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9"
                    >
                      <SkipForward className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Time & Volume */}
                  <div className="flex items-center gap-3 flex-1 justify-end">
                    <span className="text-xs text-muted-foreground hidden sm:block">
                      {formatDuration(currentTime)}
                    </span>
                    <div className="hidden lg:flex items-center gap-2">
                      <Volume2 className="h-4 w-4 text-muted-foreground" />
                      <div className="w-20 h-1 bg-muted rounded-full overflow-hidden">
                        <div className="w-2/3 h-full bg-foreground"></div>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatDuration(duration)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Spacer for fixed player */}
          {audioUrl && !isEncrypted && <div className="h-20"></div>}
        </div>
      </div>
    </MainLayout>
  );
}
