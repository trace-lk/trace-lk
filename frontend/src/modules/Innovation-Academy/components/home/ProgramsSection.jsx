import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Brain, Rocket, ArrowRight, Award, Clock, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { registrationService } from '../../services/api';
import { DEFAULT_PROGRAMS, isMasterclassProgram } from '../../data/defaultPrograms';
import ProgramCover from '../common/ProgramCover';
import ProgramFocusAreas from '../common/ProgramFocusAreas';

export default function ProgramsSection({ programs = [] }) {
  const { isAuthenticated: _isAuthenticated } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState(null);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    organization: '',
    additionalInformation: '',
  });
  const [regLoading, setRegLoading] = useState(false);
  const [regSuccess, setRegSuccess] = useState('');
  const [regError, setRegError] = useState('');

  const displayPrograms =
    programs && programs.length > 0
      ? programs
      : DEFAULT_PROGRAMS;

  const _handleEnrollClick = (prog) => {
    setSelectedProgram(prog);
    setRegSuccess('');
    setRegError('');
    setModalOpen(true);
  };

  const handleSubmitEnrollment = async (e) => {
    e.preventDefault();
    setRegLoading(true);
    setRegSuccess('');
    setRegError('');

    try {
      const res = await registrationService.registerProgram({
        programSlug: selectedProgram.slug,
        ...formData,
      });
      if (res.success) {
        setRegSuccess(
          `Enrollment confirmed! Reference No: ${res.referenceNumber}. You now have automatic access to all workshops in this program.`
        );
      }
    } catch (err) {
      setRegError(
        err.response?.data?.message || 'Failed to complete registration. Please log in or try again.'
      );
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <section id="programs" className="academy-programs trace-hero-section-target" aria-labelledby="academy-programs-title" tabIndex={-1}>
      <div className="academy-section-inner">
        {/* Section Header */}
        <div className="mb-8 sm:mb-12">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 id="academy-programs-title" className="academy-section-title">
              Innovation Programs
            </h2>
            <Link to="/programs" className="academy-button academy-button--solid">
              Explore More Programs <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
          <p className="academy-section-description">
            Directly aligned with Sri Lanka's growing and startup ecosystems.
          </p>
        </div>

        {/* Dynamic Program Cards */}
        <div
          className={`grid grid-cols-1 ${displayPrograms.length === 1
            ? 'max-w-xl mx-auto'
            : displayPrograms.length === 2
              ? 'lg:grid-cols-2'
              : 'md:grid-cols-2 lg:grid-cols-3 max-w-7xl mx-auto'
            } gap-8 items-stretch`}
        >
          {displayPrograms.map((prog, idx) => {
            const progSlug = prog.slug || prog.programId || (idx === 0 ? 'program-01' : 'program-02');
            const isProg1 = isMasterclassProgram(prog) || progSlug === 'program-01';
            const Icon = isProg1 ? Brain : progSlug === 'program-02' ? Rocket : Award;
            const programDuration = isProg1 ? '1 Month' : '3 Months';

            return (
              <div
                key={prog._id || prog.slug || idx}
                className="academy-program__card rounded-2xl border transition-shadow duration-300 hover:shadow-xl flex flex-col overflow-hidden group"
              >
                {/* Top Navy/Blue Gradient Header with Glowing Icon & Cover Image */}
                <ProgramCover image={prog.coverImage} className="p-8 text-white text-center flex flex-col items-center">
                  <div className="w-full flex items-center justify-end text-xs mb-4">
                    <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-xs text-trace-royal-light font-bold">
                      {programDuration}
                    </span>
                  </div>

                  {/* Glowing Icon in Center */}
                  <div className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-md border border-white/25 flex items-center justify-center text-white shadow-inner my-2">
                    <Icon className="w-8 h-8 text-trace-royal-soft" />
                  </div>

                  <h3 className="text-xl sm:text-2xl font-extrabold text-white leading-snug mt-3 max-w-sm">
                    {prog.title}
                  </h3>
                </ProgramCover>

                {/* Content Body */}
                <div className="p-6 sm:p-8 flex-1 flex flex-col gap-6">
                  <div className="flex flex-1 flex-col justify-between gap-6">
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

                  {/* Bottom Footer Bar */}
                  <div className="pt-5 border-t border-trace-line grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Link
                      to={`/programs/${progSlug}#program-activities`}
                      className="academy-button academy-button--outline text-center"
                    >
                      View Curriculum
                    </Link>
                    {prog.enrollmentOpen === false ? (
                      <button type="button" disabled className="academy-button academy-button--closed">
                        <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Registration Closed</span>
                      </button>
                    ) : (
                      <Link
                        to={`/programs/${progSlug}#register`}
                        className="academy-button academy-button--solid"
                      >
                        <span>Enroll Now</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Program Registration Modal */}
      {modalOpen && selectedProgram && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-8 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-trace-copy p-1 rounded-lg"
            >
              ✕
            </button>

            <div className="mb-6">
              <span className="text-[10px] uppercase font-bold tracking-wider text-trace-royal bg-trace-royal-light px-2.5 py-0.5 rounded-full">
                PROGRAM ENROLLMENT
              </span>
              <h3 className="text-xl font-bold text-trace-ink mt-2">
                Join {selectedProgram.title}
              </h3>
              <p className="text-xs text-trace-muted mt-1">
                Enrolling grants you automatic access to all workshops in this program.
              </p>
            </div>

            {regSuccess ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm space-y-4">
                <p className="font-semibold">{regSuccess}</p>
                <Link
                  to="/participant/workshops"
                  className="block w-full py-2.5 rounded-lg bg-trace-iris text-white text-xs font-bold text-center uppercase tracking-wider"
                >
                  Go to My Workshops
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmitEnrollment} className="space-y-4">
                {regError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                    {regError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-trace-copy mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kavindu Senanayake"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-trace-border text-xs focus:ring-1 focus:ring-trace-royal outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-trace-copy mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="kavindu@eng.mrt.ac.lk"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-trace-border text-xs focus:ring-1 focus:ring-trace-royal outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-trace-copy mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+94 77 123 4567"
                      value={formData.phoneNumber}
                      onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-trace-border text-xs focus:ring-1 focus:ring-trace-royal outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-trace-copy mb-1">
                    University / Organization
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. University of Moratuwa / Tech Startup"
                    value={formData.organization}
                    onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-trace-border text-xs focus:ring-1 focus:ring-trace-royal outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={regLoading}
                  className="w-full py-3 rounded-lg bg-trace-iris hover:bg-trace-iris-hover text-white font-bold text-xs uppercase tracking-wider transition-colors disabled:opacity-50"
                >
                  {regLoading ? 'Confirming Enrollment...' : 'Submit Program Enrollment'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
