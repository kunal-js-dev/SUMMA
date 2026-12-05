import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Download,
  KeyRound,
  Link2,
  Lock,
  Network,
  Shield,
  Users,
} from 'lucide-react';
import { echoApi } from '../services/api.ts';
import {
  KnowledgeComment,
  KnowledgeItem,
  UserProfile,
  UserRole,
} from '../types/echo.ts';
import { ContextInspectorPayload } from './RightIntelligencePanel.tsx';

// ============================================================================
// R — REPORTING AND ANALYTICS VIEW (LUMENVERSE)
// ============================================================================

interface AnalyticsViewProps {
  onInspect: (payload: ContextInspectorPayload) => void;
  userRole: UserRole;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ onInspect, userRole }) => {
  const [data, setData] = useState<{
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
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    echoApi
      .getAnalytics()
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  const handleExportReport = () => {
    if (!data) return;
    const csvRows = [
      ['Category', 'Total Memories', 'Verified Memories'],
      ...data.by_category.map((c) => [c.category, String(c.count), String(c.verified_count)]),
    ];
    const csvContent = csvRows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `echo-lumenverse-memory-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading || !data) {
    return (
      <div className="p-8 space-y-6 animate-pulse">
        <div className="h-10 bg-[var(--bg-surface)] rounded-xl w-1/3" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 bg-[var(--bg-surface)] rounded-2xl" />
          <div className="h-64 bg-[var(--bg-surface)] rounded-2xl" />
        </div>
      </div>
    );
  }

  const canExport = userRole === 'ADMIN' || userRole === 'MANAGER' || userRole === 'ENGINEER';

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 max-w-[1440px] mx-auto min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-color)]">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-[var(--accent-primary)]">
            LUMENVERSE ORGANIZATIONAL INTELLIGENCE METRICS & TELEMETRY
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Reporting & Analytics
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-3xl">
            Live database analytics covering knowledge category verification rates, department coverage, most connected constellation entities, and unresolved operational incidents.
          </p>
        </div>

        {canExport && (
          <button
            onClick={handleExportReport}
            className="lumen-btn lumen-btn-md lumen-btn-primary"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Export Memory Report (CSV)</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-w-0">
        {/* Knowledge Category & Verification Rate Table */}
        <section className="p-4 sm:p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              01. Knowledge Category & Verification Audit
            </h2>
            <span className="text-xs font-mono text-[var(--accent-primary)]">REAL DB COUNTS</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[440px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)] font-mono">
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 px-2 text-right">Total Records</th>
                  <th className="py-2 px-2 text-right">Verified</th>
                  <th className="py-2 pl-2 text-right">Verification Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {data.by_category.map((row) => {
                  const rate =
                    row.count > 0 ? Math.round((row.verified_count / row.count) * 100) : 0;
                  return (
                    <tr key={row.category}>
                      <td className="py-2.5 pr-3 font-mono font-semibold text-[var(--text-primary)]">
                        {row.category}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[var(--text-primary)]">
                        {row.count}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[var(--accent-primary)]">
                        {row.verified_count}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-[var(--accent-ai)]">
                        {rate}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Department Knowledge Coverage */}
        <section className="p-4 sm:p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              02. Department Memory Coverage
            </h2>
            <span className="text-xs font-mono text-[var(--text-secondary)]">BY WORKSPACE</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[440px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)] font-mono">
                  <th className="py-2 pr-3">Department</th>
                  <th className="py-2 px-2">Code</th>
                  <th className="py-2 px-2 text-right">Documents</th>
                  <th className="py-2 pl-2 text-right">Memories</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {data.by_department.map((dept) => (
                  <tr key={dept.code}>
                    <td className="py-2.5 pr-3 font-semibold text-[var(--text-primary)]">
                      {dept.department_name}
                    </td>
                    <td className="py-2.5 px-2 font-mono text-[var(--text-secondary)]">
                      {dept.code}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[var(--text-primary)]">
                      {dept.document_count}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-[var(--accent-primary)]">
                      {dept.knowledge_count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Most Connected Knowledge Graph Entities */}
        <section className="p-4 sm:p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Network className="w-4 h-4 text-[var(--accent-ai)] shrink-0" />
              <span>03. Most Connected Constellation Entities</span>
            </h2>
            <span className="text-xs font-mono text-[var(--text-secondary)]">CENTRALITY</span>
          </div>

          <div className="divide-y divide-[var(--border-color)]">
            {data.most_connected_entities.map((ent) => (
              <div
                key={ent.id}
                className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs min-w-0"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[var(--text-primary)] truncate">{ent.name}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {ent.entity_type} · {ent.description}
                  </div>
                </div>
                <span className="font-mono tabular-nums text-[var(--accent-primary)] shrink-0">
                  {ent.connection_count} edges
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Unresolved Incidents & Operational Risks */}
        <section className="p-4 sm:p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[var(--accent-warning)] shrink-0" />
              <span>04. Unresolved Incidents & Tracked Risks</span>
            </h2>
            <span className="text-xs font-mono tabular-nums text-[var(--accent-warning)]">
              {data.unresolved_incidents.length} OPEN
            </span>
          </div>

          <div className="divide-y divide-[var(--border-color)]">
            {data.unresolved_incidents.map((item) => (
              <div
                key={item.id}
                onClick={() =>
                  onInspect({
                    type: 'KNOWLEDGE',
                    title: item.title,
                    subtitle: `${item.category} · ${item.project_name}`,
                    knowledgeItem: item,
                  })
                }
                className="py-3 first:pt-0 last:pb-0 space-y-1 cursor-pointer hover:bg-[var(--bg-elevated)] -mx-2 px-2 rounded-xl transition-colors text-xs"
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-secondary)]">
                  <span className="text-[var(--accent-warning)]">{item.category}</span>
                  <span>{item.relevant_date}</span>
                </div>
                <div className="font-semibold text-[var(--text-primary)]">{item.title}</div>
                <p className="text-[var(--text-secondary)] line-clamp-2">{item.content}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

// ============================================================================
// P, S, T, W — TEAM WORKSPACES, RBAC, SECURITY HARDENING & EXTERNAL CONNECTORS
// ============================================================================

interface WorkspaceViewProps {
  currentUser: UserProfile;
  availableProfiles: UserProfile[];
  passcodeClaimed: boolean;
  onSwitchUser: (userId: string) => void;
  onPasscodeClaimed: () => void;
}

export const WorkspaceAndSecurityView: React.FC<WorkspaceViewProps> = ({
  currentUser,
  availableProfiles,
  passcodeClaimed,
  onSwitchUser,
  onPasscodeClaimed,
}) => {
  const [workspaceData, setWorkspaceData] = useState<{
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
  } | null>(null);

  const [newPasscode, setNewPasscode] = useState('');
  const [claimMessage, setClaimMessage] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const loadWorkspace = async () => {
    const res = await echoApi.getWorkspace();
    setWorkspaceData(res);
  };

  useEffect(() => {
    loadWorkspace();
  }, [currentUser.id]);

  const handleClaimAdminPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimMessage(null);
    try {
      await echoApi.claimPasscode(newPasscode);
      setClaimMessage('Workspace admin passcode hashed with scrypt and locked on server.');
      setNewPasscode('');
      onPasscodeClaimed();
      loadWorkspace();
    } catch (err) {
      setClaimMessage(err instanceof Error ? err.message : 'Failed to claim passcode.');
    }
  };

  const handleRoleUpdate = async (userId: string, role: UserRole) => {
    try {
      await echoApi.updateUserRole(userId, role);
      setStatusNotice(`Updated team member role to ${role}.`);
      loadWorkspace();
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : 'Role update failed.');
    }
  };

  const handleConnectorToggle = async (
    connectorId: string,
    currentStatus: 'DISCONNECTED' | 'AUTHORIZED_READONLY' | 'SYNCING'
  ) => {
    const nextStatus =
      currentStatus === 'DISCONNECTED' ? 'AUTHORIZED_READONLY' : 'DISCONNECTED';
    try {
      await echoApi.updateConnector(connectorId, nextStatus);
      setStatusNotice(`Connector status updated to ${nextStatus}.`);
      loadWorkspace();
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : 'Connector update failed.');
    }
  };

  if (!workspaceData) return null;

  const isAdmin = currentUser.role === 'ADMIN';

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 max-w-[1440px] mx-auto min-w-0">
      <div className="space-y-1.5 pb-6 border-b border-[var(--border-color)]">
        <div className="text-xs font-mono text-[var(--accent-primary)]">
          MULTI-TENANT ISOLATION · RBAC · EXTERNAL CONNECTORS · AUDIT TRAIL
        </div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Team Workspace, Governance & Security
        </h1>
        <p className="text-sm text-[var(--text-secondary)] max-w-3xl">
          Manage your organization workspace, department boundaries, role-based access controls, least-privilege external connectors, and immutable security audit logs.
        </p>
      </div>

      {statusNotice && (
        <div
          role="status"
          className="p-3.5 rounded-xl border border-[var(--accent-primary)] text-xs text-[var(--accent-primary)] font-medium"
        >
          {statusNotice}
        </div>
      )}

      {/* First-Run Admin Passcode Bootstrap Card (if not yet claimed) */}
      {!passcodeClaimed && (
        <section className="p-4 sm:p-6 rounded-2xl border border-[var(--accent-primary)] bg-[var(--bg-surface)] space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <span>First-Run Workspace Admin Passcode Claim</span>
            </h2>
            <span className="text-xs font-mono text-[var(--accent-primary)]">SCRYPT KDF</span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] max-w-2xl">
            Claim an initial admin passcode for this workspace (or configure{' '}
            <code className="font-mono">ECHO_ADMIN_PASSCODE</code> in Settings &gt; Secrets). Passwords are salted and hashed server-side using Node.js{' '}
            <code className="font-mono">crypto.scryptSync</code>.
          </p>
          <form
            onSubmit={handleClaimAdminPasscode}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1 min-w-0"
          >
            <label htmlFor="claim-admin-passcode-input" className="sr-only">
              Enter new admin passcode (minimum 6 characters)
            </label>
            <input
              id="claim-admin-passcode-input"
              type="password"
              value={newPasscode}
              onChange={(e) => setNewPasscode(e.target.value)}
              placeholder="Enter new admin passcode (min 6 chars)..."
              className="w-full sm:w-72 min-w-0 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              className="min-h-[38px] px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold text-xs whitespace-nowrap"
            >
              Claim & Lock Admin Passcode
            </button>
          </form>
          {claimMessage && <p className="text-xs text-[var(--accent-primary)]">{claimMessage}</p>}
        </section>
      )}

      {/* Organization & Tenant Isolation Switcher */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-w-0">
        <section className="p-4 sm:p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <span>Active Organization Tenant</span>
            </h2>
            <span className="text-xs font-mono text-[var(--accent-primary)]">
              STRICT TENANT ISOLATION
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] min-w-0">
              <div className="text-[var(--text-secondary)]">Organization Name</div>
              <div className="font-bold text-sm text-[var(--text-primary)] mt-0.5 truncate">
                {workspaceData.organization.name}
              </div>
              <div className="font-mono text-[11px] text-[var(--accent-primary)] truncate">
                ID: {workspaceData.organization.id}
              </div>
            </div>
            <div className="p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] min-w-0">
              <div className="text-[var(--text-secondary)]">Memory Retention Policy</div>
              <div className="font-bold text-sm font-mono tabular-nums text-[var(--text-primary)] mt-0.5">
                {workspaceData.organization.retention_days} Days (~
                {Math.round(workspaceData.organization.retention_days / 365)} Years)
              </div>
              <div className="font-mono text-[11px] text-[var(--text-secondary)] truncate">
                Domain: {workspaceData.organization.domain}
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--border-color)] text-xs">
            <div className="font-semibold text-[var(--text-primary)]">
              Switch Active User Role or Test Cross-Tenant Isolation:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {availableProfiles.map((prof) => (
                <button
                  key={prof.id}
                  onClick={() => onSwitchUser(prof.id)}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    prof.id === currentUser.id
                      ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[var(--accent-primary)]'
                  }`}
                >
                  <div className="font-semibold text-[var(--text-primary)] flex items-center justify-between">
                    <span>{prof.name}</span>
                    <span className="font-mono text-[10px] text-[var(--accent-primary)]">
                      {prof.role}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] truncate">
                    {prof.org_name} · {prof.department_name}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Department Workspaces Directory */}
        <section className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Department Workspaces
            </h2>
            <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
              {workspaceData.departments.length} DEPARTMENTS
            </span>
          </div>

          <div className="divide-y divide-[var(--border-color)]">
            {workspaceData.departments.map((dept) => (
              <div key={dept.id} className="py-3 first:pt-0 last:pb-0 space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--text-primary)]">{dept.name}</span>
                  <span className="font-mono text-[var(--accent-primary)]">
                    {dept.code} · {dept.member_count} members
                  </span>
                </div>
                <p className="text-[var(--text-secondary)]">{dept.description}</p>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  Department Lead:{' '}
                  <span className="text-[var(--text-primary)]">{dept.lead_name}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Team Directory & RBAC Role Management */}
      <section className="p-4 sm:p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--accent-ai)] shrink-0" />
              <span>Team Directory & Role-Based Access Control (RBAC)</span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Admins can modify team member roles; all role updates are recorded in the audit log
            </p>
          </div>
          <span className="text-xs font-mono text-[var(--accent-primary)]">
            CURRENT ROLE: {currentUser.role}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)] font-mono">
                <th className="py-2 pr-3">Member Name & Email</th>
                <th className="py-2 px-2">Title</th>
                <th className="py-2 px-2">Department</th>
                <th className="py-2 pl-2 text-right">Assigned RBAC Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {workspaceData.members.map((mem) => (
                <tr key={mem.id}>
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-[var(--text-primary)]">{mem.name}</div>
                    <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                      {mem.email}
                    </div>
                  </td>
                  <td className="py-3 px-2 text-[var(--text-secondary)]">{mem.title}</td>
                  <td className="py-3 px-2 text-[var(--text-secondary)]">{mem.department_name}</td>
                  <td className="py-3 pl-2 text-right">
                    {isAdmin ? (
                      <select
                        value={mem.role}
                        aria-label={`Assign RBAC role for ${mem.name}`}
                        onChange={(e) => handleRoleUpdate(mem.id, e.target.value as UserRole)}
                        className="px-2.5 py-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] font-mono text-xs"
                      >
                        {(['ADMIN', 'MANAGER', 'ENGINEER', 'VIEWER'] as UserRole[]).map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="font-mono text-[var(--accent-primary)]">{mem.role}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* External Connectors + Security Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>External Knowledge Connectors</span>
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Least-privilege read-only OAuth scopes; requires administrator authorization
              </p>
            </div>
          </div>

          <div className="divide-y divide-[var(--border-color)]">
            {workspaceData.connectors.map((conn) => (
              <div
                key={conn.id}
                className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs min-w-0"
              >
                <div className="space-y-1 min-w-0">
                  <div className="font-semibold text-[var(--text-primary)] flex flex-wrap items-center gap-2">
                    <span>{conn.name}</span>
                    <span
                      className={`font-mono text-[10px] ${
                        conn.status === 'DISCONNECTED'
                          ? 'text-[var(--text-secondary)]'
                          : 'text-[var(--accent-primary)]'
                      }`}
                    >
                      {conn.status}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-[var(--text-secondary)] break-words">
                    Scopes: {conn.scopes.join(', ')}
                  </div>
                  {conn.last_sync_at && (
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      Last Sync: {conn.last_sync_at.slice(0, 16).replace('T', ' ')} UTC · by{' '}
                      {conn.configured_by}
                    </div>
                  )}
                </div>

                {isAdmin && (
                  <button
                    onClick={() => handleConnectorToggle(conn.id, conn.status)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl border font-semibold text-xs whitespace-nowrap shrink-0 self-start sm:self-center ${
                      conn.status === 'DISCONNECTED'
                        ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-color)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {conn.status === 'DISCONNECTED' ? 'Authorize Read-Only' : 'Revoke Access'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Security Hardening & Immutable Audit Logs */}
        <section className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Security Audit Logs & Safeguards</span>
            </h2>
            <span className="text-xs font-mono text-[var(--accent-primary)] flex items-center gap-1">
              <Lock className="w-3 h-3" />
              ZERO-TRUST
            </span>
          </div>

          <div className="p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] text-xs space-y-1">
            <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Active Platform Security Controls & Backup Guidance</span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              • Pre-retrieval SQL & vector <code className="font-mono">org_id</code> tenant isolation · In-memory Bearer session tokens ·{' '}
              <code className="font-mono">&lt;untrusted_document_evidence&gt;</code> prompt-injection sandboxing · Server-only AI API keys · WAL-mode SQLite snapshot backups.
            </p>
          </div>

          <div className="divide-y divide-[var(--border-color)] max-h-64 overflow-y-auto pr-1 text-xs">
            {workspaceData.audit_logs.map((log) => (
              <div key={log.id} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5">
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-[var(--accent-primary)]">{log.action}</span>
                  <span className="text-[var(--text-secondary)] tabular-nums">
                    {log.created_at.slice(0, 19).replace('T', ' ')}
                  </span>
                </div>
                <p className="text-[var(--text-primary)]">{log.details}</p>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  Actor: {log.actor_name} ({log.actor_role}) · Resource: {log.resource_type}/
                  {log.resource_id}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
