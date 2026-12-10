import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../auth/AuthContext.jsx'
import { Avatar, Logo } from './ui.jsx'

export function RequireAuth() {
  const { token } = useAuth()
  const location = useLocation()
  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

/** App shell for signed-in pages. Renders `children` if given, otherwise the matched child route. */
export function Layout({ children }) {
  const { user, signOut } = useAuth()
  const link = ({ isActive }) =>
    `rounded-full px-2 py-1.5 sm:px-3 ${isActive ? 'bg-marigold-soft font-semibold text-ink' : 'text-ink-muted hover:text-ink'}`
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-surface">
        <nav className="mx-auto flex max-w-5xl items-center gap-1 px-4 py-2 text-sm sm:gap-2">
          <Link to="/" aria-label="Pollenz home" className="mr-1 sm:mr-3">
            <Logo className="text-lg" />
          </Link>
          <NavLink to="/" end className={link}>
            Communities
          </NavLink>
          <NavLink to="/profile" className={link}>
            Profile
          </NavLink>
          <span className="ml-auto hidden items-center gap-2 truncate text-ink-muted sm:flex">
            <Avatar name={user?.name} size="sm" />
            {user?.name}
          </span>
          <button type="button" onClick={signOut} className="ml-auto rounded-full px-2 py-1.5 whitespace-nowrap text-ink-muted hover:text-ink sm:ml-0 sm:px-3">
            Log out
          </button>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">{children ?? <Outlet />}</main>
    </div>
  )
}
