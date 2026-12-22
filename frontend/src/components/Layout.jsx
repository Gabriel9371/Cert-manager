import { NavLink, Outlet } from 'react-router-dom'

const links = [
  { to: '/', label: 'Visão geral', end: true, icon: 'grid' },
  { to: '/certificados', label: 'Certificados', icon: 'certificate' },
  { to: '/usuarios', label: 'Usuários', icon: 'users' },
]

const linkClass = ({ isActive }) =>
  `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
    isActive
      ? 'bg-white/12 text-white shadow-sm ring-1 ring-white/10'
      : 'text-emerald-50/75 hover:bg-white/8 hover:text-white'
  }`

function Icon({ name }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    certificate: <><path d="M12 3 5 6v5c0 4.2 2.9 7.7 7 9 4.1-1.3 7-4.8 7-9V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></>,
    users: <><circle cx="9" cy="8" r="3" /><path d="M3 20c.5-3.1 2.5-5 6-5s5.5 1.9 6 5" /><path d="M16 5.2a3 3 0 0 1 0 5.6M18 15c1.7.8 2.7 2.1 3 4" /></>,
  }
  return <svg aria-hidden="true" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24">{paths[name]}</svg>
}

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-[#31554b] bg-[#173d35] px-4 py-4 text-white md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-b-0 md:border-r md:px-5 md:py-6">
        <div className="mb-7 flex items-center gap-3 px-1">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#d7b56d] text-base font-bold text-[#173d35] shadow-lg shadow-black/10">C</div>
          <div>
            <h1 className="text-[15px] font-semibold tracking-tight">CertManager</h1>
            <p className="mt-0.5 text-[11px] text-emerald-50/65">Gestão de certificados</p>
          </div>
        </div>
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-50/50">Menu principal</p>
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {links.map(({ to, label, end, icon }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              <Icon name={icon} />
              <span className="whitespace-nowrap">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto hidden rounded-2xl border border-white/10 bg-white/5 p-4 md:block">
          <p className="text-xs font-semibold text-white">Mais previsibilidade, menos urgências.</p>
          <p className="mt-2 text-[11px] leading-relaxed text-emerald-50/65">Acompanhe prazos e renovações em um só lugar.</p>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-7 md:px-10 md:py-9">
        <Outlet />
      </main>
    </div>
  )
}
