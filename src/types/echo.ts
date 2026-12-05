export type UserRole = 'ADMIN' | 'MANAGER' | 'ENGINEER' | 'VIEWER';

export type DocumentProcessingState =
  | 'UPLOADED'
  | 'VALIDATING'
  | 'EXTRACTING'
  | 'CHUNKING'
  | 'ANALYZING'
  | 'EMBEDDING'
  | 'STORING'
  | 'COMPLETED'
  | 'FAILED';

export type KnowledgeCategory =
  | 'FACT'
  | 'PROBLEM'
  | 'SOLUTION'
  | 'DECISION'
  | 'EVENT'
  | 'ENTITY'
  | 'RELATIONSHIP'
  | 'LESSON_LEARNED'
  | 'RISK'
  | 'UNRESOLVED_ISSUE';

export type VerificationStatus =
  | 'VERIFIED'
  | 'UNVERIFIED'
  | 'CONTRADICTED'
  | 'OUTDATED';

export type GraphEntityType =
  | 'PERSON'
  | 'DEPARTMENT'
  | 'PROJECT'
  | 'DOCUMENT'
  | 'PROBLEM'
  | 'SOLUTION'
  | 'DECISION'
  | 'EVENT'
  | 'TECHNOLOGY';

export type GraphRelationshipType =
  | 'BELONGS_TO'
  | 'CREATED_BY'
  | 'SOLVED_BY'
  | 'RELATED_TO'
  | 'DECIDED_BY'
  | 'DOCUMENTED_IN'
  | 'OCCURRED_DURING';

export type SupportedLanguage = 'en' | 'ta' | 'hi';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  domain: string;
  retention_days: number;
  created_at: string;
}

export interface Department {
  id: string;
  org_id: string;
  name: string;
  code: string;
  lead_name: string;
  description: string;
  member_count: number;
}

export interface UserProfile {
  id: string;
  org_id: string;
  org_name: string;
  department_id: string;
  department_name: string;
  email: string;
  name: string;
  role: UserRole;
  title: string;
  created_at: string;
}

export interface DocumentRecord {
  id: string;
  org_id: string;
  department_id: string;
  department_name?: string;
  project_name: string;
  title: string;
  filename: string;
  file_type: string;
  file_size: number;
  content_hash: string;
  raw_content: string;
  processing_state: DocumentProcessingState;
  state_history: string[];
  chunk_count: number;
  extracted_count: number;
  uploaded_by: string;
  uploaded_by_name?: string;
  historical_date: string;
  created_at: string;
  error_message?: string | null;
}

export interface KnowledgeItem {
  id: string;
  org_id: string;
  department_id: string;
  department_name?: string;
  project_name: string;
  category: KnowledgeCategory;
  title: string;
  content: string;
  source_document_id: string;
  source_document_title?: string;
  source_location: string;
  excerpt: string;
  extraction_timestamp: string;
  relevant_date: string;
  confidence_score: number;
  verification_status: VerificationStatus;
  verified_by?: string | null;
  duplicate_of_id?: string | null;
  contradicts_id?: string | null;
  contradiction_note?: string | null;
  version: number;
  tags: string[];
}

export interface DecisionRecord {
  id: string;
  org_id: string;
  department_id: string;
  department_name?: string;
  project_name: string;
  title: string;
  decision_date: string;
  decision_maker: string;
  context: string;
  reasoning: string;
  supporting_evidence: string;
  outcome: string;
  status: 'ACTIVE' | 'SUPERSEDED' | 'UNDER_REVIEW';
  source_document_id: string;
  source_document_title?: string;
  source_location: string;
}

export interface GraphEntity {
  id: string;
  org_id: string;
  name: string;
  entity_type: GraphEntityType;
  description: string;
  source_document_id?: string | null;
  source_document_title?: string | null;
  metadata_json?: string;
}

