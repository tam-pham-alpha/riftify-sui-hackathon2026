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
import { useState, useEffect, useRef, use } from "react";
import { useRouter } from "next/navigation";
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
  Video,
  Upload,
  FileVideo,
} from "lucide-react";
import {
  getPost,
  deletePost,
  isOnChainMode,
  type Post,
} from "@/lib/posts";
import {
  getVideoContent,
  createVideo,
  type VideoZipContent,
  type VideoPublishStep,
} from "@/lib/video";
import { Progress } from "@/components/ui/progress";
import { isWalrusBlobId } from "@/lib/sui";
import { Switch } from "@/components/ui/switch";

function NotFound() {
  return (
    <MainLayout>
      <div className="w-full px-4 md:px-8 py-8 md:py-12">
        <div className="mx-auto max-w-3xl text-center">
          <Video className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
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
            Only the author can edit this video.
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

export default function EditVideoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const wallet = useWallet();
  const router = useRouter();

  const [post, setPost] = useState<Post | null>(null);
  const [videoContent, setVideoContent] = useState<VideoZipContent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthor, setIsAuthor] = useState(false);

  // Form state
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState("");
  const [description, setDescription] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  const [summary, setSummary] = useState("");

  // Video file state
  const [newVideoFile, setNewVideoFile] = useState<File | null>(null);
  const [videoDuration, setVideoDuration] = useState<number | undefined>();

  // Options
  const [isEncrypted, setIsEncrypted] = useState(false);
  const [isCollectible, setIsCollectible] = useState(false);
  const [mintPrice, setMintPrice] = useState("0.1");
  const [maxEditions, setMaxEditions] = useState("100");
  const [deleteOldPost, setDeleteOldPost] = useState(true);

  // Submit state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });

  // Publishing progress state
  const [publishProgress, setPublishProgress] = useState<VideoPublishStep | null>(null);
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

    const stepTargets: Record<number, number> = {
      1: 10,
      2: 20,
      3: 35,
      4: 55,
      5: 85,
      6: 100,
    };

    const targetProgress = stepTargets[publishProgress.step] || 0;

    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }

    progressIntervalRef.current = setInterval(() => {
      setAnimatedProgress((prev) => {
        if (prev >= targetProgress) {
          return prev;
        }
        const increment = publishProgress.step === 5 ? 0.3 : 0.8;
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
          if (
            wallet.connected &&
            wallet.address?.toLowerCase() === loadedPost.author.toLowerCase()
          ) {
            setIsAuthor(true);

            // Set initial form values from on-chain data
            setTitle(loadedPost.title);
            setIsEncrypted(loadedPost.is_encrypted || false);

            if (loadedPost.thumbnail) {
              setThumbnail(loadedPost.thumbnail);
              setThumbnailPreview(loadedPost.thumbnail);
            }
            if (loadedPost.summary) {
              // Remove content type marker from summary
              setSummary(loadedPost.summary.replace(/^\[type:video\]\s*/, ""));
            }

            // Load video content if available
            if (isWalrusBlobId(loadedPost.cid) && !loadedPost.is_encrypted) {
              try {
                const content = await getVideoContent(loadedPost.cid);
                setVideoContent(content);

                // Set form values from metadata
                setCategory(content.metadata.category || "");
                setTags(content.metadata.tags || "");
                setDescription(content.metadata.description || "");
              } catch (err) {
                console.error("Failed to load video content:", err);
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

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setStatus({ type: "error", message: "Please select an image file" });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setStatus({ type: "error", message: "Image must be less than 5MB" });
      return;
    }

    setIsUploadingThumbnail(true);
    setStatus({ type: null, message: "" });

    try {
      const reader = new FileReader();
      reader.onload = (event) => {
        setThumbnailPreview(event.target?.result as string);
      };
      reader.readAsDataURL(file);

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

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("video/")) {
      setStatus({ type: "error", message: "Please select a video file" });
      return;
    }

    // Validate file size (max 100MB)
    if (file.size > 100 * 1024 * 1024) {
      setStatus({ type: "error", message: "Video file must be less than 100MB" });
      return;
    }

    setNewVideoFile(file);
    setStatus({ type: null, message: "" });

    // Get video duration
    try {
      const videoUrl = URL.createObjectURL(file);
      const video = document.createElement("video");
      video.preload = "metadata";
      video.src = videoUrl;
      video.addEventListener("loadedmetadata", () => {
        setVideoDuration(Math.round(video.duration));
        URL.revokeObjectURL(videoUrl);
      });
    } catch (err) {
      console.error("Failed to get video duration:", err);
    }
  };

  const removeNewVideo = () => {
    setNewVideoFile(null);
    setVideoDuration(undefined);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  };

  const formatDuration = (seconds?: number): string => {
    if (!seconds) return "Unknown";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!wallet.connected || !wallet.account?.address || !post || !videoContent) {
      setStatus({
        type: "error",
        message: "Please connect your wallet and wait for content to load",
      });
      return;
    }

    if (!title.trim()) {
      setStatus({ type: "error", message: "Title is required" });
      return;
    }

    setIsSubmitting(true);
    setStatus({ type: null, message: "" });
    setPublishProgress(null);

    try {
      const handleProgress = (step: VideoPublishStep) => {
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

      // Use new video file if uploaded, otherwise use existing
      let videoFile: File;
      let duration: number | undefined;

      if (newVideoFile) {
        // Use the new uploaded video file
        videoFile = newVideoFile;
        duration = videoDuration;
      } else {
        // Create a File object from the existing video data
        const videoBlob = new Blob([videoContent.videoData], {
          type: videoContent.metadata.videoFileType,
        });
        videoFile = new File(
          [videoBlob],
          videoContent.metadata.videoFileName,
          { type: videoContent.metadata.videoFileType }
        );
        duration = videoContent.metadata.duration;
      }

      // Create new video with updated metadata
      const newVideo = await createVideo(
        {
          title: title.trim(),
          category: category.trim() || undefined,
          tags: tags.trim() || undefined,
          duration,
          description: description.trim() || undefined,
          videoFile,
          author: wallet.account.address,
          thumbnail: thumbnail.trim() || undefined,
          summary: summary.trim() || undefined,
          isEncrypted,
          mintPrice: isCollectible ? parseFloat(mintPrice) || 0.1 : undefined,
          maxEditions: isCollectible ? parseInt(maxEditions) || 0 : undefined,
        },
        signAndExecute,
        handleProgress
      );

      // Delete old post if requested
      if (deleteOldPost && post) {
        try {
          await deletePost(post.id, signAndExecute);
        } catch (err) {
          console.error("Failed to delete old post:", err);
        }
      }

      setStatus({
        type: "success",
        message: `Video updated successfully! New ID: ${newVideo.id.slice(0, 16)}...`,
      });

      setTimeout(() => {
        router.push(`/videos/${newVideo.id}`);
      }, 1500);
    } catch (error) {
      console.error("Update error:", error);

      let errorMessage = "Failed to update video";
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
              Please connect your wallet to edit this video.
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
            href={`/videos/${post.id}`}
            className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-6"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Video
          </Link>

          <div className="mb-6 md:mb-8">
            <h1 className="text-2xl md:text-4xl font-bold mb-1 md:mb-2">
              Edit Video
            </h1>
            <p className="text-sm md:text-base text-muted-foreground">
              Update your video metadata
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
                  Content on Walrus is immutable. Editing creates a new post with
                  updated metadata (same video file). You can choose to delete the old post after
                  saving.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="p-4 md:p-6">
              <CardTitle className="text-lg md:text-xl">Edit Video Details</CardTitle>
              <CardDescription className="text-xs md:text-sm">
                Update metadata for your video
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0 md:p-6 md:pt-0">
              <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
                {/* Title */}
                <div className="space-y-2">
                  <Label htmlFor="title" className="text-sm md:text-base">
                    Title *
                  </Label>
                  <Input
                    id="title"
                    placeholder="Enter your video title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    disabled={isSubmitting}
                    maxLength={200}
                    className="text-base"
                  />
                </div>

                {/* Video File Section */}
                <Card className="border-red-500/30 bg-red-500/5">
                  <CardContent className="p-4 space-y-4">
                    <div className="flex items-center gap-2">
                      <FileVideo className="h-4 w-4 text-red-500" />
                      <span className="text-sm font-medium">Video File</span>
                    </div>

                    {/* Current Video File Info */}
                    {videoContent && !newVideoFile && (
                      <div className="p-3 bg-muted/50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded bg-red-500/20 flex items-center justify-center flex-shrink-0">
                            <Video className="h-5 w-5 text-red-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">
                              {videoContent.metadata.videoFileName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatFileSize(videoContent.metadata.videoFileSize)} • {formatDuration(videoContent.metadata.duration)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* New Video File Info */}
                    {newVideoFile && (
                      <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded bg-green-500/20 flex items-center justify-center flex-shrink-0">
                            <Video className="h-5 w-5 text-green-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate text-green-600 dark:text-green-400">
                              {newVideoFile.name}
                            </p>
                            <p className="text-xs text-green-600/80 dark:text-green-400/80">
                              {formatFileSize(newVideoFile.size)} {videoDuration && `• ${formatDuration(videoDuration)}`} • New file
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                            onClick={removeNewVideo}
                            disabled={isSubmitting}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Upload New Video */}
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">
                        {newVideoFile ? "Replace with another file" : "Upload new video file (optional)"}
                      </Label>
                      <label
                        htmlFor="video-upload"
                        className={`flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors ${
                          isSubmitting ? "opacity-50 cursor-not-allowed" : ""
                        }`}
                      >
                        <div className="flex flex-col items-center justify-center py-4">
                          <Upload className="h-6 w-6 text-muted-foreground mb-2" />
                          <p className="text-sm text-muted-foreground">
                            Click to upload new video
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            MP4, WebM, MOV up to 100MB
                          </p>
                        </div>
                        <input
                          id="video-upload"
                          type="file"
                          accept="video/*"
                          className="hidden"
                          onChange={handleVideoUpload}
                          disabled={isSubmitting}
                        />
                      </label>
                    </div>
                  </CardContent>
                </Card>

                {/* Category and Tags */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="category" className="text-sm">
                      Category (optional)
                    </Label>
                    <Input
                      id="category"
                      placeholder="e.g., Tutorial, Vlog, Gaming"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      disabled={isSubmitting}
                      maxLength={100}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tags" className="text-sm">
                      Tags (optional)
                    </Label>
                    <Input
                      id="tags"
                      placeholder="e.g., crypto, tutorial, web3"
                      value={tags}
                      onChange={(e) => setTags(e.target.value)}
                      disabled={isSubmitting}
                      maxLength={200}
                    />
                    <p className="text-xs text-muted-foreground">
                      Comma-separated tags
                    </p>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description" className="text-sm">
                    Description (optional)
                  </Label>
                  <Textarea
                    id="description"
                    placeholder="Tell viewers about this video..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={isSubmitting}
                    rows={4}
                    maxLength={2000}
                  />
                  <p className="text-xs text-muted-foreground">
                    {description.length}/2000 characters
                  </p>
                </div>

                {/* Thumbnail and Summary */}
                <Card className="border-blue-500/30 bg-blue-500/5">
                  <CardContent className="p-4 space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-sm font-medium">
                        Preview Settings
                      </span>
                      <span className="text-xs text-muted-foreground">
                        (for social sharing)
                      </span>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="thumbnail" className="text-xs">
                        Thumbnail (optional)
                      </Label>
                      {thumbnailPreview ? (
                        <div className="relative">
                          <img
                            src={thumbnailPreview}
                            alt="Thumbnail preview"
                            className="w-full h-48 object-contain rounded-lg border bg-muted/50"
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
                            isSubmitting || isUploadingThumbnail ? "opacity-50 cursor-not-allowed" : ""
                          }`}
                        >
                          <div className="flex flex-col items-center justify-center py-4">
                            {isUploadingThumbnail ? (
                              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mb-2" />
                            ) : (
                              <ImageIcon className="h-8 w-8 text-muted-foreground mb-2" />
                            )}
                            <p className="text-sm text-muted-foreground">
                              {isUploadingThumbnail ? "Uploading..." : "Click to upload thumbnail"}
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
                      <p className="text-xs text-muted-foreground">
                        Used for social sharing preview and NFT image
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="summary" className="text-xs">
                        Summary (optional)
                      </Label>
                      <Input
                        id="summary"
                        placeholder="Brief description of your video"
                        value={summary}
                        onChange={(e) => setSummary(e.target.value)}
                        disabled={isSubmitting}
                        maxLength={200}
                        className="text-sm"
                      />
                      <p className="text-xs text-muted-foreground">
                        {summary.length}/200 characters
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Encryption Option */}
                {isOnChainMode() && (
                  <Card
                    className={`border-cyan-500/30 bg-cyan-500/5 ${isEncrypted ? "ring-2 ring-cyan-500/50" : ""}`}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {isEncrypted ? (
                            <Lock className="h-4 w-4 text-cyan-500" />
                          ) : (
                            <Unlock className="h-4 w-4 text-muted-foreground" />
                          )}
                          <div>
                            <Label
                              htmlFor="encrypted"
                              className="text-sm font-medium"
                            >
                              Encrypt Content
                            </Label>
                            <p className="text-xs text-muted-foreground">
                              Only NFT holders can decrypt and watch
                            </p>
                          </div>
                        </div>
                        <Switch
                          id="encrypted"
                          checked={isEncrypted}
                          onCheckedChange={setIsEncrypted}
                          disabled={isSubmitting}
                        />
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Collectible Options */}
                {isOnChainMode() && (
                  <Card className="border-purple-500/30 bg-purple-500/5">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-purple-500" />
                          <Label
                            htmlFor="collectible"
                            className="text-sm font-medium"
                          >
                            Make Collectible
                          </Label>
                        </div>
                        <Switch
                          id="collectible"
                          checked={isCollectible}
                          onCheckedChange={setIsCollectible}
                          disabled={isSubmitting}
                        />
                      </div>

                      {isCollectible && (
                        <div className="space-y-4 pt-2 border-t border-purple-500/20">
                          <div className="grid grid-cols-2 gap-4 mt-4">
                            <div className="space-y-2">
                              <Label htmlFor="mintPrice" className="text-xs">
                                Mint Price (SUI)
                              </Label>
                              <Input
                                id="mintPrice"
                                type="number"
                                step="0.01"
                                min="0"
                                value={mintPrice}
                                onChange={(e) => setMintPrice(e.target.value)}
                                disabled={isSubmitting}
                                className="text-sm"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="maxEditions" className="text-xs">
                                Max Editions (0 = unlimited)
                              </Label>
                              <Input
                                id="maxEditions"
                                type="number"
                                step="1"
                                min="0"
                                value={maxEditions}
                                onChange={(e) => setMaxEditions(e.target.value)}
                                disabled={isSubmitting}
                                className="text-sm"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Delete old post option */}
                <Card className="border-red-500/30 bg-red-500/5">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label
                          htmlFor="deleteOld"
                          className="text-sm font-medium"
                        >
                          Delete old video after saving
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Burns the old NFT to avoid duplicates
                        </p>
                      </div>
                      <Switch
                        id="deleteOld"
                        checked={deleteOldPost}
                        onCheckedChange={setDeleteOldPost}
                        disabled={isSubmitting}
                      />
                    </div>
                  </CardContent>
                </Card>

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
                  disabled={!wallet.connected || isSubmitting || !videoContent}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {publishProgress ? publishProgress.label : "Saving..."}
                    </>
                  ) : !videoContent ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Loading content...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Changes
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}
