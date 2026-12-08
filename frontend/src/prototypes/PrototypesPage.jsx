import { useState } from 'react'
import V1Feed from './v1/Feed'
import V1SelectItems from './v1/SelectItems'
import V2Feed from './v2/Feed'
import V2SelectItems from './v2/SelectItems'
import V3Feed from './v3/Feed'
import V3SelectItems from './v3/SelectItems'
import V4Feed from './v4/Feed'
import V4SelectItems from './v4/SelectItems'

const variants = [
  { name: 'V1', Feed: V1Feed, SelectItems: V1SelectItems },
  { name: 'V2', Feed: V2Feed, SelectItems: V2SelectItems },
  { name: 'V3', Feed: V3Feed, SelectItems: V3SelectItems },
  { name: 'V4', Feed: V4Feed, SelectItems: V4SelectItems },
]

// A temporary page to compare the four design directions side by side.
function PrototypesPage() {
  const [chosenName, setChosenName] = useState('V4')
  const chosen = variants.find((variant) => variant.name === chosenName)

  return (
    <main>
      <div className="flex gap-2 border-b p-4">
        {variants.map((variant) => (
          <button
            key={variant.name}
            type="button"
            aria-pressed={variant.name === chosenName}
            onClick={() => setChosenName(variant.name)}
            className="rounded border px-4 py-2 aria-pressed:bg-black aria-pressed:text-white"
          >
            {variant.name}
          </button>
        ))}
      </div>

      <chosen.Feed />
      <chosen.SelectItems />
    </main>
  )
}

export default PrototypesPage
