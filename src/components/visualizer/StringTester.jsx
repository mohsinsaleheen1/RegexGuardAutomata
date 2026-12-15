import { useState } from "react";

import { simulateString } from "../../engine/simulator";

function StringTester({ dfa, regex }) {
  const [input, setInput] = useState("");
  const [result, setResult] = useState(null);

  function handleTest() {
    setResult(simulateString(dfa, input));
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 className="font-bold text-slate-800">String Simulator</h2>

      <p className="mt-1 break-all text-sm text-slate-500">
        Test a string on the DFA of <code>{regex}</code>. Leave it empty to
        test the empty string.
      </p>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <input
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setResult(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleTest();
          }}
          placeholder="Input string"
          aria-label="Input string"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />

        <button
          onClick={handleTest}
          className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
        >
          Test String
        </button>
      </div>

      {result && (
        <div className="mt-4">
          <p
            role="status"
            className={`rounded-lg p-3 text-sm ${
              result.accepted
                ? "bg-green-50 text-green-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            <strong>{result.accepted ? "Accepted. " : "Rejected. "}</strong>
            {result.reason} Stopped at {result.finalState}.
          </p>

          {result.steps.length > 1 && (
            <div className="mt-3 max-h-72 overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="p-2">Step</th>
                    <th className="p-2">Input</th>
                    <th className="p-2">Current State</th>
                    <th className="p-2">Next State</th>
                  </tr>
                </thead>

                <tbody>
                  {result.steps.slice(1).map((step) => (
                    <tr key={step.step} className="border-t border-slate-100">
                      <td className="p-2">{step.step}</td>
                      <td className="p-2 font-mono">{step.symbol}</td>
                      <td className="p-2">{step.state}</td>
                      <td className="p-2">{step.nextState ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default StringTester;
