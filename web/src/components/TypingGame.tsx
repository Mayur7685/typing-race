import { useState, useEffect, useRef } from 'react'

interface Race {
  id: number
  text: string
}

interface TypingGameProps {
  race: Race
  onComplete: (raceId: number, wpm: number, accuracy: number) => Promise<void>
  onBack: () => void
}

export default function TypingGame({ race, onComplete, onBack }: TypingGameProps) {
  const [input, setInput] = useState('')
  const [startTime, setStartTime] = useState<number | null>(null)
  const [isComplete, setIsComplete] = useState(false)
  const [wpm, setWpm] = useState(0)
  const [accuracy, setAccuracy] = useState(100)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    
    if (!startTime) {
      setStartTime(Date.now())
    }

    setInput(value)

    // Calculate accuracy
    let correct = 0
    for (let i = 0; i < value.length; i++) {
      if (value[i] === race.text[i]) {
        correct++
      }
    }
    const currentAccuracy = value.length > 0 
      ? Math.round((correct / value.length) * 100)
      : 100
    setAccuracy(currentAccuracy)

    // Check if complete
    if (value === race.text) {
      const endTime = Date.now()
      const timeInMinutes = (endTime - startTime!) / 60000
      const words = race.text.split(' ').length
      const calculatedWpm = Math.round(words / timeInMinutes)
      
      setWpm(calculatedWpm)
      setIsComplete(true)
    }
  }

  const handleSubmit = async () => {
    await onComplete(race.id, wpm, accuracy)
  }

  const getCharClass = (index: number) => {
    if (index >= input.length) return ''
    return input[index] === race.text[index] ? 'correct' : 'incorrect'
  }

  return (
    <div className="typing-game">
      <div className="game-header">
        <button onClick={onBack} className="back-btn">← Back</button>
        <h2>Race #{race.id}</h2>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="label">Accuracy</span>
          <span className="value">{accuracy}%</span>
        </div>
        {startTime && (
          <div className="stat">
            <span className="label">Time</span>
            <span className="value">
              {Math.floor((Date.now() - startTime) / 1000)}s
            </span>
          </div>
        )}
        {isComplete && (
          <div className="stat">
            <span className="label">WPM</span>
            <span className="value">{wpm}</span>
          </div>
        )}
      </div>

      <div className="text-display">
        {race.text.split('').map((char, idx) => (
          <span key={idx} className={getCharClass(idx)}>
            {char}
          </span>
        ))}
      </div>

      <input
        ref={inputRef}
        type="text"
        value={input}
        onChange={handleInputChange}
        disabled={isComplete}
        className="typing-input"
        placeholder="Start typing..."
      />

      {isComplete && (
        <div className="completion">
          <h3>🎉 Race Complete!</h3>
          <p>WPM: {wpm} | Accuracy: {accuracy}%</p>
          <button onClick={handleSubmit} className="submit-btn">
            Submit Result
          </button>
        </div>
      )}
    </div>
  )
}
