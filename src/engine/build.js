// Regex → postfix → DFA, shared by all pages
import { parseRegex } from "./regexParser.js";
import { buildDFA } from "./dfa.js";

export function generateAutomata(regex, options) {
  const postfix = parseRegex(regex, options);
  const dfa = buildDFA(postfix);

  return { regex, postfix, dfa };
}

// Same, but returns the error message instead of throwing
export function tryGenerate(regex, options) {
  try {
    return { automata: generateAutomata(regex, options), error: "" };
  } catch (err) {
    return { automata: null, error: err.message };
  }
}
