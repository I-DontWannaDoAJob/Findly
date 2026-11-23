import fs from 'fs';
import path from 'path';

export type ServerFeedbackCategory =
  | 'Photo and camera problems'
  | 'Saving problems'
  | 'Search problems'
  | 'Navigation problems'
  | 'Accessibility problems'
  | 'Performance problems'
  | 'Feature requests'
  | 'Other problems';

export type ServerFeedbackStatus =
  | 'New'
  | 'Analysing'
  | 'Fix proposed'
  | 'Testing'
  | 'Resolved';

export interface StoredFeedbackReport {
  id: string;
  clientId: string;
  section: 'report_problem' | 'suggest_improvement' | 'share_experience';
  experienceMood: string;
  problemDescription: string;
  affectedArea?: string;
  whatTryingToDo?: string;
  whatHappenedInstead?: string;
  desiredChange?: string;
  aiStatus: 'analyzed' | 'offline_queued' | 'declined_ai';
  aiAnalysis?: {
    category: ServerFeedbackCategory;
    problemType: string;
    affectedFeature: string;
    severity: 'Low' | 'Medium' | 'High';
    userGoal: string;
    possibleCauses: string[];
    solutionCategory: 'USER_SIDE_FIX' | 'APPLICATION_BUG' | 'FEATURE_IMPROVEMENT';
    friendlyExplanation: string;
    stepByStepFirstStep: string;
    clarifyingQuestion?: string;
    recommendedFix?: {
      actionType: string;
      confirmationPrompt: string;
      buttonLabel: string;
    };
    technicalBugReport?: {
      title: string;
      possibleRootCause: string;
      suggestedCodeSolution: string;
    };
    featureRequestReport?: {
      title: string;
      userBenefit: string;
      suggestedDesignChange: string;
    };
    clusterTag: string;
  };
  userResolvedConfirmed?: boolean | null;
  status: ServerFeedbackStatus;
  clusterTag: string;
  devNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredApprovedImprovement {
  id: string;
  title: string;
  message: string;
  actionType?: string;
  approvedAt: string;
}

interface FeedbackDatabase {
  reports: StoredFeedbackReport[];
  approvedImprovements: StoredApprovedImprovement[];
}

const STORE_FILE = path.resolve(process.cwd(), '.findly-feedback-store.json');

let memoryStore: FeedbackDatabase | null = null;

function loadStore(): FeedbackDatabase {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<FeedbackDatabase>;
      memoryStore = {
        reports: Array.isArray(parsed.reports) ? parsed.reports : [],
        approvedImprovements: Array.isArray(parsed.approvedImprovements)
          ? parsed.approvedImprovements
          : [],
      };
      return memoryStore;
    }
  } catch {
    // Fall back to empty store
  }

  memoryStore = {
    reports: [],
    approvedImprovements: [
      {
        id: 'imp-default-text',
        title: 'Quick Larger Text Support',
        message:
          'You can increase text size or turn on high contrast anytime inside Help Us Improve Findly or Settings.',
        actionType: 'INCREASE_TEXT_SIZE',
        approvedAt: new Date().toISOString(),
      },
    ],
  };
  saveStore(memoryStore);
  return memoryStore;
}

function saveStore(db: FeedbackDatabase): void {
  memoryStore = db;
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // Ignore disk write error in read-only environments; keep in memory
  }
}

export function addOrUpdateFeedbackReport(report: StoredFeedbackReport): StoredFeedbackReport {
  const db = loadStore();
  const idx = db.reports.findIndex((r) => r.id === report.id);
  if (idx >= 0) {
    db.reports[idx] = report;
  } else {
    db.reports.unshift(report);
  }
  saveStore(db);
  return report;
}

export function deleteFeedbackReportByOwner(
  id: string,
  clientId: string
): 'deleted' | 'forbidden' | 'not_found' {
  const db = loadStore();
  const idx = db.reports.findIndex((r) => r.id === id);
  if (idx === -1) return 'not_found';
  if (db.reports[idx].clientId !== clientId) return 'forbidden';
  db.reports.splice(idx, 1);
  saveStore(db);
  return 'deleted';
}

