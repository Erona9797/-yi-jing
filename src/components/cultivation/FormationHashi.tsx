import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HASHI_LEVELS, type HashiNode } from './puzzlesData';
import type { FormationStageProps } from './FormationSudoku';

interface EdgePair {
  key: string;
  a: HashiNode;
  b: HashiNode;
  horizontal: boolean;
}

function makeEdgeKey(id1: number, id2: number): string {
  return id1 < id2 ? `${id1}-${id2}` : `${id2}-${id1}`;
}

function edgesCross(e1: EdgePair, e2: EdgePair): boolean {
  if (e1.horizontal === e2.horizontal) return false;
  const h = e1.horizontal ? e1 : e2;
  const v = e1.horizontal ? e2 : e1;
  const hRow = h.a.r;
  const hMinC = Math.min(h.a.c, h.b.c);
  const hMaxC = Math.max(h.a.c, h.b.c);
  const vCol = v.a.c;
  const vMinR = Math.min(v.a.r, v.b.r);
  const vMaxR = Math.max(v.a.r, v.b.r);
  return hRow > vMinR && hRow < vMaxR && vCol > hMinC && vCol < hMaxC;
}

/**
 * 八卦連星 — Hashiwokakero (5–7 Node Celestial Star Chart)
 * Connect orthogonal star nodes with single or double non-crossing bridges
 * so every node matches its number and all stars form one connected constellation.
 * Interaction: Click two aligned star nodes OR click the corridor between them to cycle 0 → 1 → 2 → 0.
 */
