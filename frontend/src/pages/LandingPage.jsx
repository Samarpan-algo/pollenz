import { Link } from 'react-router'
import HoneycombHero from '../components/HoneycombHero.jsx'
import HowItWorks from '../components/HowItWorks.jsx'
import { BagIcon, BoltIcon, RupeeIcon, SplitIcon } from '../components/icons.jsx'
import { ButtonLink, Logo } from '../components/ui.jsx'

// Only features that exist in Pollenz today. One line each, at most 8 words.
const FEATURES = [
  { title: 'Pool orders', body: 'Pool one order from any delivery app.', Icon: BagIcon },
  { title: 'Live updates', body: 'Items, members and chat update instantly.', Icon: BoltIcon },
  { title: 'Exact bill split', body: 'Your items plus an equal fee share.', Icon: SplitIcon },
  { title: 'UPI payment tracking', body: 'Pay the host by UPI. See who paid.', Icon: RupeeIcon },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link to="/" aria-label="Pollenz home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-1">
          <ButtonLink as={Link} to="/login" variant="ghost" className="px-3">
            Log in
          </ButtonLink>
          <ButtonLink as={Link} to="/register" variant="brand" className="px-4">
            Sign up
          </ButtonLink>
        </nav>
      </header>

      <main>
        {/* Mobile: headline, animation, text, button. Desktop: text left, animation right. */}
        <section className="mx-auto grid max-w-5xl items-center gap-x-10 gap-y-3 px-4 pt-4 pb-12 lg:grid-cols-2 lg:pt-12 lg:pb-20">
          <h1 className="text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl lg:col-start-1 lg:self-end">
            Order groceries together, split the bill exactly.
          </h1>
          <HoneycombHero className="mx-auto w-full max-w-44 sm:max-w-64 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:max-w-md" />
          <p className="text-base text-ink-muted sm:text-lg lg:col-start-1">
            Pool one quick-commerce order with your hostel. The host places the order, everyone pays
            their share by UPI, and Pollenz keeps track.
          </p>
          <div className="lg:col-start-1 lg:self-start">
            <ButtonLink as={Link} to="/register" variant="brand" className="w-full px-6 py-3 text-base sm:w-auto">
              Sign up free
            </ButtonLink>
          </div>
        </section>

        <section id="what-it-does" aria-labelledby="features" className="border-y border-line bg-surface">
          <div className="mx-auto max-w-5xl px-4 py-12">
            <h2 id="features" className="text-2xl font-extrabold tracking-tight">
              What Pollenz does
            </h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((f) => (
                <li key={f.title} className="rounded-2xl border border-line bg-paper p-5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-marigold-soft text-marigold-ink">
                    <f.Icon />
                  </span>
                  <h3 className="mt-3 text-lg font-bold">{f.title}</h3>
                  <p className="mt-1 text-ink-muted">{f.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <HowItWorks />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-ink-muted">
          <Logo className="text-base" />
          <nav className="flex gap-4">
            <Link to="/login" className="hover:text-ink">
              Log in
            </Link>
            <Link to="/register" className="hover:text-ink">
              Sign up
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
