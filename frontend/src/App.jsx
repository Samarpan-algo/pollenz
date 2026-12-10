import { Navigate, Route, Routes } from 'react-router'
import { Layout, RequireAuth } from './components/Layout.jsx'
import { useAuth } from './auth/AuthContext.jsx'
import { LoginPage, RegisterPage } from './pages/AuthPages.jsx'
import CommunitiesPage from './pages/CommunitiesPage.jsx'
import CommunityPage from './pages/CommunityPage.jsx'
import LandingPage from './pages/LandingPage.jsx'
import PoolPage from './pages/PoolPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'

function GuestOnly({ children }) {
  const { token } = useAuth()
  return token ? <Navigate to="/" replace /> : children
}

/** "/" shows the landing page to visitors and the communities list to signed-in users. */
function Home() {
  const { token } = useAuth()
  if (!token) return <LandingPage />
  return (
    <Layout>
      <CommunitiesPage />
    </Layout>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
      <Route index element={<Home />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="communities/:id" element={<CommunityPage />} />
          <Route path="pools/:id" element={<PoolPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
