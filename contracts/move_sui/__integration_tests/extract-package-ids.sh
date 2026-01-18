#!/usr/bin/env bash

# Extract package IDs from Sui deployment output and save to JSON
# Usage: ./deploy-simple.sh | tee /tmp/deploy.log && ./extract-package-ids.sh /tmp/deploy.log

set -e

LOG_FILE="${1:-/tmp/sui_deploy.log}"
OUTPUT_FILE="package-ids.json"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Extracting Package IDs${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

if [ ! -f "$LOG_FILE" ]; then
  echo -e "${YELLOW}Warning: Log file not found: $LOG_FILE${NC}"
  echo "Reading from Pub.devnet.toml files instead..."
  echo ""
  
  # Extract from Pub.devnet.toml files
  POLICY_CORE=$(grep -A 1 "published-at" ../policy_core/Pub.devnet.toml 2>/dev/null | grep -o "0x[a-f0-9]*" | head -1 || echo "")
  USER_PROFILE=$(grep -A 1 "published-at" ../user_profile/Pub.devnet.toml 2>/dev/null | grep -o "0x[a-f0-9]*" | head -1 || echo "")
  BLOG_POST_NFT=$(grep -A 1 "published-at" ../blog_post_nft/Pub.devnet.toml 2>/dev/null | grep -o "0x[a-f0-9]*" | head -1 || echo "")
  ACCESS_POLICIES=$(grep -A 1 "published-at" ../access_policies/Pub.devnet.toml 2>/dev/null | grep -o "0x[a-f0-9]*" | head -1 || echo "")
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
ALL_MODULES_PACKAGE=$(grep -B 5 "blog_post_nft.*user_profile" "$LOG_FILE" 2>/dev/null | grep "PackageID:" | grep -o "0x[a-f0-9]*" | head -1 || echo "")

if [ -n "$ALL_MODULES_PACKAGE" ]; then
  echo -e "${GREEN}✓ All modules deployed in single package${NC}"
  POLICY_CORE="$ALL_MODULES_PACKAGE"
  USER_PROFILE="$ALL_MODULES_PACKAGE"
  BLOG_POST_NFT="$ALL_MODULES_PACKAGE"
  ACCESS_POLICIES="$ALL_MODULES_PACKAGE"
fi

# Create JSON file
cat > "$OUTPUT_FILE" << EOF
{
  "POLICY_CORE": "${POLICY_CORE:-NOT_FOUND}",
  "USER_PROFILE": "${USER_PROFILE:-NOT_FOUND}",
  "BLOG_POST_NFT": "${BLOG_POST_NFT:-NOT_FOUND}",
  "ACCESS_POLICIES": "${ACCESS_POLICIES:-NOT_FOUND}",
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "network": "devnet"
}
EOF

echo -e "${GREEN}✓ Package IDs extracted to: $OUTPUT_FILE${NC}"
echo ""
cat "$OUTPUT_FILE"
echo ""

# Update test-config.ts
if [ -f "test-config.ts" ]; then
  echo -e "${BLUE}Updating test-config.ts...${NC}"
  
  # Backup original
  cp test-config.ts test-config.ts.bak
  
  # Update package IDs using sed
  if [ -n "$POLICY_CORE" ] && [ "$POLICY_CORE" != "NOT_FOUND" ]; then
    sed -i.tmp "s/POLICY_CORE:.*$/POLICY_CORE:\n    \"$POLICY_CORE\",/" test-config.ts
  fi
  
  if [ -n "$USER_PROFILE" ] && [ "$USER_PROFILE" != "NOT_FOUND" ]; then
    sed -i.tmp "s/USER_PROFILE:.*$/USER_PROFILE:\n    \"$USER_PROFILE\",/" test-config.ts
  fi
  
  if [ -n "$BLOG_POST_NFT" ] && [ "$BLOG_POST_NFT" != "NOT_FOUND" ]; then
    sed -i.tmp "s/BLOG_POST_NFT:.*$/BLOG_POST_NFT:\n    \"$BLOG_POST_NFT\",/" test-config.ts
  fi
  
  if [ -n "$ACCESS_POLICIES" ] && [ "$ACCESS_POLICIES" != "NOT_FOUND" ]; then
    sed -i.tmp "s/ACCESS_POLICIES:.*$/ACCESS_POLICIES:\n    \"$ACCESS_POLICIES\",/" test-config.ts
  fi
  
  rm -f test-config.ts.tmp
  
  echo -e "${GREEN}✓ test-config.ts updated${NC}"
  echo -e "${YELLOW}  Backup saved to: test-config.ts.bak${NC}"
fi

echo ""
echo -e "${GREEN}Done!${NC}"
