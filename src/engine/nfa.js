
// src/engine/nfa.js

let stateCounter = 0;

// Generate unique state IDs
function createState() {
  return `q${stateCounter++}`;
}

// Create an NFA fragment
function createFragment(start, accept, transitions) {
  return {
    start,
    accept,
    transitions,
  };
}

// Add a transition
function addTransition(transitions, from, symbol, to, ranges) {
  transitions.push({
    from,
    symbol,
    to,
    // Characters this transition reads (not used for ε)
    ...(ranges && { ranges }),
  });
}

// Main Thompson Construction
export function buildNFA(postfix) {
  stateCounter = 0;

  const stack = [];

  for (const token of postfix) {

    // CASE 1: Literal
    if (typeof token === "object") {
      const start = createState();
      const accept = createState();

      const transitions = [];

      // ε has no ranges. ∅ has empty ranges, so it gets no transition.
      if (token.ranges === null) {
        addTransition(transitions, start, "ε", accept);
      } else if (token.ranges.length) {
        addTransition(transitions, start, token.value, accept, token.ranges);
      }

      stack.push(
        createFragment(start, accept, transitions)
      );

    }

    // CASE 2: Concatenation
    else if (token === ".") {

      if (stack.length < 2) {
        throw new Error("Invalid concatenation expression.");
      }

      const second = stack.pop();
      const first = stack.pop();

      const transitions = [
        ...first.transitions,
        ...second.transitions,
      ];

      addTransition(
        transitions,
        first.accept,
        "ε",
        second.start
      );

      stack.push(
        createFragment(
          first.start,
          second.accept,
          transitions
        )
      );

    }

    // CASE 3: Union
    else if (token === "|") {

      if (stack.length < 2) {
        throw new Error("Invalid union expression.");
      }

      const second = stack.pop();
      const first = stack.pop();

      const start = createState();
      const accept = createState();

      const transitions = [
        ...first.transitions,
        ...second.transitions,
      ];

      // Branching
      addTransition(transitions, start, "ε", first.start);
      addTransition(transitions, start, "ε", second.start);

      // Merging
      addTransition(transitions, first.accept, "ε", accept);
      addTransition(transitions, second.accept, "ε", accept);

      stack.push(
        createFragment(start, accept, transitions)
      );

    }

    // CASE 4: Kleene Star
    else if (token === "*") {

      if (stack.length < 1) {
        throw new Error("Invalid Kleene star expression.");
      }

      const fragment = stack.pop();

      const start = createState();
      const accept = createState();

      const transitions = [
        ...fragment.transitions,
      ];

      // Zero repetitions
      addTransition(transitions, start, "ε", accept);

      // Enter original fragment
      addTransition(transitions, start, "ε", fragment.start);

      // Exit original fragment
      addTransition(transitions, fragment.accept, "ε", accept);

      // Repeat original fragment
      addTransition(
        transitions,
        fragment.accept,
        "ε",
        fragment.start
      );

      stack.push(
        createFragment(start, accept, transitions)
      );

    }

    // CASE 5: One or more (+)
    else if (token === "+") {

      if (stack.length < 1) {
        throw new Error("Invalid plus expression.");
      }

      const fragment = stack.pop();

      const start = createState();
      const accept = createState();

      const transitions = [
        ...fragment.transitions,
      ];

      addTransition(transitions, start, "ε", fragment.start);

      addTransition(
        transitions,
        fragment.accept,
        "ε",
        accept
      );

      addTransition(
        transitions,
        fragment.accept,
        "ε",
        fragment.start
      );

      stack.push(
        createFragment(start, accept, transitions)
      );

    }

    // CASE 6: Optional (?)
    else if (token === "?") {

      if (stack.length < 1) {
        throw new Error("Invalid optional expression.");
      }

      const fragment = stack.pop();

      const start = createState();
      const accept = createState();

      const transitions = [
        ...fragment.transitions,
      ];

      // Skip the fragment (zero occurrence)
      addTransition(transitions, start, "ε", accept);

      // Use the fragment (one occurrence)
      addTransition(transitions, start, "ε", fragment.start);

      addTransition(
        transitions,
        fragment.accept,
        "ε",
        accept
      );

      stack.push(
        createFragment(start, accept, transitions)
      );

    }

    else {
      throw new Error(`Unsupported postfix operator: ${token}`);
    }
  }

  // A valid expression must produce exactly one fragment
  if (stack.length !== 1) {
    throw new Error("Invalid regular expression.");
  }

  const nfa = stack.pop();

  const stateIds = new Set([
    nfa.start,
    nfa.accept,
    ...nfa.transitions.flatMap((t) => [
      t.from,
      t.to,
    ]),
  ]);

  return {
    // Same { id } shape as DFA states, listed in numeric order
    states: [...stateIds]
      .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))
      .map((id) => ({ id })),

    alphabet: Array.from(
      new Set(
        nfa.transitions
          .filter((t) => t.symbol !== "ε")
          .map((t) => t.symbol)
      )
    ),

    startState: nfa.start,
    acceptState: nfa.accept,
    transitions: nfa.transitions,
  };
}
