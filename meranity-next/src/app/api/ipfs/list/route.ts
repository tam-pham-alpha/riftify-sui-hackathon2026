import { NextResponse, type NextRequest } from "next/server";
import { pinata } from "@/lib/pinata";

/**
 * GET /api/ipfs/list?wallet=0x...
 * List all posts from a specific wallet address
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const wallet = searchParams.get("wallet");

    if (!wallet) {
      return NextResponse.json(
        { error: "Missing wallet parameter" },
        { status: 400 }
      );
    }

    // Find the group for this wallet
    const groupName = `wallet-${wallet.slice(0, 8)}...${wallet.slice(-6)}`;

    try {
      const groups = await pinata.groups.public.list().name(groupName);

      if (!groups.groups || groups.groups.length === 0) {
        // No group found = no posts from this wallet
        return NextResponse.json({ files: [], count: 0 }, { status: 200 });
      }

      const groupId = groups.groups[0].id;

      // List files in the group
      const files = await pinata.files.public.list().group(groupId);

      // Format response
      const posts = files.files?.map((file) => ({
        cid: file.cid,
        name: file.name,
        size: file.size,
        created_at: file.created_at,
        keyvalues: file.keyvalues,
      })) || [];

      return NextResponse.json({
        files: posts,
        count: posts.length,
        groupId,
        groupName,
      }, { status: 200 });
    } catch (error) {
      console.error("Error listing files:", error);
      return NextResponse.json({ files: [], count: 0 }, { status: 200 });
    }
  } catch (error) {
    console.error("IPFS list error:", error);
    return NextResponse.json(
      { error: "Failed to list files" },
      { status: 500 }
    );
  }
}
