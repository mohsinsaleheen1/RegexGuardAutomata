
// src/engine/testNFA.js

import { parseRegex } from "./regexParser";
import { buildNFA } from "./nfa";

const regex = "a(b|c)*";

// Step 1: Regex to Postfix
const postfix = parseRegex(regex);

console.log("Postfix:", postfix);

// Step 2: Postfix to NFA
const nfa = buildNFA(postfix);

console.log("NFA States:", nfa.states);

console.log("Start State:", nfa.startState);

console.log("Accept State:", nfa.acceptState);

console.log("Alphabet:", nfa.alphabet);

console.log("Transitions:", nfa.transitions);
