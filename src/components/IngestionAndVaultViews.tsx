import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  FileText,
  RefreshCw,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { echoApi } from '../services/api.ts';
import {
  DocumentProcessingState,
  DocumentRecord,
  KnowledgeCategory,
  KnowledgeItem,
  UserRole,
} from '../types/echo.ts';
import { ContextInspectorPayload } from './RightIntelligencePanel.tsx';

const ALL_PROCESSING_STATES: DocumentProcessingState[] = [
  'UPLOADED',
  'VALIDATING',
  'EXTRACTING',
  'CHUNKING',
  'ANALYZING',
  'EMBEDDING',
  'STORING',
  'COMPLETED',
];

const SYNTHETIC_UPLOAD_TEMPLATES = [
  {
    title: 'INC-2025-108 Post-Mortem: API Gateway 504 Timeouts & Retry Amplification Storm',
    filename: 'INC-2025-108-api-gateway-retry-storm.pdf',
    fileType: 'PDF',
    projectName: 'Atlas Core Ledger',
    historicalDate: '2025-05-19',
    rawContent: `DOCUMENT ID: INC-2025-108
DATE: 2025-05-19
PROJECT: Atlas Core Ledger
AUTHOR: Dr. Elena Rostova

SECTION 1 — PROBLEM SUMMARY (Page 1)
During a transient 400ms downstream latency spike, the edge API gateway experienced a cascading 504 Gateway Timeout outage because client SDKs and internal Envoy sidecars both had automatic 3x immediate retries enabled, multiplying inbound load by 9x (Retry Amplification Storm).

SECTION 2 — VERIFIED SOLUTION THAT WORKED (Page 2)
1. Disabled nested retry policies on internal service-mesh hops and restricted retries strictly to the edge gateway with exponential jitter backoff.
2. Configured an Envoy circuit breaker with max_pending_requests = 128 and outlier detection ejection after 3 consecutive 5xx responses.
Traffic stabilized within 90 seconds and 504 error rates dropped to 0.01%.

SECTION 3 — ARCHITECTURAL DECISION (Page 3)
Decision ADR-2025-108: Never configure automatic retries at more than one layer of the call stack without a token-bucket retry budget (max 10% retry ratio).`,
  },
  {
    title: 'RUN-2025-042 Engineering Runbook: Vector Index HNSW Recall & Memory Tuning',
    filename: 'RUN-2025-042-vector-index-hnsw-tuning.docx',
    fileType: 'DOCX',
    projectName: 'Sentinel Identity Fabric',
    historicalDate: '2025-05-24',
    rawContent: `DOCUMENT ID: RUN-2025-042
DATE: 2025-05-24
PROJECT: Sentinel Identity Fabric
AUTHOR: Priya Natarajan

SECTION 1 — PROBLEM & RISK (Page 1)
High-dimensional embedding tables (>5M vectors) experienced degraded recall@10 (dropping below 0.81) when built with default m=8 and ef_construction=32 parameters after tenant filter predicates were applied.

SECTION 2 — PROVEN SOLUTION (Page 2)
Rebuilt vector index partitions using m=24, ef_construction=200, and iterative dynamic ef_search=120 with organization-partitioned partial indexes. Recall@10 improved to 0.974 while keeping p99 query latency under 14ms.`,
  },
];

interface IngestionViewProps {
  onInspect: (payload: ContextInspectorPayload) => void;
  onIngestComplete: () => void;
  userRole: UserRole;
  embedded?: boolean;
}

