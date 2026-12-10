import { Link } from 'react-router'
import HoneycombHero from '../components/HoneycombHero.jsx'
import { ButtonLink, Logo } from '../components/ui.jsx'

// Only features that exist in Pollenz today.
const FEATURES = [
  {
    title: 'Pool orders',
    body: 'Start a pool for Blinkit, Instamart, Zepto, BigBasket or any other app. Set a target, usually the free-delivery minimum, and a closing time. Everyone adds their own items.',
  },
  {
    title: 'Live updates',
    body: 'When someone joins, adds an item or sends a message, everyone in the pool sees it straight away. Each pool has its own chat.',
  },
  {
    title: 'Exact bill split',
    body: 'The host enters what each item really cost and the delivery fees. Everyone pays for their own items plus an equal share of the fees, to the paisa.',
  },
  {
    title: 'UPI payment tracking',
    body: 'Pay the host directly from your UPI app. The host marks who has paid, and the pool settles when everyone has. Pollenz never holds your money.',
  },
]

const STEPS = [
  'Create a community for your hostel or flat, or join one with an invite code.',
  'Start a pool or join one, and add the items you want.',
  'The host locks the pool, places the order in the app and enters the final bill.',
  'Pay the host your share by UPI. The host marks you paid.',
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

        <section aria-labelledby="features" className="border-y border-line bg-surface">
          <div className="mx-auto max-w-5xl px-4 py-12">
            <h2 id="features" className="text-2xl font-extrabold tracking-tight">
              What Pollenz does
            </h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {FEATURES.map((f) => (
                <li key={f.title} className="rounded-2xl border border-line bg-paper p-5">
                  <h3 className="text-lg font-bold">{f.title}</h3>
                  <p className="mt-1 text-ink-muted">{f.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="how" className="mx-auto max-w-5xl px-4 py-12">
          <h2 id="how" className="text-2xl font-extrabold tracking-tight">
            How it works
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s} className="flex gap-3 lg:flex-col">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-marigold font-bold text-ink"
                >
                  {i + 1}
                </span>
                <p>
                  <span className="sr-only">Step {i + 1}: </span>
                  {s}
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-8 rounded-2xl bg-marigold-soft p-4 text-sm">
            Pollenz does not place orders or take payments. The host orders in the delivery app, and
            members pay the host directly by UPI.
          </p>
        </section>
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
