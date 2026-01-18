import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BookOpen, Music, Video } from "lucide-react";
import Link from "next/link";

export function ContentTypesSection() {
  return (
    <div className="mx-auto max-w-screen-2xl sys-container">
      <div className="text-center mb-8 md:mb-12">
        <h2 className="text-2xl md:text-3xl font-bold mb-3 md:mb-4">
          What You Can Create
        </h2>
        <p className="text-sm md:text-base text-muted-foreground max-w-2xl mx-auto">
          Riftify supports diverse content formats, giving creators the freedom
          to express themselves across multiple mediums.
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <Link href="/blogs">
          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
            <CardHeader className="p-4 md:p-6">
              <div className="w-12 h-12 md:w-14 md:h-14 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center mb-3 md:mb-4">
                <BookOpen className="h-6 w-6 md:h-7 md:w-7 text-white" />
              </div>
              <CardTitle className="text-lg md:text-xl mb-2">
                Blogs & Articles
              </CardTitle>
              <CardDescription className="text-xs md:text-sm">
                Share your thoughts, insights, and stories through written
                content. From personal blogs to in-depth articles, your words
                have power.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/music">
          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
            <CardHeader className="p-4 md:p-6">
              <div className="w-12 h-12 md:w-14 md:h-14 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mb-3 md:mb-4">
                <Music className="h-6 w-6 md:h-7 md:w-7 text-white" />
              </div>
              <CardTitle className="text-lg md:text-xl mb-2">
                Music & Audio
              </CardTitle>
              <CardDescription className="text-xs md:text-sm">
                Publish your original tracks, albums, and audio content. Connect
                directly with fans and monetize your music on your terms.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/videos">
          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
            <CardHeader className="p-4 md:p-6">
              <div className="w-12 h-12 md:w-14 md:h-14 rounded-lg bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center mb-3 md:mb-4">
                <Video className="h-6 w-6 md:h-7 md:w-7 text-white" />
              </div>
              <CardTitle className="text-lg md:text-xl mb-2">
                Short-Drama Videos
              </CardTitle>
              <CardDescription className="text-xs md:text-sm">
                Create compelling short-form video dramas and series. Engage
                audiences with visual storytelling that captivates and
                entertains.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
      </div>
    </div>
  );
}
