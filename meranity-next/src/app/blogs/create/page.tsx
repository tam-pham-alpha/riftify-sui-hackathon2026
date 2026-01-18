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
import { useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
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
  Database,
  ShieldCheck,
} from "lucide-react";
import {
  createPost,
  createCollectiblePost,
  isOnChainMode,
  type PublishStep,
} from "@/lib/posts";
import {
  createNFTGatePolicyTx,
  getUserCreatedPolicies,
  formatMistToSui as formatGateMistToSui,
} from "@/lib/access-gates";
import { suiClient } from "@/lib/sui";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Block } from "@blocknote/core";

// Dynamic import BlockNote editor with SSR disabled (uses browser APIs)
const BlockNoteEditor = dynamic(
  () =>
    import("@/components/editor/BlockNoteEditor").then(
      (mod) => mod.BlockNoteEditor,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-[300px] flex items-center justify-center bg-muted/20 rounded-lg">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    ),
  },
);

// Expected network from env
const EXPECTED_NETWORK = process.env.NEXT_PUBLIC_SUI_NETWORK || "testnet";

export default function CreatePage() {
  const wallet = useWallet();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });

  // Publishing progress state
  const [publishProgress, setPublishProgress] = useState<PublishStep | null>(
    null,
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

  // Collectible options
  const [isCollectible, setIsCollectible] = useState(false);
  const [mintPrice, setMintPrice] = useState("0.1"); // in SUI
  const [maxEditions, setMaxEditions] = useState("100"); // 0 = unlimited

  // Encryption option
  const [isEncrypted, setIsEncrypted] = useState(false);

  // NFT Gate Policy option
  const [createGatePolicy, setCreateGatePolicy] = useState(false);
  const [gateMintPrice, setGateMintPrice] = useState("0.05"); // in SUI
  const [existingPolicies, setExistingPolicies] = useState<
    Array<{
      id: string;
      mint_price: bigint;
      total_minted: number;
      is_active: boolean;
    }>
  >([]);
  const [selectedPolicyId, setSelectedPolicyId] = useState<string>("");
  const [policyMode, setPolicyMode] = useState<"new" | "existing">("new");

  // Thumbnail and summary for SEO/social sharing
  const [thumbnail, setThumbnail] = useState("");
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  const [summary, setSummary] = useState("");

  const handleBlocksChange = useCallback((newBlocks: Block[]) => {
    setBlocks(newBlocks);
  }, []);

  // Auto-enable encryption when Create Access Gate is turned on
  useEffect(() => {
    if (createGatePolicy && !isEncrypted) {
      setIsEncrypted(true);
    }
  }, [createGatePolicy]);

  // Load existing gate policies when user enables the option
  useEffect(() => {
    async function loadPolicies() {
      console.log(
        "Loading policies...",
        createGatePolicy,
        wallet.connected,
        wallet.account?.address,
      );

      if (createGatePolicy && wallet.connected && wallet.account?.address) {
        const policies = await getUserCreatedPolicies(wallet.account.address);

        console.log("Policies:", policies);
        setExistingPolicies(policies);

        // If user has existing policies, default to existing mode
        if (policies.length > 0) {
          setPolicyMode("existing");
          setSelectedPolicyId(policies[0].id);
        }
      }
    }
    loadPolicies();
  }, [createGatePolicy, wallet.connected, wallet.account?.address]);

  const handleThumbnailUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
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

    if (!wallet.connected || !wallet.account?.address) {
      setStatus({
        type: "error",
        message: "Please connect your wallet first",
      });
      return;
    }

    // Validate
    if (!title.trim()) {
      setStatus({ type: "error", message: "Title is required" });
      return;
    }

    // Check if there's actual content (not just empty paragraphs)
    const hasContent = blocks.some((block) => {
      if (block.type === "paragraph") {
        return block.content && block.content.length > 0;
      }
      return true; // Non-paragraph blocks (images, etc.) count as content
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

      // Prepare signAndExecute for on-chain mode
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

      // Get or create NFT Gate Policy
      let gatePolicyId: string | null = null;
      if (isOnChainMode() && createGatePolicy) {
        if (policyMode === "existing" && selectedPolicyId) {
          // Use existing policy - no transaction needed!
          gatePolicyId = selectedPolicyId;
          console.log("✅ Using existing NFT Gate Policy:", gatePolicyId);
        } else if (policyMode === "new") {
          // Create new policy
          try {
            const gatePrice = parseFloat(gateMintPrice) || 0.05;
            const gateTx = createNFTGatePolicyTx(gatePrice);
            const gateResult = await signAndExecute({ transaction: gateTx });

            // Extract policy ID from transaction
            const gateTxResponse = await suiClient.waitForTransaction({
              digest: gateResult.digest,
              options: { showEffects: true, showObjectChanges: true },
            });

            if (gateTxResponse.objectChanges) {
              const createdPolicy = gateTxResponse.objectChanges.find(
                (change: {
                  type: string;
                  objectType?: string;
                  objectId?: string;
                }) =>
                  change.type === "created" &&
                  change.objectType?.includes("NFTGatePolicy"),
              );
              if (createdPolicy && "objectId" in createdPolicy) {
                gatePolicyId = createdPolicy.objectId;
                console.log("✅ NFT Gate Policy created:", gatePolicyId);
              }
            }
          } catch (err) {
            console.error("Failed to create gate policy:", err);
            // Don't fail the whole post creation, just log the error
          }
        }
      }

      // Prepare access policies with gate policy if created
      const accessPolicies = [];
      if (gatePolicyId) {
        // Add NFT Gate Policy using PolicyRef structure
        console.log("[DEBUG] Adding NFT Gate Policy to accessPolicies:", {
          policy_type: 2,
          policy_object: gatePolicyId,
        });
        accessPolicies.push({
          policy_type: 2, // NFT_GATE
          policy_object: gatePolicyId,
        });
      }
      console.log("[DEBUG] Final accessPolicies array:", accessPolicies);

      let post;

      if (isOnChainMode() && isCollectible) {
        // Create collectible post
        const price = parseFloat(mintPrice) || 0.1;
        const editions = parseInt(maxEditions) || 0;

        post = await createCollectiblePost(
          {
            title: title.trim(),
            blocks,
            author: wallet.account.address,
            isEncrypted,
            mintPrice: price,
            maxEditions: editions,
            thumbnail: thumbnail.trim() || undefined,
            summary: summary.trim() || undefined,
            accessPolicies,
          },
          signAndExecute,
          handleProgress,
        );
      } else {
        // Create regular post
        post = await createPost(
          {
            title: title.trim(),
            blocks,
            author: wallet.account.address,
            isEncrypted,
            thumbnail: thumbnail.trim() || undefined,
            summary: summary.trim() || undefined,
            accessPolicies,
          },
          signAndExecute,
          handleProgress,
        );
      }

      const storageType = isEncrypted
        ? "encrypted on Walrus"
        : "stored on Walrus";
      let successMessage = isOnChainMode()
        ? isCollectible
          ? `Collectible post created and ${storageType}! Others can mint for ${mintPrice} SUI`
          : `Post minted on-chain and ${storageType}! ID: ${post.id.slice(
              0,
              16,
            )}...`
        : `Post published and ${storageType}! ID: ${post.cid.slice(0, 20)}...`;

      if (gatePolicyId) {
        successMessage += ` Access gate created - readers can mint passes for ${gateMintPrice} SUI!`;
      }

      setStatus({
        type: "success",
        message: successMessage,
      });

      // Redirect to the created blog detail page after short delay
      setTimeout(() => {
        const blogId = isOnChainMode() ? post.id : post.cid;
        router.push(`/blogs/${blogId}`);
      }, 2000);
    } catch (error) {
      console.error("Publish error:", error);

      // Parse error message for user-friendly display
      let errorMessage = "Failed to publish";
      if (error instanceof Error) {
        const msg = error.message.toLowerCase();
        if (
          msg.includes("dependent package not found") ||
          msg.includes("package not found")
        ) {
          errorMessage = `Network mismatch: Please switch your wallet to Sui ${EXPECTED_NETWORK}`;
        } else if (msg.includes("no permission") || msg.includes("rejected")) {
          errorMessage = "Transaction rejected by wallet";
        } else if (msg.includes("insufficient")) {
          errorMessage = "Insufficient balance for gas fees";
        } else if (msg.includes("walrus")) {
          errorMessage =
            "Failed to upload to Walrus storage. Please try again.";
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

  return (
    <MainLayout>
      <div className="w-full px-4 md:px-8 py-6 md:py-12 pb-8">
        <div className="mx-auto max-w-4xl">
          <div className="mb-6 md:mb-8">
            <h1 className="text-2xl md:text-4xl font-bold mb-1 md:mb-2">
              Write
            </h1>
            <p className="text-sm md:text-base text-muted-foreground">
              Share your thoughts with the world
            </p>
          </div>

          {!wallet.connected && (
            <Card className="mb-4 md:mb-6 border-amber-500/50 bg-amber-500/10">
              <CardContent className="py-4 md:pt-6">
                <p className="text-sm md:text-base text-amber-600 dark:text-amber-400">
                  Please connect your wallet to publish
                </p>
              </CardContent>
            </Card>
          )}

          {/* Network warning */}
          {wallet.connected &&
            isOnChainMode() &&
            wallet.chain &&
            !wallet.chain.id.includes(EXPECTED_NETWORK) && (
              <Card className="mb-4 md:mb-6 border-red-500/50 bg-red-500/10">
                <CardContent className="py-4 md:pt-6">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm md:text-base text-red-600 dark:text-red-400 font-medium">
                        Wrong network detected
                      </p>
                      <p className="text-xs md:text-sm text-red-600/80 dark:text-red-400/80 mt-1">
                        Please switch to{" "}
                        <span className="font-semibold">
                          Sui {EXPECTED_NETWORK}
                        </span>{" "}
                        in your wallet. Currently on:{" "}
                        {wallet.chain.name || wallet.chain.id}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

          {/* Network info */}
          {wallet.connected && isOnChainMode() && (
            <div className="mb-4 flex items-center gap-2 px-3 py-2 rounded-lg border border-blue-500/20 bg-blue-500/5 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Network:</span>
                <span className="font-medium text-foreground">
                  {wallet.chain?.name || EXPECTED_NETWORK}
                </span>
              </div>
              <span className="text-muted-foreground/50">•</span>
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Storage:</span>
                <span className="font-medium text-foreground">Walrus</span>
              </div>
              <span className="text-muted-foreground/50">•</span>
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Address:</span>
                <span className="font-mono text-foreground">
                  {wallet.account?.address.slice(0, 6)}...
                  {wallet.account?.address.slice(-4)}
                </span>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
            {/* Title & Content Section */}
            <Card>
              <CardHeader className="p-4 md:p-6">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base md:text-lg">
                    Write Your Post
                  </CardTitle>
                  <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                    {isOnChainMode() ? (
                      <>
                        <span className="text-sm">🦭</span>
                        Stored on Walrus
                      </>
                    ) : (
                      <>
                        <Database className="h-3 w-3" />
                        Decentralized Storage
                      </>
                    )}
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
                  {/* Collectible Toggle */}
                  <div
                    className={`p-4 rounded-lg border-2 transition-colors ${
                      isCollectible
                        ? "border-purple-500/50 bg-purple-500/5"
                        : "border-border bg-muted/20 cursor-pointer hover:bg-muted/30"
                    }`}
                  >
                    <div
                      className="flex items-center justify-between mb-3 cursor-pointer"
                      onClick={(e) => {
                        if (!isSubmitting) {
                          setIsCollectible(!isCollectible);
                        }
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <Sparkles
                          className={`h-5 w-5 ${
                            isCollectible
                              ? "text-purple-500"
                              : "text-muted-foreground"
                          }`}
                        />
                        <div>
                          <div className="text-sm font-medium">
                            Make Collectible
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Earn 90% from each mint
                          </p>
                        </div>
                      </div>
                      <div onClick={(e) => e.stopPropagation()}>
                        <Switch
                          id="collectible"
                          checked={isCollectible}
                          onCheckedChange={setIsCollectible}
                          disabled={isSubmitting}
                        />
                      </div>
                    </div>

                    {isCollectible && (
                      <div className="space-y-3 pt-3 border-t">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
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
                              className="text-sm h-9"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="maxEditions" className="text-xs">
                              Max Editions
                            </Label>
                            <Input
                              id="maxEditions"
                              type="number"
                              step="1"
                              min="0"
                              placeholder="0 = unlimited"
                              value={maxEditions}
                              onChange={(e) => setMaxEditions(e.target.value)}
                              disabled={isSubmitting}
                              className="text-sm h-9"
                            />
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          You receive Edition #1. Others mint at {mintPrice} SUI
                          each.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Encryption Toggle */}
                  <div
                    className={`p-4 rounded-lg border-2 transition-colors cursor-pointer hover:bg-muted/30 ${
                      isEncrypted
                        ? "border-cyan-500/50 bg-cyan-500/5"
                        : "border-border bg-muted/20"
                    }`}
                    onClick={() => {
                      if (!isSubmitting) {
                        setIsEncrypted(!isEncrypted);
                      }
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {isEncrypted ? (
                          <Lock className="h-5 w-5 text-cyan-500" />
                        ) : (
                          <Unlock className="h-5 w-5 text-muted-foreground" />
                        )}
                        <div>
                          <div className="text-sm font-medium">
                            Encrypt Content
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {isEncrypted
                              ? "Content encrypted with Seal"
                              : "Protect content with encryption"}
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

                  {/* NFT Gate Policy Toggle */}
                  <div
                    className={`p-4 rounded-lg border-2 transition-colors ${
                      createGatePolicy
                        ? "border-green-500/50 bg-green-500/5"
                        : "border-border bg-muted/20 cursor-pointer hover:bg-muted/30"
                    }`}
                  >
                    <div
                      className="flex items-center justify-between mb-3 cursor-pointer"
                      onClick={(e) => {
                        if (!isSubmitting) {
                          setCreateGatePolicy(!createGatePolicy);
                        }
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <ShieldCheck
                          className={`h-5 w-5 ${
                            createGatePolicy
                              ? "text-green-500"
                              : "text-muted-foreground"
                          }`}
                        />
                        <div>
                          <div className="text-sm font-medium">
                            Create Access Gate
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Readers mint NFT passes to access
                          </p>
                        </div>
                      </div>
                      <div onClick={(e) => e.stopPropagation()}>
                        <Switch
                          id="gatePolicy"
                          checked={createGatePolicy}
                          onCheckedChange={setCreateGatePolicy}
                          disabled={isSubmitting}
                        />
                      </div>
                    </div>

                    {createGatePolicy && (
                      <div className="space-y-3 pt-3 border-t">
                        {/* Policy Mode Selection */}
                        {existingPolicies.length > 0 && (
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant={
                                policyMode === "existing"
                                  ? "default"
                                  : "outline"
                              }
                              size="sm"
                              onClick={() => setPolicyMode("existing")}
                              disabled={isSubmitting}
                              className="flex-1"
                            >
                              Use Existing
                            </Button>
                            <Button
                              type="button"
                              variant={
                                policyMode === "new" ? "default" : "outline"
                              }
                              size="sm"
                              onClick={() => setPolicyMode("new")}
                              disabled={isSubmitting}
                              className="flex-1"
                            >
                              Create New
                            </Button>
                          </div>
                        )}

                        {/* Existing Policy Selection */}
                        {policyMode === "existing" &&
                          existingPolicies.length > 0 && (
                            <div className="space-y-1.5">
                              <Label
                                htmlFor="existingPolicy"
                                className="text-xs"
                              >
                                Select Policy
                              </Label>
                              <select
                                id="existingPolicy"
                                value={selectedPolicyId}
                                onChange={(e) =>
                                  setSelectedPolicyId(e.target.value)
                                }
                                disabled={isSubmitting}
                                className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm"
                              >
                                {existingPolicies.map((policy) => (
                                  <option key={policy.id} value={policy.id}>
                                    {formatGateMistToSui(policy.mint_price)} SUI
                                    - {policy.total_minted} minted
                                  </option>
                                ))}
                              </select>
                              <p className="text-xs text-muted-foreground">
                                Reuse an existing policy - no extra transaction
                                needed!
                              </p>
                            </div>
                          )}

                        {/* New Policy Creation */}
                        {policyMode === "new" && (
                          <div className="space-y-1.5">
                            <Label htmlFor="gateMintPrice" className="text-xs">
                              Gate Pass Price (SUI)
                            </Label>
                            <Input
                              id="gateMintPrice"
                              type="number"
                              step="0.01"
                              min="0"
                              value={gateMintPrice}
                              onChange={(e) => setGateMintPrice(e.target.value)}
                              disabled={isSubmitting}
                              className="text-sm h-9"
                            />
                            <p className="text-xs text-muted-foreground">
                              Readers pay {gateMintPrice} SUI to mint an access
                              pass NFT. You receive the payment.
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Status Messages */}
            {status.type && (
              <Card
                className={
                  status.type === "success"
                    ? "border-green-500/50 bg-green-500/10"
                    : "border-red-500/50 bg-red-500/10"
                }
              >
                <CardContent className="py-4 md:p-6">
                  <div className="flex items-start gap-2 md:gap-3">
                    {status.type === "success" ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
                    )}
                    <p
                      className={`text-sm md:text-base break-all ${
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

            {/* Publishing Progress */}
            {isSubmitting && publishProgress && (
              <Card>
                <CardContent className="p-4 md:p-6">
                  <div className="space-y-3">
                    <div className="text-sm font-medium mb-4">
                      Publishing Post
                    </div>
                    <div className="space-y-2">
                      {[
                        { step: 1, label: "Preparing content" },
                        { step: 2, label: "Compressing data" },
                        { step: 3, label: "Encrypting content" },
                        { step: 4, label: "Uploading to Walrus" },
                        { step: 5, label: "Minting NFT" },
                        { step: 6, label: "Done" },
                      ].map(({ step, label }) => {
                        const isActive = publishProgress.step === step;
                        const isCompleted = publishProgress.step > step;

                        return (
                          <div
                            key={step}
                            className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${
                              isActive
                                ? "bg-blue-500/10 border border-blue-500/30"
                                : isCompleted
                                  ? "bg-green-500/5"
                                  : "bg-muted/20"
                            }`}
                          >
                            <div className="flex-shrink-0">
                              {isCompleted ? (
                                <CheckCircle2 className="h-4 w-4 text-green-600" />
                              ) : isActive ? (
                                <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />
                              ) : (
                                <div className="h-4 w-4 rounded-full border-2 border-muted-foreground/30" />
                              )}
                            </div>
                            <div className="flex-1">
                              <div
                                className={`text-sm ${
                                  isActive
                                    ? "font-medium text-foreground"
                                    : isCompleted
                                      ? "text-muted-foreground line-through"
                                      : "text-muted-foreground"
                                }`}
                              >
                                {label}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {publishProgress.step === 5 && (
                      <div className="text-xs text-muted-foreground mt-3 flex items-center gap-1.5">
                        <span>⏳</span>
                        <span>Waiting for wallet confirmation...</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Publish Button */}
            <Button
              type="submit"
              size="lg"
              className="w-full h-12 text-base font-medium"
              disabled={!wallet.connected || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  {publishProgress ? publishProgress.label : "Publishing..."}
                </>
              ) : (
                <>
                  {isEncrypted && <Lock className="mr-2 h-5 w-5" />}
                  {isCollectible && <Sparkles className="mr-2 h-5 w-5" />}
                  Publish Post
                </>
              )}
            </Button>
          </form>
        </div>
      </div>
    </MainLayout>
  );
}
