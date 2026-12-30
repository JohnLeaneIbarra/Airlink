import { useMemo, useState } from 'react';
import { CategoryIcon } from '../utils/icons.jsx';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'completed', label: 'Completed' },
  { id: 'not_started', label: 'Not Started' }
];

export default function DashboardView({
  categories,
  allParts,
  masteredIds,
  quizHistory,
  found3dCount,
  onNavigate,
  onOpenCategory
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const stats = useMemo(() => {
    const totalParts = allParts.length;
    const completedTotal = allParts.filter((p) => masteredIds.has(p.id)).length;
    const systemsDone = categories.filter((c) => c.parts.every((p) => masteredIds.has(p.id))).length;
    const bestScore = quizHistory.length ? Math.max(...quizHistory.map((h) => h.percent)) : null;
    const pct = totalParts ? Math.round((completedTotal / totalParts) * 100) : 0;
    return { totalParts, completedTotal, systemsDone, bestScore, pct };
  }, [categories, allParts, masteredIds, quizHistory]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories.filter((cat) => {
      const done = cat.parts.filter((p) => masteredIds.has(p.id)).length;
      const total = cat.parts.length;
      if (statusFilter === 'completed' && done !== total) return false;
      if (statusFilter === 'in_progress' && (done === 0 || done === total)) return false;
      if (statusFilter === 'not_started' && done !== 0) return false;
      if (!q) return true;
      if (cat.title.toLowerCase().includes(q) || cat.ata.toLowerCase().includes(q)) return true;
      return cat.parts.some(
        (p) => p.name.toLowerCase().includes(q) || p.function.toLowerCase().includes(q)
      );
    });
  }, [categories, masteredIds, searchQuery, statusFilter]);

  return (
    <section id="view-dashboard" className="view-panel">
      {/* Header & Overall Mastery */}
      <div className="mb-4">
        <button
          type="button"
          onClick={() => onNavigate('welcome')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 font-semibold text-xs transition-colors"
        >
          <span aria-hidden="true">&larr;</span>
          <span>Back to Front Page</span>
        </button>
      </div>
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-sky-200 text-xs font-bold uppercase tracking-widest leading-snug mb-1 drop-shadow-sm">
            AMT Learning Hangar
          </p>
          <h1 className="text-white text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight drop-shadow-sm">
            Cessna 172 Parts Identifier
          </h1>
          <p className="text-white/95 text-sm sm:text-base font-medium mt-1 drop-shadow-sm">
            Select a Cessna 172 System Category to begin parts identification
          </p>
        </div>

        <div className="bg-amt-900/75 backdrop-blur-md border border-white/35 rounded-2xl px-5 py-4 text-white min-w-[260px] sm:min-w-[300px] shadow-lg">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-sky-200 mb-2">
            <span>Overall Mastery</span>
            <span className="text-white">
              {stats.completedTotal} / {stats.totalParts} PARTS
            </span>
          </div>
          <div className="w-full h-2.5 bg-black/40 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-300 progress-shimmer rounded-full transition-all duration-500"
              style={{ width: `${stats.pct}%` }}
            />
          </div>
          <div className="flex items-center justify-between mt-2.5 text-xs text-white font-medium">
            <span>{stats.pct}% completed</span>
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="font-bold text-sky-200 underline underline-offset-2 hover:text-white"
            >
              Take Evaluation &rarr;
            </button>
          </div>
        </div>
      </div>

      {/* Featured Cessna 172 Hero Card */}
      <div className="mb-8 rounded-2xl bg-white shadow-xl overflow-hidden border border-white/80">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-8 relative min-h-[260px] sm:min-h-[320px] flex flex-col justify-between p-5 sm:p-6 overflow-hidden bg-slate-900">
            <img
              src="/assets/images/cessna-172-hero.jpg"
              alt="Cessna 172 Skyhawk in flight"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-slate-950/40 pointer-events-none" />
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-2 mt-auto">
              <p className="text-white text-xs sm:text-sm font-semibold max-w-md drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                Interactive <span className="font-extrabold text-sky-200">3D Cessna 172 Skyhawk</span>{' '}
                with separate <span className="font-bold">Wing</span>,{' '}
                <span className="font-bold">Engine</span>,{' '}
                <span className="font-bold">Landing Gear</span>, and{' '}
                <span className="font-bold">Cockpit</span> models.
              </p>
            </div>
          </div>

          <div className="lg:col-span-4 p-6 flex flex-col justify-between bg-white">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amt-50 text-amt-700 border border-amt-200 mb-3">
                Interactive Module
              </span>
              <h2 className="text-xl font-bold text-slate-900 leading-snug">
                3D Aircraft Parts Explorer
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Orbit, zoom, and inspect your{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 text-amt-800 text-xs font-mono">
                  cessna172_airlink_v3.glb
                </code>{' '}
                model in real time with PBR lighting, camera presets, and clickable AMT part hotspots.
              </p>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <dt className="text-slate-500 font-medium">Categories</dt>
                  <dd className="text-slate-900 font-bold text-base mt-0.5">{categories.length}</dd>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <dt className="text-slate-500 font-medium">Cessna Parts</dt>
                  <dd className="text-slate-900 font-bold text-base mt-0.5">{stats.totalParts}</dd>
                </div>
              </dl>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onNavigate('explorer')}
                className="w-full py-2.5 px-4 rounded-xl bg-amt-600 hover:bg-amt-700 text-white font-semibold text-sm shadow-sm transition-colors flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                  <line x1="12" y1="22.08" x2="12" y2="12" />
                </svg>
                Open Full 3D Workspace
              </button>
              <button
                type="button"
                onClick={() => onNavigate('quiz')}
                className="w-full py-2 px-4 rounded-xl bg-amt-50 hover:bg-amt-100 text-amt-800 font-semibold text-sm border border-amt-200 transition-colors"
              >
                Start Identification Quiz
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick 4-Step Workflow Guide */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mb-6" aria-label="How to use this tool">
        <a
          href="#categories-grid"
          className="group rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3.5 py-2.5 text-white flex items-center gap-2.5 transition-colors"
        >
          <span className="w-6 h-6 rounded-full bg-sky-300 text-slate-950 text-xs font-extrabold flex items-center justify-center shrink-0">1</span>
          <span className="text-xs font-semibold leading-tight">
            Pick a Category<br />
            <span className="text-white/70 font-normal">Study parts &amp; ATA notes</span>
          </span>
        </a>
        <button
          type="button"
          onClick={() => onNavigate('explorer')}
          className="text-left group rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3.5 py-2.5 text-white flex items-center gap-2.5 transition-colors"
        >
          <span className="w-6 h-6 rounded-full bg-sky-300 text-slate-950 text-xs font-extrabold flex items-center justify-center shrink-0">2</span>
          <span className="text-xs font-semibold leading-tight">
            Inspect in 3D<br />
            <span className="text-white/70 font-normal">Orbit, X-Ray &amp; explode</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('quiz')}
          className="text-left group rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3.5 py-2.5 text-white flex items-center gap-2.5 transition-colors"
        >
          <span className="w-6 h-6 rounded-full bg-sky-300 text-slate-950 text-xs font-extrabold flex items-center justify-center shrink-0">3</span>
          <span className="text-xs font-semibold leading-tight">
            Take Assessment<br />
            <span className="text-white/70 font-normal">Pre/Post-Test or Practice</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('quiz')}
          className="text-left group rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3.5 py-2.5 text-white flex items-center gap-2.5 transition-colors"
        >
          <span className="w-6 h-6 rounded-full bg-sky-300 text-slate-950 text-xs font-extrabold flex items-center justify-center shrink-0">4</span>
          <span className="text-xs font-semibold leading-tight">
            Export Results<br />
            <span className="text-white/70 font-normal">One-click CSV report</span>
          </span>
        </button>
      </div>

      {/* Quick KPI Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <div className="kpi-card rounded-2xl bg-amt-900/75 backdrop-blur-md border border-slate-400/30 px-4 py-3 text-white flex items-center justify-between shadow-md">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-200">Parts Identified</div>
            <div className="text-xl font-extrabold text-white">
              {stats.completedTotal} / {stats.totalParts}
            </div>
          </div>
          <span className="w-9 h-9 rounded-xl bg-white/15 border border-sky-200/25 flex items-center justify-center text-sky-100 font-bold text-sm">ID</span>
        </div>
        <div className="kpi-card rounded-2xl bg-amt-900/75 backdrop-blur-md border border-slate-400/30 px-4 py-3 text-white flex items-center justify-between shadow-md">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-200">Categories Done</div>
            <div className="text-xl font-extrabold text-white">
              {stats.systemsDone} / {categories.length}
            </div>
          </div>
          <span className="w-9 h-9 rounded-xl bg-white/15 border border-sky-200/25 flex items-center justify-center text-sky-100 font-bold text-sm">&#10003;</span>
        </div>
        <div className="kpi-card rounded-2xl bg-amt-900/75 backdrop-blur-md border border-slate-400/30 px-4 py-3 text-white flex items-center justify-between shadow-md">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-200">Best Quiz Score</div>
            <div className="text-xl font-extrabold text-white">
              {stats.bestScore === null ? '—' : `${stats.bestScore}%`}
            </div>
          </div>
          <span className="w-9 h-9 rounded-xl bg-white/15 border border-sky-200/25 flex items-center justify-center text-sky-100 font-bold text-sm">%</span>
        </div>
        <div className="kpi-card rounded-2xl bg-amt-900/75 backdrop-blur-md border border-slate-400/30 px-4 py-3 text-white flex items-center justify-between shadow-md">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-200">3D Challenge Found</div>
            <div className="text-xl font-extrabold text-white">{found3dCount}</div>
          </div>
          <span className="w-9 h-9 rounded-xl bg-white/15 border border-sky-200/25 flex items-center justify-center text-sky-100 font-bold text-xs">3D</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-white font-bold text-lg tracking-tight mr-2">Aircraft System Categories</h2>
          <div className="inline-flex items-center gap-1 bg-black/20 p-1 rounded-xl border border-white/15">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={
                  statusFilter === tab.id
                    ? 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-amt-800'
                    : 'px-2.5 py-1 rounded-lg text-[11px] font-bold text-white/85 hover:bg-white/10'
                }
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full md:w-72">
          <svg
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            maxLength={100}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search category or part..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white text-sm text-slate-800 placeholder:text-slate-400 shadow-sm border border-transparent focus:outline-none focus:ring-2 focus:ring-sky-300"
          />
        </div>
      </div>

      {/* 3-Column Category Cards */}
      <div id="categories-grid" className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
        {filtered.map((cat, idx) => {
          const done = cat.parts.filter((p) => masteredIds.has(p.id)).length;
          const total = cat.parts.length;
          const catPct = total ? Math.round((done / total) * 100) : 0;
          const isComplete = done === total && total > 0;
          return (
            <button
              key={cat.id}
              type="button"
              style={{ animationDelay: `${Math.min(idx * 45, 450)}ms` }}
              onClick={() => onOpenCategory(cat.id)}
              className="amt-card w-full text-left bg-white p-5 shadow-md border border-white/90 flex flex-col justify-between min-h-[126px] focus:outline-none focus:ring-2 focus:ring-sky-300"
            >
              <div className="flex items-start gap-3.5 w-full">
                <div className="w-10 h-10 rounded-xl bg-amt-50 text-amt-700 border border-amt-100 flex items-center justify-center shrink-0 mt-0.5">
                  <CategoryIcon name={cat.icon} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[15px] font-bold text-slate-900 leading-snug">{cat.title}</h3>
                    {isComplete && (
                      <span
                        className="shrink-0 w-5 h-5 rounded-full bg-amt-600 text-white flex items-center justify-center text-[10px] font-bold"
                        title="Completed"
                      >
                        &#10003;
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-amt-700 mt-0.5">{cat.ata}</p>
                </div>
              </div>
              <div className="mt-4 w-full">
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full bg-amt-600 ${catPct > 0 ? 'progress-shimmer' : ''} rounded-full transition-all duration-500`}
                    style={{ width: `${catPct}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-700">
                  <span>
                    {done}/{total} COMPLETED
                  </span>
                  <span className="text-amt-700">{catPct}%</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="mt-8 text-center py-12 px-4 rounded-2xl bg-white/10 border border-white/20 text-white">
          <p className="font-semibold text-lg">No matching categories or parts found</p>
          <p className="text-sm text-white/80 mt-1">
            Try searching for &ldquo;wing&rdquo;, &ldquo;engine&rdquo;, &ldquo;gear&rdquo;, or &ldquo;pitot&rdquo;.
          </p>
        </div>
      )}
    </section>
  );
}
