#!/usr/bin/env bash

# Extract package IDs from Sui deployment output and save to JSON
# Usage: 
#   ./extract-package-ids.sh [network] [log_file]
#   ./extract-package-ids.sh testnet /tmp/deploy.log
#   ./extract-package-ids.sh devnet
# Default: devnet, reads from Pub.*.toml files

set -e

# Get network from argument or default to devnet
NETWORK=${1:-devnet}
LOG_FILE="${2:-}"

# Validate network
if [[ ! "$NETWORK" =~ ^(devnet|testnet|mainnet|localnet)$ ]]; then
  echo "Error: Invalid network '$NETWORK'"
  echo "Usage: $0 [devnet|testnet|mainnet|localnet] [log_file]"
  exit 1
fi

OUTPUT_FILE="package-ids.${NETWORK}.json"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Extracting Package IDs (${NETWORK})${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

if [ -z "$LOG_FILE" ] || [ ! -f "$LOG_FILE" ]; then
  if [ -n "$LOG_FILE" ]; then
    echo -e "${YELLOW}Warning: Log file not found: $LOG_FILE${NC}"
  fi
  echo "Reading from Pub.${NETWORK}.toml files instead..."
  echo ""
  
  # Extract from Pub.*.toml files
  POLICY_CORE=$(grep -A 1 "published-at" ./policy_core/Pub.${NETWORK}.toml 2>/dev/null | grep -o "0x[a-f0-9]*" | head -1 || echo "")
  USER_PROFILE=$(grep -A 1 "published-at" ./user_profile/Pub.${NETWORK}.toml 2>/dev/null | grep -o "0x[a-f0-9]*" | head -1 || echo "")
  BLOG_POST_NFT=$(grep -A 1 "published-at" ./blog_post_nft/Pub.${NETWORK}.toml 2>/dev/null | grep -o "0x[a-f0-9]*" | head -1 || echo "")
  ACCESS_POLICIES=$(grep -A 1 "published-at" ./access_policies/Pub.${NETWORK}.toml 2>/dev/null | grep -o "0x[a-f0-9]*" | head -1 || echo "")
else
  # Extract from deployment log
  echo "Parsing deployment log: $LOG_FILE"
  echo ""
  
  # Extract package IDs from "Published Objects" section
  POLICY_CORE=$(grep -A 20 "policy_core" "$LOG_FILE" | grep "PackageID:" | grep -o "0x[a-f0-9]*" | head -1 || echo "")
  USER_PROFILE=$(grep -A 20 "user_profile" "$LOG_FILE" | grep "PackageID:" | grep -o "0x[a-f0-9]*" | head -1 || echo "")
  BLOG_POST_NFT=$(grep -A 20 "blog_post_nft" "$LOG_FILE" | grep "PackageID:" | grep -o "0x[a-f0-9]*" | head -1 || echo "")
  ACCESS_POLICIES=$(grep -A 20 "access_policies" "$LOG_FILE" | grep "PackageID:" | grep -o "0x[a-f0-9]*" | head -1 || echo "")
fi

# If modules are deployed together, they share the same package ID
# Check if all modules are in one package
if [ -n "$LOG_FILE" ] && [ -f "$LOG_FILE" ]; then
  ALL_MODULES_PACKAGE=$(grep -B 5 "blog_post_nft.*user_profile" "$LOG_FILE" 2>/dev/null | grep "PackageID:" | grep -o "0x[a-f0-9]*" | head -1 || echo "")
  
  if [ -n "$ALL_MODULES_PACKAGE" ]; then
    echo -e "${GREEN}✓ All modules deployed in single package${NC}"
    POLICY_CORE="$ALL_MODULES_PACKAGE"
    USER_PROFILE="$ALL_MODULES_PACKAGE"
    BLOG_POST_NFT="$ALL_MODULES_PACKAGE"
    ACCESS_POLICIES="$ALL_MODULES_PACKAGE"
  fi
fi

# Display extracted IDs
echo -e "${BLUE}Extracted Package IDs:${NC}"
echo "  POLICY_CORE:     ${POLICY_CORE:-NOT_FOUND}"
echo "  USER_PROFILE:    ${USER_PROFILE:-NOT_FOUND}"
echo "  BLOG_POST_NFT:   ${BLOG_POST_NFT:-NOT_FOUND}"
echo "  ACCESS_POLICIES: ${ACCESS_POLICIES:-NOT_FOUND}"
echo ""

# Create JSON file
cat > "$OUTPUT_FILE" << EOF
{
  "POLICY_CORE": "${POLICY_CORE:-NOT_FOUND}",
  "USER_PROFILE": "${USER_PROFILE:-NOT_FOUND}",
  "BLOG_POST_NFT": "${BLOG_POST_NFT:-NOT_FOUND}",
  "ACCESS_POLICIES": "${ACCESS_POLICIES:-NOT_FOUND}",
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "network": "${NETWORK}"
}
EOF

echo -e "${GREEN}✓ Package IDs saved to: $OUTPUT_FILE${NC}"
echo ""
cat "$OUTPUT_FILE"
echo ""

echo ""
echo -e "${GREEN}Done!${NC}"
