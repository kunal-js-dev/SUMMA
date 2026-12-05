/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  Clock,
  Command,
  Compass,
  Database,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  MoreVertical,
  Network,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Scale,
  Search,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import {
  AnalyticsView,
  WorkspaceAndSecurityView,
} from './components/AnalyticsAndWorkspaceViews.tsx';
import { AskEchoView } from './components/AskEchoView.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { DiscoveryView } from './components/DiscoveryView.tsx';
import {
  DecisionIntelligenceView,
  KnowledgeGraphView,
  MemoryTimelineView,
} from './components/GraphTimelineDecisionViews.tsx';
import {
  IngestionView,
  KnowledgeVaultView,
} from './components/IngestionAndVaultViews.tsx';
import {
  LumenToastContainer,
  LumenToastItem,
  NotificationCenterDrawer,
  SettingsAndDesignSystemView,
} from './components/LumenDesignSystem.tsx';
import {
  ContextInspectorPayload,
  DemoScenarioModal,
  RightIntelligencePanel,
} from './components/RightIntelligencePanel.tsx';
import {
  GoogleLoginView,
  WelcomeLandingPage,
} from './components/WelcomeAndLoginViews.tsx';
import { echoApi, setAuthToken } from './services/api.ts';
import { SupportedLanguage, UserProfile } from './types/echo.ts';

type ModuleKey =
  | 'dashboard'
  | 'ask'
  | 'discovery'
  | 'vault'
  | 'graph'
  | 'timeline'
  | 'decisions'
  | 'analytics'
  | 'workspace'
  | 'settings'
  | 'ingestion';

type ScreenStage = 'welcome' | 'login' | 'workspace';

const NAVIGATION_MODULES: {
  key: ModuleKey;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  description: string;
}[] = [
  {
    key: 'dashboard',
    label: 'Overview',
    shortLabel: 'Overview',
    icon: LayoutDashboard,
    description: 'Signature LUMENVERSE executive telemetry, quick Ask ECHO, and discovery launcher',
  },
  {
    key: 'ask',
    label: 'Ask ECHO',
    shortLabel: 'Ask ECHO',
    icon: MessageSquare,
    description: 'AI studio conversational workspace with epistemic separation and voice readback',
  },
  {
    key: 'discovery',
    label: 'Forgotten Knowledge',
    shortLabel: 'Discovery',
    icon: Compass,
    description: 'Signature 14-step problem-to-solution historical incident recovery portal',
  },
  {
    key: 'vault',
    label: 'Knowledge Vault',
    shortLabel: 'Vault',
    icon: Database,
    description: 'Unified hybrid repository and 9-stage multi-format document ingestion studio',
  },
  {
    key: 'graph',
    label: 'Knowledge Graph',
    shortLabel: 'Graph',
    icon: Network,
    description: 'Interactive Memory Constellation across 9 entity and 7 relationship types',
  },
  {
    key: 'timeline',
    label: 'Memory Timeline',
    shortLabel: 'Timeline',
    icon: Clock,
    description: 'Living chronological stream of incidents, solutions, and architectural decisions',
  },
  {
    key: 'decisions',
    label: 'Decision Intelligence',
    shortLabel: 'Decisions',
    icon: Scale,
    description: 'Organizational decision ledger with context, reasoning, and verified outcomes',
  },
  {
    key: 'analytics',
    label: 'Analytics',
    shortLabel: 'Analytics',
    icon: BarChart3,
    description: 'Quantitative verification rates, department coverage, and CSV export',
  },
  {
    key: 'workspace',
    label: 'Team Workspace',
    shortLabel: 'Workspace',
    icon: Shield,
    description: 'Tenant isolation, RBAC roles, external connectors, and immutable audit logs',
  },
  {
    key: 'settings',
    label: 'Settings',
    shortLabel: 'Settings',
    icon: Settings,
    description: 'Theme preferences, reduced motion, multilingual defaults, and LUMENVERSE reference',
  },
];

