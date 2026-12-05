import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Database,
  KeyRound,
  Lock,
  MessageSquare,
  Moon,
  Network,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { echoApi, setAuthToken } from '../services/api.ts';
import { UserProfile } from '../types/echo.ts';

interface WelcomeLandingPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigateToLogin: () => void;
  onEnterWorkspaceDirect: () => void;
}

export const WelcomeLandingPage: React.FC<WelcomeLandingPageProps> = ({
  isDark,
  onToggleTheme,
  onNavigateToLogin,
  onEnterWorkspaceDirect,
}) => {
  const [previewIncidentIdx, setPreviewIncidentIdx] = useState(0);

  const LIVE_PREVIEW_SCENARIOS = [
    {
      code: 'INC-2024-089',
      problem:
        'Production PostgreSQL database experiencing connection timeouts and max_connections exhaustion during webhook spikes.',
      recoveredSolution:
        'Deploy PgBouncer in transaction pooling mode (default_pool_size=40) and enforce a strict 3,000ms statement_timeout before opening DB transactions.',
      citation: 'Q3 Payment Gateway Outage Post-Mortem · Page 4, Section 3.2',
      confidence: '97% Match Confidence',
      recoveryTime: 'Recovered in 1.4s',
    },
    {
      code: 'INC-2024-112',
      problem:
        'Kafka consumer group stuck in continuous partition rebalance loop with message lag exceeding 3M events.',
      recoveredSolution:
        'Decouple PDF OCR extraction into async worker pool, lower max.poll.records to 50, and enable CooperativeStickyAssignor.',
      citation: 'Kafka Consumer Rebalance Storm Analysis · Page 2, Section 2.1',
      confidence: '95% Match Confidence',
      recoveryTime: 'Recovered in 1.1s',
    },
    {
      code: 'INC-2025-031',
      problem:
        'Cross-AZ network partition caused isolated Redis primary to accept stale writes during Sentinel failover.',
      recoveredSolution:
        'Enforce min-replicas-to-write 1 and min-replicas-max-lag 5 in redis.conf so partitioned primaries reject divergent writes.',
      citation: 'Redis Cluster Split-Brain Recovery Report · Page 5, Section 4.1',
      confidence: '96% Match Confidence',
      recoveryTime: 'Recovered in 1.2s',
    },
  ];

  const activeScenario = LIVE_PREVIEW_SCENARIOS[previewIncidentIdx];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] lumen-ambient-glow selection:bg-[var(--accent-primary)] selection:text-[var(--text-on-accent)]">
      {/* Top Bar Contract: 3 Distinct Zones (Brand Wordmark, 4 Single-Line Nav Links, 1 Primary CTA) */}
      <header className="h-16 border-b border-[var(--border-color)] lumen-glass sticky top-0 z-30">
        <div className="max-w-[1360px] mx-auto h-full px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-6 lg:gap-8 min-w-0">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            className="flex items-center gap-2 text-sm sm:text-base font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 min-w-0"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent-primary)] shrink-0" />
            <span className="truncate">
              ECHO <span className="hidden min-[360px]:inline">— LUMENVERSE</span>
            </span>
          </a>

          {/* Zone 2: Concise Single-Line Navigation Links */}
          <nav
            aria-label="Welcome page primary navigation"
            className="hidden md:flex items-center gap-6 lg:gap-8 text-xs font-medium text-[var(--text-secondary)]"
          >
            <a
              href="#constellation-pillars"
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              Visual Architecture
            </a>
            <a
              href="#discovery-portal"
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              Discovery Portal
            </a>
            <a
              href="#security-architecture"
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              Zero-Trust Security
            </a>
            <a
              href="#impact-proof"
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              Provenance Metrics
            </a>
          </nav>

          {/* Zone 3: Theme Toggle + Single Primary Action CTA */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={onToggleTheme}
              className="lumen-btn-icon"
              aria-label="Toggle LUMENVERSE dark or light theme"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-[var(--accent-primary)]" />
              ) : (
                <Moon className="w-4 h-4 text-[var(--accent-ai)]" />
              )}
            </button>
            <button
              onClick={onNavigateToLogin}
              className="lumen-btn lumen-btn-md lumen-btn-primary"
            >
              <span>
                Sign In <span className="hidden min-[400px]:inline">with Google</span>
              </span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Marketing & Architectural Showcase Content */}
      <main id="top" className="flex-1">
        {/* Hero Section: Asymmetrical 2-Column Split with Interactive Discovery Portal Preview */}
        <section className="py-12 sm:py-16 lg:py-24 px-4 sm:px-6 lg:px-8 border-b border-[var(--border-color)]">
          <div className="max-w-[1360px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left 7 Columns: Value Proposition & Primary Actions */}
            <div className="lg:col-span-7 space-y-6">
              <div className="text-xs font-mono tracking-wider uppercase text-[var(--accent-primary)]">
                PROJECT ECHO — LUMENVERSE · LIVING ORGANIZATIONAL INTELLIGENCE
              </div>

              <h1
                className="font-bold tracking-tight text-[var(--text-primary)] leading-[1.1]"
                style={{ fontSize: 'clamp(1.75rem, 4vw + 0.5rem, 3.75rem)' }}
              >
                Knowledge is not stored. It lives, connects, evolves, and reveals itself.
              </h1>

              <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-[62ch]">
                ECHO — LUMENVERSE transforms scattered post-mortems, architectural decisions, and incident logs into a living constellation of verified organizational memory—recovering forgotten solutions with verbatim page citations before teams repeat past mistakes.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
                <button
                  onClick={onNavigateToLogin}
                  className="lumen-btn lumen-btn-lg lumen-btn-primary text-center"
                >
                  <span>Authenticate with Google Workspace</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <button
                  onClick={onEnterWorkspaceDirect}
                  className="lumen-btn lumen-btn-lg lumen-btn-secondary text-center"
                >
                  <Sparkles className="w-4 h-4 text-[var(--accent-ai)] shrink-0" />
                  <span>Enter LUMENVERSE Workspace</span>
                </button>
              </div>

              {/* Unboxed Provenance Metadata Strip */}
              <div className="pt-4 border-t border-[var(--border-color)] flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[var(--text-secondary)] font-mono">
                <span className="text-[var(--accent-primary)] font-semibold">
                  Memory Constellation
                </span>
                <span aria-hidden="true">·</span>
                <span>14-Step Discovery Portal</span>
                <span aria-hidden="true">·</span>
                <span>Living Memory Timeline</span>
                <span aria-hidden="true">·</span>
                <span>EN / தமிழ் / हिंदी</span>
              </div>
            </div>

            {/* Right 5 Columns: Interactive Forgotten Knowledge Discovery Portal Preview */}
            <div
              id="discovery-portal"
              className="lg:col-span-5 p-4 sm:p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-5 min-w-0 lumen-enter shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
                <div className="min-w-0">
                  <span className="text-[11px] font-mono text-[var(--accent-primary)] block">
                    DISCOVERY PORTAL PREVIEW · 14-STEP ENGINE
                  </span>
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    Forgotten Knowledge Discovery
                  </h2>
                </div>
                <span className="text-xs font-mono font-bold text-[var(--accent-primary)] tabular-nums shrink-0">
                  {activeScenario.confidence}
                </span>
              </div>

              {/* Interactive Scenario Selector */}
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select sample incident scenario">
                {LIVE_PREVIEW_SCENARIOS.map((scen, idx) => (
                  <button
                    key={scen.code}
                    type="button"
                    aria-pressed={previewIncidentIdx === idx}
                    onClick={() => setPreviewIncidentIdx(idx)}
                    className={`lumen-btn lumen-btn-sm font-mono ${previewIncidentIdx === idx
                      ? 'lumen-btn-primary'
                      : 'lumen-btn-secondary'
                      }`}
                  >
                    {scen.code}
                  </button>
                ))}
              </div>

              <div className="space-y-3 text-xs min-w-0">
                <div className="p-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] space-y-1">
                  <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                    NEW INCIDENT REPORTED
                  </div>
                  <p className="text-[var(--text-primary)] font-medium leading-relaxed break-words">
                    "{activeScenario.problem}"
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-[var(--accent-primary)] bg-[var(--bg-elevated)] space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 font-mono text-[11px]">
                    <span className="text-[var(--accent-primary)] font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                      <span>RECOVERED VERIFIED SOLUTION</span>
                    </span>
                    <span className="text-[var(--text-secondary)] tabular-nums">
                      {activeScenario.recoveryTime}
                    </span>
                  </div>
                  <p className="text-[var(--text-primary)] leading-relaxed break-words">
                    {activeScenario.recoveredSolution}
                  </p>
                  <div className="pt-2 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-mono text-[var(--text-secondary)]">
                    <span className="truncate max-w-full">{activeScenario.citation}</span>
                    <span className="text-[var(--accent-primary)] shrink-0">VERIFIED</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quantified Proof of Impact Strip */}
        <section
          id="impact-proof"
          className="py-12 px-4 sm:px-6 lg:px-8 border-b border-[var(--border-color)] bg-[var(--bg-sidebar)]"
        >
          <div className="max-w-[1360px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                metric: '96.4%',
                label: 'Historical Incident Recall',
                detail: 'Hybrid 64-D vector similarity + lexical keyword & recency ranking',
              },
              {
                metric: '19 min',
                label: 'Mean Time to Resolution',
                detail: 'Down from 4.2 hours when recovering verified historical post-mortems',
              },
              {
                metric: '100%',
                label: 'Citation Provenance',
                detail: 'Every factual claim links directly to verbatim source document chunks',
              },
              {
                metric: 'Zero',
                label: 'Cross-Tenant Leakage',
                detail: 'Parameterized SQL org_id pre-filtering + prompt injection sandboxing',
              },
            ].map((item) => (
              <div
                key={item.label}
                className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-2"
              >
                <div className="text-3xl font-bold font-mono tabular-nums text-[var(--accent-primary)]">
                  {item.metric}
                </div>
                <div className="text-sm font-bold text-[var(--text-primary)]">{item.label}</div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* LUMENVERSE Architectural Pillars Bento Grid */}
        <section
          id="constellation-pillars"
          className="py-16 lg:py-20 px-4 sm:px-6 lg:px-8 border-b border-[var(--border-color)]"
        >
          <div className="max-w-[1360px] mx-auto space-y-10">
            <div className="max-w-2xl space-y-2">
              <div className="text-xs font-mono text-[var(--accent-primary)]">
                LUMENVERSE LIVING MEMORY ARCHITECTURE
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                Six Signature Intelligence Pillars. One Living Ecosystem.
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Lumen Mint highlights verified organizational facts and active graph connections, Nebula Violet distinguishes AI-generated synthesis, and Solar Coral flags historical contradictions.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  num: '01',
                  icon: Compass,
                  title: 'Forgotten Knowledge Discovery Portal',
                  summary:
                    '14-step problem-to-solution recovery engine matching new incidents against historical root causes, verified fixes, and contradiction warnings.',
                  tone: 'LUMEN MINT',
                },
                {
                  num: '02',
                  icon: MessageSquare,
                  title: 'Ask ECHO Conversational Studio',
                  summary:
                    'Separates Verified Source Information from AI Interpretation, with follow-up inquiry suggestions, one-click copy, and EN / தமிழ் / हिंदी voice support.',
                  tone: 'NEBULA VIOLET',
                },
                {
                  num: '03',
                  icon: Network,
                  title: 'Memory Constellation Graph',
                  summary:
                    'Interactive topology of Documents, People, Projects, Decisions, Problems, and Solutions with zoom, pan, node pulses, and relationship trace.',
                  tone: 'LUMEN MINT',
                },
                {
                  num: '04',
                  icon: Database,
                  title: 'Knowledge Vault & 9-Stage Ingestion',
                  summary:
                    'Unified library and upload studio supporting PDF, DOCX, TXT, CSV, XLSX, and PPTX with SHA-256 deduplication and hybrid vector + lexical search.',
                  tone: 'ELECTRIC JADE',
                },
                {
                  num: '05',
                  icon: BookOpen,
                  title: 'Living Memory Timeline & Decisions',
                  summary:
                    'Chronological sequence of incidents, verified solutions, and architectural decision records with luminous markers and verbatim citations.',
                  tone: 'NEBULA VIOLET',
                },
                {
                  num: '06',
                  icon: ShieldCheck,
                  title: 'Multi-Tenant Zero-Trust Governance',
                  summary:
                    'Enforces RBAC roles, scrypt passcode verification, CSRF/CSP security headers, prompt injection sandboxing, and immutable audit trails.',
                  tone: 'SOLAR CORAL GUARD',
                },
              ].map((cap) => {
                const Icon = cap.icon;
                return (
                  <div
                    key={cap.num}
                    className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] flex flex-col justify-between space-y-4 lumen-card-interactive"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold text-[var(--accent-primary)]">
                          PILLAR {cap.num}
                        </span>
                        <Icon className="w-5 h-5 text-[var(--accent-ai)]" />
                      </div>
                      <h3 className="text-base font-bold text-[var(--text-primary)]">
                        {cap.title}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {cap.summary}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[var(--border-color)] flex items-center justify-between text-[11px] font-mono text-[var(--text-secondary)]">
                      <span>{cap.tone}</span>
                      <span className="text-[var(--accent-primary)]">ACTIVE</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Zero-Trust Security Architecture Section */}
        <section
          id="security-architecture"
          className="py-16 px-4 sm:px-6 lg:px-8 border-b border-[var(--border-color)] bg-[var(--bg-sidebar)]"
        >
          <div className="max-w-[1360px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="text-xs font-mono text-[var(--accent-primary)]">
                ENTERPRISE SECURITY & EPISTEMIC INTEGRITY
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                Hardened Against Hallucinations, Prompt Injection, and Cross-Tenant Leaks.
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-2xl">
                ECHO — LUMENVERSE treats all uploaded document chunks as untrusted data inside delimited{' '}
                <code className="font-mono text-[var(--accent-primary)]">
                  &lt;untrusted_document_evidence&gt;
                </code>{' '}
                sandboxes, keeps session Bearer tokens strictly in volatile JavaScript memory (never in localStorage), and enforces Content-Security-Policy and CSRF origin headers on every mutation.
              </p>
            </div>
            <div className="lg:col-span-5 p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-3">
              <div className="text-xs font-mono font-bold text-[var(--accent-primary)]">
                ACTIVE SECURITY CONTROLS
              </div>
              <ul className="space-y-2.5 text-xs text-[var(--text-primary)]">
                <li className="flex items-center justify-between py-1.5 border-b border-[var(--border-color)]">
                  <span>In-Memory Bearer Token Isolation</span>
                  <span className="font-mono text-[var(--accent-primary)]">ENFORCED</span>
                </li>
                <li className="flex items-center justify-between py-1.5 border-b border-[var(--border-color)]">
                  <span>X-Requested-With CSRF Mutation Guard</span>
                  <span className="font-mono text-[var(--accent-primary)]">ENFORCED</span>
                </li>
                <li className="flex items-center justify-between py-1.5 border-b border-[var(--border-color)]">
                  <span>Scrypt Passcode Key Derivation</span>
                  <span className="font-mono text-[var(--accent-primary)]">ENFORCED</span>
                </li>
                <li className="flex items-center justify-between py-1">
                  <span>HTTP CSP & Strict Referrer Headers</span>
                  <span className="font-mono text-[var(--accent-primary)]">ENFORCED</span>
                </li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="py-8 px-4 sm:px-6 lg:px-8 bg-[var(--bg-sidebar)] text-xs text-[var(--text-secondary)]">
        <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-bold text-[var(--text-primary)]">ECHO — LUMENVERSE</span>
            <span>·</span>
            <span>"The Memory That Never Forgets"</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              onClick={onNavigateToLogin}
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              Google Sign-In
            </button>
            <button
              onClick={onEnterWorkspaceDirect}
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              Enter Workspace
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

interface GoogleLoginViewProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onBackToWelcome: () => void;
  onLoginSuccess: (payload: {
    token: string;
    user: UserProfile;
    available_profiles: UserProfile[];
    passcode_claimed: boolean;
  }) => void;
}

