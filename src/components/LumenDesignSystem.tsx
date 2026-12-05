import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  CheckCircle2,
  Eye,
  Globe,
  Layers,
  Moon,
  Palette,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import { SupportedLanguage, UserProfile } from '../types/echo.ts';

// ============================================================================
// 13. REUSABLE LUMENVERSE COMPONENT DESIGN SYSTEM
// ============================================================================

export interface LumenToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'mint' | 'violet' | 'coral';
  timestamp: string;
}

export const LumenButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'ai' | 'secondary' | 'ghost' | 'warning';
    size?: 'sm' | 'md' | 'lg';
  }
> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}) => {
  const sizeClasses =
    size === 'sm'
      ? 'min-h-[34px] px-3 py-1.5 text-xs'
      : size === 'lg'
      ? 'min-h-[46px] px-6 py-3 text-sm'
      : 'min-h-[40px] px-4 py-2 text-xs';

  const variantClasses =
    variant === 'primary'
      ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold hover:opacity-90'
      : variant === 'ai'
      ? 'bg-[var(--accent-ai)] text-[var(--text-on-accent)] font-bold hover:opacity-90'
      : variant === 'warning'
      ? 'bg-[var(--accent-warning)] text-[var(--text-on-accent)] font-bold hover:opacity-90'
      : variant === 'ghost'
      ? 'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
      : 'border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] font-medium';

  return (
    <button
      className={`rounded-xl inline-flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap shrink-0 ${sizeClasses} ${variantClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export const LumenCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  elevated?: boolean;
  interactive?: boolean;
  onClick?: () => void;
}> = ({
  children,
  className = '',
  elevated = false,
  interactive = false,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border border-[var(--border-color)] ${
        elevated ? 'bg-[var(--bg-elevated)]' : 'bg-[var(--bg-surface)]'
      } ${
        interactive
          ? 'cursor-pointer hover:border-[var(--accent-primary)] transition-all'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};

export const LumenBadge: React.FC<{
  children: React.ReactNode;
  tone?: 'mint' | 'violet' | 'coral' | 'neutral';
  className?: string;
}> = ({ children, tone = 'neutral', className = '' }) => {
  const toneClass =
    tone === 'mint'
      ? 'text-[var(--accent-primary)]'
      : tone === 'violet'
      ? 'text-[var(--accent-ai)]'
      : tone === 'coral'
      ? 'text-[var(--accent-warning)]'
      : 'text-[var(--text-secondary)]';

  return (
    <span className={`font-mono text-xs font-semibold ${toneClass} ${className}`}>
      {children}
    </span>
  );
};

export const LumenSearchInput: React.FC<{
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  rightSlot?: React.ReactNode;
  className?: string;
}> = ({
  value,
  onChange,
  placeholder = 'Search organizational memory...',
  rightSlot,
  className = '',
}) => {
  return (
    <div
      className={`relative flex items-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] focus-within:border-[var(--accent-primary)] transition-colors ${className}`}
    >
      <Search className="w-4 h-4 text-[var(--accent-primary)] ml-3.5 shrink-0" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full min-w-0 px-3 py-2.5 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] outline-none"
      />
      {rightSlot && <div className="pr-2 shrink-0">{rightSlot}</div>}
    </div>
  );
};

export const LumenCitationChip: React.FC<{
  index?: number;
  title: string;
  location: string;
  verified?: boolean;
  onClick: () => void;
}> = ({ index, title, location, verified = true, onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-[34px] max-w-full min-w-0 px-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors text-left"
    >
      <BookOpen
        className={`w-3.5 h-3.5 shrink-0 ${
          verified ? 'text-[var(--accent-primary)]' : 'text-[var(--accent-warning)]'
        }`}
      />
      <span className="truncate max-w-[140px] sm:max-w-[220px] font-medium">
        {typeof index === 'number' ? `[${index}] ` : ''}
        {title}
      </span>
      <span className="font-mono text-[11px] text-[var(--text-secondary)] shrink-0">
        {location}
      </span>
    </button>
  );
};

export const LumenEmptyState: React.FC<{
  icon?: React.FC<{ className?: string }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon: Icon = Layers, title, description, actionLabel, onAction }) => {
  return (
    <div className="p-10 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] text-center space-y-3 max-w-lg mx-auto my-4">
      <div className="w-11 h-11 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] text-[var(--accent-primary)] flex items-center justify-center mx-auto">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-base font-bold text-[var(--text-primary)]">{title}</h3>
      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <div className="pt-2">
          <LumenButton variant="primary" size="sm" onClick={onAction}>
            {actionLabel}
          </LumenButton>
        </div>
      )}
    </div>
  );
};

export const LumenToastContainer: React.FC<{
  toasts: LumenToastItem[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div
      className="fixed bottom-20 lg:bottom-6 left-3 right-3 sm:left-auto sm:right-6 z-50 flex flex-col gap-2.5 sm:max-w-sm sm:w-full pointer-events-none"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const accentColor =
          t.variant === 'coral'
            ? 'border-[var(--accent-warning)] text-[var(--accent-warning)]'
            : t.variant === 'violet'
            ? 'border-[var(--accent-ai)] text-[var(--accent-ai)]'
            : 'border-[var(--accent-primary)] text-[var(--accent-primary)]';

        return (
          <div
            key={t.id}
            className={`pointer-events-auto p-4 rounded-xl border bg-[var(--bg-surface)] shadow-xl flex items-start justify-between gap-3 ${accentColor}`}
          >
            <div className="space-y-1">
              <div className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                {t.variant === 'coral' ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-[var(--accent-warning)] shrink-0" />
                ) : t.variant === 'violet' ? (
                  <Sparkles className="w-3.5 h-3.5 text-[var(--accent-ai)] shrink-0" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                )}
                <span>{t.title}</span>
              </div>
              {t.description && (
                <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  {t.description}
                </p>
              )}
            </div>
            <button
              onClick={() => onDismiss(t.id)}
              className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

// ============================================================================
// NOTIFICATION CENTER DRAWER
// ============================================================================

export const NotificationCenterDrawer: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  notifications: LumenToastItem[];
  onClearAll: () => void;
}> = ({ isOpen, onClose, notifications, onClearAll }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-md bg-[var(--bg-sidebar)] border-l border-[var(--border-color)] h-full flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[var(--accent-primary)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              LUMENVERSE Notification Center
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {notifications.length > 0 && (
              <button
                onClick={onClearAll}
                className="text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Clear All
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Close notifications"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {notifications.length === 0 ? (
            <LumenEmptyState
              icon={Bell}
              title="No Active Notifications"
              description="System events, ingestion completions, discovery matches, and verification updates appear here in real time."
            />
          ) : (
            notifications.map((n) => (
              <LumenCard key={n.id} elevated className="p-4 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span
                    className={
                      n.variant === 'coral'
                        ? 'text-[var(--accent-warning)]'
                        : n.variant === 'violet'
                        ? 'text-[var(--accent-ai)]'
                        : 'text-[var(--accent-primary)]'
                    }
                  >
                    {n.variant === 'coral'
                      ? 'CONTRADICTION / ALERT'
                      : n.variant === 'violet'
                      ? 'AI INTELLIGENCE'
                      : 'MEMORY EVENT'}
                  </span>
                  <span className="text-[var(--text-secondary)]">{n.timestamp}</span>
                </div>
                <div className="text-xs font-bold text-[var(--text-primary)]">{n.title}</div>
                {n.description && (
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {n.description}
                  </p>
                )}
              </LumenCard>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// SETTINGS, USER PREFERENCES & LUMENVERSE DESIGN SYSTEM REFERENCE VIEW
// ============================================================================

interface SettingsAndDesignSystemViewProps {
  isDark: boolean;
  onToggleTheme: () => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  defaultLanguage: SupportedLanguage;
  onChangeDefaultLanguage: (lang: SupportedLanguage) => void;
  voiceReadbackDefault: boolean;
  onToggleVoiceReadbackDefault: () => void;
  currentUser: UserProfile | null;
  onTriggerToast: (toast: Omit<LumenToastItem, 'id' | 'timestamp'>) => void;
}

export const SettingsAndDesignSystemView: React.FC<SettingsAndDesignSystemViewProps> = ({
  isDark,
  onToggleTheme,
  reducedMotion,
  onToggleReducedMotion,
  defaultLanguage,
  onChangeDefaultLanguage,
  voiceReadbackDefault,
  onToggleVoiceReadbackDefault,
  currentUser,
  onTriggerToast,
}) => {
  const [activeTab, setActiveTab] = useState<'preferences' | 'design-system'>('preferences');

  const LUMENVERSE_COLORS = [
    { name: 'Void Ink', hex: '#0B1220', role: 'Dark Primary Background (--bg-primary)' },
    { name: 'Deep Ocean', hex: '#10202B', role: 'Dark Main Surface (--bg-surface)' },
    { name: 'Lumen Mint', hex: '#43E0C1', role: 'Primary Accent & Active Memory (--accent-primary)' },
    { name: 'Electric Jade', hex: '#16B99A', role: 'Verified Evidence & Provenance (--accent-secondary)' },
    { name: 'Nebula Violet', hex: '#A78BFA', role: 'AI-Generated Intelligence (--accent-ai)' },
    { name: 'Solar Coral', hex: '#FF786B', role: 'Contradiction & Warning Accent (--accent-warning)' },
    { name: 'Moon Ivory', hex: '#F4F0E8', role: 'Primary Text / Light Background (--text-primary)' },
    { name: 'Stardust Grey', hex: '#9BAAB5', role: 'Secondary Metadata Text (--text-secondary)' },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 max-w-[1440px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-color)]">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-[var(--accent-primary)]">
            ECHO — LUMENVERSE CONFIGURATION & DESIGN ARCHITECTURE
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Settings & LUMENVERSE Design System
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-3xl">
            Configure your theme posture, accessibility preferences, multilingual AI defaults, and inspect the live LUMENVERSE semantic token and component reference.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('preferences')}
            aria-pressed={activeTab === 'preferences'}
            className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors text-center ${
              activeTab === 'preferences'
                ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Workspace Preferences
          </button>
          <button
            onClick={() => setActiveTab('design-system')}
            aria-pressed={activeTab === 'design-system'}
            className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors text-center ${
              activeTab === 'design-system'
                ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            LUMENVERSE Design System
          </button>
        </div>
      </div>

      {activeTab === 'preferences' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Theme & Accessibility Preferences */}
          <LumenCard className="p-4 sm:p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-color)]">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[var(--accent-primary)]" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  Visual Theme & Accessibility
                </h2>
              </div>
              <span className="text-xs font-mono text-[var(--accent-primary)]">LUMENVERSE</span>
            </div>

            <div className="space-y-4 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)]">
                <div className="space-y-1">
                  <div className="font-bold text-[var(--text-primary)]">
                    Active Color Posture ({isDark ? 'Void Ink Dark' : 'Moon Ivory Light'})
                  </div>
                  <p className="text-[var(--text-secondary)]">
                    Persisted automatically across browser sessions with full semantic token parity.
                  </p>
                </div>
                <LumenButton variant="primary" size="sm" onClick={onToggleTheme}>
                  {isDark ? (
                    <>
                      <Sun className="w-3.5 h-3.5" />
                      <span>Switch to Light</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5" />
                      <span>Switch to Dark</span>
                    </>
                  )}
                </LumenButton>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)]">
                <div className="space-y-1">
                  <div className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-[var(--accent-ai)]" />
                    <span>Reduced Motion Mode</span>
                  </div>
                  <p className="text-[var(--text-secondary)]">
                    Disables constellation node pulses and smooth transitions for motion sensitivity.
                  </p>
                </div>
                <LumenButton
                  variant={reducedMotion ? 'ai' : 'secondary'}
                  size="sm"
                  onClick={onToggleReducedMotion}
                >
                  {reducedMotion ? 'Reduced Motion: ON' : 'Standard Motion'}
                </LumenButton>
              </div>
            </div>
          </LumenCard>

          {/* Multilingual & Voice Assistant Defaults */}
          <LumenCard className="p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-color)]">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[var(--accent-ai)]" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  Ask ECHO Multilingual & Voice Preferences
                </h2>
              </div>
              <span className="text-xs font-mono text-[var(--accent-ai)]">AI STUDIO</span>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] space-y-2.5">
                <div className="font-bold text-[var(--text-primary)]">
                  Default Ask ECHO Language
                </div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { code: 'en', label: 'English (EN)' },
                      { code: 'ta', label: 'தமிழ் (Tamil)' },
                      { code: 'hi', label: 'हिन्दी (Hindi)' },
                    ] as { code: SupportedLanguage; label: string }[]
                  ).map((l) => (
                    <LumenButton
                      key={l.code}
                      variant={defaultLanguage === l.code ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => {
                        onChangeDefaultLanguage(l.code);
                        onTriggerToast({
                          title: `Default Language Updated to ${l.label}`,
                          description:
                            'Ask ECHO will now default to this language while keeping document citations intact.',
                          variant: 'mint',
                        });
                      }}
                    >
                      {l.label}
                    </LumenButton>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)]">
                <div className="space-y-1">
                  <div className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>Spoken Audio Readback (Web Speech TTS)</span>
                  </div>
                  <p className="text-[var(--text-secondary)]">
                    Automatically read verified answers aloud when Ask ECHO completes synthesis.
                  </p>
                </div>
                <LumenButton
                  variant={voiceReadbackDefault ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={onToggleVoiceReadbackDefault}
                >
                  {voiceReadbackDefault ? 'Voice Readback: ON' : 'Voice Readback: OFF'}
                </LumenButton>
              </div>
            </div>
          </LumenCard>

          {/* Active User Profile & Security Posture Summary */}
          {currentUser && (
            <LumenCard className="lg:col-span-2 p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border-color)]">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)]" />
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    Authenticated Session & Tenant Security Context
                  </h2>
                </div>
                <span className="text-xs font-mono text-[var(--accent-primary)]">
                  IN-MEMORY BEARER TOKEN ACTIVE
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div className="p-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] space-y-1">
                  <div className="text-[var(--text-secondary)]">Authenticated Identity</div>
                  <div className="font-bold text-[var(--text-primary)]">{currentUser.name}</div>
                  <div className="font-mono text-[11px] text-[var(--accent-primary)]">
                    {currentUser.email}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] space-y-1">
                  <div className="text-[var(--text-secondary)]">Organization Workspace</div>
                  <div className="font-bold text-[var(--text-primary)]">{currentUser.org_name}</div>
                  <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                    Tenant ID: {currentUser.org_id}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] space-y-1">
                  <div className="text-[var(--text-secondary)]">Department & Role</div>
                  <div className="font-bold text-[var(--text-primary)]">
                    {currentUser.department_name || 'Core Architecture'}
                  </div>
                  <div className="font-mono text-[11px] text-[var(--accent-ai)]">
                    RBAC: {currentUser.role}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] space-y-1">
                  <div className="text-[var(--text-secondary)]">Epistemic & Prompt Guard</div>
                  <div className="font-bold text-[var(--text-primary)]">
                    Sandboxed Evidence Delimiters
                  </div>
                  <div className="font-mono text-[11px] text-[var(--accent-primary)]">
                    CSRF + CSP Verified
                  </div>
                </div>
              </div>
            </LumenCard>
          )}
        </div>
      ) : (
        /* Phase 6 — LUMENVERSE Design System Documentation, Color Reference & Component Reference */
        <div className="space-y-6">
          <LumenCard className="p-6 space-y-5">
            <div className="space-y-1">
              <div className="text-xs font-mono text-[var(--accent-primary)]">
                PHASE 6 — LUMENVERSE COLOR & SEMANTIC TOKEN REFERENCE
              </div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                LUMENVERSE Palette & Semantic Mapping
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Core design philosophy: "Knowledge is not stored. It lives, connects, evolves, and reveals itself."
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {LUMENVERSE_COLORS.map((c) => (
                <div
                  key={c.name}
                  className="p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="w-8 h-8 rounded-lg border border-[var(--border-color)]"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                      {c.hex}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[var(--text-primary)]">{c.name}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">{c.role}</div>
                </div>
              ))}
            </div>
          </LumenCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <LumenCard className="p-6 space-y-4">
              <div className="text-xs font-mono text-[var(--accent-ai)]">
                TYPOGRAPHY & HIERARCHY SYSTEM
              </div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Space Grotesk · Inter · JetBrains Mono
              </h3>
              <div className="space-y-3 text-xs border-t border-[var(--border-color)] pt-3">
                <div>
                  <div className="text-[var(--text-secondary)] font-mono">
                    --font-heading: 'Space Grotesk', sans-serif
                  </div>
                  <div className="text-xl font-bold text-[var(--text-primary)] mt-0.5">
                    Memory Constellation & Discovery Portal
                  </div>
                </div>
                <div>
                  <div className="text-[var(--text-secondary)] font-mono">
                    --font-body: 'Inter', sans-serif
                  </div>
                  <p className="text-sm text-[var(--text-primary)] mt-0.5">
                    Readable organizational narratives with 1.6 line height and strict epistemic separation between verified facts and AI interpretation.
                  </p>
                </div>
                <div>
                  <div className="text-[var(--text-secondary)] font-mono">
                    --font-mono: 'JetBrains Mono', monospace (tabular-nums)
                  </div>
                  <div className="font-mono text-xs text-[var(--accent-primary)] mt-0.5">
                    INC-2024-089 · 97.4% SIMILARITY · SHA256: 8f9c2d4a · Page 4, Section 3.2
                  </div>
                </div>
              </div>
            </LumenCard>

            <LumenCard className="p-6 space-y-4">
              <div className="text-xs font-mono text-[var(--accent-primary)]">
                INTERACTIVE COMPONENT PRIMITIVES
              </div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Buttons, Citations, Badges & Toast Triggers
              </h3>
              <div className="space-y-4 pt-2 border-t border-[var(--border-color)]">
                <div className="flex flex-wrap items-center gap-2">
                  <LumenButton
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      onTriggerToast({
                        title: 'Lumen Mint Action Triggered',
                        description: 'Verified primary action executed in LUMENVERSE.',
                        variant: 'mint',
                      })
                    }
                  >
                    Lumen Mint Action
                  </LumenButton>
                  <LumenButton
                    variant="ai"
                    size="sm"
                    onClick={() =>
                      onTriggerToast({
                        title: 'Nebula Violet AI Synthesis',
                        description: 'AI interpretation layer notification preview.',
                        variant: 'violet',
                      })
                    }
                  >
                    Nebula Violet AI
                  </LumenButton>
                  <LumenButton
                    variant="warning"
                    size="sm"
                    onClick={() =>
                      onTriggerToast({
                        title: 'Solar Coral Contradiction Alert',
                        description: 'Historical contradiction warning toast preview.',
                        variant: 'coral',
                      })
                    }
                  >
                    Solar Coral Alert
                  </LumenButton>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <LumenCitationChip
                    index={1}
                    title="Q3 Payment Gateway Outage Post-Mortem"
                    location="Page 4 · Section 3.2"
                    verified
                    onClick={() =>
                      onTriggerToast({
                        title: 'Citation Inspector Ready',
                        description: 'Click any citation in Ask ECHO or Discovery to open the Right Panel.',
                        variant: 'mint',
                      })
                    }
                  />
                </div>
              </div>
            </LumenCard>
          </div>
        </div>
      )}
    </div>
  );
};
