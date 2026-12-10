import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import * as authApi from '../api/auth.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { useAction } from '../hooks/useAction.js'
import { Button, Card, ErrorText, Field, Input, Logo } from '../components/ui.jsx'

function AuthShell({ title, children, footer }) {
  return (
    <div className="mx-auto max-w-sm space-y-5 px-4 py-10">
      <div className="space-y-2 text-center">
        <Link to="/" aria-label="Pollenz home" className="inline-block">
          <Logo className="text-2xl" />
        </Link>
        <p className="text-sm text-ink-muted">Pool one grocery order with your hostel and split the bill exactly.</p>
      </div>
      <Card className="space-y-4 p-6">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {children}
      </Card>
      <p className="text-center text-sm text-ink-muted">{footer}</p>
    </div>
  )
}

function useSignInRedirect() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  return (res) => {
    signIn(res)
    navigate(location.state?.from || '/', { replace: true })
  }
}

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { busy, error, run } = useAction()
  const done = useSignInRedirect()

  const submit = (e) => {
    e.preventDefault()
    run(async () => done(await authApi.login({ email: email.trim(), password })))
  }

  return (
    <AuthShell
      title="Log in"
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-semibold text-marigold-ink underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-3">
        <Field label="Email">
          <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password">
          <Input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Logging in...' : 'Log in'}
        </Button>
      </form>
    </AuthShell>
  )
}

export function RegisterPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { busy, error, run } = useAction()
  const done = useSignInRedirect()

  const submit = (e) => {
    e.preventDefault()
    run(async () => done(await authApi.register({ name: name.trim(), email: email.trim(), password })))
  }

  return (
    <AuthShell
      title="Create account"
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-marigold-ink underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-3">
        <Field label="Name">
          <Input autoComplete="name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Email">
          <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" hint="At least 8 characters.">
          <Input
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={72}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Creating...' : 'Create account'}
        </Button>
      </form>
    </AuthShell>
  )
}
