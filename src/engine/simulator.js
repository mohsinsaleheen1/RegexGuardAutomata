
// src/engine/simulator.js
import { contains } from "./charSet.js";

export function simulateString(dfa, input) {
  if (typeof input !== "string") {
    throw new Error("Input must be a string.");
  }

  if (
    !dfa ||
    !Array.isArray(dfa.states) ||
    !Array.isArray(dfa.transitions) ||
    !Array.isArray(dfa.acceptStates) ||
    !Array.isArray(dfa.alphabet)
  ) {
    throw new Error("Invalid DFA supplied.");
  }

  const stateIds = new Set(
    dfa.states.map((state) => state.id)
  );

  if (!stateIds.has(dfa.startState)) {
    throw new Error("DFA start state does not exist.");
  }

  const acceptingStates = new Set(dfa.acceptStates);
  const alphabet = new Set(dfa.alphabet);

  // Create transition lookup
  const transitionMap = new Map();

  for (const transition of dfa.transitions) {
    if (
      !stateIds.has(transition.from) ||
      !stateIds.has(transition.to)
    ) {
      throw new Error("DFA contains an invalid transition.");
    }

    const key = `${transition.from}|${transition.symbol}`;

    if (transitionMap.has(key)) {
      throw new Error("DFA has duplicate transitions.");
    }

    transitionMap.set(key, transition.to);
  }

  let currentState = dfa.startState;

  const steps = [
    {
      step: 0,
      state: currentState,
      symbol: "START",
      nextState: currentState,
      status: "Start",
    },
  ];

  // Process input character by character
  const symbols = Array.from(input);

  for (let i = 0; i < symbols.length; i++) {
    const symbol = symbols[i];

    // Find which alphabet group this character belongs to
    const letter = dfa.classes
      ? dfa.alphabet.find((label) =>
          contains(dfa.classes[label], symbol.codePointAt(0))
        )
      : symbol;

    // Reject characters outside the DFA alphabet
    if (!alphabet.has(letter)) {
      steps.push({
        step: i + 1,
        state: currentState,
        symbol,
        nextState: null,
        status: "Invalid Symbol",
      });

      return {
        accepted: false,
        finalState: currentState,
        steps,
        reason: `Symbol "${symbol}" is not in the DFA alphabet.`,
      };
    }

    const key = `${currentState}|${letter}`;
    const nextState = transitionMap.get(key);

    if (nextState === undefined) {
      steps.push({
        step: i + 1,
        state: currentState,
        symbol,
        nextState: null,
        status: "Missing Transition",
      });

      return {
        accepted: false,
        finalState: currentState,
        steps,
        reason: "No transition exists for this input.",
      };
    }

    steps.push({
      step: i + 1,
      state: currentState,
      symbol,
      nextState,
      status: "Processed",
    });

    currentState = nextState;
  }

  // Check final state
  const accepted = acceptingStates.has(currentState);

  return {
    accepted,
    finalState: currentState,
    steps,
    reason: accepted
      ? "Input reached an accepting state."
      : "Input did not reach an accepting state.",
  };
}
