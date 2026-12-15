
import { Mail, Phone, Lock, Binary, Code2 } from "lucide-react";

const patterns = [
  { name: "Email", icon: Mail },
  { name: "Phone", icon: Phone },
  { name: "Password", icon: Lock },
  { name: "Binary", icon: Binary },
  { name: "Custom", icon: Code2 },
];

function PatternSelector({ selected, onSelect }) {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">

      {patterns.map((pattern) => {
        const Icon = pattern.icon;

        return (
          <button
            key={pattern.name}
            onClick={() => onSelect(pattern.name)}
            className={`border rounded-xl p-3 flex flex-col items-center gap-2 transition ${
              selected === pattern.name
                ? "border-violet-500 bg-violet-50 text-violet-700"
                : "border-gray-200 text-gray-500 hover:border-violet-300"
            }`}
          >
            <Icon size={21} />

            <span className="text-xs font-medium">
              {pattern.name}
            </span>

          </button>
        );
      })}

    </div>
  );
}

export default PatternSelector;
