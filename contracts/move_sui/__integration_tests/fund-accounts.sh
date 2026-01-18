#!/usr/bin/env bash

# Fund test accounts for integration tests
# These addresses are deterministic and won't change unless seeds are modified

set -e

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Hardcoded test account addresses (deterministic from seeds)
ACCOUNT_1="0x13f96da7e499a3af444e4c056833033cddaa54946940a606c5efd359544c832e"
ACCOUNT_2="0xa2e58475d84023e3f43ecd27e0a2b2677495df085f2715a750175d55c60fd005"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Funding Test Accounts${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Switch to devnet
echo -e "${YELLOW}Switching to devnet...${NC}"
sui client switch --env devnet
echo ""

# Fund account 1
echo -e "${BLUE}Funding Account 1...${NC}"
echo "Address: $ACCOUNT_1"
sui client faucet --address "$ACCOUNT_1"
echo ""

# Wait a bit
sleep 2

# Fund account 2
echo -e "${BLUE}Funding Account 2...${NC}"
echo "Address: $ACCOUNT_2"
sui client faucet --address "$ACCOUNT_2"
echo ""

echo -e "${GREEN}✓ Funding requests sent${NC}"
echo -e "${YELLOW}Note: It may take up to 1 minute for tokens to arrive${NC}"
echo ""
echo "Check balances with:"
echo "  sui client balance --address $ACCOUNT_1"
echo "  sui client balance --address $ACCOUNT_2"
echo ""
