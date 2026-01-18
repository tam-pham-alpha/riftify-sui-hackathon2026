#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Default upgrade order - respects dependency graph
# When upgrading, you must upgrade in the SAME order as deployment
DEFAULT_UPGRADE_ORDER=(
  "mera"
  "user_profile"
  "mera_vault"
  "mera_lfg_nft"
  "blog_post_nft"
  "game_t2earn"
)

# Parse command line arguments
NETWORK="testnet"
CUSTOM_PACKAGES=""

while [[ $# -gt 0 ]]; do
  case $1 in
    --packages)
      CUSTOM_PACKAGES="$2"
      shift 2
      ;;
    --network)
      NETWORK="$2"
      shift 2
      ;;
    *)
      # Assume first positional arg is network for backward compatibility
      NETWORK="$1"
      shift
      ;;
  esac
done

# Configuration
GAS_BUDGET=100000000
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

# Set upgrade order
if [ -n "$CUSTOM_PACKAGES" ]; then
  # Convert comma-separated string to array
  IFS=',' read -ra UPGRADE_ORDER <<< "$CUSTOM_PACKAGES"
  echo -e "${YELLOW}Using custom package list: ${UPGRADE_ORDER[*]}${NC}"
else
  UPGRADE_ORDER=("${DEFAULT_UPGRADE_ORDER[@]}")
  echo -e "${BLUE}Using default upgrade order${NC}"
fi

# Load existing deployment addresses
DEPLOYMENT_FILE="$SCRIPT_DIR/deployments.$NETWORK.env"

if [ ! -f "$DEPLOYMENT_FILE" ]; then
    echo -e "${RED}Error: Deployment file not found: $DEPLOYMENT_FILE${NC}"
    echo -e "${YELLOW}Please run deploy-all.sh first.${NC}"
    exit 1
fi

# Source the deployment file to get package IDs
source "$DEPLOYMENT_FILE"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Upgrading All Packages on $NETWORK${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check if sui client is available
if ! command -v sui &> /dev/null; then
    echo -e "${RED}Error: sui client not found. Please install Sui CLI.${NC}"
    exit 1
fi

# Check active network
ACTIVE_ENV=$(sui client active-env 2>/dev/null)
echo -e "${YELLOW}Active Sui environment: $ACTIVE_ENV${NC}"
echo -e "${YELLOW}Upgrading on: $NETWORK${NC}"
echo ""

read -p "Continue with upgrade? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}Upgrade cancelled.${NC}"
    exit 0
fi

echo ""

# Package addresses storage for new versions
declare -A NEW_PACKAGES
FAILED_PACKAGES=()
UPGRADED_COUNT=0

for pkg in "${UPGRADE_ORDER[@]}"; do
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}Upgrading: $pkg${NC}"
    echo -e "${BLUE}========================================${NC}"
    
    # Get the old package ID
    VAR_NAME=$(echo "$pkg" | tr '[:lower:]' '[:upper:]' | tr '-' '_')
    OLD_PACKAGE_ID_VAR="${VAR_NAME}_PACKAGE_ID"
    OLD_PACKAGE_ID="${!OLD_PACKAGE_ID_VAR}"
    
    if [ -z "$OLD_PACKAGE_ID" ]; then
        echo -e "${YELLOW}⚠ No existing deployment found for $pkg, skipping...${NC}"
        echo ""
        continue
    fi
    
    echo -e "${YELLOW}Old Package ID: $OLD_PACKAGE_ID${NC}"
    
    PKG_DIR="$SCRIPT_DIR/$pkg"
    
    if [ ! -d "$PKG_DIR" ]; then
        echo -e "${RED}✗ Package directory not found: $PKG_DIR${NC}"
        FAILED_PACKAGES+=("$pkg")
        continue
    fi
    
    cd "$PKG_DIR" || exit 1
    
    # Run sui client upgrade
    echo "Upgrading package..."
    UPGRADE_OUTPUT=$(sui client upgrade --gas-budget $GAS_BUDGET --json 2>&1)
    
    if [ $? -eq 0 ]; then
        # Extract new package ID from JSON output
        NEW_PACKAGE_ID=$(echo "$UPGRADE_OUTPUT" | jq -r '.objectChanges[] | select(.type == "published") | .packageId' 2>/dev/null)
        
        if [ -n "$NEW_PACKAGE_ID" ] && [ "$NEW_PACKAGE_ID" != "null" ]; then
            NEW_PACKAGES[$pkg]=$NEW_PACKAGE_ID
            echo -e "${GREEN}✓ $pkg upgraded successfully${NC}"
            echo -e "${GREEN}  New Package ID: $NEW_PACKAGE_ID${NC}"
            UPGRADED_COUNT=$((UPGRADED_COUNT + 1))
        else
            echo -e "${RED}✗ Failed to extract new package ID for $pkg${NC}"
            FAILED_PACKAGES+=("$pkg")
        fi
    else
        echo -e "${RED}✗ Upgrade failed for $pkg${NC}"
        echo -e "${RED}Error output:${NC}"
        echo "$UPGRADE_OUTPUT"
        FAILED_PACKAGES+=("$pkg")
    fi
    
    echo ""
    cd "$SCRIPT_DIR" || exit 1
