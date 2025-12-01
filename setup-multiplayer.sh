#!/bin/bash
set -e

echo "🎮 Setting Up True Multiplayer (Multi-Chain)"
echo "============================================"
echo ""

# Check if Linera network is running
if ! ps aux | grep "linera net up" | grep -v grep > /dev/null; then
    echo "❌ Linera network not running"
    echo "Please start it first with: linera net up --testing-prng-seed 37"
    exit 1
fi

echo "✅ Linera network is running"
echo ""

# Set environment variables
export LINERA_WALLET="/var/folders/9h/21lql6v12k348_r6lwz6qy0h0000gn/T/.tmphDIMwh/wallet_0.json"
export LINERA_KEYSTORE="/var/folders/9h/21lql6v12k348_r6lwz6qy0h0000gn/T/.tmphDIMwh/keystore_0.json"
export LINERA_STORAGE="rocksdb:/var/folders/9h/21lql6v12k348_r6lwz6qy0h0000gn/T/.tmphDIMwh/client_0.db"

# Get chain IDs
echo "📋 Getting available chains..."
CHAINS=($(linera wallet show 2>&1 | grep -E "^│ [0-9a-f]{64}" | awk '{print $2}'))

if [ ${#CHAINS[@]} -lt 2 ]; then
    echo "❌ Need at least 2 chains. Found: ${#CHAINS[@]}"
    echo "Creating additional chain..."
    linera open-chain --to-new-chain
    CHAINS=($(linera wallet show 2>&1 | grep -E "^│ [0-9a-f]{64}" | awk '{print $2}'))
fi

CHAIN_1="${CHAINS[0]}"
CHAIN_2="${CHAINS[1]}"

echo "✅ Chain 1 (Player 1): $CHAIN_1"
echo "✅ Chain 2 (Player 2): $CHAIN_2"
echo ""

# Get existing application ID from .env file
echo "📦 Checking existing deployments..."
if [ -f "web/.env" ]; then
    APP_ID_1=$(grep "VITE_APPLICATION_ID" web/.env | cut -d'=' -f2)
    echo "✅ Application on Chain 1: $APP_ID_1"
else
    echo "❌ Application not found. Please deploy first using deploy-local.sh"
    exit 1
fi
echo ""

# Deploy on Chain 2
echo "🚀 Deploying application on Chain 2..."
echo "This will create a separate instance for Player 2..."
echo ""

# Build if needed
if [ ! -f "../target/wasm32-unknown-unknown/release/typing_race_contract.wasm" ]; then
    echo "Building WASM binaries..."
    cargo build --release --target wasm32-unknown-unknown
fi

# Note: We can't deploy while service is running due to DB lock
echo "⚠️  NOTE: The Linera service must be stopped to deploy on a new chain"
echo ""
read -p "Stop the Linera service now? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Deployment cancelled. Stop the service manually and run this script again."
    exit 1
fi

# Stop service
echo "Stopping Linera service..."
pkill -f "linera service" || true
sleep 2

# Deploy on Chain 2
echo "Deploying on Chain 2..."
APP_ID_2=$(linera publish-and-create \
  ../target/wasm32-unknown-unknown/release/typing_race_{contract,service}.wasm \
  --json-argument "null" \
  $CHAIN_2 2>&1 | tail -1)

echo "✅ Application deployed on Chain 2: $APP_ID_2"
echo ""

# Restart service
echo "🌐 Restarting Linera service..."
linera service --port 8080 &
SERVICE_PID=$!
sleep 3

echo "✅ Service restarted (PID: $SERVICE_PID)"
echo ""

# Create .env files for both players
echo "📝 Creating environment files..."

cat > web/.env << EOF
# Player 1 Configuration
VITE_APPLICATION_ID=$APP_ID_1
VITE_CHAIN_ID=$CHAIN_1
VITE_NODE_SERVICE_URL=http://localhost:8080
EOF

cat > web/.env.player2 << EOF
# Player 2 Configuration  
VITE_APPLICATION_ID=$APP_ID_2
VITE_CHAIN_ID=$CHAIN_2
VITE_NODE_SERVICE_URL=http://localhost:8080
EOF

echo "✅ Created web/.env (Player 1)"
echo "✅ Created web/.env.player2 (Player 2)"
echo ""

echo "🎉 Multi-Chain Setup Complete!"
echo "=============================="
echo ""
echo "📋 Next Steps:"
echo ""
echo "1️⃣  Start Player 1 Frontend (Terminal 1):"
echo "   cd web"
echo "   npm run dev -- --port 3001"
echo ""
echo "2️⃣  Start Player 2 Frontend (Terminal 2):"
echo "   cd web"
echo "   mv .env .env.backup"
echo "   mv .env.player2 .env"
echo "   npm run dev -- --port 3002"
echo "   # After testing, restore: mv .env.backup .env"
echo ""
echo "3️⃣  Test Multiplayer:"
echo "   • Player 1: http://localhost:3001/ (Chain 1)"
echo "   • Player 2: http://localhost:3002/ (Chain 2)"
echo "   • Each player creates their own profile"
echo "   • Player 1 creates a room"
echo "   • Player 2 joins with room code"
echo "   • Race together! 🏁"
echo ""
echo "💡 Tip: Each player is on their own chain with their own profile!"
echo ""
