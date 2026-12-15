
import { CheckCircle2, XCircle } from "lucide-react";

function ValidationResult({ result }) {
  if (!result) return null;

  return (
    <div
      className={`mt-5 p-4 rounded-xl flex items-start gap-3 ${
        result.valid
          ? "bg-green-50 text-green-700"
          : "bg-red-50 text-red-700"
      }`}
    >

      {result.valid ? (
        <CheckCircle2 size={25} />
      ) : (
        <XCircle size={25} />
      )}

      <div>
        <h3 className="font-bold text-sm">
          {result.valid ? "String Accepted" : "String Rejected"}
        </h3>

        <p className="text-xs mt-1">
          {result.message}
        </p>
      </div>

    </div>
  );
}

export default ValidationResult;
