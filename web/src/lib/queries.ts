// GraphQL queries for Typing Race application

// Query to get player profile
export const GET_PLAYER_PROFILE = `
  query GetPlayerProfile($owner: String!) {
    playerProfile(owner: $owner) {
      username
      owner
      totalRaces
      bestWpm
      averageWpm
      averageAccuracy
      xp
      level
      badges {
        id
        name
        description
        earnedAt
      }
      createdAt
    }
  }
`;

// Query to get a specific room
export const GET_ROOM = `
  query GetRoom($roomCode: String!) {
    room(roomCode: $roomCode) {
      roomCode
      host
      text
      players {
        playerId
        username
        owner
        isHost
      }
      status
      startTime
      endTime
      results {
        playerId
        username
        wpm
        accuracy
        completionTime
        timeTakenMs
        rank
      }
      createdAt
    }
  }
`;

// Query to get active rooms
export const GET_ACTIVE_ROOMS = `
  query GetActiveRooms {
    activeRooms {
      roomCode
      playerCount
      hostUsername
      createdAt
    }
  }
`;

// Query to get leaderboard for a room
export const GET_LEADERBOARD = `
  query GetLeaderboard($roomCode: String!) {
    leaderboard(roomCode: $roomCode) {
      playerId
      username
      wpm
      accuracy
      completionTime
      timeTakenMs
      rank
    }
  }
`;

// Query to get player history
export const GET_PLAYER_HISTORY = `
  query GetPlayerHistory($owner: String!, $limit: Int) {
    playerHistory(owner: $owner, limit: $limit) {
      playerId
      username
      wpm
      accuracy
      completionTime
      timeTakenMs
      rank
    }
  }
`;

// Query to get global leaderboard
export const GET_GLOBAL_LEADERBOARD = `
  query GetGlobalLeaderboard($limit: Int) {
    globalLeaderboard(limit: $limit) {
      username
      owner
      totalRaces
      bestWpm
      xp
      level
    }
  }
`;
