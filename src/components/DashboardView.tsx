import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Compass,
  FileText,
  Layers,
  MessageSquare,
  Network,
  Play,
  RefreshCw,
  Scale,
  Send,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  DashboardMetrics,
  DecisionRecord,
  DiscoveryReport,
  DocumentRecord,
  KnowledgeItem,
  UserProfile,
  UserRole,
} from '../types/echo.ts';
import { ContextInspectorPayload } from './RightIntelligencePanel.tsx';

interface DashboardViewProps {
  loading: boolean;
  error: string | null;
  currentUser?: UserProfile | null;
  data: {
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
  } | null;
  onRefresh: () => void;
  onNavigate: (view: string) => void;
  onInspect: (payload: ContextInspectorPayload) => void;
  onOpenDemoModal: () => void;
  onQuickAsk?: (question: string) => void;
  onQuickDiscover?: (problem: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  loading,
  error,
  currentUser,
  data,
  onRefresh,
  onNavigate,
  onInspect,
  onOpenDemoModal,
  onQuickAsk,
  onQuickDiscover,
}) => {
  const [quickQuestion, setQuickQuestion] = useState('');
  const [quickProblem, setQuickProblem] = useState(
    'Production PostgreSQL database experiencing connection timeouts and max_connections exhaustion during webhook spikes.'
  );

  if (loading && !data) {
    return (
      <div className="p-6 lg:p-8 space-y-6 animate-pulse">
        <div className="h-10 bg-[var(--bg-surface)] rounded-xl w-1/3" />
        <div className="h-24 bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-color)]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-64 bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-color)]" />
          <div className="lg:col-span-5 h-64 bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-color)]" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="p-6 rounded-2xl border border-[var(--accent-warning)] bg-[var(--bg-surface)] space-y-3 max-w-xl">
          <div className="flex items-center gap-2 text-[var(--accent-warning)] font-semibold">
            <AlertCircle className="w-5 h-5" />
            <span>Unable to Load Organizational Memory Overview</span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">{error}</p>
          <button
            onClick={onRefresh}
            className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold text-xs whitespace-nowrap"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const {
    metrics,
    knowledge_growth,
    category_breakdown,
    recent_documents,
    recent_discoveries,
    organizational_insights,
    frequent_problems,
    recent_decisions,
    activity_timeline,
  } = data;

  const maxGrowth = Math.max(1, ...knowledge_growth.map((g) => g.cumulative));
  const knowledgeConnectionsCount =
    metrics.knowledge_memories + metrics.total_documents + metrics.total_decisions;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 max-w-[1440px] mx-auto min-w-0">
      {/* Executive Welcome & Workspace Context Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[var(--border-color)] min-w-0">
        <div className="space-y-1.5 min-w-0">
          <div className="text-xs font-mono text-[var(--accent-primary)] flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)] shrink-0" />
            <span className="truncate">
              ECHO — LUMENVERSE ·{' '}
              {(currentUser?.org_name || 'AETHER SOVEREIGN TECHNOLOGIES').toUpperCase()}
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Living Organizational Memory Overview
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Welcome back{currentUser ? `, ${currentUser.name}` : ''}. Knowledge is connected, verified, and ready for discovery.
          </p>
        </div>

        {/* Contextual Actions Toolbar */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <button
            onClick={onOpenDemoModal}
            className="lumen-btn lumen-btn-md lumen-btn-primary"
          >
            <Play className="w-3.5 h-3.5 fill-current shrink-0" />
            <span>Live 10-Step Demo</span>
          </button>
          <button
            onClick={() => onNavigate('discovery')}
            className="lumen-btn lumen-btn-md lumen-btn-ai"
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span>Discovery Portal</span>
          </button>
          <button
            onClick={() => onNavigate('vault')}
            className="lumen-btn lumen-btn-md lumen-btn-secondary"
          >
            <Upload className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            <span>Knowledge Vault & Upload</span>
          </button>
          <button
            onClick={onRefresh}
            className="lumen-btn-icon"
            title="Refresh live memory metrics"
            aria-label="Refresh live memory metrics"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Cohesive Telemetry Ribbon & Knowledge Health Bar (Deliberate min-[360px]:grid-cols-2 intermediate breakpoint for 320px viewports) */}
      <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] overflow-hidden min-w-0">
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-[var(--border-color)]">
          {[
            {
              label: 'Total Memories',
              value: metrics.knowledge_memories,
              meta: `${metrics.verified_percentage}% verified provenance`,
              target: 'vault',
              tone: 'text-[var(--accent-primary)]',
            },
            {
              label: 'Indexed Documents',
              value: metrics.total_documents,
              meta: '9-stage chunked sources',
              target: 'vault',
              tone: 'text-[var(--text-primary)]',
            },
            {
              label: 'Decisions Captured',
              value: metrics.total_decisions,
              meta: 'ADR context & outcomes',
              target: 'decisions',
              tone: 'text-[var(--accent-ai)]',
            },
            {
              label: 'Knowledge Connections',
              value: knowledgeConnectionsCount,
              meta: 'Constellation nodes & edges',
              target: 'graph',
              tone: 'text-[var(--accent-primary)]',
            },
            {
              label: 'Recovered Solutions',
              value: metrics.recovered_solutions,
              meta: `Across ${metrics.historical_problems} problems`,
              target: 'discovery',
              tone: 'text-[var(--accent-primary)]',
            },
            {
              label: 'Knowledge Health',
              value: `${metrics.verified_percentage}%`,
              meta: `${metrics.unresolved_issues} open risks tracked`,
              target: 'analytics',
              tone: 'text-[var(--accent-primary)]',
            },
          ].map((item) => (
            <button
              key={item.label}
              onClick={() => onNavigate(item.target)}
              className="p-4 bg-[var(--bg-surface)] text-left hover:bg-[var(--bg-elevated)] transition-colors space-y-1 group min-w-0"
            >
              <div className="flex items-center justify-between gap-1 text-[11px] font-mono text-[var(--text-secondary)]">
                <span className="truncate">{item.label}</span>
                <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-[var(--accent-primary)] transition-opacity shrink-0" />
              </div>
              <div className={`text-2xl font-bold font-mono tabular-nums ${item.tone}`}>
                {item.value}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] truncate">{item.meta}</div>
            </button>
          ))}
        </div>

        {/* Integrated Knowledge Health Progress Strip */}
        <div className="px-5 py-3 border-t border-[var(--border-color)] bg-[var(--bg-elevated)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-mono font-semibold text-[var(--accent-primary)]">
              KNOWLEDGE HEALTH INDEX
            </span>
            <span className="text-[var(--text-secondary)]">
              · {metrics.verified_percentage}% of organizational memories carry verified citation provenance
            </span>
          </div>
          <div className="w-full sm:w-64 h-2 rounded-full bg-[var(--bg-primary)] overflow-hidden border border-[var(--border-color)]">
            <div
              className="h-full bg-[var(--accent-primary)] transition-all"
              style={{ width: `${Math.max(12, metrics.verified_percentage)}%` }}
            />
          </div>
        </div>
      </section>

      {/* Signature Interactive Row: Quick Ask ECHO Interface + Forgotten Knowledge Discovery Portal Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 6 Columns: Quick Ask ECHO Conversational Launcher */}
        <section className="lg:col-span-6 p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] flex flex-col justify-between space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-[var(--accent-ai)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>QUICK ASK ECHO · EPISTEMIC ASSISTANT</span>
              </span>
              <button
                onClick={() => onNavigate('ask')}
                className="text-xs font-mono text-[var(--accent-primary)] hover:underline"
              >
                Full Studio →
              </button>
            </div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Interrogate Organizational Memory
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Ask a natural-language question. ECHO separates Verified Facts (Lumen Mint) from AI Synthesis (Nebula Violet) with page citations.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!quickQuestion.trim()) return;
              if (onQuickAsk) {
                onQuickAsk(quickQuestion.trim());
              } else {
                onNavigate('ask');
              }
            }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0"
          >
            <div className="relative flex-1 min-w-0">
              <label htmlFor="dashboard-quick-ask-input" className="sr-only">
                Ask ECHO a question about organizational memory
              </label>
              <MessageSquare className="w-4 h-4 text-[var(--accent-ai)] absolute left-3.5 top-3" />
              <input
                id="dashboard-quick-ask-input"
                type="text"
                value={quickQuestion}
                onChange={(e) => setQuickQuestion(e.target.value)}
                placeholder="e.g., What solutions worked for PostgreSQL connection timeouts?"
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] min-w-0"
              />
            </div>
            <button
              type="submit"
              className="lumen-btn lumen-btn-md lumen-btn-ai"
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>Ask ECHO</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5 pt-1 min-w-0">
            {[
              'What solutions worked for database connection timeouts?',
              'Have we experienced a Kafka rebalance storm before?',
              'Which decisions govern tenant isolation?',
            ].map((sampleQ) => (
              <button
                key={sampleQ}
                type="button"
                onClick={() => {
                  if (onQuickAsk) {
                    onQuickAsk(sampleQ);
                  } else {
                    setQuickQuestion(sampleQ);
                  }
                }}
                className="px-2.5 py-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-elevated)] hover:border-[var(--accent-ai)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors truncate max-w-full"
              >
                {sampleQ}
              </button>
            ))}
          </div>
        </section>

        {/* Right 6 Columns: Forgotten Knowledge Discovery Portal Preview */}
        <section className="lg:col-span-6 p-4 sm:p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] flex flex-col justify-between space-y-4 min-w-0">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono text-[var(--accent-primary)] flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span>SIGNATURE FEATURE · 14-STEP DISCOVERY PORTAL</span>
              </span>
              <button
                onClick={() => onNavigate('discovery')}
                className="text-xs font-mono text-[var(--accent-primary)] hover:underline"
              >
                Open Portal →
              </button>
            </div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Forgotten Knowledge Discovery Preview
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Describe a new problem to recover matching historical incidents, root causes, and verified solutions from your organization's past.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!quickProblem.trim()) return;
              if (onQuickDiscover) {
                onQuickDiscover(quickProblem.trim());
              } else {
                onNavigate('discovery');
              }
            }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0"
          >
            <label htmlFor="dashboard-quick-discover-input" className="sr-only">
              Describe a live operational or architectural problem
            </label>
            <input
              id="dashboard-quick-discover-input"
              type="text"
              value={quickProblem}
              onChange={(e) => setQuickProblem(e.target.value)}
              placeholder="Describe a live operational or architectural problem..."
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              className="lumen-btn lumen-btn-md lumen-btn-primary"
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>Recover Solution</span>
            </button>
          </form>

          <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-secondary)]">
            <span>14-Step Semantic + Lexical Retrieval</span>
            <span className="text-[var(--accent-primary)]">100% Citation Grounded</span>
          </div>
        </section>
      </div>

      {/* Knowledge Evolution & Constellation Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 Columns: Living Memory Evolution & Category Distribution */}
        <section className="lg:col-span-8 p-4 sm:p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-mono text-[var(--accent-primary)]">
                LIVING MEMORY TELEMETRY
              </span>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Organizational Knowledge Evolution & Category Topology
              </h2>
            </div>
            <button
              onClick={() => onNavigate('graph')}
              className="text-xs font-mono text-[var(--accent-primary)] hover:underline flex items-center gap-1 shrink-0"
            >
              <Network className="w-3.5 h-3.5" />
              <span>Explore Constellation →</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* Cumulative Timeline Bar Visualization */}
            <div className="space-y-3">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Cumulative Memory Sequence
              </div>
              <div className="flex items-end gap-3 h-40 pt-4 pb-2 border-b border-[var(--border-color)]">
                {knowledge_growth.map((point) => {
                  const heightPct = Math.max(18, Math.round((point.cumulative / maxGrowth) * 100));
                  return (
                    <div
                      key={point.period}
                      className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                    >
                      <span className="text-[11px] font-mono tabular-nums text-[var(--text-primary)]">
                        {point.cumulative}
                      </span>
                      <div
                        className="w-full rounded-t bg-[var(--accent-primary)] opacity-85 hover:opacity-100 transition-all"
                        style={{ height: `${heightPct}%` }}
                        title={`${point.period}: ${point.cumulative} total memories (+${point.added})`}
                      />
                      <span className="text-[10px] font-mono text-[var(--text-secondary)]">
                        {point.period}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Category Breakdown */}
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Memory Distribution by Semantic Category
              </div>
              <div className="space-y-2">
                {category_breakdown.map((cat) => {
                  const pct = Math.round(
                    (cat.count / Math.max(1, metrics.knowledge_memories)) * 100
                  );
                  return (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-[var(--text-primary)]">{cat.category}</span>
                        <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                          {cat.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[var(--bg-primary)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--accent-ai)] rounded-full"
                          style={{ width: `${Math.max(8, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Right 4 Columns: Knowledge Health & Epistemic Guardrails */}
        <section className="lg:col-span-4 p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Epistemic Health Signals
            </h2>
            <Sparkles className="w-4 h-4 text-[var(--accent-ai)]" />
          </div>
          <div className="divide-y divide-[var(--border-color)]">
            {organizational_insights.map((ins) => (
              <div key={ins.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                <div className="flex items-start justify-between gap-3 text-xs">
                  <span className="font-semibold text-[var(--text-primary)] leading-snug">{ins.title}</span>
                  <span
                    className={`font-mono text-[11px] shrink-0 ${
                      ins.status === 'SUCCESS'
                        ? 'text-[var(--accent-primary)]'
                        : ins.status === 'WARNING'
                        ? 'text-[var(--accent-warning)]'
                        : 'text-[var(--accent-ai)]'
                    }`}
                  >
                    {ins.status}
                  </span>
                </div>
                <div className="text-xs font-mono tabular-nums text-[var(--accent-primary)]">
                  {ins.metric}
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {ins.summary}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Recent Discoveries & Historical Problems */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Forgotten Knowledge Discoveries */}
        <section className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Recent Forgotten Knowledge Discoveries
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Problems matched against historical incidents and verified solutions
              </p>
            </div>
            <button
              onClick={() => onNavigate('discovery')}
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap"
            >
              Discovery Portal →
            </button>
          </div>

          {recent_discoveries.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-xs text-[var(--text-secondary)]">
                No discovery reports executed yet.
              </p>
              <button
                onClick={() => onNavigate('discovery')}
                className="px-3.5 py-1.5 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold text-xs"
              >
                Run First Discovery
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-color)]">
              {recent_discoveries.map((disc) => (
                <div key={disc.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span>
                      {disc.created_by_name} · {disc.created_at.slice(0, 10)}
                    </span>
                    <span className="font-mono tabular-nums text-[var(--accent-primary)]">
                      {Math.round(disc.confidence_score * 100)}% relevance match
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    "{disc.query_problem}"
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {disc.new_problem_summary}
                  </p>
                  {disc.similar_incidents?.[0] && (
                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs min-w-0">
                      <span className="text-[var(--accent-primary)] font-mono truncate max-w-full sm:max-w-[70%]">
                        Recovered: {disc.similar_incidents[0].source_document_title}
                      </span>
                      <button
                        onClick={() =>
                          onInspect({
                            type: 'DOCUMENT',
                            title: disc.similar_incidents[0].source_document_title,
                            subtitle: disc.similar_incidents[0].source_location,
                            documentId: disc.similar_incidents[0].source_document_id,
                          })
                        }
                        className="text-[var(--accent-ai)] hover:underline font-medium whitespace-nowrap shrink-0"
                      >
                        Inspect Evidence
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Historical Problems & Operational Risks */}
        <section className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Historical Problems & Operational Risks
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Click any problem to inspect its root cause and verified source excerpt
              </p>
            </div>
            <button
              onClick={() => onNavigate('vault')}
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap"
            >
              Browse Vault →
            </button>
          </div>

          <div className="divide-y divide-[var(--border-color)]">
            {frequent_problems.map((prob) => (
              <div
                key={prob.id}
                onClick={() =>
                  onInspect({
                    type: 'KNOWLEDGE',
                    title: prob.title,
                    subtitle: `${prob.project_name} · ${prob.relevant_date}`,
                    knowledgeItem: prob,
                  })
                }
                className="py-3 first:pt-0 last:pb-0 space-y-1 cursor-pointer hover:bg-[var(--bg-elevated)] -mx-3 px-3 rounded-xl transition-colors"
              >
                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>
                    {prob.category} · {prob.project_name} · {prob.relevant_date}
                  </span>
                  <span className="font-mono tabular-nums text-[var(--accent-primary)]">
                    {prob.source_location}
                  </span>
                </div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {prob.title}
                </div>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                  {prob.content}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom Row: Recent Documents, Recent Decisions, Living Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Documents */}
        <section className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Indexed Source Documents</span>
            </h2>
            <button
              onClick={() => onNavigate('vault')}
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
            >
              View All
            </button>
          </div>

          <div className="divide-y divide-[var(--border-color)]">
            {recent_documents.map((doc) => (
              <div
                key={doc.id}
                onClick={() =>
                  onInspect({
                    type: 'DOCUMENT',
                    title: doc.title,
                    subtitle: `${doc.project_name} · ${doc.file_type}`,
                    documentId: doc.id,
                  })
                }
                className="py-3 first:pt-0 last:pb-0 space-y-1 cursor-pointer hover:bg-[var(--bg-elevated)] -mx-2 px-2 rounded-xl transition-colors"
              >
                <div className="text-xs font-semibold text-[var(--text-primary)] line-clamp-1">
                  {doc.title}
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>
                    {doc.file_type} · {doc.project_name} · {doc.historical_date}
                  </span>
                  <span className="font-mono text-[var(--accent-primary)]">
                    {doc.processing_state}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Organizational Decisions */}
        <section className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Scale className="w-4 h-4 text-[var(--accent-ai)]" />
              <span>Recent Decisions</span>
            </h2>
            <button
              onClick={() => onNavigate('decisions')}
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
            >
              Decision Ledger
            </button>
          </div>

          <div className="divide-y divide-[var(--border-color)]">
            {recent_decisions.map((dec) => (
              <div
                key={dec.id}
                onClick={() =>
                  onInspect({
                    type: 'DOCUMENT',
                    title: dec.title,
                    subtitle: `${dec.decision_maker} · ${dec.decision_date}`,
                    documentId: dec.source_document_id,
                  })
                }
                className="py-3 first:pt-0 last:pb-0 space-y-1 cursor-pointer hover:bg-[var(--bg-elevated)] -mx-2 px-2 rounded-xl transition-colors"
              >
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {dec.title}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {dec.decision_maker} · {dec.project_name} · {dec.decision_date}
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2">
                  Outcome: {dec.outcome}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Activity Timeline */}
        <section className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Living Activity Stream</span>
            </h2>
            <button
              onClick={() => onNavigate('timeline')}
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
            >
              Timeline
            </button>
          </div>

          <div className="divide-y divide-[var(--border-color)]">
            {activity_timeline.map((act) => (
              <div key={act.id} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono text-[var(--accent-primary)]">{act.action}</span>
                  <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                    {act.created_at.slice(0, 10)}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-primary)] leading-snug">
                  {act.details}
                </p>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {act.actor_name} · {act.actor_role}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
