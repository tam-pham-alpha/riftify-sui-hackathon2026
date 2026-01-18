# Meranity

A full-stack Sui blockchain dApp featuring a tap-to-earn game (PUME) and a decentralized content publishing platform. Built on sui-dapp-starter v0.8.0.

**Status:** Active Development (Testnet)
**License:** MIT (code), CC-BY 4.0 (graphics)

---

## Quick Overview

Meranity combines two interconnected applications:

**PUME Game** (`web/`) - Tap-to-earn gaming experience with blockchain-backed rewards and referral mechanics (Gatsby 5 + React 18)

**Meranity Platform** (`meranity-next/`) - Decentralized content publishing with NFT-based monetization and access control (Next.js 16 + React 19)

Both applications share a unified token system (MERA) and smart contract infrastructure on the Sui blockchain.

---

## Installation

```bash
# Clone the repository
git clone <repo-url>
cd meranity

# Install dependencies
pnpm install

# Set up environment files
cp .env.example .env.testnet
# Edit .env.testnet with actual contract IDs
```

## Getting Started

### Start PUME Game
```bash
# Development server (with hot reload)
pnpm web:dev

# Open http://localhost:8000 in your browser
```

### Start Meranity Platform
```bash
# Development server
pnpm meranity:dev

# Open http://localhost:3000 in your browser
```

### Work with Smart Contracts
```bash
# Test contracts
pnpm contracts:test

# Build contracts
pnpm contracts:build

# Deploy to testnet (after setup)
pnpm contracts:deploy:testnet
```


## Key Commands

```bash
# Development
pnpm dev                    # Start PUME game
pnpm web:dev               # Start PUME specifically
pnpm meranity:dev          # Start Meranity platform
pnpm localnet:start        # Start local Sui network

# Building
pnpm build                 # Build all packages
pnpm web:build             # Build PUME for production
pnpm meranity:build        # Build Meranity for production

# Quality Assurance
pnpm test                  # Run contract tests
pnpm lint                  # Lint frontend code
pnpm format                # Format code

# Testing
pnpm contracts:test        # Test Move contracts
pnpm localnet:faucet <ADDRESS>  # Get testnet SUI
```

## Environment Configuration

### For PUME Game (web/)

Create `.env.testnet` or `.env.mainnet`:
```bash
GATSBY_T2EARN_PACKAGE_ID=0x...
GATSBY_T2EARN_GAME_CONFIG_OBJ_ID=0x...
GATSBY_T2EARN_VAULT_CONFIG_OBJ_ID=0x...
GATSBY_PUME_LFG_CONFIG_OBJ_ID=0x...
GATSBY_ENV=testnet
```

### For Meranity Platform (meranity-next/)

Set environment variables:
```bash
NEXT_PUBLIC_BLOG_PACKAGE_ID=0x...
NEXT_PUBLIC_GAME_CONFIG_ID=0x...
NEXT_PUBLIC_NETWORK=testnet
```
