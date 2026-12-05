import {
  AskEchoMessage,
  ConversationThread,
  DashboardMetrics,
  DecisionRecord,
  DiscoveryReport,
  DocumentRecord,
  GraphEntity,
  GraphRelationship,
  KnowledgeComment,
  KnowledgeItem,
  SupportedLanguage,
  TimelineEvent,
  UserProfile,
  UserRole,
} from '../types/echo.ts';

// Held strictly in JS memory per security guidelines (never written to localStorage/sessionStorage)
let inMemoryBearerToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryBearerToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryBearerToken;
}

let bootstrapPromise: Promise<string | null> | null = null;

async function ensureSessionToken(): Promise<string | null> {
  if (inMemoryBearerToken) return inMemoryBearerToken;
  if (bootstrapPromise) return bootstrapPromise;

  bootstrapPromise = fetch('/api/v1/auth/bootstrap-session', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'ECHO-AI-Client',
    },
  })
    .then(async (res) => {
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      if (data && typeof data.token === 'string') {
        inMemoryBearerToken = data.token;
        return data.token;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      bootstrapPromise = null;
    });

  return bootstrapPromise;
}

async function apiFetch<T>(url: string, options: RequestInit = {}, isRetry = false): Promise<T> {
  if (
    !inMemoryBearerToken &&
    url !== '/api/v1/auth/bootstrap-session' &&
    url !== '/api/v1/auth/google-login'
  ) {
    await ensureSessionToken();
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'ECHO-AI-Client',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (inMemoryBearerToken) {
    headers['Authorization'] = `Bearer ${inMemoryBearerToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (
    response.status === 401 &&
    !isRetry &&
    url !== '/api/v1/auth/bootstrap-session' &&
    url !== '/api/v1/auth/google-login' &&
    url !== '/api/v1/auth/verify-passcode'
  ) {
    inMemoryBearerToken = null;
    const refreshedToken = await ensureSessionToken();
    if (refreshedToken) {
      return apiFetch<T>(url, options, true);
    }
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Unexpected response format from server (${response.status})`);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error((data && data.error) || `Request failed with status ${response.status}`);
  }
  return data as T;
}

