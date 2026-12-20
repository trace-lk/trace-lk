import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { userService, registrationService } from '../../services/api';
import { toast } from '../../context/ToastContext';
import {
  Download,
  Calendar,
  CheckCircle2,
  TrendingUp,
  Eye,
  X,
  Mail,
  Check,
  Users,
  UserCheck,
  FlaskConical,
  BadgeCheck,
} from 'lucide-react';

export default function AdminDashboard() {
  const [statsData, setStatsData] = useState({
    stats: {
      totalParticipants: 384,
      prog1Registrations: 40,
      prog2Registrations: 28,
      totalWorkshops: 18,
      upcomingWorkshops: 6,
      pendingVisitRequests: 14,
      unreadInquiries: 48,
    },
    recentRegistrations: [],
    upcomingWorkshopList: [],
  });

  const [_loading, setLoading] = useState(true);
  const [_exportOpen, setExportOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState({
    name: 'Kavindu Senanayake',
    track: 'Innovation & Design Thinking Masterclass',
    affiliation: 'University of Moratuwa - Electronic Eng',
    id: null,
  });
  const [evalNotes, setEvalNotes] = useState('');
  const [evalSuccess, setEvalSuccess] = useState('');

  useEffect(() => {
    const fetchAdminStats = async () => {
      try {
        const res = await userService.getAdminStats();
        if (res.success) {
          setStatsData({
            stats: res.stats || {},
            recentRegistrations: res.recentRegistrations || [],
            upcomingWorkshopList: res.upcomingWorkshopList || [],
          });
        }
      } catch (err) {
        console.warn('Failed to load admin stats:', err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchAdminStats();
  }, []);

  const openReviewModal = (name, track, affiliation, id) => {
    setSelectedCandidate({ name, track, affiliation, id });
    setEvalNotes('');
    setEvalSuccess('');
    setModalOpen(true);
  };

  const handleApproveCandidate = async () => {
    if (selectedCandidate.id) {
      try {
        await registrationService.updateStatus(selectedCandidate.id, 'Approved');
      } catch {
        // ignore
      }
    }
    setEvalSuccess(`Candidate ${selectedCandidate.name} successfully approved for TRACE Bay 05!`);
    toast.success(`Candidate ${selectedCandidate.name} successfully approved for TRACE Bay 05!`);
    setTimeout(() => {
      setModalOpen(false);
      setEvalSuccess('');
    }, 1200);
  };

  const handleExportCSV = () => {
    const rows = [
      ['Name', 'Email', 'Program', 'Reference', 'Status', 'Date'],
      ...statsData.recentRegistrations.map((r) => [
        r.fullName,
        r.email,
        r.programTitle,
        r.referenceNumber,
        r.status,
        new Date(r.createdAt).toLocaleDateString(),
      ]),
    ];
    const csvContent =
      'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'trace_sri_lanka_admissions_report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setExportOpen(false);
  };

  const stats = statsData.stats;

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-trace-ink">Dashboard Overview</h2>
          <p className="text-xs sm:text-sm text-trace-copy mt-1">
            Real-time admissions, workshop capacities, and academy operations.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-trace-border hover:bg-trace-surface text-xs font-bold text-trace-copy shadow-xs transition-colors self-start sm:self-auto cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-trace-royal" />
          <span>Export Data</span>
        </button>
      </div>

      {/* 4 KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="p-5 bg-white rounded-2xl border border-trace-line shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <span className="text-xs text-trace-muted font-bold uppercase tracking-wider">
              Total Applicants
            </span>
            <div className="w-8 h-8 rounded-lg bg-trace-iris-tint flex items-center justify-center text-trace-royal">
              <Users className="w-[18px] h-[18px]" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-trace-ink">
              {stats.totalParticipants || 384}
            </span>
            <span className="text-xs text-trace-muted">Candidates</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-emerald-600 font-semibold flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> +24% growth
            </span>
            <span className="text-trace-muted text-[11px]">Admissions Live</span>
          </div>
          <div className="mt-3 w-full h-1.5 bg-trace-iris-light rounded-full overflow-hidden">
            <div className="bg-trace-iris h-full rounded-full" style={{ width: '68%' }}></div>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="p-5 bg-white rounded-2xl border border-trace-line shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <span className="text-xs text-trace-muted font-bold uppercase tracking-wider">
              Program 01 &amp; 02 Cohorts
            </span>
            <div className="w-8 h-8 rounded-lg bg-trace-iris-tint flex items-center justify-center text-trace-royal">
              <UserCheck className="w-[18px] h-[18px]" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-trace-ink">
              {(stats.prog1Registrations || 40) + (stats.prog2Registrations || 28)}
            </span>
            <span className="text-xs text-trace-muted">/ 75 Target Seats</span>
          </div>
          <div className="mt-2 text-[11px] text-trace-copy flex items-center justify-between pt-1">
            <span>Prog 01: <strong className="text-trace-ink">{stats.prog1Registrations || 40}</strong></span>
            <span>Prog 02: <strong className="text-trace-ink">{stats.prog2Registrations || 28}</strong></span>
          </div>
          <div className="mt-3 w-full h-1.5 bg-trace-iris-light rounded-full overflow-hidden">
            <div className="bg-trace-iris h-full rounded-full" style={{ width: '90.6%' }}></div>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="p-5 bg-white rounded-2xl border border-trace-line shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <span className="text-xs text-trace-muted font-bold uppercase tracking-wider">
              Workshops &amp; Maker Labs
            </span>
            <div className="w-8 h-8 rounded-lg bg-trace-iris-tint flex items-center justify-center text-trace-royal">
              <FlaskConical className="w-[18px] h-[18px]" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-trace-ink">
              {stats.totalWorkshops || 18}
            </span>
            <span className="text-xs text-trace-muted">Sessions</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-trace-royal font-semibold">
              {stats.upcomingWorkshops || 4} upcoming sessions
            </span>
            <span className="text-trace-muted text-[11px]">98.4% Attendance</span>
          </div>
          <div className="mt-3 w-full h-1.5 bg-trace-iris-light rounded-full overflow-hidden">
            <div className="bg-trace-iris h-full rounded-full" style={{ width: '85%' }}></div>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="p-5 bg-white rounded-2xl border border-trace-line shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <span className="text-xs text-trace-muted font-bold uppercase tracking-wider">
              Inquiries &amp; Visit Requests
            </span>
            <div className="w-8 h-8 rounded-lg bg-trace-iris-tint flex items-center justify-center text-trace-royal">
              <Mail className="w-[18px] h-[18px]" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-trace-ink">
              {(stats.pendingVisitRequests || 14) + (stats.unreadInquiries || 48)}
            </span>
            <span className="text-xs text-trace-muted">Submissions</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded text-[11px]">
              {stats.pendingVisitRequests || 3} Pending Visits
            </span>
            <span className="text-trace-muted text-[11px]">94% SLA &lt;24h</span>
          </div>
          <div className="mt-3 w-full h-1.5 bg-trace-iris-light rounded-full overflow-hidden">
            <div className="bg-trace-iris h-full rounded-full" style={{ width: '94%' }}></div>
          </div>
        </div>
      </div>

      {/* Main Operations Grid: 12 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (8 cols): Cohorts Table & Admissions Queue */}
        <div className="lg:col-span-8 space-y-8">
          {/* Active Cohorts */}
          <div className="bg-white rounded-2xl border border-trace-line p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-trace-line gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-trace-iris"></span>
                  <h3 className="text-lg font-bold text-trace-ink">
                    Active Academic &amp; Incubation Cohorts
                  </h3>
                </div>
                <p className="text-xs text-trace-copy mt-0.5">
                  Current running curricula with syllabus tracking and student capacity metrics
                </p>
              </div>
              <Link
                to="programs"
                className="text-xs font-bold text-trace-royal hover:underline"
              >
                Manage Programs
              </Link>
            </div>

            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-trace-iris-tint text-trace-copy font-bold uppercase tracking-wider">
                    <th className="py-3 px-3 rounded-l-lg">Program Details</th>
                    <th className="py-3 px-3">Cohort</th>
                    <th className="py-3 px-3">Duration</th>
                    <th className="py-3 px-3">Capacity</th>
                    <th className="py-3 px-3">Lifecycle Status</th>
                    <th className="py-3 px-3 rounded-r-lg text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-trace-iris-tint text-trace-ink">
                  <tr className="hover:bg-trace-iris-tint">
                    <td className="py-3 px-3 font-bold">
                      <div>Innovation &amp; Design Thinking Masterclass</div>
                      <span className="text-[11px] text-trace-muted font-normal">
                        Lead: TRACE Studio Mentors
                      </span>
                    </td>
                    <td className="py-3 px-3 font-semibold">Cohort 12</td>
                    <td className="py-3 px-3 text-trace-copy">1 Month</td>
                    <td className="py-3 px-3 font-bold text-trace-royal">40/45 Seats</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-[11px]">
                        In Progress
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <Link
                        to="programs"
                        className="px-2.5 py-1 rounded bg-trace-iris-light text-trace-royal hover:bg-trace-iris-light font-semibold"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>

                  <tr className="hover:bg-trace-iris-tint">
                    <td className="py-3 px-3 font-bold">
                      <div>Pre-Incubation Program on Startup Innovation</div>
                      <span className="text-[11px] text-trace-muted font-normal">
                        Seed Stage Pipeline • National Cohort
                      </span>
                    </td>
                    <td className="py-3 px-3 font-semibold">Cohort 08</td>
                    <td className="py-3 px-3 text-trace-copy">3 Months</td>
                    <td className="py-3 px-3 font-bold text-trace-royal">28/30 Seats</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full bg-trace-iris-light text-trace-royal font-semibold text-[11px]">
                        Active (M2)
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <Link
                        to="programs"
                        className="px-2.5 py-1 rounded bg-trace-iris-light text-trace-royal hover:bg-trace-iris-light font-semibold"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Admissions Queue */}
          <div className="bg-white rounded-2xl border border-trace-line p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-trace-line gap-2">
              <div>
                <h3 className="text-lg font-bold text-trace-ink">Admissions &amp; Expressions Queue</h3>
                <p className="text-xs text-trace-copy">
                  Review candidate applications for program registration and workshop access
                </p>
              </div>
              <Link
                to="registrations"
                className="text-xs font-bold text-trace-royal hover:underline"
              >
                View All Registrations
              </Link>
            </div>

            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-trace-iris-tint text-trace-copy font-bold uppercase tracking-wider">
                    <th className="py-3 px-3 rounded-l-lg">Candidate</th>
                    <th className="py-3 px-3">Program Track</th>
                    <th className="py-3 px-3">Reference</th>
                    <th className="py-3 px-3">Admission State</th>
                    <th className="py-3 px-3 rounded-r-lg text-right">Review Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-trace-iris-tint">
                  {statsData.recentRegistrations?.map((cand, idx) => (
                    <tr key={cand._id || idx} className="hover:bg-trace-iris-tint">
                      <td className="py-3 px-3 font-bold text-trace-ink">
                        <div>{cand.fullName}</div>
                        <span className="text-[11px] text-trace-muted font-normal">{cand.email}</span>
                      </td>
                      <td className="py-3 px-3 font-medium text-trace-ink">
                        {cand.programTitle}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-trace-muted">
                        {cand.referenceNumber}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            cand.status === 'Approved' || cand.status === 'Active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {cand.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() =>
                            openReviewModal(
                              cand.fullName,
                              cand.programTitle,
                              cand.organization || 'Independent Researcher',
                              cand._id
                            )
                          }
                          className="p-1.5 rounded-lg text-trace-royal hover:bg-trace-iris-light transition-colors"
                          title="Evaluate Candidate"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Workshops Agenda & Fast Actions */}
        <div className="lg:col-span-4 space-y-8">
          {/* Upcoming Workshop Agenda */}
          <div className="bg-white rounded-2xl border border-trace-line p-6 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-trace-line mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-trace-royal" />
                <h3 className="text-base font-bold text-trace-ink">Campus Workshop Agenda</h3>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-trace-iris-light text-trace-royal px-2 py-0.5 rounded">
                Bay 05
              </span>
            </div>

            <div className="space-y-3">
              {statsData.upcomingWorkshopList && statsData.upcomingWorkshopList.length > 0 ? (
                statsData.upcomingWorkshopList.map((w, idx) => (
                  <div
                    key={w._id || idx}
                    className="p-3 rounded-xl bg-trace-iris-tint border border-trace-line space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-trace-royal">{w.date}</span>
                      <span className="text-trace-muted">{w.startTime}</span>
                    </div>
                    <h4 className="text-xs font-bold text-trace-ink leading-snug">{w.title}</h4>
                    <div className="flex items-center justify-between text-[11px] text-trace-muted pt-1">
                      <span>{w.speakerName}</span>
                      <span className="font-semibold text-emerald-700">{w.status}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 rounded-xl bg-trace-iris-tint border border-dashed border-trace-border text-center text-xs text-trace-muted">
                  No upcoming workshops scheduled in database.
                </div>
              )}
            </div>

            <Link
              to="workshops"
              className="mt-4 w-full py-2.5 rounded-lg bg-trace-iris-tint hover:bg-trace-iris-light text-trace-royal text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>+ Schedule Workshop Session</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Interactive Quick Review Modal from Stitch */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 sm:p-7 space-y-4">
            <div className="flex items-center justify-between border-b border-trace-line pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-trace-iris-light text-trace-royal flex items-center justify-center">
                  <BadgeCheck className="w-[18px] h-[18px]" />
                </div>
                <h3 className="text-base font-bold text-trace-ink">
                  Candidate Dossier Evaluation
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-trace-muted hover:bg-trace-iris-tint"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {evalSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4" />
                <span>{evalSuccess}</span>
              </div>
            )}

            <div className="p-3.5 bg-trace-iris-tint rounded-xl space-y-1.5 text-xs text-trace-ink">
              <div className="flex justify-between">
                <span className="text-trace-muted">Candidate:</span>
                <span className="font-bold">{selectedCandidate.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-trace-muted">Target Track:</span>
                <span className="font-bold text-trace-royal">{selectedCandidate.track}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-trace-muted">Background:</span>
                <span className="font-medium">{selectedCandidate.affiliation}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-trace-ink mb-1.5">
                Evaluation Notes / Screening Decision:
              </label>
              <textarea
                rows={3}
                value={evalNotes}
                onChange={(e) => setEvalNotes(e.target.value)}
                placeholder="Enter feedback for admissions committee or rationale for approval..."
                className="w-full p-2.5 rounded-lg border border-trace-border text-xs outline-none focus:border-trace-royal"
              ></textarea>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-trace-line">
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-trace-surface hover:bg-trace-line text-xs font-bold text-trace-ink"
              >
                Postpone
              </button>
              <button
                onClick={handleApproveCandidate}
                className="px-4 py-2 rounded-lg bg-trace-iris hover:bg-trace-iris-hover text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Endorse &amp; Shortlist</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