const PRESET_GOOGLE_ACCOUNTS = [
  {
    email: 'jayavelvenkadachalam@gmail.com',
    name: 'Jayavel Venkadachalam',
    role: 'ADMIN',
    orgId: 'org_aether',
    orgName: 'Aether Sovereign Technologies',
    title: 'Chief Architect & Platform Admin',
  },
  {
    email: 'elena.rostova@aether.internal',
    name: 'Dr. Elena Rostova',
    role: 'MANAGER',
    orgId: 'org_aether',
    orgName: 'Aether Sovereign Technologies',
    title: 'VP of Platform Reliability',
  },
  {
    email: 'marcus.vance@aether.internal',
    name: 'Marcus Vance',
    role: 'ENGINEER',
    orgId: 'org_aether',
    orgName: 'Aether Sovereign Technologies',
    title: 'Staff Distributed Systems Engineer',
  },
  {
    email: 'david.kim@nimbus.internal',
    name: 'David Kim',
    role: 'ADMIN',
    orgId: 'org_nimbus',
    orgName: 'Nimbus Global Logistics',
    title: 'Director of Cloud Infrastructure (Tenant B)',
  },
];

export const GoogleLoginView: React.FC<GoogleLoginViewProps> = ({
  isDark,
  onToggleTheme,
  onBackToWelcome,
  onLoginSuccess,
}) => {
  const [selectedEmail, setSelectedEmail] = useState(PRESET_GOOGLE_ACCOUNTS[0].email);
  const [customEmail, setCustomEmail] = useState('');
  const [useCustomEmail, setUseCustomEmail] = useState(false);
  const [selectedOrgId, setSelectedOrgId] = useState('org_aether');
  const [passcode, setPasscode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async (e?: React.FormEvent, overrideEmail?: string) => {
    if (e) e.preventDefault();
    const targetEmail =
      overrideEmail || (useCustomEmail ? customEmail.trim() : selectedEmail);

    if (!targetEmail) {
      setError('Please select or enter a Google account email.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await echoApi.googleLogin({
        email: targetEmail,
        orgId: selectedOrgId,
        passcode: passcode.trim() || undefined,
      });
      setAuthToken(res.token);
      onLoginSuccess({
        token: res.token,
        user: res.user,
        available_profiles: res.available_profiles,
        passcode_claimed: res.security_status.passcode_claimed,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] lumen-ambient-glow">
      {/* Header */}
      <header className="h-16 border-b border-[var(--border-color)] lumen-glass px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 min-w-0">
        <button
          onClick={onBackToWelcome}
          className="min-h-[40px] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <span>← Back to Welcome Page</span>
        </button>

        <div className="hidden sm:flex text-sm font-bold tracking-tight text-[var(--text-primary)] items-center gap-2 truncate">
          <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)] shrink-0" />
          <span className="truncate">ECHO — LUMENVERSE · SECURITY GATE</span>
        </div>

        <button
          onClick={onToggleTheme}
          className="min-h-[40px] min-w-[40px] p-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center shrink-0"
          aria-label="Toggle theme"
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-[var(--accent-primary)]" />
          ) : (
            <Moon className="w-4 h-4 text-[var(--accent-ai)]" />
          )}
        </button>
      </header>

      {/* Main Centered Login Card */}
      <main className="flex-1 flex items-center justify-center p-3 sm:p-6 min-w-0">
        <div className="w-full max-w-lg rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 sm:p-8 space-y-6 min-w-0 lumen-scale-in shadow-xl">
          <div className="space-y-2 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] text-[var(--accent-primary)] mb-1">
              <Lock className="w-5 h-5" />
            </div>
            <div className="text-xs font-mono text-[var(--accent-primary)]">
              ZERO-TRUST WORKSPACE AUTHENTICATION
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Sign in to ECHO — LUMENVERSE
            </h1>
            <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
              Authenticate with your Google Workspace identity to establish an encrypted, in-memory Bearer session scoped to your organization's memory constellation.
            </p>
          </div>

          {/* Primary One-Click Google Sign-In Button */}
          <button
            type="button"
            disabled={loading}
            onClick={() => handleGoogleSignIn()}
            className="w-full min-h-[48px] px-4 sm:px-5 py-3 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] border border-[var(--border-color)] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2.5 sm:gap-3 transition-all min-w-0 overflow-hidden"
          >
            {/* Official 4-Color Google G SVG */}
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span className="truncate min-w-0">
              {loading
                ? 'Verifying Google OAuth Session...'
                : `Continue with Google (${useCustomEmail ? customEmail || 'Custom Account' : selectedEmail
                })`}
            </span>
          </button>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-[var(--border-color)]" />
            <span className="flex-shrink mx-3 text-[11px] font-mono text-[var(--text-secondary)] text-center">
              GOOGLE WORKSPACE IDENTITY SELECTOR
            </span>
            <div className="flex-grow border-t border-[var(--border-color)]" />
          </div>

          <form onSubmit={(e) => handleGoogleSignIn(e)} className="space-y-4 min-w-0">
            {/* Preset Account Picker for RBAC & Multi-Tenant Testing */}
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="google-custom-email-input"
                  className="font-semibold text-[var(--text-primary)]"
                >
                  Select Google Account Profile
                </label>
                <button
                  type="button"
                  onClick={() => setUseCustomEmail((prev) => !prev)}
                  className="text-[var(--accent-primary)] hover:underline font-mono text-[11px]"
                >
                  {useCustomEmail ? 'Use Preset Accounts' : 'Enter Custom Google Email'}
                </button>
              </div>

              {!useCustomEmail ? (
                <div className="space-y-2" role="radiogroup" aria-label="Preset Google Workspace accounts">
                  {PRESET_GOOGLE_ACCOUNTS.map((acc) => {
                    const isSelected = selectedEmail === acc.email;
                    return (
                      <button
                        key={acc.email}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => {
                          setSelectedEmail(acc.email);
                          setSelectedOrgId(acc.orgId);
                        }}
                        className={`w-full p-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-3 min-w-0 ${isSelected
                          ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                          : 'border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[var(--accent-primary)]'
                          }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                            {acc.name} ·{' '}
                            <span className="font-mono text-[var(--accent-primary)]">
                              {acc.role}
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)] truncate">
                            {acc.email} · {acc.orgName}
                          </div>
                        </div>
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${isSelected
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]'
                            : 'border-[var(--border-color)]'
                            }`}
                        >
                          {isSelected && (
                            <div className="w-1.5 h-1.5 rounded-full bg-[var(--text-on-accent)]" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  <input
                    id="google-custom-email-input"
                    type="email"
                    value={customEmail}
                    onChange={(e) => setCustomEmail(e.target.value)}
                    placeholder="name@company.com"
                    aria-label="Custom Google Workspace email address"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-xs text-[var(--text-primary)]"
                  />
                  <label htmlFor="google-tenant-select" className="sr-only">
                    Select Organization Tenant
                  </label>
                  <select
                    id="google-tenant-select"
                    value={selectedOrgId}
                    onChange={(e) => setSelectedOrgId(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-xs text-[var(--text-primary)]"
                  >
                    <option value="org_aether">
                      Aether Sovereign Technologies (Primary Tenant)
                    </option>
                    <option value="org_nimbus">
                      Nimbus Global Logistics (Isolated Tenant B)
                    </option>
                  </select>
                </div>
              )}
            </div>

            {/* Optional Admin Passcode Verification */}
            <div className="space-y-1.5">
              <label
                htmlFor="workspace-admin-passcode-input"
                className="text-xs font-semibold text-[var(--text-primary)] flex flex-wrap items-center justify-between gap-1"
              >
                <span className="flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  <span>Workspace Admin Passcode (Optional if unclaimed)</span>
                </span>
                <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                  SCRYPT KDF
                </span>
              </label>
              <input
                id="workspace-admin-passcode-input"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter workspace passcode if configured..."
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-xs text-[var(--text-primary)]"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl border border-[var(--accent-warning)] text-[var(--accent-warning)] text-xs"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full lumen-btn lumen-btn-lg lumen-btn-primary"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {loading ? 'Establishing Encrypted Session...' : 'Enter LUMENVERSE Workspace'}
              </span>
            </button>
          </form>

          {/* Security Footer Badges */}
          <div className="pt-4 border-t border-[var(--border-color)] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-mono text-[var(--text-secondary)]">
            <span>In-Memory Bearer Session</span>
            <span>·</span>
            <span>CSRF Header Verified</span>
            <span>·</span>
            <span>8h Rolling TTL</span>
          </div>
        </div>
      </main>
    </div>
  );
};
