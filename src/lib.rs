// Copyright (c) Zefchain Labs, Inc.
// SPDX-License-Identifier: Apache-2.0

use async_graphql::{Enum, Request, Response, SimpleObject};
use linera_sdk::linera_base_types::{AccountOwner, ContractAbi, ServiceAbi, Timestamp};
use serde::{Deserialize, Serialize};

pub struct TypingRaceAbi;

// ============================================================================
// Player Profile Models
// ============================================================================

/// Player profile stored on personal player chain
#[derive(Debug, Clone, Serialize, Deserialize, SimpleObject)]
pub struct PlayerProfile {
    pub username: String,
    pub owner: AccountOwner,
    pub total_races: u32,
    pub best_wpm: u32,
    pub average_wpm: u32,
    pub average_accuracy: u32,
    pub xp: u32,
    pub level: u32,
    pub badges: Vec<Badge>,
    pub created_at: Timestamp,
}

/// Badge earned by player
#[derive(Debug, Clone, Serialize, Deserialize, SimpleObject)]
pub struct Badge {
    pub id: String,
    pub name: String,
    pub description: String,
    pub earned_at: Timestamp,
}

// ============================================================================
// Room Models
// ============================================================================

/// Room state for multiplayer typing race
#[derive(Debug, Clone, Serialize, Deserialize, SimpleObject)]
pub struct Room {
    pub room_code: String,
    pub host: AccountOwner,
    pub text: String,
    pub players: Vec<Player>,
    pub status: RoomStatus,
    pub start_time: Option<Timestamp>,
    pub end_time: Option<Timestamp>,
    pub results: Vec<RaceResult>,
    pub created_at: Timestamp,
}

/// Room status enum
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Enum)]
pub enum RoomStatus {
    Waiting,   // Players can join
    Started,   // Race in progress
    Finished,  // Race completed
}

/// Player in a room
#[derive(Debug, Clone, Serialize, Deserialize, SimpleObject)]
pub struct Player {
    pub player_id: String,
    pub username: String,
    pub owner: AccountOwner,
    pub is_host: bool,
}

/// Real-time race progress for a player
#[derive(Debug, Clone, Serialize, Deserialize, SimpleObject)]
pub struct RaceProgress {
    pub chars_typed: u32,
    pub correct_chars: u32,
    pub current_wpm: u32,
    pub current_accuracy: u32,
    pub progress_percentage: u32,
    pub is_finished: bool,
    pub last_updated: Timestamp,
}

/// Final race result for a player
#[derive(Debug, Clone, Serialize, Deserialize, SimpleObject)]
pub struct RaceResult {
    pub player_id: String,
    pub username: String,
    pub wpm: u32,
    pub accuracy: u32,
    pub completion_time: Timestamp,
    pub time_taken_ms: u64,
    pub rank: u32,
}

/// Summary of a room for listing
#[derive(Debug, Clone, Serialize, Deserialize, SimpleObject)]
pub struct RoomSummary {
    pub room_code: String,
    pub player_count: u32,
    pub host_username: String,
    pub created_at: Timestamp,
}

// ============================================================================
// Operation Enum
// ============================================================================

/// Operations that can be performed on the typing race application
#[derive(Debug, Deserialize, Serialize)]
pub enum Operation {
    // Profile management
    CreateProfile {
        username: String,
    },

    // Room management
    CreateRoom {
        text: String,
    },
    JoinRoom {
        room_code: String,
    },
    LeaveRoom {
        room_code: String,
    },

    // Race control
    StartRace {
        room_code: String,
    },
    SubmitProgress {
        room_code: String,
        chars_typed: u32,
        correct_chars: u32,
    },
    FinishRace {
        room_code: String,
        final_wpm: u32,
        final_accuracy: u32,
    },

