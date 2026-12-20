import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { programService } from '../services/api';
import { DEFAULT_PROGRAMS, isMasterclassProgram } from '../data/defaultPrograms';
import ProgramCover from '../components/common/ProgramCover';
import ProgramFocusAreas from '../components/common/ProgramFocusAreas';
import { Brain, Rocket, ArrowRight, Award, Clock, Lock } from 'lucide-react';

export default function ProgramsPage() {
  const [programs, setPrograms] = useState(() => {
    try {
      const cached = localStorage.getItem('trace_cached_programs');
      const parsed = cached ? JSON.parse(cached) : [];
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_PROGRAMS;
    } catch {
      return DEFAULT_PROGRAMS;
    }
  });

  useEffect(() => {
    const fetchPrograms = async () => {
      try {
        const res = await programService.getPrograms();
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          setPrograms(res.data);
          try {
            localStorage.setItem('trace_cached_programs', JSON.stringify(res.data));
          } catch { }
        }
      } catch (err) {
        console.warn('Failed to fetch programs:', err.message);
      }
    };
    fetchPrograms();
    window.addEventListener('focus', fetchPrograms);
    return () => window.removeEventListener('focus', fetchPrograms);
  }, []);

  const displayPrograms = programs && programs.length > 0 ? programs : DEFAULT_PROGRAMS;

  return (
    <div className="min-h-screen flex flex-col bg-trace-iris-tint">

      <main className="flex-1 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h1 className="text-4xl sm:text-5xl font-extrabold text-trace-ink tracking-tight">
              Our Programs
            </h1>
            <p className="text-base text-trace-copy mt-3">
              Explore our structured learning tracks engineered in partnership with top industry leaders,
              fostering design thinking and startup creation.
            </p>
          </div>

          {/* Programs Grid */}
          <div
            className={`grid grid-cols-1 ${displayPrograms.length === 1
              ? 'max-w-xl mx-auto'
              : displayPrograms.length === 2
                ? 'lg:grid-cols-2 max-w-6xl mx-auto'
                : 'md:grid-cols-2 lg:grid-cols-3 max-w-7xl mx-auto'
              } gap-10`}
          >
            {displayPrograms.map((prog, idx) => {
              const progSlug = prog.slug || prog.programId || (idx === 0 ? 'program-01' : 'program-02');
              const isProg1 = isMasterclassProgram(prog) || progSlug === 'program-01';
              const programDuration = isProg1 ? '1 Month' : '3 Months';

              return (
                <div
                  key={prog._id || idx}
                  className="rounded-2xl bg-white border border-trace-line shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden"
                >
                  <ProgramCover image={prog.coverImage} className="p-7 text-white">
                    <div className="flex items-center justify-end mb-4">
                      <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-xs text-trace-royal-light font-bold">
                        {programDuration}
                      </span>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white">
                        {isProg1 ? (
                          <Brain className="w-7 h-7 text-trace-royal-soft" />
                        ) : (
                          <Rocket className="w-7 h-7 text-trace-royal-soft" />
                        )}
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-white">{prog.title}</h2>
                        <span className="text-xs text-trace-royal-light block mt-1">
                          TRACE Expert City • Bay 07
                        </span>
                      </div>
                    </div>
                  </ProgramCover>

                  <div className="p-7 flex-1 flex flex-col justify-between gap-6">
                    <div className="space-y-6">
                      <p className="text-sm text-trace-copy leading-relaxed">
                        {prog.description}
                      </p>

                      <ProgramFocusAreas program={prog} />

                      {/* Programme Investment & Duration (Clean, Modern Minimalist Design) */}
                      <div className="pt-4 border-t border-trace-line flex items-end justify-between gap-3">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                            Programme Fee
                          </span>
                          {isProg1 ? (
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-2xl font-black text-trace-ink tracking-tight">
                                LKR 15,000
                              </span>
                              <span className="text-xs font-semibold text-trace-muted">/ month</span>
                            </div>
                          ) : (
                            <div>
                              <div className="flex items-baseline gap-1.5">
                                <span className="text-2xl font-black text-trace-ink tracking-tight">
                                  LKR 15,000
                                </span>
                                <span className="text-xs font-semibold text-trace-muted">/ month</span>
                              </div>
                              <span className="text-[11px] font-medium text-trace-muted block mt-0.5">
                                + LKR 5,000 one-time registration
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="text-right shrink-0">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-trace-copy bg-trace-surface border border-trace-line/60">
                            <Clock className="w-3.5 h-3.5 text-trace-royal" />
                            <span>{programDuration}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-trace-line flex flex-col gap-3">
                      <div className="flex items-center justify-between text-xs text-trace-copy">
                        <span className="flex items-center gap-1 font-semibold text-trace-royal">
                          <Award className="w-4 h-4" />
                          {isProg1 ? 'TRACE Certification' : 'Venture Endorsement'}
                        </span>
                        <span
                          className={`font-semibold px-2 py-0.5 rounded ${
                            prog.enrollmentOpen === false
                              ? 'text-rose-700 bg-rose-50'
                              : 'text-emerald-600 bg-emerald-50'
                          }`}
                        >
                          {prog.enrollmentOpen === false
                            ? 'Registration Closed'
                            : prog.cohort || 'Admissions Open'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-2">
                        <Link
                          to={`/programs/${progSlug}#program-activities`}
                          className="py-3 px-4 rounded-lg border border-trace-border hover:border-trace-royal hover:bg-trace-iris-tint text-trace-ink font-bold text-xs uppercase tracking-wide text-center transition-colors"
                        >
                          View Curriculum
                        </Link>
                        {prog.enrollmentOpen === false ? (
                          <button
                            type="button"
                            disabled
                            className="py-3 px-4 rounded-lg bg-trace-line text-trace-copy font-bold text-xs uppercase tracking-wide text-center flex items-center justify-center gap-1.5 cursor-not-allowed"
                          >
                            <Lock className="w-4 h-4" />
                            <span>Registration Closed</span>
                          </button>
                        ) : (
                          <Link
                            to={`/programs/${progSlug}#register`}
                            className="py-3 px-4 rounded-lg bg-trace-iris hover:bg-trace-iris-hover text-white font-bold text-xs uppercase tracking-wide text-center transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                          >
                            <span>Enroll Now</span>
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

    </div>
  );
}

