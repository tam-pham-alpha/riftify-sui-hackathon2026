"use client";

import {
  WalletProvider,
  SuiTestnetChain,
  SuiMainnetChain,
} from "@suiet/wallet-kit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const queryClient = new QueryClient();

// Get network from env
const network = process.env.NEXT_PUBLIC_SUI_NETWORK || "testnet";

// Configure chains based on env
const chains =
  network === "mainnet"
    ? [SuiMainnetChain, SuiTestnetChain]
    : [SuiTestnetChain, SuiMainnetChain];

export function SuiProvider({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <WalletProvider autoConnect={true} chains={chains}>
        {children}
      </WalletProvider>
    </QueryClientProvider>
  );
}
