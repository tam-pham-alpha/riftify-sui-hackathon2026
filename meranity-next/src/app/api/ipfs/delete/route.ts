import { NextResponse, type NextRequest } from "next/server";
import { pinata } from "@/lib/pinata";

/**
 * DELETE /api/ipfs/delete
 * Unpin a file from Pinata by CID
 */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const cid = searchParams.get("cid");

    if (!cid) {
      return NextResponse.json(
        { error: "Missing cid parameter" },
        { status: 400 }
      );
    }

    // Find the file by CID to get its ID
    const files = await pinata.files.public.list().cid(cid);

    if (!files.files || files.files.length === 0) {
      return NextResponse.json(
        { error: "File not found", deleted: false },
        { status: 404 }
      );
    }

    const fileId = files.files[0].id;

    // Delete/unpin the file
    await pinata.files.public.delete([fileId]);

    return NextResponse.json({
      success: true,
      deleted: true,
      cid,
    }, { status: 200 });
  } catch (error) {
    console.error("IPFS delete error:", error);
    return NextResponse.json(
      { error: "Failed to delete from IPFS", deleted: false },
      { status: 500 }
    );
  }
}
