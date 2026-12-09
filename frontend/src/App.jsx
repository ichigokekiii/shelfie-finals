import { Navigate, Route, Routes } from 'react-router'
import ErrorBoundary from './components/ErrorBoundary'
import HealthPage from './components/HealthPage'
import ProtectedRoute from './components/ProtectedRoute'
import SessionExpiredRedirect from './components/SessionExpiredRedirect'
import EditProfilePage from './pages/EditProfilePage'
import FeedPage from './pages/FeedPage'
import HomePage from './pages/HomePage'
import InboxPage from './pages/InboxPage'
import ListingFormPage from './pages/ListingFormPage'
import ListingPage from './pages/ListingPage'
import LoginPage from './pages/LoginPage'
import MyProfilePage from './pages/MyProfilePage'
import NotFoundPage from './pages/NotFoundPage'
import RegisterPage from './pages/RegisterPage'
import SellDetailsPage from './pages/SellDetailsPage'
import SellerPage from './pages/SellerPage'
import SellPage from './pages/SellPage'
import ThreadPage from './pages/ThreadPage'

function App() {
  return (
    <ErrorBoundary>
      <SessionExpiredRedirect />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/browse" element={<FeedPage />} />
        <Route path="/listings/:id" element={<ListingPage />} />
        <Route path="/users/:id" element={<SellerPage />} />
        <Route path="/health" element={<HealthPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Every route inside this one needs a signed-in member. */}
        <Route element={<ProtectedRoute />}>
          <Route path="/sell" element={<SellPage />} />
          <Route path="/sell/details" element={<SellDetailsPage />} />
          <Route path="/listings/new" element={<ListingFormPage />} />
          <Route path="/listings/:id/edit" element={<ListingFormPage />} />
          {/* The four profile tabs are one page. It reads the address to pick the tab. */}
          <Route path="/me/listings" element={<MyProfilePage />} />
          <Route path="/me/saved" element={<MyProfilePage />} />
          <Route path="/me/requests" element={<MyProfilePage />} />
          <Route path="/me/about" element={<MyProfilePage />} />
          <Route path="/me/edit" element={<EditProfilePage />} />
          <Route path="/messages" element={<InboxPage />} />
          <Route path="/messages/:id" element={<ThreadPage />} />
          {/* Old addresses that now live on the profile page. */}
          <Route path="/account" element={<Navigate to="/me/about" replace />} />
          <Route path="/saved" element={<Navigate to="/me/saved" replace />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </ErrorBoundary>
  )
}

export default App
