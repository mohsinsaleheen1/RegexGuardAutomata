
// src/engine/regexParser.js
import { ANY, complement, formatSet, normalize } from "./charSet.js";

// Step 1: Define operator precedence
const precedence = {
  "|": 1,
  ".": 2,
  "*": 3,
  "+": 3,
  "?": 3,
};

// Step 2: Limits
export const MAX_REGEX_LENGTH = 200;
const MAX_REPEAT = 100;
const MAX_TOKENS = 1000;

// Step 3: Character sets
const digit = [[48, 57]];
const word = [[48, 57], [65, 90], [95, 95], [97, 122]];
const space = [
  [9, 13], [32, 32], [160, 160], [5760, 5760], [8192, 8202], [8232, 8233],
  [8239, 8239], [8287, 8287], [12288, 12288], [65279, 65279],
];

const shorthands = {
  d: digit,
  D: complement(digit),
  w: word,
  W: complement(word),
  s: space,
  S: complement(space),
};

const controls = { n: "\n", r: "\r", t: "\t" };

function single(char) {
  const code = char.codePointAt(0);
  return [[code, code]];
}

function literal(ranges, value = formatSet(ranges)) {
  return { type: "literal", value, ranges };
}

// Read the character(s) written after a backslash
function readEscape(char) {
  if (char === undefined) {
    throw new Error("Invalid escape character at end of regex.");
  }

  if (Object.hasOwn(shorthands, char)) return shorthands[char];
  if (Object.hasOwn(controls, char)) return single(controls[char]);

  if (/[\p{L}\p{N}]/u.test(char)) {
    throw new Error(
      `Unsupported escape \\${char}. Backreferences and word boundaries are not supported.`
    );
  }

  return single(char);
}

// Read [...] starting at index `start`, returns the set and the index of "]"
function readClass(chars, start) {
  let i = start + 1;
  const negated = chars[i] === "^";
  if (negated) i++;

  const ranges = [];
  const readItem = () =>
    chars[i] === "\\" ? readEscape(chars[++i]) : single(chars[i]);

  for (; i < chars.length && chars[i] !== "]"; i++) {
    const item = readItem();

    if (chars[i + 1] === "-" && i + 2 < chars.length && chars[i + 2] !== "]") {
      i += 2;
      const end = readItem();
      const isChar = (set) => set.length === 1 && set[0][0] === set[0][1];

      if (!isChar(item) || !isChar(end) || item[0][0] > end[0][0]) {
        throw new Error("Invalid range in character class.");
      }

      ranges.push([item[0][0], end[0][0]]);
    } else {
      ranges.push(...item);
    }
  }

  if (chars[i] !== "]") {
    throw new Error("Missing closing bracket ] in character class.");
  }

  if (!ranges.length) {
    throw new Error("Empty character class.");
  }

  const set = normalize(ranges);

  return { ranges: negated ? complement(set) : set, end: i };
}

// Rewrite x{2,4} as (x x x? x?) so the automata only need the basic operators
function repeat(tokens, min, max) {
  let start = tokens.length - 1;

  if (tokens[start] === ")") {
    let depth = 0;

    for (; start >= 0; start--) {
      if (tokens[start] === ")") depth++;
      if (tokens[start] === "(" && --depth === 0) break;
    }
  } else if (typeof tokens[start] !== "object") {
    start = -1;
  }

  if (start < 0) {
    throw new Error("Nothing to repeat before { }.");
  }

  const atom = tokens.splice(start);
  const copies = max === Infinity ? min + 1 : max;

  if (tokens.length + atom.length * copies > MAX_TOKENS) {
    throw new Error("Repetition is too large. Use smaller numbers in { }.");
  }

  if (copies === 0) {
    tokens.push({ type: "literal", value: "ε", ranges: null });
    return;
  }

  tokens.push("(");
  for (let n = 0; n < min; n++) tokens.push(...atom);

  if (max === Infinity) {
    tokens.push(...atom, "*");
  } else {
    for (let n = min; n < max; n++) tokens.push(...atom, "?");
  }

  tokens.push(")");
}

