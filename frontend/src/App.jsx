import { Route, Routes } from 'react-router'
import HealthPage from './components/HealthPage'
import ProtectedRoute from './components/ProtectedRoute'
import AccountPage from './pages/AccountPage'
import ComingSoonPage from './pages/ComingSoonPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import PrototypesPage from './prototypes/PrototypesPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/health" element={<HealthPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/prototypes" element={<PrototypesPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/account" element={<AccountPage />} />
        <Route path="/sell" element={<ComingSoonPage title="Sell an item" />} />
        <Route path="/me/listings" element={<ComingSoonPage title="My listings" />} />
        <Route path="/saved" element={<ComingSoonPage title="Saved" />} />
        <Route path="/messages" element={<ComingSoonPage title="Messages" />} />
      </Route>
    </Routes>
  )
}

export default App
