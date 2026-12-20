import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  workshopService,
  getWorkshopFacilitators,
} from '../services/api';
import { toast } from '../context/ToastContext';
import { formatImageUrl, handleImageError } from '../utils/imageUrl';
import {
  Calendar,
  Clock,
  MapPin,
  User,
  Video,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  BookOpen,
  Info,
  ShieldCheck,
  Mail,
  Phone,
  Link2,
  Share2,
  Users,
  Check,
  GraduationCap,
} from 'lucide-react';

export default function WorkshopDetailPage() {
  const { programSlug, workshopSlug } = useParams();

  const [workshop, setWorkshop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [coverError, setCoverError] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const fetchWorkshop = async () => {
      setLoading(true);
      setError('');
      setCoverError(false);
      try {
        const res = await workshopService.getWorkshopBySlug(workshopSlug);
        if (res.success && res.data) {
          setWorkshop(res.data);
        } else {
          setError('Workshop not found');
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load workshop details');
      } finally {
        setLoading(false);
      }
    };

    fetchWorkshop();
  }, [workshopSlug]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      toast.success('Workshop link copied');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error('Unable to copy link');
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: workshop?.title || 'TRACE Workshop',
          text: workshop?.description || '',
          url: window.location.href,
        });
        return;
      } catch {
        // Ignore abort and fall back to clipboard
      }
    }
    handleCopyLink();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-trace-surface">
                <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-trace-royal border-t-transparent rounded-full animate-spin" />
            <span className="text-sm font-semibold text-trace-copy">Loading Workshop...</span>
          </div>
        </div>
              </div>
    );
  }

  if (error || !workshop) {
    return (
      <div className="min-h-screen flex flex-col bg-trace-surface">
                <div className="flex-1 flex items-center justify-center p-6 text-center">
          <div className="max-w-md bg-white p-8 rounded-2xl border border-trace-line shadow-sm">
            <AlertCircle className="w-12 h-12 text-[#ba1a1a] mx-auto mb-3" />
            <h2 className="text-2xl font-bold text-trace-ink">Workshop Not Found</h2>
            <p className="text-sm text-trace-copy mt-2 mb-6">
              The requested workshop could not be located in this program.
            </p>
            <Link
              to={`/programs/${programSlug || 'program-01'}`}
              className="inline-block px-6 py-2.5 rounded-xl bg-trace-iris text-white font-bold text-sm"
            >
              Back to Program
            </Link>
          </div>
        </div>
              </div>
    );
  }

  const isOnline = workshop.isOnline;
  const isCompleted = workshop.status === 'Completed';
  const hasCover = Boolean(workshop.coverImage) && !coverError;
  const formattedTime =
    workshop.startTime || workshop.endTime
      ? [workshop.startTime, workshop.endTime].filter(Boolean).join(' – ')
      : 'To Be Announced';
  const locationLabel = isOnline
    ? 'Online Google Meet'
    : workshop.venue || 'TRACE Expert City, Bay 07';

  const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    workshop.title || 'TRACE Workshop'
  )}&details=${encodeURIComponent(
    workshop.description || ''
  )}&location=${encodeURIComponent(locationLabel)}`;

  const topics = Array.isArray(workshop.topicsCovered) ? workshop.topicsCovered.filter(Boolean) : [];
  const outcomes = Array.isArray(workshop.learningOutcomes)
    ? workshop.learningOutcomes.filter(Boolean)
    : [];

  const facilitatorsList = getWorkshopFacilitators(workshop);

  return (
    <div className="min-h-screen flex flex-col bg-trace-surface">
      
      <main className="flex-1 py-6 sm:py-9">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          {/* Compact Breadcrumb */}
          <nav className="flex flex-wrap items-center gap-2 mb-5 text-xs text-trace-muted">
            <Link to="/" className="hover:text-trace-royal transition-colors">
              Home
            </Link>
            <span>/</span>
            <Link to="/workshops" className="hover:text-trace-royal transition-colors">
              Workshops
            </Link>
            {programSlug && (
              <>
                <span>/</span>
                <Link
                  to={`/programs/${programSlug}`}
                  className="hover:text-trace-royal transition-colors truncate max-w-[180px]"
                >
                  {workshop.programTitle || 'Program'}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="font-semibold text-trace-ink truncate max-w-[260px] sm:max-w-md">
              {workshop.title}
            </span>
          </nav>

          {/* MAIN COMPACT LAYOUT: Left Poster Box (5 cols) + Right Details Stack (7 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: Larger Blue Showcase / Cover Box + Compact Meta Card */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
              {/* Larger Blue Showcase Box */}
              <div className="rounded-2xl bg-white border border-trace-line p-3 shadow-sm">
                <div className="relative rounded-xl overflow-hidden bg-gradient-to-br from-trace-ink via-trace-ink to-trace-royal-dark min-h-[430px] sm:min-h-[480px] lg:min-h-[520px] flex items-center justify-center group">
                  {/* Subtle Diagonal Accent Sheen */}
                  <div
                    className="absolute inset-0 pointer-events-none opacity-25"
                    style={{
                      backgroundImage:
                        'linear-gradient(125deg, transparent 35%, rgba(56, 189, 248, 0.28) 50%, transparent 65%)',
                    }}
                  />

                  {hasCover ? (
                    <img
                      src={formatImageUrl(workshop.coverImage)}
                      alt={workshop.title}
                      loading="eager"
                      decoding="async"
                      className="relative z-10 w-full h-full max-h-[580px] object-contain"
                      onError={() => setCoverError(true)}
                    />
                  ) : (
                    /* Clean Built-in Poster View when no cover image is uploaded */
                    <div className="relative z-10 w-full h-full min-h-[430px] sm:min-h-[480px] lg:min-h-[520px] p-6 sm:p-7 flex flex-col justify-between text-white">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-trace-iris-soft">
                          TECH WORKSHOP
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-white/90 backdrop-blur-xs">
                          {isOnline ? 'Virtual' : 'Bay 07'}
                        </span>
                      </div>

                      <div className="my-auto py-8 space-y-3">
                        <h2 className="text-2xl sm:text-[26px] font-extrabold leading-tight tracking-tight text-white">
                          {workshop.title}
                        </h2>
                        {workshop.description && (
                          <p className="text-xs sm:text-sm text-trace-iris-light/80 line-clamp-3 leading-relaxed">
                            {workshop.description}
                          </p>
                        )}
                      </div>

                      <div className="pt-4 border-t border-white/10 grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-trace-iris-soft/80">
                            Date
                          </span>
                          <span className="font-bold text-white mt-0.5 block truncate">
                            {workshop.date || 'To Be Announced'}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-trace-iris-soft/80">
                            Location
                          </span>
                          <span className="font-bold text-white mt-0.5 block truncate">
                            {isOnline ? 'Google Meet' : 'TRACE Expert City'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Compact Capacity, Inquiries & Share Card */}
              <div className="rounded-2xl bg-white border border-trace-line p-4 sm:p-5 shadow-sm space-y-4">
                {/* Seats Strip */}
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50/90 border border-emerald-200/70">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald-900">
                    <Users className="w-4 h-4 text-emerald-700" />
                    <span>{workshop.capacity ? `${workshop.capacity} Seats Total` : 'Open Capacity'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>{workshop.status || 'Upcoming'}</span>
                  </span>
                </div>

                {/* Inquiries */}
                <div className="space-y-2 pt-1">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Inquiries &amp; Desk Assistance
                  </span>
                  <div className="space-y-1.5 text-xs text-trace-copy">
                    <a
                      href="mailto:projects@trace.lk"
                      className="flex items-center gap-2 hover:text-trace-royal font-medium transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>projects@trace.lk</span>
                    </a>
                    <a
                      href="tel:0701810494"
                      className="flex items-center gap-2 hover:text-trace-royal font-medium transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>070 181 0494</span>
                    </a>
                  </div>
                </div>

                {/* Share / Save Actions */}
                <div className="pt-3 border-t border-trace-line">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                    Share or Save
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <a
                      href={googleCalendarUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-trace-line bg-trace-surface hover:bg-trace-surface text-[11px] font-semibold text-trace-copy transition-colors"
                    >
                      <Calendar className="w-3.5 h-3.5 text-trace-royal shrink-0" />
                      <span>Google</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleNativeShare}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-trace-line bg-trace-surface hover:bg-trace-surface text-[11px] font-semibold text-trace-copy transition-colors cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5 text-trace-royal shrink-0" />
                      <span>Share</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-trace-line bg-trace-surface hover:bg-trace-surface text-[11px] font-semibold text-trace-copy transition-colors cursor-pointer"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="text-emerald-700">Copied</span>
                        </>
                      ) : (
                        <>
                          <Link2 className="w-3.5 h-3.5 text-trace-royal shrink-0" />
                          <span>Link</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Focused Workshop Info Stack */}
            <div className="lg:col-span-7 space-y-4 sm:space-y-5">
              {/* 1. Header Card + Clean 4-Item Info Strip */}
              <div className="rounded-2xl bg-white border border-trace-line p-6 sm:p-7 shadow-sm">
                {/* Badges Row */}
                <div className="flex flex-wrap items-center gap-2 mb-3.5">
                  <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-trace-iris-light text-trace-royal border border-trace-iris-light/70">
                    {workshop.programTitle || 'TRACE Innovation Track'}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
                      workshop.status === 'Ongoing'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : workshop.status === 'Completed'
                        ? 'bg-trace-surface text-trace-copy border-trace-line'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        workshop.status === 'Ongoing'
                          ? 'bg-amber-500'
                          : workshop.status === 'Completed'
                          ? 'bg-slate-400'
                          : 'bg-emerald-500'
                      }`}
                    />
                    <span>{workshop.status || 'Upcoming'}</span>
                  </span>

                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold bg-trace-surface text-trace-copy border border-trace-line">
                    {isOnline ? (
                      <>
                        <Video className="w-3 h-3 text-trace-royal" />
                        <span>Online Virtual</span>
                      </>
                    ) : (
                      <>
                        <MapPin className="w-3 h-3 text-trace-royal" />
                        <span>In-Person • Bay 07</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Title */}
                <h1 className="text-2xl sm:text-3xl font-extrabold text-trace-ink leading-tight tracking-tight">
                  {workshop.title}
                </h1>

                {/* Description */}
                {workshop.description && (
                  <p className="text-sm text-trace-copy mt-3 leading-relaxed whitespace-pre-line">
                    {workshop.description}
                  </p>
                )}

                {/* Compact Info Grid (Full-width Facilitators Row + 3-Col Schedule Strip) */}
                <div className="mt-6 pt-5 border-t border-trace-line space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-trace-surface border border-trace-line/80 text-trace-copy flex items-center justify-center shrink-0">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-trace-ink leading-snug">
                          {workshop.date || 'Date TBA'}
                        </span>
                        <span className="block text-[11px] text-trace-muted">Session Date</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-trace-surface border border-trace-line/80 text-trace-copy flex items-center justify-center shrink-0">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-trace-ink leading-snug">
                          {formattedTime}
                        </span>
                        <span className="block text-[11px] text-trace-muted">GMT+5:30</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-trace-surface border border-trace-line/80 text-trace-copy flex items-center justify-center shrink-0">
                        {isOnline ? <Video className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-trace-ink leading-snug">
                          {isOnline ? 'Google Meet' : 'TRACE City'}
                        </span>
                        <span className="block text-[11px] text-trace-muted leading-snug">
                          {isOnline ? 'Virtual Session' : workshop.venue || 'Bay 07, Colombo'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Full-Width Aligned Facilitators Row */}
                  <div className="pt-4 border-t border-trace-line flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-trace-surface border border-trace-line/80 text-trace-copy flex items-center justify-center shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[11px] font-medium text-trace-muted mb-1">
                        {facilitatorsList.length > 1 ? 'Facilitators' : 'Facilitator'}
                      </span>
                      <div className="space-y-1">
                        {facilitatorsList.length > 0 ? (
                          facilitatorsList.map((fac, idx) => (
                            <span
                              key={idx}
                              className="block text-xs sm:text-[13px] font-bold text-trace-ink leading-snug"
                            >
                              {fac.name}
                            </span>
                          ))
                        ) : (
                          <span className="block text-xs sm:text-[13px] font-bold text-trace-ink leading-snug">
                            TRACE Mentor
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Sleek Open Access Strip + CTA */}
              <div className="rounded-2xl bg-white border border-trace-line p-4 sm:p-5 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-trace-ink">Open Community Access</h3>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                          Complimentary
                        </span>
                      </div>
                      <p className="text-xs text-trace-muted mt-0.5 leading-relaxed">
                        No prior academy registration required. Anyone interested can attend directly.
                      </p>
                    </div>
                  </div>

                  {isCompleted ? (
                    <span className="px-4 py-2.5 rounded-xl bg-trace-surface text-trace-copy font-bold text-xs self-start sm:self-auto shrink-0">
                      Session Completed
                    </span>
                  ) : isOnline ? (
                    workshop.meetingLink ? (
                      <a
                        href={workshop.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-trace-iris hover:bg-trace-iris-hover text-white font-bold text-xs shadow-sm transition-all self-start sm:self-auto shrink-0"
                      >
                        <Video className="w-4 h-4" />
                        <span>Join Online Workshop</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="px-4 py-2.5 rounded-xl bg-trace-iris-light text-trace-royal font-bold text-xs self-start sm:self-auto shrink-0">
                        Link Opens Before Session
                      </span>
                    )
                  ) : (
                    <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-trace-iris text-white font-bold text-xs shadow-sm self-start sm:self-auto shrink-0">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Join In-Person Workshop</span>
                    </span>
                  )}
                </div>

                {workshop.additionalInstructions && (
                  <div className="mt-3.5 pt-3 border-t border-trace-line flex items-start gap-2 text-xs text-trace-copy">
                    <Info className="w-3.5 h-3.5 text-trace-royal shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-trace-ink">Note:</strong> {workshop.additionalInstructions}
                    </span>
                  </div>
                )}
              </div>

              {/* 3. Facilitators Stack */}
              {facilitatorsList.length > 0 && (
                <div className="rounded-2xl bg-white border border-trace-line shadow-sm divide-y divide-slate-100">
                  {facilitatorsList.map((fac, idx) => (
                    <div key={`${fac.name}-${idx}`} className="p-4 sm:p-5 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-trace-ink text-white flex items-center justify-center font-bold text-base shrink-0 overflow-hidden border border-trace-line">
                        {fac.avatar ? (
                          <img
                            key={fac.avatar}
                            src={formatImageUrl(fac.avatar)}
                            alt={fac.name}
                            className="w-full h-full object-cover object-top rounded-full"
                            onError={handleImageError}
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <User className="w-6 h-6" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-trace-ink">{fac.name}</h3>
                          {fac.role && (
                            <span className="px-2 py-0.5 rounded-md bg-trace-surface border border-trace-line text-[10px] font-bold text-trace-copy">
                              {fac.role}
                            </span>
                          )}
                        </div>
                        {fac.designation && (
                          <p className="text-xs text-trace-muted mt-0.5 leading-relaxed">
                            {fac.designation}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 4. Compact Two-Column Topics & Learning Outcomes Card */}
              {(topics.length > 0 || outcomes.length > 0) && (
                <div className="rounded-2xl bg-white border border-trace-line p-6 shadow-sm">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {topics.length > 0 && (
                      <div>
                        <h3 className="text-sm font-bold text-trace-ink mb-3.5 flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-trace-royal" />
                          <span>Topics Covered</span>
                        </h3>
                        <div className="space-y-2.5">
                          {topics.map((topic, i) => (
                            <div
                              key={i}
                              className="px-3.5 py-2.5 rounded-xl bg-trace-surface border border-trace-line/80 text-xs font-semibold text-trace-ink flex items-center gap-2.5"
                            >
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span>{topic}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {outcomes.length > 0 && (
                      <div>
                        <h3 className="text-sm font-bold text-trace-ink mb-3.5 flex items-center gap-2">
                          <GraduationCap className="w-4 h-4 text-trace-royal" />
                          <span>Key Learning Outcomes</span>
                        </h3>
                        <ul className="space-y-3 text-xs text-trace-copy leading-relaxed">
                          {outcomes.map((outcome, i) => (
                            <li key={i} className="flex items-start gap-2.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-trace-iris mt-1.5 shrink-0" />
                              <span>{outcome}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

          </div>
  );
}