export function FormationHashi({ puzzleSeed, onComplete, onPlayClick }: FormationStageProps) {
  const { t } = useTranslation();

  const [levelIdx, setLevelIdx] = useState<number>(() =>
    Math.floor(Math.random() * HASHI_LEVELS.length)
  );
  const [bridges, setBridges] = useState<Partial<Record<string, 1 | 2>>>({});
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [crossingHint, setCrossingHint] = useState(false);
  const [solved, setSolved] = useState(false);
  const completedRef = useRef(false);
  const isFirstMount = useRef(true);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    setLevelIdx((prev) => {
      const next = (prev + 1 + Math.floor(Math.random() * (HASHI_LEVELS.length - 1))) % HASHI_LEVELS.length;
      return next;
    });
    setBridges({});
    setSelectedNodeId(null);
    setCrossingHint(false);
    setSolved(false);
    completedRef.current = false;
  }, [puzzleSeed]);

  const level = HASHI_LEVELS[levelIdx];

  // Compute all valid unobstructed orthogonal neighbor pairs
  const validEdges = useMemo<EdgePair[]>(() => {
    const pairs: EdgePair[] = [];
    const nodes = level.nodes;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        if (a.r !== b.r && a.c !== b.c) continue;
        // Ensure no other node lies strictly between a and b
        const blocked = nodes.some((other) => {
          if (other.id === a.id || other.id === b.id) return false;
          if (a.r === b.r && other.r === a.r) {
            return other.c > Math.min(a.c, b.c) && other.c < Math.max(a.c, b.c);
          }
          if (a.c === b.c && other.c === a.c) {
            return other.r > Math.min(a.r, b.r) && other.r < Math.max(a.r, b.r);
          }
          return false;
        });
        if (!blocked) {
          pairs.push({
            key: makeEdgeKey(a.id, b.id),
            a,
            b,
            horizontal: a.r === b.r,
          });
        }
      }
    }
    return pairs;
  }, [level]);

  const edgeByKey = useMemo(() => {
    const map = new Map<string, EdgePair>();
    for (const e of validEdges) map.set(e.key, e);
    return map;
  }, [validEdges]);

  const degrees = useMemo(() => {
    const deg = new Map<number, number>();
    for (const n of level.nodes) deg.set(n.id, 0);
    for (const [key, count] of Object.entries(bridges)) {
      const edge = edgeByKey.get(key);
      if (!edge || !count) continue;
      deg.set(edge.a.id, (deg.get(edge.a.id) ?? 0) + count);
      deg.set(edge.b.id, (deg.get(edge.b.id) ?? 0) + count);
    }
    return deg;
  }, [level.nodes, bridges, edgeByKey]);

  const isConnected = useMemo(() => {
    if (level.nodes.length === 0) return false;
    const adj = new Map<number, number[]>();
    for (const n of level.nodes) adj.set(n.id, []);
    for (const key of Object.keys(bridges)) {
      const edge = edgeByKey.get(key);
      if (!edge) continue;
      adj.get(edge.a.id)!.push(edge.b.id);
      adj.get(edge.b.id)!.push(edge.a.id);
    }
    const vis = new Set<number>([level.nodes[0].id]);
    const queue = [level.nodes[0].id];
    while (queue.length > 0) {
      const u = queue.shift()!;
      for (const v of adj.get(u) ?? []) {
        if (!vis.has(v)) {
          vis.add(v);
          queue.push(v);
        }
      }
    }
    return vis.size === level.nodes.length;
  }, [level.nodes, bridges, edgeByKey]);

  const satisfiedCount = useMemo(
    () => level.nodes.filter((n) => (degrees.get(n.id) ?? 0) === n.target).length,
    [level.nodes, degrees]
  );

  // Victory condition: all nodes match exact target degree AND single connected component
  useEffect(() => {
    if (completedRef.current) return;
    if (satisfiedCount === level.nodes.length && isConnected) {
      completedRef.current = true;
      setSolved(true);
      setSelectedNodeId(null);
      const timer = window.setTimeout(() => onComplete(), 300);
      return () => window.clearTimeout(timer);
    }
  }, [satisfiedCount, level.nodes.length, isConnected, onComplete]);

  const cycleEdge = useCallback(
    (edgeKey: string) => {
      if (solved) return;
      const targetEdge = edgeByKey.get(edgeKey);
      if (!targetEdge) return;

      const current = bridges[edgeKey] ?? 0;
      // When adding from 0 -> 1, verify it does not cross any active bridge
      if (current === 0) {
        const wouldCross = Object.keys(bridges).some((existingKey) => {
          const existing = edgeByKey.get(existingKey);
          return existing ? edgesCross(targetEdge, existing) : false;
        });
        if (wouldCross) {
          setCrossingHint(true);
          window.setTimeout(() => setCrossingHint(false), 1600);
          return;
        }
      }

      onPlayClick?.();
      setCrossingHint(false);
      setBridges((prev) => {
        const next = { ...prev };
        const cur = next[edgeKey] ?? 0;
        if (cur === 0) next[edgeKey] = 1;
        else if (cur === 1) next[edgeKey] = 2;
        else delete next[edgeKey];
        return next;
      });
    },
    [solved, edgeByKey, bridges, onPlayClick]
  );

  const handleNodeClick = useCallback(
    (nodeId: number) => {
      if (solved) return;
      if (selectedNodeId === null) {
        setSelectedNodeId(nodeId);
        return;
      }
      if (selectedNodeId === nodeId) {
        setSelectedNodeId(null);
        return;
      }
      const key = makeEdgeKey(selectedNodeId, nodeId);
      if (edgeByKey.has(key)) {
        cycleEdge(key);
        setSelectedNodeId(null);
      } else {
        // Switch selection to the newly tapped node
        setSelectedNodeId(nodeId);
      }
    },
    [solved, selectedNodeId, edgeByKey, cycleEdge]
  );

  const handleReset = useCallback(() => {
    if (solved) return;
    onPlayClick?.();
    setBridges({});
    setSelectedNodeId(null);
    setCrossingHint(false);
  }, [solved, onPlayClick]);

  // SVG coordinate space: 5×5 grid mapped to 0..320 with 40px padding
  const toCoord = (idx: number) => 40 + idx * 60;

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-[380px] mx-auto select-none">
      {/* Quiet tabular status strip */}
      <div className="w-full flex items-center justify-between text-[13px] font-label text-[#B9CCE8]">
        <span className="tabular-nums">
          {t('cultivation.nodesMatched', {
            matched: satisfiedCount,
            total: level.nodes.length,
          })}
          {crossingHint && (
            <span className="ml-2 text-[#F58A8A] font-bold">
              · {t('cultivation.crossingWarning')}
            </span>
          )}
          {!crossingHint && satisfiedCount === level.nodes.length && !isConnected && (
            <span className="ml-2 text-[#F5D88E] font-bold">
              · {t('cultivation.connectAllWarning')}
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={handleReset}
          disabled={solved}
          className="inline-flex items-center gap-1 text-[#E5BC64] hover:text-[#FFF0BF] disabled:opacity-40 cursor-pointer transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">restart_alt</span>
          <span>{t('cultivation.resetLevel')}</span>
        </button>
      </div>

      {/* Star Chart Canvas */}
      <div
        className={`w-full aspect-square max-w-[348px] rounded-2xl p-2 bg-[#0B162C] border-2 ${
          solved ? 'border-[#F5D88E] shadow-[0_0_28px_rgba(229,188,100,0.48)]' : 'border-[#C8933C]/70'
        } shadow-[0_12px_30px_rgba(4,10,24,0.55)] transition-all`}
      >
        <svg
          viewBox="0 0 320 320"
          className="w-full h-full rounded-xl bg-gradient-to-b from-[#0E1E3A] to-[#0A152B]"
        >
          {/* Subtle celestial coordinate dots */}
          {Array.from({ length: 5 }, (_, r) =>
            Array.from({ length: 5 }, (_, c) => (
              <circle
                key={`dot-${r}-${c}`}
                cx={toCoord(c)}
                cy={toCoord(r)}
                r="1.8"
                fill="#2D4A7C"
                opacity="0.7"
              />
            ))
          )}

          {/* Clickable corridors & rendered bridges */}
          {validEdges.map((edge) => {
            const x1 = toCoord(edge.a.c);
            const y1 = toCoord(edge.a.r);
            const x2 = toCoord(edge.b.c);
            const y2 = toCoord(edge.b.r);
            const count = bridges[edge.key] ?? 0;
            const isHighlightedCorridor =
              selectedNodeId !== null &&
              (edge.a.id === selectedNodeId || edge.b.id === selectedNodeId);

            // Offset vector for double bridge
            const dx = edge.horizontal ? 0 : 4.2;
            const dy = edge.horizontal ? 4.2 : 0;

            return (
              <g
                key={edge.key}
                onClick={() => {
                  setSelectedNodeId(null);
                  cycleEdge(edge.key);
                }}
                className="cursor-pointer"
              >
                {/* Generous invisible hit corridor */}
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="transparent"
                  strokeWidth="22"
                />
                {/* Faint dashed guide when 0 bridges */}
                {count === 0 && (
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isHighlightedCorridor ? '#E5BC64' : '#325184'}
                    strokeWidth={isHighlightedCorridor ? '2' : '1.4'}
                    strokeDasharray="4 5"
                    opacity={isHighlightedCorridor ? '0.9' : '0.55'}
                  />
                )}
                {/* Single bridge */}
                {count === 1 && (
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#E5BC64"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                  />
                )}
                {/* Double bridge */}
                {count === 2 && (
                  <>
                    <line
                      x1={x1 - dx}
                      y1={y1 - dy}
                      x2={x2 - dx}
                      y2={y2 - dy}
                      stroke="#F5D88E"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    <line
                      x1={x1 + dx}
                      y1={y1 + dy}
                      x2={x2 + dx}
                      y2={y2 + dy}
                      stroke="#F5D88E"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                  </>
                )}
              </g>
            );
          })}

          {/* Star Nodes */}
          {level.nodes.map((node) => {
            const cx = toCoord(node.c);
            const cy = toCoord(node.r);
            const deg = degrees.get(node.id) ?? 0;
            const isExact = deg === node.target;
            const isOver = deg > node.target;
            const isSelected = selectedNodeId === node.id;

            const fill = isOver
              ? '#5A1E2E'
              : isExact
                ? '#E5BC64'
                : '#142A52';
            const stroke = isOver
              ? '#FF9D9D'
              : isSelected
                ? '#FFF3C8'
                : isExact
                  ? '#FFF2C6'
                  : '#7B9ED4';
            const textColor = isOver
              ? '#FFC4C4'
              : isExact
                ? '#0B162C'
                : '#F2E5C6';

            return (
              <g
                key={node.id}
                onClick={() => handleNodeClick(node.id)}
                className="cursor-pointer"
                role="button"
                aria-label={`${node.target}`}
              >
                {isSelected && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r="24"
                    fill="none"
                    stroke="#F5D88E"
                    strokeWidth="2"
                    strokeDasharray="3 3"
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r="19"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? '3' : '2.2'}
                />
                <text
                  x={cx}
                  y={cy + 6}
                  textAnchor="middle"
                  fill={textColor}
                  fontSize="17"
                  fontWeight="700"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {node.target}
                </text>
                {isOver && (
                  <text
                    x={cx + 13}
                    y={cy - 10}
                    textAnchor="middle"
                    fill="#FF9D9D"
                    fontSize="12"
                    fontWeight="800"
                  >
                    !
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
