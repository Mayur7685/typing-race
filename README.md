# Typing Race Game

A multiplayer typing racing game built on Linera protocol where players compete to type text the fastest with the highest accuracy.

## How It Works

Players can:
- **Create Race**: Start a new typing race with custom text
- **Submit Result**: Complete a race and submit WPM (words per minute) and accuracy
- **View Leaderboard**: See all results for active and completed races
- **End Race**: Creator can close a race to prevent new submissions

All game state is stored on-chain, ensuring transparency and immutability of results.

## Setup and Deployment

### Prerequisites

Make sure you have the Linera tools in your PATH:

```bash
export PATH="$PWD/../linera-protocol/target/debug:$PATH"
source /dev/stdin <<<"$(linera net helper 2>/dev/null)"
```

### Start Local Network

```bash
LINERA_FAUCET_PORT=8079
LINERA_FAUCET_URL=http://localhost:$LINERA_FAUCET_PORT
linera_spawn linera net up --with-faucet --faucet-port $LINERA_FAUCET_PORT
```

### Initialize Wallet

```bash
export LINERA_WALLET="$HOME/.config/linera/wallet.json"
export LINERA_KEYSTORE="$HOME/.config/linera/keystore.json"
export LINERA_STORAGE="rocksdb:$HOME/.config/linera/client.db"

linera wallet init --faucet $LINERA_FAUCET_URL

INFO=($(linera wallet request-chain --faucet $LINERA_FAUCET_URL))
CHAIN="${INFO[0]}"
OWNER="${INFO[1]}"
```

### Build and Deploy

```bash
cd typing-race
cargo build --release --target wasm32-unknown-unknown

LINERA_APPLICATION_ID=$(linera publish-and-create \
  ../linera-protocol/examples/target/wasm32-unknown-unknown/release/typing_race_{contract,service}.wasm \
  --json-argument "null")

echo "Application ID: $LINERA_APPLICATION_ID"
```

## GraphQL API

### Create a Race

```graphql
mutation {
  createRace(text: "The quick brown fox jumps over the lazy dog")
}
```

### Submit Result

```graphql
mutation {
  submitResult(raceId: 0, wpm: 85, accuracy: 98)
}
```

### Query Active Races

```graphql
query {
  activeRaces {
    id
    text
    creator
    isActive
    results {
      player
      wpm
      accuracy
      completionTime
    }
  }
}
```

### Query Specific Race

```graphql
query {
  race(id: 0) {
    id
    text
    results {
      player
      wpm
      accuracy
    }
  }
}
```

## Frontend Integration

The frontend will be built with React + MetaMask (similar to the counter example). See the `web` directory for the implementation.
