"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useWallet } from "@suiet/wallet-kit";
import { useState, useEffect, useCallback, use, useRef } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Loader2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowLeft,
  Sparkles,
  Lock,
  Unlock,
  Save,
  X,
  Image as ImageIcon,
  Database,
} from "lucide-react";
import {
  getPost,
  getPostContent,
  updatePost,
  isOnChainMode,
  type Post,
  type PublishStep,
} from "@/lib/posts";
import { Progress } from "@/components/ui/progress";
import { isWalrusBlobId } from "@/lib/sui";
import { Switch } from "@/components/ui/switch";
import { Block } from "@blocknote/core";

// Dynamic import BlockNote editor with SSR disabled
const BlockNoteEditor = dynamic(
  () =>
    import("@/components/editor/BlockNoteEditor").then(
      (mod) => mod.BlockNoteEditor
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-[300px] flex items-center justify-center bg-muted/20 rounded-lg">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    ),
  }
);

const EXPECTED_NETWORK = process.env.NEXT_PUBLIC_SUI_NETWORK || "testnet";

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

function NotAuthorized() {
  return (
    <MainLayout>
      <div className="w-full px-4 md:px-8 py-8 md:py-12">
        <div className="mx-auto max-w-3xl text-center">
          <AlertTriangle className="h-12 w-12 mx-auto text-amber-500 mb-4" />
          <h1 className="text-2xl md:text-4xl font-bold mb-3 md:mb-4">
            Not Authorized
          </h1>
          <p className="text-sm md:text-base text-muted-foreground mb-6 md:mb-8">
            Only the author can edit this post.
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
      <div className="w-full px-4 md:px-8 py-8 md:py-12">
        <div className="mx-auto max-w-4xl">
          <div className="animate-pulse space-y-4 md:space-y-6">
            <div className="h-4 bg-muted rounded w-24" />
            <div className="h-8 md:h-10 bg-muted rounded w-3/4" />
            <div className="h-[300px] bg-muted rounded" />
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

export default function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const wallet = useWallet();
  const router = useRouter();

  const [post, setPost] = useState<Post | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthor, setIsAuthor] = useState(false);

  // Form state
  const [title, setTitle] = useState("");
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [initialBlocks, setInitialBlocks] = useState<Block[]>([]);
  const [thumbnail, setThumbnail] = useState("");
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  const [summary, setSummary] = useState("");

  // Options
  const [isEncrypted, setIsEncrypted] = useState(false);

  // Submit state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });

  // Publishing progress state
  const [publishProgress, setPublishProgress] = useState<PublishStep | null>(
    null
  );
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Smooth progress animation
  useEffect(() => {
    if (!publishProgress) {
      setAnimatedProgress(0);
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
      return;
    }

    // Target progress based on step (weighted differently for longer steps)
    const stepTargets: Record<number, number> = {
      1: 10, // Preparing content - fast
      2: 20, // Compressing - fast
      3: 35, // Encrypting - medium
      4: 55, // Uploading to Walrus - medium-slow
      5: 85, // Minting NFT (wallet interaction) - slow, most time spent here
      6: 100, // Done
    };

    const targetProgress = stepTargets[publishProgress.step] || 0;

    // Clear previous interval
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }

    // Animate progress smoothly towards target
    progressIntervalRef.current = setInterval(() => {
      setAnimatedProgress((prev) => {
        if (prev >= targetProgress) {
          return prev;
        }
        // Slow increment for smoother animation
        const increment = publishProgress.step === 5 ? 0.3 : 0.8; // Slower during wallet step
        return Math.min(prev + increment, targetProgress);
      });
    }, 50);

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, [publishProgress]);

  // Load post data
  useEffect(() => {
    async function loadPost() {
      try {
        const loadedPost = await getPost(resolvedParams.id);
        setPost(loadedPost);

        if (loadedPost) {
          // Check if current user is the author
          if (
            wallet.connected &&
            wallet.address?.toLowerCase() === loadedPost.author.toLowerCase()
          ) {
            setIsAuthor(true);

            // Set initial form values from on-chain data
            setTitle(loadedPost.title);
            setIsEncrypted(loadedPost.is_encrypted || false);

            // Load thumbnail and summary from on-chain post data
            if (loadedPost.thumbnail) {
              setThumbnail(loadedPost.thumbnail);
              setThumbnailPreview(loadedPost.thumbnail);
            }
            if (loadedPost.summary) {
              setSummary(loadedPost.summary);
            }

            // Load content if it's a Walrus post (not legacy IPFS)
            if (isWalrusBlobId(loadedPost.cid)) {
              try {
                // For public posts, load content
                if (!loadedPost.is_encrypted) {
                  const zipContent = await getPostContent(loadedPost.cid);
                  setBlocks(zipContent.blocks);
                  setInitialBlocks(zipContent.blocks);
                }
              } catch (err) {
                console.error("Failed to load content:", err);
              }
            }
          }
        }

        setIsLoading(false);
      } catch (err) {
        console.error("Failed to load post:", err);
        setIsLoading(false);
      }
    }

    if (wallet.connected) {
      loadPost();
    } else {
      setIsLoading(false);
    }
  }, [resolvedParams.id, wallet.connected, wallet.address]);

  const handleBlocksChange = useCallback((newBlocks: Block[]) => {
    setBlocks(newBlocks);
  }, []);

  const handleThumbnailUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setStatus({ type: "error", message: "Please select an image file" });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setStatus({ type: "error", message: "Image must be less than 5MB" });
      return;
    }

    setIsUploadingThumbnail(true);
    setStatus({ type: null, message: "" });

    try {
      // Show preview immediately
      const reader = new FileReader();
      reader.onload = (event) => {
        setThumbnailPreview(event.target?.result as string);
      };
      reader.readAsDataURL(file);

      // Upload to Walrus
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/walrus/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to upload thumbnail");
      }

      const data = await response.json();
      const blobId = data.blobId;

      // Set the Walrus URL as thumbnail
      const aggregatorUrl =
        process.env.NEXT_PUBLIC_WALRUS_AGGREGATOR_URL ||
        "https://aggregator.walrus-testnet.walrus.space";
      setThumbnail(`${aggregatorUrl}/v1/blobs/${blobId}`);
    } catch (error) {
      console.error("Thumbnail upload failed:", error);
      setStatus({ type: "error", message: "Failed to upload thumbnail" });
      setThumbnailPreview(null);
    } finally {
      setIsUploadingThumbnail(false);
    }
  };

  const removeThumbnail = () => {
    setThumbnail("");
    setThumbnailPreview(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!wallet.connected || !wallet.account?.address || !post) {
      setStatus({
        type: "error",
        message: "Please connect your wallet first",
      });
      return;
    }

    if (!title.trim()) {
      setStatus({ type: "error", message: "Title is required" });
      return;
    }

    // Check if there's actual content (not just empty paragraphs)
    const hasContent = blocks.some((block) => {
      if (block.type === "paragraph") {
        return block.content && block.content.length > 0;
      }
      return true; // Non-paragraph blocks count as content
    });

    if (!hasContent) {
      setStatus({ type: "error", message: "Content is required" });
      return;
    }

    setIsSubmitting(true);
    setStatus({ type: null, message: "" });
    setPublishProgress(null);

    try {
      // Progress callback
      const handleProgress = (step: PublishStep) => {
        setPublishProgress(step);
      };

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

      // Update existing post
      const updatedPost = await updatePost(
        post.id,
        {
          title: title.trim(),
          blocks,
          author: wallet.account.address,
          isEncrypted,
          thumbnail: thumbnail.trim() || undefined,
          summary: summary.trim() || undefined,
        },
        signAndExecute,
        handleProgress
      );

      setStatus({
        type: "success",
        message: "Post updated successfully!",
      });

      // Redirect to the updated post
      setTimeout(() => {
        router.push(`/blogs/${post.id}`);
      }, 2000);
    } catch (error) {
      console.error("Update error:", error);

      let errorMessage = "Failed to update post";
      if (error instanceof Error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("rejected")) {
          errorMessage = "Transaction rejected by wallet";
        } else if (msg.includes("insufficient")) {
          errorMessage = "Insufficient balance for gas fees";
        } else {
          errorMessage = error.message;
        }
      }

      setStatus({
        type: "error",
        message: errorMessage,
      });
      setPublishProgress(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <LoadingState />;
  }

  if (!post) {
    return <NotFound />;
  }

  if (!wallet.connected) {
    return (
      <MainLayout>
        <div className="w-full px-4 md:px-8 py-8 md:py-12">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-2xl font-bold mb-4">Connect Wallet</h1>
            <p className="text-muted-foreground">
              Please connect your wallet to edit this post.
            </p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!isAuthor) {
    return <NotAuthorized />;
  }

  return (
    <MainLayout>
      <div className="w-full px-4 md:px-8 py-6 md:py-12 pb-8">
        <div className="mx-auto max-w-4xl">
          {/* Back button */}
          <Link
            href={`/post/${post.id}`}
            className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-6"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Post
          </Link>

          <div className="mb-6 md:mb-8">
            <h1 className="text-2xl md:text-4xl font-bold mb-1 md:mb-2">
              Edit Post
            </h1>
            <p className="text-sm md:text-base text-muted-foreground">
              Update your post content
            </p>
          </div>

          {/* Warning about immutable storage */}
          <Card className="mb-6 border-amber-500/50 bg-amber-500/10">
            <CardContent className="py-4 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-amber-600 dark:text-amber-400">
                  Note about editing
                </p>
                <p className="text-amber-600/80 dark:text-amber-400/80 mt-1">
                  Content on Walrus is immutable. Editing creates a new post
                  with updated content. You can choose to delete the old post
                  after saving.
                </p>
              </div>
            </CardContent>
          </Card>

          <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
            {/* Title & Content Section */}
            <Card>
              <CardHeader className="p-4 md:p-6">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base md:text-lg">
                    Edit Your Post
                  </CardTitle>
                  <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Database className="h-3 w-3" />
                    Stored on Walrus
                  </span>
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-0 md:p-6 md:pt-0 space-y-4">
                {/* Title */}
                <div className="space-y-2">
                  <Label htmlFor="title" className="text-sm font-medium">
                    Title
                  </Label>
                  <Input
                    id="title"
                    placeholder="Enter your post title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    disabled={isSubmitting}
                    maxLength={200}
                    className="text-lg font-medium"
                  />
                </div>

                {/* Content Editor */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Content</Label>
                  <div className="overflow-hidden ml-[-52px] mr-[-52px]">
                    <BlockNoteEditor
                      onChange={handleBlocksChange}
                      editable={!isSubmitting}
                      initialContent={initialBlocks}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Metadata Section */}
            <Card>
              <CardHeader className="p-4 md:p-6">
                <CardTitle className="text-base md:text-lg">
                  Preview & Metadata
                </CardTitle>
                <CardDescription className="text-xs md:text-sm">
                  Customize how your post appears in feeds and social media
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-0 md:p-6 md:pt-0 space-y-4">
                {/* Thumbnail */}
                <div className="space-y-2">
                  <Label htmlFor="thumbnail" className="text-sm">
                    Thumbnail Image
                  </Label>
                  {thumbnailPreview ? (
                    <div className="relative">
                      <img
                        src={thumbnailPreview}
                        alt="Thumbnail preview"
                        className="w-full h-48 object-cover rounded-lg border"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 h-8 w-8"
                        onClick={removeThumbnail}
                        disabled={isSubmitting || isUploadingThumbnail}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      {isUploadingThumbnail && (
                        <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                          <Loader2 className="h-6 w-6 animate-spin text-white" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <label
                      htmlFor="thumbnail-upload"
                      className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors ${
                        isSubmitting || isUploadingThumbnail
                          ? "opacity-50 cursor-not-allowed"
                          : ""
                      }`}
                    >
                      <div className="flex flex-col items-center justify-center py-4">
                        {isUploadingThumbnail ? (
                          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mb-2" />
                        ) : (
                          <ImageIcon className="h-8 w-8 text-muted-foreground mb-2" />
                        )}
                        <p className="text-sm text-muted-foreground">
                          {isUploadingThumbnail
                            ? "Uploading..."
                            : "Click to upload thumbnail"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          PNG, JPG, GIF up to 5MB
                        </p>
                      </div>
                      <input
                        id="thumbnail-upload"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleThumbnailUpload}
                        disabled={isSubmitting || isUploadingThumbnail}
                      />
                    </label>
                  )}
                </div>

                {/* Summary */}
                <div className="space-y-2">
                  <Label htmlFor="summary" className="text-sm">
                    Summary
                  </Label>
                  <Textarea
                    id="summary"
                    placeholder="Brief description of your post"
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    disabled={isSubmitting}
                    maxLength={200}
                    rows={3}
                    className="text-sm resize-none"
                  />
                  <p className="text-xs text-muted-foreground">
                    {summary.length}/200 characters
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Publishing Options */}
            {isOnChainMode() && (
              <Card>
                <CardHeader className="p-4 md:p-6">
                  <CardTitle className="text-base md:text-lg">
                    Publishing Options
                  </CardTitle>
                  <CardDescription className="text-xs md:text-sm">
                    Configure encryption and collectible settings
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4 pt-0 md:p-6 md:pt-0 space-y-4">
                  {/* Encryption Toggle */}
                  <div
                    className={`p-4 rounded-lg border-2 transition-colors cursor-pointer hover:bg-muted/30 ${
                      isEncrypted
                        ? "border-cyan-500/50 bg-cyan-500/5"
                        : "border-border bg-muted/20"
                    }`}
                    onClick={() =>
                      !isSubmitting && setIsEncrypted(!isEncrypted)
                    }
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {isEncrypted ? (
                          <Lock className="h-5 w-5 text-cyan-500" />
                        ) : (
                          <Unlock className="h-5 w-5 text-muted-foreground" />
                        )}
                        <div>
                          <div className="text-sm font-medium cursor-pointer">
                            Encrypt Content
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {isEncrypted
                              ? "Only NFT holders can decrypt"
                              : "Make content NFT-gated"}
                          </p>
                        </div>
                      </div>
                      <div onClick={(e) => e.stopPropagation()}>
                        <Switch
                          id="encrypted"
                          checked={isEncrypted}
                          onCheckedChange={setIsEncrypted}
                          disabled={isSubmitting}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {status.type && (
              <Card
                className={
                  status.type === "success"
                    ? "border-green-500/50 bg-green-500/10"
                    : "border-red-500/50 bg-red-500/10"
                }
              >
                <CardContent className="py-3">
                  <div className="flex items-start gap-2">
                    {status.type === "success" ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
                    )}
                    <p
                      className={`text-sm break-all ${
                        status.type === "success"
                          ? "text-green-600 dark:text-green-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {status.message}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Saving Progress Bar */}
            {isSubmitting && publishProgress && (
              <div className="w-full space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Saving Changes</span>
                  <span className="text-muted-foreground">
                    {Math.round(animatedProgress)}%
                  </span>
                </div>
                <Progress value={animatedProgress} className="w-full" />
                <div className="text-xs text-muted-foreground">
                  {publishProgress.step === 5 && animatedProgress < 85
                    ? "Waiting for wallet confirmation..."
                    : `${publishProgress.label}...`}
                </div>
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-11 md:h-12 text-base"
              disabled={!wallet.connected || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {publishProgress ? publishProgress.label : "Saving..."}
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save Changes
                </>
              )}
            </Button>
          </form>
        </div>
      </div>
    </MainLayout>
  );
}
