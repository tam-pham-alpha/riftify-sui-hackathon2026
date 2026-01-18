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
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sparkles,
  Lock,
  Unlock,
  X,
  Image as ImageIcon,
  Video,
  Upload,
} from "lucide-react";
import { createVideo, type VideoPublishStep } from "@/lib/video";
import { isOnChainMode } from "@/lib/posts";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";

const EXPECTED_NETWORK = process.env.NEXT_PUBLIC_SUI_NETWORK || "testnet";

export default function CreateVideoPage() {
  const wallet = useWallet();
  const router = useRouter();

  // Form state
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState("");
  const [description, setDescription] = useState("");
  const [summary, setSummary] = useState("");

  // Video file state
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);

  // Thumbnail state
  const [thumbnail, setThumbnail] = useState("");
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);

  // Options
  const [isEncrypted, setIsEncrypted] = useState(false);
  const [isCollectible, setIsCollectible] = useState(false);
  const [mintPrice, setMintPrice] = useState("0.1");
  const [maxEditions, setMaxEditions] = useState("100");

  // Submit state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });

  // Progress state
  const [publishProgress, setPublishProgress] = useState<VideoPublishStep | null>(null);
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup video URL on unmount
  useEffect(() => {
    return () => {
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
    };
  }, [videoPreviewUrl]);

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
        if (prev >= targetProgress) return prev;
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

  // Handle video file upload
  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("video/")) {
      setStatus({ type: "error", message: "Please select a video file" });
      return;
    }

    // Revoke old URL
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
    }

    setVideoFile(file);
    setVideoPreviewUrl(URL.createObjectURL(file));
    setStatus({ type: null, message: "" });
  };

  const removeVideoFile = () => {
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
    }
    setVideoFile(null);
    setVideoPreviewUrl(null);
  };

  // Handle thumbnail upload to Walrus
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
      // Show preview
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

  // Submit handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!wallet.connected || !wallet.account?.address) {
      setStatus({ type: "error", message: "Please connect your wallet first" });
      return;
    }

    if (!title.trim()) {
      setStatus({ type: "error", message: "Title is required" });
      return;
    }

    if (!videoFile) {
      setStatus({ type: "error", message: "Please upload a video file" });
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

      const video = await createVideo(
        {
          title: title.trim(),
          category: category.trim() || undefined,
          tags: tags.trim() || undefined,
          description: description.trim() || undefined,
          videoFile,
          author: wallet.account.address,
          thumbnail: thumbnail || undefined,
          summary: summary.trim() || undefined,
          isEncrypted,
          mintPrice: isCollectible ? parseFloat(mintPrice) : undefined,
          maxEditions: isCollectible ? parseInt(maxEditions) : undefined,
        },
        signAndExecute,
        handleProgress
      );

      setStatus({
        type: "success",
        message: `Video published successfully! ID: ${video.id.slice(0, 16)}...`,
      });

      // Reset form
      setTitle("");
      setCategory("");
      setTags("");
      setDescription("");
      setSummary("");
      removeVideoFile();
      removeThumbnail();

      // Redirect to the new video
      setTimeout(() => {
        router.push(`/videos/${video.id}`);
      }, 1500);
    } catch (error) {
      console.error("Publish error:", error);

      let errorMessage = "Failed to publish video";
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

      setStatus({ type: "error", message: errorMessage });
      setPublishProgress(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="w-full px-4 md:px-8 py-6 md:py-12 pb-8">
        <div className="mx-auto max-w-4xl">
          <div className="mb-6 md:mb-8">
            <h1 className="text-2xl md:text-4xl font-bold mb-1 md:mb-2 flex items-center gap-3">
              <Video className="h-8 w-8" />
              Publish Video
            </h1>
            <p className="text-sm md:text-base text-muted-foreground">
              Share your videos with the world
            </p>
          </div>

          {!wallet.connected && (
            <Card className="mb-4 md:mb-6 border-amber-500/50 bg-amber-500/10">
              <CardContent className="py-4">
                <p className="text-sm md:text-base text-amber-600 dark:text-amber-400">
                  Please connect your wallet to publish
                </p>
              </CardContent>
            </Card>
          )}

          {/* Network warning */}
          {wallet.connected && isOnChainMode() && wallet.chain && !wallet.chain.id.includes(EXPECTED_NETWORK) && (
            <Card className="mb-4 md:mb-6 border-red-500/50 bg-red-500/10">
              <CardContent className="py-4">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-red-600">Wrong network</p>
                    <p className="text-xs text-red-600/80">
                      Please switch to Sui {EXPECTED_NETWORK}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="p-4 md:p-6">
              <CardTitle className="text-lg md:text-xl">New Video</CardTitle>
              <CardDescription className="text-xs md:text-sm">
                Your video will be stored on Walrus and minted as NFT on Sui
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-0 md:p-6 md:pt-0">
              <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
                {/* Video File Upload */}
                <Card className="border-purple-500/30 bg-purple-500/5">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-4">
                      <Video className="h-5 w-5 text-purple-500" />
                      <span className="font-medium">Video File</span>
                    </div>

                    {videoFile && videoPreviewUrl ? (
                      <div className="space-y-3">
                        <video
                          controls
                          src={videoPreviewUrl}
                          className="w-full rounded-lg max-h-[400px]"
                        />
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">
                            {videoFile.name} ({(videoFile.size / 1024 / 1024).toFixed(2)} MB)
                          </span>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={removeVideoFile}
                            disabled={isSubmitting}
                          >
                            <X className="h-4 w-4 mr-1" />
                            Remove
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <label
                        htmlFor="video-upload"
                        className={`flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors ${
                          isSubmitting ? "opacity-50 cursor-not-allowed" : ""
                        }`}
                      >
                        <div className="flex flex-col items-center justify-center py-4">
                          <Upload className="h-10 w-10 text-muted-foreground mb-2" />
                          <p className="text-sm text-muted-foreground">
                            Click to upload video file
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            MP4, MOV, AVI, WebM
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
                    )}
                  </CardContent>
                </Card>

                {/* Thumbnail & Summary */}
                <Card className="border-blue-500/30 bg-blue-500/5">
                  <CardContent className="p-4 space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-sm font-medium">Thumbnail & Summary</span>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs">Thumbnail (optional)</Label>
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

                    <div className="space-y-2">
                      <Label htmlFor="summary" className="text-xs">Summary (optional)</Label>
                      <Textarea
                        id="summary"
                        placeholder="Brief description of your video..."
                        value={summary}
                        onChange={(e) => setSummary(e.target.value)}
                        disabled={isSubmitting}
                        maxLength={200}
                        rows={2}
                        className="text-sm"
                      />
                      <p className="text-xs text-muted-foreground">{summary.length}/200</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Video Metadata */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title *</Label>
                    <Input
                      id="title"
                      placeholder="Video title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                      disabled={isSubmitting}
                      maxLength={200}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <Input
                      id="category"
                      placeholder="e.g., Education, Entertainment"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      disabled={isSubmitting}
                      maxLength={100}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tags">Tags</Label>
                  <Input
                    id="tags"
                    placeholder="Comma-separated tags (e.g., tutorial, coding, web)"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    disabled={isSubmitting}
                    maxLength={200}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe your video..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={isSubmitting}
                    rows={4}
                  />
                </div>

                {/* Encryption Option */}
                {isOnChainMode() && (
                  <Card className={`border-cyan-500/30 bg-cyan-500/5 ${isEncrypted ? "ring-2 ring-cyan-500/50" : ""}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {isEncrypted ? (
                            <Lock className="h-4 w-4 text-cyan-500" />
                          ) : (
                            <Unlock className="h-4 w-4 text-muted-foreground" />
                          )}
                          <div>
                            <Label htmlFor="encrypted" className="text-sm font-medium">
                              Encrypt Content
                            </Label>
                            <p className="text-xs text-muted-foreground">
                              Only NFT holders can watch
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
                          <Label htmlFor="collectible" className="text-sm font-medium">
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
                      <p className="text-xs text-muted-foreground mb-4">
                        Allow others to mint editions. You earn 90% of each mint.
                      </p>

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

                {/* Status message */}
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
                          <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600 mt-0.5" />
                        )}
                        <p className={`text-sm break-all ${
                          status.type === "success" ? "text-green-600" : "text-red-600"
                        }`}>
                          {status.message}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Progress bar */}
                {isSubmitting && publishProgress && (
                  <div className="w-full space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Publishing Video</span>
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
                      {publishProgress ? publishProgress.label : "Publishing..."}
                    </>
                  ) : (
                    <>
                      <Video className="mr-2 h-4 w-4" />
                      Publish Video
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
