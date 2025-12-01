// Copyright (c) Zefchain Labs, Inc.
// SPDX-License-Identifier: Apache-2.0

#![cfg_attr(target_arch = "wasm32", no_main)]
#![recursion_limit = "512"]

mod state;

use linera_sdk::{
    linera_base_types::WithContractAbi, views::{RootView, View}, Contract, ContractRuntime,
};
use typing_race::{Badge, Message, Operation, OperationResponse, Player, PlayerProfile, RaceProgress, RaceResult, Room, RoomStatus, TypingRaceAbi};

use self::state::PlayerState;

pub struct TypingRaceContract {
    state: PlayerState,
    runtime: ContractRuntime<Self>,
}

linera_sdk::contract!(TypingRaceContract);

impl WithContractAbi for TypingRaceContract {
    type Abi = TypingRaceAbi;
}

impl TypingRaceContract {
    /// Generate a unique 6-character alphanumeric room code
    fn generate_room_code(&self, seed: u64) -> String {
        const CHARS: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Excluding confusing chars
        let mut code = String::with_capacity(6);
        let mut n = seed;
        
        for _ in 0..6 {
            let idx = (n % CHARS.len() as u64) as usize;
            code.push(CHARS[idx] as char);
            n /= CHARS.len() as u64;
        }
        
        code
    }
}

impl Contract for TypingRaceContract {
    type Message = Message;
    type InstantiationArgument = ();
    type Parameters = ();
    type EventValue = ();

    async fn load(runtime: ContractRuntime<Self>) -> Self {
        let state = PlayerState::load(runtime.root_view_storage_context())
            .await
            .expect("Failed to load state");
        TypingRaceContract { state, runtime }
    }

    async fn instantiate(&mut self, _argument: ()) {
        self.runtime.application_parameters();
    }

