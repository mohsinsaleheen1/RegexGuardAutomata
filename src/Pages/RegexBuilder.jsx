import { useMemo, useState } from "react";
import { Code2 } from "lucide-react";
import { Link } from "react-router";

import { tryGenerate } from "../engine/build";
import { formatPostfix } from "../engine/regexParser";
import StringTester from "../components/visualizer/StringTester";

const inserts = ["|", "*", "+", "?", "()", "[a-z]", "[0-9]", "[^0-9]", "\\d", "\\w", ".", "{2,4}", "ε"];

const examples = [
  "a*", "(a|b)*abb", "a*b*", "(01)*", "a?b", "[0-9]+",
  "[A-Za-z_]\\w*", "03[0-9]{9}",
];

function RegexBuilder() {
  const [regex, setRegex] = useState("(a|b)*abb");

  const { automata, error } = useMemo(() => tryGenerate(regex), [regex]);

  const chipClass =
    "rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-sm text-slate-700 hover:border-violet-400";

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
        <Code2 className="text-violet-600" size={32} />

        <h1 className="mt-4 text-2xl font-bold">Regex Builder</h1>

        <p className="mt-2 text-sm text-gray-500">
          Create custom regular expressions and explore their structure.
        </p>

        <input
          value={regex}
          onChange={(e) => setRegex(e.target.value)}
          aria-label="Regular expression"
          className="mt-5 w-full rounded-lg border border-slate-300 px-4 py-3 font-mono outline-none focus:border-violet-500"
        />

        <p className="mt-4 text-xs font-semibold text-slate-500">ADD</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {inserts.map((item) => (
            <button
              key={item}
              className={chipClass}
              onClick={() => setRegex((value) => value + item)}
            >
              {item}
            </button>
          ))}
          <button className={chipClass} onClick={() => setRegex("")}>
            Clear
          </button>
        </div>

        <p className="mt-4 text-xs font-semibold text-slate-500">EXAMPLES</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {examples.map((example) => (
            <button
              key={example}
              className={chipClass}
              onClick={() => setRegex(example)}
            >
              {example}
            </button>
          ))}
        </div>

        {error ? (
          <p className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        ) : (
          <div className="mt-5 space-y-2 rounded-lg bg-green-50 p-4 text-sm text-slate-700">
            <p className="font-semibold text-green-700">Valid expression</p>
            <p className="break-all">Postfix: {formatPostfix(automata.postfix)}</p>
            <p className="break-all">
              Alphabet: {automata.dfa.alphabet.join(", ") || "none"}
            </p>
            <p>
              DFA states: {automata.dfa.states.length}
            </p>
            <Link
              to={`/visualizer?regex=${encodeURIComponent(regex)}`}
              className="inline-block font-semibold text-violet-600"
            >
              Open DFA diagram →
            </Link>
          </div>
        )}
      </div>

      {automata && (
        <StringTester key={regex} dfa={automata.dfa} regex={regex} />
      )}
    </div>
  );
}

export default RegexBuilder;
