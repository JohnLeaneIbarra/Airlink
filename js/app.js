/**
 * Main Application Controller
 * Cessna 172 Parts Identification Learning Tool for AMT Students
 */

(function () {
  const STORAGE_KEYS = {
    user: 'c172_amt_user',
    mastered: 'c172_amt_mastered',
    quizHistory: 'c172_amt_quiz_history',
    notes: 'c172_amt_notes',
    found3d: 'c172_amt_found3d'
  };

  const DATA = window.CESSNA_DATA || [];
  const ALL_PARTS = DATA.flatMap((cat) =>
    cat.parts.map((part) => ({ ...part, categoryId: cat.id, categoryTitle: cat.title, ata: cat.ata }))
  );

  // Clean inline SVG icon set matching the green-on-white AMT card aesthetic
  const ICONS = {
    fuselage: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h20"/><path d="M5 12l3-4h9l4 4-4 4H8l-3-4z"/><path d="M12 8V5"/></svg>`,
    wing: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>`,
    tail: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15h14l2-9h-3l-2 6H4z"/><path d="M10 15l-2 4h8"/></svg>`,
    gear: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="17" r="4"/><circle cx="12" cy="17" r="1"/><path d="M12 4v9"/><path d="M7 7h10"/></svg>`,
    engine: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    propeller: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.5"/><path d="M12 9.5C10 6 10 2.5 12 2.5s2 3.5 0 7z"/><path d="M12 14.5c2 3.5 2 7 0 7s-2-3.5 0-7z"/><path d="M9.5 12c-3.5-2-7-2-7 0s3.5 2 7 0z"/><path d="M14.5 12c3.5 2 7 2 7 0s-3.5-2-7 0z"/></svg>`,
    fuel: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`,
    electrical: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    instrument: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`,
    hydraulic: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4"/><path d="M5 10h14"/><rect x="7" y="10" width="10" height="8" rx="2"/><path d="M12 18v3"/></svg>`,
    cabin: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 11h16"/><path d="M12 4v7"/></svg>`,
    lighting: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`
  };

  let state = {
    view: 'dashboard',
    userName: loadJSON(STORAGE_KEYS.user, 'Guest User'),
    masteredIds: new Set(loadJSON(STORAGE_KEYS.mastered, [])),
    quizHistory: loadJSON(STORAGE_KEYS.quizHistory, []),
    notes: loadJSON(STORAGE_KEYS.notes, {}),
    found3dCount: loadJSON(STORAGE_KEYS.found3d, 0),
    searchQuery: '',
    statusFilter: 'all',
    modalCategoryId: null,
    activePartId: null,
    challenge: { active: false, targetPart: null, streak: 0 },
    quiz: null
  };

  function showToast(message, tone = 'success') {
    const wrap = document.getElementById('toast-container');
    if (!wrap) return;
    const colors = {
      success: 'bg-amt-700 border-emerald-400 text-white',
      info: 'bg-slate-900 border-sky-400 text-white',
      error: 'bg-rose-700 border-rose-300 text-white'
    };
    const el = document.createElement('div');
    el.className = `pointer-events-auto px-4 py-2.5 rounded-xl border shadow-xl text-xs sm:text-sm font-semibold transition-all duration-300 translate-y-2 opacity-0 ${colors[tone] || colors.info}`;
    el.textContent = message;
    wrap.appendChild(el);
    requestAnimationFrame(() => {
      el.classList.remove('translate-y-2', 'opacity-0');
    });
    setTimeout(() => {
      el.classList.add('translate-y-2', 'opacity-0');
      setTimeout(() => el.remove(), 300);
    }, 2800);
  }

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(state.userName));
      localStorage.setItem(STORAGE_KEYS.mastered, JSON.stringify([...state.masteredIds]));
      localStorage.setItem(STORAGE_KEYS.quizHistory, JSON.stringify(state.quizHistory));
      localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(state.notes));
      localStorage.setItem(STORAGE_KEYS.found3d, JSON.stringify(state.found3dCount));
    } catch {
      // Ignore storage quota errors
    }
  }

  // ==================== INITIALIZATION ====================
  function init() {
    updateUserLabels();
    populateFilterDropdowns();
    bindNavigation();
    bindDashboardControls();
    bindModalControls();
    bindExplorerControls();
    bindQuizControls();

    if (window.Cessna3DViewer) {
      window.Cessna3DViewer.init({
        onSelectPart: (partId) => selectExplorerPart(partId, false),
        onChallengeAnswer: (partId) => handleChallengeAnswer(partId),
        onModelChange: (mode) => {
          const map = { whole: 'all', wing: 'airframe', engine: 'powerplant', gear: 'landing-gear', cockpit: 'airframe' };
          const catFilter = map[mode] || 'all';
          const filterEl = document.getElementById('inspector-category-filter');
          if (filterEl) filterEl.value = catFilter;
          const pop = document.getElementById('part-info-popover');
          if (pop) pop.classList.add('hidden');
          renderInspectorList(catFilter);
          const names = {
            whole: 'Cessna 172',
            wing: 'Wing',
            engine: 'Engine',
            gear: 'Landing Gear',
            cockpit: 'Cockpit'
          };
          showToast(`Switched to ${names[mode] || mode}`, 'info');
        }
      });
    }

    renderDashboard();
    renderInspectorList('all');
    renderQuizHistory();
    switchView('dashboard');
  }

  function updateUserLabels() {
    const welcomeEl = document.getElementById('welcome-user-name');
    const navEl = document.getElementById('nav-user-name');
    const quizStudentInput = document.getElementById('quiz-student-id');
    if (welcomeEl) welcomeEl.textContent = state.userName;
    if (navEl) navEl.textContent = state.userName;
    if (quizStudentInput && !quizStudentInput.value && state.userName !== 'Guest User') {
      quizStudentInput.value = state.userName;
    }
  }

  function populateFilterDropdowns() {
    const inspectorSelect = document.getElementById('inspector-category-filter');
    const quizSelect = document.getElementById('quiz-category');
    DATA.forEach((cat) => {
      if (inspectorSelect) {
        const opt = document.createElement('option');
        opt.value = cat.id;
        opt.textContent = `${cat.title} (${cat.ata})`;
        inspectorSelect.appendChild(opt);
      }
      if (quizSelect) {
        const opt = document.createElement('option');
        opt.value = cat.id;
        opt.textContent = `${cat.title} (${cat.parts.length} parts)`;
        quizSelect.appendChild(opt);
      }
    });
  }

  // ==================== NAVIGATION ====================
  function bindNavigation() {
    document.querySelectorAll('[data-nav]').forEach((el) => {
      el.addEventListener('click', () => {
        switchView(el.dataset.nav);
      });
    });

    const editUserBtn = document.getElementById('btn-edit-user');
    if (editUserBtn) {
      editUserBtn.addEventListener('click', () => {
        const next = window.prompt('Enter student name or ID:', state.userName);
        if (next && next.trim()) {
          state.userName = next.trim();
          saveState();
          updateUserLabels();
        }
      });
    }

    const resetBtn = document.getElementById('btn-reset-progress');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (!window.confirm('Reset your saved parts completion progress?')) return;
        state.masteredIds.clear();
        saveState();
        renderDashboard();
        renderInspectorList(document.getElementById('inspector-category-filter')?.value || 'all');
        updateActivePartBanner();
      });
    }
  }

  function switchView(viewName) {
    state.view = viewName;
    ['dashboard', 'explorer', 'quiz', 'about'].forEach((name) => {
      const section = document.getElementById(`view-${name}`);
      if (section) section.classList.toggle('hidden', name !== viewName);
    });

    document.querySelectorAll('.nav-tab').forEach((btn) => {
      const active = btn.dataset.nav === viewName;
      btn.classList.toggle('bg-amt-600', active);
      btn.classList.toggle('text-white', active);
      btn.classList.toggle('text-slate-600', !active);
      btn.classList.toggle('hover:bg-amt-50', !active);
      btn.classList.toggle('hover:text-amt-800', !active);
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (viewName === 'explorer' && window.Cessna3DViewer && window.Cessna3DViewer.refreshSize) {
      requestAnimationFrame(() => window.Cessna3DViewer.refreshSize());
    }
  }

  // ==================== DASHBOARD ====================
  function bindDashboardControls() {
    const searchInput = document.getElementById('category-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.trim().toLowerCase();
        renderDashboard();
      });
    }

    document.querySelectorAll('#status-filter-tabs .status-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.statusFilter = btn.dataset.statusFilter || 'all';
        document.querySelectorAll('#status-filter-tabs .status-tab').forEach((b) => {
          const active = b === btn;
          b.className = active
            ? 'status-tab px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-amt-800'
            : 'status-tab px-2.5 py-1 rounded-lg text-[11px] font-bold text-white/85 hover:bg-white/10';
        });
        renderDashboard();
      });
    });
  }

  function renderDashboard() {
    const grid = document.getElementById('categories-grid');
    const emptyState = document.getElementById('categories-empty');
    if (!grid) return;

    // Overall progress stats
    const totalParts = ALL_PARTS.length;
    const completedTotal = ALL_PARTS.filter((p) => state.masteredIds.has(p.id)).length;
    const systemsDone = DATA.filter((c) => c.parts.every((p) => state.masteredIds.has(p.id))).length;
    const bestScore = state.quizHistory.length
      ? Math.max(...state.quizHistory.map((h) => h.percent))
      : null;
    const pct = totalParts ? Math.round((completedTotal / totalParts) * 100) : 0;

    const overallBar = document.getElementById('overall-progress-bar');
    const overallLabel = document.getElementById('overall-progress-label');
    const overallPercent = document.getElementById('overall-percent-label');
    const catCount = document.getElementById('stat-category-count');
    const partCount = document.getElementById('stat-parts-count');
    const kpiParts = document.getElementById('kpi-parts');
    const kpiSystems = document.getElementById('kpi-systems');
    const kpiBest = document.getElementById('kpi-best-score');
    const kpi3d = document.getElementById('kpi-3d-found');

    if (overallBar) overallBar.style.width = `${pct}%`;
    if (overallLabel) overallLabel.textContent = `${completedTotal} / ${totalParts} PARTS`;
    if (overallPercent) overallPercent.textContent = `${pct}% completed`;
    if (catCount) catCount.textContent = String(DATA.length);
    if (partCount) partCount.textContent = String(totalParts);
    if (kpiParts) kpiParts.textContent = `${completedTotal} / ${totalParts}`;
    if (kpiSystems) kpiSystems.textContent = `${systemsDone} / ${DATA.length}`;
    if (kpiBest) kpiBest.textContent = bestScore === null ? '—' : `${bestScore}%`;
    if (kpi3d) kpi3d.textContent = String(state.found3dCount);

    // Filter categories by search query + completion status tab
    const q = state.searchQuery;
    const filtered = DATA.filter((cat) => {
      const done = cat.parts.filter((p) => state.masteredIds.has(p.id)).length;
      const total = cat.parts.length;
      if (state.statusFilter === 'completed' && done !== total) return false;
      if (state.statusFilter === 'in_progress' && (done === 0 || done === total)) return false;
      if (state.statusFilter === 'not_started' && done !== 0) return false;

      if (!q) return true;
      if (cat.title.toLowerCase().includes(q) || cat.ata.toLowerCase().includes(q)) return true;
      return cat.parts.some(
        (p) => p.name.toLowerCase().includes(q) || p.function.toLowerCase().includes(q)
      );
    });

    grid.innerHTML = '';
    if (emptyState) emptyState.classList.toggle('hidden', filtered.length > 0);

    filtered.forEach((cat, idx) => {
      const done = cat.parts.filter((p) => state.masteredIds.has(p.id)).length;
      const total = cat.parts.length;
      const catPct = total ? Math.round((done / total) * 100) : 0;
      const isComplete = done === total && total > 0;

      const card = document.createElement('button');
      card.type = 'button';
      card.style.animationDelay = `${Math.min(idx * 45, 450)}ms`;
      card.className = 'amt-card w-full text-left bg-white p-5 shadow-md border border-white/90 flex flex-col justify-between min-h-[126px] focus:outline-none focus:ring-2 focus:ring-emerald-300';
      card.innerHTML = `
        <div class="flex items-start gap-3.5 w-full">
          <div class="w-10 h-10 rounded-xl bg-amt-50 text-amt-700 border border-amt-100 flex items-center justify-center shrink-0 mt-0.5">
            ${ICONS[cat.icon] || ICONS.wing}
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-[15px] font-bold text-slate-900 leading-snug">${cat.title}</h3>
              ${isComplete ? '<span class="shrink-0 w-5 h-5 rounded-full bg-amt-600 text-white flex items-center justify-center text-[10px] font-bold" title="Completed">&#10003;</span>' : ''}
            </div>
            <p class="text-xs font-bold text-amt-700 mt-0.5">${cat.ata}</p>
          </div>
        </div>
        <div class="mt-4 w-full">
          <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
            <div class="h-full bg-amt-600 ${catPct > 0 ? 'progress-shimmer' : ''} rounded-full transition-all duration-500" style="width: ${catPct}%"></div>
          </div>
          <div class="mt-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-700">
            <span>${done}/${total} COMPLETED</span>
            <span class="text-amt-700">${catPct}%</span>
          </div>
        </div>
      `;
      card.addEventListener('click', () => openCategoryModal(cat.id));
      grid.appendChild(card);
    });
  }

  // ==================== CATEGORY MODAL ====================
  function bindModalControls() {
    const modal = document.getElementById('category-modal');
    const closeBtn = document.getElementById('btn-close-modal');
    const doneBtn = document.getElementById('btn-modal-done');
    const prevBtn = document.getElementById('btn-modal-prev');
    const nextBtn = document.getElementById('btn-modal-next');
    const notesEl = document.getElementById('modal-category-notes');
    const markAllBtn = document.getElementById('btn-modal-mark-all');
    const quizCatBtn = document.getElementById('btn-modal-quiz-category');

    [closeBtn, doneBtn].forEach((btn) => {
      if (btn) btn.addEventListener('click', closeCategoryModal);
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        const idx = DATA.findIndex((c) => c.id === state.modalCategoryId);
        if (idx === -1) return;
        const prevCat = DATA[(idx - 1 + DATA.length) % DATA.length];
        openCategoryModal(prevCat.id);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        const idx = DATA.findIndex((c) => c.id === state.modalCategoryId);
        if (idx === -1) return;
        const nextCat = DATA[(idx + 1) % DATA.length];
        openCategoryModal(nextCat.id);
      });
    }

    if (notesEl) {
      notesEl.addEventListener('input', () => {
        if (!state.modalCategoryId) return;
        state.notes[state.modalCategoryId] = notesEl.value;
        saveState();
      });
    }

    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeCategoryModal();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.modalCategoryId) closeCategoryModal();
    });

    if (markAllBtn) {
      markAllBtn.addEventListener('click', () => {
        const cat = DATA.find((c) => c.id === state.modalCategoryId);
        if (!cat) return;
        const allDone = cat.parts.every((p) => state.masteredIds.has(p.id));
        cat.parts.forEach((p) => {
          if (allDone) state.masteredIds.delete(p.id);
          else state.masteredIds.add(p.id);
        });
        saveState();
        renderCategoryModalContent(cat);
        renderDashboard();
        showToast(allDone ? `Cleared marks in ${cat.title}` : `Completed ${cat.title}!`, allDone ? 'info' : 'success');
      });
    }

    if (quizCatBtn) {
      quizCatBtn.addEventListener('click', () => {
        const catId = state.modalCategoryId;
        closeCategoryModal();
        const quizCatSelect = document.getElementById('quiz-category');
        if (quizCatSelect && catId) quizCatSelect.value = catId;
        switchView('quiz');
      });
    }
  }

  function openCategoryModal(categoryId) {
    const cat = DATA.find((c) => c.id === categoryId);
    if (!cat) return;
    state.modalCategoryId = categoryId;

    const modal = document.getElementById('category-modal');
    renderCategoryModalContent(cat);
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }
  }

  function closeCategoryModal() {
    state.modalCategoryId = null;
    const modal = document.getElementById('category-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  function renderCategoryModalContent(cat) {
    const ataEl = document.getElementById('modal-category-ata');
    const titleEl = document.getElementById('modal-category-title');
    const subEl = document.getElementById('modal-category-subtitle');
    const barEl = document.getElementById('modal-progress-bar');
    const textEl = document.getElementById('modal-progress-text');
    const listEl = document.getElementById('modal-parts-list');
    const notesEl = document.getElementById('modal-category-notes');
    const markAllBtn = document.getElementById('btn-modal-mark-all');

    const done = cat.parts.filter((p) => state.masteredIds.has(p.id)).length;
    const total = cat.parts.length;
    const pct = total ? Math.round((done / total) * 100) : 0;

    if (ataEl) ataEl.textContent = cat.ata;
    if (titleEl) titleEl.textContent = cat.title;
    if (subEl) subEl.textContent = cat.subtitle;
    if (barEl) barEl.style.width = `${pct}%`;
    if (textEl) textEl.textContent = `${done}/${total} COMPLETED`;
    if (notesEl) notesEl.value = state.notes[cat.id] || '';
    if (markAllBtn) markAllBtn.textContent = done === total ? 'Clear all marks' : 'Mark all as identified';

    if (!listEl) return;
    listEl.innerHTML = '';

    cat.parts.forEach((part) => {
      const mastered = state.masteredIds.has(part.id);
      const item = document.createElement('div');
      item.className = `p-4 rounded-xl bg-white border transition-colors ${mastered ? 'border-amt-400 bg-amt-50/40' : 'border-slate-200'}`;
      item.innerHTML = `
        <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h4 class="text-sm sm:text-base font-bold text-slate-900">${part.name}</h4>
              <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">${part.meshId}</span>
            </div>
            <p class="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
              <strong class="text-slate-800">Function:</strong> ${part.function}
            </p>
            <p class="text-xs text-amt-800 bg-amt-50 border border-amt-100 rounded-lg px-3 py-1.5 mt-2">
              <strong>AMT Check:</strong> ${part.inspectionNote}
            </p>
          </div>
          <div class="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
            <button type="button" data-action="toggle-mastered" class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              mastered
                ? 'bg-amt-600 text-white hover:bg-amt-700'
                : 'bg-slate-100 text-slate-700 hover:bg-amt-100 hover:text-amt-800'
            }">
              ${mastered ? '&#10003; Identified' : 'Mark Identified'}
            </button>
            <button type="button" data-action="locate-3d" class="px-3 py-1.5 rounded-lg text-xs font-semibold text-amt-700 hover:bg-amt-50 border border-amt-200 transition-colors">
              Locate in 3D &rarr;
            </button>
          </div>
        </div>
      `;

      item.querySelector('[data-action="toggle-mastered"]').addEventListener('click', () => {
        if (state.masteredIds.has(part.id)) state.masteredIds.delete(part.id);
        else state.masteredIds.add(part.id);
        saveState();
        renderCategoryModalContent(cat);
        renderDashboard();
        renderInspectorList(document.getElementById('inspector-category-filter')?.value || 'all');
      });

      item.querySelector('[data-action="locate-3d"]').addEventListener('click', () => {
        closeCategoryModal();
        const filterEl = document.getElementById('inspector-category-filter');
        if (filterEl) filterEl.value = cat.id;
        switchView('explorer');
        if (window.Cessna3DViewer) {
          window.Cessna3DViewer.setCategoryFilter(cat.id);
        }
        renderInspectorList(cat.id);
        selectExplorerPart(part.id, true);
      });

      listEl.appendChild(item);
    });
  }

  // ==================== 3D EXPLORER INSPECTOR ====================
  function bindExplorerControls() {
    const filterEl = document.getElementById('inspector-category-filter');
    if (filterEl) {
      filterEl.addEventListener('change', () => {
        const val = filterEl.value;
        renderInspectorList(val);
        if (window.Cessna3DViewer) {
          window.Cessna3DViewer.setCategoryFilter(val);
        }
      });
    }

    const toggleMasteredBtn = document.getElementById('btn-toggle-active-mastered');
    if (toggleMasteredBtn) {
      toggleMasteredBtn.addEventListener('click', toggleActivePartMastered);
    }

    const popoverMasteredBtn = document.getElementById('btn-popover-mastered');
    if (popoverMasteredBtn) {
      popoverMasteredBtn.addEventListener('click', toggleActivePartMastered);
    }

    const closePopoverBtn = document.getElementById('btn-close-popover');
    if (closePopoverBtn) {
      closePopoverBtn.addEventListener('click', () => {
        const pop = document.getElementById('part-info-popover');
        if (pop) pop.classList.add('hidden');
      });
    }

    // 3D Find-It Challenge Controls
    const startChallengeBtn = document.getElementById('btn-start-3d-challenge');
    const skipChallengeBtn = document.getElementById('btn-challenge-skip');
    const exitChallengeBtn = document.getElementById('btn-challenge-exit');

    if (startChallengeBtn) startChallengeBtn.addEventListener('click', start3DChallenge);
    if (skipChallengeBtn) skipChallengeBtn.addEventListener('click', nextChallengeTarget);
    if (exitChallengeBtn) exitChallengeBtn.addEventListener('click', exit3DChallenge);
  }

  function start3DChallenge() {
    state.challenge.active = true;
    state.challenge.streak = 0;
    const banner = document.getElementById('challenge-banner');
    if (banner) banner.classList.remove('hidden');
    nextChallengeTarget();
    showToast('3D Find-It Challenge started! Click the matching pin on the plane.', 'info');
  }

  function nextChallengeTarget() {
    const target = ALL_PARTS[Math.floor(Math.random() * ALL_PARTS.length)];
    state.challenge.targetPart = target;
    const promptEl = document.getElementById('challenge-prompt-text');
    const streakEl = document.getElementById('challenge-streak');
    if (promptEl) promptEl.textContent = `Locate: ${target.name} (${target.ata})`;
    if (streakEl) streakEl.textContent = `Streak: ${state.challenge.streak}`;
    if (window.Cessna3DViewer) {
      window.Cessna3DViewer.setChallengeMode(true, target.id);
    }
  }

  function handleChallengeAnswer(clickedPartId) {
    if (!state.challenge.active || !state.challenge.targetPart) return;
    const target = state.challenge.targetPart;
    if (clickedPartId === target.id) {
      state.challenge.streak += 1;
      state.found3dCount += 1;
      state.masteredIds.add(target.id);
      saveState();
      renderDashboard();
      showToast(`Correct! Found ${target.name} (Streak: ${state.challenge.streak})`, 'success');
      nextChallengeTarget();
    } else {
      state.challenge.streak = 0;
      const clicked = ALL_PARTS.find((p) => p.id === clickedPartId);
      const streakEl = document.getElementById('challenge-streak');
      if (streakEl) streakEl.textContent = 'Streak: 0';
      showToast(`That was ${clicked ? clicked.name : 'another part'}. Try again!`, 'error');
    }
  }

  function exit3DChallenge() {
    state.challenge.active = false;
    state.challenge.targetPart = null;
    const banner = document.getElementById('challenge-banner');
    if (banner) banner.classList.add('hidden');
    if (window.Cessna3DViewer) {
      window.Cessna3DViewer.setChallengeMode(false, null);
    }
    showToast('Exited 3D Find-It Challenge', 'info');
  }

  function renderInspectorList(categoryFilter) {
    const listEl = document.getElementById('inspector-parts-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    const parts = ALL_PARTS.filter((p) => categoryFilter === 'all' || p.categoryId === categoryFilter);
    parts.forEach((part) => {
      const active = part.id === state.activePartId;
      const mastered = state.masteredIds.has(part.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between gap-2 transition-colors ${
        active ? 'bg-amt-100 text-amt-900' : 'hover:bg-slate-50 text-slate-800'
      }`;
      btn.innerHTML = `
        <div class="min-w-0">
          <div class="text-xs font-bold truncate">${part.name}</div>
          <div class="text-[10px] text-slate-500 truncate">${part.categoryTitle} &bull; ${part.ata}</div>
        </div>
        <span class="w-4 h-4 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold ${
          mastered ? 'bg-amt-600 text-white' : 'border border-slate-300 text-transparent'
        }">&#10003;</span>
      `;
      btn.addEventListener('click', () => selectExplorerPart(part.id, true));
      listEl.appendChild(btn);
    });
  }

  function selectExplorerPart(partId, callViewerFocus = true) {
    state.activePartId = partId;
    if (callViewerFocus && window.Cessna3DViewer) {
      window.Cessna3DViewer.focusPart(partId);
    }
    updateActivePartBanner();
    renderInspectorList(document.getElementById('inspector-category-filter')?.value || 'all');
  }

  function toggleActivePartMastered() {
    if (!state.activePartId) return;
    const added = !state.masteredIds.has(state.activePartId);
    if (added) state.masteredIds.add(state.activePartId);
    else state.masteredIds.delete(state.activePartId);
    saveState();
    updateActivePartBanner();
    renderDashboard();
    renderInspectorList(document.getElementById('inspector-category-filter')?.value || 'all');
    if (added) showToast('Part marked as identified!', 'success');
  }

  function updateActivePartBanner() {
    const catEl = document.getElementById('active-part-category');
    const nameEl = document.getElementById('active-part-name');
    const descEl = document.getElementById('active-part-desc');
    const btn = document.getElementById('btn-toggle-active-mastered');

    // Floating 3D popover elements (shows Definition / How It Works right on click)
    const pop = document.getElementById('part-info-popover');
    const popAta = document.getElementById('popover-part-ata');
    const popName = document.getElementById('popover-part-name');
    const popFn = document.getElementById('popover-part-function');
    const popInsp = document.getElementById('popover-part-inspection');
    const popMesh = document.getElementById('popover-part-mesh');
    const popBtn = document.getElementById('btn-popover-mastered');

    const part = ALL_PARTS.find((p) => p.id === state.activePartId);
    if (!part) return;

    const mastered = state.masteredIds.has(part.id);

    if (catEl) catEl.textContent = `${part.categoryTitle} • ${part.ata} • MESH: ${part.meshId}`;
    if (nameEl) nameEl.textContent = part.name;
    if (descEl) descEl.innerHTML = `${part.function} <span class="text-amt-800 font-medium">AMT Check: ${part.inspectionNote}</span>`;

    if (btn) {
      btn.disabled = false;
      btn.textContent = mastered ? '✓ Identified' : 'Mark Identified';
      btn.className = mastered
        ? 'shrink-0 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-amt-600 hover:bg-amt-700 text-white transition-colors'
        : 'shrink-0 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-amt-50 hover:bg-amt-100 text-amt-800 border border-amt-200 transition-colors';
    }

    if (pop) {
      if (popAta) popAta.textContent = `${part.categoryTitle} • ${part.ata}`;
      if (popName) popName.textContent = part.name;
      if (popFn) popFn.textContent = part.function;
      if (popInsp) popInsp.textContent = part.inspectionNote;
      if (popMesh) popMesh.textContent = part.meshId.toUpperCase();
      if (popBtn) {
        popBtn.textContent = mastered ? '✓ Identified' : 'Mark Identified';
        popBtn.className = mastered
          ? 'px-3 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-emerald-400 text-slate-950 transition-colors'
          : 'px-3 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-amber-400 hover:bg-amber-300 text-slate-950 transition-colors';
      }
      pop.classList.remove('hidden');
    }
  }

  // ==================== QUIZ & EVALUATION ====================
  function bindQuizControls() {
    const startBtn = document.getElementById('btn-start-quiz');
    const nextBtn = document.getElementById('btn-next-question');
    const quitBtn = document.getElementById('btn-quit-quiz');
    const retakeBtn = document.getElementById('btn-retake-quiz');
    const exportBtn = document.getElementById('btn-export-csv');
    const exportResultsBtn = document.getElementById('btn-export-csv-results');
    const clearHistBtn = document.getElementById('btn-clear-history');

    if (startBtn) startBtn.addEventListener('click', startQuiz);
    if (nextBtn) nextBtn.addEventListener('click', nextQuizQuestion);
    if (quitBtn) quitBtn.addEventListener('click', () => showQuizCard('setup'));
    if (retakeBtn) retakeBtn.addEventListener('click', () => showQuizCard('setup'));
    if (exportBtn) exportBtn.addEventListener('click', exportHistoryCSV);
    if (exportResultsBtn) exportResultsBtn.addEventListener('click', exportHistoryCSV);
    if (clearHistBtn) {
      clearHistBtn.addEventListener('click', () => {
        if (!window.confirm('Clear all saved evaluation records?')) return;
        state.quizHistory = [];
        saveState();
        renderQuizHistory();
        renderDashboard();
        showToast('Evaluation log cleared', 'info');
      });
    }

    // Keyboard shortcuts while actively taking a quiz
    document.addEventListener('keydown', (e) => {
      if (state.view !== 'quiz' || !state.quiz) return;
      const activeCard = document.getElementById('quiz-active-card');
      if (!activeCard || activeCard.classList.contains('hidden')) return;

      const keyMap = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
      const idx = keyMap[e.key.toLowerCase()];
      if (idx !== undefined) {
        const btns = document.querySelectorAll('#quiz-options button');
        if (btns[idx] && !btns[idx].disabled) btns[idx].click();
      } else if (e.key === 'Enter') {
        if (nextBtn && !nextBtn.disabled) nextBtn.click();
      }
    });
  }

  function showQuizCard(which) {
    const setup = document.getElementById('quiz-setup-card');
    const active = document.getElementById('quiz-active-card');
    const results = document.getElementById('quiz-results-card');

    if (state.quiz && state.quiz.timerId && which !== 'active') {
      clearInterval(state.quiz.timerId);
    }

    if (setup) setup.classList.toggle('hidden', which !== 'setup');
    if (active) active.classList.toggle('hidden', which !== 'active');
    if (results) results.classList.toggle('hidden', which !== 'results');
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function startQuiz() {
    const student = document.getElementById('quiz-student-id')?.value.trim() || state.userName || 'Guest User';
    const mode = document.getElementById('quiz-mode')?.value || 'Practice';
    const catId = document.getElementById('quiz-category')?.value || 'all';
    const requestedCount = parseInt(document.getElementById('quiz-count')?.value || '10', 10);

    const pool = ALL_PARTS.filter((p) => catId === 'all' || p.categoryId === catId);
    const chosen = shuffle(pool).slice(0, Math.min(requestedCount, pool.length));

    const questions = chosen.map((target) => {
      const distractors = shuffle(ALL_PARTS.filter((p) => p.id !== target.id)).slice(0, 3);
      return {
        target,
        prompt: `Which Cessna 172 component matches this function: "${target.function}"`,
        options: shuffle([target, ...distractors]),
        answered: false,
        correct: false
      };
    });

    state.quiz = {
      student,
      mode,
      category: catId,
      questions,
      index: 0,
      score: 0,
      startedAt: Date.now(),
      timerId: null
    };

    const timerEl = document.getElementById('quiz-timer');
    if (timerEl) timerEl.textContent = '00:00';
    state.quiz.timerId = setInterval(() => {
      const sec = Math.floor((Date.now() - state.quiz.startedAt) / 1000);
      const mm = String(Math.floor(sec / 60)).padStart(2, '0');
      const ss = String(sec % 60).padStart(2, '0');
      if (timerEl) timerEl.textContent = `${mm}:${ss}`;
    }, 1000);

    showQuizCard('active');
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const q = state.quiz.questions[state.quiz.index];
    const total = state.quiz.questions.length;

    const badge = document.getElementById('quiz-progress-badge');
    const bar = document.getElementById('quiz-progress-bar');
    const meta = document.getElementById('quiz-question-meta');
    const text = document.getElementById('quiz-question-text');
    const optionsEl = document.getElementById('quiz-options');
    const feedback = document.getElementById('quiz-feedback');
    const nextBtn = document.getElementById('btn-next-question');

    if (badge) badge.textContent = `Question ${state.quiz.index + 1} / ${total}`;
    if (bar) bar.style.width = `${Math.round(((state.quiz.index + 1) / total) * 100)}%`;
    if (meta) meta.textContent = `${q.target.categoryTitle} • ${q.target.ata}`;
    if (text) text.textContent = q.prompt;
    if (feedback) feedback.classList.add('hidden');
    if (nextBtn) {
      nextBtn.disabled = true;
      nextBtn.textContent = state.quiz.index === total - 1 ? 'Finish Evaluation' : 'Next Question →';
    }

    if (!optionsEl) return;
    optionsEl.innerHTML = '';

    q.options.forEach((opt, i) => {
      const letter = String.fromCharCode(65 + i);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'w-full text-left px-4 py-3.5 rounded-xl border border-slate-200 hover:border-amt-400 hover:bg-amt-50/50 transition-colors flex items-center gap-3';
      btn.innerHTML = `
        <span class="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">${letter}</span>
        <span class="text-sm font-semibold text-slate-800">${opt.name}</span>
      `;
      btn.addEventListener('click', () => selectQuizOption(opt, btn));
      optionsEl.appendChild(btn);
    });
  }

  function selectQuizOption(selectedOpt, clickedBtn) {
    const q = state.quiz.questions[state.quiz.index];
    if (q.answered) return;
    q.answered = true;
    const isCorrect = selectedOpt.id === q.target.id;
    q.correct = isCorrect;
    if (isCorrect) state.quiz.score += 1;

    const optionButtons = document.querySelectorAll('#quiz-options button');
    optionButtons.forEach((b, idx) => {
      b.disabled = true;
      const opt = q.options[idx];
      if (opt.id === q.target.id) {
        b.className = 'w-full text-left px-4 py-3.5 rounded-xl border-2 border-amt-600 bg-amt-50 flex items-center gap-3';
      } else if (b === clickedBtn && !isCorrect) {
        b.className = 'w-full text-left px-4 py-3.5 rounded-xl border-2 border-rose-500 bg-rose-50 flex items-center gap-3';
      } else {
        b.className = 'w-full text-left px-4 py-3.5 rounded-xl border border-slate-200 opacity-60 flex items-center gap-3';
      }
    });

    const feedback = document.getElementById('quiz-feedback');
    if (feedback) {
      feedback.className = `mt-5 p-4 rounded-xl text-sm border ${
        isCorrect ? 'bg-amt-50 border-amt-300 text-amt-900' : 'bg-rose-50 border-rose-300 text-rose-900'
      }`;
      feedback.innerHTML = `<strong>${isCorrect ? 'Correct!' : 'Incorrect.'}</strong> ${q.target.name} — <em>AMT Note:</em> ${q.target.inspectionNote}`;
      feedback.classList.remove('hidden');
    }

    const nextBtn = document.getElementById('btn-next-question');
    if (nextBtn) nextBtn.disabled = false;
  }

  function nextQuizQuestion() {
    if (!state.quiz) return;
    if (state.quiz.index < state.quiz.questions.length - 1) {
      state.quiz.index += 1;
      renderQuizQuestion();
    } else {
      finishQuiz();
    }
  }

  function finishQuiz() {
    clearInterval(state.quiz.timerId);
    const total = state.quiz.questions.length;
    const score = state.quiz.score;
    const pct = total ? Math.round((score / total) * 100) : 0;
    const seconds = Math.floor((Date.now() - state.quiz.startedAt) / 1000);
    const duration = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

    const record = {
      date: new Date().toLocaleString(),
      student: state.quiz.student,
      mode: state.quiz.mode,
      category: state.quiz.category,
      score,
      total,
      percent: pct,
      duration
    };

    state.quizHistory.unshift(record);
    if (state.quizHistory.length > 50) state.quizHistory.pop();
    saveState();
    renderQuizHistory();

    const scoreEl = document.getElementById('quiz-result-score');
    const fracEl = document.getElementById('quiz-result-fraction');
    const sumEl = document.getElementById('quiz-result-summary');
    const reviewList = document.getElementById('quiz-review-list');
    if (scoreEl) scoreEl.textContent = `${pct}%`;
    if (fracEl) fracEl.textContent = `(${score} / ${total})`;
    if (sumEl) sumEl.textContent = `${record.mode} completed by ${record.student} in ${duration}.`;

    if (reviewList) {
      reviewList.innerHTML = '';
      state.quiz.questions.forEach((q, idx) => {
        const row = document.createElement('div');
        row.className = `p-3 rounded-xl border text-xs ${
          q.correct ? 'bg-amt-50/70 border-amt-200' : 'bg-rose-50/70 border-rose-200'
        }`;
        row.innerHTML = `
          <div class="font-bold text-slate-900 mb-0.5">${idx + 1}. ${q.target.name}
            <span class="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
              q.correct ? 'bg-amt-600 text-white' : 'bg-rose-600 text-white'
            }">${q.correct ? 'Correct' : 'Missed'}</span>
          </div>
          <p class="text-slate-600">${q.target.inspectionNote}</p>
        `;
        reviewList.appendChild(row);
      });
    }

    renderDashboard();
    showToast(`Evaluation saved: ${pct}% (${score}/${total})`, 'success');
    showQuizCard('results');
  }

  function renderQuizHistory() {
    const wrap = document.getElementById('quiz-history-wrap');
    const body = document.getElementById('quiz-history-body');
    if (!wrap || !body) return;

    if (!state.quizHistory.length) {
      wrap.classList.add('hidden');
      return;
    }
    wrap.classList.remove('hidden');
    body.innerHTML = '';

    state.quizHistory.slice(0, 8).forEach((rec) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="py-2 pr-3 whitespace-nowrap">${rec.date}</td>
        <td class="py-2 pr-3 font-medium">${rec.student}</td>
        <td class="py-2 pr-3"><span class="px-2 py-0.5 rounded bg-amt-50 text-amt-800 font-semibold">${rec.mode}</span></td>
        <td class="py-2 pr-3 font-bold text-amt-700">${rec.percent}% (${rec.score}/${rec.total})</td>
        <td class="py-2 font-mono">${rec.duration}</td>
      `;
      body.appendChild(tr);
    });
  }

  function exportHistoryCSV() {
    if (!state.quizHistory.length) {
      window.alert('No evaluation records to export yet. Complete a quiz session first.');
      return;
    }
    const header = ['Date', 'Student', 'Mode', 'Category', 'Score', 'Total', 'Percent', 'Duration'];
    const rows = state.quizHistory.map((r) => [
      `"${r.date}"`,
      `"${r.student.replace(/"/g, '""')}"`,
      `"${r.mode}"`,
      `"${r.category}"`,
      r.score,
      r.total,
      r.percent,
      r.duration
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cessna172_amt_evaluation_log.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Boot on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
