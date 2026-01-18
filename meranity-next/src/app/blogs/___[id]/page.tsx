"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Heart,
  Share2,
  Bookmark,
  MessageCircle,
  Clock,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

export default function BlogDetailPage() {
  // Sample blog article data
  const article = {
    title: "The Future of Decentralized Content",
    author: "Sarah Chen",
    publishedDate: "January 8, 2026",
    readTime: "5 min read",
    coverImage:
      "https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=1200&h=600&fit=crop",
    category: "Web3",
    content: `
The landscape of digital content creation is undergoing a profound transformation. As we move deeper into the Web3 era, creators are discovering new ways to own, distribute, and monetize their work without relying on traditional platforms that often take significant cuts of their earnings.

## The Problem with Centralized Platforms

For years, content creators have been at the mercy of centralized platforms. These platforms control distribution, monetization, and even the visibility of content. Algorithm changes can devastate a creator's reach overnight, and platform policies can result in content being removed or accounts being suspended without proper recourse.

The traditional model has several critical flaws:

- **Platform dependency**: Creators build their audience on platforms they don't control
- **Revenue sharing**: Platforms take 30-50% of creator earnings
- **Censorship risks**: Content can be removed or demonetized arbitrarily
- **Data ownership**: Platforms own the relationship with your audience

## Enter Blockchain Technology

Blockchain technology offers a fundamentally different approach. By storing content on decentralized networks and recording ownership on-chain, creators gain true control over their work. This isn't just a technical improvement—it's a paradigm shift in how we think about digital content.

### Key Benefits of Decentralized Content

**True Ownership**: When you publish on a blockchain-based platform, you own your content in a verifiable, immutable way. No platform can take it down, and no algorithm can hide it from your audience.

**Direct Monetization**: Smart contracts enable direct payments from readers to creators. No middlemen, no platform fees eating into your earnings. You set your prices, you keep your revenue.

**Censorship Resistance**: Decentralized storage means your content lives on a distributed network. Even if one node goes down, your work remains accessible. No single entity can censor or remove your content.

**Portable Audience**: Your followers and subscribers are recorded on-chain. If you decide to move to a different platform or build your own, your audience comes with you.

## Real-World Applications

We're already seeing innovative applications of this technology:

**NFT-Based Publishing**: Writers are minting their articles as NFTs, creating limited edition pieces that readers can collect and trade. This adds a new dimension to digital writing—scarcity and collectibility.

**Token-Gated Content**: Creators can offer exclusive content to token holders, building premium communities around their work. This creates sustainable income streams beyond one-time purchases.

**Collaborative Creation**: Smart contracts enable new forms of collaboration, where multiple creators can work together and automatically split revenues based on predetermined agreements.

## Challenges and Considerations

Of course, this new model isn't without challenges. User experience remains a hurdle—connecting wallets and managing crypto can be intimidating for newcomers. Gas fees on some networks can make micropayments impractical. And the technology is still evolving, with new standards and best practices emerging regularly.

But these are growing pains, not fundamental flaws. As the technology matures and user interfaces improve, these barriers will diminish. The core value proposition—true ownership and control of your creative work—remains compelling.

## The Path Forward

The future of content creation is decentralized. Not because blockchain is trendy, but because it solves real problems that creators face every day. It returns power to the people who create value: the writers, artists, musicians, and filmmakers who make the internet worth visiting.

As more creators discover these tools and platforms mature, we'll see a shift in how digital content is created, distributed, and monetized. The platforms that survive will be those that empower creators rather than exploit them.

## Getting Started

If you're a creator interested in exploring decentralized publishing, start small. Experiment with platforms like Riftify that make the technology accessible. Mint a piece of content as an NFT. Offer token-gated content to your most dedicated fans. Learn about smart contracts and how they can automate your business logic.

The tools are here. The infrastructure is being built. The only question is: will you be part of this revolution, or will you watch from the sidelines?

The future of content is being written right now—on the blockchain, by creators who refuse to accept the status quo. Join us.
    `,
  };

  return (
    <MainLayout>
      <article className="w-full">
        {/* Hero Image */}
        <div className="w-full h-[300px] md:h-[500px] relative overflow-hidden">
          <img
            src={article.coverImage}
            alt={article.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
        </div>

        {/* Article Content */}
        <div className="mx-auto max-w-4xl px-4 md:px-8 py-8 md:py-12">
          {/* Category Badge */}
          <div className="mb-4">
            <span className="inline-block px-3 py-1 text-xs font-medium rounded-full bg-blue-500/10 text-blue-600">
              {article.category}
            </span>
          </div>

          {/* Title */}
          <h1 className="text-3xl md:text-5xl font-bold mb-6 leading-tight">
            {article.title}
          </h1>

          {/* Author Info */}
          <div className="flex items-center justify-between flex-wrap gap-4 mb-8">
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                <AvatarImage
                  src={`https://avatar.vercel.sh/${article.author}`}
                />
                <AvatarFallback>{article.author.slice(0, 2)}</AvatarFallback>
              </Avatar>
              <div>
                <Link href="/blogs" className="font-semibold hover:underline">
                  {article.author}
                </Link>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>{article.publishedDate}</span>
                  <span>•</span>
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    <span>{article.readTime}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              <Button size="sm" className="gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                <Sparkles className="h-4 w-4" />
                <span>Mint as NFT</span>
              </Button>
              <Button size="sm" variant="outline" className="gap-2">
                <Heart className="h-4 w-4" />
                <span className="hidden sm:inline">Like</span>
              </Button>
              <Button size="sm" variant="outline" className="gap-2">
                <MessageCircle className="h-4 w-4" />
                <span className="hidden sm:inline">Comment</span>
              </Button>
              <Button size="sm" variant="outline" className="gap-2">
                <Bookmark className="h-4 w-4" />
                <span className="hidden sm:inline">Save</span>
              </Button>
              <Button size="sm" variant="outline">
                <Share2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <Separator className="mb-8" />

          {/* Article Body */}
          <div className="prose prose-lg dark:prose-invert max-w-none">
            {article.content.split("\n\n").map((paragraph, index) => {
              // Handle headings
              if (paragraph.startsWith("## ")) {
                return (
                  <h2
                    key={index}
                    className="text-2xl md:text-3xl font-bold mt-12 mb-4"
                  >
                    {paragraph.replace("## ", "")}
                  </h2>
                );
              }

              // Handle subheadings
              if (paragraph.startsWith("### ")) {
                return (
                  <h3
                    key={index}
                    className="text-xl md:text-2xl font-bold mt-8 mb-3"
                  >
                    {paragraph.replace("### ", "")}
                  </h3>
                );
              }

              // Handle bold paragraphs (starting with **)
              if (paragraph.startsWith("**") && paragraph.includes("**:")) {
                const [title, ...rest] = paragraph.split("**:");
                return (
                  <p
                    key={index}
                    className="text-base md:text-lg leading-relaxed mb-6"
                  >
                    <strong className="font-semibold">
                      {title.replace("**", "")}
                    </strong>
                    {": " + rest.join("**:")}
                  </p>
                );
              }

              // Handle list items
              if (paragraph.startsWith("- **")) {
                const items = paragraph
                  .split("\n- ")
                  .filter((item) => item.trim());
                return (
                  <ul key={index} className="list-disc pl-6 mb-6 space-y-2">
                    {items.map((item, i) => {
                      const cleanItem = item.replace("- ", "");
                      if (cleanItem.includes("**:")) {
                        const [title, desc] = cleanItem.split("**:");
                        return (
                          <li key={i} className="text-base md:text-lg">
                            <strong className="font-semibold">
                              {title.replace("**", "")}
                            </strong>
                            {": " + desc}
                          </li>
                        );
                      }
                      return (
                        <li key={i} className="text-base md:text-lg">
                          {cleanItem}
                        </li>
                      );
                    })}
                  </ul>
                );
              }

              // Regular paragraphs
              if (paragraph.trim()) {
                return (
                  <p
                    key={index}
                    className="text-base md:text-lg leading-relaxed mb-6 text-muted-foreground"
                  >
                    {paragraph}
                  </p>
                );
              }

              return null;
            })}
          </div>

          <Separator className="my-12" />

          {/* Author Bio */}
          <div className="flex items-start gap-4 p-6 rounded-lg bg-muted/50">
            <Avatar className="h-16 w-16">
              <AvatarImage src={`https://avatar.vercel.sh/${article.author}`} />
              <AvatarFallback>{article.author.slice(0, 2)}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h3 className="font-semibold text-lg mb-2">
                About {article.author}
              </h3>
              <p className="text-sm text-muted-foreground mb-3">
                Tech writer and blockchain enthusiast exploring the intersection
                of decentralized technology and creative expression. Passionate
                about empowering creators through Web3.
              </p>
              <Button size="sm" variant="outline">
                Follow
              </Button>
            </div>
          </div>
        </div>
      </article>
    </MainLayout>
  );
}
