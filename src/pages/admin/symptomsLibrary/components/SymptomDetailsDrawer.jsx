import { useEffect } from "react";
import { Pencil, Trash2, X } from "lucide-react";

import { PlannedAction } from "../../../../components/common/PlannedFeature";

import { symptomTitle, typeLabel } from "../symptomHelpers";

// Arabic text is right-to-left; dir="auto" also keeps mixed text correct.
const Ar = ({ children, className = "" }) =>
  children ? (
    <span dir="rtl" lang="ar" className={`block text-right ${className}`}>
      {children}
    </span>
  ) : null;

const Options = ({ options }) => (
  <ul className="mt-3 space-y-2">
    {options.map((option) => (
      <li
        key={option.value}
        className="rounded-xl border border-line-soft bg-surface-soft/60 px-4 py-2.5"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="text-sm text-ink">{option.labelEn ?? "—"}</span>
          <code className="shrink-0 text-[11px] text-muted">{option.value}</code>
        </div>
        <Ar className="mt-0.5 text-sm text-ink-soft">{option.labelAr}</Ar>
      </li>
    ))}
  </ul>
);

const NumberRule = ({ question }) => {
  const unit = [question.unitEn, question.unitAr].filter(Boolean).join(" / ");

  return (
    <p className="mt-3 text-sm text-ink-soft">
      Whole number
      {question.min != null && question.max != null && (
        <>
          {" "}
          from <strong className="font-semibold text-ink">{question.min}</strong> to{" "}
          <strong className="font-semibold text-ink">{question.max}</strong>
        </>
      )}
      {unit && <> · unit: {unit}</>}
    </p>
  );
};

// Read-only details of one symptom: its questions in order, with answer options.
const SymptomDetailsDrawer = ({ symptom, onClose }) => {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-overlay/40" onClick={onClose} aria-hidden="true" />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`${symptomTitle(symptom)} details`}
        className="relative flex h-full w-full max-w-[600px] flex-col bg-white shadow-xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-line-soft px-7 py-6">
          <div className="min-w-0">
            {symptom.category && (
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-accent">
                {symptom.category}
                {symptom.categoryAr && <span dir="rtl" lang="ar"> · {symptom.categoryAr}</span>}
              </p>
            )}

            <h2 className="mt-2 break-words text-3xl font-medium text-ink">{symptomTitle(symptom)}</h2>
            {symptom.nameEn && <Ar className="mt-1 text-xl text-ink-soft">{symptom.nameAr}</Ar>}

            <p className="mt-3 text-xs text-muted-strong">
              <span className="font-mono">{symptom.code}</span> · <span className="font-mono">{symptom.id}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-xl border border-line p-2.5 text-ink-soft transition hover:bg-surface-soft"
          >
            <X size={18} />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-7 py-6">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-strong">
            Questions ({symptom.questions.length})
          </h3>

          {symptom.questions.length === 0 ? (
            <p className="text-sm text-muted-strong">This symptom has no questions.</p>
          ) : (
            <ol className="space-y-5">
              {symptom.questions.map((question) => (
                <li key={question.id} className="rounded-2xl border border-line p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent-soft text-[11px] font-bold text-accent-strong">
                      {question.order}
                    </span>
                    <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-semibold text-ink-soft">
                      {typeLabel(question.type)}
                    </span>
                    <code className="text-[11px] text-muted">{question.id}</code>
                  </div>

                  <p className="mt-3 text-sm font-semibold text-ink">{question.textEn ?? "—"}</p>
                  <Ar className="mt-1 text-sm text-ink-soft">{question.textAr}</Ar>

                  {question.options?.length > 0 && <Options options={question.options} />}
                  {question.type === "number" && <NumberRule question={question} />}
                </li>
              ))}
            </ol>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-7 py-5">
          {/* Planned: the backend has no update / delete endpoints, so these do nothing. */}
          <div className="flex flex-wrap gap-2">
            <PlannedAction icon={Pencil} label="Update symptom" />
            <PlannedAction icon={Trash2} label="Delete symptom" />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-line bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-surface-soft"
          >
            Close
          </button>
        </footer>
      </aside>
    </div>
  );
};

export default SymptomDetailsDrawer;
