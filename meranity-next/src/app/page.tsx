"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  ArrowRight,
  BookOpen,
  Users,
  Zap,
  Coins,
  PenSquare,
  User,
  Music,
  Video,
  Play,
} from "lucide-react";
import Link from "next/link";
import { FeaturesSection } from "@/components/features-section";
import { ContentTypesSection } from "@/components/content-types-section";
import { CTASection } from "@/components/cta-section";

export default function Home() {
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const words = ["thoughts", "music", "videos"];

  const gradientColors = {
    thoughts: "from-blue-500 to-cyan-500",
    music: "from-purple-500 to-pink-500",
    videos: "from-orange-500 to-red-500",
  };

  const currentGradient =
    gradientColors[words[currentWordIndex] as keyof typeof gradientColors];

  useEffect(() => {
    const currentWord = words[currentWordIndex];
    const typingSpeed = isDeleting ? 50 : 100;
    const pauseAfterWord = 2000;

    const timeout = setTimeout(() => {
      if (!isDeleting && displayedText === currentWord) {
        // Pause before deleting
        setTimeout(() => setIsDeleting(true), pauseAfterWord);
      } else if (isDeleting && displayedText === "") {
        // Move to next word
        setIsDeleting(false);
        setCurrentWordIndex((prev) => (prev + 1) % words.length);
      } else if (isDeleting) {
        // Delete character
        setDisplayedText(currentWord.substring(0, displayedText.length - 1));
      } else {
        // Type character
        setDisplayedText(currentWord.substring(0, displayedText.length + 1));
      }
    }, typingSpeed);

    return () => clearTimeout(timeout);
  }, [displayedText, isDeleting, currentWordIndex]);

  return (
    <MainLayout>
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @keyframes blink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
      `,
        }}
      />
      {/* Hero Section */}
      <section className="w-full py-18 md:py-32 lg:py-38 relative overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1559762691-617a33825bc6?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
            alt="Background"
            className="w-full h-full object-cover opacity-100"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/10 via-background/50 to-background"></div>
        </div>

        <div className="flex flex-col items-center justify-center text-center space-y-6 md:space-y-8 mx-auto max-w-screen-2xl sys-container px-4 md:px-8 relative z-10">
          <div className="space-y-3 md:space-y-4 max-w-3xl">
            <h1 className="text-2xl sm:text-2xl md:text-4xl lg:text-5xl font-bold tracking-tight leading-none">
              Publish your&nbsp;
              <span className="inline-block bg-white/80 backdrop-blur-sm px-4 py-2 rounded-lg transition-all duration-300">
                <span
                  className={`bg-gradient-to-r ${currentGradient} bg-clip-text text-transparent transition-all duration-300`}
                >
                  {displayedText}
                  <span
                    className={`inline-block w-0.5 h-[0.8em] bg-gradient-to-r ${currentGradient} ml-1 animate-[blink_1s_ease-in-out_infinite] transition-all duration-300`}
                    style={{ animation: "blink 1s step-end infinite" }}
                  ></span>
                </span>
              </span>{" "}
              on
              <br />
              <span className="inline-block bg-white/60 backdrop-blur-sm px-4 py-2 rounded-lg">
                <span className="bg-gradient-to-r from-purple-500 to-blue-500 bg-clip-text text-transparent">
                  Sui&nbsp;blockchain
                </span>
              </span>
            </h1>
            <p className="text-base sm:text-lg md:text-xl text-foreground max-w-2xl mx-auto px-2">
              A decentralized publishing platform where your content is truly
              yours. Create, seal, publish, and monetize your creations.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto px-4 sm:px-0">
            <Link href="/create" className="w-full sm:w-auto">
              <Button
                size="lg"
                className="text-base w-full sm:w-auto cursor-pointer"
              >
                Start Creating
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/explore" className="w-full sm:w-auto">
              <Button
                size="lg"
                variant="outline"
                className="text-base w-full sm:w-auto cursor-pointer"
              >
                Explore Stories
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section - 2x2 grid on mobile, 4 columns on desktop */}
      <section className="w-full px-4 md:px-8 py-12 md:py-16 bg-muted/50">
        <ContentTypesSection />
      </section>

      {/* Content Types Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-16">
        <FeaturesSection />
      </section>

      {/* Featured Posts Section - Horizontal scroll on mobile */}
      <section className="w-full py-12 md:py-16 bg-muted/50">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <div className="flex items-center justify-between mb-6 md:mb-8 px-4 md:px-0">
            <h2 className="text-2xl md:text-3xl font-bold">Featured Content</h2>
            <Link href="/explore">
              <Button variant="ghost" size="sm" className="text-sm">
                View All
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </div>

          {/* Featured stories grid */}
          <div className="px-4 md:px-0">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
              {[
                {
                  image:
                    "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&h=450&fit=crop",
                  title: "The Art of Digital Storytelling",
                  description:
                    "Exploring new ways to craft compelling narratives in the digital age.",
                  author: "Sarah Chen",
                  time: "2 days ago",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=800&h=450&fit=crop",
                  title: "Web3 and the Creator Economy",
                  description:
                    "How blockchain technology is empowering creators to monetize their work.",
                  author: "Alex Rivera",
                  time: "3 days ago",
                },
                {
                  image:
                    "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=800&h=450&fit=crop",
                  title: "Building in Public: A Journey",
                  description:
                    "Lessons learned from sharing my creative process with the world.",
                  author: "Jordan Kim",
                  time: "5 days ago",
                },
              ].map((item, i) => (
                <Link key={i} href={`/blogs/${i + 1}`}>
                  <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer pt-0 gap-0 py-0">
                    <div
                      className="aspect-video bg-cover bg-center bg-no-repeat"
                      style={{ backgroundImage: `url(${item.image})` }}
                    />
                    <CardHeader className="p-4 md:p-6">
                      <div className="flex items-center gap-3 mb-2 md:mb-3">
                        <Avatar className="h-7 w-7 md:h-8 md:w-8">
                          <AvatarImage
                            src={`https://avatar.vercel.sh/${item.author}`}
                          />
                          <AvatarFallback>
                            {item.author.slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="text-xs md:text-sm">
                          <p className="font-medium">{item.author}</p>
                          <p className="text-muted-foreground">{item.time}</p>
                        </div>
                      </div>
                      <CardTitle className="text-base md:text-lg line-clamp-2">
                        {item.title}
                      </CardTitle>
                      <CardDescription className="text-xs md:text-sm line-clamp-2 md:line-clamp-3">
                        {item.description}
                      </CardDescription>
                    </CardHeader>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Music Section */}
      <section className="w-full py-12 md:py-16 bg-muted/50">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <div className="flex items-center justify-between mb-6 md:mb-8 px-4 md:px-0">
            <h2 className="text-2xl md:text-3xl font-bold">Featured Music</h2>
            <Link href="/music">
              <Button variant="ghost" size="sm" className="text-sm">
                View All
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="px-4 md:px-0">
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
        </div>
      </section>

      {/* Featured Videos Section */}
      <section className="w-full py-12 md:py-16">
        <div className="mx-auto max-w-screen-2xl sys-container">
          <div className="flex items-center justify-between mb-6 md:mb-8 px-4 md:px-0">
            <h2 className="text-2xl md:text-3xl font-bold">Featured Videos</h2>
            <Link href="/videos">
              <Button variant="ghost" size="sm" className="text-sm">
                View All
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="px-4 md:px-0">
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
      <section className="w-full px-4 md:px-8 py-12 md:py-20 pb-24 md:pb-20 bg-muted/50">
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
          <PenSquare className="h-6 w-6" />
          <span className="sr-only">Write</span>
        </Button>
      </Link>
    </MainLayout>
  );
}
