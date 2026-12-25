import { useCallback, useEffect, useState } from 'react';
import { exportQuizHistoryCSV, shuffleArray } from '../utils/storage.js';

function formatTimer(seconds) {
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export default function QuizView({
  visible,
  categories,
  allParts,
  quizHistory,
  preselectedCategory,
  onClearPreselectedCategory,
  onSaveRecord,
  onClearHistory,
  onToast
}) {
  const [phase, setPhase] = useState('setup'); // 'setup' | 'active' | 'results'
  const [studentId, setStudentId] = useState('');
  const [mode, setMode] = useState('Practice');
  const [category, setCategory] = useState('all');
  const [count, setCount] = useState(10);
  const [session, setSession] = useState(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [lastRecord, setLastRecord] = useState(null);

  useEffect(() => {
    if (preselectedCategory) {
      setCategory(preselectedCategory);
      setPhase('setup');
      onClearPreselectedCategory();
    }
  }, [preselectedCategory, onClearPreselectedCategory]);

  // Live timer while quiz is active
  useEffect(() => {
    if (phase !== 'active' || !session) return;
    const id = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - session.startedAt) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [phase, session]);

  const startQuiz = () => {
    const cleanStudent = studentId.trim().slice(0, 64) || 'Student';
    const pool = allParts.filter((p) => category === 'all' || p.categoryId === category);
    const chosen = shuffleArray(pool).slice(0, Math.min(count, pool.length));
    const questions = chosen.map((target) => {
      const distractors = shuffleArray(allParts.filter((p) => p.id !== target.id)).slice(0, 3);
      return {
        target,
        prompt: `Which Cessna 172 component matches this function: "${target.function}"`,
        options: shuffleArray([target, ...distractors]),
        selectedId: null,
        correct: false
      };
    });

    setSession({
      student: cleanStudent,
      mode,
      category,
      questions,
      index: 0,
      score: 0,
      startedAt: Date.now()
    });
    setElapsedSec(0);
    setPhase('active');
  };

  const selectOption = useCallback((selectedOpt) => {
    setSession((prev) => {
      if (!prev) return prev;
      const q = prev.questions[prev.index];
      if (!q || q.selectedId !== null) return prev;
      const isCorrect = selectedOpt.id === q.target.id;
      const updatedQuestions = prev.questions.slice();
      updatedQuestions[prev.index] = { ...q, selectedId: selectedOpt.id, correct: isCorrect };
      return {
        ...prev,
        score: isCorrect ? prev.score + 1 : prev.score,
        questions: updatedQuestions
      };
    });
  }, []);

  const nextQuestion = useCallback(() => {
    if (!session) return;
    if (session.index < session.questions.length - 1) {
      setSession((prev) => ({ ...prev, index: prev.index + 1 }));
      return;
    }
    const total = session.questions.length;
    const score = session.score;
    const percent = total ? Math.round((score / total) * 100) : 0;
    const duration = formatTimer(Math.floor((Date.now() - session.startedAt) / 1000));
    const record = {
      date: new Date().toLocaleString(),
      student: session.student,
      mode: session.mode,
      category: session.category,
      score,
      total,
      percent,
      duration
    };
    setLastRecord(record);
    onSaveRecord(record);
    onToast(`Evaluation saved: ${percent}% (${score}/${total})`, 'success');
    setPhase('results');
  }, [session, onSaveRecord, onToast]);

  // Keyboard shortcuts while actively taking a quiz
  useEffect(() => {
    if (!visible || phase !== 'active' || !session) return;
    const q = session.questions[session.index];
    const onKey = (e) => {
      const keyMap = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
      const idx = keyMap[e.key.toLowerCase()];
      if (idx !== undefined && q && q.selectedId === null && q.options[idx]) {
        selectOption(q.options[idx]);
      } else if (e.key === 'Enter' && q && q.selectedId !== null) {
        nextQuestion();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [visible, phase, session, selectOption, nextQuestion]);

  const handleExport = () => {
    if (!quizHistory.length) {
      onToast('No evaluation records to export yet. Complete a quiz session first.', 'info');
      return;
    }
    exportQuizHistoryCSV(quizHistory);
  };

  const handleClear = () => {
    if (!window.confirm('Clear all saved evaluation records?')) return;
    onClearHistory();
  };

  const currentQ = session ? session.questions[session.index] : null;

  return (
    <section id="view-quiz" className={visible ? 'view-panel' : 'view-panel hidden'}>
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <p className="text-sky-200 text-xs font-bold uppercase tracking-wider mb-1">
            Assessment Module
          </p>
          <h1 className="text-white text-2xl sm:text-3xl font-extrabold tracking-tight">
            Quiz &amp; Study Evaluation
          </h1>
          <p className="text-white/85 text-sm mt-1">
            Evaluate AMT students&rsquo; Cessna 172 parts identification mastery with pre-test, post-test, or practice modes and export results to CSV.
          </p>
        </div>

        {/* Setup Card */}
        {phase === 'setup' && (
          <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Configure Evaluation Session</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="quiz-student-id" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Student Name / ID
                </label>
                <input
                  id="quiz-student-id"
                  type="text"
                  maxLength={64}
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="e.g., AMT-2026-001"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amt-500"
                />
              </div>
              <div>
                <label htmlFor="quiz-mode" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Evaluation Mode
                </label>
                <select
                  id="quiz-mode"
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amt-500"
                >
                  <option value="Practice">Practice Quiz</option>
                  <option value="Pre-Test">Pre-Test (Baseline)</option>
                  <option value="Post-Test">Post-Test (Evaluation)</option>
                </select>
              </div>
              <div>
                <label htmlFor="quiz-category" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Category Scope
                </label>
                <select
                  id="quiz-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amt-500"
                >
                  <option value="all">All Cessna 172 Systems</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.title} ({cat.parts.length} parts)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="quiz-count" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Number of Questions
                </label>
                <select
                  id="quiz-count"
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amt-500"
                >
                  <option value={5}>5 Questions (Quick Check)</option>
                  <option value={10}>10 Questions (Standard)</option>
                  <option value={15}>15 Questions (Comprehensive)</option>
                </select>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={startQuiz}
                className="px-6 py-3 rounded-xl bg-amt-600 hover:bg-amt-700 text-white font-bold text-sm shadow-sm transition-colors"
              >
                Start Assessment &rarr;
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="px-4 py-2.5 rounded-xl bg-amt-50 hover:bg-amt-100 text-amt-800 border border-amt-200 font-semibold text-xs transition-colors"
              >
                Export Evaluation Log (CSV)
              </button>
            </div>

            {quizHistory.length > 0 && (
              <div className="mt-8 pt-6 border-t border-slate-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-slate-800">Recent Evaluation Attempts</h3>
                  <button
                    type="button"
                    onClick={handleClear}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Clear log
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-slate-500 border-b border-slate-200 uppercase tracking-wider">
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 pr-3">Student</th>
                        <th className="py-2 pr-3">Mode</th>
                        <th className="py-2 pr-3">Score</th>
                        <th className="py-2">Duration</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {quizHistory.slice(0, 8).map((rec, i) => (
                        <tr key={`${rec.date}-${i}`}>
                          <td className="py-2 pr-3 whitespace-nowrap">{rec.date}</td>
                          <td className="py-2 pr-3 font-medium">{rec.student}</td>
                          <td className="py-2 pr-3">
                            <span className="px-2 py-0.5 rounded bg-amt-50 text-amt-800 font-semibold">
                              {rec.mode}
                            </span>
                          </td>
                          <td className="py-2 pr-3 font-bold text-amt-700">
                            {rec.percent}% ({rec.score}/{rec.total})
                          </td>
                          <td className="py-2 font-mono">{rec.duration}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Active Quiz Card */}
        {phase === 'active' && session && currentQ && (
          <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4 mb-4">
              <span className="px-3 py-1 rounded-full bg-amt-50 text-amt-800 border border-amt-200 text-xs font-bold">
                Question {session.index + 1} / {session.questions.length}
              </span>
              <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-full">
                {formatTimer(elapsedSec)}
              </span>
            </div>

            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mb-6">
              <div
                className="h-full bg-amt-600 rounded-full transition-all duration-300"
                style={{ width: `${Math.round(((session.index + 1) / session.questions.length) * 100)}%` }}
              />
            </div>

            <div className="text-xs font-bold uppercase tracking-wider text-amt-700 mb-1">
              {currentQ.target.categoryTitle} &bull; {currentQ.target.ata}
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug mb-5">
              {currentQ.prompt}
            </h3>

            <div className="space-y-2.5">
              {currentQ.options.map((opt, i) => {
                const letter = String.fromCharCode(65 + i);
                const answered = currentQ.selectedId !== null;
                let cls =
                  'w-full text-left px-4 py-3.5 rounded-xl border border-slate-200 hover:border-amt-400 hover:bg-amt-50/50 transition-colors flex items-center gap-3';
                if (answered) {
                  if (opt.id === currentQ.target.id) {
                    cls =
                      'w-full text-left px-4 py-3.5 rounded-xl border-2 border-amt-600 bg-amt-50 flex items-center gap-3';
                  } else if (opt.id === currentQ.selectedId && !currentQ.correct) {
                    cls =
                      'w-full text-left px-4 py-3.5 rounded-xl border-2 border-rose-500 bg-rose-50 flex items-center gap-3';
                  } else {
                    cls =
                      'w-full text-left px-4 py-3.5 rounded-xl border border-slate-200 opacity-60 flex items-center gap-3';
                  }
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={answered}
                    onClick={() => selectOption(opt)}
                    className={cls}
                  >
                    <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                      {letter}
                    </span>
                    <span className="text-sm font-semibold text-slate-800">{opt.name}</span>
                  </button>
                );
              })}
            </div>

            {currentQ.selectedId !== null && (
              <div
                className={`mt-5 p-4 rounded-xl text-sm border ${
                  currentQ.correct
                    ? 'bg-amt-50 border-amt-300 text-amt-900'
                    : 'bg-rose-50 border-rose-300 text-rose-900'
                }`}
              >
                <strong>{currentQ.correct ? 'Correct!' : 'Incorrect.'}</strong>{' '}
                {currentQ.target.name} &mdash; <em>AMT Note:</em> {currentQ.target.inspectionNote}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPhase('setup')}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Cancel Session
                </button>
                <span className="hidden sm:inline text-[11px] text-slate-400">
                  Keys: A–D or 1–4 to answer &bull; Enter for next
                </span>
              </div>
              <button
                type="button"
                disabled={currentQ.selectedId === null}
                onClick={nextQuestion}
                className="px-5 py-2.5 rounded-xl bg-amt-600 hover:bg-amt-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm transition-colors"
              >
                {session.index === session.questions.length - 1
                  ? 'Finish Evaluation'
                  : 'Next Question →'}
              </button>
            </div>
          </div>
        )}

        {/* Results Card */}
        {phase === 'results' && session && lastRecord && (
          <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 text-center">
            <div className="w-16 h-16 mx-auto rounded-full bg-amt-50 border-2 border-amt-500 flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-amt-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900">Evaluation Complete</h2>
            <p className="text-slate-600 text-sm mt-1">
              {lastRecord.mode} completed by {lastRecord.student} in {lastRecord.duration}.
            </p>

            <div className="my-6 inline-flex items-baseline gap-2 px-6 py-4 rounded-2xl bg-amt-50 border border-amt-200">
              <span className="text-4xl font-extrabold text-amt-700">{lastRecord.percent}%</span>
              <span className="text-sm font-semibold text-amt-900/70">
                ({lastRecord.score} / {lastRecord.total})
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="px-5 py-2.5 rounded-xl bg-amt-600 hover:bg-amt-700 text-white font-bold text-sm transition-colors"
              >
                New Assessment
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="px-5 py-2.5 rounded-xl bg-amt-50 hover:bg-amt-100 text-amt-800 border border-amt-200 font-semibold text-sm transition-colors"
              >
                Export Results (CSV)
              </button>
            </div>

            <div className="text-left border-t border-slate-200 pt-5">
              <h3 className="text-sm font-bold text-slate-800 mb-3">Answer Review Breakdown</h3>
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {session.questions.map((q, idx) => (
                  <div
                    key={`${q.target.id}-${idx}`}
                    className={`p-3 rounded-xl border text-xs ${
                      q.correct
                        ? 'bg-amt-50/70 border-amt-200'
                        : 'bg-rose-50/70 border-rose-200'
                    }`}
                  >
                    <div className="font-bold text-slate-900 mb-0.5">
                      {idx + 1}. {q.target.name}
                      <span
                        className={`ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          q.correct ? 'bg-amt-600 text-white' : 'bg-rose-600 text-white'
                        }`}
                      >
                        {q.correct ? 'Correct' : 'Missed'}
                      </span>
                    </div>
                    <p className="text-slate-600">{q.target.inspectionNote}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
