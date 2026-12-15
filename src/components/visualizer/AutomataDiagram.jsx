import { useId, useMemo, useState } from "react";

import { layoutAutomaton, RADIUS } from "./layoutAutomaton";

const MAX_DRAWN_STATES = 120;

// A dead state is not accepting and can never be left
function findDeadStates(automaton) {
  if (!automaton.acceptStates) return [];

  const accepting = new Set(automaton.acceptStates);

  return automaton.states
    .map((state) => state.id)
    .filter((id) => {
      if (id === automaton.startState || accepting.has(id)) return false;

      const outgoing = automaton.transitions.filter((t) => t.from === id);
      return outgoing.length > 0 && outgoing.every((t) => t.to === id);
    });
}

function AutomataDiagram({ automaton, title = "Automata Diagram" }) {
  const rawId = useId();
  const markerId = `arrow-${rawId.replace(/:/g, "")}`;

  // null = readable size (may scroll), "fit" = whole diagram, number = zoom
  const [zoom, setZoom] = useState(null);
  const [showDead, setShowDead] = useState(false);

  const dead = useMemo(
    () => (automaton ? findDeadStates(automaton) : []),
    [automaton]
  );

  const states = useMemo(
    () =>
      (automaton?.states || []).filter(
        (state) => showDead || !dead.includes(state.id)
      ),
    [automaton, dead, showDead]
  );

  const layout = useMemo(() => {
    if (!states.length || states.length > MAX_DRAWN_STATES) return null;

    return layoutAutomaton(states, automaton.transitions, automaton.startState);
  }, [automaton, states]);

  if (!automaton || !automaton.states?.length) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
        No automata available.
      </div>
    );
  }

  const acceptingStates = new Set(
    automaton.acceptStates ||
    (automaton.acceptState ? [automaton.acceptState] : [])
  );

  const step = (change) =>
    setZoom((z) =>
      Math.min(3, Math.max(0.4, (typeof z === "number" ? z : 1) + change))
    );

  const buttonClass =
    "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:border-blue-400";

  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            {title}
          </h2>

          <p className="text-sm text-slate-500">
            States and transitions visualization
          </p>
        </div>

        {layout && (
          <div className="flex gap-2">
            <button
              className={buttonClass}
              onClick={() => step(-0.2)}
              aria-label="Zoom out"
            >
              −
            </button>
            <button
              className={buttonClass}
              onClick={() => step(0.2)}
              aria-label="Zoom in"
            >
              +
            </button>
            <button className={buttonClass} onClick={() => setZoom("fit")}>
              Fit
            </button>
          </div>
        )}
      </div>

      {dead.length > 0 && (
        <label className="mb-3 flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={showDead}
            onChange={(e) => setShowDead(e.target.checked)}
          />
          Show dead state ({dead.join(", ")}). Missing arrows go to it.
        </label>
      )}

      {!layout ? (
        <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-700">
          This automaton has {states.length} states, which is too large to draw.
          Use the transition table below.
        </p>
      ) : (
        <div className="max-h-[70vh] overflow-auto">
          <svg
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            className="mx-auto block h-auto max-w-none"
            style={
              typeof zoom === "number"
                ? { width: layout.width * zoom }
                : {
                    width: "100%",
                    maxWidth: layout.width,
                    // Long diagrams scroll instead of becoming unreadable
                    minWidth: zoom === "fit" ? 0 : layout.width * 0.75,
                  }
            }
            role="img"
            aria-label={title}
          >
            <defs>
              <marker
                id={markerId}
                markerUnits="userSpaceOnUse"
                markerWidth="11"
                markerHeight="10"
                refX="10"
                refY="5"
                orient="auto"
              >
                <path d="M 0 0 L 11 5 L 0 10 z" fill="#64748b" />
              </marker>
            </defs>

            {/* Start arrow */}
            <path
              d={layout.startPath}
              stroke="#64748b"
              strokeWidth="2"
              fill="none"
              markerEnd={`url(#${markerId})`}
            />
            <text
              x={layout.startLabel.x}
              y={layout.startLabel.y}
              fill="#64748b"
              fontSize="13"
              textAnchor="middle"
            >
              Start
            </text>

            {/* Transition arrows */}
            {layout.edges.map((edge) => (
              <path
                key={edge.key}
                d={edge.path}
                fill="none"
                stroke="#64748b"
                strokeWidth="1.8"
                markerEnd={`url(#${markerId})`}
              />
            ))}

            {/* State circles */}
            {states.map((state) => {
              const position = layout.positions[state.id];
              const isAccepting = acceptingStates.has(state.id);

              return (
                <g key={state.id}>
                  <circle
                    cx={position.x}
                    cy={position.y}
                    r={RADIUS}
                    fill={isAccepting ? "#dcfce7" : "#dbeafe"}
                    stroke={isAccepting ? "#16a34a" : "#2563eb"}
                    strokeWidth="2"
                  />

                  {isAccepting && (
                    <circle
                      cx={position.x}
                      cy={position.y}
                      r={RADIUS - 5}
                      fill="none"
                      stroke="#16a34a"
                      strokeWidth="1.5"
                    />
                  )}

                  <text
                    x={position.x}
                    y={position.y + 5}
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="700"
                    fill="#0f172a"
                  >
                    {state.id}
                  </text>
                </g>
              );
            })}

            {/* Labels are drawn last so arrows never cover them */}
            {layout.edges.map((edge) => {
              const width =
                Math.max(...edge.lines.map((line) => line.length)) * 8 + 6;

              return (
                <g key={edge.key}>
                  <rect
                    x={edge.label.x - width / 2}
                    y={edge.label.y - 14}
                    width={width}
                    height={edge.lines.length * 17 + 1}
                    rx="4"
                    fill="white"
                  />
                  <text
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="600"
                    fill="#334155"
                  >
                    {edge.lines.map((line, i) => (
                      <tspan key={i} x={edge.label.x} y={edge.label.y + i * 17}>
                        {line}
                      </tspan>
                    ))}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-xs text-slate-600">
        <span className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-full border-2 border-blue-600 bg-blue-100" />
          Normal State
        </span>

        <span className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-full border-4 border-green-600 bg-green-100" />
          Accepting State
        </span>

        <span className="flex items-center gap-2">
          <span className="h-0.5 w-6 bg-slate-500" />
          Transition
        </span>
      </div>
    </div>
  );
}

export default AutomataDiagram;
