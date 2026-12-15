// Turns the ε-NFA from Thompson's construction into a small NFA without ε.
// The language stays exactly the same.
import { epsilonClosure } from "./dfa.js";

export function removeEpsilon(nfa) {
  // 1. A state takes over every symbol transition reachable through ε,
  //    and becomes accepting if it can reach the accept state through ε
  const outgoing = new Map();
  const accepting = new Set();
  const queue = [nfa.startState];

  while (queue.length) {
    const state = queue.shift();
    if (outgoing.has(state)) continue;

    const closure = new Set(epsilonClosure([state], nfa));
    if (closure.has(nfa.acceptState)) accepting.add(state);

    const edges = nfa.transitions.filter(
      (t) => t.ranges && closure.has(t.from)
    );

    outgoing.set(state, edges);
    queue.push(...edges.map((t) => t.to));
  }

  // 2. Drop states that can never reach an accepting state
  const useful = new Set(accepting);
  let grew = true;

  while (grew) {
    grew = false;

    for (const [state, edges] of outgoing) {
      if (!useful.has(state) && edges.some((t) => useful.has(t.to))) {
        useful.add(state);
        grew = true;
      }
    }
  }

  const states = [...outgoing.keys()].filter(
    (state) => useful.has(state) || state === nfa.startState
  );

  // 3. Merge states that behave the same: both accepting or both not,
  //    with the same symbols leading to the same groups
  let group = new Map(states.map((s) => [s, accepting.has(s) ? 1 : 0]));
  let count = 0;

  while (true) {
    const ids = new Map();
    const next = new Map();

    for (const state of states) {
      const moves = outgoing
        .get(state)
        .filter((t) => useful.has(t.to))
        .map((t) => `${t.symbol} ${group.get(t.to)}`);

      const key = `${group.get(state)}|${[...new Set(moves)].sort().join("|")}`;

      if (!ids.has(key)) ids.set(key, ids.size);
      next.set(state, ids.get(key));
    }

    group = next;
    if (ids.size === count) break;
    count = ids.size;
  }

  // 4. Name the groups q0, q1, ... starting from the start state
  const names = new Map();
  const representatives = [];

  const visit = (state) => {
    if (names.has(group.get(state))) return;
    names.set(group.get(state), `q${names.size}`);
    representatives.push(state);
  };

  visit(nfa.startState);

  const transitions = [];
  const seen = new Set();

  for (let i = 0; i < representatives.length; i++) {
    const from = names.get(group.get(representatives[i]));

    for (const edge of outgoing.get(representatives[i])) {
      if (!useful.has(edge.to)) continue;

      visit(edge.to);

      const to = names.get(group.get(edge.to));
      const key = `${from} ${edge.symbol} ${to}`;

      if (!seen.has(key)) {
        seen.add(key);
        transitions.push({ from, symbol: edge.symbol, to, ranges: edge.ranges });
      }
    }
  }

  return {
    states: representatives.map((s) => ({ id: names.get(group.get(s)) })),
    alphabet: [...new Set(transitions.map((t) => t.symbol))],
    startState: "q0",
    acceptStates: representatives
      .filter((s) => accepting.has(s))
      .map((s) => names.get(group.get(s))),
    transitions,
  };
}
