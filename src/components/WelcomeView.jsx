export default function WelcomeView({ totalParts, categoryCount, onGetStarted, onOpenExplorer }) {
  return (
    <div className="view-panel min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 py-10">
      <div className="w-full max-w-5xl rounded-3xl bg-amt-900/75 backdrop-blur-xl border border-white/20 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Visual Hero Panel */}
          <div className="lg:col-span-6 relative min-h-[340px] lg:min-h-[500px] flex flex-col justify-between p-5 sm:p-7 overflow-hidden bg-slate-900 border-b lg:border-b-0 lg:border-r border-white/10">
            {/* Matching un-tinted sky fill behind the full aircraft */}
            <img
              src="/assets/images/cessna-172-hero.jpg"
              alt=""
              aria-hidden="true"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover object-center scale-110 blur-md opacity-90 pointer-events-none"
            />

            {/* Full uncropped natural aircraft seamlessly feathered into the matching sky */}
            <div className="relative z-10 my-auto pt-4 pb-4 flex items-center justify-center">
              <img
                src="/assets/images/cessna-172-hero.jpg"
                alt="Cessna 172 Skyhawk in flight"
                decoding="async"
                className="w-full h-auto max-h-[340px] object-contain transition-transform duration-700 hover:scale-[1.02]"
                style={{
                  WebkitMaskImage:
                    'radial-gradient(ellipse 95% 88% at 50% 50%, #000 72%, rgba(0,0,0,0.6) 88%, transparent 100%)',
                  maskImage:
                    'radial-gradient(ellipse 95% 88% at 50% 50%, #000 72%, rgba(0,0,0,0.6) 88%, transparent 100%)'
                }}
              />
            </div>

            {/* Same clean slate-950 gradient blend used on the Dashboard hero photo */}
            <div
              aria-hidden="true"
              className="absolute inset-0 z-10 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-slate-950/40 pointer-events-none"
            />

            <div className="relative z-20 order-first">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/70 backdrop-blur-md border border-sky-300/40 text-sky-200 text-[11px] font-bold uppercase tracking-widest">
                <span className="w-2 h-2 rounded-full bg-sky-300" />
                AMT Learning Hangar
              </span>
            </div>

            <div className="relative z-20 mt-auto">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-slate-950/70 backdrop-blur-md border border-white/15 px-3 py-2.5 text-center">
                  <div className="text-sky-200 text-lg font-extrabold leading-none">{categoryCount}</div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-white/75 mt-1">
                    Categories
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/70 backdrop-blur-md border border-white/15 px-3 py-2.5 text-center">
                  <div className="text-sky-200 text-lg font-extrabold leading-none">{totalParts}</div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-white/75 mt-1">
                    Parts
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/70 backdrop-blur-md border border-white/15 px-3 py-2.5 text-center">
                  <div className="text-sky-200 text-lg font-extrabold leading-none">5</div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-white/75 mt-1">
                    3D Models
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Welcome & CTA Panel */}
          <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center text-white">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-full bg-slate-950 border-2 border-sky-300/60 flex items-center justify-center shadow-md shrink-0">
                <svg
                  className="w-5 h-5 text-sky-200"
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
                <div className="text-sm font-bold text-white tracking-tight">Cessna 172 Parts ID</div>
                <div className="text-[11px] font-medium text-sky-200/80">
                  Interactive AMT Identification Tool
                </div>
              </div>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.12] text-white">
              Master the{' '}
              <span className="text-sky-300">Cessna 172 Skyhawk</span>{' '}
              in Interactive 3D
            </h1>

            <p className="mt-4 text-sm sm:text-[15px] text-slate-200/90 leading-relaxed">
              Explore Airframe, Powerplant, and Landing Gear components with hands-on 3D models, X-Ray and Exploded views, ATA-referenced inspection notes, and built-in student evaluations.
            </p>

            {/* Quick Feature Highlights */}
            <ul className="mt-6 space-y-2.5 text-xs sm:text-sm text-slate-100/90">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 w-5 h-5 rounded-full bg-sky-300/15 border border-sky-300/40 text-sky-200 flex items-center justify-center shrink-0 text-[11px] font-bold">
                  1
                </span>
                <span>
                  <strong className="text-white">Study by System:</strong> Browse 62 parts across Airframe, Powerplant &amp; Landing Gear.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 w-5 h-5 rounded-full bg-sky-300/15 border border-sky-300/40 text-sky-200 flex items-center justify-center shrink-0 text-[11px] font-bold">
                  2
                </span>
                <span>
                  <strong className="text-white">Inspect in 3D:</strong> Cessna 172, Wing, Engine, Landing Gear &amp; Cockpit assemblies.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 w-5 h-5 rounded-full bg-sky-300/15 border border-sky-300/40 text-sky-200 flex items-center justify-center shrink-0 text-[11px] font-bold">
                  3
                </span>
                <span>
                  <strong className="text-white">Evaluate &amp; Export:</strong> Pre-Test, Post-Test, Practice quizzes &amp; CSV reports.
                </span>
              </li>
            </ul>

            {/* Actions */}
            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={onGetStarted}
                className="flex-1 py-3.5 px-6 rounded-xl bg-sky-300 hover:bg-sky-200 text-slate-950 font-extrabold text-sm shadow-[0_10px_28px_-8px_rgba(125,211,252,0.7)] transition-all flex items-center justify-center gap-2"
              >
                <span>Let&rsquo;s Get Started</span>
                <span aria-hidden="true">&rarr;</span>
              </button>
              <button
                type="button"
                onClick={onOpenExplorer}
                className="py-3.5 px-5 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/25 font-bold text-sm transition-colors flex items-center justify-center gap-2"
              >
                <span>Open 3D Explorer</span>
              </button>
            </div>

            <p className="mt-5 text-[11px] text-slate-300/70 leading-relaxed">
              Development and Evaluation of a Web-Based Cessna 172 Parts Identification Learning Tool for AMT Students
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
