import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  History,
  Search,
  ShieldAlert,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { echoApi } from '../services/api.ts';
import { DiscoveryReport } from '../types/echo.ts';
import { ContextInspectorPayload } from './RightIntelligencePanel.tsx';

interface DiscoveryViewProps {
  onInspect: (payload: ContextInspectorPayload) => void;
  selectedReportId?: string | null;
  initialProblem?: string | null;
  onClearInitialProblem?: () => void;
}

const EXAMPLE_PROBLEMS = [
  'Our production PostgreSQL database is repeatedly experiencing connection timeouts and hitting max_connections when downstream webhook callbacks slow down.',
  'Our Kafka consumer group is stuck in a continuous partition rebalance storm and message lag has exceeded 3 million events during document ingestion.',
  'During a cross-AZ network partition, our isolated Redis primary continued accepting writes while Sentinel promoted a replica, causing split-brain session state.',
];

export const DiscoveryView: React.FC<DiscoveryViewProps> = ({
  onInspect,
  selectedReportId,
  initialProblem,
  onClearInitialProblem,
}) => {
  const [problemInput, setProblemInput] = useState(EXAMPLE_PROBLEMS[0]);
  const [analyzing, setAnalyzing] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [reports, setReports] = useState<DiscoveryReport[]>([]);
  const [activeReport, setActiveReport] = useState<DiscoveryReport | null>(null);
  const [feedbackNote, setFeedbackNote] = useState('');
  const [feedbackSaved, setFeedbackSaved] = useState(false);

  const normalizeReport = (rep: DiscoveryReport): DiscoveryReport => ({
    ...rep,
    extracted_entities: Array.isArray(rep?.extracted_entities) ? rep.extracted_entities : [],
    technical_concepts: Array.isArray(rep?.technical_concepts) ? rep.technical_concepts : [],
    pipeline_steps_completed: Array.isArray(rep?.pipeline_steps_completed)
      ? rep.pipeline_steps_completed
      : [],
    similar_incidents: Array.isArray(rep?.similar_incidents) ? rep.similar_incidents : [],
    recommended_actions: Array.isArray(rep?.recommended_actions) ? rep.recommended_actions : [],
    contradiction_warnings: Array.isArray(rep?.contradiction_warnings)
      ? rep.contradiction_warnings
      : [],
  });

  const loadReports = async () => {
    try {
      const res = await echoApi.getDiscoveries();
      const list = Array.isArray(res?.discoveries)
        ? res.discoveries.map(normalizeReport)
        : [];
      setReports(list);
      if (selectedReportId) {
        const match = list.find((r) => r.id === selectedReportId);
        if (match) {
          setActiveReport(match);
          return;
        }
      }
      if (list.length > 0 && !activeReport) {
        setActiveReport(list[0]);
      }
    } catch {
      // ignore initial error
    }
  };

  useEffect(() => {
    loadReports();
  }, [selectedReportId]);

  const executeDiscovery = async (targetProblem: string) => {
    if (!targetProblem.trim()) return;
    setAnalyzing(true);
    setError(null);
    setFeedbackSaved(false);
    setActiveStepIndex(1);

    const stepInterval = setInterval(() => {
      setActiveStepIndex((prev) => (prev < 13 ? prev + 1 : prev));
    }, 140);

    try {
      const res = await echoApi.analyzeProblem(targetProblem.trim());
      clearInterval(stepInterval);
      setActiveStepIndex(14);
      if (res?.report) {
        const safeReport = normalizeReport(res.report);
        setActiveReport(safeReport);
        setReports((prev) => [safeReport, ...(Array.isArray(prev) ? prev : [])]);
      }
    } catch (err) {
      clearInterval(stepInterval);
      setError(err instanceof Error ? err.message : 'Discovery analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  useEffect(() => {
    if (initialProblem && initialProblem.trim()) {
      const p = initialProblem.trim();
      setProblemInput(p);
      onClearInitialProblem?.();
      executeDiscovery(p);
    }
  }, [initialProblem]);

  const handleRunDiscovery = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeDiscovery(problemInput);
  };

  const handleFeedback = async (rating: 'HELPFUL' | 'PARTIAL' | 'NOT_HELPFUL') => {
    if (!activeReport) return;
    try {
      await echoApi.submitDiscoveryFeedback(activeReport.id, rating, feedbackNote);
      setActiveReport({
        ...activeReport,
        feedback_rating: rating,
        feedback_notes: feedbackNote || null,
      });
      setFeedbackSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save feedback.');
    }
  };

  const PIPELINE_STEP_LABELS = [
    '1. Validate input',
    '2. Understand problem semantics',
    '3. Extract entities & technical terms',
    '4. Identify core failure concepts',
    '5. Generate semantic vector representation',
    '6. Search historical organizational memory',
    '7. Retrieve similar historical incidents',
    '8. Retrieve related verified solutions',
    '9. Compare old and new incidents',
    '10. Evaluate relevance & similarity score',
    '11. Check evidence & source provenance',
    '12. Generate structured discovery report',
    '13. Attach verifiable document citations',
    '14. Collect engineer feedback',
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 max-w-[1440px] mx-auto min-w-0">
      {/* Header */}
      <div className="space-y-1.5 pb-6 border-b border-[var(--border-color)]">
        <div className="text-xs font-mono text-[var(--accent-primary)]">
          LUMENVERSE DISCOVERY PORTAL — 14-STEP PROBLEM-TO-SOLUTION ENGINE
        </div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Forgotten Knowledge Discovery
        </h1>
        <p className="text-sm text-[var(--text-secondary)] max-w-3xl">
          Describe a new organizational or engineering problem. ECHO searches your historical memory constellation, verifies whether a past solution actually worked, and cites the exact post-mortem evidence.
        </p>
      </div>

      {/* Central Discovery Portal Console */}
      <section className="p-4 sm:p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4 min-w-0">
        <form onSubmit={handleRunDiscovery} className="space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="discovery-problem-input"
              className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2"
            >
              <Compass className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <span>Describe New Organizational or Technical Problem</span>
            </label>
            <span className="text-xs font-mono text-[var(--accent-primary)]">
              STRICT EVIDENCE PROVENANCE
            </span>
          </div>

          <textarea
            id="discovery-problem-input"
            rows={3}
            value={problemInput}
            onChange={(e) => setProblemInput(e.target.value)}
            placeholder="e.g., Our production database is repeatedly experiencing connection timeouts..."
            className="w-full p-3.5 sm:p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] text-sm leading-relaxed focus:border-[var(--accent-primary)] outline-none transition-colors"
          />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[var(--text-secondary)] mr-1">
                Try incident scenario:
              </span>
              {[
                { label: 'PostgreSQL Connection Timeouts', idx: 0 },
                { label: 'Kafka Partition Rebalance Storm', idx: 1 },
                { label: 'Redis Split-Brain Failover', idx: 2 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setProblemInput(EXAMPLE_PROBLEMS[preset.idx])}
                  className="lumen-chip whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={analyzing}
              className="lumen-btn lumen-btn-md lumen-btn-primary"
            >
              <Search className="w-4 h-4 shrink-0" />
              <span>
                {analyzing ? 'Searching Historical Memory...' : 'Discover Historical Solutions'}
              </span>
            </button>
          </div>
        </form>

        {/* Live 14-Step Progress Bar when running */}
        {analyzing && (
          <div className="pt-4 border-t border-[var(--border-color)] space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[var(--accent-primary)]">
                EXECUTING: {PIPELINE_STEP_LABELS[Math.min(activeStepIndex - 1, 13)]}
              </span>
              <span className="tabular-nums text-[var(--text-secondary)]">
                STEP {activeStepIndex} / 14
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[var(--bg-primary)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent-primary)] transition-all duration-150"
                style={{ width: `${Math.round((activeStepIndex / 14) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl border border-[var(--accent-warning)] text-[var(--accent-warning)] text-xs">
            {error}
          </div>
        )}
      </section>

      {/* Discovery Report Output */}
      {activeReport && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 8 Columns: Structured Discovery Report */}
          <div className="lg:col-span-8 space-y-6">
            {/* Problem Summary & Extracted Concepts */}
            <section className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
                <div>
                  <span className="text-xs font-mono text-[var(--accent-primary)]">
                    DISCOVERY REPORT · {activeReport.id.toUpperCase()}
                  </span>
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">
                    Problem Semantic Synthesis & Provenance Report
                  </h2>
                </div>
                <div className="text-right font-mono">
                  <div className="text-xl font-bold tabular-nums text-[var(--accent-primary)]">
                    {Math.round(activeReport.confidence_score * 100)}% Match Confidence
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {activeReport.similar_incidents.length} Historical Incident(s) Retrieved
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-mono text-[var(--text-secondary)]">
                  SUBMITTED PROBLEM DESCRIPTION
                </div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  "{activeReport.query_problem}"
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-mono text-[var(--accent-ai)]">
                  AI SEMANTIC INTERPRETATION & NORMALIZED SUMMARY
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {activeReport.new_problem_summary}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-color)] text-xs">
                <div>
                  <span className="font-mono text-[11px] text-[var(--text-secondary)] block mb-1">
                    EXTRACTED ENTITIES
                  </span>
                  <div className="text-[var(--accent-primary)] font-mono">
                    {activeReport.extracted_entities.join(' · ') || 'Platform Infrastructure'}
                  </div>
                </div>
                <div>
                  <span className="font-mono text-[11px] text-[var(--text-secondary)] block mb-1">
                    IDENTIFIED TECHNICAL CONCEPTS
                  </span>
                  <div className="text-[var(--accent-ai)] font-mono">
                    {activeReport.technical_concepts.join(' · ') || 'Timeout & Resource Exhaustion'}
                  </div>
                </div>
              </div>
            </section>

            {/* Contradiction Warnings (Solar Coral) */}
            {activeReport.contradiction_warnings.length > 0 && (
              <section className="p-5 rounded-2xl border border-[var(--accent-warning)] bg-[var(--bg-elevated)] space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent-warning)]">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Historical Contradiction / Superseded Guidance Detected</span>
                </div>
                {activeReport.contradiction_warnings.map((warn, idx) => (
                  <p key={idx} className="text-xs text-[var(--text-primary)] leading-relaxed">
                    • {warn}
                  </p>
                ))}
              </section>
            )}

            {/* Matched Historical Incidents, Root Causes, Solutions & Lessons Learned */}
            <section className="space-y-4">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Matched Historical Incidents & Recovered Solutions
              </h3>

              {activeReport.similar_incidents.map((inc) => (
                <div
                  key={inc.incident_id}
                  className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
                    <div className="space-y-1">
                      <div className="text-xs text-[var(--text-secondary)]">
                        <span className="font-mono text-[var(--accent-primary)] font-bold">
                          {inc.incident_id}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{inc.project_name}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{inc.department_name}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">{inc.historical_date}</span>
                      </div>
                      <h4 className="text-base font-bold text-[var(--text-primary)]">
                        {inc.problem_title}
                      </h4>
                    </div>

                    <div className="flex items-center gap-3 font-mono text-xs shrink-0">
                      <span className="text-[var(--accent-primary)] font-bold tabular-nums">
                        {Math.round(inc.similarity_score * 100)}% Similarity
                      </span>
                      <span
                        className={
                          inc.solution_verified
                            ? 'text-[var(--accent-primary)]'
                            : 'text-[var(--accent-warning)]'
                        }
                      >
                        {inc.solution_verified ? 'VERIFIED SOLUTION' : 'UNVERIFIED EVIDENCE'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1.5">
                      <div className="font-mono text-[11px] text-[var(--accent-ai)]">
                        WHY THIS MEMORY IS RELEVANT
                      </div>
                      <p className="text-[var(--text-primary)] leading-relaxed">
                        {inc.similarity_explanation}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <div className="font-mono text-[11px] text-[var(--accent-warning)]">
                        PREVIOUS ROOT CAUSE
                      </div>
                      <p className="text-[var(--text-primary)] leading-relaxed">
                        {inc.previous_root_cause}
                      </p>
                    </div>
                  </div>

                  {/* Previously Successful Solution Box */}
                  <div className="p-4 rounded-xl border border-[var(--accent-primary)]/50 bg-[var(--bg-elevated)] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-[var(--accent-primary)] flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)]" />
                        <span>PREVIOUSLY SUCCESSFUL SOLUTION & LESSON LEARNED</span>
                      </span>
                      <span className="font-mono text-[var(--text-secondary)]">
                        {inc.source_location}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                      {inc.previously_successful_solution}
                    </p>
                  </div>

                  {/* Supporting Document & Verbatim Evidence Excerpt */}
                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs border-t border-[var(--border-color)]">
                    <div className="text-[var(--text-secondary)] truncate">
                      <span className="font-semibold text-[var(--text-primary)]">
                        Source Citation:
                      </span>{' '}
                      {inc.source_document_title} ({inc.source_location})
                    </div>
                    <button
                      onClick={() =>
                        onInspect({
                          type: 'DOCUMENT',
                          title: inc.source_document_title,
                          subtitle: `${inc.source_location} · ${inc.historical_date}`,
                          documentId: inc.source_document_id,
                          citation: {
                            document_id: inc.source_document_id,
                            document_title: inc.source_document_title,
                            source_location: inc.source_location,
                            excerpt: inc.evidence_excerpt,
                            category: 'SOLUTION',
                            verification_status: inc.solution_verified
                              ? 'VERIFIED'
                              : 'UNVERIFIED',
                            confidence_score: inc.similarity_score,
                            relevant_date: inc.historical_date,
                          },
                        })
                      }
                      className="px-3.5 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] text-[var(--accent-primary)] font-semibold flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Open Source Document & Excerpt</span>
                    </button>
                  </div>
                </div>
              ))}
            </section>

            {/* Evidence-Backed Recommended Next Steps */}
            <section className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[var(--accent-ai)]" />
                  <span>Recommended Next Steps</span>
                </h3>
                <span className="text-xs font-mono text-[var(--accent-primary)]">
                  CITED ACTION PLAN
                </span>
              </div>

              <div className="divide-y divide-[var(--border-color)]">
                {activeReport.recommended_actions.map((act) => (
                  <div key={act.step} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                      <span className="font-mono font-bold text-[var(--accent-primary)]">
                        NEXT STEP 0{act.step}
                      </span>
                      <button
                        onClick={() =>
                          onInspect({
                            type: 'DOCUMENT',
                            title: act.supporting_document_title,
                            subtitle: act.source_location,
                            documentId: act.supporting_document_id,
                          })
                        }
                        className="text-[var(--accent-ai)] hover:underline font-mono text-[11px] text-left break-words max-w-full"
                      >
                        [{act.supporting_document_title} · {act.source_location}]
                      </button>
                    </div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {act.action}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Rationale: {act.rationale}
                    </p>
                  </div>
                ))}
              </div>

              {/* Confidence & Evidence Limitations */}
              <div className="p-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] space-y-1 text-xs">
                <div className="font-mono font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  <span>CONFIDENCE & EVIDENCE LIMITATIONS</span>
                </div>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  {activeReport.evidence_limitations}
                </p>
              </div>

              {/* Step 14: User Feedback Collection */}
              <div className="pt-4 border-t border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs min-w-0">
                <div className="space-y-1 min-w-0">
                  <label
                    htmlFor="discovery-feedback-note-input"
                    className="font-semibold text-[var(--text-primary)] block"
                  >
                    Did this historical discovery resolve or clarify your current incident?
                  </label>
                  <input
                    id="discovery-feedback-note-input"
                    type="text"
                    value={feedbackNote}
                    onChange={(e) => setFeedbackNote(e.target.value)}
                    placeholder="Optional verification note..."
                    className="w-full sm:w-72 px-3 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handleFeedback('HELPFUL')}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap ${activeReport.feedback_rating === 'HELPFUL'
                      ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5 shrink-0" />
                    <span>Verified Helpful</span>
                  </button>
                  <button
                    onClick={() => handleFeedback('PARTIAL')}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-medium whitespace-nowrap ${activeReport.feedback_rating === 'PARTIAL'
                      ? 'border-[var(--accent-ai)] bg-[var(--bg-elevated)] text-[var(--accent-ai)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      }`}
                  >
                    Partial Match
                  </button>
                  <button
                    onClick={() => handleFeedback('NOT_HELPFUL')}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap ${activeReport.feedback_rating === 'NOT_HELPFUL'
                      ? 'border-[var(--accent-warning)] bg-[var(--bg-elevated)] text-[var(--accent-warning)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      }`}
                  >
                    <ThumbsDown className="w-3.5 h-3.5 shrink-0" />
                    <span>Not Relevant</span>
                  </button>
                </div>
              </div>
              {feedbackSaved && (
                <p className="text-xs text-[var(--accent-primary)] font-medium">
                  Feedback logged to organizational memory audit trail.
                </p>
              )}
            </section>
          </div>

          {/* Right 4 Columns: 14-Step Pipeline Trace & Historical Discovery Archive */}
          <div className="lg:col-span-4 space-y-6">
            <section className="p-5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-3">
              <div className="text-xs font-mono text-[var(--accent-primary)]">
                14-STEP EXECUTION TRACE
              </div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Discovery Pipeline Audit
              </h3>
              <div className="space-y-1.5 text-xs">
                {activeReport.pipeline_steps_completed.map((stepStr, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between py-1 border-b border-[var(--border-color)]/50 last:border-0 text-[var(--text-secondary)]"
                  >
                    <span className="truncate pr-2">{stepStr}</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  </div>
                ))}
              </div>
            </section>

            <section className="p-5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <History className="w-4 h-4 text-[var(--accent-ai)]" />
                  <span>Previous Discovery Reports</span>
                </h3>
                <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                  {reports.length}
                </span>
              </div>
              <div className="divide-y divide-[var(--border-color)] max-h-80 overflow-y-auto">
                {reports.map((rep) => (
                  <button
                    key={rep.id}
                    onClick={() => setActiveReport(rep)}
                    className={`w-full py-2.5 px-2 text-left rounded-xl transition-colors space-y-1 ${activeReport.id === rep.id
                      ? 'bg-[var(--bg-elevated)]'
                      : 'hover:bg-[var(--bg-elevated)]/60'
                      }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-secondary)]">
                      <span>{rep.created_at.slice(0, 10)}</span>
                      <span className="text-[var(--accent-primary)] tabular-nums">
                        {Math.round(rep.confidence_score * 100)}%
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[var(--text-primary)] line-clamp-2">
                      {rep.query_problem}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
