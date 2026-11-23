import React, { useState } from 'react';
import {
  Lock,
  Unlock,
  ShieldAlert,
  CheckCircle2,
  Clock,
  Layers,
  Code2,
  Sparkles,
  AlertCircle,
  RefreshCw,
  ArrowLeft,
  Send,
  TrendingUp,
} from 'lucide-react';
import {
  FeedbackCategory,
  FeedbackRecord,
  FeedbackStatus,
  RecommendedFixAction,
} from '../types';
import {
  AdminDashboardData,
  adminPublishImprovement,
  adminUpdateFeedbackStatus,
  fetchAdminDashboard,
} from '../services/feedbackService';
import { playSuccessChime, playTapSound, playWaterDropSound } from '../utils/audio';

const ALL_CATEGORIES: FeedbackCategory[] = [
  'Photo and camera problems',
  'Saving problems',
  'Search problems',
  'Navigation problems',
  'Accessibility problems',
  'Performance problems',
  'Feature requests',
  'Other problems',
];

const ALL_STATUSES: FeedbackStatus[] = [
  'New',
  'Analysing',
  'Fix proposed',
  'Testing',
  'Resolved',
];

interface AdminFeedbackDashboardProps {
  onBack: () => void;
}

export const AdminFeedbackDashboard: React.FC<AdminFeedbackDashboardProps> = ({
  onBack,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [verifiedPin, setVerifiedPin] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | FeedbackCategory>('ALL');
  const [selectedReport, setSelectedReport] = useState<FeedbackRecord | null>(null);
  const [devNotesDraft, setDevNotesDraft] = useState('');
  const [statusDraft, setStatusDraft] = useState<FeedbackStatus>('Analysing');
  const [isSavingReport, setIsSavingReport] = useState(false);

  // Safe approved improvement publisher state
  const [impTitle, setImpTitle] = useState('');
  const [impMessage, setImpMessage] = useState('');
  const [impAction, setImpAction] = useState<RecommendedFixAction>('NONE');
  const [adminToast, setAdminToast] = useState<string | null>(null);

  const loadDashboard = async (pinToUse: string) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const data = await fetchAdminDashboard(pinToUse);
      setDashboard(data);
      setVerifiedPin(pinToUse);
    } catch (err: any) {
      setAuthError(err?.message || 'Incorrect administrator PIN.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    playTapSound();
    await loadDashboard(pinInput.trim());
  };

  const handleOpenReport = (report: FeedbackRecord) => {
    playTapSound();
    setSelectedReport(report);
    setStatusDraft(report.status);
    setDevNotesDraft(report.devNotes || '');
  };

  const handleSaveReportUpdate = async () => {
    if (!selectedReport || !verifiedPin) return;
    setIsSavingReport(true);
    try {
      const updated = await adminUpdateFeedbackStatus(
        verifiedPin,
        selectedReport.id,
        statusDraft,
        devNotesDraft
      );
      playSuccessChime();
      setSelectedReport(updated);
      await loadDashboard(verifiedPin);
      setAdminToast(`Updated report status to "${statusDraft}".`);
      setTimeout(() => setAdminToast(null), 3000);
    } catch (err: any) {
      setAdminToast(err?.message || 'Failed to update report.');
    } finally {
      setIsSavingReport(false);
    }
  };

  const handlePublishImprovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedPin || !impTitle.trim() || !impMessage.trim()) return;
    try {
      await adminPublishImprovement(verifiedPin, impTitle.trim(), impMessage.trim(), impAction);
      playSuccessChime();
      setImpTitle('');
      setImpMessage('');
      setImpAction('NONE');
      await loadDashboard(verifiedPin);
      setAdminToast('Approved tip published for Findly users.');
      setTimeout(() => setAdminToast(null), 3000);
    } catch (err: any) {
      setAdminToast(err?.message || 'Could not publish improvement.');
    }
  };

  if (!verifiedPin || !dashboard) {
    return (
      <div className="space-y-5 pb-28 animate-in fade-in duration-300">
        <button
          type="button"
          onClick={() => {
            playTapSound();
            onBack();
          }}
          className="px-4 py-2 rounded-2xl liquid-glass text-[#293B59] text-xs font-extrabold flex items-center gap-2 border border-white/90 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Help Us Improve Findly</span>
        </button>

        <div className="max-w-md mx-auto rounded-3xl liquid-glass-elevated border-2 border-white/95 p-6 sm:p-8 shadow-xl text-center space-y-4">
          <div className="w-16 h-16 rounded-3xl liquid-glass-chrome text-white flex items-center justify-center mx-auto shadow-lg">
            <Lock className="w-8 h-8 text-[#83CFFF]" />
          </div>

          <div>
            <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-[#DCE5F2] text-[#293B59]">
              ADMINISTRATOR ONLY
            </span>
            <h2 className="text-xl font-black text-[#172439] mt-2">
              Developer Feedback &amp; Improvement Portal
            </h2>
            <p className="text-xs text-[#475D7D] mt-1 leading-relaxed">
              Private user feedback, clustered bug reports, and AI-suggested fixes are protected here for the development team (Default Dev PIN: <strong className="text-[#172439]">2026</strong>).
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-3 pt-2">
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Enter Admin PIN (2026)"
              className="w-48 mx-auto block text-center text-xl font-black tracking-widest py-3 px-4 rounded-2xl bg-white border-2 border-[#DCE5F2] text-[#172439] focus:border-[#83CFFF] outline-none shadow-inner"
            />
            {authError && (
              <p className="text-xs font-bold text-[#293B59] flex items-center justify-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-[#647DAB]" />
                <span>{authError}</span>
              </p>
            )}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-5 rounded-2xl liquid-glass-chrome text-white text-sm font-black shadow-md hover:shadow-lg transition cursor-pointer"
            >
              {isLoading ? 'Verifying...' : 'Unlock Developer Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filteredReports =
    selectedCategory === 'ALL'
      ? dashboard.reports
      : dashboard.reports.filter(
          (r) => (r.aiAnalysis?.category || 'Other problems') === selectedCategory
        );

  return (
    <div className="space-y-6 pb-28 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            playTapSound();
            onBack();
          }}
          className="px-4 py-2 rounded-2xl liquid-glass text-[#293B59] text-xs font-extrabold flex items-center gap-2 border border-white/90 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Feedback Centre</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadDashboard(verifiedPin)}
            className="px-3.5 py-2 rounded-2xl liquid-glass text-[#293B59] text-xs font-bold flex items-center gap-1.5 border border-white cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setVerifiedPin(null);
              setDashboard(null);
              setPinInput('');
            }}
            className="px-3.5 py-2 rounded-2xl bg-[#293B59] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 text-[#83CFFF]" />
            <span>Lock</span>
          </button>
        </div>
      </div>

      {adminToast && (
        <div className="p-3.5 rounded-2xl liquid-glass-chrome text-white text-xs font-bold shadow-md">
          {adminToast}
        </div>
      )}

      {/* Overview Stats */}
      <section className="rounded-3xl liquid-glass-elevated border border-white/95 p-6 shadow-xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl liquid-glass-chrome text-white flex items-center justify-center shadow-md">
            <Unlock className="w-5 h-5 text-[#83CFFF]" />
          </div>
          <div>
            <h2 className="text-xl font-black text-[#172439]">
              Developer Self-Improvement Dashboard
            </h2>
            <p className="text-xs text-[#475D7D] font-medium">
              Clustered user issues, priority bug reports, and human-approved enhancements
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-white/90 border border-[#DCE5F2] text-center">
            <span className="text-2xl font-black text-[#172439] tabular-nums">
              {dashboard.totalSubmissions}
            </span>
            <span className="block text-[11px] font-bold text-[#647DAB] mt-0.5">
              Total Submissions
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-white/90 border border-[#DCE5F2] text-center">
            <span className="text-2xl font-black text-[#293B59] tabular-nums">
              {dashboard.unresolvedCount}
            </span>
            <span className="block text-[11px] font-bold text-[#647DAB] mt-0.5">
              Unresolved Issues
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-white/90 border border-[#DCE5F2] text-center">
            <span className="text-2xl font-black text-[#647DAB] tabular-nums">
              {dashboard.resolvedCount}
            </span>
            <span className="block text-[11px] font-bold text-[#647DAB] mt-0.5">
              Resolved Issues
            </span>
          </div>
        </div>
      </section>

      {/* Frequent Issue Clusters + Common Suggestions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-3xl liquid-glass border border-white/95 p-5 space-y-3 shadow-md">
          <h3 className="text-sm font-black text-[#172439] flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#647DAB]" />
            <span>Most Frequently Reported Problems (Grouped)</span>
          </h3>
          {dashboard.frequentClusters.length === 0 ? (
            <p className="text-xs text-[#647DAB]">No grouped reports yet.</p>
          ) : (
            <div className="space-y-2">
              {dashboard.frequentClusters.slice(0, 6).map((cluster) => (
                <div
                  key={cluster.clusterTag}
                  className="p-3 rounded-2xl bg-white/90 border border-[#DCE5F2] flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black text-[#172439]">
                        #{cluster.clusterTag}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#DCE5F2] text-[#293B59]">
                        {cluster.category}
                      </span>
                    </div>
                    <p className="text-xs text-[#475D7D] mt-1 line-clamp-2">
                      {cluster.sampleSummary}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl liquid-glass-chrome text-white text-xs font-black shrink-0">
                    {cluster.count}x
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-3xl liquid-glass border border-white/95 p-5 space-y-3 shadow-md">
          <h3 className="text-sm font-black text-[#172439] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#647DAB]" />
            <span>Common User Suggestions</span>
          </h3>
          {dashboard.commonSuggestions.length === 0 ? (
            <p className="text-xs text-[#647DAB]">No improvement suggestions submitted yet.</p>
          ) : (
            <div className="space-y-2">
              {dashboard.commonSuggestions.map((sug) => (
                <div
                  key={sug.id}
                  className="p-3 rounded-2xl bg-white/90 border border-[#DCE5F2]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-[#172439]">{sug.title}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#DCE5F2] text-[#293B59]">
                      {sug.status}
                    </span>
                  </div>
                  {sug.benefit && (
                    <p className="text-xs text-[#475D7D] mt-1">{sug.benefit}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Category Filter Pills */}
      <section className="rounded-3xl liquid-glass border border-white/95 p-5 space-y-4 shadow-md">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="text-sm font-black text-[#172439] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#647DAB]" />
            <span>Feedback Reports by Category</span>
          </h3>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              selectedCategory === 'ALL'
                ? 'liquid-glass-chrome text-white'
                : 'bg-white/90 text-[#293B59] border border-[#DCE5F2]'
            }`}
          >
            All ({dashboard.totalSubmissions})
          </button>
          {ALL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                selectedCategory === cat
                  ? 'liquid-glass-chrome text-white'
                  : 'bg-white/90 text-[#293B59] border border-[#DCE5F2]'
              }`}
            >
              {cat} ({dashboard.categoryCounts[cat] || 0})
            </button>
          ))}
        </div>

        {/* Report List & Detail Split */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {filteredReports.length === 0 ? (
              <div className="p-6 rounded-2xl bg-white/80 border border-[#DCE5F2] text-center text-xs text-[#647DAB]">
                No reports in this category yet.
              </div>
            ) : (
              filteredReports.map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => handleOpenReport(rep)}
                  className={`w-full p-4 rounded-2xl text-left border transition cursor-pointer ${
                    selectedReport?.id === rep.id
                      ? 'liquid-glass-ice border-[#293B59] shadow-md'
                      : 'bg-white/90 border-[#DCE5F2] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-[#DCE5F2] text-[#293B59]">
                      {rep.aiAnalysis?.category || 'Other problems'}
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#293B59] text-white">
                      {rep.status}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#172439] mt-2 line-clamp-2">
                    "{rep.problemDescription}"
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-[#647DAB] mt-2 font-semibold">
                    <span>{new Date(rep.createdAt).toLocaleString()}</span>
                    {rep.similarCount && rep.similarCount > 1 && (
                      <span>{rep.similarCount} similar reports</span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Report Inspector */}
          <div className="p-5 rounded-3xl bg-white/95 border border-[#DCE5F2] shadow-sm space-y-4">
            {!selectedReport ? (
              <div className="text-center py-12 text-xs text-[#647DAB]">
                Select any feedback report on the left to inspect its AI summary, root cause, and suggested solution.
              </div>
            ) : (
              <>
                <div className="space-y-1 border-b border-[#DCE5F2] pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#647DAB]">
                      Original User Feedback
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#DCE5F2] text-[#293B59]">
                      Severity: {selectedReport.aiAnalysis?.severity || 'Medium'}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#172439]">
                    "{selectedReport.problemDescription}"
                  </p>
                </div>

                {selectedReport.aiAnalysis ? (
                  <div className="space-y-3 text-xs">
                    <div>
                      <span className="font-black text-[#293B59] block">
                        AI Problem Summary &amp; Goal:
                      </span>
                      <p className="text-[#475D7D] mt-0.5">
                        {selectedReport.aiAnalysis.problemType} — User wanted to:{' '}
                        {selectedReport.aiAnalysis.userGoal}
                      </p>
                    </div>

                    <div>
                      <span className="font-black text-[#293B59] block">
                        Possible Causes:
                      </span>
                      <ul className="list-disc pl-4 text-[#475D7D] mt-0.5 space-y-0.5">
                        {selectedReport.aiAnalysis.possibleCauses.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>

                    {selectedReport.aiAnalysis.technicalBugReport && (
                      <div className="p-3 rounded-2xl bg-[#F2F6FC] border border-[#DCE5F2] space-y-1">
                        <span className="font-black text-[#172439] flex items-center gap-1.5">
                          <Code2 className="w-3.5 h-3.5 text-[#647DAB]" />
                          <span>
                            Technical Bug Report (Requires Developer Review &amp; Testing)
                          </span>
                        </span>
                        <p className="text-[#293B59]">
                          <strong>Root Cause:</strong>{' '}
                          {selectedReport.aiAnalysis.technicalBugReport.possibleRootCause}
                        </p>
                        <p className="text-[#293B59]">
                          <strong>Proposed Code Patch:</strong>{' '}
                          {selectedReport.aiAnalysis.technicalBugReport.suggestedCodeSolution}
                        </p>
                      </div>
                    )}

                    {selectedReport.aiAnalysis.featureRequestReport && (
                      <div className="p-3 rounded-2xl bg-[#F2F6FC] border border-[#DCE5F2] space-y-1">
                        <span className="font-black text-[#172439] block">
                          Feature Improvement Proposal:
                        </span>
                        <p className="text-[#293B59]">
                          {selectedReport.aiAnalysis.featureRequestReport.suggestedDesignChange}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#647DAB]">
                    Submitted without external AI analysis ({selectedReport.aiStatus}).
                  </p>
                )}

                {/* Status & Dev Notes */}
                <div className="pt-3 border-t border-[#DCE5F2] space-y-2.5">
                  <label className="block text-[11px] font-black text-[#293B59]">
                    Workflow Status
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusDraft(st)}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border cursor-pointer ${
                          statusDraft === st
                            ? 'bg-[#293B59] text-white border-[#293B59]'
                            : 'bg-[#F2F6FC] text-[#293B59] border-[#DCE5F2]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={2}
                    value={devNotesDraft}
                    onChange={(e) => setDevNotesDraft(e.target.value)}
                    placeholder="Developer review notes..."
                    className="w-full p-2.5 rounded-xl bg-[#FAFCFF] border border-[#DCE5F2] text-xs text-[#172439]"
                  />

                  <button
                    type="button"
                    disabled={isSavingReport}
                    onClick={handleSaveReportUpdate}
                    className="w-full py-2.5 px-4 rounded-xl liquid-glass-chrome text-white text-xs font-extrabold cursor-pointer"
                  >
                    {isSavingReport ? 'Saving...' : 'Save Developer Review & Status'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Self-Improvement Safe Config Publisher */}
      <section className="rounded-3xl liquid-glass border border-white/95 p-5 space-y-3 shadow-md">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#647DAB]" />
          <h3 className="text-sm font-black text-[#172439]">
            Publish Approved Helper Tip (No Arbitrary Code Execution)
          </h3>
        </div>
        <p className="text-xs text-[#475D7D]">
          After reviewing common problems, publish a safe helper tip or quick-setting shortcut that users see inside the Feedback Centre. Code patches must always be tested and released by the developer.
        </p>

        <form onSubmit={handlePublishImprovement} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            value={impTitle}
            onChange={(e) => setImpTitle(e.target.value)}
            placeholder="Tip title (e.g. Bigger Text Available)"
            className="px-3.5 py-2.5 rounded-xl bg-white border border-[#DCE5F2] text-xs text-[#172439]"
          />
          <input
            type="text"
            value={impMessage}
            onChange={(e) => setImpMessage(e.target.value)}
            placeholder="Helpful message for users..."
            className="px-3.5 py-2.5 rounded-xl bg-white border border-[#DCE5F2] text-xs text-[#172439]"
          />
          <div className="flex items-center gap-2">
            <select
              value={impAction}
              onChange={(e) => setImpAction(e.target.value as RecommendedFixAction)}
              className="flex-1 px-3 py-2.5 rounded-xl bg-white border border-[#DCE5F2] text-xs text-[#172439]"
            >
              <option value="NONE">No shortcut button</option>
              <option value="INCREASE_TEXT_SIZE">Increase Text Size</option>
              <option value="ENABLE_HIGH_CONTRAST">Enable High Contrast</option>
              <option value="ENABLE_LARGE_BUTTONS">Larger Buttons</option>
              <option value="OPEN_SEARCH">Open Search</option>
              <option value="OPEN_GUIDE">Open Guide</option>
            </select>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl liquid-glass-chrome text-white text-xs font-black flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5 text-[#83CFFF]" />
              <span>Approve</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
