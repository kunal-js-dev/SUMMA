import Database from 'better-sqlite3';
import crypto from 'crypto';
import path from 'path';

const DB_PATH = path.resolve(process.cwd(), 'echo_memory.sqlite');
export const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

/**
 * Deterministic semantic + lexical multi-dimensional hash embedding
 * Used alongside live Gemini `gemini-embedding-2` vectors so every seeded and offline
 * chunk has an immediate normalized vector for cosine similarity ranking.
 */
export function computeDeterministicVector(text: string, dims = 64): number[] {
  const vec = new Array<number>(dims).fill(0);
  const normalized = text
    .toLowerCase()
    .replace(/[^a-z0-9\s\u0B80-\u0BFF\u0900-\u097F_-]/g, ' ');
  const tokens = normalized.split(/\s+/).filter((t) => t.length > 1);

  // Domain concept synonym expansion so semantic matches (e.g. "database connection timeouts" <-> "pgbouncer pool exhaustion") score high
  const synonymGroups: string[][] = [
    ['database', 'postgres', 'postgresql', 'sql', 'pgbouncer', 'connection', 'pool', 'timeout', 'timeouts', 'exhaustion', 'max_connections', 'idle'],
    ['redis', 'cache', 'failover', 'split-brain', 'sentinel', 'latency', 'memory', 'eviction', 'cluster'],
    ['kafka', 'consumer', 'lag', 'rebalance', 'partition', 'queue', 'event', 'streaming', 'broker', 'heartbeat'],
    ['auth', 'authentication', 'jwt', 'token', 'session', 'rbac', 'tenant', 'isolation', 'security', 'permission'],
    ['deployment', 'kubernetes', 'k8s', 'pod', 'oom', 'memory', 'crashloop', 'container', 'autoscaling'],
    ['api', 'gateway', 'rate', 'limit', 'throttling', '502', '504', 'upstream', 'retry', 'circuit'],
  ];

  const expandedTokens = [...tokens];
  for (const group of synonymGroups) {
    const overlap = tokens.filter((t) => group.includes(t)).length;
    if (overlap > 0) {
      for (const syn of group) {
        expandedTokens.push(syn);
      }
    }
  }

  for (const token of expandedTokens) {
    const hash = crypto.createHash('md5').update(token).digest();
    for (let i = 0; i < 8; i++) {
      const idx = hash[i] % dims;
      const sign = hash[i + 8] % 2 === 0 ? 1 : -1;
      vec[idx] += sign * (1 + (hash[i + 16] % 5) * 0.2);
    }
  }

  const norm = Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0)) || 1;
  return vec.map((v) => Number((v / norm).toFixed(5)));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length) return 0;
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

export function hashPasswordScrypt(password: string, salt?: string): string {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return `${usedSalt}:${derived}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS organizations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      domain TEXT NOT NULL,
      retention_days INTEGER NOT NULL DEFAULT 2555,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      lead_name TEXT NOT NULL,
      description TEXT NOT NULL,
      member_count INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (org_id) REFERENCES organizations(id)
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL,
      department_id TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      title TEXT NOT NULL,
      password_hash TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (org_id) REFERENCES organizations(id),
      FOREIGN KEY (department_id) REFERENCES departments(id)
    );

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL,
      department_id TEXT NOT NULL,
      project_name TEXT NOT NULL,
      title TEXT NOT NULL,
      filename TEXT NOT NULL,
      file_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      content_hash TEXT NOT NULL,
      raw_content TEXT NOT NULL,
      processing_state TEXT NOT NULL,
      state_history_json TEXT NOT NULL,
      chunk_count INTEGER NOT NULL DEFAULT 0,
      extracted_count INTEGER NOT NULL DEFAULT 0,
      uploaded_by TEXT NOT NULL,
      historical_date TEXT NOT NULL,
      created_at TEXT NOT NULL,
      error_message TEXT,
      FOREIGN KEY (org_id) REFERENCES organizations(id)
    );

    CREATE TABLE IF NOT EXISTS document_chunks (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL,
      document_id TEXT NOT NULL,
      chunk_index INTEGER NOT NULL,
      source_location TEXT NOT NULL,
      content TEXT NOT NULL,
      embedding_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (org_id) REFERENCES organizations(id),
      FOREIGN KEY (document_id) REFERENCES documents(id)
    );

    CREATE TABLE IF NOT EXISTS knowledge_items (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL,
      department_id TEXT NOT NULL,
      project_name TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      source_document_id TEXT NOT NULL,
      source_location TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      extraction_timestamp TEXT NOT NULL,
      relevant_date TEXT NOT NULL,
      confidence_score REAL NOT NULL,
      verification_status TEXT NOT NULL,
      verified_by TEXT,
      duplicate_of_id TEXT,
      contradicts_id TEXT,
      contradiction_note TEXT,
      version INTEGER NOT NULL DEFAULT 1,
      tags_json TEXT NOT NULL,
      embedding_json TEXT NOT NULL,
      FOREIGN KEY (org_id) REFERENCES organizations(id),
      FOREIGN KEY (source_document_id) REFERENCES documents(id)
    );

    CREATE TABLE IF NOT EXISTS decisions (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL,
      department_id TEXT NOT NULL,
      project_name TEXT NOT NULL,
      title TEXT NOT NULL,
      decision_date TEXT NOT NULL,
      decision_maker TEXT NOT NULL,
      context TEXT NOT NULL,
      reasoning TEXT NOT NULL,
      supporting_evidence TEXT NOT NULL,
      outcome TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      source_document_id TEXT NOT NULL,
      source_location TEXT NOT NULL,
      FOREIGN KEY (org_id) REFERENCES organizations(id),
      FOREIGN KEY (source_document_id) REFERENCES documents(id)
    );

    CREATE TABLE IF NOT EXISTS entities (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL,
      name TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      description TEXT NOT NULL,
      source_document_id TEXT,
      metadata_json TEXT,
      FOREIGN KEY (org_id) REFERENCES organizations(id)
    );

    CREATE TABLE IF NOT EXISTS entity_relationships (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL,
      source_id TEXT NOT NULL,
      target_id TEXT NOT NULL,
      relationship_type TEXT NOT NULL,
      evidence_excerpt TEXT NOT NULL,
      source_document_id TEXT,
      FOREIGN KEY (org_id) REFERENCES organizations(id),
      FOREIGN KEY (source_id) REFERENCES entities(id),
      FOREIGN KEY (target_id) REFERENCES entities(id)
    );

    CREATE TABLE IF NOT EXISTS timeline_events (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL,
      department_id TEXT NOT NULL,
      project_name TEXT NOT NULL,
      event_type TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      event_date TEXT NOT NULL,
      source_document_id TEXT,
      source_location TEXT,
      related_knowledge_id TEXT,
      FOREIGN KEY (org_id) REFERENCES organizations(id)
    );

    CREATE TABLE IF NOT EXISTS discoveries (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL,
      query_problem TEXT NOT NULL,
      new_problem_summary TEXT NOT NULL,
      extracted_entities_json TEXT NOT NULL,
      technical_concepts_json TEXT NOT NULL,
      pipeline_steps_json TEXT NOT NULL,
      similar_incidents_json TEXT NOT NULL,
      recommended_actions_json TEXT NOT NULL,
      confidence_score REAL NOT NULL,
      evidence_limitations TEXT NOT NULL,
      contradiction_warnings_json TEXT NOT NULL,
      feedback_rating TEXT,
      feedback_notes TEXT,
      created_by_name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (org_id) REFERENCES organizations(id)
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'en',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (org_id) REFERENCES organizations(id)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      org_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'en',
      verified_info_json TEXT NOT NULL,
      ai_interpretation TEXT NOT NULL,
      insufficient_evidence TEXT,
      quality_validation_json TEXT NOT NULL,
      citations_json TEXT NOT NULL,
      feedback TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (conversation_id) REFERENCES conversations(id)
    );

    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (org_id) REFERENCES organizations(id)
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      resource_type TEXT NOT NULL,
      resource_id TEXT NOT NULL,
      details TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (org_id) REFERENCES organizations(id)
    );

    CREATE TABLE IF NOT EXISTS connectors (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL,
      provider TEXT NOT NULL,
      name TEXT NOT NULL,
      status TEXT NOT NULL,
      scopes_json TEXT NOT NULL,
      last_sync_at TEXT,
      configured_by TEXT,
      FOREIGN KEY (org_id) REFERENCES organizations(id)
    );

    CREATE INDEX IF NOT EXISTS idx_docs_org ON documents(org_id);
    CREATE INDEX IF NOT EXISTS idx_knowledge_org_cat ON knowledge_items(org_id, category);
    CREATE INDEX IF NOT EXISTS idx_decisions_org ON decisions(org_id);
    CREATE INDEX IF NOT EXISTS idx_entities_org ON entities(org_id);
    CREATE INDEX IF NOT EXISTS idx_timeline_org_date ON timeline_events(org_id, event_date);
    CREATE INDEX IF NOT EXISTS idx_discoveries_org ON discoveries(org_id);
  `);

  seedSyntheticEnterpriseMemory();
}

