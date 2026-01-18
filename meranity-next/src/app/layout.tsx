import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SuiProvider } from "@/providers/SuiProvider";

import "@suiet/wallet-kit/style.css";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Riftify - Decentralized Publishing Platform",
  description:
    "A decentralized publishing platform where your content is truly yours. Write, seal, share, and monetize your creations on the Sui blockchain.",
  openGraph: {
    title: "Riftify - Decentralized Publishing Platform",
    description:
      "A decentralized publishing platform where your content is truly yours. Write, seal, share, and monetize your creations on the Sui blockchain.",
    url: "https://riftify.com",
    siteName: "Riftify",
    images: [
      {
        url: "/riftify-social.jpg",
        width: 1200,
        height: 630,
        alt: "Riftify - Decentralized Publishing Platform",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Riftify - Decentralized Publishing Platform",
    description:
      "A decentralized publishing platform where your content is truly yours. Write, seal, share, and monetize your creations on the Sui blockchain.",
    images: ["/riftify-social.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <SuiProvider>{children}</SuiProvider>
      </body>
    </html>
  );
}
