import { test } from "node:test";
import assert from "node:assert/strict";

import { parseRegex } from "../src/engine/regexParser.js";
import { buildNFA } from "../src/engine/nfa.js";
import { buildDFA } from "../src/engine/dfa.js";
import { simulateString } from "../src/engine/simulator.js";

const toDFA = (regex, options) => buildDFA(buildNFA(parseRegex(regex, options)));

// Fixed seed, so a failure can be repeated
let seed = 11;
const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
const pick = (list) => list[random(list.length)];

const atoms = ["a", "b", "1", "[ab]", "[^a]", "[a-c]", "[0-9a]", "\\d", "\\w", "\\s", "\\W", ".", "\\.", "[\\d-]", " "];
const repeats = ["*", "+", "?", "{2}", "{0,2}", "{1,}", "{0}"];

function generate(depth) {
  if (depth > 2 || random(3) === 0) return pick(atoms);

  switch (random(4)) {
    case 0:
      return generate(depth + 1) + generate(depth + 1);
    case 1:
      return `(${generate(depth + 1)}|${generate(depth + 1)})`;
    default:
      return `(${generate(depth + 1)})${pick(repeats)}`;
  }
}

function randomString() {
  let text = "";
  for (let n = random(6); n > 0; n--) {
    text += pick(["a", "b", "c", "1", "9", "_", ".", "-", " ", "\n", "é", "😀"]);
  }
  return text;
}

test("random regexes agree with JavaScript RegExp", () => {
  for (let i = 0; i < 1500; i++) {
    const regex = generate(0);
    const dfa = toDFA(regex, { keepSpaces: true });
    const expected = new RegExp(`^(?:${regex})$`, "u");

    for (let j = 0; j < 40; j++) {
      const input = randomString();
      assert.equal(
        simulateString(dfa, input).accepted,
        expected.test(input),
        `${regex} on ${JSON.stringify(input)}`
      );
    }
  }
});

test("common patterns", () => {
  const cases = [
    ["^03[0-9]{9}$", "03001234567", "0300123456"],
    ["^[a-zA-Z0-9_%+-]+(\\.[a-zA-Z0-9_%+-]+)*@([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\\.)+[a-zA-Z]{2,}$", "ali.khan@uni.edu.pk", "a@b..com"],
    ["[A-Za-z_]\\w*", "_count1", "1abc"],
    ["(?:ab){2,3}", "ababab", "ab"],
    ["^(0|1)*$", "", "2"],
    ["^a$|^b$", "b", "ab"],
    ["a|∅", "a", ""],
    ["a∅b|c", "c", "ab"],
  ];

  for (const [regex, yes, no] of cases) {
    const dfa = toDFA(regex);
    assert.equal(simulateString(dfa, yes).accepted, true, `${regex} should accept ${yes}`);
    assert.equal(simulateString(dfa, no).accepted, false, `${regex} should reject ${no}`);
  }
});

test("things outside regular expressions give clear errors", () => {
  for (const regex of ["(?=a)b", "\\1", "\\b", "a^b", "(^a)", "[", "[]", "[z-a]", "a{", "a{3,1}", "{2}", "a{999}", "((a{100}){100})"]) {
    assert.throws(() => parseRegex(regex), Error, regex);
  }
});
