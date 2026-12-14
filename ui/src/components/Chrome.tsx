import { NavLink, Link } from 'react-router-dom'

export const REPO = 'https://github.com/vibhorrrrr/SecondOrder'

export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#17160f" />
      <path d="M7 21c4 0 5-10 9-10s5 6 9 6" fill="none" stroke="#f5f3ee" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="25" cy="17" r="2.6" fill="#e4572e" />
    </svg>
  )
}

export function Nav() {
  const cls = ({ isActive }: { isActive: boolean }) => `nav-link${isActive ? ' active' : ''}`
  return (
    <nav className="nav" aria-label="Main">
      <div className="wrap nav-in">
        <Link to="/" className="brand"><Mark /> SecondOrder</Link>
        <div className="nav-links">
          <NavLink to="/" end className={cls}>Overview</NavLink>
          <NavLink to="/lab" className={cls}>Decision lab</NavLink>
          <a href={REPO} target="_blank" rel="noopener" className="nav-link">GitHub ↗</a>
        </div>
      </div>
    </nav>
  )
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <span>SecondOrder · MIT licensed · runs entirely in your browser, no data leaves the page.</span>
        <span><a className="link" href={REPO} target="_blank" rel="noopener">Source</a> · <a className="link" href={`${REPO}/blob/main/docs/model.md`} target="_blank" rel="noopener">Model notes</a></span>
      </div>
    </footer>
  )
}
