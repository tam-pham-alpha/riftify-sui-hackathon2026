import { Metadata } from "next";
import PostContent from "./PostContent";
import { getPost } from "@/lib/posts";

// Generate dynamic metadata for social sharing
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  try {
    const post = await getPost(id);

    if (!post) {
      return {
        title: "Post Not Found | Meranity",
        description: "The post you're looking for doesn't exist or has been removed.",
      };
    }

    // Format author name
    const authorName = post.author_name || `${post.author.slice(0, 6)}...${post.author.slice(-4)}`;

    // Build description - use summary if available, otherwise generate from title
    const description = post.summary || `Read "${post.title}" by ${authorName} on Meranity - a decentralized blogging platform on Sui blockchain.`;

    // Build thumbnail URL - use Walrus aggregator if thumbnail is a blob ID
    let imageUrl: string | undefined;
    if (post.thumbnail) {
      // Check if thumbnail is a full URL or a Walrus blob ID
      if (post.thumbnail.startsWith("http")) {
        imageUrl = post.thumbnail;
      } else {
        // Walrus blob ID - build aggregator URL
        const aggregatorUrl = process.env.NEXT_PUBLIC_WALRUS_AGGREGATOR_URL || "https://aggregator.walrus-testnet.walrus.space";
        imageUrl = `${aggregatorUrl}/v1/blobs/${post.thumbnail}`;
      }
    }

    const metadata: Metadata = {
      title: `${post.title} | Meranity`,
      description,
      authors: [{ name: authorName }],
      openGraph: {
        type: "article",
        title: post.title,
        description,
        siteName: "Meranity",
        publishedTime: new Date(post.created_at).toISOString(),
        authors: [authorName],
        ...(imageUrl && {
          images: [
            {
              url: imageUrl,
              width: 1200,
              height: 630,
              alt: post.title,
            },
          ],
        }),
      },
      twitter: {
        card: imageUrl ? "summary_large_image" : "summary",
        title: post.title,
        description,
        ...(imageUrl && { images: [imageUrl] }),
      },
    };

    return metadata;
  } catch (error) {
    console.error("Error generating metadata:", error);
    return {
      title: "Post | Meranity",
      description: "View post on Meranity - decentralized blogging platform on Sui blockchain.",
    };
  }
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PostContent postId={id} />;
}