    async fn execute_operation(&mut self, operation: Operation) -> OperationResponse {
        match operation {
            Operation::CreateProfile { username } => {
                // Check if profile already exists
                if self.state.profile.get().is_some() {
                    return OperationResponse {
                        success: false,
                        error: Some("Profile already exists".to_string()),
                    };
                }

                // Validate username (3-20 alphanumeric characters)
                if username.len() < 3 || username.len() > 20 {
                    return OperationResponse {
                        success: false,
                        error: Some("Username must be between 3 and 20 characters".to_string()),
                    };
                }

                if !username.chars().all(|c| c.is_alphanumeric()) {
                    return OperationResponse {
                        success: false,
                        error: Some("Username must contain only alphanumeric characters".to_string()),
                    };
                }

                // Create new profile with zero values
                // Use application_id as the owner identifier (simplified for MVP)
                let app_id = self.runtime.application_id();
                let owner = linera_sdk::linera_base_types::AccountOwner::from(app_id);
                
                let profile = PlayerProfile {
                    username,
                    owner,
                    total_races: 0,
                    best_wpm: 0,
                    average_wpm: 0,
                    average_accuracy: 0,
                    xp: 0,
                    level: 1,
                    badges: vec![],
                    created_at: self.runtime.system_time(),
                };

                // Store profile
                self.state.profile.set(Some(profile));

                OperationResponse {
                    success: true,
                    error: None,
                }
            }
            Operation::CreateRoom { text } => {
                // Check if player has a profile
                let profile = match self.state.profile.get() {
                    Some(p) => p,
                    None => {
                        return OperationResponse {
                            success: false,
                            error: Some("Must create profile first".to_string()),
                        };
                    }
                };

                // Check if player is already in a room
                if self.state.active_room.get().is_some() {
                    return OperationResponse {
                        success: false,
                        error: Some("Already in another room".to_string()),
                    };
                }

                // Generate unique room code
                let room_id = *self.state.next_room_id.get();
                let room_code = self.generate_room_code(room_id);
                
                // Get owner from application_id (simplified for MVP)
                let app_id = self.runtime.application_id();
                let owner = linera_sdk::linera_base_types::AccountOwner::from(app_id);
                
                // Create host player
                let host_player = Player {
                    player_id: owner.to_string(),
                    username: profile.username.clone(),
                    owner,
                    is_host: true,
                };

                // Create new room
                let room = Room {
                    room_code: room_code.clone(),
                    host: owner,
                    text,
                    players: vec![host_player],
                    status: RoomStatus::Waiting,
                    start_time: None,
                    end_time: None,
                    results: vec![],
                    created_at: self.runtime.system_time(),
                };

                // Store room
                self.state.rooms.insert(&room_code, room).expect("Failed to insert room");
                self.state.next_room_id.set(room_id + 1);
                
                // Set active room for player
                self.state.active_room.set(Some(room_code));

                OperationResponse {
                    success: true,
                    error: None,
                }
            }
            Operation::JoinRoom { room_code } => {
                // Check if player has a profile
                let profile = match self.state.profile.get() {
                    Some(p) => p,
                    None => {
                        return OperationResponse {
                            success: false,
                            error: Some("Must create profile first".to_string()),
                        };
                    }
                };

                // Check if player is already in a room
                if self.state.active_room.get().is_some() {
                    return OperationResponse {
                        success: false,
                        error: Some("Already in another room".to_string()),
                    };
                }

                // Get room
                let mut room = match self.state.rooms.get(&room_code).await.expect("Failed to get room") {
                    Some(r) => r,
                    None => {
                        return OperationResponse {
                            success: false,
                            error: Some("Room not found".to_string()),
                        };
                    }
                };

                // Check if room has already started
                if room.status != RoomStatus::Waiting {
                    return OperationResponse {
                        success: false,
                        error: Some("Room has already started".to_string()),
                    };
                }

                // Get owner from application_id (simplified for MVP)
                let app_id = self.runtime.application_id();
                let owner = linera_sdk::linera_base_types::AccountOwner::from(app_id);

                // Check if player is already in the room
                if room.players.iter().any(|p| p.owner == owner) {
                    return OperationResponse {
                        success: false,
                        error: Some("Already in this room".to_string()),
                    };
                }

                // Add player to room
                let player = Player {
                    player_id: owner.to_string(),
                    username: profile.username.clone(),
                    owner,
                    is_host: false,
                };
                room.players.push(player);

                // Update room
                self.state.rooms.insert(&room_code, room).expect("Failed to update room");
                
                // Set active room for player
                self.state.active_room.set(Some(room_code));

                OperationResponse {
                    success: true,
                    error: None,
                }
            }
            Operation::LeaveRoom { room_code } => {
                // Get owner from application_id (simplified for MVP)
                let app_id = self.runtime.application_id();
                let owner = linera_sdk::linera_base_types::AccountOwner::from(app_id);

                // Get room
                let mut room = match self.state.rooms.get(&room_code).await.expect("Failed to get room") {
                    Some(r) => r,
                    None => {
                        return OperationResponse {
                            success: false,
                            error: Some("Room not found".to_string()),
                        };
                    }
                };

                // Check if player is in the room
                let player_index = room.players.iter().position(|p| p.owner == owner);
                if player_index.is_none() {
                    return OperationResponse {
                        success: false,
                        error: Some("Not in this room".to_string()),
                    };
                }

                // Remove player from room
                room.players.remove(player_index.unwrap());

                // Update room
                self.state.rooms.insert(&room_code, room).expect("Failed to update room");
                
                // Clear active room for player
                self.state.active_room.set(None);

                OperationResponse {
                    success: true,
                    error: None,
                }
            }
            Operation::StartRace { room_code } => {
                // Get owner from application_id (simplified for MVP)
                let app_id = self.runtime.application_id();
                let owner = linera_sdk::linera_base_types::AccountOwner::from(app_id);

                // Get room
                let mut room = match self.state.rooms.get(&room_code).await.expect("Failed to get room") {
                    Some(r) => r,
                    None => {
                        return OperationResponse {
                            success: false,
                            error: Some("Room not found".to_string()),
                        };
                    }
                };

                // Check if caller is the host
                if room.host != owner {
                    return OperationResponse {
                        success: false,
                        error: Some("Only the host can start the race".to_string()),
                    };
                }

                // Check if room is in Waiting status
                if room.status != RoomStatus::Waiting {
                    return OperationResponse {
                        success: false,
                        error: Some("Race has already started".to_string()),
                    };
                }

                // Check if there are at least 2 players
                // COMMENTED OUT FOR SINGLE-PLAYER TESTING
                // if room.players.len() < 2 {
                //     return OperationResponse {
                //         success: false,
                //         error: Some("Need at least 2 players to start".to_string()),
                //     };
                // }

                // Start the race
                room.status = RoomStatus::Started;
                room.start_time = Some(self.runtime.system_time());

                // Update room
                self.state.rooms.insert(&room_code, room).expect("Failed to update room");

                OperationResponse {
                    success: true,
                    error: None,
                }
            }
            Operation::SubmitProgress { room_code, chars_typed, correct_chars } => {
                // Get owner from application_id (simplified for MVP)
                let app_id = self.runtime.application_id();
                let owner = linera_sdk::linera_base_types::AccountOwner::from(app_id);
                let player_id = owner.to_string();

                // Get room
                let room = match self.state.rooms.get(&room_code).await.expect("Failed to get room") {
                    Some(r) => r,
                    None => {
                        return OperationResponse {
                            success: false,
                            error: Some("Room not found".to_string()),
                        };
                    }
                };

                // Check if room is in Started status
                if room.status != RoomStatus::Started {
                    return OperationResponse {
                        success: false,
                        error: Some("Race has not started".to_string()),
                    };
                }

                // Check if player is in the room
                if !room.players.iter().any(|p| p.owner == owner) {
                    return OperationResponse {
                        success: false,
                        error: Some("Not in this room".to_string()),
                    };
                }

                // Calculate elapsed time
                let start_time = room.start_time.unwrap();
                let current_time = self.runtime.system_time();
                let elapsed_micros = current_time.micros() - start_time.micros();
                let elapsed_minutes = (elapsed_micros as f64) / (1_000_000.0 * 60.0);

                // Calculate WPM: (chars_typed / 5) / elapsed_minutes
                let current_wpm = if elapsed_minutes > 0.0 {
                    ((chars_typed as f64 / 5.0) / elapsed_minutes) as u32
                } else {
                    0
                };

                // Calculate accuracy: (correct_chars / chars_typed) * 100
                let current_accuracy = if chars_typed > 0 {
                    ((correct_chars as f64 / chars_typed as f64) * 100.0) as u32
                } else {
                    100
                };

                // Calculate progress percentage
                let text_length = room.text.len() as u32;
                let progress_percentage = if text_length > 0 {
                    ((chars_typed as f64 / text_length as f64) * 100.0).min(100.0) as u32
                } else {
                    0
                };

                // Create or update progress
                let progress = RaceProgress {
                    chars_typed,
                    correct_chars,
                    current_wpm,
                    current_accuracy,
                    progress_percentage,
                    is_finished: false,
                    last_updated: current_time,
                };

                // Store progress
                self.state.progress_map.insert(&player_id, progress).expect("Failed to update progress");

                OperationResponse {
                    success: true,
                    error: None,
                }
            }
            Operation::FinishRace { room_code, final_wpm, final_accuracy } => {
                // Get owner from application_id (simplified for MVP)
                let app_id = self.runtime.application_id();
                let owner = linera_sdk::linera_base_types::AccountOwner::from(app_id);
                let player_id = owner.to_string();

                // Get profile for username
                let profile = match self.state.profile.get() {
                    Some(p) => p,
                    None => {
                        return OperationResponse {
                            success: false,
                            error: Some("Profile not found".to_string()),
                        };
                    }
                };

                // Get room
                let mut room = match self.state.rooms.get(&room_code).await.expect("Failed to get room") {
                    Some(r) => r,
                    None => {
                        return OperationResponse {
                            success: false,
                            error: Some("Room not found".to_string()),
                        };
                    }
                };

                // Check if room is in Started status
                if room.status != RoomStatus::Started {
                    return OperationResponse {
                        success: false,
                        error: Some("Race has not started".to_string()),
                    };
                }

                // Check if player is in the room
                if !room.players.iter().any(|p| p.owner == owner) {
                    return OperationResponse {
                        success: false,
                        error: Some("Not in this room".to_string()),
                    };
                }

                // Check if player has already finished
                if room.results.iter().any(|r| r.player_id == player_id) {
                    return OperationResponse {
                        success: false,
                        error: Some("Already finished".to_string()),
                    };
                }

                // Calculate time taken
                let start_time = room.start_time.unwrap();
                let completion_time = self.runtime.system_time();
                let time_taken_ms = (completion_time.micros() - start_time.micros()) / 1000;

                // Create race result
                let result = RaceResult {
                    player_id: player_id.clone(),
                    username: profile.username.clone(),
                    wpm: final_wpm,
                    accuracy: final_accuracy,
                    completion_time,
                    time_taken_ms,
                    rank: 0, // Will be calculated when displaying leaderboard
                };

                // Add result to room
                room.results.push(result.clone());

                // Mark progress as finished
                if let Ok(Some(mut progress)) = self.state.progress_map.get(&player_id).await {
                    progress.is_finished = true;
                    self.state.progress_map.insert(&player_id, progress).expect("Failed to update progress");
                }

                // Check if all players have finished
                let all_finished = room.players.len() == room.results.len();
                if all_finished {
                    room.status = RoomStatus::Finished;
                    room.end_time = Some(completion_time);
                }

                // Update room
                self.state.rooms.insert(&room_code, room).expect("Failed to update room");

                // Add result to player's race history
                self.state.race_history.push(result);

                // Update player stats
                let mut updated_profile = profile.clone();
                updated_profile.total_races += 1;
                if final_wpm > updated_profile.best_wpm {
                    updated_profile.best_wpm = final_wpm;
                }
                
                // Calculate new average WPM
                let total_wpm = (updated_profile.average_wpm as u64 * (updated_profile.total_races as u64 - 1)) + final_wpm as u64;
                updated_profile.average_wpm = (total_wpm / updated_profile.total_races as u64) as u32;
                
                // Calculate new average accuracy
                let total_accuracy = (updated_profile.average_accuracy as u64 * (updated_profile.total_races as u64 - 1)) + final_accuracy as u64;
                updated_profile.average_accuracy = (total_accuracy / updated_profile.total_races as u64) as u32;
                
                // Award XP (WPM + accuracy bonus)
                let xp_earned = final_wpm + (final_accuracy / 2);
                updated_profile.xp += xp_earned;
                
                // Update level (every 1000 XP = 1 level)
                updated_profile.level = 1 + (updated_profile.xp / 1000);

                // Store updated profile
                self.state.profile.set(Some(updated_profile));

                // Clear active room if race is finished
                if all_finished {
                    self.state.active_room.set(None);
                }

                OperationResponse {
                    success: true,
                    error: None,
                }
            }
            Operation::ReceivePlayerJoined { room_code, player } => {
                // TODO: Handle cross-chain message
                OperationResponse {
                    success: true,
                    error: None,
                }
            }
            Operation::ReceiveRaceStarted { room_code, start_time } => {
                // TODO: Handle cross-chain message
                OperationResponse {
                    success: true,
                    error: None,
                }
            }
            Operation::ReceivePlayerFinished { room_code, player_id, result } => {
                // TODO: Handle cross-chain message
                OperationResponse {
                    success: true,
                    error: None,
                }
            }
            Operation::ReceiveRaceEnded { room_code, final_leaderboard } => {
                // TODO: Handle cross-chain message
                OperationResponse {
                    success: true,
                    error: None,
                }
            }
            Operation::UpdatePlayerStats { total_races, best_wpm, xp_earned, new_badges } => {
                // TODO: Handle stats update
                OperationResponse {
                    success: true,
                    error: None,
                }
            }
        }
    }

    async fn execute_message(&mut self, message: Message) {
        // TODO: Handle cross-chain messages
        match message {
            Message::PlayerJoined { room_code, player } => {}
            Message::RaceStarted { room_code, start_time } => {}
            Message::PlayerFinished { room_code, player_id, result } => {}
            Message::RaceEnded { room_code, final_leaderboard } => {}
            Message::JoinRequest { room_code, player } => {}
            Message::ProgressUpdate { room_code, player_id, progress } => {}
            Message::FinishNotification { room_code, player_id, result } => {}
            Message::StatsUpdate { total_races, best_wpm, xp_earned, new_badges } => {}
        }
    }

    async fn store(mut self) {
        self.state.save().await.expect("Failed to save state");
    }
}
