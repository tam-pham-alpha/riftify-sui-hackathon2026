import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

interface CTASectionProps {
  ctaLink: string;
  title?: string;
  description?: string;
}

export function CTASection({
  ctaLink,
  title = "Ready to share your work?",
  description = "Join creators building their audience on the blockchain.",
}: CTASectionProps) {
  return (
    <div className="mx-auto max-w-screen-2xl sys-container">
      <Card className="relative overflow-hidden text-white border-0">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url(https://images.unsplash.com/photo-1653569746987-8c1c63b2ffe2?q=80&w=2070&auto=format&fit=crop)",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-blue-900/60 to-purple-900/60" />
        <CardContent className="relative flex flex-col items-center text-center space-y-4 md:space-y-6 py-10 md:py-16 px-4 md:px-8">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold">
            {title}
          </h2>
          <p className="text-sm md:text-lg text-white/90 max-w-2xl">
            {description}
          </p>
          <Link href={ctaLink}>
            <Button
              size="lg"
              variant="secondary"
              className="text-sm md:text-base"
            >
              Get Started
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
