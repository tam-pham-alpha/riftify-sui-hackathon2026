#!/usr/bin/env bash

# Parameterized deployment script for 4 core modules
# Usage: ./deploy.sh [network]
# Example: ./deploy.sh testnet
# Default: devnet

set -e

# Get network from argument or default to devnet
NETWORK=${1:-devnet}

# Validate network
if [[ ! "$NETWORK" =~ ^(devnet|testnet|mainnet|localnet)$ ]]; then
  echo "Error: Invalid network '$NETWORK'"
  echo "Usage: $0 [devnet|testnet|mainnet|localnet]"
  exit 1
fi

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Deploying 4 Modules to ${NETWORK}${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Switch to specified network
echo -e "${YELLOW}Switching to ${NETWORK}...${NC}"
sui client switch --env ${NETWORK}

echo ""

# Clean all publication files first
echo -e "${YELLOW}Cleaning existing publication files...${NC}"
rm -f ./policy_core/Pub.${NETWORK}.toml
rm -f ./user_profile/Pub.${NETWORK}.toml
rm -f ./blog_post_nft/Pub.${NETWORK}.toml
rm -f ./access_policies/Pub.${NETWORK}.toml

echo ""

# Deploy each module directly (no output capture)
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Deploying: policy_core${NC}"
echo -e "${BLUE}========================================${NC}"
cd ./policy_core
sui client test-publish --build-env ${NETWORK} --gas-budget 100000000 --skip-dependency-verification
cd ..

echo ""
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Deploying: user_profile${NC}"
echo -e "${BLUE}========================================${NC}"
cd ./user_profile
sui client test-publish --build-env ${NETWORK} --gas-budget 100000000 --skip-dependency-verification
cd ..

echo ""
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Deploying: blog_post_nft${NC}"
echo -e "${BLUE}========================================${NC}"
cd ./blog_post_nft
sui client test-publish --build-env ${NETWORK} --gas-budget 100000000 --with-unpublished-dependencies
cd ..

echo ""
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Deploying: access_policies${NC}"
echo -e "${BLUE}========================================${NC}"
cd ./access_policies
sui client test-publish --build-env ${NETWORK} --gas-budget 200000000 --with-unpublished-dependencies

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  All modules deployed to ${NETWORK}!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${YELLOW}Note: Package IDs are shown in the output above${NC}"
echo -e "${YELLOW}You can extract them from the transaction results${NC}"
