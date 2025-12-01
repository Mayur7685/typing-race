import { useState, useEffect } from 'react';
import { MetaMaskConnect } from './components/MetaMaskConnect';
import { HomeScreen } from './components/HomeScreen';
import { RoomLobby } from './components/RoomLobby';
import { RaceScreen } from './components/RaceScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { graphqlClient } from './lib/graphql-client';
import {
  GET_PLAYER_PROFILE,
  GET_ROOM,
  GET_LEADERBOARD,
  GET_ACTIVE_ROOMS,
} from './lib/queries';
import {
  CREATE_PROFILE,
  CREATE_ROOM,
  JOIN_ROOM,
  LEAVE_ROOM,
  START_RACE,
  SUBMIT_PROGRESS,
  FINISH_RACE,
} from './lib/mutations';
import { PlayerProfile, Room, RaceResult, RoomStatus } from './types';
import './App.css';

type Screen = 'home' | 'lobby' | 'race' | 'results';

function App() {
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [screen, setScreen] = useState<Screen>('home');
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [leaderboard, setLeaderboard] = useState<RaceResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load profile when wallet connects
  useEffect(() => {
    if (walletAddress) {
      loadProfileByWallet(walletAddress);
    }
  }, [walletAddress]);

  // Poll room state when in lobby or race
  useEffect(() => {
    if (room && (screen === 'lobby' || screen === 'race')) {
      const interval = setInterval(() => {
        refreshRoom();
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [room, screen]);

  // Poll leaderboard during race
  useEffect(() => {
    if (room && screen === 'race') {
      const interval = setInterval(() => {
        refreshLeaderboard();
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [room, screen]);

  const handleWalletConnected = async (account: string) => {
    console.log('🎮 App received wallet connection:', account);
    setWalletAddress(account);
    console.log('🎮 Wallet address set, will load profile...');
  };

  const loadProfileByWallet = async (account: string) => {
    console.log('📝 Loading profile for wallet:', account);
    try {
      const data: any = await graphqlClient.request(GET_PLAYER_PROFILE, {
        owner: account,
      });
      
      console.log('📝 Profile query result:', data);
      
      if (data.playerProfile) {
        console.log('✅ Profile found:', data.playerProfile);
        setProfile(data.playerProfile);
      } else {
        console.log('➕ No profile found, creating new one...');
        // Auto-create profile with wallet address
        await createProfileFromWallet(account);
      }
    } catch (err) {
      console.error('❌ Failed to load profile:', err);
    }
  };

  const createProfileFromWallet = async (account: string) => {
    // Use shortened address as username
    const username = `Racer_${account.slice(2, 8)}`;
    
    console.log('➕ Creating profile with username:', username);
    
    try {
      const result = await graphqlClient.request(CREATE_PROFILE, { username });
      console.log('➕ Profile creation result:', result);
      
      await new Promise(resolve => setTimeout(resolve, 1000));
      await loadProfileByWallet(account);
    } catch (err) {
      console.error('❌ Failed to create profile:', err);
      setError('Failed to create profile. Please try again.');
    }
  };

  const refreshRoom = async () => {
    if (!room) return;
    try {
      const data: any = await graphqlClient.request(GET_ROOM, {
        roomCode: room.roomCode,
      });
      if (data.room) {
        setRoom(data.room);
        
        // Auto-transition to race screen when race starts
        if (data.room.status === RoomStatus.Started && screen === 'lobby') {
          setScreen('race');
        }
        
        // Auto-transition to results when race finishes
        if (data.room.status === RoomStatus.Finished && screen === 'race') {
          await refreshLeaderboard();
          setScreen('results');
        }
      }
    } catch (err) {
      console.error('Failed to refresh room:', err);
    }
  };

  const refreshLeaderboard = async () => {
    if (!room) return;
    try {
      const data: any = await graphqlClient.request(GET_LEADERBOARD, {
        roomCode: room.roomCode,
      });
      if (data.leaderboard) {
        setLeaderboard(data.leaderboard);
      }
    } catch (err) {
      console.error('Failed to refresh leaderboard:', err);
    }
  };

  const handleCreateProfile = async (username: string) => {
    if (!walletAddress) return;
    
    setLoading(true);
    setError(null);
    try {
      await graphqlClient.request(CREATE_PROFILE, { username });
      // Wait a bit for the operation to be processed
      await new Promise(resolve => setTimeout(resolve, 1000));
      await loadProfileByWallet(walletAddress);
    } catch (err: any) {
      setError(err.message || 'Failed to create profile');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRoom = async (text: string) => {
    setLoading(true);
    setError(null);
    try {
      await graphqlClient.request(CREATE_ROOM, { text });
      // Wait for operation to be processed
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Query for active rooms to find the one we just created
      const data: any = await graphqlClient.request(GET_ACTIVE_ROOMS);
      if (data.activeRooms && data.activeRooms.length > 0) {
        // Get the most recently created room (should be ours)
        const newestRoom = data.activeRooms[data.activeRooms.length - 1];
        
        // Fetch full room details
        const roomData: any = await graphqlClient.request(GET_ROOM, { 
          roomCode: newestRoom.roomCode 
        });
        
        if (roomData.room) {
          setRoom(roomData.room);
          setScreen('lobby');
        } else {
          setError('Failed to load room details');
        }
      } else {
        setError('Failed to find created room');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create room');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (roomCode: string) => {
    setLoading(true);
    setError(null);
    try {
      await graphqlClient.request(JOIN_ROOM, { roomCode });
      await new Promise(resolve => setTimeout(resolve, 1000));
      const data: any = await graphqlClient.request(GET_ROOM, { roomCode });
      if (data.room) {
        setRoom(data.room);
        setScreen('lobby');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to join room');
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveRoom = async () => {
    if (!room) return;
    setLoading(true);
    try {
      await graphqlClient.request(LEAVE_ROOM, { roomCode: room.roomCode });
      setRoom(null);
      setScreen('home');
    } catch (err: any) {
      setError(err.message || 'Failed to leave room');
    } finally {
      setLoading(false);
    }
  };

  const handleStartRace = async () => {
    if (!room) return;
    setLoading(true);
    try {
      await graphqlClient.request(START_RACE, { roomCode: room.roomCode });
      await new Promise(resolve => setTimeout(resolve, 500));
      await refreshRoom();
    } catch (err: any) {
      setError(err.message || 'Failed to start race');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitProgress = async (charsTyped: number, correctChars: number) => {
    if (!room) return;
    try {
      await graphqlClient.request(SUBMIT_PROGRESS, {
        roomCode: room.roomCode,
        charsTyped,
        correctChars,
      });
    } catch (err) {
      console.error('Failed to submit progress:', err);
    }
  };

  const handleFinishRace = async (finalWpm: number, finalAccuracy: number) => {
    if (!room) return;
    try {
      await graphqlClient.request(FINISH_RACE, {
        roomCode: room.roomCode,
        finalWpm,
        finalAccuracy,
      });
      await new Promise(resolve => setTimeout(resolve, 1000));
      await refreshRoom();
      await refreshLeaderboard();
    } catch (err: any) {
      setError(err.message || 'Failed to finish race');
    }
  };

  const handleReturnHome = () => {
    setRoom(null);
    setLeaderboard([]);
    setScreen('home');
  };

  const isHost = room && profile ? room.host === profile.owner : false;

  // Show MetaMask connect screen if wallet not connected
  if (!walletAddress) {
    return (
      <div className="app">
        <MetaMaskConnect onConnected={handleWalletConnected} />
      </div>
    );
  }

  return (
    <div className="app">
      {error && (
        <div className="error-banner">
          {error}
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      {screen === 'home' && (
        <HomeScreen
          profile={profile}
          onCreateProfile={handleCreateProfile}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          loading={loading}
        />
      )}

      {screen === 'lobby' && room && (
        <RoomLobby
          room={room}
          isHost={isHost}
          onStartRace={handleStartRace}
          onLeaveRoom={handleLeaveRoom}
          loading={loading}
        />
      )}

      {screen === 'race' && room && (
        <RaceScreen
          room={room}
          leaderboard={leaderboard}
          onSubmitProgress={handleSubmitProgress}
          onFinishRace={handleFinishRace}
        />
      )}

      {screen === 'results' && room && (
        <ResultsScreen
          results={room.results}
          profile={profile}
          onReturnHome={handleReturnHome}
        />
      )}
    </div>
  );
}

export default App;
