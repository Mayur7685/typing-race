import { RaceResult, PlayerProfile } from '../types';

interface ResultsScreenProps {
  results: RaceResult[];
  profile: PlayerProfile | null;
  onReturnHome: () => void;
}

export function ResultsScreen({ results, profile, onReturnHome }: ResultsScreenProps) {
  const myResult = profile ? results.find(r => r.username === profile.username) : null;

  const downloadScorecard = () => {
    if (!myResult) return;

    // Get blockchain info from environment
    const appId = import.meta.env.VITE_APPLICATION_ID || 'N/A';
    const chainId = import.meta.env.VITE_CHAIN_ID || 'N/A';
    const walletAddress = profile?.owner || 'N/A';

    // Create canvas for Pokemon-style card
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 840; // Pokemon card proportions
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // CARD BORDER - Holographic effect
    const borderGradient = ctx.createLinearGradient(0, 0, 600, 840);
    borderGradient.addColorStop(0, '#FFD700');
    borderGradient.addColorStop(0.25, '#FFA500');
    borderGradient.addColorStop(0.5, '#FFD700');
    borderGradient.addColorStop(0.75, '#FFA500');
    borderGradient.addColorStop(1, '#FFD700');
    ctx.fillStyle = borderGradient;
    ctx.fillRect(0, 0, 600, 840);

    // CARD BACKGROUND - White inner card
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(15, 15, 570, 810);

    // HEADER SECTION - Yellow banner
    const headerGradient = ctx.createLinearGradient(0, 20, 0, 100);
    headerGradient.addColorStop(0, '#FFD700');
    headerGradient.addColorStop(1, '#FFA500');
    ctx.fillStyle = headerGradient;
    ctx.fillRect(25, 25, 550, 75);

    // Card Title
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 32px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('TYPING MASTER', 300, 65);
    
    // Rank badge in corner
    ctx.fillStyle = '#FF0000';
    ctx.beginPath();
    ctx.arc(520, 60, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px Arial';
    const rankText = myResult.rank === 1 ? '★' : myResult.rank === 2 ? '★' : myResult.rank === 3 ? '★' : myResult.rank.toString();
    ctx.fillText(rankText, 520, 70);

    // IMAGE SECTION - Gradient background for "character"
    const imageGradient = ctx.createRadialGradient(300, 250, 50, 300, 250, 200);
    imageGradient.addColorStop(0, '#667eea');
    imageGradient.addColorStop(1, '#764ba2');
    ctx.fillStyle = imageGradient;
    ctx.fillRect(40, 115, 520, 280);

    // Character/Icon - Large emoji
    ctx.font = 'bold 120px Arial';
    ctx.textAlign = 'center';
    const rankEmoji = myResult.rank === 1 ? '🥇' : myResult.rank === 2 ? '🥈' : myResult.rank === 3 ? '🥉' : '⚡';
    ctx.fillText(rankEmoji, 300, 280);

    // Username below image
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 28px Arial';
    ctx.fillText(myResult.username, 300, 370);

    // STATS SECTION - Pokemon-style HP/Stats bar
    ctx.fillStyle = '#F0F0F0';
    ctx.fillRect(40, 410, 520, 200);
    
    // Stats border
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.strokeRect(40, 410, 520, 200);

    // Stats Title
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('PERFORMANCE STATS', 60, 440);

    // WPM Stat
    ctx.fillStyle = '#FF0000';
    ctx.fillRect(60, 460, 240, 40);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px Arial';
    ctx.fillText('WPM', 80, 487);
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(myResult.wpm.toString(), 280, 487);

    // Accuracy Stat
    ctx.fillStyle = '#4CAF50';
    ctx.fillRect(320, 460, 220, 40);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('ACCURACY', 340, 487);
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`${myResult.accuracy}%`, 520, 487);

    // Time Stat
    ctx.fillStyle = '#2196F3';
    ctx.fillRect(60, 520, 240, 40);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('TIME', 80, 547);
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`${(myResult.timeTakenMs / 1000).toFixed(1)}s`, 280, 547);

    // Rank Stat
    ctx.fillStyle = '#FF9800';
    ctx.fillRect(320, 520, 220, 40);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('RANK', 340, 547);
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`#${myResult.rank}`, 520, 547);

    // BLOCKCHAIN INFO - Bottom section
    ctx.fillStyle = '#E8E8E8';
    ctx.fillRect(40, 630, 520, 140);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 630, 520, 140);

    // Blockchain Title
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('⛓️ BLOCKCHAIN VERIFIED', 60, 655);

    // Blockchain details
    ctx.font = '12px Courier New';
    ctx.fillStyle = '#333333';
    ctx.fillText('Wallet:', 60, 685);
    ctx.fillText(walletAddress.slice(0, 16) + '...', 120, 685);
    
    ctx.fillText('Chain:', 60, 710);
    ctx.fillText(chainId.slice(0, 16) + '...', 120, 710);
    
    ctx.fillText('App:', 60, 735);
    ctx.fillText(appId.slice(0, 16) + '...', 120, 735);

    // Holographic stamp
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(480, 700, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFA500';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('VERIFIED', 480, 695);
    ctx.font = '12px Arial';
    ctx.fillText('LINERA', 480, 710);

    // FOOTER - Card number and rarity
    ctx.fillStyle = '#000000';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`Card #${myResult.wpm} • ${myResult.rank === 1 ? 'LEGENDARY' : myResult.rank === 2 ? 'RARE' : myResult.rank === 3 ? 'UNCOMMON' : 'COMMON'}`, 300, 800);

    // Download
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `typing-master-card-${myResult.username}-${myResult.wpm}wpm.png`;
      a.click();
      URL.revokeObjectURL(url);
    });
  };

  return (
    <div className="results-screen">
      <h1>Race Complete!</h1>

      {myResult && (
        <div className="personal-stats">
          <h2>Your Performance</h2>
          <div className="stats-grid">
            <div className="stat">
              <span className="label">Rank</span>
              <span className="value">#{myResult.rank}</span>
            </div>
            <div className="stat">
              <span className="label">WPM</span>
              <span className="value">{myResult.wpm}</span>
            </div>
            <div className="stat">
              <span className="label">Accuracy</span>
              <span className="value">{myResult.accuracy}%</span>
            </div>
            <div className="stat">
              <span className="label">Time</span>
              <span className="value">{(myResult.timeTakenMs / 1000).toFixed(1)}s</span>
            </div>
          </div>
        </div>
      )}

      <div className="final-leaderboard">
        <h2>Final Standings</h2>
        <table>
          <thead>
            <tr>
              <th>Rank</th>
              <th>Player</th>
              <th>WPM</th>
              <th>Accuracy</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {results.map((result) => (
              <tr
                key={result.playerId}
                className={result.username === profile?.username ? 'highlight' : ''}
              >
                <td className="rank">
                  {result.rank === 1 && '🥇'}
                  {result.rank === 2 && '🥈'}
                  {result.rank === 3 && '🥉'}
                  {result.rank > 3 && `#${result.rank}`}
                </td>
                <td>{result.username}</td>
                <td>{result.wpm}</td>
                <td>{result.accuracy}%</td>
                <td>{(result.timeTakenMs / 1000).toFixed(1)}s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="results-actions">
        {myResult && (
          <button onClick={downloadScorecard} className="download-scorecard-button">
            📥 Download Scorecard
          </button>
        )}
        <button onClick={onReturnHome} className="return-home-button">
          Return to Home
        </button>
      </div>
    </div>
  );
}
