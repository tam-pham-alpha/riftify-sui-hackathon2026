import { NextRequest, NextResponse } from "next/server";

// Multiple Walrus publisher endpoints to try (in order of preference)
const WALRUS_PUBLISHERS = [
  process.env.NEXT_PUBLIC_WALRUS_PUBLISHER_URL,
  "https://publisher.walrus-testnet.walrus.space",
  "https://wal-publisher-testnet.staketab.org",
  "https://walrus-testnet-publisher.nodes.guru",
  "https://sui-walrus-testnet.bwarelabs.com/publisher",
  "https://walrus-testnet-publisher.bartestnet.com",
].filter(Boolean) as string[];

const WALRUS_AGGREGATOR_URL =
  process.env.NEXT_PUBLIC_WALRUS_AGGREGATOR_URL ||
  "https://aggregator.walrus-testnet.walrus.space";

export async function POST(request: NextRequest) {
  try {
    let data: Uint8Array;

    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      // Handle FormData (for image uploads from editor)
      const formData = await request.formData();
      const file = formData.get("file") as File | null;

      if (!file) {
        return NextResponse.json(
          { error: "No file provided" },
          { status: 400 },
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      data = new Uint8Array(arrayBuffer);
    } else {
      // Handle raw binary data (for post content)
      const arrayBuffer = await request.arrayBuffer();
      data = new Uint8Array(arrayBuffer);
    }

    if (data.length === 0) {
      return NextResponse.json({ error: "Empty data" }, { status: 400 });
    }

    const fileSizeMB = (data.length / 1024 / 1024).toFixed(2);
    console.log(
      `[Walrus] Upload size: ${fileSizeMB} MB (${data.length} bytes)`,
    );

    // Try multiple publishers until one succeeds
    let result: any = null;
    let lastError: string = "";

    for (const publisherUrl of WALRUS_PUBLISHERS) {
      try {
        console.log(`[Walrus] Trying publisher: ${publisherUrl}`);

        const response = await fetch(`${publisherUrl}/v1/blobs?epochs=5`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/octet-stream",
          },
          body: Buffer.from(data),
        });

        if (response.ok) {
          result = await response.json();
          console.log(`[Walrus] ✅ Success with publisher: ${publisherUrl}`);
          break;
        }

        const errorText = await response.text();
        console.warn(
          `[Walrus] Publisher ${publisherUrl} failed: ${response.status}`,
        );
        lastError = `${response.status}: ${errorText.substring(0, 100)}`;

        // Continue to next publisher
        continue;
      } catch (error) {
        console.warn(
          `[Walrus] Publisher ${publisherUrl} error:`,
          error instanceof Error ? error.message : String(error),
        );
        lastError = error instanceof Error ? error.message : String(error);
        continue;
      }
    }

    if (!result) {
      return NextResponse.json(
        { error: `All Walrus publishers failed. Last error: ${lastError}` },
        { status: 503 },
      );
    }
    console.log("[Walrus] Upload response:", JSON.stringify(result, null, 2));

    // Handle both newlyCreated and alreadyCertified responses
    let blobId: string;
    if (result.newlyCreated) {
      blobId = result.newlyCreated.blobObject.blobId;
      console.log("[Walrus] newlyCreated blobId:", blobId);
    } else if (result.alreadyCertified) {
      blobId = result.alreadyCertified.blobId;
      console.log("[Walrus] alreadyCertified blobId:", blobId);
    } else {
      console.log("[Walrus] Unexpected response format:", result);
      return NextResponse.json(
        { error: "Unexpected Walrus response format" },
        { status: 500 },
      );
    }

    return NextResponse.json({ blobId });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed" },
      { status: 500 },
    );
  }
}

// GET endpoint for downloading from Walrus
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const blobId = searchParams.get("blobId");

    if (!blobId) {
      return NextResponse.json(
        { error: "No blobId provided" },
        { status: 400 },
      );
    }

    // Download from Walrus - use /v1/blobs/{blobId} endpoint
    const response = await fetch(`${WALRUS_AGGREGATOR_URL}/v1/blobs/${blobId}`);

    if (!response.ok) {
      return NextResponse.json(
        { error: `Failed to download: ${response.status}` },
        { status: response.status },
      );
    }

    const arrayBuffer = await response.arrayBuffer();

    return new NextResponse(arrayBuffer, {
      headers: {
        "Content-Type": "application/octet-stream",
      },
    });
  } catch (error) {
    console.error("Download error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Download failed" },
      { status: 500 },
    );
  }
}
