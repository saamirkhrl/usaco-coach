import { NavLink } from 'react-router-dom'
import { useHealth } from '../lib/healthContext'

const links = [
  { to: '/', label: 'Learn', end: true },
  { to: '/problems', label: 'Problems', end: false },
  { to: '/progress', label: 'Progress', end: true },
]

export default function TopBar() {
  const { offline } = useHealth()
  return (
    <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-line bg-card px-6">
      <div className="flex h-full items-center gap-8">
        <NavLink to="/" className="flex items-center gap-2 text-[16px] font-semibold no-underline">
          <span className="inline-block size-[10px] bg-bronze" aria-hidden="true" />
          USACO Coach
        </NavLink>
        <nav className="flex h-full items-stretch gap-6" aria-label="Main">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `flex items-center border-b-2 text-[14px] no-underline ${
                  isActive ? 'border-bronze text-ink' : 'border-transparent text-muted'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
      </div>
      {offline && (
        <div className="flex items-center gap-2 text-[13px] text-muted" role="status">
          <span className="inline-block size-[8px] rounded-full bg-fail" aria-hidden="true" />
          Server offline
        </div>
      )}
    </header>
  )
}
