import React, { useState, useEffect, useMemo } from 'react';
import { facilitatorService } from '../services/api';
import { formatImageUrl, handleImageError } from '../utils/imageUrl';
import {
  Search,
  BadgeCheck,
  Linkedin,
  ArrowUpRight,
  Users,
  X,
} from 'lucide-react';

const getInitials = (name = '') =>
  String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'FA';

export default function FacilitatorsPage() {
  const [facilitators, setFacilitators] = useState(() => {
    try {
      const cached = localStorage.getItem('trace_cached_facilitators');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(() => {
    try {
      return !localStorage.getItem('trace_cached_facilitators');
    } catch {
      return true;
    }
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFacilitator, setActiveFacilitator] = useState(null);

  useEffect(() => {
    const fetchFacilitators = async () => {
      try {
        const res = await facilitatorService.getFacilitators();
        if (res.success && Array.isArray(res.data)) {
          setFacilitators(res.data);
          try {
            localStorage.setItem('trace_cached_facilitators', JSON.stringify(res.data));
          } catch {
            // ignore storage errors
          }
        }
      } catch (err) {
        console.warn('Failed to fetch facilitators:', err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchFacilitators();
  }, []);

  const filteredFacilitators = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return facilitators;
    return facilitators.filter((f) => {
      const expertiseMatch = Array.isArray(f.expertise)
        ? f.expertise.some((tag) => tag.toLowerCase().includes(q))
        : false;

      return (
        f.name?.toLowerCase().includes(q) ||
        f.designation?.toLowerCase().includes(q) ||
        f.bio?.toLowerCase().includes(q) ||
        expertiseMatch
      );
    });
  }, [facilitators, searchQuery]);

  return (
    <div className="min-h-screen flex flex-col bg-trace-surface">

      {/* Clean White Header + Search Bar */}
      <section className="bg-white border-b border-trace-line/80 pt-10 pb-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="max-w-2xl">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-trace-ink tracking-tight">
                Meet Our Facilitators
              </h1>

              <p className="text-sm sm:text-base text-trace-copy mt-2.5 leading-relaxed">
                Industry practitioners, startup founders, and technical architects guiding innovators from
                idea to sustainable business.
              </p>
            </div>

            <div className="relative w-full md:w-72 shrink-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search mentors or topics..."
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-trace-surface border border-trace-line text-xs sm:text-sm text-trace-copy placeholder:text-slate-400 focus:bg-white focus:border-trace-royal focus:ring-2 focus:ring-trace-royal/15 outline-none transition-all"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Grid */}
      <main className="flex-1 py-10 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="rounded-2xl bg-white border border-trace-line p-5 animate-pulse space-y-4"
                >
                  <div className="w-full h-64 rounded-xl bg-trace-line" />
                  <div className="space-y-2">
                    <div className="h-4 bg-trace-line rounded w-1/2" />
                    <div className="h-3 bg-trace-surface rounded w-2/3" />
                  </div>
                  <div className="space-y-2">
                    <div className="h-3 bg-trace-surface rounded w-full" />
                    <div className="h-3 bg-trace-surface rounded w-5/6" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredFacilitators.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredFacilitators.map((fac) => {
                const expertiseTags = Array.isArray(fac.expertise) ? fac.expertise.filter(Boolean) : [];
                return (
                  <article
                    key={fac._id || fac.id}
                    className="rounded-2xl bg-white border border-trace-line p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Large Portrait Photo Box */}
                      <div className="w-full h-64 sm:h-72 rounded-xl overflow-hidden bg-trace-surface border border-trace-line mb-4 flex items-center justify-center">
                        {fac.avatar ? (
                          <img
                            src={formatImageUrl(fac.avatar)}
                            alt={fac.name}
                            className="w-full h-full object-cover object-top"
                            onError={handleImageError}
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-trace-ink to-trace-royal-dark text-white flex items-center justify-center font-extrabold text-3xl tracking-wider">
                            {getInitials(fac.name)}
                          </div>
                        )}
                      </div>

                      {/* Name & Designation */}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h2 className="text-base sm:text-lg font-extrabold text-trace-ink truncate">
                            {fac.name}
                          </h2>
                          {fac.verified !== false && (
                            <BadgeCheck className="w-4 h-4 text-trace-iris-hover shrink-0" />
                          )}
                        </div>
                        {fac.designation && (
                          <p className="text-xs sm:text-[13px] text-trace-muted font-medium mt-0.5 leading-snug">
                            {fac.designation}
                          </p>
                        )}
                      </div>

                      {/* Bio */}
                      {fac.bio && (
                        <p className="text-xs sm:text-[13px] text-trace-copy leading-relaxed line-clamp-3 mt-3">
                          {fac.bio}
                        </p>
                      )}

                      {/* Expertise Tags */}
                      {expertiseTags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-4">
                          {expertiseTags.slice(0, 4).map((tag, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-1 rounded-full bg-trace-iris-light/80 text-trace-royal text-[11px] font-semibold"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Footer Row */}
                    <div className="mt-5 pt-3.5 border-t border-trace-line flex items-center justify-end gap-1.5">
                      {fac.linkedinUrl && (
                        <a
                          href={fac.linkedinUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`${fac.name} LinkedIn`}
                          className="w-8 h-8 rounded-lg border border-trace-line bg-trace-surface hover:bg-trace-iris-light hover:border-trace-royal/30 text-trace-copy hover:text-trace-royal flex items-center justify-center transition-colors"
                        >
                          <Linkedin className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveFacilitator(fac)}
                        aria-label={`View ${fac.name} profile`}
                        className="w-8 h-8 rounded-lg border border-trace-line bg-trace-surface hover:bg-trace-iris hover:border-trace-royal text-trace-copy hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-trace-line p-12 text-center max-w-xl mx-auto shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-trace-iris-light text-trace-royal flex items-center justify-center mx-auto mb-4">
                <Users className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-extrabold text-trace-ink">
                {searchQuery
                  ? 'No matching facilitators found'
                  : 'Facilitators directory coming soon'}
              </h3>
              <p className="text-xs sm:text-sm text-trace-muted mt-1.5 leading-relaxed">
                {searchQuery
                  ? 'Try clearing your search filter.'
                  : 'Our academy mentors and facilitators will appear here once added by the admin team.'}
              </p>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="mt-4 px-5 py-2 rounded-xl bg-trace-iris hover:bg-trace-iris-hover text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Clear Search
                </button>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Quick Profile Detail Modal */}
      {activeFacilitator && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveFacilitator(null)}
        >
          <div
            className="bg-white rounded-2xl border border-trace-line max-w-lg w-full p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-trace-ink text-white flex items-center justify-center font-bold text-xl shrink-0 overflow-hidden border border-trace-line">
                  {activeFacilitator.avatar ? (
                    <img
                      src={formatImageUrl(activeFacilitator.avatar)}
                      alt={activeFacilitator.name}
                      className="w-full h-full object-cover object-top"
                      onError={handleImageError}
                    />
                  ) : (
                    <span>{getInitials(activeFacilitator.name)}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-lg font-extrabold text-trace-ink truncate">
                      {activeFacilitator.name}
                    </h3>
                    {activeFacilitator.verified !== false && (
                      <BadgeCheck className="w-4 h-4 text-trace-iris-hover shrink-0" />
                    )}
                  </div>
                  {activeFacilitator.designation && (
                    <p className="text-xs text-trace-copy font-medium mt-0.5">
                      {activeFacilitator.designation}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveFacilitator(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-trace-copy hover:bg-trace-surface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeFacilitator.bio && (
              <p className="text-sm text-trace-copy leading-relaxed whitespace-pre-line">
                {activeFacilitator.bio}
              </p>
            )}

            {Array.isArray(activeFacilitator.expertise) && activeFacilitator.expertise.length > 0 && (
              <div>
                <span className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                  Areas of Expertise
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activeFacilitator.expertise.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-full bg-trace-iris-light text-trace-royal text-xs font-semibold"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {activeFacilitator.linkedinUrl && (
              <div className="pt-4 border-t border-trace-line flex items-center justify-end">
                <a
                  href={activeFacilitator.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-trace-iris hover:bg-trace-iris-hover text-white text-xs font-bold transition-colors"
                >
                  <Linkedin className="w-3.5 h-3.5" />
                  <span>LinkedIn Profile</span>
                </a>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

