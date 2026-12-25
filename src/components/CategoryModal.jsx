import { useEffect } from 'react';

export default function CategoryModal({
  categories,
  categoryId,
  masteredIds,
  notes,
  onClose,
  onSelectCategory,
  onToggleMastered,
  onMarkAll,
  onUpdateNote,
  onLocateIn3D,
  onQuizCategory
}) {
  const cat = categories.find((c) => c.id === categoryId) || null;

  useEffect(() => {
    if (!cat) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [cat, onClose]);

  if (!cat) return null;

  const done = cat.parts.filter((p) => masteredIds.has(p.id)).length;
  const total = cat.parts.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const idx = categories.findIndex((c) => c.id === cat.id);
  const prevCat = categories[(idx - 1 + categories.length) % categories.length];
  const nextCat = categories[(idx + 1) % categories.length];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-category-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-open-anim bg-white w-full max-w-3xl max-h-[88vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-amt-700 text-white flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-sky-200">{cat.ata}</p>
            <h2 id="modal-category-title" className="text-xl sm:text-2xl font-extrabold leading-tight">
              {cat.title}
            </h2>
            <p className="text-xs sm:text-sm text-white/85 mt-1">{cat.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 text-white transition-colors"
            aria-label="Close modal"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Progress Strip */}
        <div className="px-6 py-3 bg-amt-50 border-b border-amt-100 flex items-center justify-between gap-4">
          <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-amt-600 rounded-full transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-amt-800 whitespace-nowrap">
            {done}/{total} COMPLETED
          </span>
        </div>

        {/* Parts List + Auto-Saved Notes */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 bg-slate-50">
          <div className="space-y-3">
            {cat.parts.map((part) => {
              const mastered = masteredIds.has(part.id);
              return (
                <div
                  key={part.id}
                  className={`p-4 rounded-xl bg-white border transition-colors ${
                    mastered ? 'border-amt-400 bg-amt-50/40' : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm sm:text-base font-bold text-slate-900">{part.name}</h4>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                        <strong className="text-slate-800">Function:</strong> {part.function}
                      </p>
                      <p className="text-xs text-amt-800 bg-amt-50 border border-amt-100 rounded-lg px-3 py-1.5 mt-2">
                        <strong>AMT Check:</strong> {part.inspectionNote}
                      </p>
                    </div>
                    <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleMastered(part.id)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          mastered
                            ? 'bg-amt-600 text-white hover:bg-amt-700'
                            : 'bg-slate-100 text-slate-700 hover:bg-amt-100 hover:text-amt-800'
                        }`}
                      >
                        {mastered ? '✓ Identified' : 'Mark Identified'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onLocateIn3D(cat.id, part.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-amt-700 hover:bg-amt-50 border border-amt-200 transition-colors"
                      >
                        Locate in 3D &rarr;
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <label htmlFor="modal-category-notes" className="block text-[11px] font-bold uppercase tracking-wider text-amt-800 mb-1.5">
              Personal AMT Study Notes (Auto-Saved)
            </label>
            <textarea
              id="modal-category-notes"
              rows={2}
              maxLength={2000}
              value={notes[cat.id] || ''}
              onChange={(e) => onUpdateNote(cat.id, e.target.value)}
              placeholder="Write inspection reminders, torque specs, or study notes for this system..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-amt-500"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectCategory(prevCat.id)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
            >
              &larr; Prev
            </button>
            <button
              type="button"
              onClick={() => onSelectCategory(nextCat.id)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
            >
              Next &rarr;
            </button>
            <button
              type="button"
              onClick={() => onMarkAll(cat)}
              className="ml-2 text-xs font-bold text-amt-700 hover:text-amt-900"
            >
              {done === total ? 'Clear all marks' : 'Mark all as identified'}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onQuizCategory(cat.id)}
              className="px-4 py-2 rounded-xl bg-amt-50 hover:bg-amt-100 text-amt-800 border border-amt-200 text-xs font-bold transition-colors"
            >
              Quiz this Category
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-amt-600 hover:bg-amt-700 text-white text-xs font-bold transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
