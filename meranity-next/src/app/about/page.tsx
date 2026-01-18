"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  PenSquare,
  Users,
  Coins,
  BookOpen,
  Music,
  Video,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { FeaturesSection } from "@/components/features-section";
import { ContentTypesSection } from "@/components/content-types-section";
import { CTASection } from "@/components/cta-section";

export default function AboutPage() {
  return (
    <MainLayout>
      <section className="w-full py-8 md:py-16">
        <div className="mx-auto max-w-screen-2xl sys-container">
          {/* Hero */}
          <div className="text-center">
            <h1 className="text-3xl md:text-5xl font-bold mb-4">
              About{" "}
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Riftify
              </span>
            </h1>
            <p className="text-base md:text-xl text-muted-foreground max-w-2xl mx-auto">
              A decentralized publishing platform built on Sui blockchain,
              giving creators true ownership of their content.
            </p>
          </div>
        </div>
      </section>

      <section className="w-full px-4 md:px-8 py-12 md:py-16">
        <FeaturesSection />
      </section>

      {/* Content Types Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-16 bg-muted/50">
        <ContentTypesSection />
      </section>

      {/* CTA Section */}
      <section className="w-full px-4 md:px-8 py-12 md:py-20 pb-24 md:pb-20">
        <CTASection ctaLink="/blogs/create" />
      </section>
    </MainLayout>
  );
}
