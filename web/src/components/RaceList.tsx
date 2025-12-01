interface Race {
  id: number
  text: string
  isActive: boolean
  results: Array<{
    playerId: string
    wpm: number
    accuracy: number
  }>
}

interface RaceListProps {
  races: Race[]
  onSelectRace: (race: Race) => void
}

export default function RaceList({ races, onSelectRace }: RaceListProps) {
  if (races.length === 0) {
    return (
      <div className="empty-state">
        <p>No active races. Create one to get started!</p>
      </div>
    )
  }

  return (
    <div className="race-list">
      {races.map((race) => (
        <div key={race.id} className="race-card">
          <div className="race-header">
            <h3>Race #{race.id}</h3>
            <span className="participants">{race.results.length} participants</span>
          </div>
          <p className="race-text">{race.text}</p>
          
          {race.results.length > 0 && (
            <div className="leaderboard">
              <h4>Top Results:</h4>
              <ul>
                {race.results
                  .sort((a, b) => b.wpm - a.wpm)
                  .slice(0, 3)
                  .map((result, idx) => (
                    <li key={idx}>
                      <span className="rank">#{idx + 1}</span>
                      <span className="player">{result.playerId.slice(0, 12)}...</span>
                      <span className="wpm">{result.wpm} WPM</span>
                      <span className="accuracy">{result.accuracy}%</span>
                    </li>
                  ))}
              </ul>
            </div>
          )}
          
          <button onClick={() => onSelectRace(race)} className="start-btn">
            Start Race
          </button>
        </div>
      ))}
    </div>
  )
}