export default function App() {
  // Theme State (LUMENVERSE Void Ink dark-first default with persistent preference)
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('echo_lumenverse_theme');
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch {
      // ignore storage errors
    }
    return true;
  });

  // Reduced Motion Accessibility State
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('echo_lumenverse_reduced_motion') === 'true';
    } catch {
      return false;
    }
  });

  // Default Ask ECHO Language & Voice Readback Preferences
  const [defaultLanguage, setDefaultLanguage] = useState<SupportedLanguage>('en');
  const [voiceReadbackDefault, setVoiceReadbackDefault] = useState<boolean>(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('echo_lumenverse_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    const root = document.documentElement;
    if (reducedMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }
    try {
      window.localStorage.setItem(
        'echo_lumenverse_reduced_motion',
        reducedMotion ? 'true' : 'false'
      );
    } catch {
      // ignore
    }
  }, [reducedMotion]);

  // Entry Flow State: Welcome Page -> Google Login -> Main Workspace
  const [screenStage, setScreenStage] = useState<ScreenStage>('welcome');

  // Auth & Workspace State
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [availableProfiles, setAvailableProfiles] = useState<UserProfile[]>([]);
  const [passcodeClaimed, setPasscodeClaimed] = useState(false);

  // Navigation & UI Panels State
  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1280 : false
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navMenuOpen, setNavMenuOpen] = useState(false);
  const [inspectorPayload, setInspectorPayload] = useState<ContextInspectorPayload | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [selectedDiscoveryReportId, setSelectedDiscoveryReportId] = useState<string | null>(null);
  const [quickAskQuestion, setQuickAskQuestion] = useState<string | null>(null);
  const [quickDiscoveryProblem, setQuickDiscoveryProblem] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Notification Center & Toast Feedback State
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState<LumenToastItem[]>([]);
  const [notifications, setNotifications] = useState<LumenToastItem[]>([
    {
      id: 'init-lumen-1',
      title: 'ECHO — LUMENVERSE Initialized',
      description:
        '64-D vector memory index and epistemic guardrails active across Aether Sovereign Technologies.',
      variant: 'mint',
      timestamp: 'Just now',
    },
    {
      id: 'init-lumen-2',
      title: 'Historical Contradiction Watch',
      description:
        'Solar Coral alert monitoring active for superseded architectural decisions and configuration drift.',
      variant: 'coral',
      timestamp: '2m ago',
    },
  ]);

  const triggerToast = useCallback(
    (payload: Omit<LumenToastItem, 'id' | 'timestamp'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const item: LumenToastItem = {
        ...payload,
        id,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setToasts((prev) => [...prev, item]);
      setNotifications((prev) => [item, ...prev.slice(0, 29)]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  // Dashboard Data State
  const [dashboardData, setDashboardData] = useState<
    Awaited<ReturnType<typeof echoApi.getDashboard>> | null
  >(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setDashboardLoading(true);
    setDashboardError(null);
    try {
      const res = await echoApi.getDashboard();
      setDashboardData(res);
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : 'Failed to load dashboard.');
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  useEffect(() => {
    echoApi
      .bootstrapSession()
      .then((res) => {
        setAuthToken(res.token);
        setCurrentUser(res.user);
        setAvailableProfiles(Array.isArray(res.available_profiles) ? res.available_profiles : []);
        setPasscodeClaimed(Boolean(res.security_status?.passcode_claimed));
        loadDashboard();
      })
      .catch((err) => {
        setDashboardError(
          err instanceof Error ? err.message : 'Failed to initialize ECHO AI session.'
        );
        setDashboardLoading(false);
      });
  }, [loadDashboard]);

  // Keyboard Shortcut for Command Palette (Cmd/Ctrl + K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
        setMobileMenuOpen(false);
        setNotificationDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSwitchUser = async (targetUserId: string) => {
    try {
      const res = await echoApi.switchUser(targetUserId);
      setAuthToken(res.token);
      setCurrentUser(res.user);
      setInspectorPayload(null);
      setRefreshTrigger((prev) => prev + 1);
      loadDashboard();
      triggerToast({
        title: `Switched Workspace Role to ${res.user.name}`,
        description: `Active RBAC posture: ${res.user.role} (${res.user.org_name})`,
        variant: 'mint',
      });
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    try {
      await echoApi.logoutSession();
    } catch {
      // ignore
    }
    setAuthToken(null);
    setInspectorPayload(null);
    setMobileMenuOpen(false);
    setScreenStage('login');
  };

  // Stage 1: Welcome Web Page
  if (screenStage === 'welcome') {
    return (
      <WelcomeLandingPage
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onNavigateToLogin={() => setScreenStage('login')}
        onEnterWorkspaceDirect={() => {
          loadDashboard();
          setScreenStage('workspace');
        }}
      />
    );
  }

  // Stage 2: Google Login & Zero-Trust Authentication Gate
  if (screenStage === 'login') {
    return (
      <GoogleLoginView
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onBackToWelcome={() => setScreenStage('welcome')}
        onLoginSuccess={(payload) => {
          setAuthToken(payload.token);
          setCurrentUser(payload.user);
          setAvailableProfiles(
            Array.isArray(payload.available_profiles) ? payload.available_profiles : []
          );
          setPasscodeClaimed(payload.passcode_claimed);
          setRefreshTrigger((prev) => prev + 1);
          loadDashboard();
          setScreenStage('workspace');
          triggerToast({
            title: `Welcome to LUMENVERSE, ${payload.user.name}`,
            description: 'Zero-trust session established with in-memory bearer token.',
            variant: 'mint',
          });
        }}
      />
    );
  }

  const activeModuleMeta =
    NAVIGATION_MODULES.find((m) => m.key === activeModule) || NAVIGATION_MODULES[0];

  const filteredCommands = NAVIGATION_MODULES.filter((m) =>
    `${m.label} ${m.description}`.toLowerCase().includes(commandQuery.trim().toLowerCase())
  );

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] overflow-hidden min-w-0">
      {/* WCAG 2.2 AA Skip to Main Content Link */}
      <a
        href="#main-workspace-canvas"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[var(--accent-primary)] focus:text-[var(--text-on-accent)] focus:font-bold focus:text-xs"
      >
        Skip to main content
      </a>

      {/* Top Web App Command Bar */}
      <header className="shrink-0 border-b border-[var(--border-color)] bg-[var(--bg-sidebar)] z-30 min-w-0">
        <div className="max-w-[1440px] mx-auto h-14 flex items-center justify-between gap-3 sm:gap-5 px-4 sm:px-6 lg:px-8 min-w-0">
          {/* Zone 1: Three-Dot Navigation Toggle + Brand Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => setNavMenuOpen((prev) => !prev)}
              className={`lumen-btn-icon ${
                navMenuOpen
                  ? '!border-[var(--accent-primary)] !text-[var(--accent-primary)] !bg-[var(--bg-elevated)]'
                  : ''
              }`}
              aria-label="Toggle navigation sidebar"
              aria-expanded={navMenuOpen}
              aria-controls="lumenverse-vertical-sidebar"
              title="Toggle Navigation Menu"
            >
              <MoreVertical className="w-5 h-5" />
            </button>
            <a
              href="#dashboard"
              onClick={(e) => {
                e.preventDefault();
                setActiveModule('dashboard');
              }}
              className="text-sm sm:text-base font-extrabold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 flex items-center gap-2"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent-primary)] lumen-node-pulse shrink-0" />
              <span>ECHO</span>
              <span className="text-xs font-mono font-semibold text-[var(--accent-primary)] hidden sm:inline">
                LUMENVERSE
              </span>
            </a>
          </div>

          {/* Zone 2: Global Command Search Bar */}
          <div className="hidden md:flex items-center flex-1 max-w-lg min-w-0">
            <button
              onClick={() => setCommandPaletteOpen(true)}
              className="w-full h-9 px-3.5 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-xs text-[var(--text-secondary)] flex items-center justify-between transition-colors cursor-pointer"
              title="Open Global Command Search (Cmd/Ctrl + K)"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                <span className="truncate">
                  Search organizational memory, ask ECHO, or jump to module...
                </span>
              </span>
              <kbd className="font-mono text-[10px] text-[var(--text-secondary)] ml-2 shrink-0">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Zone 3: Quick Actions, Demo, Notifications, Theme, Sign Out, Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setCommandPaletteOpen(true)}
              className="md:hidden lumen-btn-icon"
              title="Search & Jump to Module"
              aria-label="Open Global Command Search"
            >
              <Search className="w-4 h-4 text-[var(--accent-primary)]" />
            </button>

            <button
              onClick={() => setDemoModalOpen(true)}
              className="hidden lg:inline-flex lumen-btn lumen-btn-sm lumen-btn-secondary"
              title="Launch Guided 10-Step Demo"
            >
              <Play className="w-3.5 h-3.5 text-[var(--accent-primary)] fill-current" />
              <span>Demo</span>
            </button>

            <button
              onClick={() => setActiveModule('ingestion')}
              className="hidden sm:inline-flex lumen-btn lumen-btn-sm lumen-btn-secondary"
              title="Upload & Ingest Historical Document"
            >
              <Upload className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Ingest</span>
            </button>

            <button
              onClick={() => setNotificationDrawerOpen(true)}
              className="relative lumen-btn-icon"
              title="Open LUMENVERSE Notification Center"
              aria-label="Open Notification Center"
              aria-expanded={notificationDrawerOpen}
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[var(--accent-primary)] text-[var(--text-on-accent)] text-[10px] font-mono font-bold flex items-center justify-center">
                  {notifications.length > 9 ? '9+' : notifications.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsDark((prev) => !prev)}
              className="lumen-btn-icon"
              title={isDark ? 'Switch to Moon Ivory Light Mode' : 'Switch to Void Ink Dark Mode'}
              aria-label="Toggle color theme"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-[var(--accent-primary)]" />
              ) : (
                <Moon className="w-4 h-4 text-[var(--accent-ai)]" />
              )}
            </button>

            <button
              onClick={handleLogout}
              className="hidden sm:inline-flex lumen-btn-icon hover:!text-[var(--accent-warning)]"
              title="Sign out and return to Google Login page"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>

            <button
              onClick={() => setActiveModule('discovery')}
              className="lumen-btn lumen-btn-sm lumen-btn-primary"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>
                Discover <span className="hidden sm:inline">Solution</span>
              </span>
            </button>
          </div>
        </div>

      </header>

      {/* Main Website Workspace Layout */}
      <div className="flex-1 flex overflow-hidden relative min-w-0">
        {/* Slide-Over Backdrop when Vertical Left Sidebar is Open */}
        <div
          className={`fixed inset-0 top-14 z-30 bg-black/45 backdrop-blur-xs transition-opacity duration-200 ${
            navMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
          onClick={() => setNavMenuOpen(false)}
          aria-hidden="true"
        />

        {/* Vertical Left Sidebar (Toggled by Three-Dot ⋮ Menu Icon) */}
        <aside
          id="lumenverse-vertical-sidebar"
          aria-label="Workspace module navigation"
          aria-hidden={!navMenuOpen}
          className={`fixed top-14 bottom-0 left-0 z-40 w-64 max-w-[85vw] flex flex-col border-r border-[var(--border-color)] bg-[var(--bg-sidebar)] shadow-2xl transition-transform duration-200 ease-out ${
            navMenuOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
          }`}
        >
          {/* 10 Navigation Items Vertically in a Single Standing Column */}
          <nav
            aria-label="Vertical workspace navigation"
            className="flex-1 overflow-y-auto p-3 flex flex-col justify-between gap-1"
          >
            <div className="flex flex-col gap-1">
              {NAVIGATION_MODULES.map((mod) => {
                const Icon = mod.icon;
                const isActive =
                  activeModule === mod.key ||
                  (mod.key === 'vault' && activeModule === 'ingestion');
                return (
                  <button
                    key={mod.key}
                    type="button"
                    onClick={() => setActiveModule(mod.key)}
                    className={`w-full min-h-[42px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] font-bold border border-[var(--border-color)] shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]/70'
                    }`}
                    title={mod.description}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                      }`}
                    />
                    <span className="truncate">{mod.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </aside>

        {/* CENTER: Main Intelligent Canvas */}
        <main
          id="main-workspace-canvas"
          className={`flex-1 flex flex-col bg-[var(--bg-primary)] min-w-0 ${
            activeModule === 'ask' ? 'overflow-hidden' : 'overflow-y-auto'
          }`}
        >
          {/* Sub-Toolbar with Breadcrumb Context & Active User Role */}
          <div className="border-b border-[var(--border-color)] bg-[var(--bg-surface)]/50 shrink-0 min-w-0">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 text-[var(--text-secondary)] min-w-0 max-w-full">
                <button
                  onClick={() => setScreenStage('welcome')}
                  className="font-mono text-[var(--accent-primary)] hover:underline truncate max-w-[180px] sm:max-w-none cursor-pointer"
                  title="Return to ECHO — LUMENVERSE Welcome Page"
                >
                  {currentUser?.org_name || 'Aether Sovereign Technologies'}
                </button>
                <span className="shrink-0">/</span>
                <span className="font-semibold text-[var(--text-primary)] truncate">
                  {activeModule === 'ingestion' ? 'Document Ingestion Studio' : activeModuleMeta.label}
                </span>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--text-secondary)] min-w-0">
                <span className="hidden lg:inline truncate">
                  "Knowledge is not stored. It lives, connects, evolves, and reveals itself."
                </span>
                <span className="hidden lg:inline">·</span>
                <button
                  onClick={() => setActiveModule('workspace')}
                  className="text-[var(--accent-ai)] hover:underline truncate cursor-pointer"
                >
                  {currentUser?.name} ({currentUser?.role})
                </button>
              </div>
            </div>
          </div>

          <div key={activeModule} className="flex-1 flex flex-col min-h-0 min-w-0 lumen-enter">
            {activeModule === 'dashboard' && (
            <DashboardView
              loading={dashboardLoading}
              error={dashboardError}
              currentUser={currentUser}
              data={dashboardData}
              onRefresh={loadDashboard}
              onNavigate={(view) => setActiveModule(view as ModuleKey)}
              onInspect={(payload) => {
                setInspectorPayload(payload);
                setRightPanelCollapsed(false);
              }}
              onOpenDemoModal={() => setDemoModalOpen(true)}
              onQuickAsk={(q) => {
                setQuickAskQuestion(q);
                setActiveModule('ask');
              }}
              onQuickDiscover={(p) => {
                setQuickDiscoveryProblem(p);
                setActiveModule('discovery');
              }}
            />
          )}

          {activeModule === 'discovery' && (
            <DiscoveryView
              onInspect={(payload) => {
                setInspectorPayload(payload);
                setRightPanelCollapsed(false);
              }}
              selectedReportId={selectedDiscoveryReportId}
              initialProblem={quickDiscoveryProblem}
              onClearInitialProblem={() => setQuickDiscoveryProblem(null)}
            />
          )}

          {activeModule === 'ask' && (
            <AskEchoView
              onInspect={(payload) => {
                setInspectorPayload(payload);
                setRightPanelCollapsed(false);
              }}
              initialQuestion={quickAskQuestion}
              onClearInitialQuestion={() => setQuickAskQuestion(null)}
              defaultLanguage={defaultLanguage}
              defaultVoiceReadback={voiceReadbackDefault}
            />
          )}

          {activeModule === 'ingestion' && (
            <IngestionView
              onInspect={(payload) => {
                setInspectorPayload(payload);
                setRightPanelCollapsed(false);
              }}
              onIngestComplete={() => {
                setRefreshTrigger((prev) => prev + 1);
                loadDashboard();
                triggerToast({
                  title: 'Document Ingestion & 64-D Vector Indexing Completed',
                  description: 'New organizational memories and citations are now live.',
                  variant: 'mint',
                });
              }}
              userRole={currentUser?.role || 'ADMIN'}
            />
          )}

          {activeModule === 'vault' && (
            <KnowledgeVaultView
              onInspect={(payload) => {
                setInspectorPayload(payload);
                setRightPanelCollapsed(false);
              }}
              refreshTrigger={refreshTrigger}
              userRole={currentUser?.role || 'ADMIN'}
              onIngestComplete={() => {
                setRefreshTrigger((prev) => prev + 1);
                loadDashboard();
                triggerToast({
                  title: 'Document Stored in Knowledge Vault',
                  description: '9-stage extraction pipeline completed with verifiable citations.',
                  variant: 'mint',
                });
              }}
            />
          )}

          {activeModule === 'graph' && (
            <KnowledgeGraphView
              onInspect={(payload) => {
                setInspectorPayload(payload);
                setRightPanelCollapsed(false);
              }}
            />
          )}

          {activeModule === 'timeline' && (
            <MemoryTimelineView
              onInspect={(payload) => {
                setInspectorPayload(payload);
                setRightPanelCollapsed(false);
              }}
            />
          )}

          {activeModule === 'decisions' && (
            <DecisionIntelligenceView
              onInspect={(payload) => {
                setInspectorPayload(payload);
                setRightPanelCollapsed(false);
              }}
              userRole={currentUser?.role || 'ADMIN'}
            />
          )}

          {activeModule === 'analytics' && (
            <AnalyticsView
              onInspect={(payload) => {
                setInspectorPayload(payload);
                setRightPanelCollapsed(false);
              }}
              userRole={currentUser?.role || 'ADMIN'}
            />
          )}

          {activeModule === 'workspace' && currentUser && (
            <WorkspaceAndSecurityView
              currentUser={currentUser}
              availableProfiles={availableProfiles}
              passcodeClaimed={passcodeClaimed}
              onSwitchUser={handleSwitchUser}
              onPasscodeClaimed={() => {
                setPasscodeClaimed(true);
                triggerToast({
                  title: 'Admin Passcode Claimed & Verified',
                  description: 'Session upgraded to full ADMIN privileges.',
                  variant: 'mint',
                });
              }}
            />
          )}

            {activeModule === 'settings' && (
              <SettingsAndDesignSystemView
                isDark={isDark}
                onToggleTheme={() => setIsDark((prev) => !prev)}
                reducedMotion={reducedMotion}
                onToggleReducedMotion={() => setReducedMotion((prev) => !prev)}
                defaultLanguage={defaultLanguage}
                onChangeDefaultLanguage={(lang) => setDefaultLanguage(lang)}
                voiceReadbackDefault={voiceReadbackDefault}
                onToggleVoiceReadbackDefault={() => setVoiceReadbackDefault((prev) => !prev)}
                currentUser={currentUser}
                onTriggerToast={triggerToast}
              />
            )}
          </div>
        </main>

        {/* RIGHT: Collapsible AI Intelligence & Evidence Provenance Panel */}
        <RightIntelligencePanel
          payload={inspectorPayload}
          onClose={() => setInspectorPayload(null)}
          userRole={currentUser?.role || 'ADMIN'}
          onVerificationUpdated={() => {
            setRefreshTrigger((prev) => prev + 1);
            loadDashboard();
            triggerToast({
              title: 'Epistemic Verification Updated',
              description: 'Memory item status recorded in the immutable audit trail.',
              variant: 'mint',
            });
          }}
          onNavigateToModule={(key) => setActiveModule(key as ModuleKey)}
          collapsed={rightPanelCollapsed}
          onToggleCollapse={() => setRightPanelCollapsed((prev) => !prev)}
          ambientData={
            dashboardData
              ? {
                  organizational_insights: dashboardData.organizational_insights,
                  recent_memories: dashboardData.frequent_problems,
                  recent_documents: dashboardData.recent_documents,
                  recent_discoveries: dashboardData.recent_discoveries,
                }
              : undefined
          }
          onInspectPayload={(payload) => {
            setInspectorPayload(payload);
            setRightPanelCollapsed(false);
          }}
        />
      </div>

      {/* Command Palette Modal (Cmd/Ctrl + K) */}
      {commandPaletteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 pt-14 sm:pt-20 p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Global Command Search"
          onClick={() => setCommandPaletteOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden min-w-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-3 border-b border-[var(--border-color)] min-w-0">
              <Command className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <label htmlFor="global-command-palette-input" className="sr-only">
                Jump to any ECHO — LUMENVERSE module or launch Forgotten Discovery
              </label>
              <input
                id="global-command-palette-input"
                type="text"
                autoFocus
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                placeholder="Jump to any ECHO — LUMENVERSE module or launch Forgotten Discovery..."
                className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-[var(--text-primary)] outline-none"
              />
              <button
                onClick={() => setCommandPaletteOpen(false)}
                aria-label="Close command palette"
                className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2 max-h-80 overflow-y-auto divide-y divide-[var(--border-color)]/40">
              {filteredCommands.map((cmd) => {
                const Icon = cmd.icon;
                return (
                  <button
                    key={cmd.key}
                    onClick={() => {
                      setActiveModule(cmd.key);
                      setCommandPaletteOpen(false);
                      setCommandQuery('');
                    }}
                    className="w-full p-2.5 sm:p-3 rounded-xl hover:bg-[var(--bg-elevated)] flex items-center justify-between gap-2 text-left transition-colors min-w-0"
                  >
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                      <Icon className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {cmd.label}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)] truncate">
                          {cmd.description}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-[var(--accent-primary)] shrink-0">
                      OPEN →
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Notification Center Slide-Over Drawer */}
      <NotificationCenterDrawer
        isOpen={notificationDrawerOpen}
        onClose={() => setNotificationDrawerOpen(false)}
        notifications={notifications}
        onClearAll={() => setNotifications([])}
      />

      {/* Live Toast Feedback Container */}
      <LumenToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />

      {/* Guided 10-Step Demo Scenario Modal */}
      <DemoScenarioModal
        isOpen={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        onInspectReport={(reportId) => {
          setSelectedDiscoveryReportId(reportId);
          setActiveModule('discovery');
        }}
        onRefreshDashboard={() => {
          setRefreshTrigger((prev) => prev + 1);
          loadDashboard();
        }}
      />
    </div>
  );
}
