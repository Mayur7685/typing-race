// Copyright (c) Zefchain Labs, Inc.
// SPDX-License-Identifier: Apache-2.0

use async_graphql::SimpleObject;
use linera_sdk::{
    linera_base_types::ChainId,
    views::{
        linera_views, LogView, MapView, RegisterView, RootView, View, ViewStorageContext,
    },
};
use typing_race::{PlayerProfile, RaceProgress, RaceResult, Room};

// ============================================================================
// Player Chain State
// ============================================================================

/// State stored on each player's personal chain
/// Contains profile information and race history
/// NOTE: For MVP, also contains room data. In production, rooms would be on separate chains.
#[derive(RootView, SimpleObject)]
#[view(context = ViewStorageContext)]
pub struct PlayerState {
    /// The player's profile information
    pub profile: RegisterView<Option<PlayerProfile>>,
    
    /// Log of all races the player has participated in
    pub race_history: LogView<RaceResult>,
    
    /// The room code of the room the player is currently in (if any)
    pub active_room: RegisterView<Option<String>>,
    
    /// Map of room_code to Room (MVP: stored locally, should be on separate chain)
    pub rooms: MapView<String, Room>,
    
    /// Counter for generating unique room codes
    pub next_room_id: RegisterView<u64>,
    
    /// Map of player_id to their current race progress
    pub progress_map: MapView<String, RaceProgress>,
}

// ============================================================================
// Room Chain State
// ============================================================================

/// State stored on a room chain
/// Contains all information about a specific game room
#[derive(RootView, SimpleObject)]
#[view(context = ViewStorageContext)]
pub struct RoomState {
    /// The room information (code, host, players, status, etc.)
    pub room: RegisterView<Option<Room>>,
    
    /// Map of player_id to their current race progress
    pub progress_map: MapView<String, RaceProgress>,
}

// ============================================================================
// Application Chain State (Registry)
// ============================================================================

/// State stored on the main application chain
/// Coordinates room creation and tracks active rooms
#[derive(RootView, SimpleObject)]
#[view(context = ViewStorageContext)]
pub struct RegistryState {
    /// Map of room_code to the ChainId where that room is hosted
    pub rooms: MapView<String, ChainId>,
    
    /// Map of AccountOwner to their player chain ChainId
    pub player_profiles: MapView<String, ChainId>,
    
    /// Counter for generating unique room codes
    pub next_room_id: RegisterView<u64>,
}
