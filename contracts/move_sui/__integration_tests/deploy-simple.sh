#!/usr/bin/env bash

# Simple direct deployment script for 4 core modules to devnet
# No output capture, no prompts - just direct execution

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Deploying 4 Modules to Devnet${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Switch to devnet
echo -e "${YELLOW}Switching to devnet...${NC}"
sui client switch --env devnet

echo ""

# Clean all publication files first
echo -e "${YELLOW}Cleaning existing publication files...${NC}"
rm -f ../policy_core/Pub.devnet.toml
rm -f ../user_profile/Pub.devnet.toml
rm -f ../blog_post_nft/Pub.devnet.toml
rm -f ../access_policies/Pub.devnet.toml

echo ""

# Deploy each module directly (no output capture)
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Deploying: policy_core${NC}"
echo -e "${BLUE}========================================${NC}"
cd ../policy_core
sui client test-publish --build-env devnet --gas-budget 100000000 --skip-dependency-verification

echo ""
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Deploying: user_profile${NC}"
echo -e "${BLUE}========================================${NC}"
cd ../user_profile
sui client test-publish --build-env devnet --gas-budget 100000000 --skip-dependency-verification

echo ""
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Deploying: blog_post_nft${NC}"
echo -e "${BLUE}========================================${NC}"
cd ../blog_post_nft
sui client test-publish --build-env devnet --gas-budget 100000000 --with-unpublished-dependencies

echo ""
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Deploying: access_policies${NC}"
echo -e "${BLUE}========================================${NC}"
cd ../access_policies
sui client test-publish --build-env devnet --gas-budget 200000000 --with-unpublished-dependencies

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  All modules deployed!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${YELLOW}Note: Package IDs are shown in the output above${NC}"
echo -e "${YELLOW}You can extract them from the transaction results${NC}"