    // Cross-chain message handling
    ReceivePlayerJoined {
        room_code: String,
        player: Player,
    },
    ReceiveRaceStarted {
        room_code: String,
        start_time: Timestamp,
    },
    ReceivePlayerFinished {
        room_code: String,
        player_id: String,
        result: RaceResult,
    },
    ReceiveRaceEnded {
        room_code: String,
        final_leaderboard: Vec<RaceResult>,
    },
    UpdatePlayerStats {
        total_races: u32,
        best_wpm: u32,
        xp_earned: u32,
        new_badges: Vec<Badge>,
    },
}

// ============================================================================
// Message Enum
// ============================================================================

/// Cross-chain messages for synchronizing state between chains
#[derive(Debug, Deserialize, Serialize)]
pub enum Message {
    // Sent from room chain to player chains
    PlayerJoined {
        room_code: String,
        player: Player,
    },
    RaceStarted {
        room_code: String,
        start_time: Timestamp,
    },
    PlayerFinished {
        room_code: String,
        player_id: String,
        result: RaceResult,
    },
    RaceEnded {
        room_code: String,
        final_leaderboard: Vec<RaceResult>,
    },

    // Sent from player chain to room chain
    JoinRequest {
        room_code: String,
        player: Player,
    },
    ProgressUpdate {
        room_code: String,
        player_id: String,
        progress: RaceProgress,
    },
    FinishNotification {
        room_code: String,
        player_id: String,
        result: RaceResult,
    },

    // Sent from room chain to player chain for stats update
    StatsUpdate {
        total_races: u32,
        best_wpm: u32,
        xp_earned: u32,
        new_badges: Vec<Badge>,
    },
}

// ============================================================================
// Error Types
// ============================================================================

/// Errors that can occur in the typing race application
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum TypingRaceError {
    // Profile errors
    ProfileAlreadyExists,
    ProfileNotFound,
    UsernameAlreadyTaken,
    InvalidUsername,

    // Room errors
    RoomNotFound,
    RoomAlreadyStarted,
    RoomAlreadyFinished,
    InvalidRoomCode,
    RoomFull,
    NotEnoughPlayers,

    // Permission errors
    NotRoomHost,
    NotInRoom,
    AlreadyInAnotherRoom,

    // Race errors
    RaceNotStarted,
    RaceAlreadyFinished,
    AlreadyFinished,
    InvalidProgress,

    // Cross-chain errors
    MessageDeliveryFailed,
    ChainNotFound,

    // General errors
    InvalidOperation,
    InternalError(String),
}

// ============================================================================
// Response Types
// ============================================================================

/// Response for operations that return a string (like room code)
#[derive(Debug, Clone, Serialize, Deserialize, SimpleObject)]
pub struct StringResponse {
    pub value: String,
}

/// Response for profile creation
#[derive(Debug, Clone, Serialize, Deserialize, SimpleObject)]
pub struct ProfileResponse {
    pub success: bool,
    pub profile: Option<PlayerProfile>,
    pub error: Option<String>,
}

/// Response for room creation
#[derive(Debug, Clone, Serialize, Deserialize, SimpleObject)]
pub struct CreateRoomResponse {
    pub success: bool,
    pub room_code: Option<String>,
    pub error: Option<String>,
}

/// Response for joining a room
#[derive(Debug, Clone, Serialize, Deserialize, SimpleObject)]
pub struct JoinRoomResponse {
    pub success: bool,
    pub room: Option<Room>,
    pub error: Option<String>,
}

/// Response for finishing a race
#[derive(Debug, Clone, Serialize, Deserialize, SimpleObject)]
pub struct FinishRaceResponse {
    pub success: bool,
    pub result: Option<RaceResult>,
    pub xp_earned: u32,
    pub new_badges: Vec<Badge>,
    pub error: Option<String>,
}

/// Generic success/error response
#[derive(Debug, Clone, Serialize, Deserialize, SimpleObject)]
pub struct OperationResponse {
    pub success: bool,
    pub error: Option<String>,
}

// ============================================================================
// ABI Implementation
// ============================================================================

impl ContractAbi for TypingRaceAbi {
    type Operation = Operation;
    type Response = OperationResponse;
}

impl ServiceAbi for TypingRaceAbi {
    type Query = Request;
    type QueryResponse = Response;
}