export const echoApi = {
  bootstrapSession: () =>
    apiFetch<{
      token: string;
      user: UserProfile;
      available_profiles: UserProfile[];
      security_status: {
        passcode_claimed: boolean;
        env_passcode_configured: boolean;
      };
    }>('/api/v1/auth/bootstrap-session', { method: 'POST' }),

  googleLogin: (params: {
    email: string;
    name?: string;
    orgId?: string;
    passcode?: string;
  }) =>
    apiFetch<{
      token: string;
      user: UserProfile;
      available_profiles: UserProfile[];
      security_status: {
        passcode_claimed: boolean;
        env_passcode_configured: boolean;
        oauth_verified: boolean;
      };
    }>('/api/v1/auth/google-login', {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  logoutSession: () =>
    apiFetch<{ success: boolean }>('/api/v1/auth/logout', {
      method: 'POST',
    }),

  verifyPasscode: (passcode: string) =>
    apiFetch<{ verified: boolean }>('/api/v1/auth/verify-passcode', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  claimPasscode: (passcode: string) =>
    apiFetch<{ success: boolean; passcode_claimed: boolean }>('/api/v1/auth/claim-passcode', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  switchUser: (targetUserId: string) =>
    apiFetch<{ token: string; user: UserProfile }>('/api/v1/auth/switch-user', {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    }),

  getDashboard: () =>
    apiFetch<{
      metrics: DashboardMetrics;
      knowledge_growth: { period: string; added: number; cumulative: number }[];
      category_breakdown: { category: string; count: number }[];
      recent_documents: DocumentRecord[];
      recent_discoveries: DiscoveryReport[];
      organizational_insights: {
        id: string;
        title: string;
        metric: string;
        summary: string;
        status: 'SUCCESS' | 'WARNING' | 'INFO';
      }[];
      frequent_problems: KnowledgeItem[];
      recent_decisions: DecisionRecord[];
      activity_timeline: {
        id: string;
        actor_name: string;
        actor_role: UserRole;
        action: string;
        resource_type: string;
        resource_id: string;
        details: string;
        created_at: string;
      }[];
    }>('/api/v1/dashboard'),

  getDiscoveries: () => apiFetch<{ discoveries: DiscoveryReport[] }>('/api/v1/discovery'),

  analyzeProblem: (problem: string, departmentId?: string) =>
    apiFetch<{ report: DiscoveryReport }>('/api/v1/discovery/analyze', {
      method: 'POST',
      body: JSON.stringify({ problem, departmentId }),
    }),

  submitDiscoveryFeedback: (id: string, rating: 'HELPFUL' | 'PARTIAL' | 'NOT_HELPFUL', notes?: string) =>
    apiFetch<{ success: boolean }>(`/api/v1/discovery/${id}/feedback`, {
      method: 'POST',
      body: JSON.stringify({ rating, notes }),
    }),

  getConversations: () => apiFetch<{ conversations: ConversationThread[] }>('/api/v1/chat/conversations'),

  getMessages: (conversationId: string) =>
    apiFetch<{ messages: AskEchoMessage[] }>(`/api/v1/chat/conversations/${conversationId}/messages`),

  askEcho: (params: {
    conversationId?: string;
    question: string;
    language: SupportedLanguage;
    attachedText?: string;
  }) =>
    apiFetch<{
      conversation_id: string;
      user_message: AskEchoMessage;
      assistant_message: AskEchoMessage;
    }>('/api/v1/chat/ask', {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  submitMessageFeedback: (messageId: string, feedback: 'UP' | 'DOWN') =>
    apiFetch<{ success: boolean }>(`/api/v1/chat/messages/${messageId}/feedback`, {
      method: 'POST',
      body: JSON.stringify({ feedback }),
    }),

  getDocuments: () => apiFetch<{ documents: DocumentRecord[] }>('/api/v1/documents'),

  getDocumentDetail: (id: string) =>
    apiFetch<{
      document: DocumentRecord;
      chunks: { id: string; chunk_index: number; source_location: string; content: string }[];
      knowledge: KnowledgeItem[];
    }>(`/api/v1/documents/${id}`),

  ingestDocument: (params: {
    title: string;
    filename: string;
    fileType: string;
    fileSize: number;
    rawContent: string;
    projectName: string;
    departmentId?: string;
    historicalDate?: string;
    forceDuplicate?: boolean;
  }) =>
    apiFetch<{
      document: DocumentRecord;
      extracted_items_count: number;
      extracted_entities_count: number;
    }>('/api/v1/documents/ingest', {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  retryDocument: (id: string) =>
    apiFetch<{ success: boolean; processing_state: string; state_history: string[] }>(
      `/api/v1/documents/${id}/retry`,
      { method: 'POST' }
    ),

  getKnowledgeVault: (params: {
    q?: string;
    category?: string;
    departmentId?: string;
    verificationStatus?: string;
    mode?: 'HYBRID' | 'LEXICAL';
    sort?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.category) qs.set('category', params.category);
    if (params.departmentId) qs.set('departmentId', params.departmentId);
    if (params.verificationStatus) qs.set('verificationStatus', params.verificationStatus);
    if (params.mode) qs.set('mode', params.mode);
    if (params.sort) qs.set('sort', params.sort);
    return apiFetch<{
      items: (KnowledgeItem & { hybrid_score?: number })[];
      total: number;
      search_metadata?: {
        mode: string;
        normalized_query: string;
        extracted_terms: string[];
      };
    }>(`/api/v1/knowledge?${qs.toString()}`);
  },

  verifyKnowledgeItem: (
    id: string,
    status: 'VERIFIED' | 'UNVERIFIED' | 'CONTRADICTED' | 'OUTDATED',
    contradictionNote?: string
  ) =>
    apiFetch<{
      success: boolean;
      verification_status: string;
      verified_by: string;
      version: number;
    }>(`/api/v1/knowledge/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ status, contradictionNote }),
    }),

  getKnowledgeGraph: () =>
    apiFetch<{
      entities: GraphEntity[];
      relationships: GraphRelationship[];
    }>('/api/v1/graph'),

  getTimeline: (params: {
    dateFrom?: string;
    dateTo?: string;
    project?: string;
    departmentId?: string;
    eventType?: string;
    category?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params.dateTo) qs.set('dateTo', params.dateTo);
    if (params.project) qs.set('project', params.project);
    if (params.departmentId) qs.set('departmentId', params.departmentId);
    if (params.eventType) qs.set('eventType', params.eventType);
    if (params.category) qs.set('category', params.category);
    return apiFetch<{ events: TimelineEvent[] }>(`/api/v1/timeline?${qs.toString()}`);
  },

  getDecisions: () => apiFetch<{ decisions: DecisionRecord[] }>('/api/v1/decisions'),

  createDecision: (params: {
    title: string;
    decisionDate: string;
    decisionMaker: string;
    projectName: string;
    departmentId?: string;
    context: string;
    reasoning: string;
    supportingEvidence: string;
    outcome: string;
    sourceDocumentId: string;
    sourceLocation: string;
  }) =>
    apiFetch<{ success: boolean; id: string }>('/api/v1/decisions', {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  getAnalytics: () =>
    apiFetch<{
      by_category: { category: string; count: number; verified_count: number }[];
      by_department: {
        department_name: string;
        code: string;
        document_count: number;
        knowledge_count: number;
      }[];
      most_connected_entities: {
        id: string;
        name: string;
        entity_type: string;
        description: string;
        connection_count: number;
      }[];
      unresolved_incidents: KnowledgeItem[];
    }>('/api/v1/analytics'),

  getWorkspace: () =>
    apiFetch<{
      organization: {
        id: string;
        name: string;
        slug: string;
        domain: string;
        retention_days: number;
        created_at: string;
      };
      departments: {
        id: string;
        org_id: string;
        name: string;
        code: string;
        lead_name: string;
        description: string;
        member_count: number;
      }[];
      members: UserProfile[];
      connectors: {
        id: string;
        org_id: string;
        provider: 'GOOGLE_DRIVE' | 'ONEDRIVE' | 'SHAREPOINT' | 'SLACK';
        name: string;
        status: 'DISCONNECTED' | 'AUTHORIZED_READONLY' | 'SYNCING';
        scopes: string[];
        last_sync_at: string | null;
        configured_by: string | null;
      }[];
      comments: KnowledgeComment[];
      audit_logs: {
        id: string;
        org_id: string;
        actor_name: string;
        actor_role: UserRole;
        action: string;
        resource_type: string;
        resource_id: string;
        details: string;
        created_at: string;
      }[];
    }>('/api/v1/workspace'),

  addComment: (params: {
    targetType: 'KNOWLEDGE' | 'DOCUMENT' | 'DECISION' | 'DISCOVERY';
    targetId: string;
    content: string;
  }) =>
    apiFetch<{ comment: KnowledgeComment }>('/api/v1/comments', {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  updateUserRole: (userId: string, role: UserRole) =>
    apiFetch<{ success: boolean; role: UserRole }>(`/api/v1/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  updateConnector: (id: string, status: 'DISCONNECTED' | 'AUTHORIZED_READONLY' | 'SYNCING') =>
    apiFetch<{ success: boolean; status: string; last_sync_at: string | null; configured_by: string }>(
      `/api/v1/connectors/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    ),

  runLiveDemoScenario: () =>
    apiFetch<{
      demo_steps: { step: number; title: string; detail: string }[];
      ingested_document_id: string;
      discovery_report: DiscoveryReport;
    }>('/api/v1/demo/run-live-scenario', {
      method: 'POST',
    }),
};
