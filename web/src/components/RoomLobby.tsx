import { Room } from '../types';

interface RoomLobbyProps {
  room: Room;
  isHost: boolean;
  onStartRace: () => void;
  onLeaveRoom: () => void;
  loading: boolean;
}

export function RoomLobby({ room, isHost, onStartRace, onLeaveRoom, loading }: RoomLobbyProps) {
  // Allow single player for testing
  const canStart = room.players.length >= 1 && isHost;

  return (
    <div className="room-lobby">
      <h1>Room: {room.roomCode}</h1>
      
      <div className="room-info">
        <p className="room-code-display">
          Share this code: <strong>{room.roomCode}</strong>
        </p>
        <p className="player-count">
          {room.players.length} player{room.players.length !== 1 ? 's' : ''} in room
        </p>
      </div>

      <div className="players-list">
        <h2>Players</h2>
        <ul>
          {room.players.map((player) => (
            <li key={player.playerId} className={player.isHost ? 'host' : ''}>
              {player.username}
              {player.isHost && <span className="host-badge"> (Host)</span>}
            </li>
          ))}
        </ul>
      </div>

      <div className="race-text-preview">
        <h3>Race Text:</h3>
        <p>{room.text}</p>
      </div>

      <div className="lobby-actions">
        {isHost ? (
          <button
            onClick={onStartRace}
            disabled={loading || !canStart}
            className="start-button"
          >
            {loading ? 'Starting...' : canStart ? 'Start Race' : 'Need at least 1 player'}
          </button>
        ) : (
          <p className="waiting-message">Waiting for host to start the race...</p>
        )}
        
        <button onClick={onLeaveRoom} disabled={loading} className="leave-button">
          Leave Room
        </button>
      </div>
    </div>
  );
}
