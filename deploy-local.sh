#!/bin/bash
set -e

echo "🚀 Deploying Typing Race to Local Linera Network"
echo "================================================"

# Set up paths
export PATH="$PWD/../../target/debug:$PATH"

# Check if linera is available
if ! command -v linera &> /dev/null; then
    echo "❌ Error: linera command not found"
    echo "Please build linera first: cd ../.. && cargo build"
    exit 1
fi

# Set up wallet paths
export LINERA_WALLET="$HOME/.config/linera/wallet_typing_race.json"
export LINERA_KEYSTORE="$HOME/.config/linera/keystore_typing_race.json"
export LINERA_STORAGE="rocksdb:$HOME/.config/linera/client_typing_race.db"

echo ""
echo "📦 Step 1: Starting local Linera network..."
# Kill any existing linera processes
pkill -f "linera proxy" || true
pkill -f "linera server" || true
sleep 1

# Start local network (this will run in background)
linera net up --testing-prng-seed 37 &
NETWORK_PID=$!
sleep 3

echo ""
echo "💰 Step 2: Initializing wallet..."
# Initialize wallet with local faucet
linera wallet init --with-new-chain --faucet http://localhost:8080

# Get chain info
CHAIN_ID=$(linera wallet show | grep "Chain ID" | head -1 | awk '{print $3}')
echo "Chain ID: $CHAIN_ID"

echo ""
echo "🔨 Step 3: Building WASM binaries..."
cd ../..
cargo build --release --target wasm32-unknown-unknown --package typing-race

echo ""
echo "📤 Step 4: Publishing and creating application..."
cd examples/typing-race

LINERA_APPLICATION_ID=$(linera publish-and-create \
  ../../target/wasm32-unknown-unknown/release/typing_race_{contract,service}.wasm \
  --json-argument "null" 2>&1 | grep -o 'e[0-9a-f]\{63\}' | head -1)

if [ -z "$LINERA_APPLICATION_ID" ]; then
    echo "❌ Failed to get application ID"
    exit 1
fi

echo "Application ID: $LINERA_APPLICATION_ID"

echo ""
echo "🌐 Step 5: Starting Linera service..."
# Start service in background
linera service --port 8080 &
SERVICE_PID=$!
sleep 2

echo ""
echo "✅ Deployment Complete!"
echo "======================="
echo ""
echo "Backend GraphQL Endpoint:"
echo "http://localhost:8080/chains/$CHAIN_ID/applications/$LINERA_APPLICATION_ID"
echo ""
echo "Update your web/.env file with:"
echo "VITE_APPLICATION_ID=$LINERA_APPLICATION_ID"
echo "VITE_CHAIN_ID=$CHAIN_ID"
echo "VITE_NODE_SERVICE_URL=http://localhost:8080"
echo ""
echo "Frontend is running at: http://localhost:3000"
echo ""
echo "To stop services:"
echo "  kill $NETWORK_PID $SERVICE_PID"
echo "  or run: pkill -f linera"
