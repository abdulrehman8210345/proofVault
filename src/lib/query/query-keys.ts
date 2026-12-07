type Filters = Record<string, unknown>;

export const queryKeys = {
  documents: {
    all: ["documents"] as const,
    list: (filters: Filters = {}) => ["documents", "list", filters] as const,
    detail: (documentId: string) => ["documents", "detail", documentId] as const,
  },
  items: {
    all: ["items"] as const,
    list: (filters: Filters = {}) => ["items", "list", filters] as const,
    detail: (itemId: string) => ["items", "detail", itemId] as const,
  },
  cases: {
    all: ["cases"] as const,
    list: () => ["cases", "list"] as const,
    detail: (caseId: string) => ["cases", "detail", caseId] as const,
    photos: (caseId: string) => ["cases", "photos", caseId] as const,
    comparisons: (caseId: string) => ["cases", "comparisons", caseId] as const,
  },
  claims: {
    all: ["claims"] as const,
    list: (filters: Filters = {}) => ["claims", "list", filters] as const,
    detail: (claimId: string) => ["claims", "detail", claimId] as const,
    revisions: (claimId: string) => ["claims", "revisions", claimId] as const,
  },
  ask: {
    all: ["ask"] as const,
    sessions: () => ["ask", "sessions"] as const,
    session: (sessionId: string) => ["ask", "session", sessionId] as const,
  },
  evidence: {
    all: ["evidence"] as const,
    timeline: (filters: Filters = {}) => ["evidence", "timeline", filters] as const,
    verification: () => ["evidence", "verification"] as const,
  },
  reminders: {
    all: ["reminders"] as const,
    upcoming: () => ["reminders", "upcoming"] as const,
  },
  billing: {
    overview: () => ["billing", "overview"] as const,
  },
  me: {
    profile: () => ["me", "profile"] as const,
    inbox: () => ["me", "inbox"] as const,
    aiUsage: (days: number) => ["me", "ai-usage", days] as const,
  },
};
