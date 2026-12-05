import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileText,
  MessageSquare,
  PanelRightClose,
  PanelRightOpen,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { echoApi } from '../services/api.ts';
import {
  CitationReference,
  DiscoveryReport,
  DocumentRecord,
  GraphEntity,
  KnowledgeComment,
  KnowledgeItem,
  UserRole,
  VerificationStatus,
} from '../types/echo.ts';

export interface ContextInspectorPayload {
  type: 'CITATION' | 'DOCUMENT' | 'KNOWLEDGE' | 'ENTITY';
  title: string;
  subtitle?: string;
  documentId?: string;
  knowledgeItem?: KnowledgeItem;
  citation?: CitationReference;
  entity?: GraphEntity;
}

interface RightIntelligencePanelProps {
  payload: ContextInspectorPayload | null;
  onClose: () => void;
  userRole: UserRole;
  onVerificationUpdated: () => void;
  onNavigateToModule: (moduleKey: string) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  ambientData?: {
    organizational_insights?: {
      id: string;
      title: string;
      metric: string;
      summary: string;
      status: 'SUCCESS' | 'WARNING' | 'INFO';
    }[];
    recent_memories?: KnowledgeItem[];
    recent_documents?: DocumentRecord[];
    recent_discoveries?: DiscoveryReport[];
  };
  onInspectPayload?: (payload: ContextInspectorPayload) => void;
}

