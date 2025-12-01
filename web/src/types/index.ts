// TypeScript types for Typing Race application

export interface PlayerProfile {
  username: string;
  owner: string;
  totalRaces: number;
  bestWpm: number;
  averageWpm: number;
  averageAccuracy: number;
  xp: number;
  level: number;
  badges: Badge[];
  createdAt: string;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  earnedAt: string;
}

export interface Room {
  roomCode: string;
  host: string;
  text: string;
  players: Player[];
  status: RoomStatus;
  startTime?: string;
  endTime?: string;
  results: RaceResult[];
  createdAt: string;
}

export enum RoomStatus {
  Waiting = 'WAITING',
  Started = 'STARTED',
  Finished = 'FINISHED',
}

export interface Player {
  playerId: string;
  username: string;
  owner: string;
  isHost: boolean;
}

export interface RaceProgress {
  charsTyped: number;
  correctChars: number;
  currentWpm: number;
  currentAccuracy: number;
  progressPercentage: number;
  isFinished: boolean;
  lastUpdated: string;
}

export interface RaceResult {
  playerId: string;
  username: string;
  wpm: number;
  accuracy: number;
  completionTime: string;
  timeTakenMs: number;
  rank: number;
}

export interface RoomSummary {
  roomCode: string;
  playerCount: number;
  hostUsername: string;
  createdAt: string;
}
