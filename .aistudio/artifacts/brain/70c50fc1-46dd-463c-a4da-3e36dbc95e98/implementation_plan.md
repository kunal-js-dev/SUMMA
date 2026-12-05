# PROJECT ECHO — LUMENVERSE (UI Transformation & Design Audit Plan)

Transform Project ECHO AI ("The Memory That Never Forgets") from its initial Royal Luxe purple/gold theme into **ECHO — LUMENVERSE** ("Knowledge is not stored. It lives, connects, evolves, and reveals itself")—a cinematic, living organizational memory platform powered by semantic LUMENVERSE tokens, Space Grotesk typography, an interactive Memory Constellation, a Living Memory Timeline, and a collapsible 3-zone intelligence workspace while preserving 100% of existing API routes, SQLite + vector persistence, authentication, and Gemini AI engines.

### User Review & Critical Decisions

> [!IMPORTANT]
> **Phase 1 Design Audit & Phased Execution Gate**: Per your instructions, no application source files have been modified during Phase 1. Review the audit findings and phased transformation blueprint below, then click **Proceed** to execute Phases 2 through 6.

- **Preservation Guarantee**: All 22 `/api/v1/*` backend endpoints, multi-tenant SQLite + 64-D vector persistence, in-memory Bearer authentication, Google Workspace sign-in gate, CSRF/CSP security headers, and the 14-step Forgotten Knowledge Discovery & Ask ECHO engines remain intact.
- **Zero External Package Bloat**: All LUMENVERSE visual primitives (Memory Constellation SVG graph, Living Timeline, Discovery Portal, Command Palette, Toast Notification Center, and Collapsible Intelligence Drawer) will be built natively with React, TypeScript, Tailwind CSS, and Lucide icons.
- **Navigation & View Consolidation**: The 3-zone workspace will feature all 10 requested left-navigation destinations (**Overview**, **Ask ECHO**, **Forgotten Knowledge**, **Knowledge Vault** [integrating the 9-stage Document Ingestion & Upload drawer/tabs], **Knowledge Graph**, **Memory Timeline**, **Decision Intelligence**, **Analytics**, **Team Workspace**, and **Settings**), plus a collapsible Right AI Intelligence Panel.

---

### 1. Phase 1 Design Audit & Overview

#### A. Current Frontend Audit Findings
1. **Legacy Royal Luxe Color System & Hardcoded Hex Leaks**:
   - The current CSS variables use the Royal Luxe palette (`#171126` Royal Black, `#211830` Surface, `#A78BFA` Purple, `#C4A46C` Champagne Gold).
   - Several views contain hardcoded hex literals instead of semantic CSS variables, including `#299D75`, `#D69E36`, `#D65A68`, `#6486D9`, `#171126` button text, `#38205C` chat bubbles and chart gradients, and `#130E1E` / `#40334F` inside the Knowledge Graph canvas.
2. **Typography Mismatch**:
   - Headings currently load `Manrope` and `Plus Jakarta Sans` rather than the LUMENVERSE specification of **Space Grotesk** (Headings), **Inter** (Body), and **JetBrains Mono** (Technical & provenance data).
3. **Dashboard & Component Layout Gaps**:
   - The current Overview Dashboard uses a conventional 6-card uniform stat row rather than a living memory signature composition with an embedded Quick Ask ECHO bar, Forgotten Knowledge Discovery Portal preview, Knowledge Health index, and Memory Constellation summary.
   - The Right Intelligence Panel is currently fixed-width on desktop when empty and lacks a manual collapse/expand toggle and multi-tabbed contextual view (Contextual Insights, Related Memories, Source Documents, Recent Discoveries).
   - Document Ingestion and Knowledge Vault are split across two separate navigation items instead of offering a unified Knowledge Vault & Ingestion experience alongside a dedicated **Settings & Notification Center** view.
   - Ask ECHO lacks one-click **Copy Answer**, interactive **Follow-Up Question** chips, and related memory cards.

#### B. Core Concept & Target Experience
- **What It Does**: Elevates organizational memory into a living, connected ecosystem where every incident, decision, solution, and document is visualized through luminous constellation connections, chronological memory streams, and strict epistemic separation between verified evidence and AI synthesis.
- **Target Persona**: Principal engineers, SREs, enterprise architects, and engineering leaders who need immediate, citation-backed answers and historical root-cause recovery during live incidents or architectural reviews.

---

### 2. User Experience & LUMENVERSE Visual Design System

#### A. Semantic LUMENVERSE Color Tokens (Zero Hardcoded Hex Policy)
All UI surfaces, charts, SVG nodes, and status indicators will reference centralized CSS variables supporting instant Dark/Light theme switching and persistent user preference:

