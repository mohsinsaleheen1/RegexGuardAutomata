
// src/engine/dfa.js
import { contains, formatSet, partition } from "./charSet.js";

// Group transitions by source state once, so large automata stay fast
const indexes = new WeakMap();

function outgoing(nfa, state) {
  let index = indexes.get(nfa);

  if (!index) {
    index = new Map();

    for (const transition of nfa.transitions) {
      if (!index.has(transition.from)) index.set(transition.from, []);
      index.get(transition.from).push(transition);
    }

    indexes.set(nfa, index);
  }

  return index.get(state) || [];
}

// Step 1: Find epsilon closure
export function epsilonClosure(states, nfa) {
  const closure = new Set(states);
  const stack = [...states];

  while (stack.length > 0) {
    for (const { symbol, to } of outgoing(nfa, stack.pop())) {
      if (symbol === "ε" && !closure.has(to)) {
        closure.add(to);
        stack.push(to);
      }
    }
  }

  return [...closure].sort(byNumber);
}

// Step 2: Move operation
export function move(states, codePoint, nfa) {
  const result = new Set();

  for (const state of states) {
    for (const { ranges, to } of outgoing(nfa, state)) {
      if (ranges && contains(ranges, codePoint)) {
        result.add(to);
      }
    }
  }

  return [...result].sort(byNumber);
}

// q2 comes before q10
function byNumber(a, b) {
  return Number(a.slice(1)) - Number(b.slice(1));
}

// Step 3: Generate a unique key for a subset
function getStateKey(states) {
  return [...states].sort().join(",");
}

// Subset construction can grow exponentially, so stop before the UI freezes
export const MAX_DFA_STATES = 500;

// Step 4: NFA to DFA conversion
export function buildDFA(nfa) {
  if (
    !nfa ||
    !Array.isArray(nfa.states) ||
    !Array.isArray(nfa.transitions)
  ) {
    throw new Error("Invalid NFA supplied.");
  }

  if (
    !nfa.startState ||
    !(nfa.acceptStates || nfa.acceptState) ||
    !Array.isArray(nfa.alphabet)
  ) {
    throw new Error("NFA is missing required information.");
  }

  // One DFA symbol for each group of characters that behaves the same way
  const sets = new Map(
    nfa.transitions
      .filter((t) => t.ranges)
      .map((t) => [t.symbol, t.ranges])
  );

  const groups = partition([...sets.values()]).sort((a, b) => a[0][0] - b[0][0]);
  const classes = Object.fromEntries(
    groups.map((ranges) => [formatSet(ranges), ranges])
  );
  const alphabet = Object.keys(classes).sort(
    (a, b) => classes[a][0][0] - classes[b][0][0]
  );

  // Initial DFA state
  const startClosure = epsilonClosure(
    [nfa.startState],
    nfa
  );

  const startKey = getStateKey(startClosure);

  const dfaStates = new Map();

  dfaStates.set(startKey, {
    id: "D0",
    nfaStates: startClosure,
  });

  const queue = [startClosure];
  const transitions = [];

  let stateCounter = 1;

  // Process all discovered DFA states
  while (queue.length > 0) {
    const currentStates = queue.shift();

    const currentKey = getStateKey(currentStates);
    const currentDFAState = dfaStates.get(currentKey);

    for (const symbol of alphabet) {
      // Find NFA states reachable using symbol
      const reachableStates = move(
        currentStates,
        classes[symbol][0][0],
        nfa
      );

      // Find epsilon closure of reachable states
      const nextStates = epsilonClosure(
        reachableStates,
        nfa
      );

      const nextKey = getStateKey(nextStates);

      // Create new DFA state if not already present
      if (!dfaStates.has(nextKey)) {
        if (dfaStates.size >= MAX_DFA_STATES) {
          throw new Error(
            `This regex needs more than ${MAX_DFA_STATES} DFA states. Try a simpler expression.`
          );
        }

        const newState = {
          id: `D${stateCounter++}`,
          nfaStates: nextStates,
        };

        dfaStates.set(nextKey, newState);
        queue.push(nextStates);
      }

      const destination = dfaStates.get(nextKey);

      transitions.push({
        from: currentDFAState.id,
        symbol,
        to: destination.id,
      });
    }
  }

  const states = [...dfaStates.values()].map(
    (state) => ({
      id: state.id,
      nfaStates: state.nfaStates,
    })
  );

  // A DFA state is accepting if its subset
  // contains the NFA accepting state.
  const accepting = nfa.acceptStates || [nfa.acceptState];

  const acceptStates = states
    .filter((state) =>
      state.nfaStates.some((id) => accepting.includes(id))
    )
    .map((state) => state.id);

  return {
    states,
    alphabet,
    classes,
    startState: "D0",
    acceptStates,
    transitions,
  };
}
