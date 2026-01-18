"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CTASection } from "@/components/cta-section";
import Link from "next/link";
import {
  PenLine,
  Clock,
  Play,
  Music as MusicIcon,
  Video,
  BookOpen,
} from "lucide-react";

export default function ExplorePage() {
  return (
    <MainLayout>
      <section className="w-full py-12 md:py-16">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <div className="flex items-center justify-between mb-6 md:mb-8 px-4 md:px-0">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold">Explore</h2>
              <p className="text-sm md:text-base text-muted-foreground mt-1">
                Discover content from the community
              </p>
            </div>
          </div>

          {/* Blogs Section */}
          <div className="px-4 md:px-0 mb-12 md:mb-16">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <BookOpen className="h-6 w-6 text-blue-600" />
                <h3 className="text-xl md:text-2xl font-bold">
                  Blogs & Articles
                </h3>
              </div>
              <Link href="/blogs">
                <Button variant="ghost" size="sm">
                  View All
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
              {[
                {
                  image:
                    "https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=800&h=450&fit=crop",
                  title: "The Future of Decentralized Content",
                  description:
                    "Exploring how blockchain technology is reshaping the way we create, share, and monetize written content.",
                  author: "Sarah Chen",
                  time: "5 min read",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&h=450&fit=crop",
                  title: "Writing in the Web3 Era",
                  description:
                    "A comprehensive guide to publishing your blog on decentralized platforms.",
                  author: "Alex Rivera",
                  time: "8 min read",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1471107340929-a87cd0f5b5f3?w=800&h=450&fit=crop",
                  title: "Monetizing Your Words",
                  description:
                    "Practical strategies for earning from your writing through tips and subscriptions.",
                  author: "Jordan Kim",
                  time: "6 min read",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?w=800&h=450&fit=crop",
                  title: "Building Your Author Brand",
                  description:
                    "How to establish yourself as a thought leader on blockchain platforms.",
                  author: "Emma Watson",
                  time: "7 min read",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1501504905252-473c47e087f8?w=800&h=450&fit=crop",
                  title: "Long-Form Content That Converts",
                  description:
                    "Techniques for crafting engaging articles that keep readers hooked.",
                  author: "Marcus Johnson",
                  time: "10 min read",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1456324504439-367cee3b3c32?w=800&h=450&fit=crop",
                  title: "From Blog to Book",
                  description:
                    "Turning your blog posts into a published work using NFTs.",
                  author: "Sofia Martinez",
                  time: "9 min read",
                },
              ].map((blog, i) => (
                <Link key={i} href={`/blogs/${i + 1}`}>
                  <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer pt-0 gap-0 py-0">
                    <div
                      className="relative aspect-video bg-cover bg-center bg-no-repeat"
                      style={{ backgroundImage: `url(${blog.image})` }}
                    >
                      <div className="absolute top-2 right-2 bg-white/90 text-black text-xs px-2 py-1 rounded flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {blog.time}
                      </div>
                    </div>
                    <CardHeader className="p-4 md:p-6">
                      <div className="flex items-center gap-3 mb-2 md:mb-3">
                        <Avatar className="h-7 w-7 md:h-8 md:w-8">
                          <AvatarImage
                            src={`https://avatar.vercel.sh/${blog.author}`}
                          />
                          <AvatarFallback>
                            {blog.author.slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="text-xs md:text-sm">
                          <p className="font-medium">{blog.author}</p>
                        </div>
                      </div>
                      <CardTitle className="text-base md:text-lg line-clamp-2">
                        {blog.title}
                      </CardTitle>
                      <CardDescription className="text-xs md:text-sm line-clamp-2">
                        {blog.description}
                      </CardDescription>
                    </CardHeader>
                  </Card>
                </Link>
              ))}
            </div>
          </div>

          {/* Music Section */}
          <div className="px-4 md:px-0 mb-12 md:mb-16">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <MusicIcon className="h-6 w-6 text-purple-600" />
                <h3 className="text-xl md:text-2xl font-bold">Music & Audio</h3>
              </div>
              <Link href="/music">
                <Button variant="ghost" size="sm">
                  View All
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
              {[
                {
                  image:
                    "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=800&h=800&fit=crop",
                  title: "Midnight Echoes - EP",
                  author: "Luna Beats",
                  time: "5 tracks",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&h=800&fit=crop",
                  title: "Blockchain Symphony",
                  author: "Marcus Johnson",
                  time: "Album",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&h=800&fit=crop",
                  title: "Indie Vibes Collection",
                  author: "The Decentralists",
                  time: "8 tracks",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=800&h=800&fit=crop",
                  title: "Lo-Fi Study Sessions",
                  author: "Chill Waves",
                  time: "12 tracks",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=800&h=800&fit=crop",
                  title: "Web3 Anthems",
                  author: "Crypto Sounds",
                  time: "6 tracks",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1487180144351-b8472da7d491?w=800&h=800&fit=crop",
                  title: "Acoustic Sessions Live",
                  author: "Sofia Martinez",
                  time: "Live Album",
                },
              ].map((music, i) => (
                <Link key={i} href={`/music/${i + 1}`}>
                  <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer pt-0 gap-0 py-0">
                    <div
                      className="relative aspect-square bg-cover bg-center bg-no-repeat group"
                      style={{ backgroundImage: `url(${music.image})` }}
                    >
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center">
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center">
                            <Play
                              className="h-8 w-8 text-black ml-1"
                              fill="black"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                    <CardHeader className="p-4 md:p-6">
                      <div className="flex items-center gap-3 mb-2 md:mb-3">
                        <Avatar className="h-7 w-7 md:h-8 md:w-8">
                          <AvatarImage
                            src={`https://avatar.vercel.sh/${music.author}`}
                          />
                          <AvatarFallback>
                            {music.author.slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="text-xs md:text-sm">
                          <p className="font-medium">{music.author}</p>
                          <p className="text-muted-foreground">{music.time}</p>
                        </div>
                      </div>
                      <CardTitle className="text-base md:text-lg line-clamp-2">
                        {music.title}
                      </CardTitle>
                    </CardHeader>
                  </Card>
                </Link>
              ))}
            </div>
          </div>

          {/* Videos Section */}
          <div className="px-4 md:px-0 mb-12 md:mb-16">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Video className="h-6 w-6 text-orange-600" />
                <h3 className="text-xl md:text-2xl font-bold">
                  Short-Drama Videos
                </h3>
              </div>
              <Link href="/videos">
                <Button variant="ghost" size="sm">
                  View All
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
              {[
                {
                  image:
                    "https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800&h=450&fit=crop",
                  title: "The Last Message - Episode 1",
                  author: "Stellar Studios",
                  time: "15 min",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=800&h=450&fit=crop",
                  title: "Urban Tales: City Lights",
                  author: "Liam Park",
                  time: "12 min",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&h=450&fit=crop",
                  title: "Blockchain Chronicles",
                  author: "Tech Narratives",
                  time: "Series",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=800&h=450&fit=crop",
                  title: "Midnight Cafe",
                  author: "Maya Patel",
                  time: "8 episodes",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=800&h=450&fit=crop",
                  title: "The Creator's Journey",
                  author: "David Lee",
                  time: "10 min",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?w=800&h=450&fit=crop",
                  title: "Parallel Lives",
                  author: "Zara Ahmed",
                  time: "6 episodes",
                },
              ].map((video, i) => (
                <Link key={i} href={`/videos/${i + 1}`}>
                  <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer pt-0 gap-0 py-0">
                    <div
                      className="relative aspect-video bg-cover bg-center bg-no-repeat group"
                      style={{ backgroundImage: `url(${video.image})` }}
                    >
                      <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded">
                        {video.time}
                      </div>
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center">
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center">
                            <Play
                              className="h-8 w-8 text-black ml-1"
                              fill="black"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                    <CardHeader className="p-4 md:p-6">
                      <div className="flex items-center gap-3 mb-2 md:mb-3">
                        <Avatar className="h-7 w-7 md:h-8 md:w-8">
                          <AvatarImage
                            src={`https://avatar.vercel.sh/${video.author}`}
                          />
                          <AvatarFallback>
                            {video.author.slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="text-xs md:text-sm">
                          <p className="font-medium">{video.author}</p>
                        </div>
                      </div>
                      <CardTitle className="text-base md:text-lg line-clamp-2">
                        {video.title}
                      </CardTitle>
                    </CardHeader>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-20 pb-24 md:pb-20">
        <CTASection ctaLink="/blogs/create" />
      </section>

      {/* Mobile Floating Action Button */}
      <Link
        href="/blogs/create"
        className="md:hidden fixed bottom-6 right-4 z-40 shadow-lg"
      >
        <Button
          size="lg"
          className="h-14 w-14 rounded-full p-0 shadow-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
        >
          <PenLine className="h-6 w-6" />
          <span className="sr-only">Create</span>
        </Button>
      </Link>
    </MainLayout>
  );
}
