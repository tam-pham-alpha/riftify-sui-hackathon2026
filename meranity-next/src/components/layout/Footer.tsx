import Link from "next/link";
import { Separator } from "@/components/ui/separator";

export function Footer() {
  return (
    <footer className="border-t border-border/40 bg-background">
      <div className="max-w-screen-2xl px-4 md:px-0 py-8 md:py-10 mx-auto sys-container">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1 space-y-2 md:space-y-3">
            <h3 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Riftify
            </h3>
            <p className="text-xs md:text-sm text-muted-foreground">
              A decentralized publishing platform
            </p>
          </div>

          {/* Platform */}
          <div className="space-y-2 md:space-y-3">
            <h4 className="text-sm font-semibold">Platform</h4>
            <ul className="space-y-1.5 md:space-y-2 text-xs md:text-sm text-muted-foreground">
              <li>
                <Link
                  href="/explore"
                  className="hover:text-blue-600 transition-colors"
                >
                  Explore
                </Link>
              </li>
              <li>
                <Link
                  href="/users"
                  className="hover:text-purple-600 transition-colors"
                >
                  Creators
                </Link>
              </li>
              <li>
                <Link
                  href="/blogs"
                  className="hover:text-green-600 transition-colors"
                >
                  Blogs
                </Link>
              </li>
              <li>
                <Link
                  href="/music"
                  className="hover:text-pink-600 transition-colors"
                >
                  Music
                </Link>
              </li>
              <li>
                <Link
                  href="/videos"
                  className="hover:text-red-600 transition-colors"
                >
                  Videos
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="hover:text-orange-600 transition-colors"
                >
                  About
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div className="space-y-2 md:space-y-3">
            <h4 className="text-sm font-semibold">Resources</h4>
            <ul className="space-y-1.5 md:space-y-2 text-xs md:text-sm text-muted-foreground">
              <li>
                <Link
                  href="/docs"
                  className="hover:text-foreground transition-colors"
                >
                  Docs
                </Link>
              </li>
              <li>
                <Link
                  href="/help"
                  className="hover:text-foreground transition-colors"
                >
                  Help
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="hover:text-foreground transition-colors"
                >
                  Terms
                </Link>
              </li>
            </ul>
          </div>

          {/* Community */}
          <div className="space-y-2 md:space-y-3">
            <h4 className="text-sm font-semibold">Community</h4>
            <ul className="space-y-1.5 md:space-y-2 text-xs md:text-sm text-muted-foreground">
              <li>
                <a href="#" className="hover:text-foreground transition-colors">
                  Twitter
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-foreground transition-colors">
                  Discord
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-foreground transition-colors">
                  GitHub
                </a>
              </li>
            </ul>
          </div>
        </div>

        <Separator className="my-6" />

        <div className="flex flex-col md:flex-row justify-between items-center gap-3 md:gap-4 text-xs md:text-sm text-muted-foreground">
          <p>© 2026 Riftify. All rights reserved.</p>
          <div className="flex gap-4">
            <Link
              href="/privacy"
              className="hover:text-foreground transition-colors"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="hover:text-foreground transition-colors"
            >
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
