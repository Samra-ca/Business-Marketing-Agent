import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext.jsx'
import Layout from './components/Layout.jsx'
import Login from './pages/Login.jsx'
import Signup from './pages/Signup.jsx'
import Dashboard from './pages/Dashboard.jsx'
import CreateCampaignPage from './pages/CreateCampaignPage.jsx'
import SocialPage from './pages/SocialPage.jsx'
import EmailPage from './pages/EmailPage.jsx'
import WhatsAppPage from './pages/WhatsAppPage.jsx'
import GooglePage from './pages/GooglePage.jsx'
import AnalyticsPage from './pages/AnalyticsPage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'

function Protected({ children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/create" element={<CreateCampaignPage />} />
        <Route path="/social" element={<SocialPage />} />
        <Route path="/email" element={<EmailPage />} />
        <Route path="/whatsapp" element={<WhatsAppPage />} />
        <Route path="/google" element={<GooglePage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}