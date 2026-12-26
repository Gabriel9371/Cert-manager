const PATHS = {
  // menu
  signal: <path d="M2 17h4V7h6v10h4V7h6" />,
  certificate: <><path d="M5 3h10l4 4v14H5z" /><path d="M15 3v4h4M8.5 12h7M8.5 16h4" /></>,
  import: <><path d="M12 3v11M7.5 9.5 12 14l4.5-4.5" /><path d="M4 16v4h16v-4" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.5-3.6 3-5.5 6.5-5.5s6 1.9 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 15c2 .8 3.2 2.5 3.5 5" /></>,
  logs: <path d="M4 6h2M4 12h2M4 18h2M10 6h10M10 12h10M10 18h6" />,
  // status
  ACTIVE: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  TO_RENEW: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2.5" /></>,
  RENEWING: <><path d="M20 11a8 8 0 0 0-14.3-4L4 9M4 13a8 8 0 0 0 14.3 4L20 15" /><path d="M4 4.5V9h4.5M20 19.5V15h-4.5" /></>,
  EXPIRED: <path d="m6 6 12 12M18 6 6 18" />,
  RENEWED: <path d="m5 12.5 4.5 4.5L19 7.5" />,
}

export default function Icon({ name, className = 'h-5 w-5' }) {
  return (
    <svg
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeLinecap="square"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      {PATHS[name]}
    </svg>
  )
}
