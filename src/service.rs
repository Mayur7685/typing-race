// Copyright (c) Zefchain Labs, Inc.
// SPDX-License-Identifier: Apache-2.0

#![cfg_attr(target_arch = "wasm32", no_main)]
#![recursion_limit = "512"]

mod state;

use std::sync::Arc;

use async_graphql::{EmptySubscription, Object, Request, Response, Schema};
use linera_sdk::{
    linera_base_types::WithServiceAbi, views::View, Service, ServiceRuntime,
};
use typing_race::{Operation, PlayerProfile, Room, RoomSummary, RaceResult, TypingRaceAbi};

use self::state::PlayerState;

pub struct TypingRaceService {
    state: Arc<PlayerState>,
    runtime: Arc<ServiceRuntime<Self>>,
}

linera_sdk::service!(TypingRaceService);

impl WithServiceAbi for TypingRaceService {
    type Abi = TypingRaceAbi;
}

impl Service for TypingRaceService {
    type Parameters = ();

    async fn new(runtime: ServiceRuntime<Self>) -> Self {
        let state = PlayerState::load(runtime.root_view_storage_context())
            .await
            .expect("Failed to load state");
        TypingRaceService {
            state: Arc::new(state),
            runtime: Arc::new(runtime),
        }
    }

    async fn handle_query(&self, request: Request) -> Response {
        let schema = Schema::build(
            QueryRoot {
                state: self.state.clone(),
            },
            MutationRoot {
                runtime: self.runtime.clone(),
            },
            EmptySubscription,
        )
        .finish();
        schema.execute(request).await
    }
}

struct QueryRoot {
    state: Arc<PlayerState>,
}

#[Object]
impl QueryRoot {
    async fn player_profile(&self, owner: String) -> Option<PlayerProfile> {
        // Return the profile from state
        self.state.profile.get().clone()
    }

    async fn room(&self, room_code: String) -> Option<Room> {
        // Get room from state
        self.state.rooms.get(&room_code).await.ok().flatten()
    }

    async fn active_rooms(&self) -> Vec<RoomSummary> {
        // Get all room keys
        let room_keys = match self.state.rooms.indices().await {
            Ok(keys) => keys,
            Err(_) => return vec![],
        };

        let mut summaries = Vec::new();
        
        // Iterate through rooms and filter for Waiting status
        for room_code in room_keys {
            if let Ok(Some(room)) = self.state.rooms.get(&room_code).await {
                if room.status == typing_race::RoomStatus::Waiting {
                    let summary = RoomSummary {
                        room_code: room.room_code.clone(),
                        player_count: room.players.len() as u32,
                        host_username: room.players.iter()
                            .find(|p| p.is_host)
                            .map(|p| p.username.clone())
                            .unwrap_or_default(),
                        created_at: room.created_at,
                    };
                    summaries.push(summary);
                }
            }
        }
        
        summaries
    }

    async fn leaderboard(&self, room_code: String) -> Vec<RaceResult> {
        // Get room
        let room = match self.state.rooms.get(&room_code).await {
            Ok(Some(r)) => r,
            _ => return vec![],
        };

        // If race is finished, return sorted results by completion time
        if room.status == typing_race::RoomStatus::Finished {
            let mut results = room.results.clone();
            results.sort_by_key(|r| r.time_taken_ms);
            
            // Assign ranks
            for (i, result) in results.iter_mut().enumerate() {
                result.rank = (i + 1) as u32;
            }
            
            return results;
        }

        // If race is started, return sorted by progress
        if room.status == typing_race::RoomStatus::Started {
            let mut progress_results = Vec::new();
            
            for player in &room.players {
                let player_id = player.owner.to_string();
                if let Ok(Some(progress)) = self.state.progress_map.get(&player_id).await {
                    // Create a temporary result for display
                    let result = RaceResult {
                        player_id: player_id.clone(),
                        username: player.username.clone(),
                        wpm: progress.current_wpm,
                        accuracy: progress.current_accuracy,
                        completion_time: progress.last_updated,
                        time_taken_ms: 0,
                        rank: 0,
                    };
                    progress_results.push((progress.progress_percentage, result));
                }
            }
            
            // Sort by progress percentage descending
            progress_results.sort_by(|a, b| b.0.cmp(&a.0));
            
            // Assign ranks and extract results
            let mut results: Vec<RaceResult> = progress_results.into_iter()
                .enumerate()
                .map(|(i, (_, mut r))| {
                    r.rank = (i + 1) as u32;
                    r
                })
                .collect();
            
            return results;
        }

        vec![]
    }

    async fn player_history(&self, owner: String, limit: Option<i32>) -> Vec<RaceResult> {
        // Get race history from log
        let count = limit.unwrap_or(10).max(1).min(100) as usize;
        
        // Read the last 'count' entries
        match self.state.race_history.read(..count).await {
            Ok(results) => results,
            Err(_) => vec![],
        }
    }

    async fn global_leaderboard(&self, limit: Option<i32>) -> Vec<PlayerProfile> {
        // For MVP, just return current player's profile if it exists
        // In a multi-chain setup, this would query across all player chains
        if let Some(profile) = self.state.profile.get() {
            vec![profile.clone()]
        } else {
            vec![]
        }
    }
}

struct MutationRoot {
    runtime: Arc<ServiceRuntime<TypingRaceService>>,
}

#[Object]
impl MutationRoot {
    async fn create_profile(&self, username: String) -> Vec<u8> {
        let operation = Operation::CreateProfile { username };
        self.runtime.schedule_operation(&operation);
        vec![]
    }

    async fn create_room(&self, text: String) -> Vec<u8> {
        let operation = Operation::CreateRoom { text };
        self.runtime.schedule_operation(&operation);
        vec![]
    }

    async fn join_room(&self, room_code: String) -> Vec<u8> {
        let operation = Operation::JoinRoom { room_code };
        self.runtime.schedule_operation(&operation);
        vec![]
    }

    async fn leave_room(&self, room_code: String) -> Vec<u8> {
        let operation = Operation::LeaveRoom { room_code };
        self.runtime.schedule_operation(&operation);
        vec![]
    }

    async fn start_race(&self, room_code: String) -> Vec<u8> {
        let operation = Operation::StartRace { room_code };
        self.runtime.schedule_operation(&operation);
        vec![]
    }

    async fn submit_progress(&self, room_code: String, chars_typed: i32, correct_chars: i32) -> Vec<u8> {
        let operation = Operation::SubmitProgress {
            room_code,
            chars_typed: chars_typed as u32,
            correct_chars: correct_chars as u32,
        };
        self.runtime.schedule_operation(&operation);
        vec![]
    }

    async fn finish_race(&self, room_code: String, final_wpm: i32, final_accuracy: i32) -> Vec<u8> {
        let operation = Operation::FinishRace {
            room_code,
            final_wpm: final_wpm as u32,
            final_accuracy: final_accuracy as u32,
        };
        self.runtime.schedule_operation(&operation);
        vec![]
    }
}
