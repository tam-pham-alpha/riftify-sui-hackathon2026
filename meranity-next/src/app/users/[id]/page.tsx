"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  MapPin,
  Calendar,
  Link as LinkIcon,
  Share2,
  MoreHorizontal,
  BookOpen,
  Music,
  Video,
  Clock,
  Play,
  Bell,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export default function UserDetailPage() {
  const [activeTab, setActiveTab] = useState<"blogs" | "music" | "videos">(
    "blogs"
  );

  // Sample user data
  const user = {
    name: "Sarah Chen",
    username: "@sarahchen",
    avatar: "https://avatar.vercel.sh/sarah",
    coverImage:
      "https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=1200&h=300&fit=crop",
    bio: "Web3 writer and blockchain enthusiast. Exploring the future of decentralized content creation and helping creators take control of their work.",
    location: "San Francisco, CA",
    website: "sarahchen.xyz",
    joinedDate: "January 2025",
    followers: "12.5K",
    following: "342",
    verified: true,

    blogs: [
      {
        image:
          "https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=800&h=450&fit=crop",
        title: "The Future of Decentralized Content",
        description:
          "Exploring how blockchain technology is reshaping content creation.",
        time: "5 min read",
      },
      {
        image:
          "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&h=450&fit=crop",
        title: "Writing in the Web3 Era",
        description:
          "A comprehensive guide to publishing on decentralized platforms.",
        time: "8 min read",
      },
      {
        image:
          "https://images.unsplash.com/photo-1471107340929-a87cd0f5b5f3?w=800&h=450&fit=crop",
        title: "Monetizing Your Words",
        description: "Practical strategies for earning from your writing.",
        time: "6 min read",
      },
    ],

    music: [] as Array<{ image: string; title: string; time: string }>,
    videos: [] as Array<{ image: string; title: string; time: string }>,
  };

  return (
    <MainLayout>
      <div className="w-full">
        {/* Cover Image */}
        <div className="w-full h-[200px] md:h-[300px] relative overflow-hidden bg-gradient-to-br from-blue-500 to-purple-600">
          <img
            src={user.coverImage}
            alt="Cover"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Profile Header */}
        <div className="mx-auto max-w-screen-2xl sys-container px-4 md:px-8">
          <div className="relative">
            {/* Avatar */}
            <div className="absolute -top-16 md:-top-20">
              <Avatar className="h-32 w-32 md:h-40 md:w-40 border-4 border-background">
                <AvatarImage src={user.avatar} />
                <AvatarFallback className="text-4xl">
                  {user.name.slice(0, 2)}
                </AvatarFallback>
              </Avatar>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end pt-4 gap-2 flex-wrap">
              <Button variant="outline" size="sm">
                <Share2 className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                className="gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                <Bell className="h-4 w-4" />
                Subscribe
              </Button>
              <Button size="sm" variant="outline">
                Follow
              </Button>
            </div>
          </div>

          {/* User Info */}
          <div className="mt-4 md:mt-12 mb-6">
            <div className="mb-3">
              <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
                {user.name}
                {user.verified && (
                  <svg
                    className="h-6 w-6 text-blue-500"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                  </svg>
                )}
              </h1>
              <p className="text-muted-foreground">{user.username}</p>
            </div>

            <p className="text-base mb-4 max-w-2xl">{user.bio}</p>

            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-4">
              {user.location && (
                <div className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  <span>{user.location}</span>
                </div>
              )}
              {user.website && (
                <div className="flex items-center gap-1">
                  <LinkIcon className="h-4 w-4" />
                  <a
                    href={`https://${user.website}`}
                    className="hover:underline text-blue-600"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {user.website}
                  </a>
                </div>
              )}
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                <span>Joined {user.joinedDate}</span>
              </div>
            </div>

            <div className="flex items-center gap-6 text-sm">
              <div>
                <span className="font-semibold">{user.followers}</span>
                <span className="text-muted-foreground ml-1">Followers</span>
              </div>
              <div>
                <span className="font-semibold">{user.following}</span>
                <span className="text-muted-foreground ml-1">Following</span>
              </div>
            </div>
          </div>

          <Separator className="mb-6" />

          {/* Content Tabs */}
          <div className="w-full mb-12">
            {/* Tab Navigation */}
            <div className="flex items-center gap-2 mb-6 border-b">
              <Button
                variant={activeTab === "blogs" ? "default" : "ghost"}
                className="gap-2 rounded-b-none"
                onClick={() => setActiveTab("blogs")}
              >
                <BookOpen className="h-4 w-4" />
                Blogs ({user.blogs.length})
              </Button>
              <Button
                variant={activeTab === "music" ? "default" : "ghost"}
                className="gap-2 rounded-b-none"
                onClick={() => setActiveTab("music")}
              >
                <Music className="h-4 w-4" />
                Music ({user.music.length})
              </Button>
              <Button
                variant={activeTab === "videos" ? "default" : "ghost"}
                className="gap-2 rounded-b-none"
                onClick={() => setActiveTab("videos")}
              >
                <Video className="h-4 w-4" />
                Videos ({user.videos.length})
              </Button>
            </div>

            {/* Blogs Content */}
            {activeTab === "blogs" && (
              <div>
                {user.blogs.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                    {user.blogs.map((blog, i) => (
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
                ) : (
                  <Card className="text-center py-12">
                    <CardContent>
                      <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">No blogs yet</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {/* Music Content */}
            {activeTab === "music" && (
              <div>
                {user.music.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                    {user.music.map((music, i) => (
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
                            <CardTitle className="text-base md:text-lg line-clamp-2">
                              {music.title}
                            </CardTitle>
                            <CardDescription className="text-xs md:text-sm">
                              {music.time}
                            </CardDescription>
                          </CardHeader>
                        </Card>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <Card className="text-center py-12">
                    <CardContent>
                      <Music className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">No music yet</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {/* Videos Content */}
            {activeTab === "videos" && (
              <div>
                {user.videos.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                    {user.videos.map((video, i) => (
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
                            <CardTitle className="text-base md:text-lg line-clamp-2">
                              {video.title}
                            </CardTitle>
                          </CardHeader>
                        </Card>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <Card className="text-center py-12">
                    <CardContent>
                      <Video className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">No videos yet</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
