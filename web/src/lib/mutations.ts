// GraphQL mutations for Typing Race application

// Mutation to create a player profile
export const CREATE_PROFILE = `
  mutation CreateProfile($username: String!) {
    createProfile(username: $username)
  }
`;

// Mutation to create a room
export const CREATE_ROOM = `
  mutation CreateRoom($text: String!) {
    createRoom(text: $text)
  }
`;

// Mutation to join a room
export const JOIN_ROOM = `
  mutation JoinRoom($roomCode: String!) {
    joinRoom(roomCode: $roomCode)
  }
`;

// Mutation to leave a room
export const LEAVE_ROOM = `
  mutation LeaveRoom($roomCode: String!) {
    leaveRoom(roomCode: $roomCode)
  }
`;

// Mutation to start a race
export const START_RACE = `
  mutation StartRace($roomCode: String!) {
    startRace(roomCode: $roomCode)
  }
`;

// Mutation to submit progress
export const SUBMIT_PROGRESS = `
  mutation SubmitProgress($roomCode: String!, $charsTyped: Int!, $correctChars: Int!) {
    submitProgress(roomCode: $roomCode, charsTyped: $charsTyped, correctChars: $correctChars)
  }
`;

// Mutation to finish a race
export const FINISH_RACE = `
  mutation FinishRace($roomCode: String!, $finalWpm: Int!, $finalAccuracy: Int!) {
    finishRace(roomCode: $roomCode, finalWpm: $finalWpm, finalAccuracy: $finalAccuracy)
  }
`;