export const IngestionView: React.FC<IngestionViewProps> = ({
  onInspect,
  onIngestComplete,
  userRole,
  embedded = false,
}) => {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [title, setTitle] = useState(SYNTHETIC_UPLOAD_TEMPLATES[0].title);
  const [filename, setFilename] = useState(SYNTHETIC_UPLOAD_TEMPLATES[0].filename);
  const [fileType, setFileType] = useState(SYNTHETIC_UPLOAD_TEMPLATES[0].fileType);
  const [projectName, setProjectName] = useState(SYNTHETIC_UPLOAD_TEMPLATES[0].projectName);
  const [historicalDate, setHistoricalDate] = useState(
    SYNTHETIC_UPLOAD_TEMPLATES[0].historicalDate
  );
  const [rawContent, setRawContent] = useState(SYNTHETIC_UPLOAD_TEMPLATES[0].rawContent);

  const [activePipelineState, setActivePipelineState] = useState<DocumentProcessingState | null>(
    null
  );
  const [ingesting, setIngesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateAlert, setDuplicateAlert] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const res = await echoApi.getDocuments();
      setDocuments(Array.isArray(res?.documents) ? res.documents : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load documents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const extractReadableTextFromFile = async (file: File): Promise<string> => {
    const ext = file.name.split('.').pop()?.toUpperCase() || 'TXT';
    const rawText = await file.text();
    const printable = rawText
      .replace(/[^\x20-\x7E\n\r\t\u0B80-\u0BFF\u0900-\u097F]/g, ' ')
      .replace(/\s{3,}/g, '\n');
    if (printable.trim().length > 40) {
      return printable.trim();
    }
    return `DOCUMENT: ${file.name} (${ext})\nIngested organizational record from ${file.name} (${file.size} bytes).`;
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const first = fileList[0];
    const ext = first.name.split('.').pop()?.toUpperCase() || 'TXT';
    const text = await extractReadableTextFromFile(first);
    setFilename(first.name);
    setFileType(['PDF', 'DOCX', 'TXT', 'CSV', 'XLSX', 'PPTX'].includes(ext) ? ext : 'TXT');
    setTitle(first.name.replace(/\.[^.]+$/, ''));
    setRawContent(text);
  };

  const runIngestionPipeline = async (forceDuplicate = false) => {
    setIngesting(true);
    setError(null);
    setDuplicateAlert(null);
    setSuccessMsg(null);

    let stepIdx = 0;
    setActivePipelineState(ALL_PROCESSING_STATES[0]);
    const interval = setInterval(() => {
      stepIdx = Math.min(stepIdx + 1, ALL_PROCESSING_STATES.length - 2);
      setActivePipelineState(ALL_PROCESSING_STATES[stepIdx]);
    }, 180);

    try {
      const res = await echoApi.ingestDocument({
        title,
        filename,
        fileType,
        fileSize: rawContent.length,
        rawContent,
        projectName,
        historicalDate,
        forceDuplicate,
      });
      clearInterval(interval);
      setActivePipelineState('COMPLETED');
      setSuccessMsg(
        `Ingested "${res.document.title}" — Extracted ${res.extracted_items_count} knowledge memories and ${res.extracted_entities_count} graph entities.`
      );
      loadDocuments();
      onIngestComplete();
    } catch (err) {
      clearInterval(interval);
      const msg = err instanceof Error ? err.message : 'Ingestion failed.';
      if (msg.toLowerCase().includes('duplicate')) {
        setDuplicateAlert(msg);
        setActivePipelineState(null);
      } else {
        setActivePipelineState('FAILED');
        setError(msg);
      }
    } finally {
      setIngesting(false);
    }
  };

  const canIngest = userRole === 'ADMIN' || userRole === 'MANAGER' || userRole === 'ENGINEER';

  return (
    <div
      className={
        embedded
          ? 'space-y-6 min-w-0'
          : 'p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 max-w-[1440px] mx-auto min-w-0'
      }
    >
      {!embedded && (
        <div className="space-y-1.5 pb-6 border-b border-[var(--border-color)]">
          <div className="text-xs font-mono text-[var(--accent-primary)]">
            9-STAGE DOCUMENT INGESTION & KNOWLEDGE EXTRACTION PIPELINE
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Intelligent Document Ingestion
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-3xl">
            Upload historical documents (PDF, DOCX, TXT, CSV, XLSX, PPTX). ECHO validates file hashes for duplicates, chunks sections with page locations, extracts structured knowledge items, and generates vector embeddings.
          </p>
        </div>
      )}

      {/* Ingestion Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-w-0">
        {/* Left 7 Columns: Upload & Document Content Form */}
        <section className="lg:col-span-7 p-4 sm:p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Upload & Extract Organizational Document
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {SYNTHETIC_UPLOAD_TEMPLATES.map((tpl, idx) => (
                <button
                  key={tpl.filename}
                  type="button"
                  onClick={() => {
                    setTitle(tpl.title);
                    setFilename(tpl.filename);
                    setFileType(tpl.fileType);
                    setProjectName(tpl.projectName);
                    setHistoricalDate(tpl.historicalDate);
                    setRawContent(tpl.rawContent);
                    setDuplicateAlert(null);
                    setError(null);
                  }}
                  className="lumen-chip whitespace-nowrap"
                >
                  Load Template #{idx + 1} ({tpl.fileType})
                </button>
              ))}
            </div>
          </div>

          {/* Drag and Drop Zone */}
          <div
            role="button"
            tabIndex={0}
            aria-label="Drag and drop enterprise files here or press Enter to browse"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFilesSelected(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`p-4 sm:p-5 rounded-xl border-2 border-dashed cursor-pointer text-center transition-colors ${
              isDragging
                ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                : 'border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[var(--accent-primary)]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.txt,.csv,.xlsx,.pptx,.md"
              onChange={(e) => handleFilesSelected(e.target.files)}
              className="hidden"
            />
            <Upload className="w-6 h-6 text-[var(--accent-primary)] mx-auto mb-2" />
            <div className="text-xs font-semibold text-[var(--text-primary)]">
              Drag & Drop Enterprise Files Here or Click to Browse
            </div>
            <div className="text-[11px] font-mono text-[var(--text-secondary)] mt-1">
              Supported: PDF · DOCX · TXT · CSV · XLSX · PPTX (SHA-256 Duplicate Checked)
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs min-w-0">
            <div className="space-y-1 min-w-0">
              <label htmlFor="ingest-doc-title" className="font-medium text-[var(--text-secondary)]">
                Document Title
              </label>
              <input
                id="ingest-doc-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-w-0 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1 min-w-0">
              <label
                htmlFor="ingest-project-name"
                className="font-medium text-[var(--text-secondary)]"
              >
                Project Name
              </label>
              <input
                id="ingest-project-name"
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="w-full min-w-0 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1 min-w-0">
              <label htmlFor="ingest-filename" className="font-medium text-[var(--text-secondary)]">
                Filename & Format
              </label>
              <div className="flex gap-2 min-w-0">
                <input
                  id="ingest-filename"
                  type="text"
                  value={filename}
                  onChange={(e) => setFilename(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
                />
                <label htmlFor="ingest-filetype" className="sr-only">
                  Document File Format
                </label>
                <select
                  id="ingest-filetype"
                  value={fileType}
                  onChange={(e) => setFileType(e.target.value)}
                  className="px-2.5 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] font-mono shrink-0"
                >
                  {['PDF', 'DOCX', 'TXT', 'CSV', 'XLSX', 'PPTX'].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1 min-w-0">
              <label
                htmlFor="ingest-historical-date"
                className="font-medium text-[var(--text-secondary)]"
              >
                Historical Date
              </label>
              <input
                id="ingest-historical-date"
                type="date"
                value={historicalDate}
                onChange={(e) => setHistoricalDate(e.target.value)}
                className="w-full min-w-0 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] font-mono"
              />
            </div>
          </div>

          <div className="space-y-1 text-xs min-w-0">
            <label
              htmlFor="ingest-raw-content"
              className="font-medium text-[var(--text-secondary)]"
            >
              Document Text / Extracted Sections (Untrusted Sandboxed Input)
            </label>
            <textarea
              id="ingest-raw-content"
              rows={7}
              value={rawContent}
              onChange={(e) => setRawContent(e.target.value)}
              className="w-full min-w-0 p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] font-mono text-xs leading-relaxed"
            />
          </div>

          {duplicateAlert && (
            <div
              role="alert"
              className="p-3.5 rounded-xl border border-[var(--accent-warning)] bg-[var(--bg-elevated)] space-y-2 text-xs"
            >
              <div className="flex items-center gap-1.5 font-semibold text-[var(--accent-warning)]">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Duplicate SHA-256 Content Hash Detected</span>
              </div>
              <p className="text-[var(--text-primary)]">{duplicateAlert}</p>
              <button
                type="button"
                onClick={() => runIngestionPipeline(true)}
                className="px-3 py-1.5 rounded-lg bg-[var(--accent-warning)] text-[var(--text-on-accent)] font-bold"
              >
                Ingest New Version Anyway
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl border border-[var(--accent-warning)] text-[var(--accent-warning)] text-xs"
            >
              {error}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="p-3.5 rounded-xl border border-[var(--accent-primary)] text-[var(--accent-primary)] text-xs font-medium"
            >
              {successMsg}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <span className="text-xs text-[var(--text-secondary)]">
              {canIngest
                ? 'Ready for 9-stage extraction & embedding pipeline'
                : `Role ${userRole} has read-only permissions`}
            </span>
            <button
              type="button"
              disabled={!canIngest || ingesting}
              onClick={() => runIngestionPipeline(false)}
              className="min-h-[42px] px-4 sm:px-6 py-2.5 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold text-xs hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap"
            >
              {ingesting ? 'Processing 9-Stage Pipeline...' : 'Execute Ingestion & Extraction'}
            </button>
          </div>
        </section>

        {/* Right 5 Columns: 9-Stage State Machine Monitor */}
        <section className="lg:col-span-5 p-4 sm:p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-mono text-[var(--accent-primary)]">
                STATE MACHINE TELEMETRY
              </span>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                9-Stage Processing Lifecycle
              </h2>
            </div>
            <span className="text-xs font-mono text-[var(--accent-primary)]">
              {activePipelineState || 'READY'}
            </span>
          </div>

          <div className="space-y-2 text-xs">
            {[
              { state: 'UPLOADED', desc: 'Payload received and document identifier assigned' },
              {
                state: 'VALIDATING',
                desc: 'Format check & SHA-256 duplicate content verification',
              },
              { state: 'EXTRACTING', desc: 'Section & page text extraction in sandboxed buffer' },
              { state: 'CHUNKING', desc: 'Semantic paragraph boundary segmentation' },
              { state: 'ANALYZING', desc: 'Gemini structured knowledge & entity extraction' },
              { state: 'EMBEDDING', desc: 'Multi-dimensional vector representation generation' },
              { state: 'STORING', desc: 'Transactional SQLite persistence with org_id binding' },
              { state: 'COMPLETED', desc: 'Indexed in Knowledge Vault, Graph, and Timeline' },
            ].map((st, idx) => {
              const currentIdx = activePipelineState
                ? ALL_PROCESSING_STATES.indexOf(activePipelineState)
                : 7;
              const isDone = currentIdx >= idx;
              return (
                <div
                  key={st.state}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                    isDone
                      ? 'border-[var(--border-color)] bg-[var(--bg-elevated)]'
                      : 'border-[var(--border-color)]/40 bg-[var(--bg-primary)] opacity-60'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-mono font-semibold text-[var(--text-primary)]">
                      0{idx + 1}. {st.state}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{st.desc}</div>
                  </div>
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      isDone ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]/30'
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Indexed Organizational Documents Table */}
      <section className="p-4 sm:p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Ingested Organizational Document Repository
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Click any document to inspect its indexed page chunks and extracted memories
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[var(--accent-primary)]">
            {documents.length} DOCUMENTS
          </span>
        </div>

        {loading ? (
          <div className="h-32 animate-pulse bg-[var(--bg-elevated)] rounded-xl" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)] font-mono">
                  <th className="py-2.5 pr-4">Document Title & Filename</th>
                  <th className="py-2.5 px-3">Project</th>
                  <th className="py-2.5 px-3">Format</th>
                  <th className="py-2.5 px-3 text-right">Chunks</th>
                  <th className="py-2.5 px-3 text-right">Memories</th>
                  <th className="py-2.5 px-3">Historical Date</th>
                  <th className="py-2.5 pl-3 text-right">Pipeline State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {documents.map((doc) => (
                  <tr
                    key={doc.id}
                    onClick={() =>
                      onInspect({
                        type: 'DOCUMENT',
                        title: doc.title,
                        subtitle: `${doc.project_name} · ${doc.filename}`,
                        documentId: doc.id,
                      })
                    }
                    className="hover:bg-[var(--bg-elevated)] cursor-pointer transition-colors"
                  >
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-[var(--text-primary)] flex items-center gap-2">
                        <FileText className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                        <span>{doc.title}</span>
                      </div>
                      <div className="text-[11px] font-mono text-[var(--text-secondary)] pl-5">
                        {doc.filename} · SHA256: {doc.content_hash.slice(0, 12)}...
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[var(--text-secondary)]">
                      {doc.project_name}
                    </td>
                    <td className="py-3 px-3 font-mono text-[var(--text-primary)]">
                      {doc.file_type}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--text-primary)]">
                      {doc.chunk_count}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--accent-primary)]">
                      {doc.extracted_count}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-[var(--text-secondary)]">
                      {doc.historical_date}
                    </td>
                    <td className="py-3 pl-3 text-right font-mono">
                      {doc.processing_state === 'FAILED' ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            echoApi.retryDocument(doc.id).then(loadDocuments);
                          }}
                          className="text-[var(--accent-warning)] hover:underline inline-flex items-center gap-1"
                        >
                          <RefreshCw className="w-3 h-3" /> Retry
                        </button>
                      ) : (
                        <span className="text-[var(--accent-primary)]">
                          {doc.processing_state}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

// ============================================================================
// K — UNIFIED KNOWLEDGE VAULT & INGESTION STUDIO
// ============================================================================

interface KnowledgeVaultViewProps {
  onInspect: (payload: ContextInspectorPayload) => void;
  refreshTrigger: number;
  userRole?: UserRole;
  onIngestComplete?: () => void;
}

const CATEGORIES: ('ALL' | KnowledgeCategory)[] = [
  'ALL',
  'PROBLEM',
  'SOLUTION',
  'DECISION',
  'FACT',
  'LESSON_LEARNED',
  'RISK',
  'UNRESOLVED_ISSUE',
  'EVENT',
];

export const KnowledgeVaultView: React.FC<KnowledgeVaultViewProps> = ({
  onInspect,
  refreshTrigger,
  userRole = 'ADMIN',
  onIngestComplete,
}) => {
  const [vaultTab, setVaultTab] = useState<'memories' | 'upload'>('memories');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('ALL');
  const [verificationFilter, setVerificationFilter] = useState<string>('ALL');
  const [searchMode, setSearchMode] = useState<'HYBRID' | 'LEXICAL'>('HYBRID');
  const [sortBy, setSortBy] = useState<string>('RELEVANCE');
  const [items, setItems] = useState<(KnowledgeItem & { hybrid_score?: number })[]>([]);
  const [extractedTerms, setExtractedTerms] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const loadKnowledge = async () => {
    setLoading(true);
    try {
      const res = await echoApi.getKnowledgeVault({
        q: query,
        category,
        verificationStatus: verificationFilter,
        mode: searchMode,
        sort: sortBy,
      });
      setItems(Array.isArray(res?.items) ? res.items : []);
      setExtractedTerms(res?.search_metadata?.extracted_terms || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadKnowledge();
  }, [category, verificationFilter, searchMode, sortBy, refreshTrigger]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1440px] mx-auto min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-color)] min-w-0">
        <div className="space-y-1.5 min-w-0">
          <div className="text-xs font-mono text-[var(--accent-primary)]">
            LUMENVERSE KNOWLEDGE VAULT · HYBRID RETRIEVAL & 9-STAGE INGESTION
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Organizational Knowledge Vault
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-3xl">
            Search across extracted facts, historical problems, verified solutions, decisions, lessons learned, and source documents—or upload new files into the 9-stage extraction pipeline.
          </p>
        </div>

        {/* Vault Mode Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={() => setVaultTab('memories')}
            className={`flex-1 sm:flex-initial lumen-btn lumen-btn-sm ${
              vaultTab === 'memories'
                ? 'lumen-btn-primary'
                : 'lumen-btn-ghost'
            }`}
          >
            <Database className="w-3.5 h-3.5 shrink-0" />
            <span>Memory & Document Vault</span>
          </button>
          <button
            type="button"
            onClick={() => setVaultTab('upload')}
            className={`flex-1 sm:flex-initial lumen-btn lumen-btn-sm ${
              vaultTab === 'upload'
                ? 'lumen-btn-primary'
                : 'lumen-btn-ghost'
            }`}
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>Upload & 9-Stage Ingestion</span>
          </button>
        </div>
      </div>

      {vaultTab === 'upload' ? (
        <IngestionView
          embedded
          onInspect={onInspect}
          userRole={userRole}
          onIngestComplete={() => {
            loadKnowledge();
            onIngestComplete?.();
          }}
        />
      ) : (
        <>
          {/* Search & Filter Controls */}
          <section className="p-4 sm:p-5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4 min-w-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadKnowledge();
              }}
              className="flex flex-col md:flex-row gap-3 min-w-0"
            >
              <div className="relative flex-1 min-w-0">
                <label htmlFor="vault-search-input" className="sr-only">
                  Search organizational knowledge vault
                </label>
                <Search className="w-4 h-4 text-[var(--accent-primary)] absolute left-3.5 top-3" />
                <input
                  id="vault-search-input"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by semantic concept, root cause, error code, or technology (e.g., pgbouncer timeout, kafka rebalance, tenant isolation)..."
                  className="w-full min-w-0 pl-10 pr-4 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] text-sm focus:border-[var(--accent-primary)] outline-none"
                />
              </div>

              {/* Search Mode Segmented Control */}
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] shrink-0">
                <button
                  type="button"
                  onClick={() => setSearchMode('HYBRID')}
                  className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    searchMode === 'HYBRID'
                      ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Hybrid Semantic + FTS
                </button>
                <button
                  type="button"
                  onClick={() => setSearchMode('LEXICAL')}
                  className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    searchMode === 'LEXICAL'
                      ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Exact Full-Text
                </button>
              </div>

              <button
                type="submit"
                className="min-h-[40px] px-5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold text-xs whitespace-nowrap shrink-0"
              >
                Search Vault
              </button>
            </form>

            {/* Interactive Category Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-color)]">
              <div className="flex flex-wrap items-center gap-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-colors whitespace-nowrap ${
                      category === cat
                        ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label htmlFor="vault-verification-filter" className="sr-only">
                  Filter by verification status
                </label>
                <select
                  id="vault-verification-filter"
                  value={verificationFilter}
                  onChange={(e) => setVerificationFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] font-mono text-xs"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="VERIFIED">VERIFIED Only</option>
                  <option value="UNVERIFIED">UNVERIFIED Only</option>
                  <option value="CONTRADICTED">CONTRADICTED / Conflicting</option>
                  <option value="OUTDATED">OUTDATED</option>
                </select>

                <label htmlFor="vault-sort-select" className="sr-only">
                  Sort knowledge records
                </label>
                <select
                  id="vault-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] font-mono text-xs"
                >
                  <option value="RELEVANCE">Sort: Relevance</option>
                  <option value="DATE_DESC">Sort: Newest Date</option>
                  <option value="CONFIDENCE_DESC">Sort: Highest Confidence</option>
                </select>
              </div>
            </div>

            {extractedTerms.length > 0 && (
              <div className="text-xs font-mono text-[var(--text-secondary)]">
                Hybrid Query Normalization Terms: {extractedTerms.join(' · ')}
              </div>
            )}
          </section>

          {/* Vault Results List */}
          {loading ? (
            <div className="space-y-3 animate-pulse">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-28 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)]"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="p-12 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] text-center space-y-2">
              <Database className="w-8 h-8 text-[var(--accent-primary)] mx-auto" />
              <div className="text-base font-bold text-[var(--text-primary)]">
                No Matching Organizational Memory Records
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Adjust your category or status filter, or switch to the Upload tab to ingest new historical documents.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  onClick={() =>
                    onInspect({
                      type: 'KNOWLEDGE',
                      title: item.title,
                      subtitle: `${item.category} · ${item.project_name} · ${item.relevant_date}`,
                      knowledgeItem: item,
                    })
                  }
                  className="p-5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors space-y-2.5"
                >
                  {/* Unboxed Metadata Line */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono font-bold text-[var(--accent-primary)]">
                        {item.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[var(--text-primary)]">
                        {item.project_name}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.department_name || 'Core Platform'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{item.relevant_date}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">v{item.version || 1}</span>
                    </div>

                    <div className="flex items-center gap-3 font-mono text-xs">
                      {typeof item.hybrid_score === 'number' && (
                        <span className="text-[var(--accent-ai)] tabular-nums">
                          {Math.round(item.hybrid_score * 100)}% match
                        </span>
                      )}
                      <span className="tabular-nums">
                        {Math.round(item.confidence_score * 100)}% confidence
                      </span>
                      <span
                        className={`flex items-center gap-1 font-semibold ${
                          item.verification_status === 'VERIFIED'
                            ? 'text-[var(--accent-primary)]'
                            : item.verification_status === 'CONTRADICTED'
                            ? 'text-[var(--accent-warning)]'
                            : 'text-[var(--accent-ai)]'
                        }`}
                      >
                        {item.verification_status === 'VERIFIED' ? (
                          <ShieldCheck className="w-3.5 h-3.5" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        )}
                        {item.verification_status}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {item.title}
                  </h3>

                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {item.content}
                  </p>

                  {item.contradiction_note && (
                    <div className="p-2.5 rounded-xl border border-[var(--accent-warning)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)] flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-[var(--accent-warning)] shrink-0" />
                      <span>
                        <strong>Contradiction Audit Notice:</strong> {item.contradiction_note}
                      </span>
                    </div>
                  )}

                  <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)] font-mono">
                    <span>
                      Source: {item.source_document_title} ({item.source_location})
                    </span>
                    <span>
                      {item.tags && item.tags.length > 0 ? `Tags: ${item.tags.join(' · ')}` : ''}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
