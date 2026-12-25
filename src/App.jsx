import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CESSNA_DATA } from './data/cessnaData.js';
import {
  STORAGE_KEYS,
  loadArray,
  loadNonNegInt,
  loadPlainObject,
  saveJSON
} from './utils/storage.js';
import Navbar from './components/Navbar.jsx';
import WelcomeView from './components/WelcomeView.jsx';
import DashboardView from './components/DashboardView.jsx';
import CategoryModal from './components/CategoryModal.jsx';
import ExplorerView from './components/ExplorerView.jsx';
import QuizView from './components/QuizView.jsx';
import AboutView from './components/AboutView.jsx';

export default function App() {
  const allParts = useMemo(
    () =>
      CESSNA_DATA.flatMap((cat) =>
        cat.parts.map((part) => ({
          ...part,
          categoryId: cat.id,
          categoryTitle: cat.title,
          ata: cat.ata
        }))
      ),
    []
  );

  const [view, setView] = useState('welcome');
  const [masteredIds, setMasteredIds] = useState(
    () => new Set(loadArray(STORAGE_KEYS.mastered).filter((x) => typeof x === 'string'))
  );
  const [quizHistory, setQuizHistory] = useState(() =>
    loadArray(STORAGE_KEYS.quizHistory).filter((r) => r && typeof r === 'object')
  );
  const [notes, setNotes] = useState(() => loadPlainObject(STORAGE_KEYS.notes));
  const [found3dCount, setFound3dCount] = useState(() => loadNonNegInt(STORAGE_KEYS.found3d));

  const [modalCategoryId, setModalCategoryId] = useState(null);
  const [activePartId, setActivePartId] = useState(null);
  const [preselectedQuizCat, setPreselectedQuizCat] = useState(null);
  const [challenge, setChallenge] = useState({ active: false, targetPart: null, streak: 0 });
  const [toasts, setToasts] = useState([]);

  const viewerRef = useRef(null);
  const toastSeqRef = useRef(0);
  const challengeRef = useRef(challenge);
  challengeRef.current = challenge;

  // Persist user progress safely to localStorage
  useEffect(() => {
    saveJSON(STORAGE_KEYS.mastered, [...masteredIds]);
  }, [masteredIds]);
  useEffect(() => {
    saveJSON(STORAGE_KEYS.quizHistory, quizHistory);
  }, [quizHistory]);
  useEffect(() => {
    saveJSON(STORAGE_KEYS.notes, notes);
  }, [notes]);
  useEffect(() => {
    saveJSON(STORAGE_KEYS.found3d, found3dCount);
  }, [found3dCount]);

  const showToast = useCallback((message, tone = 'success') => {
    const id = ++toastSeqRef.current;
    setToasts((prev) => [...prev, { id, message, tone, visible: false }]);
    requestAnimationFrame(() => {
      setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, visible: true } : t)));
    });
    setTimeout(() => {
      setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, visible: false } : t)));
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 300);
    }, 2800);
  }, []);

  const navigate = useCallback((nextView) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const toggleMastered = useCallback(
    (partId, announce = false) => {
      setMasteredIds((prev) => {
        const next = new Set(prev);
        const added = !next.has(partId);
        if (added) next.add(partId);
        else next.delete(partId);
        if (announce && added) showToast('Part marked as identified!', 'success');
        return next;
      });
    },
    [showToast]
  );

  const handleMarkAll = useCallback(
    (cat) => {
      const allDone = cat.parts.every((p) => masteredIds.has(p.id));
      setMasteredIds((prev) => {
        const next = new Set(prev);
        cat.parts.forEach((p) => {
          if (allDone) next.delete(p.id);
          else next.add(p.id);
        });
        return next;
      });
      showToast(
        allDone ? `Cleared marks in ${cat.title}` : `Completed ${cat.title}!`,
        allDone ? 'info' : 'success'
      );
    },
    [masteredIds, showToast]
  );

  const handleUpdateNote = useCallback((catId, text) => {
    setNotes((prev) => ({ ...prev, [catId]: String(text).slice(0, 2000) }));
  }, []);

  const selectExplorerPart = useCallback((partId, callViewerFocus = true) => {
    setActivePartId(partId);
    if (callViewerFocus && viewerRef.current) {
      viewerRef.current.focusPart(partId);
    }
  }, []);

  const syncInspectorFilter = (filter) => {
    window.dispatchEvent(new CustomEvent('c172-sync-inspector-filter', { detail: { filter } }));
  };

  const handleLocateIn3D = useCallback(
    (catId, partId) => {
      setModalCategoryId(null);
      navigate('explorer');
      const viewer = viewerRef.current;
      if (viewer) {
        if (viewer.getActiveModel && viewer.getActiveModel() !== 'whole') {
          viewer.setActiveModel('whole');
        }
        viewer.setCategoryFilter(catId);
      }
      syncInspectorFilter(catId);
      selectExplorerPart(partId, true);
    },
    [navigate, selectExplorerPart]
  );

  const handleQuizCategory = useCallback(
    (catId) => {
      setModalCategoryId(null);
      setPreselectedQuizCat(catId);
      navigate('quiz');
    },
    [navigate]
  );

  const pickChallengeTarget = useCallback(
    (currentStreak) => {
      const target = allParts[Math.floor(Math.random() * allParts.length)];
      setChallenge({ active: true, targetPart: target, streak: currentStreak });
      if (viewerRef.current) {
        viewerRef.current.setChallengeMode(true, target.id);
      }
    },
    [allParts]
  );

  const handleStartChallenge = useCallback(() => {
    syncInspectorFilter('all');
    pickChallengeTarget(0);
    showToast('3D Find-It Challenge started! Click the matching blue pin on the Cessna 172.', 'info');
  }, [pickChallengeTarget, showToast]);

  const handleSkipChallenge = useCallback(() => {
    pickChallengeTarget(challengeRef.current.streak);
  }, [pickChallengeTarget]);

  const handleExitChallenge = useCallback(() => {
    setChallenge({ active: false, targetPart: null, streak: 0 });
    if (viewerRef.current) viewerRef.current.setChallengeMode(false, null);
    showToast('Exited 3D Find-It Challenge', 'info');
  }, [showToast]);

  const handleChallengeAnswer = useCallback(
    (clickedPartId) => {
      const cur = challengeRef.current;
      if (!cur.active || !cur.targetPart) return;
      if (clickedPartId === cur.targetPart.id) {
        const nextStreak = cur.streak + 1;
        setFound3dCount((n) => n + 1);
        setMasteredIds((prev) => new Set(prev).add(cur.targetPart.id));
        showToast(`Correct! Found ${cur.targetPart.name} (Streak: ${nextStreak})`, 'success');
        pickChallengeTarget(nextStreak);
      } else {
        const clicked = allParts.find((p) => p.id === clickedPartId);
        setChallenge((prev) => ({ ...prev, streak: 0 }));
        showToast(`That was ${clicked ? clicked.name : 'another part'}. Try again!`, 'error');
      }
    },
    [allParts, pickChallengeTarget, showToast]
  );

  const handleSaveQuizRecord = useCallback((record) => {
    setQuizHistory((prev) => [record, ...prev].slice(0, 50));
  }, []);

  const handleClearQuizHistory = useCallback(() => {
    setQuizHistory([]);
    showToast('Evaluation log cleared', 'info');
  }, [showToast]);

  const toastColors = {
    success: 'bg-amt-700 border-emerald-400 text-white',
    info: 'bg-slate-900 border-sky-400 text-white',
    error: 'bg-rose-700 border-rose-300 text-white'
  };

  return (
    <div className="min-h-screen flex flex-col">
      {view !== 'welcome' && <Navbar view={view} onNavigate={navigate} />}

      {view === 'welcome' && (
        <WelcomeView
          totalParts={allParts.length}
          categoryCount={CESSNA_DATA.length}
          onGetStarted={() => navigate('dashboard')}
          onOpenExplorer={() => navigate('explorer')}
        />
      )}

      <main
        className={
          view === 'welcome'
            ? 'hidden'
            : 'flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10'
        }
      >
        {view === 'dashboard' && (
          <DashboardView
            categories={CESSNA_DATA}
            allParts={allParts}
            masteredIds={masteredIds}
            quizHistory={quizHistory}
            found3dCount={found3dCount}
            onNavigate={navigate}
            onOpenCategory={setModalCategoryId}
          />
        )}

        {/* Kept mounted so WebGL context & loaded GLBs stay cached across tab switches */}
        <ExplorerView
          visible={view === 'explorer'}
          categories={CESSNA_DATA}
          allParts={allParts}
          masteredIds={masteredIds}
          activePartId={activePartId}
          challenge={challenge}
          viewerRef={viewerRef}
          onNavigate={navigate}
          onSelectPart={selectExplorerPart}
          onToggleMastered={(id) => toggleMastered(id, true)}
          onChallengeAnswer={handleChallengeAnswer}
          onStartChallenge={handleStartChallenge}
          onSkipChallenge={handleSkipChallenge}
          onExitChallenge={handleExitChallenge}
          onToast={showToast}
        />

        <QuizView
          visible={view === 'quiz'}
          categories={CESSNA_DATA}
          allParts={allParts}
          quizHistory={quizHistory}
          preselectedCategory={preselectedQuizCat}
          onClearPreselectedCategory={() => setPreselectedQuizCat(null)}
          onSaveRecord={handleSaveQuizRecord}
          onClearHistory={handleClearQuizHistory}
          onToast={showToast}
        />

        {view === 'about' && <AboutView />}
      </main>

      <CategoryModal
        categories={CESSNA_DATA}
        categoryId={modalCategoryId}
        masteredIds={masteredIds}
        notes={notes}
        onClose={() => setModalCategoryId(null)}
        onSelectCategory={setModalCategoryId}
        onToggleMastered={(id) => toggleMastered(id, false)}
        onMarkAll={handleMarkAll}
        onUpdateNote={handleUpdateNote}
        onLocateIn3D={handleLocateIn3D}
        onQuizCategory={handleQuizCategory}
      />

      {/* Toast Stack */}
      <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-2.5 rounded-xl border shadow-xl text-xs sm:text-sm font-semibold transition-all duration-300 ${
              t.visible ? '' : 'translate-y-2 opacity-0'
            } ${toastColors[t.tone] || toastColors.info}`}
          >
            {t.message}
          </div>
        ))}
      </div>

      {view !== 'welcome' && (
        <footer className="mt-auto py-5 px-4 text-center text-xs text-white font-semibold drop-shadow-sm">
          <p>
            Development and Evaluation of a Web-Based Cessna 172 Parts Identification Learning Tool for AMT Students
          </p>
        </footer>
      )}
    </div>
  );
}
