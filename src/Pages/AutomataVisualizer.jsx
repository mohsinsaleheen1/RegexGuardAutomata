
import { useState } from "react";
import { useSearchParams } from "react-router";

import { formatPostfix } from "../engine/regexParser";
import { tryGenerate } from "../engine/build";

import AutomataDiagram from "../components/visualizer/AutomataDiagram";
import TransitionTable from "../components/visualizer/TransitionTable";
import StringTester from "../components/visualizer/StringTester";

function AutomataVisualizer() {
  // Other pages can open this one with ?regex=...
  const [params] = useSearchParams();
  const initialRegex = params.get("regex") ?? "a(b|c)*";

  const [regex, setRegex] = useState(initialRegex);
  const [initial] = useState(() => tryGenerate(initialRegex));
  const [automata, setAutomata] = useState(initial.automata);

  const [error, setError] = useState(initial.error);

  function handleGenerate() {
    const generated = tryGenerate(regex);

    setAutomata(generated.automata);
    setError(generated.error);
  }

  return (
    <div className="space-y-6">

      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 sm:text-3xl">
          Automata Visualizer
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Generate and visualize a DFA from a regular expression.
        </p>
      </div>

      {/* Regex Input */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Regular Expression
        </label>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            value={regex}
            onChange={(e) => setRegex(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleGenerate();
            }}
            placeholder="Example: a(b|c)*"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <button
            onClick={handleGenerate}
            className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
          >
            Generate Automata
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Supported: | * + ? ( ) {"{n,m}"} [a-z] [^0-9] . \\d \\w \\s ε ∅. Spaces are ignored; use a backslash before a special character.
        </p>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}
      </div>

      {/* Generated Information */}
      {automata && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-sm text-slate-500">
                Postfix Expression
              </p>

              <p className="mt-2 break-all font-semibold text-slate-800">
                {formatPostfix(automata.postfix)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-sm text-slate-500">
                DFA States
              </p>

              <p className="mt-2 text-2xl font-bold text-green-600">
                {automata.dfa.states.length}
              </p>
            </div>

          </div>

          {/* String Simulator. The key resets it when the regex changes */}
          <StringTester
            key={`test ${automata.regex}`}
            dfa={automata.dfa}
            regex={automata.regex}
          />

          {/* Diagram */}
          <AutomataDiagram
            key={`dfa ${automata.regex}`}
            automaton={automata.dfa}
            title="DFA State Diagram"
          />

          {/* Transition Table */}
          <TransitionTable
            automaton={automata.dfa}
            title="DFA Transition Table"
          />
        </>
      )}

    </div>
  );
}

export default AutomataVisualizer;
