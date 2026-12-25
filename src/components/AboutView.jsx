export default function AboutView() {
  return (
    <section id="view-about" className="view-panel">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amt-50 text-amt-700 border border-amt-200 mb-3">
            Capstone / Research Study
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
            Development and Evaluation of a Web-Based Cessna 172 Parts Identification Learning Tool for AMT Students
          </h1>
          <p className="text-slate-600 mt-4 leading-relaxed text-sm sm:text-base">
            This web-based learning platform supports Aircraft Maintenance Technology (AMT) students in identifying, locating, and understanding major components of the Cessna 172 Skyhawk. It combines structured ATA-referenced system modules, progress tracking, an interactive 3D aircraft hangar, and an assessment module with exportable pre-test/post-test results.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <div className="p-4 rounded-xl bg-amt-50 border border-amt-100">
              <h3 className="font-bold text-amt-900 text-sm mb-1">1. Structured Learning</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                62 Cessna 172 parts organized across 3 core AMT categories (Airframe, Powerplant, Landing Gear) with ATA chapters, functions, and inspection notes.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-amt-50 border border-amt-100">
              <h3 className="font-bold text-amt-900 text-sm mb-1">2. Live Interactive 3D Hangar</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Full Three.js PBR viewer featuring the Cessna 172 plus standalone Wing, Engine, Landing Gear, and Cockpit assemblies with X-Ray and Exploded View.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-amt-50 border border-amt-100">
              <h3 className="font-bold text-amt-900 text-sm mb-1">3. Study Evaluation</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Built-in Pre-Test, Post-Test, and Practice quizzes with local history and one-click CSV data export.
              </p>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-200">
            <h2 className="text-sm font-bold text-slate-900 mb-2">References &amp; Technical Sources</h2>
            <p className="text-xs text-slate-500 mb-3 leading-relaxed">
              Part definitions, ATA classifications, and AMT inspection checks are summarized for educational study from the following standard aviation references. Always consult the approved manufacturer maintenance manual for actual aircraft maintenance.
            </p>
            <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-5 leading-relaxed">
              <li>
                Federal Aviation Administration (FAA) —{' '}
                <a
                  href="https://www.faa.gov/regulations_policies/handbooks_manuals/aviation"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-amt-700 hover:underline"
                >
                  Aviation Maintenance Technician Handbook – General (FAA-H-8083-30B, 2023)
                </a>
                : foundational concepts, tools, hardware, electricity, and inspection basics.
              </li>
              <li>
                Federal Aviation Administration (FAA) —{' '}
                <a
                  href="https://www.faa.gov/regulations_policies/handbooks_manuals/aviation"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-amt-700 hover:underline"
                >
                  Aviation Maintenance Technician Handbook – Airframe (FAA-H-8083-31B, 2023)
                </a>
                : fuselage structures, wings, flight controls, empennage, landing gear, brakes, and pitot-static/lighting systems.
              </li>
              <li>
                Federal Aviation Administration (FAA) —{' '}
                <a
                  href="https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/amt_powerplant_handbook"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-amt-700 hover:underline"
                >
                  Aviation Maintenance Technician Handbook – Powerplant (FAA-H-8083-32B, 2023)
                </a>
                : horizontally opposed reciprocating engines, cylinders, pistons, valves, magnetos, fuel, exhaust, and propellers.
              </li>
              <li>
                Federal Aviation Administration (FAA) —{' '}
                <a
                  href="https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-amt-700 hover:underline"
                >
                  Pilot&rsquo;s Handbook of Aeronautical Knowledge (FAA-H-8083-25C, 2023)
                </a>
                : aircraft systems overview, flight instruments, and preflight terminology.
              </li>
              <li>
                <strong className="text-slate-700">ATA Specification 100 / iSpec 2200</strong>: chapter numbering used across categories (ATA 32 Landing Gear; ATA 52/53/55/57 Airframe; ATA 61/71/72/73/74 Powerplant).
              </li>
              <li>
                <strong className="text-slate-700">Cessna 172 Skyhawk (172R/172S)</strong> Pilot&rsquo;s Operating Handbook (POH) / Airplane Maintenance Manual (Textron Aviation): model-specific system overview (24V electrical system, integral wing fuel tanks, spring-steel main gear).
              </li>
            </ul>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-200 text-xs text-slate-500">
            <strong className="text-slate-700">3D Model Credit:</strong> &ldquo;Cessna172&rdquo; by{' '}
            <strong className="text-slate-700">KOG_THORNS</strong> on Sketchfab, licensed under{' '}
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-amt-700 font-semibold"
            >
              CC BY 4.0
            </a>
            . Built with React, Vite, Tailwind CSS, and Three.js.
          </div>
        </div>
      </div>
    </section>
  );
}
