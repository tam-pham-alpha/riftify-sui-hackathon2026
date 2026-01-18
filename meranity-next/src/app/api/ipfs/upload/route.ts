import { NextResponse, type NextRequest } from "next/server";
import { pinata } from "@/lib/pinata";

// Cache for wallet groups to avoid repeated lookups
const walletGroupCache = new Map<string, string>();

/**
 * Get or create a Pinata group for a wallet address
 */
async function getOrCreateWalletGroup(walletAddress: string): Promise<string> {
  // Check cache first
  if (walletGroupCache.has(walletAddress)) {
    console.log("Group found in cache:", walletGroupCache.get(walletAddress));
    return walletGroupCache.get(walletAddress)!;
  }

  // Format group name: wallet address shortened
  const groupName = `wallet-${walletAddress.slice(0, 8)}...${walletAddress.slice(-6)}`;
  console.log("Looking for group:", groupName);

  try {
    // Try to find existing group
    const groups = await pinata.groups.public.list().name(groupName);
    console.log("Found groups:", groups);

    if (groups.groups && groups.groups.length > 0) {
      const groupId = groups.groups[0].id;
      console.log("Using existing group:", groupId);
      walletGroupCache.set(walletAddress, groupId);
      return groupId;
    }

    // Create new group for this wallet
    console.log("Creating new group:", groupName);
    const newGroup = await pinata.groups.public.create({
      name: groupName,
      isPublic: true,
    });
    console.log("Created group:", newGroup);

    walletGroupCache.set(walletAddress, newGroup.id);
    return newGroup.id;
  } catch (error) {
    console.error("Error managing Pinata group:", error);
    // Return empty string if group management fails - upload will still work
    return "";
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();

    // Validate required fields
    if (!data.title || !data.content || !data.author) {
      return NextResponse.json(
        { error: "Missing required fields: title, content, author" },
        { status: 400 }
      );
    }

    const timestamp = data.created_at || Date.now();

    // Create a JSON file from the post data
    const postContent = {
      title: data.title,
      content: data.content,
      author: data.author,
      created_at: timestamp,
    };

    // Get or create group for this wallet
    const groupId = await getOrCreateWalletGroup(data.author);

    // Simple file name - wallet organization handled by groups
    const fileName = `post-${timestamp}.json`;

    // Convert to File object for upload
    const blob = new Blob([JSON.stringify(postContent, null, 2)], {
      type: "application/json",
    });
    const file = new File([blob], fileName, {
      type: "application/json",
    });

    // Upload to Pinata with group and metadata
    let uploadResult;

    console.log("Uploading file with groupId:", groupId);

    if (groupId) {
      // Upload with group
      uploadResult = await pinata.upload.public
        .file(file)
        .group(groupId)
        .keyvalues({
          wallet: data.author,
          title: data.title.slice(0, 100), // Truncate for metadata
          type: "blog_post",
        });
      console.log("Uploaded with group:", uploadResult);
    } else {
      // Fallback: upload without group but with metadata
      console.log("Uploading WITHOUT group (fallback)");
      uploadResult = await pinata.upload.public
        .file(file)
        .keyvalues({
          wallet: data.author,
          title: data.title.slice(0, 100),
          type: "blog_post",
        });
      console.log("Uploaded without group:", uploadResult);
    }

    return NextResponse.json({
      cid: uploadResult.cid,
      groupId: groupId || null,
    }, { status: 200 });
  } catch (error) {
    console.error("IPFS upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload to IPFS" },
      { status: 500 }
    );
  }
}
