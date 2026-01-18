import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PenSquare, Users, Coins } from "lucide-react";

export function FeaturesSection() {
  return (
    <div className="mx-auto max-w-screen-2xl sys-container">
      <h2 className="text-2xl md:text-3xl font-bold text-center mb-8 md:mb-12">
        Create. Seal & Publish. Earn.
      </h2>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-6">
        <Card className="border-0 shadow-sm">
          <CardHeader className="p-4 md:p-6">
            <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg bg-blue-500/10 flex items-center justify-center mb-3 md:mb-4">
              <PenSquare className="h-5 w-5 md:h-6 md:w-6 text-blue-600" />
            </div>
            <CardTitle className="text-base md:text-lg">Create</CardTitle>
            <CardDescription className="text-xs md:text-sm sm:block">
              Write blogs, share music, upload videos, or any content you want
              to&nbsp;create.
            </CardDescription>
          </CardHeader>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="p-4 md:p-6">
            <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg bg-purple-500/10 flex items-center justify-center mb-3 md:mb-4">
              <Users className="h-5 w-5 md:h-6 md:w-6 text-purple-600" />
            </div>
            <CardTitle className="text-base md:text-lg">
              Seal & Publish
            </CardTitle>
            <CardDescription className="text-xs md:text-sm sm:block">
              Encrypt with access policies and publish to decentralized storage
              on Walrus/IPFS.
            </CardDescription>
          </CardHeader>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="p-4 md:p-6">
            <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg bg-amber-500/10 flex items-center justify-center mb-3 md:mb-4">
              <Coins className="h-5 w-5 md:h-6 md:w-6 text-amber-600" />
            </div>
            <CardTitle className="text-base md:text-lg">Earn</CardTitle>
            <CardDescription className="text-xs md:text-sm sm:block">
              Monetize through subscriptions, tips, and NFT editions. Get paid
              directly from your&nbsp;audience.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
