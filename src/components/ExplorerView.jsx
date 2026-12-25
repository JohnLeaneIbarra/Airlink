import { useEffect, useMemo, useRef, useState } from 'react';
import { createCessna3DViewer } from '../three/modelViewer.js';

export default function ExplorerView({
  visible,
  categories,
  allParts,
  masteredIds,
  activePartId,
  challenge,
  viewerRef,
  onNavigate,
  onSelectPart,
  onToggleMastered,
  onChallengeAnswer,
  onStartChallenge,
  onSkipChallenge,
  onExitChallenge,
  onToast
}) {
  const [inspectorFilter, setInspectorFilter] = useState('all');
  const [inspectorQuery, setInspectorQuery] = useState('');

  // Keep latest callbacks in refs so the Three.js viewer stays mounted without stale closures
  const callbacksRef = useRef({});
  callbacksRef.current = {
    onSelectPart,
    onChallengeAnswer,
    onToast
  };

  useEffect(() => {
    const viewer = createCessna3DViewer();
    viewerRef.current = viewer;
    try {
      viewer.init({
        onSelectPart: (partId) => callbacksRef.current.onSelectPart(partId, false),
        onChallengeAnswer: (partId) => callbacksRef.current.onChallengeAnswer(partId),
        onModelChange: (mode) => {
          const map = {
            whole: 'all',
            wing: 'airframe',
            engine: 'powerplant',
            gear: 'landing-gear',
            cockpit: 'airframe'
          };
          setInspectorFilter(map[mode] || 'all');
          const names = {
            whole: 'Cessna 172',
            wing: 'Wing',
            engine: 'Engine',
            gear: 'Landing Gear',
            cockpit: 'Cockpit'
          };
          callbacksRef.current.onToast(`Switched to ${names[mode] || mode}`, 'info');
        }
      });
    } catch (err) {
      console.error('[ExplorerView] 3D viewer initialization failed:', err);
      callbacksRef.current.onToast(
        '3D viewer unavailable on this device. Study cards & Quiz still work normally.',
        'info'
      );
    }

    return () => {
      viewer.destroy();
      viewerRef.current = null;
    };
  }, [viewerRef]);

  // Pause/resume WebGL rendering cleanly when leaving or entering 3D Explorer
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    viewer.setPaused(!visible);
    if (visible && viewer.refreshSize) {
      requestAnimationFrame(() => viewer.refreshSize());
    }
  }, [visible, viewerRef]);

  // Sync inspector filter externally when Locate in 3D or Find-It Challenge triggers
  useEffect(() => {
    const handler = (e) => {
      if (e.detail && typeof e.detail.filter === 'string') {
        setInspectorFilter(e.detail.filter);
      }
    };
    window.addEventListener('c172-sync-inspector-filter', handler);
    return () => window.removeEventListener('c172-sync-inspector-filter', handler);
  }, []);

  const filteredParts = useMemo(() => {
    const q = inspectorQuery.trim().toLowerCase();
    return allParts.filter((p) => {
      if (inspectorFilter !== 'all' && p.categoryId !== inspectorFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.ata.toLowerCase().includes(q) ||
        p.categoryTitle.toLowerCase().includes(q) ||
        p.function.toLowerCase().includes(q)
      );
    });
  }, [allParts, inspectorFilter, inspectorQuery]);

  const activePart = useMemo(
    () => allParts.find((p) => p.id === activePartId) || null,
    [allParts, activePartId]
  );
  const activeMastered = activePart ? masteredIds.has(activePart.id) : false;

  const handleFilterChange = (val) => {
    setInspectorFilter(val);
    if (viewerRef.current) viewerRef.current.setCategoryFilter(val);
  };

  return (
    <section id="view-explorer" className={visible ? 'view-panel' : 'view-panel hidden'}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <p className="text-sky-200 text-xs font-bold uppercase tracking-wider mb-1">
            Interactive Aircraft Model
          </p>
          <h1 className="text-white text-2xl sm:text-3xl font-extrabold tracking-tight">
            Cessna 172 3D Explorer
          </h1>
          <p className="text-white/85 text-sm mt-1">
            Switch between the full Cessna 172 and detailed Wing, Engine, Landing Gear, and Cockpit assemblies. Click any part to highlight it and read its AMT definition below.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-semibold text-xs sm:text-sm transition-colors"
          >
            &larr; Categories
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Main 3D Stage Card */}
        <div className="lg:col-span-8 bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col">
          {/* Separate 3D Model / Assembly Switcher */}
          <div className="px-4 py-2.5 bg-amt-900 border-b border-amt-700 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-200">
              3D Assembly Model
            </span>
            <div id="model-switcher" className="flex flex-wrap items-center gap-1.5">
              <button type="button" data-model="whole" className="model-switch-btn px-3 py-1 rounded-lg text-xs font-bold bg-sky-300 text-slate-950 shadow-sm">
                Cessna 172
              </button>
              <button type="button" data-model="wing" className="model-switch-btn px-3 py-1 rounded-lg text-xs font-bold bg-white/10 text-white hover:bg-white/20">
                Wing
              </button>
              <button type="button" data-model="engine" className="model-switch-btn px-3 py-1 rounded-lg text-xs font-bold bg-white/10 text-white hover:bg-white/20">
                Engine
              </button>
              <button type="button" data-model="gear" className="model-switch-btn px-3 py-1 rounded-lg text-xs font-bold bg-white/10 text-white hover:bg-white/20">
                Landing Gear
              </button>
              <button type="button" data-model="cockpit" className="model-switch-btn px-3 py-1 rounded-lg text-xs font-bold bg-white/10 text-white hover:bg-white/20">
                Cockpit
              </button>
            </div>
          </div>

          {/* Stage Toolbar */}
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1" id="camera-presets">
              <button type="button" data-preset="iso" className="preset-btn px-2.5 py-1 rounded-md text-xs font-semibold bg-amt-600 text-white">Iso</button>
              <button type="button" data-preset="front" className="preset-btn px-2.5 py-1 rounded-md text-xs font-semibold text-slate-600 hover:bg-slate-200">Front</button>
              <button type="button" data-preset="top" className="preset-btn px-2.5 py-1 rounded-md text-xs font-semibold text-slate-600 hover:bg-slate-200">Top</button>
              <button type="button" data-preset="side" className="preset-btn px-2.5 py-1 rounded-md text-xs font-semibold text-slate-600 hover:bg-slate-200">Side</button>
              <button type="button" data-preset="cockpit" className="preset-btn px-2.5 py-1 rounded-md text-xs font-semibold text-slate-600 hover:bg-slate-200">Cockpit</button>
              <button type="button" data-preset="engine" className="preset-btn px-2.5 py-1 rounded-md text-xs font-semibold text-slate-600 hover:bg-slate-200">Engine</button>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button id="toggle-prop" type="button" title="Toggle propeller rotation on or off" className="prop-btn-spinning px-2.5 py-1 rounded-md text-xs font-semibold bg-amt-600 text-white border border-amt-700 transition-colors">
                Prop: ON
              </button>
              <button id="toggle-lights" type="button" title="Toggle navigation, strobe, beacon, and landing lights" className="px-2.5 py-1 rounded-md text-xs font-semibold bg-amt-600 text-white border border-amt-700 transition-colors">
                Lights: ON
              </button>
              <button id="toggle-xray" type="button" title="Make the outer skin see-through to inspect internal engine, tanks, and cabin" className="px-2.5 py-1 rounded-md text-xs font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 transition-colors">
                X-Ray: OFF
              </button>
              <button id="toggle-autorotate" type="button" title="Slowly auto-orbit the camera around the active 3D model" className="px-2.5 py-1 rounded-md text-xs font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 transition-colors">
                Auto-Orbit: OFF
              </button>
              <button id="toggle-hotspots" type="button" title="Show or hide clickable green part pins on the 3D model" className="px-2.5 py-1 rounded-md text-xs font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 transition-colors">
                Pins: OFF
              </button>
              <button id="toggle-all-pins" type="button" title="Switch between key highlight pins and all 62 part pins" className="px-2.5 py-1 rounded-md text-xs font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 transition-colors">
                Key Pins
              </button>
              <button id="toggle-wireframe" type="button" title="Switch between the 3D hangar and blueprint reference grid" className="px-2.5 py-1 rounded-md text-xs font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 transition-colors">
                Grid: OFF
              </button>
              <button id="btn-reset-cam" type="button" title="Reset exploded view and camera back to default angle" className="px-2.5 py-1 rounded-md text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-100">
                Reset
              </button>
            </div>
          </div>

          {/* Exploded View + 3D Find-It Challenge Bar */}
          <div className="px-4 py-2 bg-slate-100/90 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700">
              <span>Exploded View</span>
              <input
                id="explode-slider"
                type="range"
                min="0"
                max="100"
                defaultValue="0"
                className="w-28 sm:w-36 accent-[#334155] cursor-pointer"
              />
              <span id="explode-value" className="font-mono text-[11px] text-amt-800 w-9">0%</span>
            </label>
            <div className="flex items-center gap-2">
              <span className="hidden xl:inline text-[11px] text-slate-500 font-medium">
                Double-click 3D view to reset camera
              </span>
              <button
                type="button"
                onClick={onStartChallenge}
                title="Start a pin-finding game on the full Cessna 172 (automatically turns pins on)"
                className="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors"
              >
                Start 3D Find-It Challenge
              </button>
            </div>
          </div>

          {/* Active 3D Challenge Banner */}
          {challenge.active && challenge.targetPart && (
            <div className="px-4 py-2.5 bg-sky-50 border-b border-sky-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded bg-sky-600 text-white font-bold uppercase tracking-wider text-[10px]">
                  Find on 3D
                </span>
                <span className="font-bold text-slate-900">
                  Locate: {challenge.targetPart.name} ({challenge.targetPart.ata})
                </span>
                <span className="font-mono text-sky-800 bg-sky-100 px-2 py-0.5 rounded">
                  Streak: {challenge.streak}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={onSkipChallenge} className="text-sky-700 font-semibold hover:underline">
                  Skip
                </button>
                <button
                  type="button"
                  onClick={onExitChallenge}
                  className="px-2 py-0.5 rounded bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100"
                >
                  Exit
                </button>
              </div>
            </div>
          )}

          {/* Dedicated 3D Model Mount Container */}
          <div
            id="cessna-3d-stage"
            data-model-slot="cessna-172"
            className="relative hangar-bg h-[420px] sm:h-[520px] w-full flex items-center justify-center overflow-hidden select-none"
          >
            {/* Three.js <canvas> mounts directly inside this element */}

            <div
              id="viewer-hover-tooltip"
              className="hidden absolute z-40 pointer-events-none px-3 py-1.5 rounded-lg bg-slate-950/90 border border-emerald-400 text-white text-xs font-bold whitespace-nowrap shadow-xl"
            />

            <div className="absolute top-3 left-4 pointer-events-none font-mono text-xs font-semibold text-emerald-200 space-y-0.5 z-10 bg-slate-950/85 px-3 py-2 rounded-xl border border-emerald-400/40 shadow-lg">
              <div>MODEL: <span id="hud-model-name" className="text-white font-bold">CESSNA 172</span></div>
              <div>CAMERA: <span id="hud-camera-preset" className="text-white font-bold">ISO</span></div>
              <div>ACTIVE PART: <span id="hud-active-part" className="text-amber-300 font-bold">NONE</span></div>
            </div>

            <div className="absolute top-3 right-4 z-10 flex items-center gap-1.5 pointer-events-none">
              <span className="px-2.5 py-1 rounded-lg bg-slate-950/85 border border-emerald-400/40 font-mono text-[11px] font-semibold text-emerald-200 shadow-lg">
                DRAG TO ORBIT &bull; SCROLL TO ZOOM
              </span>
            </div>

            <div id="hotspot-layer" className="absolute inset-0 pointer-events-none overflow-hidden z-20" />

            <div
              id="model-loading-overlay"
              className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0e2418]/90 backdrop-blur-sm p-6 text-center"
            >
              <div className="w-12 h-12 rounded-full border-4 border-emerald-500/30 border-t-emerald-400 animate-spin mb-4" />
              <p id="model-loading-text" className="text-emerald-100 text-sm font-semibold mb-3">
                Loading Cessna 172...
              </p>
              <div className="w-56 h-2 rounded-full bg-black/40 overflow-hidden border border-emerald-400/20">
                <div
                  id="model-loading-bar"
                  className="h-full bg-emerald-400 rounded-full transition-all duration-150"
                  style={{ width: '10%' }}
                />
              </div>
              <p className="text-[11px] font-mono text-emerald-200/70 mt-3">
                Cessna 172 Skyhawk &bull; 3D Model
              </p>
            </div>

            <div className="absolute bottom-3 inset-x-4 flex flex-wrap items-center justify-between gap-2 pointer-events-none z-10">
              <div className="px-3 py-1 rounded-full bg-slate-950/85 border border-emerald-400/40 text-xs font-mono font-semibold text-white shadow-lg">
                Click any <span className="text-emerald-300 font-bold">green pin</span> or{' '}
                <span className="text-emerald-300 font-bold">3D part</span> to inspect
              </div>
            </div>
          </div>

          {/* Active Selected Part Definition Panel (OUTSIDE the 3D Box Area) */}
          <div id="active-part-banner" className="p-5 sm:p-6 bg-white border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-amt-700">
                  {activePart ? `${activePart.categoryTitle} • ${activePart.ata}` : 'No part selected'}
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">
                  {activePart ? activePart.name : 'Click any 3D part or pin to view its definition'}
                </h3>
              </div>
              <button
                type="button"
                disabled={!activePart}
                onClick={() => activePart && onToggleMastered(activePart.id)}
                className={
                  !activePart
                    ? 'shrink-0 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-slate-100 text-slate-400 cursor-not-allowed transition-colors'
                    : activeMastered
                    ? 'shrink-0 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-amt-600 hover:bg-amt-700 text-white transition-colors'
                    : 'shrink-0 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-amt-50 hover:bg-amt-100 text-amt-800 border border-amt-200 transition-colors'
                }
              >
                {activePart && activeMastered ? '✓ Identified' : 'Mark Identified'}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-amt-700 mb-1">
                  Definition &amp; How It Works
                </div>
                <p className="text-slate-700 leading-relaxed">
                  {activePart
                    ? activePart.function
                    : 'Select any component on the Cessna 172, Wing, Engine, Landing Gear, or Cockpit to read its definition and how it works right here outside the 3D box.'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-amt-50 border border-amt-200">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-amt-800 mb-1">
                  AMT Inspection Check
                </div>
                <p className="text-slate-800 leading-relaxed">
                  {activePart
                    ? activePart.inspectionNote
                    : 'Practical maintenance and preflight inspection notes will appear here.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Parts Inspector */}
        <aside className="lg:col-span-4 bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[640px]">
          <div className="px-5 py-4 bg-slate-50 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">Parts Inspector</h2>
            <p className="text-xs text-slate-500 mt-0.5">Filter by system and select any part</p>
            <select
              value={inspectorFilter}
              onChange={(e) => handleFilterChange(e.target.value)}
              className="mt-3 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-amt-500"
            >
              <option value="all">All {categories.length} Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.title} ({cat.ata})
                </option>
              ))}
            </select>
            <div className="relative mt-2">
              <svg
                className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                value={inspectorQuery}
                onChange={(e) => setInspectorQuery(e.target.value)}
                placeholder={`Search ${allParts.length} parts...`}
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amt-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2">
            {filteredParts.length === 0 ? (
              <div className="py-8 px-4 text-center text-xs text-slate-500">
                No matching parts found. Try another keyword or switch category.
              </div>
            ) : (
              filteredParts.map((part) => {
                const active = part.id === activePartId;
                const mastered = masteredIds.has(part.id);
                return (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => onSelectPart(part.id, true)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between gap-2 transition-colors ${
                      active ? 'bg-amt-100 text-amt-900' : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{part.name}</div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {part.categoryTitle} &bull; {part.ata}
                      </div>
                    </div>
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold ${
                        mastered ? 'bg-amt-600 text-white' : 'border border-slate-300 text-transparent'
                      }`}
                    >
                      &#10003;
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
