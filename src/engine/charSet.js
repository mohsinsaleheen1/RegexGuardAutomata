// A character set is a sorted list of [from, to] code point ranges.
const MAX_CODE_POINT = 0x10ffff;

export function normalize(ranges) {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const merged = [];

  for (const [from, to] of sorted) {
    const last = merged[merged.length - 1];

    if (last && from <= last[1] + 1) {
      last[1] = Math.max(last[1], to);
    } else {
      merged.push([from, to]);
    }
  }

  return merged;
}

export function complement(ranges) {
  const result = [];
  let next = 0;

  for (const [from, to] of normalize(ranges)) {
    if (from > next) result.push([next, from - 1]);
    next = to + 1;
  }

  if (next <= MAX_CODE_POINT) result.push([next, MAX_CODE_POINT]);

  return result;
}

export function contains(ranges, codePoint) {
  return ranges.some(([from, to]) => codePoint >= from && codePoint <= to);
}

// "." means any character except line breaks
export const ANY = complement([[10, 10], [13, 13], [0x2028, 0x2029]]);

const names = { 9: "\\t", 10: "\\n", 13: "\\r", 32: "␣" };

function show(codePoint) {
  if (names[codePoint]) return names[codePoint];

  const char = String.fromCodePoint(codePoint);

  return /[\p{C}\p{Z}]/u.test(char)
    ? `U+${codePoint.toString(16).toUpperCase().padStart(4, "0")}`
    : char;
}

function body(ranges) {
  return ranges
    .map(([from, to]) => {
      if (from === to) return show(from);
      if (to === from + 1) return show(from) + show(to);
      return `${show(from)}-${show(to)}`;
    })
    .join("");
}

// Short, readable name for a set, used as the label on diagrams and tables
export function formatSet(ranges) {
  const size = ranges.reduce((sum, [from, to]) => sum + to - from + 1, 0);

  if (size === 1) return show(ranges[0][0]);
  if (String(ranges) === String(ANY)) return "any";

  if (size > 0x10000) {
    const excluded = complement(ranges);
    return excluded.length ? `[^${body(excluded)}]` : "any";
  }

  return ranges.length === 1 ? body(ranges) : `[${body(ranges)}]`;
}

// Split overlapping sets into disjoint groups. Characters in one group are
// treated the same by every transition, so each group is one DFA symbol.
export function partition(sets) {
  const points = new Set();

  for (const ranges of sets) {
    for (const [from, to] of ranges) {
      points.add(from);
      points.add(to + 1);
    }
  }

  const sorted = [...points].sort((a, b) => a - b);
  const groups = new Map();

  for (let i = 0; i + 1 < sorted.length; i++) {
    const from = sorted[i];
    const members = sets
      .map((ranges, index) => (contains(ranges, from) ? index : -1))
      .filter((index) => index >= 0);

    if (!members.length) continue;

    const key = members.join(",");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push([from, sorted[i + 1] - 1]);
  }

  return [...groups.values()].map(normalize);
}
