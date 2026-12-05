import { useSearchParams } from "react-router-dom";

import SymptomsLibrary from "../symptomsLibrary/SymptomsLibrary";
import CtcaeRules from "../ctcaeRules/CtcaeRules";

const SECTIONS = [
  { value: "symptoms", label: "Symptoms Library" },
  { value: "ctcae", label: "CTCAE Grading Rules" },
];

// One page for the two related but separate features. The section lives in the
// URL (?section=symptoms | ctcae); symptoms is the default.
const Rules = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const section = SECTIONS.some((item) => item.value === searchParams.get("section"))
    ? searchParams.get("section")
    : "symptoms";

  const select = (value) => setSearchParams({ section: value }, { replace: true });

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-4xl font-medium text-ink">Rules</h1>
        <p className="mt-2 text-sm text-muted-strong">What patients are asked, and how their answers are graded.</p>
      </header>

      <div className="flex gap-6 border-b border-line" role="tablist" aria-label="Rules sections">
        {SECTIONS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            id={`rules-tab-${item.value}`}
            aria-selected={section === item.value}
            aria-controls={`rules-panel-${item.value}`}
            onClick={() => select(item.value)}
            className={`-mb-px border-b-2 px-1 pb-3 text-sm font-semibold transition ${
              section === item.value
                ? "border-accent text-accent"
                : "border-transparent text-muted-strong hover:text-ink"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Both sections stay mounted and the inactive one is hidden, so switching
          neither refetches the library nor loses unsaved CTCAE edits (kept in
          that page's state). */}
      <div
        role="tabpanel"
        id="rules-panel-symptoms"
        aria-labelledby="rules-tab-symptoms"
        hidden={section !== "symptoms"}
      >
        <SymptomsLibrary embedded />
      </div>

      <div
        role="tabpanel"
        id="rules-panel-ctcae"
        aria-labelledby="rules-tab-ctcae"
        hidden={section !== "ctcae"}
      >
        <CtcaeRules embedded />
      </div>
    </div>
  );
};

export default Rules;
