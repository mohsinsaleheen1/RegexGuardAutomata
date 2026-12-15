import { test } from "node:test";
import assert from "node:assert/strict";

import { generateAutomata } from "../src/engine/build.js";
import { move } from "../src/engine/dfa.js";

function runNFA(nfa, input) {
  let states = [nfa.startState];

  for (const char of input) {
    states = move(states, char.codePointAt(0), nfa);
  }

  return states.some((s) => nfa.acceptStates.includes(s));
}

let seed = 5;
const random = (n) => (seed = (seed * 48271) % 2147483647) % n;

function generate(depth) {
  if (depth > 3 || random(3) === 0) return ["a", "b", "[ab]", "ε"][random(4)];

  switch (random(4)) {
    case 0:
      return generate(depth + 1) + generate(depth + 1);
    case 1:
      return `(${generate(depth + 1)}|${generate(depth + 1)})`;
    default:
      return `(${generate(depth + 1)})${"*+?"[random(3)]}`;
  }
}

test("NFA has no ε and accepts the same strings as the regex", () => {
  const words = [""];
  for (let i = 0; words[i].length < 6; i++) {
    words.push(words[i] + "a", words[i] + "b");
  }

  for (let i = 0; i < 2000; i++) {
    const regex = generate(0);
    const { nfa } = generateAutomata(regex);
    const expected = new RegExp(`^(?:${regex.replaceAll("ε", "(?:)")})$`);

    assert.ok(nfa.transitions.every((t) => t.symbol !== "ε"), regex);

    for (const word of words) {
      assert.equal(runNFA(nfa, word), expected.test(word), `${regex} on "${word}"`);
    }
  }
});

test("textbook example stays small", () => {
  const { nfa, dfa } = generateAutomata("(a|b)*abb");

  assert.equal(nfa.states.length, 4);
  assert.equal(dfa.states.length, 4);
});