// Step 4: Convert regex string into tokens
function tokenize(regex, keepSpaces) {
  const tokens = [];
  // Array.from keeps emoji and other wide characters in one piece
  const chars = Array.from(regex);
  let afterQuantifier = false;

  if (chars.length > MAX_REGEX_LENGTH) {
    throw new Error(`Regex is too long (maximum ${MAX_REGEX_LENGTH} characters).`);
  }

  for (let i = 0; i < chars.length; i++) {
    const char = chars[i];

    // Ignore whitespace (the validator keeps it)
    if (!keepSpaces && /\s/.test(char)) {
      continue;
    }

    // a+? and a{2,}? are "lazy" forms: they describe the same language
    if (char === "?" && afterQuantifier) {
      afterQuantifier = false;
      continue;
    }

    afterQuantifier = false;

    if (char === "\\") {
      const ranges = readEscape(chars[++i]);
      tokens.push(literal(ranges));
    } else if (char === "[") {
      const { ranges, end } = readClass(chars, i);
      tokens.push(literal(ranges));
      i = end;
    } else if (char === ".") {
      tokens.push(literal(ANY));
    } else if (char === "ε") {
      tokens.push({ type: "literal", value: "ε", ranges: null });
    } else if (char === "∅") {
      tokens.push({ type: "literal", value: "∅", ranges: [] });
    } else if (char === "{") {
      const match = /^\{(\d+)(,(\d*))?\}/.exec(chars.slice(i, i + 12).join(""));

      if (!match) {
        throw new Error("Invalid { } repetition. Write \\{ for a literal brace.");
      }

      const min = Number(match[1]);
      const max = !match[2] ? min : match[3] ? Number(match[3]) : Infinity;

      if (min > max || min > MAX_REPEAT || (max !== Infinity && max > MAX_REPEAT)) {
        throw new Error(`Repetition numbers must be in order and at most ${MAX_REPEAT}.`);
      }

      repeat(tokens, min, max);
      i += match[0].length - 1;
      afterQuantifier = true;
    } else if (char === "(" && chars[i + 1] === "?") {
      if (chars[i + 2] !== ":") {
        throw new Error("Lookarounds and (?...) groups are not supported.");
      }

      tokens.push("(");
      i += 2;
    } else if (["|", "*", "+", "?", "(", ")", "^", "$"].includes(char)) {
      tokens.push(char);
      afterQuantifier = ["*", "+", "?"].includes(char);
    } else {
      // Everything else is a literal, including a lone ] or }
      tokens.push(literal(single(char), char));
    }
  }

  if (tokens.length === 0) {
    throw new Error("Regular expression cannot be empty.");
  }

  return tokens;
}

// The whole string is always matched, so ^ and $ at the ends add nothing
function removeAnchors(tokens) {
  const result = [];
  let depth = 0;
  let removed = false;

  tokens.forEach((token, i) => {
    if (token === "(") depth++;
    if (token === ")") depth--;

    const atStart = i === 0 || tokens[i - 1] === "|";
    const atEnd = i === tokens.length - 1 || tokens[i + 1] === "|";

    if (token === "^" || token === "$") {
      if (depth !== 0 || (token === "^" ? !atStart : !atEnd)) {
        throw new Error("^ and $ are only supported at the start and end of the pattern.");
      }

      removed = true;
      return;
    }

    result.push(token);
  });

  // "^$" means the empty string
  if (removed && !result.length) {
    result.push({ type: "literal", value: "ε", ranges: null });
  }

  return result;
}

// Step 5: Check whether a token can end an expression
function canEndExpression(token) {
  return (
    (typeof token === "object" && token.type === "literal") ||
    token === ")" ||
    token === "*" ||
    token === "+" ||
    token === "?"
  );
}

// Step 6: Check whether a token can start an expression
function canStartExpression(token) {
  return (
    (typeof token === "object" && token.type === "literal") ||
    token === "("
  );
}

