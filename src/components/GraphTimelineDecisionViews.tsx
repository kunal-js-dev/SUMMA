import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  ExternalLink,
  Filter,
  GitBranch,
  Plus,
  RotateCcw,
  Scale,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { echoApi } from '../services/api.ts';
import {
  DecisionRecord,
  DocumentRecord,
  GraphEntity,
  GraphEntityType,
  GraphRelationship,
  TimelineEvent,
  UserRole,
} from '../types/echo.ts';
import { ContextInspectorPayload } from './RightIntelligencePanel.tsx';

// ============================================================================
// G — MEMORY CONSTELLATION (INTERACTIVE ORGANIZATIONAL KNOWLEDGE GRAPH)
// ============================================================================

interface KnowledgeGraphViewProps {
  onInspect: (payload: ContextInspectorPayload) => void;
}

const ENTITY_COLORS: Record<GraphEntityType, string> = {
  SOLUTION: 'var(--accent-primary)',
  PROJECT: 'var(--accent-primary)',
  TECHNOLOGY: 'var(--accent-secondary)',
  DECISION: 'var(--accent-ai)',
  DOCUMENT: 'var(--accent-ai)',
  EVENT: 'var(--accent-ai)',
  PROBLEM: 'var(--accent-warning)',
  PERSON: 'var(--text-primary)',
  DEPARTMENT: 'var(--text-secondary)',
};