export function updateUserResolutionCheck(
  id: string,
  clientId: string,
  resolved: boolean
): StoredFeedbackReport | null {
  const db = loadStore();
  const report = db.reports.find((r) => r.id === id && r.clientId === clientId);
  if (!report) return null;
  report.userResolvedConfirmed = resolved;
  if (resolved) {
    report.status = 'Resolved';
  }
  report.updatedAt = new Date().toISOString();
  saveStore(db);
  return report;
}

export function updateAdminFeedbackStatus(
  id: string,
  status: ServerFeedbackStatus,
  devNotes?: string
): StoredFeedbackReport | null {
  const db = loadStore();
  const report = db.reports.find((r) => r.id === id);
  if (!report) return null;
  report.status = status;
  if (typeof devNotes === 'string') {
    report.devNotes = devNotes;
  }
  report.updatedAt = new Date().toISOString();
  saveStore(db);
  return report;
}

export function getAdminDashboardSummary() {
  const db = loadStore();
  const reports = db.reports;

  const categories: ServerFeedbackCategory[] = [
    'Photo and camera problems',
    'Saving problems',
    'Search problems',
    'Navigation problems',
    'Accessibility problems',
    'Performance problems',
    'Feature requests',
    'Other problems',
  ];

  const categoryCounts: Record<string, number> = {};
  for (const cat of categories) {
    categoryCounts[cat] = 0;
  }

  const clusterMap = new Map<
    string,
    {
      clusterTag: string;
      count: number;
      category: string;
      sampleSummary: string;
      latestStatus: ServerFeedbackStatus;
      highSeverityCount: number;
    }
  >();

  let resolvedCount = 0;
  let unresolvedCount = 0;

  for (const rep of reports) {
    const cat = rep.aiAnalysis?.category || 'Other problems';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;

    if (rep.status === 'Resolved') resolvedCount += 1;
    else unresolvedCount += 1;

    const tag = rep.clusterTag || rep.aiAnalysis?.clusterTag || 'general-feedback';
    const existing = clusterMap.get(tag);
    const isHigh = rep.aiAnalysis?.severity === 'High';
    if (existing) {
      existing.count += 1;
      if (isHigh) existing.highSeverityCount += 1;
    } else {
      clusterMap.set(tag, {
        clusterTag: tag,
        count: 1,
        category: cat,
        sampleSummary:
          rep.aiAnalysis?.friendlyExplanation ||
          rep.problemDescription.slice(0, 120),
        latestStatus: rep.status,
        highSeverityCount: isHigh ? 1 : 0,
      });
    }
  }

  const frequentClusters = Array.from(clusterMap.values()).sort(
    (a, b) => b.count - a.count || b.highSeverityCount - a.highSeverityCount
  );

  const enrichedReports = reports.map((r) => {
    const tag = r.clusterTag || r.aiAnalysis?.clusterTag || 'general-feedback';
    return {
      ...r,
      similarCount: clusterMap.get(tag)?.count || 1,
    };
  });

  const commonSuggestions = reports
    .filter(
      (r) =>
        r.aiAnalysis?.solutionCategory === 'FEATURE_IMPROVEMENT' ||
        r.aiAnalysis?.category === 'Feature requests' ||
        r.section === 'suggest_improvement'
    )
    .slice(0, 10)
    .map((r) => ({
      id: r.id,
      title: r.aiAnalysis?.featureRequestReport?.title || r.problemDescription.slice(0, 70),
      benefit: r.aiAnalysis?.featureRequestReport?.userBenefit || r.desiredChange || '',
      count: clusterMap.get(r.clusterTag || r.aiAnalysis?.clusterTag || '')?.count || 1,
      status: r.status,
    }));

  return {
    totalSubmissions: reports.length,
    resolvedCount,
    unresolvedCount,
    categoryCounts,
    frequentClusters,
    commonSuggestions,
    reports: enrichedReports,
    approvedImprovements: db.approvedImprovements,
  };
}

export function getApprovedImprovements(): StoredApprovedImprovement[] {
  return loadStore().approvedImprovements;
}

export function addApprovedImprovement(
  title: string,
  message: string,
  actionType?: string
): StoredApprovedImprovement {
  const db = loadStore();
  const item: StoredApprovedImprovement = {
    id: `imp-${Date.now()}`,
    title,
    message,
    actionType,
    approvedAt: new Date().toISOString(),
  };
  db.approvedImprovements.unshift(item);
  saveStore(db);
  return item;
}