// Step 7: Insert implicit concatenation operators
function addConcatenation(tokens) {
  const result = [];

  for (let i = 0; i < tokens.length; i++) {
    const current = tokens[i];
    const next = tokens[i + 1];

    result.push(current);

    if (
      next !== undefined &&
      canEndExpression(current) &&
      canStartExpression(next)
    ) {
      result.push(".");
    }
  }

  return result;
}

// Step 8: Convert infix expression into postfix
function toPostfix(tokens) {
  const output = [];
  const stack = [];

  for (const token of tokens) {
    // Literals go directly to output
    if (typeof token === "object") {
      output.push(token);
      continue;
    }

    // Opening parenthesis
    if (token === "(") {
      stack.push(token);
      continue;
    }

    // Closing parenthesis
    if (token === ")") {
      while (
        stack.length > 0 &&
        stack[stack.length - 1] !== "("
      ) {
        output.push(stack.pop());
      }

      if (stack.length === 0) {
        throw new Error("Unmatched closing parenthesis.");
      }

      stack.pop();
      continue;
    }

    // Unary postfix operators
    if (["*", "+", "?"].includes(token)) {
      output.push(token);
      continue;
    }

    // Binary operators
    if (["|", "."].includes(token)) {
      while (
        stack.length > 0 &&
        stack[stack.length - 1] !== "(" &&
        precedence[stack[stack.length - 1]] >= precedence[token]
      ) {
        output.push(stack.pop());
      }

      stack.push(token);
    }
  }

  // Empty any remaining operators
  while (stack.length > 0) {
    const operator = stack.pop();

    if (operator === "(") {
      throw new Error("Unmatched opening parenthesis.");
    }

    output.push(operator);
  }

  return output;
}

// Step 9: Validate basic expression structure
function validateTokens(tokens) {
  let depth = 0;
  let expectingOperand = true;

  for (const token of tokens) {
    if (typeof token === "object") {
      if (!expectingOperand) {
        throw new Error("Missing operator between literals.");
      }

      expectingOperand = false;
      continue;
    }

    if (token === "(") {
      if (!expectingOperand) {
        throw new Error("Missing concatenation operator.");
      }

      depth++;
      expectingOperand = true;
      continue;
    }

    if (token === ")") {
      if (depth === 0) {
        throw new Error("Unmatched closing parenthesis.");
      }

      if (expectingOperand) {
        throw new Error("Empty or incomplete group.");
      }

      depth--;
      expectingOperand = false;
      continue;
    }

    if (token === "|") {
      if (expectingOperand) {
        throw new Error("Invalid union operator.");
      }

      expectingOperand = true;
      continue;
    }

    if (token === ".") {
      if (expectingOperand) {
        throw new Error("Invalid concatenation operator.");
      }

      expectingOperand = true;
      continue;
    }

    if (["*", "+", "?"].includes(token)) {
      if (expectingOperand) {
        throw new Error("Unary operator has no operand.");
      }

      continue;
    }
  }

  if (depth !== 0) {
    throw new Error("Unmatched opening parenthesis.");
  }

  if (expectingOperand) {
    throw new Error("Incomplete regular expression.");
  }
}

// Main parser function
export function parseRegex(regex, { keepSpaces = false } = {}) {
  if (typeof regex !== "string") {
    throw new Error("Regex must be a string.");
  }

  // 1. Tokenize
  const tokens = removeAnchors(tokenize(regex, keepSpaces));

  // 2. Insert concatenation
  const expandedTokens = addConcatenation(tokens);

  // 3. Validate structure
  validateTokens(expandedTokens);

  // 4. Convert to postfix
  const postfix = toPostfix(expandedTokens);

  return postfix;
}

// Helper function for displaying postfix notation
export function formatPostfix(postfix) {
  return postfix
    .map((token) => {
      if (typeof token === "object") {
        return token.value;
      }

      return token;
    })
    .join(" ");
}
