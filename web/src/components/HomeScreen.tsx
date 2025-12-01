import { useState } from 'react';
import { PlayerProfile } from '../types';

interface HomeScreenProps {
  profile: PlayerProfile | null;
  onCreateProfile: (username: string) => void;
  onCreateRoom: (text: string) => void;
  onJoinRoom: (roomCode: string) => void;
  loading: boolean;
}

export function HomeScreen({
  profile,
  onCreateProfile,
  onCreateRoom,
  onJoinRoom,
  loading,
}: HomeScreenProps) {
  const [username, setUsername] = useState('');
  const [roomText, setRoomText] = useState('The quick brown fox jumps over the lazy dog');
  const [joinCode, setJoinCode] = useState('');
  const [showCreateRoom, setShowCreateRoom] = useState(false);

  const handleCreateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim().length >= 3) {
      onCreateProfile(username.trim());
    }
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (roomText.trim()) {
      onCreateRoom(roomText.trim());
    }
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinCode.trim()) {
      onJoinRoom(joinCode.trim().toUpperCase());
    }
  };

  if (!profile) {
    return (
      <div className="home-screen">
        <h1>Typing Race</h1>
        <div className="create-profile-form">
          <h2>Create Your Profile</h2>
          <form onSubmit={handleCreateProfile}>
            <input
              type="text"
              placeholder="Enter username (3-20 characters)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength={3}
              maxLength={20}
              disabled={loading}
            />
            <button type="submit" disabled={loading || username.length < 3}>
              {loading ? 'Creating...' : 'Create Profile'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="home-screen">
      <h1>Typing Race</h1>
      
      <div className="profile-info">
        <h2>Welcome, {profile.username}!</h2>
        <div className="stats">
          <span>Level {profile.level}</span>
          <span>XP: {profile.xp}</span>
          <span>Best WPM: {profile.bestWpm}</span>
          <span>Total Races: {profile.totalRaces}</span>
        </div>
      </div>

      <div className="actions">
        {!showCreateRoom ? (
          <>
            <button onClick={() => setShowCreateRoom(true)} disabled={loading}>
              Create Room
            </button>
            
            <div className="join-room-form">
              <h3>Join Room</h3>
              <form onSubmit={handleJoinRoom}>
                <input
                  type="text"
                  placeholder="Enter room code"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={6}
                  disabled={loading}
                />
                <button type="submit" disabled={loading || !joinCode.trim()}>
                  {loading ? 'Joining...' : 'Join'}
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="create-room-form">
            <h3>Create Room</h3>
            <form onSubmit={handleCreateRoom}>
              <textarea
                placeholder="Enter text for the race"
                value={roomText}
                onChange={(e) => setRoomText(e.target.value)}
                rows={4}
                disabled={loading}
              />
              <div className="form-actions">
                <button type="submit" disabled={loading || !roomText.trim()}>
                  {loading ? 'Creating...' : 'Create'}
                </button>
                <button type="button" onClick={() => setShowCreateRoom(false)} disabled={loading}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
