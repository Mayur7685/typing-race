# Typing Race - Complete Setup Guide

## Prerequisites

1. **Rust and Cargo** - Install from https://rustup.rs/
2. **Linera CLI tools** - Built from linera-protocol repository
3. **Node.js and pnpm** - For the frontend
4. **wasm32 target** - `rustup target add wasm32-unknown-unknown`

## Step 1: Build Linera Tools

From the linera-protocol repository root:

```bash
cd linera-protocol
cargo build --release
export PATH="$PWD/target/debug:$PATH"
source /dev/stdin <<<"$(linera net helper 2>/dev/null)"
```

## Step 2: Start Local Linera Network

```bash
# Set up faucet
export LINERA_FAUCET_PORT=8079
export LINERA_FAUCET_URL=http://localhost:$LINERA_FAUCET_PORT

# Start network with faucet
linera_spawn linera net up --with-faucet --faucet-port $LINERA_FAUCET_PORT
```

## Step 3: Initialize Wallet

```bash
# Set wallet paths
export LINERA_WALLET="$HOME/.config/linera/wallet.json"
export LINERA_KEYSTORE="$HOME/.config/linera/keystore.json"
export LINERA_STORAGE="rocksdb:$HOME/.config/linera/client.db"

# Initialize wallet
linera wallet init --faucet $LINERA_FAUCET_URL

# Request a chain
INFO=($(linera wallet request-chain --faucet $LINERA_FAUCET_URL))
export CHAIN="${INFO[0]}"
export OWNER="${INFO[1]}"

echo "Chain ID: $CHAIN"
echo "Owner: $OWNER"
```

## Step 4: Build and Deploy the Application

```bash
cd typing-race

# Build the WASM binaries
cargo build --release --target wasm32-unknown-unknown

# Publish and create application
export LINERA_APPLICATION_ID=$(linera publish-and-create \
  ../linera-protocol/examples/target/wasm32-unknown-unknown/release/typing_race_{contract,service}.wasm \
  --json-argument "null")

echo "Application ID: $LINERA_APPLICATION_ID"
```

## Step 5: Start the Node Service

```bash
# Start the service on port 8080
linera service --port 8080 &

# Wait for service to start
sleep 2
```

## Step 6: Test with GraphQL

You can test the application using GraphQL queries:

```bash
# Create a race
curl -X POST http://localhost:8080/chains/$CHAIN/applications/$LINERA_APPLICATION_ID \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { createRace(text: \"The quick brown fox\") }"
  }'

# Query active races
curl -X POST http://localhost:8080/chains/$CHAIN/applications/$LINERA_APPLICATION_ID \
  -H "Content-Type: application/json" \
  -d '{
    "query": "query { activeRaces { id text creator isActive } }"
  }'
```

## Step 7: Setup Frontend

```bash
cd web

# Create .env file
cat > .env << EOF
VITE_APPLICATION_ID=$LINERA_APPLICATION_ID
VITE_CHAIN_ID=$CHAIN
VITE_NODE_SERVICE_URL=http://localhost:8080
EOF

# Install dependencies
pnpm install

# Start development server
pnpm dev
```

The frontend will be available at http://localhost:3000

## Step 8: Connect MetaMask

1. Open the app in your browser
2. Click "Connect MetaMask"
3. Approve the connection in MetaMask
4. You're ready to race!

## Usage

### Create a Race
1. Enter custom text or use a sample text
2. Click "Create Race"
3. Wait for transaction confirmation

### Join a Race
1. Browse active races
2. Click "Start Race" on any race card
3. Type the text as fast and accurately as possible
4. Submit your result when complete

### View Leaderboard
Each race card shows the top 3 results with WPM and accuracy scores.

## Troubleshooting

### Build Errors
- Ensure you're in the linera-protocol/examples directory when building
- Check that wasm32-unknown-unknown target is installed
- Verify Cargo.toml workspace dependencies are correct

### Connection Issues
- Verify the node service is running on port 8080
- Check that LINERA_APPLICATION_ID and CHAIN are set correctly
- Ensure MetaMask is connected to the correct network

### Transaction Failures
- Make sure you have sufficient balance on your chain
- Verify the application ID is correct
- Check node service logs for errors

## Development

### Run Tests
```bash
cargo test
```

### Format Code
```bash
cargo fmt
```

### Check Code
```bash
cargo clippy
```

## Next Steps

- Add multiplayer real-time racing
- Implement difficulty levels
- Add achievements and rewards
- Create tournament mode
- Add token rewards for winners