done

# Update deployment file with new addresses
if [ ${#NEW_PACKAGES[@]} -gt 0 ]; then
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}Updating Deployment Addresses${NC}"
    echo -e "${BLUE}========================================${NC}"
    
    # Backup old deployment file
    cp "$DEPLOYMENT_FILE" "$DEPLOYMENT_FILE.backup.$(date +%Y%m%d_%H%M%S)"
    
    # Create updated deployment file
    {
        echo "# Deployment to $NETWORK (Upgraded)"
        echo "# Generated at: $(date)"
        echo "# Network: $ACTIVE_ENV"
        echo ""
        
        for pkg in "${UPGRADE_ORDER[@]}"; do
            VAR_NAME=$(echo "$pkg" | tr '[:lower:]' '[:upper:]' | tr '-' '_')
            
            # Use new package ID if upgraded, otherwise keep old one
            if [ -n "${NEW_PACKAGES[$pkg]}" ]; then
                echo "${VAR_NAME}_PACKAGE_ID=${NEW_PACKAGES[$pkg]}"
            else
                OLD_ID_VAR="${VAR_NAME}_PACKAGE_ID"
                OLD_ID="${!OLD_ID_VAR}"
                if [ -n "$OLD_ID" ]; then
                    echo "${VAR_NAME}_PACKAGE_ID=$OLD_ID"
                fi
            fi
        done
    } > "$DEPLOYMENT_FILE"
    
    echo -e "${GREEN}Deployment addresses updated in: $DEPLOYMENT_FILE${NC}"
    echo ""
fi

# Print summary
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Upgrade Summary${NC}"
echo -e "${BLUE}========================================${NC}"
echo -e "Network: ${YELLOW}$NETWORK${NC}"
echo -e "Total packages: ${BLUE}${#UPGRADE_ORDER[@]}${NC}"
echo -e "${GREEN}Successfully upgraded: $UPGRADED_COUNT${NC}"
echo -e "${RED}Failed: ${#FAILED_PACKAGES[@]}${NC}"
echo ""

if [ ${#FAILED_PACKAGES[@]} -gt 0 ]; then
    echo -e "${RED}Failed packages:${NC}"
    for pkg in "${FAILED_PACKAGES[@]}"; do
        echo -e "${RED}  - $pkg${NC}"
    done
    echo ""
    exit 1
else
    if [ $UPGRADED_COUNT -eq 0 ]; then
        echo -e "${YELLOW}No packages were upgraded.${NC}"
    else
        echo -e "${GREEN}🎉 All packages upgraded successfully!${NC}"
        echo ""
        echo -e "${BLUE}Upgraded Packages:${NC}"
        for pkg in "${UPGRADE_ORDER[@]}"; do
            if [ -n "${NEW_PACKAGES[$pkg]}" ]; then
                echo -e "${GREEN}  ✓ $pkg: ${NEW_PACKAGES[$pkg]}${NC}"
            fi
        done
    fi
    echo ""
    exit 0
fi
