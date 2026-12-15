
import { useMemo, useState } from "react";
import { ShieldCheck, Zap } from "lucide-react";
import { Link } from "react-router";

import { tryGenerate } from "../engine/build";
import { simulateString } from "../engine/simulator";

import PatternSelector from "../components/validator/PatternSelector";
import ValidatorForm from "../components/validator/ValidatorForm";
import ValidationResult from "../components/validator/ValidationResult";

const regexPatterns = {
  Email: {
    regex: "^[a-zA-Z0-9_%+-]+(\\.[a-zA-Z0-9_%+-]+)*@([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\\.)+[a-zA-Z]{2,}$",
    description: "Validate email addresses.",
  },

  Phone: {
    regex: "^03[0-9]{9}$",
    description: "Validate Pakistani mobile numbers.",
  },

  Password: {
    regex: "^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9]).{8,}$",
    description: "At least 8 characters, uppercase, lowercase and number.",
  },

  Binary: {
    regex: "^(0|1)*$",
    description: "Only binary digits 0 and 1 are allowed.",
  },
};

function Validator() {
  const [selectedPattern, setSelectedPattern] = useState("Email");
  const [inputValue, setInputValue] = useState("");
  const [customRegex, setCustomRegex] = useState("");
  const [result, setResult] = useState(null);

  const currentRegex =
    selectedPattern === "Custom"
      ? customRegex
      : regexPatterns[selectedPattern].regex;

  // RegexGuard's own automata engine, when the pattern is a true regular expression
  const { automata, error: engineError } = useMemo(
    () => tryGenerate(currentRegex, { keepSpaces: true }),
    [currentRegex]
  );

  // The visualizer ignores plain spaces, so escape them for the link
  const visualizerRegex = currentRegex.replace(
    /(\\.)| /g,
    (match, escaped) => escaped ?? "\\ "
  );

  function handlePatternChange(pattern) {
    setSelectedPattern(pattern);
    setInputValue("");
    setResult(null);
  }

  function handleValidate() {
    try {
      let isValid;

      if (automata) {
        isValid = simulateString(automata.dfa, inputValue).accepted;
      } else if (/DFA states|too long|too large/.test(engineError)) {
        setResult({ valid: false, message: engineError });
        return;
      } else {
        // Lookaheads (Password) need the browser's regex engine
        new RegExp(currentRegex); // reports syntax errors in the raw pattern
        isValid = new RegExp(`^(?:${currentRegex})$`).test(inputValue);
      }

      setResult({
        valid: isValid,
        message: isValid
          ? "Your input matches the selected pattern."
          : "Your input does not match the selected pattern.",
      });
    } catch {
      setResult({
        valid: false,
        message: "Invalid Regular Expression. Check your pattern.",
      });
    }
  }

  return (
    <div className="space-y-7">

      <div>
        <p className="text-xs text-violet-600 font-bold tracking-widest">
          VALIDATION MODULE
        </p>

        <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 mt-2">
          Regex Validator
        </h1>

        <p className="text-sm text-gray-500 mt-2">
          Test your strings against predefined or custom patterns.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">

        {/* Validator Form */}
        <div className="xl:col-span-2 bg-white border border-gray-200 rounded-xl p-4 sm:p-6 min-w-0">

          <div className="flex items-center gap-2 mb-6">
            <ShieldCheck className="text-violet-600" size={23} />
            <h2 className="font-bold text-gray-800">
              Pattern Testing
            </h2>
          </div>

          <label className="block text-sm font-semibold mb-3">
            Select Pattern Type
          </label>

          <PatternSelector
            selected={selectedPattern}
            onSelect={handlePatternChange}
          />

          <p className="text-xs text-gray-400 mt-4">
            {selectedPattern === "Custom"
              ? "Create and test your own regular expression."
              : regexPatterns[selectedPattern].description}
          </p>

          <div className="mt-6">
            <ValidatorForm
              selectedPattern={selectedPattern}
              inputValue={inputValue}
              setInputValue={(value) => {
                setInputValue(value);
                setResult(null);
              }}
              customRegex={customRegex}
              setCustomRegex={(value) => {
                setCustomRegex(value);
                setResult(null);
              }}
              onValidate={handleValidate}
            />
          </div>

          <ValidationResult result={result} />

        </div>

        {/* Pattern Information */}
        <div className="bg-white border border-gray-200 rounded-xl p-6">

          <div className="flex items-center gap-2 mb-6">
            <Zap className="text-violet-600" size={22} />
            <h2 className="font-bold text-gray-800">
              Pattern Information
            </h2>
          </div>

          <div className="bg-violet-50 rounded-lg p-4">
            <p className="text-[10px] font-bold tracking-widest text-violet-500 mb-3">
              REGULAR EXPRESSION
            </p>

            <code className="text-xs text-violet-800 break-all">
              {currentRegex || "Enter your regex"}
            </code>
          </div>

          <div className="space-y-4 mt-5">

            <InfoRow
              label="Selected Pattern"
              value={selectedPattern}
            />

            <InfoRow
              label="Input Length"
              value={`${inputValue.length} characters`}
            />

            <InfoRow
              label="Validation Status"
              value={result
                ? result.valid ? "Accepted" : "Rejected"
                : "Not tested"}
            />

          </div>

          <div className="mt-6 bg-gray-50 border border-dashed border-gray-300 rounded-lg p-5 text-center">
            <p className="text-sm font-semibold text-gray-700">
              Automata Engine
            </p>

            {automata ? (
              <>
                <p className="text-xs text-gray-500 mt-2">
                  DFA: {automata.dfa.states.length} states
                </p>
                <Link
                  to={`/visualizer?regex=${encodeURIComponent(visualizerRegex)}`}
                  className="inline-block mt-3 text-xs font-semibold text-violet-600"
                >
                  View DFA diagram →
                </Link>
              </>
            ) : (
              <p className="text-xs text-gray-400 mt-2">
                {currentRegex ? engineError : "Enter a pattern to build its automata."}
              </p>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between gap-2 border-b border-gray-100 pb-3 text-xs">
      <span className="text-gray-500">{label}</span>
      <strong className="text-gray-800">{value}</strong>
    </div>
  );
}

export default Validator;
