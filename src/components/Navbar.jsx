const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'explorer', label: '3D Explorer', badge: '3D' },
  { id: 'quiz', label: 'Quiz & Evaluation' },
  { id: 'about', label: 'About Study' }
];

export default function Navbar({ view, onNavigate }) {
  const tabClass = (active, mobile = false) => {
    const size = mobile ? 'whitespace-nowrap px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-sm';
    const colors = active
      ? 'bg-amt-600 text-white'
      : 'text-slate-600 hover:bg-amt-50 hover:text-amt-800';
    return `${size} rounded-lg font-semibold transition-colors flex items-center gap-1.5 ${colors}`;
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-3 text-left group focus:outline-none"
        >
          <div className="w-10 h-10 rounded-full bg-amt-900 border-2 border-amt-600 flex items-center justify-center shadow-sm shrink-0 group-hover:scale-105 transition-transform">
            <svg
              className="w-5 h-5 text-white"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
            </svg>
          </div>
          <div className="leading-tight">
            <div className="text-amt-700 font-bold text-base sm:text-lg tracking-tight">
              Cessna 172 Parts ID
            </div>
            <div className="text-[11px] font-medium text-slate-500 hidden sm:block">
              AMT Learning &amp; Evaluation Tool
            </div>
          </div>
        </button>

        <nav className="hidden md:flex items-center gap-1" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={tabClass(view === item.id)}
            >
              <span>{item.label}</span>
              {item.badge && (
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                    view === item.id ? 'bg-white/20 text-white' : 'bg-amt-100 text-amt-800'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="hidden md:block w-10" />
      </div>

      <div className="md:hidden border-t border-slate-100 px-3 py-2 flex items-center gap-1 overflow-x-auto bg-white">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={tabClass(view === item.id, true)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
}
