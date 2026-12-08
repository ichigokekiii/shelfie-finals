import { Route, Routes } from 'react-router'
import HealthPage from './components/HealthPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<HealthPage />} />
    </Routes>
  )
}

export default App