| Semantic Token | Dark Theme (`#0B1220` Void Ink) | Light Theme (`#F4F0E8` Moon Ivory) | Purpose |
| :--- | :--- | :--- | :--- |
| `--bg-primary` | `#0B1220` (Void Ink) | `#F4F0E8` (Moon Ivory) | Primary canvas background |
| `--bg-sidebar` | `#091019` | `#EAEFEA` | Left navigation & right intelligence panel |
| `--bg-surface` | `#10202B` (Deep Ocean) | `#FFFFFF` | Primary cards, tables, and portals |
| `--bg-elevated` | `#162C37` | `#F8FBF9` | Hover states, nested evidence blocks, drawers |
| `--text-primary` | `#F4F0E8` (Moon Ivory) | `#12232A` | High-contrast headings and primary copy |
| `--text-secondary` | `#9BAAB5` (Stardust Grey) | `#687B80` | Metadata, timestamps, secondary descriptions |
| `--border-color` | `#263C47` | `#DCE6E2` | 1px hairlines and structural dividers |
| `--accent-primary` | `#43E0C1` (Lumen Mint) | `#138E7B` | Primary actions, verified connections, active states |
| `--accent-secondary` | `#16B99A` (Electric Jade) | `#0F7666` | Verified provenance & health indicators |
| `--accent-ai` | `#A78BFA` (Nebula Violet) | `#7659B9` | AI-generated interpretation & semantic synthesis |
| `--accent-warning` | `#FF786B` (Solar Coral) | `#D95D54` | Contradictions, unresolved risks, and alerts |
| `--text-on-accent` | `#0B1220` | `#FFFFFF` | Accessible contrast text on primary accent buttons |

#### B. Typography & Hierarchy
- **Display & Headings (`--font-heading`)**: `'Space Grotesk', sans-serif` — geometric precision with tight tracking (`-0.02em`) for titles, metrics, and constellation headers.
- **Body & UI (`--font-body`)**: `'Inter', sans-serif` — comfortable `1.6` line height and `60ch–70ch` measure for incident narratives and post-mortem excerpts.
- **Technical & Provenance (`--font-mono`)**: `'JetBrains Mono', monospace` with `tabular-nums` for similarity percentages, SHA-256 hashes, timestamps, and page citations.

#### C. Five Signature Visual Pillars
1. **Memory Constellation**: Interactive SVG topology with thin luminous connection threads, Lumen Mint (`--accent-primary`) active relationship paths, Nebula Violet (`--accent-ai`) AI-inferred links, zoom/pan/search controls, and gentle node pulse micro-interactions.
2. **Living Memory Timeline**: Flowing vertical chronological sequence with luminous event markers distinguishing Incidents (`--accent-warning`), Verified Solutions (`--accent-primary`), Architectural Decisions (`--accent-ai`), and Document Ingestion milestones.
3. **Discovery Portal**: A focal natural-language problem console that visualizes the 14-step retrieval trace, side-by-side similarity explanations, historical root causes, verified solutions, lessons learned, and one-click verbatim citation inspection.
4. **Layered Glass Surfaces**: Restrained translucent headers (`backdrop-blur-md`), 1px structural borders (`--border-color`), and subtle radial Lumen Mint / Nebula Violet ambient illumination without heavy neon or multi-shadow clutter.
5. **Signature Motion**: Respects `prefers-reduced-motion: reduce`; provides smooth panel collapse transitions, search focus glow rings, and gentle constellation node pulses.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1: Unified Reusable LUMENVERSE Component Library**
  - *Chosen Approach*: Build a dedicated design-system primitives module (`LumenButton`, `LumenCard`, `LumenInput`, `LumenSearch`, `LumenBadge`, `LumenTabs`, `LumenCitation`, `LumenEmptyState`, `LumenSkeleton`, `LumenToast`, and `LumenDrawer`) consumed across all views.
  - *Why*: Eliminates duplicated Tailwind class strings, guarantees 100% Dark/Light token compliance, and enforces consistent hover, focus, active, disabled, and loading states.
- **Decision 2: Collapsible 3-Zone Workspace & 10-Destination Navigation**
  - *Chosen Approach*: Map the Left Sidebar to the 10 LUMENVERSE destinations (**Overview**, **Ask ECHO**, **Forgotten Knowledge**, **Knowledge Vault** [with integrated Upload & 9-Stage Ingestion tabs], **Knowledge Graph**, **Memory Timeline**, **Decision Intelligence**, **Analytics**, **Team Workspace**, and **Settings**), while making both the Left Sidebar and Right AI Intelligence Panel independently collapsible.
  - *Why*: Gives engineers maximum central canvas width when exploring the Knowledge Graph or reading post-mortems, while keeping contextual provenance, related memories, source documents, and recent discoveries one click away.

---

### 4. Technical Architecture & Interactive State Strategy

