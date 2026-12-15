
function TransitionTable({ automaton, title = "Transition Table" }) {
  if (!automaton) return null;
  const alphabet = automaton.alphabet || [];
  const states = automaton.states || [];
  const transitions = automaton.transitions || [];

  const acceptingStates = new Set(
    automaton.acceptStates ||
    (automaton.acceptState ? [automaton.acceptState] : [])
  );

  function getNextState(stateId, symbol) {
    // An NFA can have several targets for the same symbol
    const targets = transitions
      .filter(
        (item) =>
          item.from === stateId &&
          item.symbol === symbol
      )
      .map((item) => item.to);

    return targets.length ? targets.join(", ") : "—";
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-4">
        <h2 className="font-bold text-slate-800">
          {title}
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          State transition details
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[400px] text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="p-3">State</th>

              {alphabet.map((symbol) => (
                <th key={symbol} className="p-3">
                  {symbol}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {states.map((state) => {
              const isStart = state.id === automaton.startState;
              const isAccepting = acceptingStates.has(state.id);

              return (
                <tr
                  key={state.id}
                  className="border-t border-slate-100"
                >
                  <td className="p-3 font-semibold text-slate-800">
                    {isStart && "→ "}
                    {isAccepting && "★ "}
                    {state.id}
                  </td>

                  {alphabet.map((symbol) => (
                    <td
                      key={symbol}
                      className="p-3 text-slate-600"
                    >
                      {getNextState(state.id, symbol)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-4 border-t border-slate-100 p-3 text-xs text-slate-500">
        <span>→ Start State</span>
        <span>★ Accepting State</span>
        <span>— No transition</span>
      </div>
    </div>
  );
}

export default TransitionTable;
