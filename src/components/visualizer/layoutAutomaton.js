// Works out where to draw states and transitions (left to right).
// It only does layout; the automaton itself comes from the engine.
import dagre from "@dagrejs/dagre";

export const RADIUS = 26;
const CHAR_WIDTH = 9;
const LINE_HEIGHT = 17;
const START = "__start";

// Put long labels on several lines
function wrapSymbols(symbols) {
  const lines = [];

  for (const symbol of symbols) {
    const last = lines[lines.length - 1];

    if (last && last.length + symbol.length + 2 <= 18) {
      lines[lines.length - 1] = `${last}, ${symbol}`;
    } else {
      lines.push(symbol);
    }
  }

  return lines;
}

const labelWidth = (lines) =>
  Math.max(...lines.map((line) => line.length)) * CHAR_WIDTH + 8;

// Point on the edge of a state circle, facing `towards`
function onCircle(center, towards, radius) {
  const dx = towards.x - center.x;
  const dy = towards.y - center.y;
  const length = Math.hypot(dx, dy) || 1;

  return {
    x: center.x + (dx / length) * radius,
    y: center.y + (dy / length) * radius,
  };
}

// Straight segments with rounded corners: no wiggles, and the labels placed
// by the layout stay on their arrows
function toPath(points) {
  let path = `M ${points[0].x} ${points[0].y}`;

  for (let i = 1; i < points.length - 1; i++) {
    const corner = points[i];
    const radius = (other) =>
      Math.min(22, Math.hypot(other.x - corner.x, other.y - corner.y) / 2);
    const enter = onCircle(corner, points[i - 1], radius(points[i - 1]));
    const leave = onCircle(corner, points[i + 1], radius(points[i + 1]));

    path += ` L ${enter.x} ${enter.y} Q ${corner.x} ${corner.y} ${leave.x} ${leave.y}`;
  }

  const end = points[points.length - 1];

  return `${path} L ${end.x} ${end.y}`;
}

export function layoutAutomaton(states, transitions, startState) {
  const visible = new Set(states.map((state) => state.id));

  // One arrow for each pair of states, with all its symbols
  const pairs = new Map();

  for (const { from, to, symbol } of transitions) {
    if (!visible.has(from) || !visible.has(to)) continue;

    const key = `${from} ${to}`;
    if (!pairs.has(key)) pairs.set(key, { key, from, to, symbols: [] });

    const pair = pairs.get(key);
    if (!pair.symbols.includes(symbol)) pair.symbols.push(symbol);
  }

  const edges = [...pairs.values()].map((pair) => ({
    ...pair,
    lines: wrapSymbols(pair.symbols),
  }));

  const graph = new dagre.graphlib.Graph();
  graph.setGraph({ rankdir: "LR", nodesep: 40, ranksep: 45, edgesep: 25, marginx: 20, marginy: 20 });
  graph.setDefaultEdgeLabel(() => ({}));

  // The start marker goes in first so the start state ends up on the left
  graph.setNode(START, { width: 36, height: 10 });

  for (const id of visible) {
    const loop = edges.find((edge) => edge.from === id && edge.to === id);
    const extra = loop ? 40 + loop.lines.length * LINE_HEIGHT : 0;

    graph.setNode(id, {
      width: Math.max(RADIUS * 2, loop ? labelWidth(loop.lines) : 0),
      height: RADIUS * 2 + extra * 2,
    });
  }

  graph.setEdge(START, startState, { weight: 5 });

  for (const edge of edges) {
    if (edge.from === edge.to) continue;

    graph.setEdge(edge.from, edge.to, {
      width: labelWidth(edge.lines),
      height: edge.lines.length * LINE_HEIGHT,
      labelpos: "c",
    });
  }

  dagre.layout(graph);

  const positions = {};
  for (const id of visible) {
    const { x, y } = graph.node(id);
    positions[id] = { x, y };
  }

  const drawn = edges.map((edge) => {
    const from = positions[edge.from];
    const to = positions[edge.to];

    if (edge.from === edge.to) {
      return {
        ...edge,
        path: `M ${from.x - 12} ${from.y - 23} C ${from.x - 48} ${from.y - 76}, ${from.x + 48} ${from.y - 76}, ${from.x + 13} ${from.y - 25}`,
        label: {
          x: from.x,
          y: from.y - 68 - (edge.lines.length - 1) * LINE_HEIGHT,
        },
      };
    }

    const data = graph.edge(edge.from, edge.to);
    let middle = data.points.slice(1, -1);
    if (!middle.length) middle = [{ x: data.x, y: data.y }];

    return {
      ...edge,
      path: toPath([
        onCircle(from, middle[0], RADIUS),
        ...middle,
        onCircle(to, middle[middle.length - 1], RADIUS + 1),
      ]),
      label: {
        x: data.x,
        y: data.y - ((edge.lines.length - 1) * LINE_HEIGHT) / 2 + 5,
      },
    };
  });

  const start = positions[startState];
  const marker = graph.node(START);
  const startPath = toPath([
    { x: marker.x - 18, y: marker.y },
    onCircle(start, marker, RADIUS + 1),
  ]);

  return {
    positions,
    edges: drawn,
    startPath,
    startLabel: { x: marker.x - 6, y: marker.y - 10 },
    width: Math.ceil(graph.graph().width),
    height: Math.ceil(graph.graph().height),
  };
}