#### A. LUMENVERSE 3-Zone System & Component Architecture
```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│                     WELCOME PORTAL  ───►  GOOGLE WORKSPACE SECURITY GATE                 │
└──────────────────────────────────────────────────────┬───────────────────────────────────┘
                                                       ▼
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ TOP COMMAND BAR: Brand Wordmark · Active Workspace Context · Quick Command (⌘K) · Theme │
│                  Notification Center Drawer · Collapsible Right Intelligence Toggle      │
├──────────────────────┬───────────────────────────────────────────┬───────────────────────┤
│ LEFT NAVIGATION ZONE │ CENTER WORKING ZONE (LUMENVERSE CANVAS)   │ RIGHT AI INTELLIGENCE │
│ (Collapsible)        │                                           │ PANEL (Collapsible)   │
│                      │  ┌─────────────────────────────────────┐  │                       │
│ • Overview           │  │ 1. Signature Overview Dashboard     │  │ • Contextual Insights │
│ • Ask ECHO           │  │    - Quick Ask ECHO Bar             │  │   & Verbatim Excerpts │
│ • Forgotten Knowledge│  │    - Discovery Portal Preview       │  │ • Related Memories    │
│ • Knowledge Vault    │  │    - Memory Health & Constellation  │  │ • Source Documents    │
│   (Library + Upload) │  ├─────────────────────────────────────┤  │   & Page Chunks       │
│ • Knowledge Graph    │  │ 2. Ask ECHO Conversational Studio   │  │ • Recent Discoveries  │
│ • Memory Timeline    │  │    - Epistemic Split (Fact vs AI)   │  │ • Verification State  │
│ • Decision Intel     │  │    - Follow-Up Chips & Copy Action  │  │   & Team Annotations  │
│ • Analytics          │  ├─────────────────────────────────────┤  │                       │
│ • Team Workspace     │  │ 3. Forgotten Knowledge Discovery    │  │                       │
│ • Settings           │  │ 4. Knowledge Vault & 9-Stage Ingest │  │                       │
│                      │  │ 5. Memory Constellation Graph       │  │                       │
│                      │  │ 6. Living Memory Timeline           │  │                       │
│                      │  │ 7. Decision Intel / Analytics /     │  │                       │
│                      │  │    Team Workspace / Settings        │  │                       │
│                      │  └─────────────────────────────────────┘  │                       │
└──────────────────────┴─────────────────────┬─────────────────────┴───────────────────────┘
                                             ▼
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│           EXISTING EXPRESS + SQLITE + 64-D VECTOR + GEMINI HYBRID RAG BACKEND            │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

#### B. Interactive Component & State Mapping across Phases
1. **Phase 2 — Design Foundation**:
   - Load Google Fonts `Space Grotesk`, `Inter`, and `JetBrains Mono`.
   - Replace all CSS variables with LUMENVERSE Dark (`#0B1220`, `#091019`, `#10202B`, `#162C37`, `#43E0C1`, `#A78BFA`, `#FF786B`) and Light (`#F4F0E8`, `#EAEFEA`, `#FFFFFF`, `#F8FBF9`, `#138E7B`, `#7659B9`, `#D95D54`) tokens.
   - Create centralized LUMENVERSE UI primitives (`LumenComponents`) with toast notification support, citation chips, skeleton loaders, and keyboard focus rings.
2. **Phase 3 — Application Redesign**:
   - **Signature Dashboard**: Replace boxy stat cards with a cohesive telemetry ribbon (Total Memories, Indexed Documents, Decisions Captured, Knowledge Connections, Knowledge Health Bar), an interactive **Quick Ask ECHO** launcher that routes directly into an active inquiry, a **Forgotten Knowledge Discovery Portal Preview**, Recent Discoveries, and the Living Activity Stream.
   - **Ask ECHO Experience**: Add dynamic follow-up question suggestions, one-click **Copy Answer** with toast feedback, related knowledge links, and distinct visual styling for Verified Information (`--accent-primary` Lumen Mint) vs. AI Interpretation (`--accent-ai` Nebula Violet) vs. Evidence Gaps (`--accent-warning` Solar Coral).
   - **Forgotten Knowledge Discovery Portal**: Elevated central search portal with live 14-step execution trace, similarity meters, root-cause vs. verified-solution comparison cards, lessons learned, and direct source document inspection.
   - **Knowledge Vault & Ingestion**: Unified tabbed workspace ("Document & Memory Library" + "Ingest & Extract Documents") featuring category filters, hybrid/lexical search toggle, 9-stage processing telemetry, and side-panel document preview.
   - **Memory Constellation (Knowledge Graph) & Living Memory Timeline**: Theme-aware SVG constellation canvas using LUMENVERSE semantic colors (Lumen Mint active edges, Nebula Violet AI edges) and a luminous chronological timeline.
   - **Settings & Notification Center**: Dedicated Settings view for theme posture, reduced-motion toggle, default multilingual response language (`EN`/`TA`/`HI`), voice readback preferences, session security status, and an interactive notification drawer in the top bar.
3. **Phase 4 & 5 — Micro-Interactions, Accessibility & Validation**:
   - Verify keyboard accessibility, `prefers-reduced-motion` compliance, mobile/tablet drawer ergonomics, zero horizontal overflow, and run `compile_applet` + `lint_applet` to ensure zero regressions.
