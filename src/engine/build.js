// Regex → postfix → ε-NFA → NFA (no ε) → DFA, shared by all pages
import { parseRegex } from "./regexParser.js";
import { buildNFA } from "./nfa.js";
import { removeEpsilon } from "./removeEpsilon.js";
import { buildDFA } from "./dfa.js";

export function generateAutomata(regex, options) {
  const postfix = parseRegex(regex, options);
  const nfa = removeEpsilon(buildNFA(postfix));
  const dfa = buildDFA(nfa);

  return { regex, postfix, nfa, dfa };
}

// Same, but returns the error message instead of throwing
export function tryGenerate(regex, options) {
  try {
    return { automata: generateAutomata(regex, options), error: "" };
  } catch (err) {
    return { automata: null, error: err.message };
  }
}