export interface GraphRelationship {
  id: string;
  org_id: string;
  source_id: string;
  target_id: string;
  relationship_type: GraphRelationshipType;
  evidence_excerpt: string;
  source_document_id?: string | null;
}

export interface TimelineEvent {
  id: string;
  org_id: string;
  department_id: string;
  department_name?: string;
  project_name: string;
  event_type: 'INCIDENT' | 'DECISION' | 'MILESTONE' | 'SOLUTION' | 'EXTRACTION' | 'UPLOAD' | 'ORG_CHANGE';
  category: string;
  title: string;
  description: string;
  event_date: string;
  source_document_id?: string | null;
  source_document_title?: string | null;
  source_location?: string | null;
  related_knowledge_id?: string | null;
}

export interface DiscoveryMatchedIncident {
  incident_id: string;
  problem_title: string;
  problem_summary: string;
  historical_date: string;
  project_name: string;
  department_name: string;
  similarity_score: number;
  similarity_explanation: string;
  previous_root_cause: string;
  previously_successful_solution: string;
  solution_verified: boolean;
  source_document_id: string;
  source_document_title: string;
  source_location: string;
  evidence_excerpt: string;
}

export interface DiscoveryReport {
  id: string;
  org_id: string;
  query_problem: string;
  new_problem_summary: string;
  extracted_entities: string[];
  technical_concepts: string[];
  pipeline_steps_completed: string[];
  similar_incidents: DiscoveryMatchedIncident[];
  recommended_actions: {
    step: number;
    action: string;
    rationale: string;
    supporting_document_id: string;
    supporting_document_title: string;
    source_location: string;
  }[];
  confidence_score: number;
  evidence_limitations: string;
  contradiction_warnings: string[];
  feedback_rating?: 'HELPFUL' | 'PARTIAL' | 'NOT_HELPFUL' | null;
  feedback_notes?: string | null;
  created_by_name: string;
  created_at: string;
}

export interface CitationReference {
  knowledge_id?: string;
  document_id: string;
  document_title: string;
  source_location: string;
  excerpt: string;
  category: string;
  verification_status: VerificationStatus;
  confidence_score: number;
  relevant_date: string;
}

export interface AskEchoMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  language: SupportedLanguage;
  verified_information: string[];
  ai_interpretation: string;
  insufficient_evidence: string | null;
  quality_validation: {
    evidence_available: boolean;
    citations_valid: boolean;
    contradictions_detected: string[];
    outdated_records_flagged: string[];
    retrieval_confidence: number;
  };
  citations: CitationReference[];
  feedback?: 'UP' | 'DOWN' | null;
  created_at: string;
}

export interface ConversationThread {
  id: string;
  org_id: string;
  user_id: string;
  title: string;
  language: SupportedLanguage;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeComment {
  id: string;
  org_id: string;
  target_type: 'KNOWLEDGE' | 'DOCUMENT' | 'DECISION' | 'DISCOVERY';
  target_id: string;
  author_name: string;
  author_role: UserRole;
  content: string;
  created_at: string;
}

export interface AuditLogEntry {
  id: string;
  org_id: string;
  actor_name: string;
  actor_role: UserRole;
  action: string;
  resource_type: string;
  resource_id: string;
  details: string;
  created_at: string;
}

export interface ExternalConnector {
  id: string;
  org_id: string;
  provider: 'GOOGLE_DRIVE' | 'ONEDRIVE' | 'SHAREPOINT' | 'SLACK';
  name: string;
  status: 'DISCONNECTED' | 'AUTHORIZED_READONLY' | 'SYNCING';
  scopes: string[];
  last_sync_at: string | null;
  configured_by: string | null;
}

export interface DashboardMetrics {
  total_documents: number;
  knowledge_memories: number;
  historical_problems: number;
  recovered_solutions: number;
  total_decisions: number;
  discovery_activity: number;
  verified_percentage: number;
  unresolved_issues: number;
}
