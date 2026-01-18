"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ConnectButton } from "@suiet/wallet-kit";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  PenSquare,
  Menu,
  Home,
  Newspaper,
  Info,
  BookOpen,
  Music,
  Video,
  Users,
} from "lucide-react";
import { useState } from "react";
import { ProfileDropdown } from "./ProfileDropdown";

export function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  const navItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/explore", label: "Explore", icon: Newspaper },
    { href: "/blogs", label: "Blogs", icon: BookOpen },
    { href: "/music", label: "Music", icon: Music },
    { href: "/videos", label: "Videos", icon: Video },
    { href: "/users", label: "Creators", icon: Users },
    { href: "/about", label: "About", icon: Info },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 md:h-16 max-w-screen-2xl items-center justify-between px-4 md:px-0 mx-auto sys-container">
        {/* Logo and Navigation */}
        <div className="flex items-center gap-1">
          <Link href="/" className="flex items-center space-x-2 mr-8">
            <span className="text-xl md:text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Riftify
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 ml-2">
            <Link href="/explore">
              <Button
                variant="ghost"
                size="default"
                className={`cursor-pointer gap-2 ${
                  pathname === "/explore"
                    ? "text-blue-600"
                    : "text-black/80 hover:text-blue-600"
                }`}
              >
                <Newspaper className="h-4 w-4" />
                Explore
              </Button>
            </Link>
            <Link href="/users">
              <Button
                variant="ghost"
                size="default"
                className={`cursor-pointer gap-2 ${
                  pathname === "/users"
                    ? "text-purple-600"
                    : "text-black/80 hover:text-purple-600"
                }`}
              >
                <Users className="h-4 w-4" />
                Creators
              </Button>
            </Link>
            <Link href="/blogs">
              <Button
                variant="ghost"
                size="default"
                className={`cursor-pointer gap-2 ${
                  pathname === "/blogs"
                    ? "text-green-600"
                    : "text-black/80 hover:text-green-600"
                }`}
              >
                <BookOpen className="h-4 w-4" />
                Blogs
              </Button>
            </Link>
            <Link href="/music">
              <Button
                variant="ghost"
                size="default"
                className={`cursor-pointer gap-2 ${
                  pathname === "/music"
                    ? "text-pink-600"
                    : "text-black/80 hover:text-pink-600"
                }`}
              >
                <Music className="h-4 w-4" />
                Music
              </Button>
            </Link>
            <Link href="/videos">
              <Button
                variant="ghost"
                size="default"
                className={`cursor-pointer gap-2 ${
                  pathname === "/videos"
                    ? "text-red-600"
                    : "text-black/80 hover:text-red-600"
                }`}
              >
                <Video className="h-4 w-4" />
                Videos
              </Button>
            </Link>
            <Link href="/about">
              <Button
                variant="ghost"
                size="default"
                className={`cursor-pointer gap-2 ${
                  pathname === "/about"
                    ? "text-orange-600"
                    : "text-black/80 hover:text-orange-600"
                }`}
              >
                <Info className="h-4 w-4" />
                About
              </Button>
            </Link>
          </nav>
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-2 md:gap-3">
          {/* Desktop Write Button */}
          <Link href="/blogs/create" className="hidden md:block">
            <Button
              size="default"
              className="cursor-pointer write-button-highlight"
            >
              <PenSquare className="mr-2 h-4 w-4" />
              Create
            </Button>
          </Link>

          {/* Connect Button - smaller on mobile */}
          <div className="wallet-connect-wrapper">
            <ConnectButton label="Connect Wallet" />
          </div>

          {/* Profile Dropdown - shows when connected */}
          <ProfileDropdown />

          {/* Mobile Menu */}
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon" className="h-9 w-9">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px] sm:w-[320px]">
              <SheetHeader>
                <SheetTitle className="text-left bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Riftify
                </SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-2 mt-6">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                  >
                    <Button
                      variant="ghost"
                      className="w-full justify-start gap-3 h-12 text-base"
                    >
                      <item.icon className="h-5 w-5" />
                      {item.label}
                    </Button>
                  </Link>
                ))}
                <div className="h-px bg-border my-2" />
                <Link href="/blogs/create" onClick={() => setIsOpen(false)}>
                  <Button className="w-full justify-start gap-3 h-12 text-base">
                    <PenSquare className="h-5 w-5" />
                    Write Post
                  </Button>
                </Link>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
