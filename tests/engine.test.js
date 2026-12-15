import { test } from "node:test";
import assert from "node:assert/strict";

import { parseRegex } from "../src/engine/regexParser.js";
import { buildDFA } from "../src/engine/dfa.js";
import { simulateString } from "../src/engine/simulator.js";

const toDFA = (regex) => buildDFA(parseRegex(regex));
const accepts = (regex, input) => simulateString(toDFA(regex), input).accepted;

// All strings over {a,b} up to the given length
function words(maxLength) {
  const all = [""];
  for (let i = 0; all[i].length < maxLength; i++) {
    all.push(all[i] + "a", all[i] + "b");
  }
  return all;
}

test("DFA agrees with JavaScript RegExp on all short strings", () => {
  const regexes = [
    "a*", "a+", "a?b", "a|b", "ab", "(a|b)*", "(a|b)*abb", "a*b*",
    "(ab)*", "(a+b?)*a", "((a|b)(a|b))+", "(a*)*", "a(b|a)*|bb",
  ];
  for (const regex of regexes) {
    const expected = new RegExp(`^(?:${regex})$`);
    for (const word of words(7)) {
      assert.equal(accepts(regex, word), expected.test(word), `${regex} on "${word}"`);
    }
  }
});

test("epsilon, escapes and wide characters", () => {
  assert.equal(accepts("a|ε", ""), true);
  assert.equal(accepts("a\\*", "a*"), true);
  assert.equal(accepts("😀*", "😀😀"), true);
});

test("syntax errors are reported", () => {
  for (const regex of ["", "(a", "a)", "*a", "a|", "()", "a\\"]) {
    assert.throws(() => parseRegex(regex), Error, regex);
  }
});

test("direct construction gives small DFAs", () => {
  assert.equal(toDFA("(a|b)*abb").states.length, 4);
  assert.equal(toDFA("a*").states.length, 1); // one accepting state looping on a
});

test("empty string and empty language", () => {
  assert.equal(accepts("ε", ""), true);
  assert.equal(accepts("ε", "a"), false);
  assert.equal(accepts("∅", ""), false);
  assert.equal(accepts("a∅", "a"), false);
  assert.equal(accepts("(ε|a)(ε|a)*", "aaa"), true);
});

test("size limits stop expensive input", () => {
  assert.throws(() => parseRegex("a".repeat(201)), /too long/);
  assert.throws(() => toDFA("(a|b)*a" + "(a|b)".repeat(14)), /DFA states/);
});
