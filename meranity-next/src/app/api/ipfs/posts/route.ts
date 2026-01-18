import { NextResponse } from "next/server";
import { pinata } from "@/lib/pinata";

/**
 * GET /api/ipfs/posts
 * List all blog posts from Pinata (across all wallets)
 */
export async function GET() {
  try {
    // List all files with type=blog_post metadata
    const files = await pinata.files.public.list().keyvalues({
      type: "blog_post",
    });

    // Format response - sorted by newest first
    const posts = (files.files || [])
      .map((file) => ({
        id: file.cid, // Use CID as ID
        cid: file.cid,
        name: file.name,
        size: file.size,
        created_at: new Date(file.created_at).getTime(),
        author: file.keyvalues?.wallet || "",
        title: file.keyvalues?.title || file.name,
      }))
      .sort((a, b) => b.created_at - a.created_at);

    return NextResponse.json({
      posts,
      count: posts.length,
    }, { status: 200 });
  } catch (error) {
    console.error("IPFS posts list error:", error);
    return NextResponse.json(
      { error: "Failed to list posts", posts: [], count: 0 },
      { status: 500 }
    );
  }
}
