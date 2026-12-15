// src/engine/dfa.js
//
// Regular expression -> DFA in one step (the "followpos" method from the
// compiler textbooks). It works directly on the expression, so no NFA and no
// epsilon transitions are needed.
//
// Every literal in the expression is a numbered POSITION. For each part of
// the expression we compute:
//   nullable  - can this part match the empty string?
//   firstpos  - positions that can come first
//   lastpos   - positions that can come last
// and for every position:
//   followpos - positions that can come right after it
// A DFA state is a set of positions. A special end marker is added after the
// whole expression; a state that contains it is accepting.
import { contains, formatSet, partition } from "./charSet.js";

// The number of DFA states can grow very fast, so stop before the UI freezes
export const MAX_DFA_STATES = 500;

const union = (a, b) => new Set([...a, ...b]);

// Step 1: Read the postfix tokens and compute nullable / firstpos / lastpos.
// followpos is filled in while the parts are combined.
function analyse(postfix) {
  const positions = []; // positions[i] = character ranges read at position i
  const followpos = [];
  const stack = [];

  const addFollow = (from, to) => {
    for (const position of from) {
      for (const next of to) followpos[position].add(next);
    }
  };

  const leaf = (ranges) => {
    const position = positions.length;

    positions.push(ranges);
    followpos.push(new Set());

    return {
      nullable: false,
      first: new Set([position]),
      last: new Set([position]),
    };
  };

  for (const token of postfix) {
    if (typeof token === "object") {
      if (token.ranges === null) {
        // ε
        stack.push({ nullable: true, first: new Set(), last: new Set() });
      } else if (token.ranges.length === 0) {
        // ∅
        stack.push({ nullable: false, first: new Set(), last: new Set() });
      } else {
        stack.push(leaf(token.ranges));
      }

      continue;
    }

    if (token === "*" || token === "+" || token === "?") {
      const part = stack.pop();

      if (!part) throw new Error("Invalid expression: missing operand.");

      // x* and x+ can repeat: whatever ends x can be followed by what starts x
      if (token !== "?") addFollow(part.last, part.first);

      stack.push({
        nullable: token === "+" ? part.nullable : true,
        first: part.first,
        last: part.last,
      });

      continue;
    }

    const right = stack.pop();
    const left = stack.pop();

    if (!left || !right) throw new Error("Invalid expression: missing operand.");

    if (token === "|") {
      stack.push({
        nullable: left.nullable || right.nullable,
        first: union(left.first, right.first),
        last: union(left.last, right.last),
      });
    } else if (token === ".") {
      // What ends the left part can be followed by what starts the right part
      addFollow(left.last, right.first);

      stack.push({
        nullable: left.nullable && right.nullable,
        first: left.nullable ? union(left.first, right.first) : left.first,
        last: right.nullable ? union(left.last, right.last) : right.last,
      });
    } else {
      throw new Error(`Unknown operator ${token}.`);
    }
  }

  if (stack.length !== 1) throw new Error("Invalid expression structure.");

  // Step 2: put the end marker after the whole expression
  const root = stack[0];
  const end = positions.length;

  positions.push(null);
  followpos.push(new Set());
  addFollow(root.last, [end]);

  const first = root.nullable ? union(root.first, [end]) : root.first;

  return { positions, followpos, first, end };
}

// Positions are kept sorted so equal sets always give the same key
const sortedList = (set) => [...set].sort((a, b) => a - b);

// Step 3: Build the DFA
export function buildDFA(postfix) {
  if (!Array.isArray(postfix) || postfix.length === 0) {
    throw new Error("Invalid expression supplied.");
  }

  const { positions, followpos, first, end } = analyse(postfix);

  // One DFA symbol for each group of characters that behaves the same way
  const sets = new Map();

  for (const ranges of positions) {
    if (ranges) sets.set(formatSet(ranges), ranges);
  }

  const groups = partition([...sets.values()]).sort((a, b) => a[0][0] - b[0][0]);
  const classes = Object.fromEntries(
    groups.map((ranges) => [formatSet(ranges), ranges])
  );
  const alphabet = Object.keys(classes).sort(
    (a, b) => classes[a][0][0] - classes[b][0][0]
  );

  const startSet = sortedList(first);
  const dfaStates = new Map([[startSet.join(","), { id: "D0", positions: startSet }]]);
  const queue = [startSet];
  const transitions = [];

  while (queue.length > 0) {
    const current = queue.shift();
    const currentState = dfaStates.get(current.join(","));

    for (const symbol of alphabet) {
      const sample = classes[symbol][0][0];

      // The positions that read this character, then everything that can follow
      const next = new Set();

      for (const position of current) {
        if (positions[position] && contains(positions[position], sample)) {
          for (const after of followpos[position]) next.add(after);
        }
      }

      const nextSet = sortedList(next);
      const key = nextSet.join(",");

      if (!dfaStates.has(key)) {
        if (dfaStates.size >= MAX_DFA_STATES) {
          throw new Error(
            `This regex needs more than ${MAX_DFA_STATES} DFA states. Try a simpler expression.`
          );
        }

        dfaStates.set(key, { id: `D${dfaStates.size}`, positions: nextSet });
        queue.push(nextSet);
      }

      transitions.push({
        from: currentState.id,
        symbol,
        to: dfaStates.get(key).id,
      });
    }
  }

  const states = [...dfaStates.values()];

  return {
    states: states.map(({ id, positions: set }) => ({ id, positions: set })),
    alphabet,
    classes,
    startState: "D0",
    // A state is accepting if it contains the end marker
    acceptStates: states.filter((s) => s.positions.includes(end)).map((s) => s.id),
    transitions,
  };
}
