import { useEffect, useState } from 'react'
import api from '../lib/api'

// One entry per state: the words to show and the colours of the message box.
const STATES = {
  loading: { text: 'Checking database…', style: 'bg-stone-100 text-stone-700' },
  connected: { text: 'Database connected', style: 'bg-emerald-100 text-emerald-900' },
  databaseDown: { text: 'The database is not reachable.', style: 'bg-red-100 text-red-900' },
  backendDown: { text: 'Cannot reach the backend.', style: 'bg-red-100 text-red-900' },
}

function HealthStatus() {
  const [state, setState] = useState('loading')

  useEffect(() => {
    // The controller lets us cancel the request if the page closes first.
    const controller = new AbortController()

    api
      .get('/health', { signal: controller.signal, timeout: 10000 })
      .then((response) => {
        setState(response.data.database === true ? 'connected' : 'backendDown')
      })
      .catch((error) => {
        if (controller.signal.aborted) return

        // Only our health route answers with "database: false".
        setState(error.response?.data?.database === false ? 'databaseDown' : 'backendDown')
      })

    return () => controller.abort()
  }, [])

  return (
    <p role="status" className={`rounded-lg px-4 py-3 font-medium ${STATES[state].style}`}>
      {STATES[state].text}
    </p>
  )
}

export default HealthStatus