export const KnowledgeGraphView: React.FC<KnowledgeGraphViewProps> = ({ onInspect }) => {
  const [entities, setEntities] = useState<GraphEntity[]>([]);
  const [relationships, setRelationships] = useState<GraphRelationship[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [draggingCanvas, setDraggingCanvas] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      setZoom((prev) => {
        const next = Math.min(2.6, Math.max(0.5, Number((prev * factor).toFixed(2))));
        return next;
      });
    };
    svgEl.addEventListener('wheel', handleWheel, { passive: false });
    return () => svgEl.removeEventListener('wheel', handleWheel);
  }, [loading]);

  const handleFocusNode = (entityId: string, pos: { x: number; y: number }) => {
    const targetZoom = 1.85;
    setSelectedEntityId(entityId);
    setZoom(targetZoom);
    setPan({
      x: Math.round((480 - pos.x) * targetZoom),
      y: Math.round((300 - pos.y) * targetZoom),
    });
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  useEffect(() => {
    setLoading(true);
    echoApi
      .getKnowledgeGraph()
      .then((res) => {
        const safeEnts = Array.isArray(res?.entities) ? res.entities : [];
        const safeRels = Array.isArray(res?.relationships) ? res.relationships : [];
        setEntities(safeEnts);
        setRelationships(safeRels);
        if (safeEnts.length > 0) {
          const probNode =
            safeEnts.find((e) => e.entity_type === 'PROBLEM') || safeEnts[0];
          setSelectedEntityId(probNode.id);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredEntities = useMemo(() => {
    return entities.filter((e) => {
      if (typeFilter !== 'ALL' && e.entity_type !== typeFilter) return false;
      if (
        searchQuery.trim() &&
        !`${e.name} ${e.description} ${e.entity_type}`
          .toLowerCase()
          .includes(searchQuery.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [entities, typeFilter, searchQuery]);

  // Compute deterministic constellation rings for SVG graph
  const nodePositions = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    const count = filteredEntities.length;
    const centerX = 480;
    const centerY = 300;

    filteredEntities.forEach((ent, idx) => {
      const ring = idx % 3;
      const radius = ring === 0 ? 115 : ring === 1 ? 205 : 275;
      const angle = (idx / Math.max(1, count)) * Math.PI * 2;
      map.set(ent.id, {
        x: Math.round(centerX + Math.cos(angle) * radius),
        y: Math.round(centerY + Math.sin(angle) * radius * 0.82),
      });
    });
    return map;
  }, [filteredEntities]);

  const visibleRelationships = useMemo(() => {
    return relationships.filter(
      (r) => nodePositions.has(r.source_id) && nodePositions.has(r.target_id)
    );
  }, [relationships, nodePositions]);

  const selectedEntity = entities.find((e) => e.id === selectedEntityId) || null;
  const connectedEdges = useMemo(() => {
    if (!selectedEntityId) return [];
    return relationships
      .filter((r) => r.source_id === selectedEntityId || r.target_id === selectedEntityId)
      .map((r) => {
        const isOutgoing = r.source_id === selectedEntityId;
        const otherId = isOutgoing ? r.target_id : r.source_id;
        const otherNode = entities.find((e) => e.id === otherId);
        return {
          relationship: r,
          isOutgoing,
          otherNode,
        };
      });
  }, [selectedEntityId, relationships, entities]);

  const connectedNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (!selectedEntityId) return set;
    set.add(selectedEntityId);
    relationships.forEach((r) => {
      if (r.source_id === selectedEntityId) set.add(r.target_id);
      if (r.target_id === selectedEntityId) set.add(r.source_id);
    });
    return set;
  }, [selectedEntityId, relationships]);

  const entityTypes: ('ALL' | GraphEntityType)[] = [
    'ALL',
    'PROBLEM',
    'SOLUTION',
    'DECISION',
    'PROJECT',
    'DOCUMENT',
    'PERSON',
    'DEPARTMENT',
    'TECHNOLOGY',
    'EVENT',
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1440px] mx-auto min-w-0">
      <div className="space-y-1.5 pb-6 border-b border-[var(--border-color)]">
        <div className="text-xs font-mono text-[var(--accent-primary)]">
          LUMENVERSE MEMORY CONSTELLATION — 9 ENTITY TYPES · 7 RELATIONSHIP PREDICATES
        </div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Organizational Memory Constellation
        </h1>
        <p className="text-sm text-[var(--text-secondary)] max-w-3xl">
          Explore living connections across Documents, People, Projects, Decisions, Problems, Solutions, Events, and Technologies. Lumen Mint highlights active relationships while Nebula Violet marks AI-synthesized intelligence links.
        </p>
      </div>

      {/* Graph Controls Toolbar */}
      <div className="p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-3 min-w-0">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <div className="relative w-full sm:w-64 min-w-0">
            <label htmlFor="constellation-search-input" className="sr-only">
              Search connected knowledge in Memory Constellation
            </label>
            <Search className="w-3.5 h-3.5 text-[var(--accent-primary)] absolute left-3 top-2.5" />
            <input
              id="constellation-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search connected knowledge..."
              className="w-full min-w-0 pl-8 pr-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {entityTypes.map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors whitespace-nowrap ${typeFilter === t
                  ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Graph Viewport + Connected Node Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-w-0">
        {/* Interactive SVG Constellation Canvas (8 cols) */}
        <div className="lg:col-span-8 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-sidebar)] lumen-ambient-glow overflow-hidden flex flex-col min-w-0">
          <div className="relative h-[340px] sm:h-[460px] lg:h-[540px] w-full">
            {/* Compact Floating Zoom & Reset Controls at Top-Right Corner of Canvas */}
            <div className="absolute top-3 right-3 z-10 flex items-center gap-1 p-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)]/90 backdrop-blur-xs shadow-sm">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.2).toFixed(2))))}
                className="h-7 w-7 rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent-primary)] flex items-center justify-center transition-colors cursor-pointer"
                title="Zoom in"
                aria-label="Zoom in constellation graph"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.2).toFixed(2))))}
                className="h-7 w-7 rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent-primary)] flex items-center justify-center transition-colors cursor-pointer"
                title="Zoom out"
                aria-label="Zoom out constellation graph"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                className="h-7 w-7 rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent-primary)] flex items-center justify-center transition-colors cursor-pointer"
                title="Reset to complete graph view"
                aria-label="Reset constellation graph viewport"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
            {loading ? (
              <div className="h-full flex items-center justify-center text-xs font-mono text-[var(--text-secondary)]">
                Mapping Memory Constellation Topology...
              </div>
            ) : (
              <svg
                ref={svgRef}
                viewBox="0 0 960 600"
                className="w-full h-full cursor-grab active:cursor-grabbing select-none touch-none"
                onMouseDown={(e) => {
                  setDraggingCanvas(true);
                  setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
                }}
                onMouseMove={(e) => {
                  if (!draggingCanvas) return;
                  setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
                }}
                onMouseUp={() => setDraggingCanvas(false)}
                onMouseLeave={() => setDraggingCanvas(false)}
                onTouchStart={(e) => {
                  if (e.touches.length !== 1) return;
                  const t = e.touches[0];
                  setDraggingCanvas(true);
                  setDragStart({ x: t.clientX - pan.x, y: t.clientY - pan.y });
                }}
                onTouchMove={(e) => {
                  if (!draggingCanvas || e.touches.length !== 1) return;
                  const t = e.touches[0];
                  setPan({ x: t.clientX - dragStart.x, y: t.clientY - dragStart.y });
                }}
                onTouchEnd={() => setDraggingCanvas(false)}
              >
                <g
                  style={{
                    transform: `translate(${480 + pan.x}px, ${300 + pan.y}px) scale(${zoom}) translate(-480px, -300px)`,
                    transition: draggingCanvas
                      ? 'none'
                      : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  {/* Constellation Connection Threads */}
                  {visibleRelationships.map((rel) => {
                    const src = nodePositions.get(rel.source_id);
                    const tgt = nodePositions.get(rel.target_id);
                    if (!src || !tgt) return null;
                    const isHighlighted =
                      rel.source_id === selectedEntityId || rel.target_id === selectedEntityId;
                    const midX = (src.x + tgt.x) / 2;
                    const midY = (src.y + tgt.y) / 2;

                    return (
                      <g
                        key={rel.id}
                        style={{
                          opacity: selectedEntityId && !isHighlighted ? 0.28 : 1,
                          transition: 'opacity 250ms ease',
                        }}
                      >
                        <line
                          x1={src.x}
                          y1={src.y}
                          x2={tgt.x}
                          y2={tgt.y}
                          stroke={
                            isHighlighted ? 'var(--accent-primary)' : 'var(--border-color)'
                          }
                          strokeWidth={isHighlighted ? 2.4 : 1.1}
                          strokeOpacity={isHighlighted ? 0.95 : 0.65}
                        />
                        {isHighlighted && (
                          <text
                            x={midX}
                            y={midY - 6}
                            textAnchor="middle"
                            fill="var(--accent-primary)"
                            fontSize="9"
                            fontFamily="var(--font-mono)"
                          >
                            {rel.relationship_type}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Constellation Nodes */}
                  {filteredEntities.map((ent) => {
                    const pos = nodePositions.get(ent.id);
                    if (!pos) return null;
                    const isSelected = ent.id === selectedEntityId;
                    const isConnected = connectedNodeIds.has(ent.id);
                    const color = ENTITY_COLORS[ent.entity_type] || 'var(--accent-ai)';

                    return (
                      <g
                        key={ent.id}
                        transform={`translate(${pos.x}, ${pos.y})`}
                        className="cursor-pointer"
                        style={{
                          opacity: selectedEntityId && !isConnected ? 0.32 : 1,
                          transition: 'opacity 250ms ease',
                        }}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleFocusNode(ent.id, pos);
                        }}
                      >
                        {isSelected && (
                          <circle
                            r={25}
                            fill="none"
                            stroke="var(--accent-primary)"
                            strokeWidth={1.8}
                            strokeDasharray="4 3"
                            className="lumen-node-pulse"
                          />
                        )}
                        <circle
                          r={isSelected ? 17 : 13}
                          fill="var(--bg-surface)"
                          stroke={color}
                          strokeWidth={isSelected ? 3.2 : 2}
                        />
                        <circle r={4.5} fill={color} />
                        <text
                          y={28}
                          textAnchor="middle"
                          fill="var(--text-primary)"
                          fontSize="10"
                          fontWeight={isSelected ? '700' : '500'}
                          fontFamily="var(--font-body)"
                        >
                          {ent.name.length > 24 ? `${ent.name.slice(0, 22)}…` : ent.name}
                        </text>
                        <text
                          y={40}
                          textAnchor="middle"
                          fill={color}
                          fontSize="8.5"
                          fontFamily="var(--font-mono)"
                        >
                          {ent.entity_type}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </svg>
            )}
          </div>

          {/* Non-Obscuring Legend Footer Bar */}
          <div className="px-3 sm:px-4 py-2.5 border-t border-[var(--border-color)] bg-[var(--bg-surface)] text-[10px] sm:text-[11px] text-[var(--text-primary)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
              <div className="flex items-center gap-1.5 font-mono">
                <span className="w-2.5 h-2.5 rounded-full inline-block bg-[var(--accent-primary)] shrink-0" />
                <span>SOLUTION / PROJECT (Lumen Mint)</span>
              </div>
              <div className="flex items-center gap-1.5 font-mono">
                <span className="w-2.5 h-2.5 rounded-full inline-block bg-[var(--accent-ai)] shrink-0" />
                <span>DECISION / AI INTEL (Nebula Violet)</span>
              </div>
              <div className="flex items-center gap-1.5 font-mono">
                <span className="w-2.5 h-2.5 rounded-full inline-block bg-[var(--accent-warning)] shrink-0" />
                <span>PROBLEM / INCIDENT (Solar Coral)</span>
              </div>
            </div>
            <span className="font-mono text-[10px] text-[var(--text-secondary)]">
              {filteredEntities.length} nodes · {visibleRelationships.length} threads
            </span>
          </div>
        </div>

        {/* Selected Node & Expanded Relationships Column (4 cols) */}
        <div className="lg:col-span-4 p-4 sm:p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-5 min-w-0">
          {selectedEntity ? (
            <>
              <div className="space-y-1.5 pb-4 border-b border-[var(--border-color)]">
                <span className="text-xs font-mono text-[var(--accent-primary)]">
                  CONSTELLATION NODE · {selectedEntity.entity_type}
                </span>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  {selectedEntity.name}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {selectedEntity.description}
                </p>
                {selectedEntity.source_document_id && (
                  <button
                    onClick={() =>
                      onInspect({
                        type: 'DOCUMENT',
                        title: selectedEntity.source_document_title || selectedEntity.name,
                        subtitle: `Linked from ${selectedEntity.entity_type} node`,
                        documentId: selectedEntity.source_document_id || undefined,
                      })
                    }
                    className="mt-2 px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold text-xs inline-flex items-center gap-1.5"
                  >
                    <span>Open Source Record</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <GitBranch className="w-4 h-4 text-[var(--accent-primary)]" />
                    <span>Connected Knowledge Threads</span>
                  </span>
                  <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                    {connectedEdges.length} edges
                  </span>
                </div>

                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {connectedEdges.map(({ relationship, isOutgoing, otherNode }) => (
                    <div
                      key={relationship.id}
                      onClick={() => {
                        if (otherNode) setSelectedEntityId(otherNode.id);
                      }}
                      className="p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between font-mono text-[11px] text-[var(--accent-primary)]">
                        <span>
                          {isOutgoing
                            ? `—[${relationship.relationship_type}]→`
                            : `←[${relationship.relationship_type}]—`}
                        </span>
                        <span className="text-[var(--accent-ai)]">{otherNode?.entity_type}</span>
                      </div>
                      <div className="font-semibold text-[var(--text-primary)]">
                        {otherNode?.name || relationship.target_id}
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {relationship.evidence_excerpt}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-[var(--text-secondary)]">
              Click any node in the Memory Constellation to explore its connected organizational relationships.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// H — LIVING MEMORY TIMELINE
// ============================================================================

interface MemoryTimelineViewProps {
  onInspect: (payload: ContextInspectorPayload) => void;
}

export const MemoryTimelineView: React.FC<MemoryTimelineViewProps> = ({ onInspect }) => {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [eventTypeFilter, setEventTypeFilter] = useState('ALL');
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(true);

  const loadTimeline = async () => {
    setLoading(true);
    try {
      const res = await echoApi.getTimeline({
        eventType: eventTypeFilter,
        project: projectFilter,
        dateFrom,
        dateTo,
      });
      setEvents(Array.isArray(res?.events) ? res.events : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimeline();
  }, [eventTypeFilter, projectFilter, dateFrom, dateTo]);

  const projects = useMemo(() => {
    const s = new Set<string>(['ALL']);
    events.forEach((e) => s.add(e.project_name));
    return Array.from(s);
  }, [events]);

  const filteredEvents = useMemo(() => {
    if (!searchQuery.trim()) return events;
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) =>
      `${ev.title} ${ev.description} ${ev.project_name} ${ev.event_type}`
        .toLowerCase()
        .includes(q)
    );
  }, [events, searchQuery]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1440px] mx-auto min-w-0">
      <div className="space-y-1.5 pb-6 border-b border-[var(--border-color)]">
        <div className="text-xs font-mono text-[var(--accent-primary)]">
          LUMENVERSE LIVING MEMORY TIMELINE · CHRONOLOGICAL PROVENANCE
        </div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Living Memory Timeline
        </h1>
        <p className="text-sm text-[var(--text-secondary)] max-w-3xl">
          Present historical events as a flowing visual sequence. Trace major decisions, problems and verified solutions, project milestones, and lessons learned with luminous markers and source references.
        </p>
      </div>

      {/* Search & Filters Bar */}
      <div className="p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] space-y-3 text-xs min-w-0">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 min-w-0">
          <div className="relative flex-1 min-w-0">
            <label htmlFor="timeline-search-input" className="sr-only">
              Search timeline events, decisions, lessons, or milestones
            </label>
            <Search className="w-3.5 h-3.5 text-[var(--accent-primary)] absolute left-3 top-2.5" />
            <input
              id="timeline-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search timeline events, decisions, lessons, or milestones..."
              className="w-full min-w-0 pl-8 pr-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] focus:border-[var(--accent-primary)] outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-[var(--accent-primary)] mr-1" />
            {['ALL', 'INCIDENT', 'SOLUTION', 'DECISION', 'UPLOAD', 'ORG_CHANGE'].map((t) => (
              <button
                key={t}
                onClick={() => setEventTypeFilter(t)}
                className={`px-2.5 py-1 rounded-lg font-mono transition-colors whitespace-nowrap ${eventTypeFilter === t
                  ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)]">
          <span className="font-mono text-[var(--text-secondary)]">
            Showing {filteredEvents.length} historical memory event(s)
          </span>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <label htmlFor="timeline-project-filter" className="sr-only">
              Filter by project
            </label>
            <select
              id="timeline-project-filter"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="w-full sm:w-auto px-2.5 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
            >
              {projects.map((p) => (
                <option key={p} value={p}>
                  {p === 'ALL' ? 'All Projects' : p}
                </option>
              ))}
            </select>

            <label htmlFor="timeline-date-from" className="sr-only">
              Start Date
            </label>
            <input
              id="timeline-date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="flex-1 sm:flex-initial min-w-0 px-2.5 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] font-mono"
              title="Start Date"
            />
            <span className="text-[var(--text-secondary)]">to</span>
            <label htmlFor="timeline-date-to" className="sr-only">
              End Date
            </label>
            <input
              id="timeline-date-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="flex-1 sm:flex-initial min-w-0 px-2.5 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] font-mono"
              title="End Date"
            />
          </div>
        </div>
      </div>

      {/* Flowing Chronological Event Stream with Luminous Markers */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 bg-[var(--bg-surface)] rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="relative pl-5 sm:pl-8 border-l border-[var(--border-color)] space-y-5 ml-1.5 sm:ml-2 min-w-0">
          {filteredEvents.map((ev) => {
            const markerColor =
              ev.event_type === 'INCIDENT'
                ? 'bg-[var(--accent-warning)] border-[var(--accent-warning)]'
                : ev.event_type === 'SOLUTION'
                  ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)]'
                  : 'bg-[var(--accent-ai)] border-[var(--accent-ai)]';

            const labelColor =
              ev.event_type === 'INCIDENT'
                ? 'text-[var(--accent-warning)]'
                : ev.event_type === 'SOLUTION'
                  ? 'text-[var(--accent-primary)]'
                  : 'text-[var(--accent-ai)]';

            return (
              <div
                key={ev.id}
                onClick={() =>
                  onInspect({
                    type: 'DOCUMENT',
                    title: ev.title,
                    subtitle: `${ev.event_type} · ${ev.project_name} · ${ev.event_date}`,
                    documentId: ev.source_document_id || undefined,
                  })
                }
                className="p-4 sm:p-5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors space-y-2 relative min-w-0"
              >
                {/* Luminous Timeline Marker */}
                <span
                  className={`w-3.5 h-3.5 rounded-full border-2 absolute -left-[27px] sm:-left-[39px] top-6 ${markerColor}`}
                  aria-hidden="true"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[var(--text-secondary)]">
                    <span className={`font-mono font-bold ${labelColor}`}>
                      {ev.event_type}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[var(--text-primary)]">
                      {ev.project_name}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.department_name || 'Core Platform'}</span>
                  </div>

                  <div className="flex items-center gap-1.5 font-mono tabular-nums text-[var(--accent-primary)]">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{ev.event_date}</span>
                  </div>
                </div>

                <h3 className="text-base font-bold text-[var(--text-primary)]">{ev.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {ev.description}
                </p>

                {ev.source_document_title && (
                  <div className="text-[11px] font-mono text-[var(--accent-ai)] pt-1">
                    Source Reference: {ev.source_document_title} ({ev.source_location || 'Section 1'})
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// O — ORGANIZATIONAL DECISION INTELLIGENCE
// ============================================================================

interface DecisionIntelligenceViewProps {
  onInspect: (payload: ContextInspectorPayload) => void;
  userRole: UserRole;
}

export const DecisionIntelligenceView: React.FC<DecisionIntelligenceViewProps> = ({
  onInspect,
  userRole,
}) => {
  const [decisions, setDecisions] = useState<DecisionRecord[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [showNewForm, setShowNewForm] = useState(false);
  const [title, setTitle] = useState('');
  const [decisionMaker, setDecisionMaker] = useState('');
  const [projectName] = useState('Atlas Core Ledger');
  const [decisionDate] = useState(new Date().toISOString().slice(0, 10));
  const [context, setContext] = useState('');
  const [reasoning, setReasoning] = useState('');
  const [supportingEvidence, setSupportingEvidence] = useState('');
  const [outcome, setOutcome] = useState('');
  const [sourceDocumentId, setSourceDocumentId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    const [decRes, docRes] = await Promise.all([
      echoApi.getDecisions(),
      echoApi.getDocuments(),
    ]);
    const decs = Array.isArray(decRes?.decisions) ? decRes.decisions : [];
    const docs = Array.isArray(docRes?.documents) ? docRes.documents : [];
    setDecisions(decs);
    setDocuments(docs);
    if (docs.length > 0 && !sourceDocumentId) {
      setSourceDocumentId(docs[0].id);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await echoApi.createDecision({
        title,
        decisionDate,
        decisionMaker,
        projectName,
        context,
        reasoning,
        supportingEvidence,
        outcome,
        sourceDocumentId,
        sourceLocation: 'Section 1 · Architecture Review',
      });
      setShowNewForm(false);
      setTitle('');
      setContext('');
      setReasoning('');
      setSupportingEvidence('');
      setOutcome('');
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record decision.');
    }
  };

  const canCreate = userRole === 'ADMIN' || userRole === 'MANAGER' || userRole === 'ENGINEER';

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1440px] mx-auto min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-color)] min-w-0">
        <div className="space-y-1.5 min-w-0">
          <div className="text-xs font-mono text-[var(--accent-ai)]">
            ARCHITECTURAL & OPERATIONAL DECISION PROVENANCE
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Organizational Decision Intelligence
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-3xl">
            Explore the context, reasoning, supporting evidence, decision makers, and verified outcomes behind critical organizational decisions.
          </p>
        </div>

        {canCreate && (
          <button
            onClick={() => setShowNewForm((prev) => !prev)}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{showNewForm ? 'Close Form' : 'Record New Decision'}</span>
          </button>
        )}
      </div>

      {showNewForm && (
        <form
          onSubmit={handleCreateDecision}
          className="p-4 sm:p-6 rounded-2xl border border-[var(--accent-primary)] bg-[var(--bg-surface)] space-y-4 text-xs min-w-0"
        >
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Log Organizational Decision Record (ADR)
          </h2>
          {error && <div role="alert" className="text-[var(--accent-warning)]">{error}</div>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 min-w-0">
            <div className="space-y-1 min-w-0">
              <label htmlFor="adr-title-input" className="text-[var(--text-secondary)]">
                Decision Title
              </label>
              <input
                id="adr-title-input"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Standardize on PgBouncer Transaction Mode"
                className="w-full min-w-0 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1 min-w-0">
              <label htmlFor="adr-maker-input" className="text-[var(--text-secondary)]">
                Decision Maker
              </label>
              <input
                id="adr-maker-input"
                type="text"
                required
                value={decisionMaker}
                onChange={(e) => setDecisionMaker(e.target.value)}
                placeholder="e.g., Architecture Review Board"
                className="w-full min-w-0 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1 min-w-0">
              <label htmlFor="adr-source-doc-select" className="text-[var(--text-secondary)]">
                Linked Source Document
              </label>
              <select
                id="adr-source-doc-select"
                value={sourceDocumentId}
                onChange={(e) => setSourceDocumentId(e.target.value)}
                className="w-full min-w-0 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
              >
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
            <div className="space-y-1 min-w-0">
              <label htmlFor="adr-context-input" className="text-[var(--text-secondary)]">
                Historical Context & Problem
              </label>
              <textarea
                id="adr-context-input"
                rows={2}
                required
                value={context}
                onChange={(e) => setContext(e.target.value)}
                className="w-full min-w-0 p-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1 min-w-0">
              <label htmlFor="adr-reasoning-input" className="text-[var(--text-secondary)]">
                Reasoning & Trade-Offs
              </label>
              <textarea
                id="adr-reasoning-input"
                rows={2}
                required
                value={reasoning}
                onChange={(e) => setReasoning(e.target.value)}
                className="w-full min-w-0 p-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1 min-w-0">
              <label htmlFor="adr-evidence-input" className="text-[var(--text-secondary)]">
                Supporting Evidence
              </label>
              <input
                id="adr-evidence-input"
                type="text"
                value={supportingEvidence}
                onChange={(e) => setSupportingEvidence(e.target.value)}
                className="w-full min-w-0 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1 min-w-0">
              <label htmlFor="adr-outcome-input" className="text-[var(--text-secondary)]">
                Measured Outcome
              </label>
              <input
                id="adr-outcome-input"
                type="text"
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                className="w-full min-w-0 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[38px] px-5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--text-on-accent)] font-bold"
            >
              Save Decision Record
            </button>
          </div>
        </form>
      )}

      {/* Decision Records List */}
      <div className="space-y-4 min-w-0">
        {decisions.map((dec) => (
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
            className="p-4 sm:p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors space-y-4 min-w-0"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
              <div className="space-y-1 min-w-0">
                <div className="text-xs text-[var(--text-secondary)] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <span className="font-mono font-bold text-[var(--accent-ai)]">
                    {dec.id.toUpperCase()}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{dec.project_name}</span>
                  <span aria-hidden="true">·</span>
                  <span>{dec.department_name || 'Core Platform'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{dec.decision_date}</span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <Scale className="w-4 h-4 text-[var(--accent-ai)] shrink-0" />
                  <span>{dec.title}</span>
                </h3>
              </div>

              <div className="sm:text-right font-mono text-xs shrink-0">
                <div className="text-[var(--accent-primary)] font-semibold">{dec.status}</div>
                <div className="text-[var(--text-secondary)]">{dec.decision_maker}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                  HISTORICAL CONTEXT
                </div>
                <p className="text-[var(--text-primary)] leading-relaxed">{dec.context}</p>
              </div>
              <div className="space-y-1">
                <div className="font-mono text-[11px] text-[var(--accent-ai)]">
                  ARCHITECTURAL REASONING
                </div>
                <p className="text-[var(--text-primary)] leading-relaxed">{dec.reasoning}</p>
              </div>
              <div className="space-y-1">
                <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                  SUPPORTING EVIDENCE
                </div>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  {dec.supporting_evidence}
                </p>
              </div>
              <div className="space-y-1">
                <div className="font-mono text-[11px] text-[var(--accent-primary)]">
                  VERIFIED OUTCOME
                </div>
                <p className="text-[var(--text-primary)] font-medium leading-relaxed">
                  {dec.outcome}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[var(--text-secondary)]">
              <span className="break-words">
                Source Document: {dec.source_document_title} ({dec.source_location})
              </span>
              <span className="text-[var(--accent-primary)] shrink-0">Inspect Provenance →</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
