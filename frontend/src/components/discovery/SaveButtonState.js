import { useRef, useState } from 'react'
import { saveListing, unsaveListing } from '../../api/saves'

// Keeps the bookmark of one listing. A click changes the screen at once.
// The server is told afterwards, one request at a time, and a failure puts the bookmark back.
export default function useSaveState(listingId, initialSaved) {
  const [isSaved, setIsSaved] = useState(Boolean(initialSaved))
  const [hasError, setHasError] = useState(false)
  // A ref is a value that survives renders without causing one. These three follow the requests.
  const serverState = useRef(Boolean(initialSaved))
  const wantedState = useRef(Boolean(initialSaved))
  const isSending = useRef(false)

  async function sendUntilInSync() {
    isSending.current = true
    // Two quick clicks leave a different wanted state while a request runs, so loop until both agree.
    while (wantedState.current !== serverState.current) {
      const target = wantedState.current
      try {
        await (target ? saveListing(listingId) : unsaveListing(listingId))
        serverState.current = target
      } catch {
        wantedState.current = serverState.current
        setIsSaved(serverState.current)
        setHasError(true)
      }
    }
    isSending.current = false
  }

  function toggle() {
    setHasError(false)
    wantedState.current = !wantedState.current
    setIsSaved(wantedState.current)
    if (!isSending.current) sendUntilInSync()
  }

  return { isSaved, hasError, toggle }
}
