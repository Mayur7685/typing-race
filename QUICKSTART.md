# Typing Race - Quick Start Guide

A multiplayer typing race game built on Linera microchains.

## Prerequisites

- Rust and Cargo installed
- `wasm32-unknown-unknown` target: `rustup target add wasm32-unknown-unknown`
- Linera CLI tools in your PATH
- Node.js and npm installed

## Backend Setup (Linera)

### 1. Start Local Linera Network

```bash
# From the linera-protocol root directory
export PATH="$PWD/target/debug:$PATH"
source /dev/stdin <<<"$(linera net helper 2>/dev/null)"

# Start local network with faucet
linera net up --with-faucet
```

### 2. Initialize Wallet

```bash
# Set up wallet paths
export LINERA_WALLET="$HOME/.config/linera/wallet.json"
export LINERA_KEYSTORE="$HOME/.config/linera/keystore.json"
export LINERA_STORAGE="rocksdb:$HOME/.config/linera/client.db"

# Initialize wallet
linera wallet init --faucet http://localhost:8080

# Request a chain
linera wallet request-chain
```

### 3. Build and Deploy Application

```bash
# Build the WASM binaries
cd examples/typing-race
cargo build --release --target wasm32-unknown-unknown

# Publish and create the application
LINERA_APPLICATION_ID=$(linera publish-and-create \
  ../../target/wasm32-unknown-unknown/release/typing_race_{contract,service}.wasm \
  --json-argument "null")

echo "Application ID: $LINERA_APPLICATION_ID"

# Get your chain ID
CHAIN_ID=$(linera wallet show | grep "Public Key" -A 1 | tail -1 | awk '{print $1}')
echo "Chain ID: $CHAIN_ID"
```

### 4. Start Linera Service

```bash
# Start the node service
linera service --port 8080
```

The GraphQL endpoint will be available at:
`http://localhost:8080/chains/{CHAIN_ID}/applications/{APPLICATION_ID}`

## Frontend Setup

### 1. Configure Environment

```bash
cd web

# Copy and edit .env file
cp .env.example .env

# Edit .env with your values:
# VITE_APPLICATION_ID=<your_application_id>
# VITE_CHAIN_ID=<your_chain_id>
# VITE_NODE_SERVICE_URL=http://localhost:8080
```

### 2. Install Dependencies and Run

```bash
npm install
npm run dev
```

The frontend will be available at: **http://localhost:3000/**

## How to Play

1. **Create Profile**: Enter a username (3-20 characters)
2. **Create or Join Room**: 
   - Create a room with custom text
   - Or join an existing room with a room code
3. **Wait in Lobby**: Host can start when 2+ players are ready
4. **Race**: Type the text as fast and accurately as possible
5. **View Results**: See final rankings and your stats

## Features

- Real-time multiplayer racing
- Live WPM and accuracy tracking
- Player profiles with XP and levels
- Race history and statistics
- On-chain leaderboards

## Troubleshooting

### Frontend can't connect to backend
- Verify Linera service is running on port 8080
- Check that APPLICATION_ID and CHAIN_ID in .env are correct
- Ensure the GraphQL endpoint is accessible

### Operations not processing
- Wait a few seconds after submitting operations
- Check Linera service logs for errors
- Verify wallet has sufficient balance

### Build errors
- Ensure all dependencies are installed
- Check Rust toolchain is up to date
- Verify wasm32-unknown-unknown target is installed

## Development

### Backend (Rust)
- Contract: `src/contract.rs`
- Service: `src/service.rs`
- State: `src/state.rs`
- Types: `src/lib.rs`

### Frontend (React + TypeScript)
- Components: `web/src/components/`
- GraphQL: `web/src/lib/`
- Types: `web/src/types/`

## Architecture

The application uses Linera's microchain architecture:
- **Player Chains**: Store individual player profiles and stats
- **Room State**: Manages game rooms and race progress
- **GraphQL Service**: Exposes queries and mutations for the frontend

For more details, see the design document in `.kiro/specs/typing-race-multiplayer/design.md`