function seedSyntheticEnterpriseMemory(): void {
  const existingOrg = db.prepare('SELECT id FROM organizations WHERE id = ?').get('org_aether') as { id: string } | undefined;
  if (existingOrg) return;

  const insertOrg = db.prepare(`
    INSERT INTO organizations (id, name, slug, domain, retention_days, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertOrg.run('org_aether', 'Aether Sovereign Technologies', 'aether-tech', 'aether.enterprise.ai', 3650, '2023-01-15T09:00:00Z');
  insertOrg.run('org_nimbus', 'Nimbus Global Logistics', 'nimbus-logistics', 'nimbus.enterprise.ai', 1825, '2024-03-10T09:00:00Z');

  const insertDept = db.prepare(`
    INSERT INTO departments (id, org_id, name, code, lead_name, description, member_count)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertDept.run('dept_platform', 'org_aether', 'Core Platform & Infrastructure', 'PLAT-INFRA', 'Dr. Elena Rostova', 'Cloud databases, Kubernetes clusters, service mesh, and distributed storage.', 28);
  insertDept.run('dept_data', 'org_aether', 'Data Engineering & Event Streaming', 'DATA-ENG', 'Vikram Subramanian', 'Kafka pipelines, real-time analytics, and search indexing systems.', 19);
  insertDept.run('dept_sec', 'org_aether', 'Enterprise Security & Compliance', 'SEC-OPS', 'Marcus Vance', 'Zero-trust architecture, identity governance, and cryptographic controls.', 14);
  insertDept.run('dept_product', 'org_aether', 'AI Systems & Product Architecture', 'AI-ARCH', 'Priya Natarajan', 'Knowledge extraction pipelines, embedding retrieval, and model evaluation.', 22);
  insertDept.run('dept_nimbus_ops', 'org_nimbus', 'Nimbus Fleet Operations', 'FLEET-OPS', 'Arthur Pendelton', 'Isolated secondary organization department for tenant boundary verification.', 15);

  const envPass = process.env.ECHO_ADMIN_PASSCODE?.trim();
  const initialHash = envPass ? hashPasswordScrypt(envPass) : null;

  const insertUser = db.prepare(`
    INSERT INTO users (id, org_id, department_id, email, name, role, title, password_hash, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertUser.run('usr_admin', 'org_aether', 'dept_platform', 'jayavelvenkadachalam@gmail.com', 'Jayavel Venkadachalam', 'ADMIN', 'Chief Platform Architect', initialHash, '2023-01-15T09:05:00Z');
  insertUser.run('usr_elena', 'org_aether', 'dept_platform', 'elena.rostova@aether.enterprise.ai', 'Dr. Elena Rostova', 'MANAGER', 'VP of Infrastructure Engineering', initialHash, '2023-02-01T10:00:00Z');
  insertUser.run('usr_vikram', 'org_aether', 'dept_data', 'vikram.s@aether.enterprise.ai', 'Vikram Subramanian', 'ENGINEER', 'Principal Distributed Systems Engineer', initialHash, '2023-04-12T11:00:00Z');
  insertUser.run('usr_marcus', 'org_aether', 'dept_sec', 'marcus.vance@aether.enterprise.ai', 'Marcus Vance', 'ENGINEER', 'Lead Security Architect', initialHash, '2023-06-20T14:00:00Z');
  insertUser.run('usr_priya', 'org_aether', 'dept_product', 'priya.n@aether.enterprise.ai', 'Priya Natarajan', 'VIEWER', 'Staff Product Analyst', initialHash, '2024-01-10T09:00:00Z');
  insertUser.run('usr_nimbus', 'org_nimbus', 'dept_nimbus_ops', 'arthur@nimbus.enterprise.ai', 'Arthur Pendelton', 'ADMIN', 'Director of Logistics Systems', initialHash, '2024-03-10T09:30:00Z');

  // Seed Historical Enterprise Documents
  const docs = [
    {
      id: 'doc_inc_2024_089',
      org_id: 'org_aether',
      department_id: 'dept_platform',
      project_name: 'Atlas Core Ledger',
      title: 'INC-2024-089 Post-Mortem: Production PostgreSQL Connection Timeouts & Pool Exhaustion',
      filename: 'INC-2024-089-postgres-connection-timeout-postmortem.pdf',
      file_type: 'PDF',
      file_size: 428910,
      historical_date: '2024-08-14',
      uploaded_by: 'usr_elena',
      raw_content: `DOCUMENT ID: INC-2024-089
DATE: 2024-08-14
PROJECT: Atlas Core Ledger
DEPARTMENT: Core Platform & Infrastructure
AUTHOR: Dr. Elena Rostova

SECTION 1 — INCIDENT SUMMARY (Page 1)
On August 14, 2024 at 14:22 UTC, the Atlas Core Ledger production PostgreSQL 16 cluster experienced cascading connection timeouts (SQLSTATE 08006 / FATAL: remaining connection slots are reserved for non-replication superuser connections). API gateway error rates spiked to 38.4% for 47 minutes.

SECTION 2 — ROOT CAUSE ANALYSIS (Page 2)
Investigation revealed that micro-batch worker pods were opening direct PostgreSQL connections using session pooling mode without an idle transaction timeout. When downstream webhook endpoints stalled, database transactions remained "idle in transaction" for over 300 seconds, exhausting all 500 max_connections on the primary PostgreSQL node.

SECTION 3 — VERIFIED SOLUTION THAT WORKED (Page 3)
The incident was permanently resolved by executing three verified changes:
1. Switched PgBouncer from session pooling to transaction pooling mode (pool_mode = transaction) with default_pool_size = 60 and max_client_conn = 4000.
2. Enforced PostgreSQL server-level guardrails: idle_in_transaction_session_timeout = 15000ms (15 seconds) and statement_timeout = 10000ms (10 seconds).
3. Refactored the worker service to release database connections BEFORE making external HTTP webhook calls.
Post-remediation telemetry confirmed connection utilization dropped from 99.6% to 18.2% with zero connection timeouts over the subsequent 180 days.

SECTION 4 — ARCHITECTURAL DECISION & LESSONS LEARNED (Page 4)
Decision ADR-2024-089: All production services connecting to PostgreSQL MUST route through PgBouncer in transaction pooling mode and never hold open transactions across external network I/O.`
    },
    {
      id: 'doc_inc_2024_112',
      org_id: 'org_aether',
      department_id: 'dept_data',
      project_name: 'Chronos Event Bus',
      title: 'INC-2024-112 Incident Report: Kafka Consumer Rebalance Storm & Processing Lag',
      filename: 'INC-2024-112-kafka-rebalance-storm.docx',
      file_type: 'DOCX',
      file_size: 312400,
      historical_date: '2024-11-03',
      uploaded_by: 'usr_vikram',
      raw_content: `DOCUMENT ID: INC-2024-112
DATE: 2024-11-03
PROJECT: Chronos Event Bus
DEPARTMENT: Data Engineering & Event Streaming
AUTHOR: Vikram Subramanian

SECTION 1 — INCIDENT OVERVIEW (Page 1)
During the Q4 batch ingestion window on November 3, 2024, the Chronos Kafka consumer group entered a continuous partition rebalance storm, driving consumer lag above 4.2 million messages.

SECTION 2 — ROOT CAUSE (Page 2)
Consumer pods were fetching 500 records per poll (max.poll.records = 500) and performing synchronous document parsing that exceeded max.poll.interval.ms (300000ms). The Kafka coordinator marked the consumers dead and triggered non-stop partition reassignments.

SECTION 3 — PROVEN RESOLUTION (Page 2)
1. Enabled Cooperative Sticky Assignor (partition.assignment.strategy = CooperativeStickyAssignor) to prevent stop-the-world rebalances.
2. Reduced max.poll.records from 500 to 50 and increased max.poll.interval.ms to 600000ms.
3. Decoupled heavy PDF/DOCX extraction into an asynchronous worker pool with bounded backpressure.
Consumer lag cleared within 19 minutes and rebalance frequency fell by 99.1%.`
    },
    {
      id: 'doc_adr_2025_004',
      org_id: 'org_aether',
      department_id: 'dept_sec',
      project_name: 'Sentinel Identity Fabric',
      title: 'ADR-2025-004 Decision Record: Multi-Tenant Organization Isolation & Token Binding',
      filename: 'ADR-2025-004-multi-tenant-isolation.pdf',
      file_type: 'PDF',
      file_size: 289000,
      historical_date: '2025-02-18',
      uploaded_by: 'usr_marcus',
      raw_content: `DOCUMENT ID: ADR-2025-004
DATE: 2025-02-18
PROJECT: Sentinel Identity Fabric
DEPARTMENT: Enterprise Security & Compliance
DECISION MAKER: Marcus Vance & Architecture Review Board

SECTION 1 — CONTEXT & RISK (Page 1)
Enterprise customers require strict cryptographic and logical separation of organizational memory records, vector embeddings, and uploaded documents so no cross-tenant data leakage can occur during hybrid RAG retrieval.

SECTION 2 — DECISION & REASONING (Page 2)
We decided to mandate organization-scoped predicate filtering (org_id) at the SQL query and vector retrieval layer before any ranking or LLM synthesis occurs. Furthermore, uploaded documents must be wrapped in non-executable <untrusted_document_evidence> blocks to neutralize indirect prompt injection attacks.

SECTION 3 — HISTORICAL CONTRADICTION NOTE (Page 3)
Note: An earlier 2023 prototype (DOC-2023-019) suggested post-filtering vector search results after a global top-K index query. That approach was formally rejected and superseded because global top-K retrieval can starve smaller tenants and leak timing metadata.`
    },
    {
      id: 'doc_inc_2025_031',
      org_id: 'org_aether',
      department_id: 'dept_platform',
      project_name: 'Hyperion Cache Layer',
      title: 'INC-2025-031 Analysis: Redis Cluster Failover Split-Brain & Stale Session Reads',
      filename: 'INC-2025-031-redis-split-brain-analysis.txt',
      file_type: 'TXT',
      file_size: 194500,
      historical_date: '2025-05-22',
      uploaded_by: 'usr_elena',
      raw_content: `DOCUMENT ID: INC-2025-031
DATE: 2025-05-22
PROJECT: Hyperion Cache Layer
DEPARTMENT: Core Platform & Infrastructure
AUTHOR: Dr. Elena Rostova

SECTION 1 — PROBLEM STATEMENT (Section 1)
A network partition between availability zones AZ-1 and AZ-2 caused an isolated Redis primary node to continue accepting writes for 14 seconds while Redis Sentinel promoted a replica in AZ-2, resulting in split-brain cache divergence and lost session locks.

SECTION 2 — VERIFIED SOLUTION (Section 2)
Configured min-replicas-to-write = 1 and min-replicas-max-lag = 5 on all Redis primary nodes so an isolated primary immediately stops accepting writes if it cannot replicate to at least one quorum replica within 5 seconds. Additionally implemented fencing tokens on distributed locks.`
    },
    {
      id: 'doc_nimbus_001',
      org_id: 'org_nimbus',
      department_id: 'dept_nimbus_ops',
      project_name: 'Nimbus Maritime Routing',
      title: 'NIMBUS-2025-01: Port Telemetry Satellite Failover Protocol',
      filename: 'nimbus-port-telemetry.pdf',
      file_type: 'PDF',
      file_size: 152000,
      historical_date: '2025-04-01',
      uploaded_by: 'usr_nimbus',
      raw_content: `Isolated tenant document belonging to Nimbus Global Logistics regarding maritime satellite failover.`
    }
  ];

  const insertDoc = db.prepare(`
    INSERT INTO documents (
      id, org_id, department_id, project_name, title, filename, file_type, file_size,
      content_hash, raw_content, processing_state, state_history_json, chunk_count,
      extracted_count, uploaded_by, historical_date, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertChunk = db.prepare(`
    INSERT INTO document_chunks (
      id, org_id, document_id, chunk_index, source_location, content, embedding_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const allStates = JSON.stringify([
    'UPLOADED', 'VALIDATING', 'EXTRACTING', 'CHUNKING', 'ANALYZING', 'EMBEDDING', 'STORING', 'COMPLETED'
  ]);

  for (const d of docs) {
    const hash = crypto.createHash('sha256').update(d.raw_content).digest('hex');
    const sections = d.raw_content.split(/\n\n+/);
    insertDoc.run(
      d.id,
      d.org_id,
      d.department_id,
      d.project_name,
      d.title,
      d.filename,
      d.file_type,
      d.file_size,
      hash,
      d.raw_content,
      'COMPLETED',
      allStates,
      sections.length,
      4,
      d.uploaded_by,
      d.historical_date,
      `${d.historical_date}T16:00:00Z`
    );

    sections.forEach((sec, idx) => {
      const vec = computeDeterministicVector(sec);
      insertChunk.run(
        `${d.id}_chk_${idx + 1}`,
        d.org_id,
        d.id,
        idx,
        `Page ${Math.min(idx + 1, 4)} · Section ${idx + 1}`,
        sec.trim(),
        JSON.stringify(vec),
        `${d.historical_date}T16:01:00Z`
      );
    });
  }

  // Seed Structured Knowledge Items across all 10 required categories
  const knowledgeRecords = [
    {
      id: 'ki_prob_pg_timeout',
      org_id: 'org_aether',
      department_id: 'dept_platform',
      project_name: 'Atlas Core Ledger',
      category: 'PROBLEM',
      title: 'Production PostgreSQL Connection Timeouts & Max Connections Exhaustion',
      content: 'The Atlas Core Ledger PostgreSQL 16 cluster suffered repeated connection timeouts (SQLSTATE 08006) and 38.4% API gateway errors because micro-batch workers held open session-mode connections idle in transaction while waiting on slow external webhooks.',
      source_document_id: 'doc_inc_2024_089',
      source_location: 'Page 1–2 · Sections 1 & 2',
      excerpt: 'micro-batch worker pods were opening direct PostgreSQL connections using session pooling mode without an idle transaction timeout... exhausting all 500 max_connections on the primary PostgreSQL node.',
      relevant_date: '2024-08-14',
      confidence_score: 0.98,
      verification_status: 'VERIFIED',
      verified_by: 'Dr. Elena Rostova',
      duplicate_of_id: null,
      contradicts_id: null,
      contradiction_note: null,
      tags: ['postgresql', 'connection-timeout', 'pgbouncer', 'database', 'pool-exhaustion']
    },
    {
      id: 'ki_sol_pg_pgbouncer',
      org_id: 'org_aether',
      department_id: 'dept_platform',
      project_name: 'Atlas Core Ledger',
      category: 'SOLUTION',
      title: 'PgBouncer Transaction Pooling + 15s Idle-in-Transaction Timeout Guardrail',
      content: 'Switch PgBouncer to transaction pooling mode (pool_mode = transaction, default_pool_size = 60, max_client_conn = 4000), enforce PostgreSQL idle_in_transaction_session_timeout = 15000ms and statement_timeout = 10000ms, and release DB connections prior to external HTTP webhook calls. Reduced connection usage from 99.6% to 18.2%.',
      source_document_id: 'doc_inc_2024_089',
      source_location: 'Page 3 · Section 3',
      excerpt: 'Switched PgBouncer from session pooling to transaction pooling mode (pool_mode = transaction)... Enforced PostgreSQL server-level guardrails: idle_in_transaction_session_timeout = 15000ms and statement_timeout = 10000ms.',
      relevant_date: '2024-08-14',
      confidence_score: 0.99,
      verification_status: 'VERIFIED',
      verified_by: 'Dr. Elena Rostova',
      duplicate_of_id: null,
      contradicts_id: null,
      contradiction_note: null,
      tags: ['postgresql', 'pgbouncer', 'transaction-pooling', 'timeout', 'solution']
    },
    {
      id: 'ki_prob_kafka_rebalance',
      org_id: 'org_aether',
      department_id: 'dept_data',
      project_name: 'Chronos Event Bus',
      category: 'PROBLEM',
      title: 'Kafka Consumer Group Partition Rebalance Storm & 4.2M Message Lag',
      content: 'Synchronous document parsing inside the Kafka poll loop with max.poll.records = 500 exceeded the 300s max.poll.interval.ms threshold, causing the broker coordinator to continuously evict consumers and trigger partition rebalance storms.',
      source_document_id: 'doc_inc_2024_112',
      source_location: 'Page 1–2 · Sections 1 & 2',
      excerpt: 'Consumer pods were fetching 500 records per poll (max.poll.records = 500) and performing synchronous document parsing that exceeded max.poll.interval.ms (300000ms).',
      relevant_date: '2024-11-03',
      confidence_score: 0.96,
      verification_status: 'VERIFIED',
      verified_by: 'Vikram Subramanian',
      duplicate_of_id: null,
      contradicts_id: null,
      contradiction_note: null,
      tags: ['kafka', 'rebalance', 'consumer-lag', 'streaming', 'timeout']
    },
    {
      id: 'ki_sol_kafka_sticky',
      org_id: 'org_aether',
      department_id: 'dept_data',
      project_name: 'Chronos Event Bus',
      category: 'SOLUTION',
      title: 'CooperativeStickyAssignor & Bounded Poll Batch Decoupling',
      content: 'Configured partition.assignment.strategy = CooperativeStickyAssignor, lowered max.poll.records to 50, increased max.poll.interval.ms to 600000ms, and offloaded heavy document parsing to an async worker pool. Cleared 4.2M message lag in 19 minutes.',
      source_document_id: 'doc_inc_2024_112',
      source_location: 'Page 2 · Section 3',
      excerpt: 'Enabled Cooperative Sticky Assignor (partition.assignment.strategy = CooperativeStickyAssignor) to prevent stop-the-world rebalances. Reduced max.poll.records from 500 to 50.',
      relevant_date: '2024-11-03',
      confidence_score: 0.97,
      verification_status: 'VERIFIED',
      verified_by: 'Vikram Subramanian',
      duplicate_of_id: null,
      contradicts_id: null,
      contradiction_note: null,
      tags: ['kafka', 'cooperative-sticky-assignor', 'worker-pool', 'solution']
    },
    {
      id: 'ki_prob_redis_split',
      org_id: 'org_aether',
      department_id: 'dept_platform',
      project_name: 'Hyperion Cache Layer',
      category: 'PROBLEM',
      title: 'Cross-AZ Redis Failover Split-Brain & Distributed Lock Divergence',
      content: 'During an availability zone partition between AZ-1 and AZ-2, an isolated Redis primary continued accepting writes for 14 seconds while Sentinel promoted an AZ-2 replica, causing cache divergence.',
      source_document_id: 'doc_inc_2025_031',
      source_location: 'Section 1',
      excerpt: 'A network partition between availability zones AZ-1 and AZ-2 caused an isolated Redis primary node to continue accepting writes for 14 seconds while Redis Sentinel promoted a replica in AZ-2.',
      relevant_date: '2025-05-22',
      confidence_score: 0.95,
      verification_status: 'VERIFIED',
      verified_by: 'Dr. Elena Rostova',
      duplicate_of_id: null,
      contradicts_id: null,
      contradiction_note: null,
      tags: ['redis', 'split-brain', 'sentinel', 'cache', 'failover']
    },
    {
      id: 'ki_sol_redis_quorum',
      org_id: 'org_aether',
      department_id: 'dept_platform',
      project_name: 'Hyperion Cache Layer',
      category: 'SOLUTION',
      title: 'Redis min-replicas-to-write Quorum Enforcement & Fencing Tokens',
      content: 'Set min-replicas-to-write = 1 and min-replicas-max-lag = 5 on Redis primaries so isolated nodes reject writes within 5 seconds of losing replica quorum, paired with monotonically increasing fencing tokens.',
      source_document_id: 'doc_inc_2025_031',
      source_location: 'Section 2',
      excerpt: 'Configured min-replicas-to-write = 1 and min-replicas-max-lag = 5 on all Redis primary nodes so an isolated primary immediately stops accepting writes.',
      relevant_date: '2025-05-22',
      confidence_score: 0.96,
      verification_status: 'VERIFIED',
      verified_by: 'Dr. Elena Rostova',
      duplicate_of_id: null,
      contradicts_id: null,
      contradiction_note: null,
      tags: ['redis', 'quorum', 'fencing-tokens', 'solution']
    },
    {
      id: 'ki_dec_tenant_pre_filter',
      org_id: 'org_aether',
      department_id: 'dept_sec',
      project_name: 'Sentinel Identity Fabric',
      category: 'DECISION',
      title: 'Mandatory Pre-Retrieval Tenant Isolation Filtering (org_id) & Evidence Wrapping',
      content: 'All hybrid SQL and vector searches must apply org_id predicate filtering prior to similarity scoring, and untrusted document chunks must be isolated inside <untrusted_document_evidence> delimiters.',
      source_document_id: 'doc_adr_2025_004',
      source_location: 'Page 2 · Section 2',
      excerpt: 'mandate organization-scoped predicate filtering (org_id) at the SQL query and vector retrieval layer before any ranking or LLM synthesis occurs.',
      relevant_date: '2025-02-18',
      confidence_score: 0.99,
      verification_status: 'VERIFIED',
      verified_by: 'Marcus Vance',
      duplicate_of_id: null,
      contradicts_id: 'ki_outdated_post_filter',
      contradiction_note: 'Directly supersedes 2023 global top-K post-filtering guidance due to cross-tenant starvation and timing side-channels.',
      tags: ['security', 'multi-tenant', 'rbac', 'prompt-injection', 'decision']
    },
    {
      id: 'ki_outdated_post_filter',
      org_id: 'org_aether',
      department_id: 'dept_sec',
      project_name: 'Sentinel Identity Fabric',
      category: 'FACT',
      title: 'Legacy 2023 Post-Retrieval Vector Index Filtering Pattern (Superseded)',
      content: 'Early 2023 vector search prototypes queried a global shared index for top-K vectors and filtered by tenant org_id afterward. This pattern was deprecated in ADR-2025-004.',
      source_document_id: 'doc_adr_2025_004',
      source_location: 'Page 3 · Section 3',
      excerpt: 'An earlier 2023 prototype (DOC-2023-019) suggested post-filtering vector search results after a global top-K index query. That approach was formally rejected and superseded.',
      relevant_date: '2023-09-10',
      confidence_score: 0.91,
      verification_status: 'CONTRADICTED',
      verified_by: 'Marcus Vance',
      duplicate_of_id: null,
      contradicts_id: 'ki_dec_tenant_pre_filter',
      contradiction_note: 'Contradicts ADR-2025-004; never use post-filtering on multi-tenant vector indexes.',
      tags: ['legacy', 'contradicted', 'vector-search', 'outdated']
    },
    {
      id: 'ki_lesson_webhook_tx',
      org_id: 'org_aether',
      department_id: 'dept_platform',
      project_name: 'Atlas Core Ledger',
      category: 'LESSON_LEARNED',
      title: 'Never Hold Database Transactions Open Across External Network I/O',
      content: 'Holding an active SQL transaction while awaiting third-party webhook HTTP responses couples database connection pool availability to external network latency.',
      source_document_id: 'doc_inc_2024_089',
      source_location: 'Page 4 · Section 4',
      excerpt: 'All production services connecting to PostgreSQL MUST route through PgBouncer in transaction pooling mode and never hold open transactions across external network I/O.',
      relevant_date: '2024-08-14',
      confidence_score: 0.97,
      verification_status: 'VERIFIED',
      verified_by: 'Dr. Elena Rostova',
      duplicate_of_id: null,
      contradicts_id: null,
      contradiction_note: null,
      tags: ['lesson-learned', 'postgresql', 'webhooks', 'architecture']
    },
    {
      id: 'ki_risk_prompt_injection',
      org_id: 'org_aether',
      department_id: 'dept_sec',
      project_name: 'Sentinel Identity Fabric',
      category: 'RISK',
      title: 'Indirect Prompt Injection via Untrusted Uploaded Enterprise Documents',
      content: 'Uploaded PDFs or DOCX files may contain adversarial instructions attempting to override system prompts or exfiltrate citations; strict delimiter sandboxing and citation verification are required.',
      source_document_id: 'doc_adr_2025_004',
      source_location: 'Page 2 · Section 2',
      excerpt: 'uploaded documents must be wrapped in non-executable <untrusted_document_evidence> blocks to neutralize indirect prompt injection attacks.',
      relevant_date: '2025-02-18',
      confidence_score: 0.95,
      verification_status: 'VERIFIED',
      verified_by: 'Marcus Vance',
      duplicate_of_id: null,
      contradicts_id: null,
      contradiction_note: null,
      tags: ['risk', 'prompt-injection', 'security', 'ai-safety']
    },
    {
      id: 'ki_unresolved_cross_region_pg',
      org_id: 'org_aether',
      department_id: 'dept_platform',
      project_name: 'Atlas Core Ledger',
      category: 'UNRESOLVED_ISSUE',
      title: 'Automated Cross-Region PostgreSQL Read-Replica Promotion Latency Under 5 Seconds',
      content: 'While PgBouncer transaction pooling resolved connection exhaustion, automated cross-region read-replica promotion during full region loss still takes 22 seconds against our 5-second RTO target.',
      source_document_id: 'doc_inc_2024_089',
      source_location: 'Page 4 · Action Items',
      excerpt: 'Follow-up evaluation required for cross-region read-replica promotion latency targets.',
      relevant_date: '2024-08-20',
      confidence_score: 0.86,
      verification_status: 'UNVERIFIED',
      verified_by: null,
      duplicate_of_id: null,
      contradicts_id: null,
      contradiction_note: null,
      tags: ['unresolved', 'postgresql', 'failover', 'rto']
    }
  ];

  const insertKnowledge = db.prepare(`
    INSERT INTO knowledge_items (
      id, org_id, department_id, project_name, category, title, content,
      source_document_id, source_location, excerpt, extraction_timestamp,
      relevant_date, confidence_score, verification_status, verified_by,
      duplicate_of_id, contradicts_id, contradiction_note, version, tags_json, embedding_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const k of knowledgeRecords) {
    const emb = computeDeterministicVector(`${k.title} ${k.content} ${k.tags.join(' ')}`);
    insertKnowledge.run(
      k.id,
      k.org_id,
      k.department_id,
      k.project_name,
      k.category,
      k.title,
      k.content,
      k.source_document_id,
      k.source_location,
      k.excerpt,
      `${k.relevant_date}T16:10:00Z`,
      k.relevant_date,
      k.confidence_score,
      k.verification_status,
      k.verified_by,
      k.duplicate_of_id,
      k.contradicts_id,
      k.contradiction_note,
      1,
      JSON.stringify(k.tags),
      JSON.stringify(emb)
    );
  }

  // Seed Organizational Decisions
  const insertDecision = db.prepare(`
    INSERT INTO decisions (
      id, org_id, department_id, project_name, title, decision_date,
      decision_maker, context, reasoning, supporting_evidence, outcome,
      status, source_document_id, source_location
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertDecision.run(
    'dec_2024_089',
    'org_aether',
    'dept_platform',
    'Atlas Core Ledger',
    'Mandate PgBouncer Transaction Pooling & 15s Idle-in-Transaction Timeout',
    '2024-08-15',
    'Dr. Elena Rostova (VP of Infrastructure)',
    'Production PostgreSQL 16 experienced complete connection slot exhaustion during webhook latency spikes.',
    'Session pooling tied a physical backend PostgreSQL process to every client worker even when idle, whereas transaction pooling multiplexes thousands of client sockets across 60 server connections.',
    'INC-2024-089 telemetry showed 500/500 active connections with 412 stuck in "idle in transaction" for >300s.',
    'Connection utilization stabilized at 18.2% with zero SQLSTATE 08006 timeouts over 6 months.',
    'ACTIVE',
    'doc_inc_2024_089',
    'Page 4 · Section 4'
  );

  insertDecision.run(
    'dec_2024_112',
    'org_aether',
    'dept_data',
    'Chronos Event Bus',
    'Standardize on CooperativeStickyAssignor & Async Worker Offloading for Kafka Consumers',
    '2024-11-05',
    'Vikram Subramanian (Principal Distributed Systems Engineer)',
    'Eager rebalancing halted all partitions across the consumer group whenever a single pod exceeded poll intervals during heavy document extraction.',
    'CooperativeStickyAssignor performs incremental partition reassignment without halting unaffected consumers, and reducing max.poll.records to 50 bounds per-poll execution time.',
    'INC-2024-112 benchmark reduced rebalance downtime by 99.1% and drained a 4.2M message backlog in 19 minutes.',
    'Adopted across all 14 production Kafka consumer microservices.',
    'ACTIVE',
    'doc_inc_2024_112',
    'Page 2 · Section 3'
  );

  insertDecision.run(
    'dec_2025_004',
    'org_aether',
    'dept_sec',
    'Sentinel Identity Fabric',
    'Enforce Pre-Retrieval SQL/Vector Tenant Filtering & Non-Executable Evidence Delimiters',
    '2025-02-18',
    'Marcus Vance & Architecture Review Board',
    'Multi-tenant enterprise memory requires strict tenant isolation and protection against indirect prompt injection inside uploaded documents.',
    'Pre-filtering by org_id guarantees zero cross-tenant candidate leakage, and <untrusted_document_evidence> tags prevent LLM instruction hijacking.',
    'Security audit ADR-2025-004 demonstrated that post-filtering global top-K results could starve smaller tenants.',
    'Zero cross-tenant leakage in penetration testing across all retrieval endpoints.',
    'ACTIVE',
    'doc_adr_2025_004',
    'Page 2 · Section 2'
  );

  // Seed Knowledge Graph Entities & Relationships
  const entities = [
    { id: 'ent_person_elena', name: 'Dr. Elena Rostova', type: 'PERSON', desc: 'VP of Infrastructure Engineering', doc: 'doc_inc_2024_089' },
    { id: 'ent_person_vikram', name: 'Vikram Subramanian', type: 'PERSON', desc: 'Principal Distributed Systems Engineer', doc: 'doc_inc_2024_112' },
    { id: 'ent_person_marcus', name: 'Marcus Vance', type: 'PERSON', desc: 'Lead Security Architect', doc: 'doc_adr_2025_004' },
    { id: 'ent_dept_platform', name: 'Core Platform & Infrastructure', type: 'DEPARTMENT', desc: 'PLAT-INFRA Department', doc: 'doc_inc_2024_089' },
    { id: 'ent_dept_data', name: 'Data Engineering & Event Streaming', type: 'DEPARTMENT', desc: 'DATA-ENG Department', doc: 'doc_inc_2024_112' },
    { id: 'ent_dept_sec', name: 'Enterprise Security & Compliance', type: 'DEPARTMENT', desc: 'SEC-OPS Department', doc: 'doc_adr_2025_004' },
    { id: 'ent_proj_atlas', name: 'Atlas Core Ledger', type: 'PROJECT', desc: 'Core financial & transaction ledger service', doc: 'doc_inc_2024_089' },
    { id: 'ent_proj_chronos', name: 'Chronos Event Bus', type: 'PROJECT', desc: 'Enterprise Kafka streaming backbone', doc: 'doc_inc_2024_112' },
    { id: 'ent_proj_sentinel', name: 'Sentinel Identity Fabric', type: 'PROJECT', desc: 'Zero-trust tenant isolation framework', doc: 'doc_adr_2025_004' },
    { id: 'ent_proj_hyperion', name: 'Hyperion Cache Layer', type: 'PROJECT', desc: 'Multi-AZ Redis caching cluster', doc: 'doc_inc_2025_031' },
    { id: 'ent_doc_089', name: 'INC-2024-089 Post-Mortem', type: 'DOCUMENT', desc: 'PostgreSQL Connection Timeout Post-Mortem', doc: 'doc_inc_2024_089' },
    { id: 'ent_doc_112', name: 'INC-2024-112 Incident Report', type: 'DOCUMENT', desc: 'Kafka Rebalance Storm Report', doc: 'doc_inc_2024_112' },
    { id: 'ent_doc_004', name: 'ADR-2025-004 Security Record', type: 'DOCUMENT', desc: 'Multi-Tenant Isolation Decision Record', doc: 'doc_adr_2025_004' },
    { id: 'ent_prob_pg', name: 'PostgreSQL Connection Pool Exhaustion', type: 'PROBLEM', desc: 'SQLSTATE 08006 connection timeouts under webhook latency', doc: 'doc_inc_2024_089' },
    { id: 'ent_sol_pgbouncer', name: 'PgBouncer Transaction Pooling + 15s Timeout', type: 'SOLUTION', desc: 'pool_mode=transaction & idle_in_transaction_session_timeout=15s', doc: 'doc_inc_2024_089' },
    { id: 'ent_prob_kafka', name: 'Kafka Partition Rebalance Storm', type: 'PROBLEM', desc: '4.2M message lag caused by sync parsing exceeding poll interval', doc: 'doc_inc_2024_112' },
    { id: 'ent_sol_kafka', name: 'CooperativeStickyAssignor & Async Workers', type: 'SOLUTION', desc: 'Incremental rebalance + max.poll.records=50', doc: 'doc_inc_2024_112' },
    { id: 'ent_prob_redis', name: 'Redis Split-Brain Cache Divergence', type: 'PROBLEM', desc: 'Cross-AZ partition write divergence', doc: 'doc_inc_2025_031' },
    { id: 'ent_sol_redis', name: 'Redis Quorum min-replicas-to-write=1', type: 'SOLUTION', desc: 'Quorum write guard + fencing tokens', doc: 'doc_inc_2025_031' },
    { id: 'ent_dec_pg', name: 'ADR-2024-089 Transaction Pooling Mandate', type: 'DECISION', desc: 'Mandatory PgBouncer transaction pooling policy', doc: 'doc_inc_2024_089' },
    { id: 'ent_dec_sec', name: 'ADR-2025-004 Pre-Retrieval Isolation Policy', type: 'DECISION', desc: 'Mandatory org_id SQL/vector pre-filtering', doc: 'doc_adr_2025_004' },
    { id: 'ent_tech_pg', name: 'PostgreSQL 16 & PgBouncer', type: 'TECHNOLOGY', desc: 'Relational database & connection pooler', doc: 'doc_inc_2024_089' },
    { id: 'ent_tech_kafka', name: 'Apache Kafka', type: 'TECHNOLOGY', desc: 'Distributed event streaming platform', doc: 'doc_inc_2024_112' },
    { id: 'ent_tech_redis', name: 'Redis Cluster & Sentinel', type: 'TECHNOLOGY', desc: 'In-memory data store and HA coordinator', doc: 'doc_inc_2025_031' },
    { id: 'ent_event_q4', name: 'Q4 Batch Ingestion Window', type: 'EVENT', desc: 'High-volume enterprise ingestion surge', doc: 'doc_inc_2024_112' }
  ];

  const insertEntity = db.prepare(`
    INSERT INTO entities (id, org_id, name, entity_type, description, source_document_id)
    VALUES (?, 'org_aether', ?, ?, ?, ?)
  `);
  for (const e of entities) {
    insertEntity.run(e.id, e.name, e.type, e.desc, e.doc);
  }

  const relationships: [string, string, string, string, string][] = [
    ['ent_proj_atlas', 'ent_dept_platform', 'BELONGS_TO', 'Atlas Core Ledger belongs to Core Platform & Infrastructure.', 'doc_inc_2024_089'],
    ['ent_proj_chronos', 'ent_dept_data', 'BELONGS_TO', 'Chronos Event Bus belongs to Data Engineering.', 'doc_inc_2024_112'],
    ['ent_proj_sentinel', 'ent_dept_sec', 'BELONGS_TO', 'Sentinel Identity Fabric belongs to Enterprise Security.', 'doc_adr_2025_004'],
    ['ent_doc_089', 'ent_person_elena', 'CREATED_BY', 'Authored by Dr. Elena Rostova.', 'doc_inc_2024_089'],
    ['ent_doc_112', 'ent_person_vikram', 'CREATED_BY', 'Authored by Vikram Subramanian.', 'doc_inc_2024_112'],
    ['ent_doc_004', 'ent_person_marcus', 'CREATED_BY', 'Authored by Marcus Vance.', 'doc_adr_2025_004'],
    ['ent_prob_pg', 'ent_sol_pgbouncer', 'SOLVED_BY', 'Connection timeouts solved by PgBouncer transaction pooling and 15s idle transaction timeouts.', 'doc_inc_2024_089'],
    ['ent_prob_kafka', 'ent_sol_kafka', 'SOLVED_BY', 'Rebalance storm solved by CooperativeStickyAssignor and async worker pool.', 'doc_inc_2024_112'],
    ['ent_prob_redis', 'ent_sol_redis', 'SOLVED_BY', 'Split-brain divergence solved by min-replicas-to-write=1 quorum guard.', 'doc_inc_2025_031'],
    ['ent_prob_pg', 'ent_tech_pg', 'RELATED_TO', 'Occurred on PostgreSQL 16 and PgBouncer infrastructure.', 'doc_inc_2024_089'],
    ['ent_prob_pg', 'ent_proj_atlas', 'RELATED_TO', 'Impacted Atlas Core Ledger production cluster.', 'doc_inc_2024_089'],
    ['ent_prob_kafka', 'ent_tech_kafka', 'RELATED_TO', 'Occurred on Apache Kafka consumer group.', 'doc_inc_2024_112'],
    ['ent_prob_redis', 'ent_tech_redis', 'RELATED_TO', 'Occurred during Redis Sentinel AZ failover.', 'doc_inc_2025_031'],
    ['ent_prob_redis', 'ent_proj_hyperion', 'RELATED_TO', 'Impacted Hyperion Cache Layer.', 'doc_inc_2025_031'],
    ['ent_dec_pg', 'ent_person_elena', 'DECIDED_BY', 'Decided by Dr. Elena Rostova after INC-2024-089.', 'doc_inc_2024_089'],
    ['ent_dec_sec', 'ent_person_marcus', 'DECIDED_BY', 'Decided by Marcus Vance and Architecture Review Board.', 'doc_adr_2025_004'],
    ['ent_sol_pgbouncer', 'ent_doc_089', 'DOCUMENTED_IN', 'Documented in INC-2024-089 Section 3 (Page 3).', 'doc_inc_2024_089'],
    ['ent_sol_kafka', 'ent_doc_112', 'DOCUMENTED_IN', 'Documented in INC-2024-112 Section 3 (Page 2).', 'doc_inc_2024_112'],
    ['ent_dec_sec', 'ent_doc_004', 'DOCUMENTED_IN', 'Documented in ADR-2025-004 Section 2 (Page 2).', 'doc_adr_2025_004'],
    ['ent_prob_kafka', 'ent_event_q4', 'OCCURRED_DURING', 'Occurred during the Q4 Batch Ingestion Window.', 'doc_inc_2024_112']
  ];

  const insertRel = db.prepare(`
    INSERT INTO entity_relationships (id, org_id, source_id, target_id, relationship_type, evidence_excerpt, source_document_id)
    VALUES (?, 'org_aether', ?, ?, ?, ?, ?)
  `);
  relationships.forEach((rel, idx) => {
    insertRel.run(`rel_${idx + 1}`, rel[0], rel[1], rel[2], rel[3], rel[4]);
  });

  // Seed Historical Memory Timeline Events
  const timelineEvents = [
    {
      id: 'tle_1',
      dept: 'dept_sec',
      proj: 'Sentinel Identity Fabric',
      type: 'ORG_CHANGE',
      cat: 'FACT',
      title: 'Initial Vector Search Prototype & Global Index Evaluation',
      desc: 'Evaluated early shared vector index architecture (later superseded by pre-retrieval tenant isolation in ADR-2025-004).',
      date: '2023-09-10',
      doc: 'doc_adr_2025_004',
      loc: 'Page 3 · Section 3',
      kid: 'ki_outdated_post_filter'
    },
    {
      id: 'tle_2',
      dept: 'dept_platform',
      proj: 'Atlas Core Ledger',
      type: 'INCIDENT',
      cat: 'PROBLEM',
      title: 'INC-2024-089: Production PostgreSQL Connection Timeouts',
      desc: '500 max_connections exhausted on primary PostgreSQL 16 node due to idle-in-transaction session-mode workers.',
      date: '2024-08-14',
      doc: 'doc_inc_2024_089',
      loc: 'Page 1 · Section 1',
      kid: 'ki_prob_pg_timeout'
    },
    {
      id: 'tle_3',
      dept: 'dept_platform',
      proj: 'Atlas Core Ledger',
      type: 'SOLUTION',
      cat: 'SOLUTION',
      title: 'PgBouncer Transaction Pooling & 15s Timeout Remediation Deployed',
      desc: 'Switched to transaction pooling and enforced 15s idle_in_transaction_session_timeout, dropping connection usage to 18.2%.',
      date: '2024-08-14',
      doc: 'doc_inc_2024_089',
      loc: 'Page 3 · Section 3',
      kid: 'ki_sol_pg_pgbouncer'
    },
    {
      id: 'tle_4',
      dept: 'dept_platform',
      proj: 'Atlas Core Ledger',
      type: 'DECISION',
      cat: 'DECISION',
      title: 'ADR-2024-089: Mandatory Transaction Pooling Policy Ratified',
      desc: 'Prohibited holding SQL transactions across external webhook calls across all platform microservices.',
      date: '2024-08-15',
      doc: 'doc_inc_2024_089',
      loc: 'Page 4 · Section 4',
      kid: 'ki_lesson_webhook_tx'
    },
    {
      id: 'tle_5',
      dept: 'dept_data',
      proj: 'Chronos Event Bus',
      type: 'INCIDENT',
      cat: 'PROBLEM',
      title: 'INC-2024-112: Kafka Consumer Partition Rebalance Storm',
      desc: 'Synchronous document parsing inside poll loop triggered continuous consumer eviction and 4.2M message lag.',
      date: '2024-11-03',
      doc: 'doc_inc_2024_112',
      loc: 'Page 1 · Section 1',
      kid: 'ki_prob_kafka_rebalance'
    },
    {
      id: 'tle_6',
      dept: 'dept_data',
      proj: 'Chronos Event Bus',
      type: 'SOLUTION',
      cat: 'SOLUTION',
      title: 'CooperativeStickyAssignor & Bounded Async Worker Pool Rollout',
      desc: 'Eliminated stop-the-world rebalances and cleared 4.2M message backlog in 19 minutes.',
      date: '2024-11-05',
      doc: 'doc_inc_2024_112',
      loc: 'Page 2 · Section 3',
      kid: 'ki_sol_kafka_sticky'
    },
    {
      id: 'tle_7',
      dept: 'dept_sec',
      proj: 'Sentinel Identity Fabric',
      type: 'DECISION',
      cat: 'DECISION',
      title: 'ADR-2025-004: Pre-Retrieval Tenant Isolation & Prompt Injection Guardrails',
      desc: 'Mandated SQL/vector org_id pre-filtering and <untrusted_document_evidence> sandboxing.',
      date: '2025-02-18',
      doc: 'doc_adr_2025_004',
      loc: 'Page 2 · Section 2',
      kid: 'ki_dec_tenant_pre_filter'
    },
    {
      id: 'tle_8',
      dept: 'dept_platform',
      proj: 'Hyperion Cache Layer',
      type: 'INCIDENT',
      cat: 'PROBLEM',
      title: 'INC-2025-031: Cross-AZ Redis Split-Brain Cache Divergence',
      desc: 'AZ network partition caused 14 seconds of dual-primary writes before quorum enforcement was enabled.',
      date: '2025-05-22',
      doc: 'doc_inc_2025_031',
      loc: 'Section 1',
      kid: 'ki_prob_redis_split'
    },
    {
      id: 'tle_9',
      dept: 'dept_platform',
      proj: 'Hyperion Cache Layer',
      type: 'SOLUTION',
      cat: 'SOLUTION',
      title: 'Redis min-replicas-to-write Quorum & Fencing Token Deployment',
      desc: 'Prevented isolated primary nodes from accepting writes without active replica acknowledgment within 5s.',
      date: '2025-05-22',
      doc: 'doc_inc_2025_031',
      loc: 'Section 2',
      kid: 'ki_sol_redis_quorum'
    }
  ];

  const insertTimeline = db.prepare(`
    INSERT INTO timeline_events (
      id, org_id, department_id, project_name, event_type, category,
      title, description, event_date, source_document_id, source_location, related_knowledge_id
    ) VALUES (?, 'org_aether', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const t of timelineEvents) {
    insertTimeline.run(t.id, t.dept, t.proj, t.type, t.cat, t.title, t.desc, t.date, t.doc, t.loc, t.kid);
  }

  // Seed an initial Forgotten Knowledge Discovery record so Recent Discoveries on the Dashboard is immediately populated
  const insertDiscovery = db.prepare(`
    INSERT INTO discoveries (
      id, org_id, query_problem, new_problem_summary, extracted_entities_json,
      technical_concepts_json, pipeline_steps_json, similar_incidents_json,
      recommended_actions_json, confidence_score, evidence_limitations,
      contradiction_warnings_json, feedback_rating, feedback_notes, created_by_name, created_at
    ) VALUES (?, 'org_aether', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertDiscovery.run(
    'disc_seed_001',
    'Our billing API PostgreSQL database is hitting max_connections and timing out when payment webhook callbacks slow down.',
    'PostgreSQL connection pool exhaustion triggered by application workers holding open transactions during slow external webhook HTTP calls.',
    JSON.stringify(['PostgreSQL', 'PgBouncer', 'Atlas Core Ledger', 'Webhook Worker']),
    JSON.stringify(['connection timeout', 'max_connections', 'idle in transaction', 'transaction pooling', 'SQLSTATE 08006']),
    JSON.stringify([
      '1. Input validated', '2. Problem semantics parsed', '3. Technical entities extracted',
      '4. Core concepts identified', '5. 64-D & Gemini semantic vector generated', '6. Organization-scoped memory searched',
      '7. Similar incidents retrieved (INC-2024-089)', '8. Verified solutions linked', '9. Root cause alignment compared',
      '10. Relevance scored (96.4%)', '11. Source provenance verified (Page 1–3)', '12. Structured discovery report synthesized',
      '13. Citations attached', '14. Feedback channel ready'
    ]),
    JSON.stringify([
      {
        incident_id: 'INC-2024-089',
        problem_title: 'Production PostgreSQL Connection Timeouts & Max Connections Exhaustion',
        problem_summary: 'Micro-batch workers held session-mode PostgreSQL connections idle in transaction while waiting on stalled external webhooks, exhausting all 500 max_connections.',
        historical_date: '2024-08-14',
        project_name: 'Atlas Core Ledger',
        department_name: 'Core Platform & Infrastructure',
        similarity_score: 0.96,
        similarity_explanation: 'Both incidents involve PostgreSQL connection pool exhaustion caused by holding open database transactions across slow external webhook HTTP calls.',
        previous_root_cause: 'Direct session-mode PostgreSQL connections held "idle in transaction" for >300s without a server-level timeout during external webhook stalls.',
        previously_successful_solution: 'Switched PgBouncer to transaction pooling mode (pool_mode = transaction, default_pool_size = 60, max_client_conn = 4000), set idle_in_transaction_session_timeout = 15000ms and statement_timeout = 10000ms, and refactored workers to release DB connections before external HTTP requests.',
        solution_verified: true,
        source_document_id: 'doc_inc_2024_089',
        source_document_title: 'INC-2024-089 Post-Mortem: Production PostgreSQL Connection Timeouts & Pool Exhaustion',
        source_location: 'Page 3 · Section 3',
        evidence_excerpt: 'Switched PgBouncer from session pooling to transaction pooling mode (pool_mode = transaction)... Enforced PostgreSQL server-level guardrails: idle_in_transaction_session_timeout = 15000ms and statement_timeout = 10000ms.'
      }
    ]),
    JSON.stringify([
      {
        step: 1,
        action: 'Switch PgBouncer from session mode to transaction pooling mode (pool_mode = transaction) with default_pool_size = 60.',
        rationale: 'Proven in INC-2024-089 to reduce active backend PostgreSQL connection utilization from 99.6% to 18.2%.',
        supporting_document_id: 'doc_inc_2024_089',
        supporting_document_title: 'INC-2024-089 Post-Mortem: Production PostgreSQL Connection Timeouts & Pool Exhaustion',
        source_location: 'Page 3 · Section 3'
      },
      {
        step: 2,
        action: 'Enforce idle_in_transaction_session_timeout = 15000ms (15s) and statement_timeout = 10000ms (10s) in postgresql.conf.',
        rationale: 'Prevents stalled workers from locking connection slots indefinitely.',
        supporting_document_id: 'doc_inc_2024_089',
        supporting_document_title: 'INC-2024-089 Post-Mortem: Production PostgreSQL Connection Timeouts & Pool Exhaustion',
        source_location: 'Page 3 · Section 3'
      },
      {
        step: 3,
        action: 'Decouple database transactions from outbound webhook HTTP calls so connections return to the pool before network I/O.',
        rationale: 'Mandated by architectural decision ADR-2024-089.',
        supporting_document_id: 'doc_inc_2024_089',
        supporting_document_title: 'INC-2024-089 Post-Mortem: Production PostgreSQL Connection Timeouts & Pool Exhaustion',
        source_location: 'Page 4 · Section 4'
      }
    ]),
    0.96,
    'High evidence coverage from verified post-mortem INC-2024-089. Note that cross-region read-replica promotion latency (<5s RTO) remains an open action item.',
    JSON.stringify([]),
    'HELPFUL',
    'Verified against production billing PgBouncer configuration; resolved timeout spike immediately.',
    'Dr. Elena Rostova',
    '2025-05-28T11:30:00Z'
  );

  // Seed Team Comments & Annotations
  const insertComment = db.prepare(`
    INSERT INTO comments (id, org_id, target_type, target_id, author_name, author_role, content, created_at)
    VALUES (?, 'org_aether', ?, ?, ?, ?, ?, ?)
  `);
  insertComment.run(
    'cmt_1',
    'KNOWLEDGE',
    'ki_sol_pg_pgbouncer',
    'Dr. Elena Rostova',
    'MANAGER',
    'Verified in production for 180+ days. Ensure prepared statements use protocol-level named statement support in PgBouncer 1.21+ when pool_mode = transaction is enabled.',
    '2024-09-02T14:20:00Z'
  );
  insertComment.run(
    'cmt_2',
    'KNOWLEDGE',
    'ki_outdated_post_filter',
    'Marcus Vance',
    'ENGINEER',
    'Flagged as CONTRADICTED per ADR-2025-004. Do not reuse the 2023 post-retrieval tenant filter in new services.',
    '2025-02-18T17:05:00Z'
  );

  // Seed External Connectors
  const insertConnector = db.prepare(`
    INSERT INTO connectors (id, org_id, provider, name, status, scopes_json, last_sync_at, configured_by)
    VALUES (?, 'org_aether', ?, ?, ?, ?, ?, ?)
  `);
  insertConnector.run('conn_gdrive', 'GOOGLE_DRIVE', 'Google Drive Enterprise Vault', 'AUTHORIZED_READONLY', JSON.stringify(['drive.readonly', 'drive.metadata.readonly']), '2025-05-29T08:00:00Z', 'Jayavel Venkadachalam');
  insertConnector.run('conn_sharepoint', 'SHAREPOINT', 'Microsoft SharePoint Architecture Archive', 'AUTHORIZED_READONLY', JSON.stringify(['Sites.Read.All', 'Files.Read.All']), '2025-05-28T19:30:00Z', 'Dr. Elena Rostova');
  insertConnector.run('conn_slack', 'SLACK', 'Slack #incident-war-room & #architecture-decisions', 'AUTHORIZED_READONLY', JSON.stringify(['channels:history', 'channels:read']), '2025-05-29T09:15:00Z', 'Vikram Subramanian');
  insertConnector.run('conn_onedrive', 'ONEDRIVE', 'Microsoft OneDrive Executive Briefings', 'DISCONNECTED', JSON.stringify(['Files.Read']), null, null);

  // Seed Audit Logs
  const insertAudit = db.prepare(`
    INSERT INTO audit_logs (id, org_id, actor_name, actor_role, action, resource_type, resource_id, details, created_at)
    VALUES (?, 'org_aether', ?, ?, ?, ?, ?, ?, ?)
  `);
  insertAudit.run('aud_1', 'Dr. Elena Rostova', 'MANAGER', 'DOCUMENT_INGESTED', 'DOCUMENT', 'doc_inc_2024_089', 'Ingested INC-2024-089 Post-Mortem and extracted 3 verified knowledge memories.', '2024-08-14T16:05:00Z');
  insertAudit.run('aud_2', 'Marcus Vance', 'ENGINEER', 'KNOWLEDGE_CONTRADICTION_FLAGGED', 'KNOWLEDGE', 'ki_outdated_post_filter', 'Marked legacy 2023 post-filter pattern as CONTRADICTED by ADR-2025-004.', '2025-02-18T17:05:00Z');
  insertAudit.run('aud_3', 'Dr. Elena Rostova', 'MANAGER', 'FORGOTTEN_DISCOVERY_EXECUTED', 'DISCOVERY', 'disc_seed_001', 'Executed 14-step Forgotten Knowledge Discovery matching INC-2024-089 (96% confidence).', '2025-05-28T11:30:00Z');
}
