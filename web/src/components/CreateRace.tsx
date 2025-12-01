import { useState } from 'react'

interface CreateRaceProps {
  onCreate: (text: string) => Promise<void>
}

const SAMPLE_TEXTS = [
  "The quick brown fox jumps over the lazy dog",
  "Pack my box with five dozen liquor jugs",
  "How vexingly quick daft zebras jump",
  "The five boxing wizards jump quickly",
  "Sphinx of black quartz, judge my vow"
]

export default function CreateRace({ onCreate }: CreateRaceProps) {
  const [text, setText] = useState('')
  const [creating, setCreating] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return

    setCreating(true)
    try {
      await onCreate(text)
      setText('')
    } finally {
      setCreating(false)
    }
  }

  const useSampleText = () => {
    const randomText = SAMPLE_TEXTS[Math.floor(Math.random() * SAMPLE_TEXTS.length)]
    setText(randomText)
  }

  return (
    <div className="create-race">
      <h2>Create New Race</h2>
      <form onSubmit={handleSubmit}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter text for the race..."
          rows={3}
          disabled={creating}
        />
        <div className="button-group">
          <button type="button" onClick={useSampleText} disabled={creating}>
            Use Sample Text
          </button>
          <button type="submit" disabled={creating || !text.trim()}>
            {creating ? 'Creating...' : 'Create Race'}
          </button>
        </div>
      </form>
    </div>
  )
}
