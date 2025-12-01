import { useState, useEffect, useRef } from 'react';
import { Room, RaceResult } from '../types';

interface RaceScreenProps {
  room: Room;
  leaderboard: RaceResult[];
  onSubmitProgress: (charsTyped: number, correctChars: number) => void;
  onFinishRace: (finalWpm: number, finalAccuracy: number) => void;
}

export function RaceScreen({ room, leaderboard, onSubmitProgress, onFinishRace }: RaceScreenProps) {
  const [input, setInput] = useState('');
  const [startTime] = useState(Date.now());
  const [isFinished, setIsFinished] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const progressIntervalRef = useRef<number>();

  const text = room.text;
  const charsTyped = input.length;
  const correctChars = input.split('').filter((char, i) => char === text[i]).length;
  const progress = Math.min((charsTyped / text.length) * 100, 100);
  
  // Calculate WPM and accuracy
  const elapsedMinutes = (Date.now() - startTime) / 60000;
  const wpm = elapsedMinutes > 0 ? Math.round((charsTyped / 5) / elapsedMinutes) : 0;
  const accuracy = charsTyped > 0 ? Math.round((correctChars / charsTyped) * 100) : 100;

  // Auto-focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Submit progress every 2 seconds
  useEffect(() => {
    if (!isFinished) {
      progressIntervalRef.current = window.setInterval(() => {
        if (charsTyped > 0) {
          onSubmitProgress(charsTyped, correctChars);
        }
      }, 2000);

      return () => {
        if (progressIntervalRef.current) {
          clearInterval(progressIntervalRef.current);
        }
      };
    }
  }, [charsTyped, correctChars, isFinished, onSubmitProgress]);

  // Check if race is complete
  useEffect(() => {
    if (input === text && !isFinished) {
      setIsFinished(true);
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
      onFinishRace(wpm, accuracy);
    }
  }, [input, text, isFinished, wpm, accuracy, onFinishRace]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!isFinished) {
      setInput(e.target.value);
    }
  };

  return (
    <div className="race-screen">
      <div className="race-header">
        <h2>Race in Progress</h2>
        <div className="stats">
          <span>WPM: {wpm}</span>
          <span>Accuracy: {accuracy}%</span>
          <span>Progress: {progress.toFixed(1)}%</span>
        </div>
      </div>

      <div className="race-text">
        {text.split('').map((char, i) => {
          let className = '';
          if (i < input.length) {
            className = input[i] === char ? 'correct' : 'incorrect';
          } else if (i === input.length) {
            className = 'current';
          }
          return (
            <span key={i} className={className}>
              {char}
            </span>
          );
        })}
      </div>

      <textarea
        ref={inputRef}
        value={input}
        onChange={handleInputChange}
        disabled={isFinished}
        className="race-input"
        placeholder="Start typing..."
        rows={4}
      />

      {isFinished && (
        <div className="finish-message">
          <h3>Race Complete!</h3>
          <p>Final WPM: {wpm} | Accuracy: {accuracy}%</p>
        </div>
      )}

      <div className="live-leaderboard">
        <h3>Leaderboard</h3>
        <table>
          <thead>
            <tr>
              <th>Rank</th>
              <th>Player</th>
              <th>WPM</th>
              <th>Accuracy</th>
            </tr>
          </thead>
          <tbody>
            {leaderboard.map((result) => (
              <tr key={result.playerId}>
                <td>{result.rank}</td>
                <td>{result.username}</td>
                <td>{result.wpm}</td>
                <td>{result.accuracy}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
