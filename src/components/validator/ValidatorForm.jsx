
import { Play } from "lucide-react";

function ValidatorForm({
  selectedPattern,
  inputValue,
  setInputValue,
  customRegex,
  setCustomRegex,
  onValidate,
}) {
  return (
    <div className="space-y-4">

      {selectedPattern === "Custom" && (
        <div>
          <label className="block text-sm font-semibold mb-2">
            Custom Regular Expression
          </label>

          <input
            type="text"
            value={customRegex}
            onChange={(e) => setCustomRegex(e.target.value)}
            placeholder="Example: ^a(b|c)*$"
            className="w-full border border-gray-200 rounded-lg p-3 text-sm outline-none focus:border-violet-500"
          />
        </div>
      )}

      <div>
        <label className="block text-sm font-semibold mb-2">
          Enter Input String
        </label>

        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onValidate();
          }}
          placeholder="Type your string here..."
          className="w-full border border-gray-200 rounded-lg p-3 text-sm outline-none focus:border-violet-500"
        />
      </div>

      <button
        onClick={onValidate}
        disabled={selectedPattern === "Custom" && !customRegex.trim()}
        className="w-full bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white rounded-lg py-3 flex justify-center items-center gap-2 text-sm font-semibold transition"
      >
        <Play size={17} />
        Validate String
      </button>

    </div>
  );
}

export default ValidatorForm;