export const RightIntelligencePanel: React.FC<RightIntelligencePanelProps> = ({
  payload,
  onClose,
  userRole,
  onVerificationUpdated,
  onNavigateToModule,
  collapsed = false,
  onToggleCollapse,
  ambientData,
  onInspectPayload,
}) => {
  const [ambientTab, setAmbientTab] = useState<
    'insights' | 'memories' | 'documents' | 'discoveries'
  >('insights');

  const [docDetail, setDocDetail] = useState<{
    document: DocumentRecord;
    chunks: { id: string; chunk_index: number; source_location: string; content: string }[];
    knowledge: KnowledgeItem[];
  } | null>(null);
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [comments, setComments] = useState<KnowledgeComment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const targetDocId =
    payload?.documentId ||
    payload?.citation?.document_id ||
    payload?.knowledgeItem?.source_document_id ||
    payload?.entity?.source_document_id ||
    undefined;

  const targetKnowledgeId =
    payload?.knowledgeItem?.id || payload?.citation?.knowledge_id || undefined;

  useEffect(() => {
    setStatusMessage(null);
    if (!targetDocId) {
      setDocDetail(null);
      return;
    }
    let mounted = true;
    setLoadingDoc(true);
    echoApi
      .getDocumentDetail(targetDocId)
      .then((res) => {
        if (mounted) setDocDetail(res);
      })
      .catch(() => {
        if (mounted) setDocDetail(null);
      })
      .finally(() => {
        if (mounted) setLoadingDoc(false);
      });

    echoApi
      .getWorkspace()
      .then((ws) => {
        if (!mounted) return;
        const relId = targetKnowledgeId || targetDocId;
        setComments(
          (Array.isArray(ws?.comments) ? ws.comments : []).filter((c) => c.target_id === relId)
        );
      })
      .catch(() => { });

    return () => {
      mounted = false;
    };
  }, [targetDocId, targetKnowledgeId]);

  const handleUpdateVerification = async (newStatus: VerificationStatus) => {
    if (!targetKnowledgeId) return;
    setVerifying(true);
    setStatusMessage(null);
    try {
      await echoApi.verifyKnowledgeItem(targetKnowledgeId, newStatus);
      setStatusMessage(`Record status updated to ${newStatus}.`);
      onVerificationUpdated();
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Verification update failed.');
    } finally {
      setVerifying(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = targetKnowledgeId || targetDocId;
    if (!targetId || !newComment.trim()) return;
    try {
      const res = await echoApi.addComment({
        targetType: targetKnowledgeId ? 'KNOWLEDGE' : 'DOCUMENT',
        targetId,
        content: newComment.trim(),
      });
      setComments((prev) => [res.comment, ...prev]);
      setNewComment('');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to post comment.');
    }
  };

  // Ambient right sidebar removed from website layout; panel opens on-demand as a slide-over Provenance Drawer when inspecting a citation/document/entity.
  if (!payload) {
    return null;
  }

  // Collapsed state on desktop when no active payload is inspected
  if (collapsed && !payload) {
    return (
      <aside className="hidden xl:flex w-12 shrink-0 flex-col items-center py-4 border-l border-[var(--border-color)] bg-[var(--bg-sidebar)] justify-between">
        <button
          onClick={onToggleCollapse}
          className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-surface)] transition-colors"
          title="Expand AI Intelligence Panel"
          aria-label="Expand AI Intelligence Panel"
        >
          <PanelRightOpen className="w-4 h-4" />
        </button>
        <div
          className="text-[10px] font-mono tracking-widest text-[var(--text-secondary)] uppercase"
          style={{ writingMode: 'vertical-rl' }}
        >
          AI INTELLIGENCE PANEL
        </div>
        <Sparkles className="w-4 h-4 text-[var(--accent-ai)]" />
      </aside>
    );
  }

  // Ambient AI Intelligence Panel (Contextual Insights, Related Memories, Source Documents, Recent Discoveries)
  if (!payload) {
    const insights = Array.isArray(ambientData?.organizational_insights)
      ? ambientData!.organizational_insights
      : [];
    const memories = Array.isArray(ambientData?.recent_memories)
      ? ambientData!.recent_memories
      : [];
    const docs = Array.isArray(ambientData?.recent_documents)
      ? ambientData!.recent_documents
      : [];
    const discoveries = Array.isArray(ambientData?.recent_discoveries)
      ? ambientData!.recent_discoveries
      : [];

    return (
      <>
        {/* Overlay backdrop when Ambient Panel is toggled open on <xl screens */}
        {onToggleCollapse && (
          <div
            className="fixed inset-0 z-40 bg-black/65 backdrop-blur-xs xl:hidden"
            onClick={onToggleCollapse}
            aria-hidden="true"
          />
        )}
        <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-sm shadow-2xl xl:static xl:z-auto xl:w-80 xl:shadow-none flex shrink-0 flex-col border-l border-[var(--border-color)] bg-[var(--bg-sidebar)] h-full overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--border-color)]">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--accent-ai)]" />
              <h2 className="text-xs font-bold tracking-tight text-[var(--text-primary)]">
                AI Intelligence Panel
              </h2>
            </div>
            {onToggleCollapse && (
              <button
                onClick={onToggleCollapse}
                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors"
                title="Collapse AI Intelligence Panel"
                aria-label="Collapse AI Intelligence Panel"
              >
                <PanelRightClose className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* 4 Ambient Intelligence Tabs */}
          <div className="grid grid-cols-4 gap-1 p-2 border-b border-[var(--border-color)] bg-[var(--bg-surface)] text-[10px] font-mono">
            {(
              [
                { id: 'insights', label: 'Insights' },
                { id: 'memories', label: 'Memories' },
                { id: 'documents', label: 'Sources' },
                { id: 'discoveries', label: 'Recovered' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setAmbientTab(t.id)}
                className={`py-1.5 px-1 rounded-lg text-center transition-colors truncate ${ambientTab === t.id
                  ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            {ambientTab === 'insights' && (
              <div className="space-y-3">
                <div className="text-[11px] font-mono text-[var(--accent-ai)]">
                  CONTEXTUAL INSIGHTS
                </div>
                {insights.map((ins) => (
                  <div
                    key={ins.id}
                    className="p-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[var(--text-primary)]">{ins.title}</span>
                      <span
                        className={`font-mono text-[10px] ${ins.status === 'WARNING'
                          ? 'text-[var(--accent-warning)]'
                          : 'text-[var(--accent-primary)]'
                          }`}
                      >
                        {ins.status}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-[var(--accent-primary)] tabular-nums">
                      {ins.metric}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                      {ins.summary}
                    </p>
                  </div>
                ))}

                <div className="p-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-2">
                  <div className="font-mono text-[11px] text-[var(--accent-primary)]">
                    PROVENANCE INSPECTOR
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                    Click any citation chip, memory card, constellation node, or timeline event to load its verbatim document chunks and verification controls here.
                  </p>
                </div>
              </div>
            )}

            {ambientTab === 'memories' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--accent-primary)]">
                  <span>RELATED MEMORIES</span>
                  <button
                    onClick={() => onNavigateToModule('vault')}
                    className="hover:underline text-[var(--accent-ai)]"
                  >
                    Vault →
                  </button>
                </div>
                {memories.map((m) => (
                  <button
                    key={m.id}
                    onClick={() =>
                      onInspectPayload?.({
                        type: 'KNOWLEDGE',
                        title: m.title,
                        subtitle: `${m.project_name} · ${m.relevant_date}`,
                        knowledgeItem: m,
                      })
                    }
                    className="w-full p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-left space-y-1 transition-colors"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-secondary)]">
                      <span className="text-[var(--accent-primary)]">{m.category}</span>
                      <span>{m.relevant_date}</span>
                    </div>
                    <div className="font-bold text-[var(--text-primary)] line-clamp-1">
                      {m.title}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2">
                      {m.excerpt || m.content}
                    </p>
                  </button>
                ))}
              </div>
            )}

            {ambientTab === 'documents' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--accent-primary)]">
                  <span>SOURCE DOCUMENTS</span>
                  <button
                    onClick={() => onNavigateToModule('vault')}
                    className="hover:underline text-[var(--accent-ai)]"
                  >
                    Library →
                  </button>
                </div>
                {docs.map((d) => (
                  <button
                    key={d.id}
                    onClick={() =>
                      onInspectPayload?.({
                        type: 'DOCUMENT',
                        title: d.title,
                        subtitle: `${d.project_name} · ${d.file_type}`,
                        documentId: d.id,
                      })
                    }
                    className="w-full p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-left space-y-1 transition-colors"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-[var(--accent-ai)]">{d.file_type}</span>
                      <span className="text-[var(--accent-primary)]">{d.processing_state}</span>
                    </div>
                    <div className="font-bold text-[var(--text-primary)] line-clamp-1">
                      {d.title}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">
                      {d.project_name} · {d.historical_date}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {ambientTab === 'discoveries' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--accent-primary)]">
                  <span>RECENT DISCOVERIES</span>
                  <button
                    onClick={() => onNavigateToModule('discovery')}
                    className="hover:underline text-[var(--accent-ai)]"
                  >
                    Portal →
                  </button>
                </div>
                {discoveries.map((disc) => (
                  <button
                    key={disc.id}
                    onClick={() => onNavigateToModule('discovery')}
                    className="w-full p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-left space-y-1 transition-colors"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-[var(--accent-primary)] tabular-nums">
                        {Math.round(disc.confidence_score * 100)}% Match
                      </span>
                      <span className="text-[var(--text-secondary)]">
                        {disc.created_at.slice(0, 10)}
                      </span>
                    </div>
                    <div className="font-bold text-[var(--text-primary)] line-clamp-2">
                      "{disc.query_problem}"
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </>
    );
  }

  const canVerify = userRole === 'ADMIN' || userRole === 'MANAGER' || userRole === 'ENGINEER';

  return (
    <>
      {/* Overlay backdrop when Evidence Inspector Drawer is open */}
      <div
        className="fixed inset-0 z-40 bg-black/65 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-md shadow-2xl shrink-0 flex flex-col border-l border-[var(--border-color)] bg-[var(--bg-sidebar)] h-full overflow-y-auto lumen-enter">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-color)] sticky top-0 bg-[var(--bg-sidebar)] z-10">
          <div className="min-w-0 pr-2">
            <span className="text-xs font-mono text-[var(--accent-primary)]">
              {payload.type} PROVENANCE
            </span>
            <h2 className="text-sm font-bold text-[var(--text-primary)] truncate">
              {payload.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] flex items-center justify-center transition-colors shrink-0"
            aria-label="Close contextual intelligence panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6 text-xs">
          {/* Metadata Summary */}
          <div className="space-y-2 pb-4 border-b border-[var(--border-color)]">
            <div className="flex flex-wrap items-center gap-1.5 text-[var(--text-secondary)]">
              {payload.citation && (
                <>
                  <span className="font-medium text-[var(--accent-primary)] font-mono">
                    {payload.citation.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{payload.citation.source_location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {Math.round(payload.citation.confidence_score * 100)}% confidence
                  </span>
                </>
              )}
              {payload.knowledgeItem && (
                <>
                  <span className="font-medium text-[var(--accent-primary)] font-mono">
                    {payload.knowledgeItem.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{payload.knowledgeItem.source_location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    v{payload.knowledgeItem.version || 1}
                  </span>
                </>
              )}
              {payload.subtitle && <span>{payload.subtitle}</span>}
            </div>

            {(payload.citation?.excerpt || payload.knowledgeItem?.excerpt) && (
              <div className="mt-3 p-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-1.5">
                <div className="flex items-center justify-between text-[var(--accent-primary)] font-mono">
                  <span>VERBATIM SOURCE EXCERPT</span>
                  <span>
                    {payload.citation?.source_location || payload.knowledgeItem?.source_location}
                  </span>
                </div>
                <p className="text-[var(--text-primary)] leading-relaxed italic">
                  "{payload.citation?.excerpt || payload.knowledgeItem?.excerpt}"
                </p>
              </div>
            )}

            {payload.knowledgeItem?.contradiction_note && (
              <div className="mt-3 p-3.5 rounded-xl border border-[var(--accent-warning)] bg-[var(--bg-elevated)] text-[var(--text-primary)] space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-[var(--accent-warning)]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Historical Contradiction Flagged</span>
                </div>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  {payload.knowledgeItem.contradiction_note}
                </p>
              </div>
            )}
          </div>

          {/* Verification Controls */}
          {targetKnowledgeId && (
            <div className="space-y-2.5 pb-4 border-b border-[var(--border-color)]">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)]" />
                  <span>Knowledge Verification State</span>
                </span>
                <span className="font-mono text-[var(--accent-primary)]">
                  {payload.knowledgeItem?.verification_status ||
                    payload.citation?.verification_status ||
                    'VERIFIED'}
                </span>
              </div>
              {canVerify ? (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {(
                    ['VERIFIED', 'UNVERIFIED', 'CONTRADICTED', 'OUTDATED'] as VerificationStatus[]
                  ).map((st) => (
                    <button
                      key={st}
                      disabled={verifying}
                      onClick={() => handleUpdateVerification(st)}
                      className="px-2.5 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] font-mono text-[11px] transition-colors text-left truncate whitespace-nowrap"
                    >
                      Mark {st}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[var(--text-secondary)]">
                  Your current role ({userRole}) has read-only verification permissions.
                </p>
              )}
              {statusMessage && (
                <p className="text-[var(--accent-primary)] font-medium pt-1">{statusMessage}</p>
              )}
            </div>
          )}

          {/* Source Document Provenance & Chunks */}
          <div className="space-y-3 pb-4 border-b border-[var(--border-color)]">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[var(--accent-ai)]" />
                <span>Original Source Document</span>
              </span>
              {docDetail?.document && (
                <span className="font-mono text-[var(--text-secondary)]">
                  {docDetail.document.file_type} · {docDetail.document.historical_date}
                </span>
              )}
            </div>

            {loadingDoc ? (
              <div className="space-y-2 animate-pulse">
                <div className="h-4 bg-[var(--bg-surface)] rounded w-3/4" />
                <div className="h-20 bg-[var(--bg-surface)] rounded" />
              </div>
            ) : docDetail?.document ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-1">
                  <div className="font-semibold text-[var(--text-primary)]">
                    {docDetail.document.title}
                  </div>
                  <div className="text-[var(--text-secondary)] flex flex-wrap items-center gap-1.5">
                    <span>{docDetail.document.project_name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{docDetail.document.filename}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {docDetail.chunks.length} chunks
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                    INDEXED DOCUMENT SECTIONS
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {docDetail.chunks.map((chk) => (
                      <div
                        key={chk.id}
                        className="p-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-1"
                      >
                        <div className="font-mono text-[11px] text-[var(--accent-primary)]">
                          {chk.source_location}
                        </div>
                        <p className="text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                          {chk.content}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-[var(--text-secondary)]">
                Select a record with a linked document to view full section chunks.
              </p>
            )}
          </div>

          {/* Team Review & Annotations */}
          <div className="space-y-3">
            <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Team Annotations & Review Notes</span>
            </div>

            <form onSubmit={handlePostComment} className="flex gap-1.5">
              <label htmlFor="right-panel-comment-input" className="sr-only">
                Add verification note or annotation
              </label>
              <input
                id="right-panel-comment-input"
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add verification note or annotation..."
                className="flex-1 min-w-0 px-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] text-xs"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Post</span>
              </button>
            </form>

            <div className="space-y-2">
              {comments.length === 0 ? (
                <p className="text-[var(--text-secondary)]">
                  No team annotations recorded on this item yet.
                </p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c.id}
                    className="p-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-1"
                  >
                    <div className="flex items-center justify-between text-[var(--text-secondary)]">
                      <span className="font-medium text-[var(--text-primary)]">
                        {c.author_name}
                      </span>
                      <span className="font-mono text-[10px]">
                        {c.author_role} · {c.created_at.slice(0, 10)}
                      </span>
                    </div>
                    <p className="text-[var(--text-secondary)] leading-relaxed">{c.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

interface DemoScenarioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInspectReport: (reportId: string) => void;
  onRefreshDashboard: () => void;
}

export const DemoScenarioModal: React.FC<DemoScenarioModalProps> = ({
  isOpen,
  onClose,
  onInspectReport,
  onRefreshDashboard,
}) => {
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoResult, setDemoResult] = useState<{
    demo_steps: { step: number; title: string; detail: string }[];
    ingested_document_id: string;
    discovery_report: {
      id: string;
      query_problem: string;
      confidence_score: number;
      similar_incidents: {
        incident_id: string;
        problem_title: string;
        previously_successful_solution: string;
        source_document_title: string;
        source_location: string;
        evidence_excerpt: string;
      }[];
    };
  } | null>(null);

  if (!isOpen) return null;

  const handleRunLiveDemo = async () => {
    setRunning(true);
    setError(null);
    try {
      const res = await echoApi.runLiveDemoScenario();
      setDemoResult(res);
      onRefreshDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Live demo execution failed.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="live-demo-modal-title"
    >
      <div className="w-full max-w-3xl rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-[var(--border-color)] bg-[var(--bg-elevated)] gap-2">
          <div className="min-w-0">
            <span className="text-xs font-mono text-[var(--accent-primary)]">
              LUMENVERSE LIVE EXECUTION — 10-STEP PIPELINE
            </span>
            <h2 id="live-demo-modal-title" className="text-base sm:text-lg font-bold">
              Forgotten Knowledge Discovery Live Demonstration
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close live demonstration modal"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          <p className="text-[var(--text-secondary)] leading-relaxed">
            This live demonstration executes the real ingestion, structured extraction, vector indexing, and 14-step Forgotten Knowledge Discovery pipeline against the SQLite organizational memory store.
          </p>

          {!demoResult && (
            <div className="p-5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] space-y-3">
              <div className="font-semibold text-[var(--text-primary)]">
                What this execution performs:
              </div>
              <ol className="list-decimal list-inside space-y-1.5 text-xs text-[var(--text-secondary)]">
                <li>Verifies authenticated Admin session in your active organization workspace.</li>
                <li>
                  Uploads synthetic incident post-mortem{' '}
                  <span className="font-mono text-[var(--text-primary)]">
                    INC-2025-094 (Kubernetes Parquet Export OOMKilled)
                  </span>
                  .
                </li>
                <li>Extracts structured Problem, Verified Solution, and Decision memories.</li>
                <li>Generates semantic embeddings and persists chunks to SQLite.</li>
                <li>Submits a new similar engineering problem to Forgotten Knowledge Discovery.</li>
                <li>
                  Retrieves matching historical incident and proven cursor-streaming solution with page citations.
                </li>
              </ol>
              <div className="pt-2">
                <button
                  onClick={handleRunLiveDemo}
                  disabled={running}
                  className="px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold text-xs hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  {running ? 'Executing 10-Step Pipeline...' : 'Execute Live 10-Step Demo Now'}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl border border-[var(--accent-warning)] text-[var(--accent-warning)] text-xs">
              {error}
            </div>
          )}

          {demoResult && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {demoResult.demo_steps.map((s) => (
                  <div
                    key={s.step}
                    className="p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-[var(--accent-primary)]">
                        STEP {String(s.step).padStart(2, '0')}
                      </span>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    </div>
                    <div className="font-semibold text-xs text-[var(--text-primary)]">
                      {s.title}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                      {s.detail}
                    </p>
                  </div>
                ))}
              </div>

              {demoResult.discovery_report.similar_incidents[0] && (
                <div className="p-4 rounded-xl border border-[var(--accent-primary)] bg-[var(--bg-elevated)] space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono text-[var(--accent-primary)]">
                    <span>RECOVERED HISTORICAL SOLUTION</span>
                    <span>
                      {Math.round(demoResult.discovery_report.confidence_score * 100)}% MATCH CONFIDENCE
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-[var(--text-primary)]">
                    {demoResult.discovery_report.similar_incidents[0].source_document_title}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {demoResult.discovery_report.similar_incidents[0].previously_successful_solution}
                  </p>
                  <div className="text-[11px] font-mono text-[var(--text-secondary)] pt-1">
                    Citation: {demoResult.discovery_report.similar_incidents[0].source_location} — "{demoResult.discovery_report.similar_incidents[0].evidence_excerpt}"
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => {
                    onInspectReport(demoResult.discovery_report.id);
                    onClose();
                  }}
                  className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold text-xs flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>Open Full Discovery Report</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
