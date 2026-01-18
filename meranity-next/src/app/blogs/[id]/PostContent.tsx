"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  getPost,
  getPostContent,
  getLegacyPostContent,
  getPostMintConfig,
  mintEdition,
  deletePost,
  formatMistToSui,
  isOnChainMode,
  checkCanDecrypt,
  type Post,
  type MintConfig,
} from "@/lib/posts";
import { isWalrusBlobId } from "@/lib/sui";
import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  Clock,
  Loader2,
  Sparkles,
  CheckCircle2,
  Trash2,
  Lock,
  Unlock,
  AlertTriangle,
  Pencil,
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { useWallet } from "@suiet/wallet-kit";
import { Block } from "@blocknote/core";
import {
  getNFTGatePolicy,
  hasGateNFT,
  mintGateNFTTx,
  formatMistToSui as formatGateMistToSui,
  type NFTGatePolicy,
} from "@/lib/access-gates";

// Dynamic import BlockNote viewer with SSR disabled (uses browser APIs)
const BlockNoteViewer = dynamic(
  () =>
    import("@/components/editor/BlockNoteViewer").then(
      (mod) => mod.BlockNoteViewer,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-[200px] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    ),
  },
);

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

function NotFound() {
  return (
    <MainLayout>
      <div className="w-full px-4 md:px-8 py-8 md:py-12">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-2xl md:text-4xl font-bold mb-3 md:mb-4">
            Post Not Found
          </h1>
          <p className="text-sm md:text-base text-muted-foreground mb-6 md:mb-8">
            The post you&apos;re looking for doesn&apos;t exist or has been
            removed.
          </p>
          <Link href="/blogs">
            <Button>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Blogs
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
      <div className="w-full">
        {/* Hero skeleton */}
        <div className="w-full h-[300px] md:h-[500px] bg-muted animate-pulse" />
        <div className="mx-auto max-w-4xl px-4 md:px-8 py-8 md:py-12">
          <div className="animate-pulse space-y-4 md:space-y-6">
            <div className="h-6 bg-muted rounded w-20" />
            <div className="h-10 md:h-14 bg-muted rounded w-3/4" />
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 bg-muted rounded-full" />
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

interface PostContentProps {
  postId: string;
}

export default function PostContent({ postId }: PostContentProps) {
  const wallet = useWallet();
  const router = useRouter();
  const [post, setPost] = useState<Post | null>(null);

  // Content states - support both new (BlockNote) and legacy (markdown) formats
  const [blocks, setBlocks] = useState<Block[] | null>(null);
  const [legacyContent, setLegacyContent] = useState<string | null>(null);
  const [isLegacyPost, setIsLegacyPost] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [contentLoading, setContentLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  // NFT Gate Policy state
  const [gatePolicy, setGatePolicy] = useState<NFTGatePolicy | null>(null);
  const [hasGate, setHasGate] = useState(false);
  const [isMintingGate, setIsMintingGate] = useState(false);
  const [gateSuccess, setGateSuccess] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);

  // Delete state
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    async function loadPost() {
      try {
        const loadedPost = await getPost(postId);
        console.log("Loaded post:", loadedPost);
        setPost(loadedPost);
        setIsLoading(false);

        if (loadedPost) {
          // Check if post is encrypted
          const encrypted =
            loadedPost.is_encrypted ||
            (loadedPost.seal_id && loadedPost.seal_id.length > 0);
          setIsEncrypted(encrypted || false);

          // Check if this is a legacy IPFS post or new Walrus post
          const isWalrus = isWalrusBlobId(loadedPost.cid);
          setIsLegacyPost(!isWalrus);

          // For encrypted posts, don't load content yet - wait for decrypt action
          if (encrypted) {
            // Check if user can decrypt (owns the NFT)
            if (wallet.connected && wallet.address) {
              try {
                const canDecrypt = await checkCanDecrypt(
                  loadedPost.id,
                  wallet.address,
                );
                setCanUserDecrypt(canDecrypt);
              } catch (err) {
                console.error("Failed to check decrypt permission:", err);
              }
            }
          } else {
            // Load public content immediately
            await loadContent(loadedPost, !isWalrus);
          }

          // Check if post is collectible (has mint config)
          if (isOnChainMode()) {
            try {
              const config = await getPostMintConfig(postId);
              setMintConfig(config);
            } catch (err) {
              console.error("Failed to load mint config:", err);
            }
          }

          // Check for NFT Gate Policy from access_policies
          if (isOnChainMode() && loadedPost.access_policies) {
            // Find NFT_GATE policy (policy_type = 2)
            const gatePolicy = loadedPost.access_policies.find(
              (policy) => policy.policy_type === 2,
            );
            console.log("Gate policy:", gatePolicy);
            if (gatePolicy) {
              const policyId = gatePolicy.policy_object;
              try {
                const policy = await getNFTGatePolicy(policyId);
                setGatePolicy(policy);

                // Check if user already owns a gate NFT
                if (wallet.connected && wallet.address && policy) {
                  const hasNFT = await hasGateNFT(wallet.address, policyId);
                  setHasGate(hasNFT);
                }
              } catch (err) {
                console.error("Failed to load gate policy:", err);
              }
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

  // Load content function
  async function loadContent(postData: Post, legacy: boolean) {
    setContentLoading(true);
    setError(null);

    try {
      if (legacy) {
        // Legacy IPFS post - fetch markdown content
        const data = await getLegacyPostContent(postData.cid);
        setLegacyContent(data.content);
      } else {
        // New Walrus post - fetch BlockNote content
        // For public posts, no auth needed
        const zipContent = await getPostContent(postData.cid);
        setBlocks(zipContent.blocks);
      }
    } catch (err) {
      console.error("Failed to load content:", err);
      const errorMessage = err instanceof Error ? err.message : "";

      // Check if it's a music/video content type error and redirect
      if (errorMessage.startsWith("CONTENT_TYPE_MUSIC:")) {
        router.push(`/music/${postId}`);
        return;
      }
      if (errorMessage.startsWith("CONTENT_TYPE_VIDEO:")) {
        router.push(`/videos/${postId}`);
        return;
      }

      setError(
        legacy
          ? "Failed to load content from IPFS"
          : "Failed to load content from Walrus",
      );
    } finally {
      setContentLoading(false);
    }
  }

  // Handle decryption
  const handleDecrypt = async () => {
    if (!wallet.connected || !post || !wallet.address) return;

    setIsDecrypting(true);
    setDecryptError(null);

    try {
      // Create signPersonalMessage function for Seal
      const signPersonalMessage = async (params: { message: Uint8Array }) => {
        const result = await wallet.signPersonalMessage({
          message: params.message,
        });
        return { signature: result.signature };
      };

      // Fetch and decrypt content
      const zipContent = await getPostContent(
        post.cid,
        post.seal_id,
        wallet.address,
        signPersonalMessage,
      );

      setBlocks(zipContent.blocks);
      setIsEncrypted(false); // Mark as decrypted for this session
    } catch (err) {
      console.error("Decryption error:", err);
      const errorMessage =
        err instanceof Error ? err.message : "Failed to decrypt";
      if (
        errorMessage.includes("not authorized") ||
        errorMessage.includes("permission")
      ) {
        setDecryptError(
          "You don't have permission to decrypt this post. Only NFT owners can access it.",
        );
      } else {
        setDecryptError(errorMessage);
      }
    } finally {
      setIsDecrypting(false);
    }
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

      // Refresh mint config to get updated edition count
      const updatedConfig = await getPostMintConfig(postId);
      setMintConfig(updatedConfig);

      // After minting, user should be able to decrypt
      setCanUserDecrypt(true);
    } catch (err) {
      console.error("Mint error:", err);
      setMintError(err instanceof Error ? err.message : "Failed to mint");
    } finally {
      setIsMinting(false);
    }
  };

  // Handle gate NFT minting
  const handleMintGate = async () => {
    if (!wallet.connected || !gatePolicy) return;

    setIsMintingGate(true);
    setGateError(null);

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

      const gateTx = mintGateNFTTx(gatePolicy.id, gatePolicy.mint_price);
      await signAndExecute({ transaction: gateTx });
      setGateSuccess(true);
      setHasGate(true);

      // After minting gate NFT, user can access gated content
      if (wallet.address) {
        const hasAccess = await hasGateNFT(wallet.address, gatePolicy.id);
        setHasGate(hasAccess);
      }
    } catch (err) {
      console.error("Gate mint error:", err);
      setGateError(
        err instanceof Error ? err.message : "Failed to mint gate pass",
      );
    } finally {
      setIsMintingGate(false);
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

      // Redirect to blogs after successful delete
      router.push("/blogs");
    } catch (err) {
      console.error("Delete error:", err);
      setError(err instanceof Error ? err.message : "Failed to delete post");
      setShowDeleteConfirm(false);
    } finally {
      setIsDeleting(false);
    }
  };

  // Check if current user is the author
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

  return (
    <MainLayout>
      <article className="w-full">
        {/* Hero Image */}
        <div className="w-full h-[300px] md:h-[500px] relative overflow-hidden">
          {post.thumbnail ? (
            <img
              src={post.thumbnail}
              alt={post.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                // Show gradient fallback if image fails
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
        </div>

        {/* Article Content */}
        <div className="mx-auto max-w-4xl px-4 md:px-8 py-8 md:py-12">
          {/* Category Badge */}
          <div className="mb-4 flex items-center gap-2">
            <span className="inline-block px-3 py-1 text-xs font-medium rounded-full bg-blue-500/10 text-blue-600">
              {isLegacyPost ? "IPFS" : "Walrus"}
            </span>
            {post.is_encrypted && (
              <span className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-full bg-cyan-500/10 text-cyan-600">
                <Lock className="h-3 w-3" />
                Encrypted
              </span>
            )}
          </div>

          {/* Title */}
          <h1 className="text-3xl md:text-5xl font-bold mb-6 leading-tight">
            {post.title}
          </h1>

          {/* Author Info */}
          <div className="flex items-center justify-between flex-wrap gap-4 mb-8">
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                <AvatarImage src={`https://avatar.vercel.sh/${authorName}`} />
                <AvatarFallback>{authorName.slice(0, 2)}</AvatarFallback>
              </Avatar>
              <div>
                <Link
                  href={`/u/${post.author}`}
                  className="font-semibold hover:underline"
                >
                  {authorName}
                </Link>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>{formatDate(post.created_at)}</span>
                  <span>•</span>
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    <span>5 min read</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              {mintConfig && mintConfig.is_active && !mintSuccess && (
                <Button
                  size="sm"
                  className="gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                  onClick={handleMint}
                  disabled={!wallet.connected || isMinting}
                >
                  {isMinting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span>{isMinting ? "Minting..." : "Mint as NFT"}</span>
                </Button>
              )}
              {mintSuccess && (
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-2 text-green-600"
                  disabled
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Minted</span>
                </Button>
              )}
              <Button size="sm" variant="outline" className="gap-2">
                <Heart className="h-4 w-4" />
                <span className="hidden sm:inline">Like</span>
              </Button>
              <Button size="sm" variant="outline" className="gap-2">
                <MessageCircle className="h-4 w-4" />
                <span className="hidden sm:inline">Comment</span>
              </Button>
              <Button size="sm" variant="outline" className="gap-2">
                <Bookmark className="h-4 w-4" />
                <span className="hidden sm:inline">Save</span>
              </Button>
              <Button size="sm" variant="outline">
                <Share2 className="h-4 w-4" />
              </Button>
              {isAuthor && (
                <>
                  <Link href={`/blogs/${post.id}/edit`}>
                    <Button variant="outline" size="sm">
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-red-500 hover:text-red-600 hover:bg-red-500/10"
                    onClick={() => setShowDeleteConfirm(true)}
                    disabled={isDeleting}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
          </div>

          <Separator className="mb-8" />

          {/* Summary Section */}
          {post.summary && (
            <p className="text-base md:text-lg leading-relaxed text-muted-foreground mb-10">
              {post.summary}
            </p>
          )}

          {/* Delete Confirmation Dialog */}
          {showDeleteConfirm && (
            <Card className="mb-6 border-red-500/50 bg-red-500/5">
              <CardContent className="p-4 md:p-6">
                <h3 className="font-semibold text-red-600 dark:text-red-400 mb-2">
                  Delete this post?
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  This will burn the NFT on-chain. Note: Content stored on
                  Walrus is immutable and cannot be deleted.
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
                <p className="text-sm text-red-600 dark:text-red-400">
                  {mintError}
                </p>
              </CardContent>
            </Card>
          )}

          {/* NFT Gate Policy - Access Pass Minting */}
          {gatePolicy && gatePolicy.is_active && !hasGate && !gateSuccess && (
            <Card className="mb-6 border-green-500/30 bg-green-500/5">
              <CardContent className="p-6 md:p-8">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <ShieldCheck className="h-10 w-10 text-green-500" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg mb-2">
                      Access Pass Required
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      This content requires an access pass NFT. Mint one to
                      unlock access.
                    </p>
                    <div className="flex items-center gap-4 mb-4">
                      <div>
                        <p className="text-xs text-muted-foreground">Price</p>
                        <p className="text-lg font-semibold">
                          {formatGateMistToSui(gatePolicy.mint_price)} SUI
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Total Minted
                        </p>
                        <p className="text-lg font-semibold">
                          {gatePolicy.total_minted}
                        </p>
                      </div>
                    </div>
                    {gateError && (
                      <div className="flex items-start gap-2 text-red-600 dark:text-red-400 bg-red-500/10 p-3 rounded-lg text-sm mb-4">
                        <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                        <span>{gateError}</span>
                      </div>
                    )}
                    <Button
                      onClick={handleMintGate}
                      disabled={!wallet.connected || isMintingGate}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {isMintingGate ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Minting Access Pass...
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="mr-2 h-4 w-4" />
                          Mint Access Pass
                        </>
                      )}
                    </Button>
                    {!wallet.connected && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Connect your wallet to mint
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Gate NFT Owned - Show Access Pass Status with Decrypt Action */}
          {gatePolicy && hasGate && !gateSuccess && isEncrypted && !blocks && (
            <Card className="mb-6 border-green-500/50 bg-gradient-to-br from-green-500/10 to-green-500/5">
              <CardContent className="p-6 md:p-8">
                <div className="flex items-start gap-4 mb-4">
                  <div className="flex-shrink-0 w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center">
                    <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg text-green-600 dark:text-green-400 mb-2">
                      Access Pass Verified
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      You own an access pass NFT for this content. Click the
                      button below to decrypt and view the encrypted content.
                    </p>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground mb-4">
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-500/10">
                        <ShieldCheck className="h-3.5 w-3.5 text-green-500" />
                        <span className="font-medium">Verified Holder</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-muted-foreground">
                          Total Minted:
                        </span>
                        <span className="font-semibold">
                          {gatePolicy.total_minted}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {decryptError && (
                  <div className="flex items-start gap-2 text-red-600 dark:text-red-400 bg-red-500/10 p-3 rounded-lg text-sm mb-4">
                    <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                    <span>{decryptError}</span>
                  </div>
                )}

                <Button
                  onClick={handleDecrypt}
                  disabled={isDecrypting}
                  className="w-full bg-green-600 hover:bg-green-700"
                  size="lg"
                >
                  {isDecrypting ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Decrypting Content...
                    </>
                  ) : (
                    <>
                      <Unlock className="mr-2 h-5 w-5" />
                      Decrypt Content
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Gate Success */}
          {gateSuccess && (
            <Card className="mb-6 border-green-500/50 bg-green-500/10">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                  <p className="text-sm text-green-600 dark:text-green-400">
                    Access pass minted successfully! You can now decrypt this
                    content.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Encrypted Content - Requires Decryption (shown when no Gate NFT) */}
          {isEncrypted && !blocks && !hasGate && (
            <Card className="mb-6 border-cyan-500/30 bg-cyan-500/5">
              <CardContent className="p-6 md:p-8 text-center">
                <Lock className="h-12 w-12 mx-auto mb-4 text-cyan-500" />
                <h3 className="font-semibold text-lg mb-2">
                  This post is encrypted
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Only NFT owners can decrypt and read this content.
                  {gatePolicy && (
                    <span className="block mt-2 font-medium">
                      Mint an Access Pass above to gain access.
                    </span>
                  )}
                  {mintConfig && !canUserDecrypt && !gatePolicy && (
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
                          Decrypt Content
                        </>
                      )}
                    </Button>
                  ) : (
                    <p className="text-sm text-amber-600 dark:text-amber-400">
                      You don&apos;t own the required NFT yet.
                    </p>
                  )
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Connect your wallet to decrypt
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Post content */}
          <div className="prose prose-lg dark:prose-invert max-w-none">
            {contentLoading ? (
              <div className="py-10 md:py-12 text-center">
                <Loader2 className="h-6 w-6 md:h-8 md:w-8 animate-spin mx-auto mb-3 md:mb-4 text-muted-foreground" />
                <p className="text-sm md:text-base text-muted-foreground">
                  Loading content from {isLegacyPost ? "IPFS" : "Walrus"}...
                </p>
              </div>
            ) : error ? (
              <Card className="border-red-500/50 bg-red-500/10">
                <CardContent className="py-4 md:py-6">
                  <p className="text-sm md:text-base text-red-600 dark:text-red-400">
                    {error}
                  </p>
                </CardContent>
              </Card>
            ) : blocks ? (
              // New Walrus/BlockNote content
              <BlockNoteViewer content={blocks} />
            ) : legacyContent ? (
              // Legacy IPFS/Markdown content
              <div className="[&_h1]:text-2xl [&_h1]:md:text-3xl [&_h1]:font-bold [&_h1]:mt-6 [&_h1]:md:mt-8 [&_h1]:mb-3 [&_h1]:md:mb-4 [&_h2]:text-xl [&_h2]:md:text-2xl [&_h2]:font-semibold [&_h2]:mt-5 [&_h2]:md:mt-6 [&_h2]:mb-2 [&_h2]:md:mb-3 [&_h3]:text-lg [&_h3]:md:text-xl [&_h3]:font-medium [&_h3]:mt-4 [&_h3]:mb-2 [&_p]:mb-3 [&_p]:md:mb-4 [&_p]:text-base [&_p]:md:text-lg [&_p]:leading-relaxed [&_p]:text-muted-foreground [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:md:pl-6 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:md:pl-6 [&_li]:mb-1.5 [&_li]:md:mb-2 [&_li]:text-base [&_li]:md:text-lg [&_code]:bg-muted [&_code]:px-1 [&_code]:md:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-xs [&_code]:md:text-sm [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:md:p-4 [&_pre]:rounded-lg [&_pre]:overflow-x-auto [&_pre]:text-xs [&_pre]:md:text-sm [&_blockquote]:border-l-4 [&_blockquote]:border-muted-foreground/30 [&_blockquote]:pl-3 [&_blockquote]:md:pl-4 [&_blockquote]:italic [&_blockquote]:text-base [&_blockquote]:md:text-lg [&_a]:text-primary [&_a]:underline">
                <ReactMarkdown>{legacyContent}</ReactMarkdown>
              </div>
            ) : null}
          </div>

          <Separator className="my-12" />

          {/* Author Bio */}
          <div className="flex items-start gap-4 p-6 rounded-lg bg-muted/50">
            <Avatar className="h-16 w-16">
              <AvatarImage src={`https://avatar.vercel.sh/${authorName}`} />
              <AvatarFallback>{authorName.slice(0, 2)}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h3 className="font-semibold text-lg mb-2">About {authorName}</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Content creator on Meranity - a decentralized publishing
                platform on Sui blockchain.
              </p>
              <Link href={`/u/${post.author}`}>
                <Button size="sm" variant="outline">
                  View Profile
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </article>
    </MainLayout>
  );
}
