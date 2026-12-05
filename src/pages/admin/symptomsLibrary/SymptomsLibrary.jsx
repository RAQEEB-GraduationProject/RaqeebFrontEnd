import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, RefreshCw, Search, TriangleAlert } from "lucide-react";

import { useSymptomStore } from "../../../store/symptomStore";
import SymptomDetailsDrawer from "./components/SymptomDetailsDrawer";
import { normalizeText, symptomTitle } from "./symptomHelpers";

const GRID =
  "grid grid-cols-[minmax(220px,2fr)_minmax(160px,1.4fr)_minmax(100px,0.7fr)_32px] items-center gap-4 px-6";

const Stat = ({ label, value }) => (
  <div className="rounded-2xl border border-line bg-white px-5 py-4">
    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-strong">{label}</p>
    <p className="mt-1 text-2xl font-medium text-ink">{value}</p>
  </div>
);

const Message = ({ title, text, actionLabel, onAction }) => (
  <div className="border-t border-line-soft px-6 py-14 text-center">
    <p className="text-sm font-semibold text-ink">{title}</p>
    {text && <p className="mt-1 text-sm text-muted-strong">{text}</p>}
    {actionLabel && (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-surface-soft"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

const SkeletonRows = () => (
  <div aria-busy="true" aria-label="Loading symptoms">
    {Array.from({ length: 5 }).map((_, index) => (
      <div key={index} className={`${GRID} animate-pulse border-t border-line-soft py-5`}>
        <div className="h-3 w-40 rounded bg-surface-muted" />
        <div className="h-3 w-28 rounded bg-surface-muted" />
        <div className="h-3 w-10 rounded bg-surface-muted" />
        <div />
      </div>
    ))}
  </div>
);

// `embedded`: shown inside the Rules page, which provides the page title.
const SymptomsLibrary = ({ embedded = false }) => {
  const version = useSymptomStore((state) => state.version);
  const symptoms = useSymptomStore((state) => state.symptoms);
  const warningSigns = useSymptomStore((state) => state.warningSigns);
  const isLoading = useSymptomStore((state) => state.isLoading);
  const isLoaded = useSymptomStore((state) => state.isLoaded);
  const error = useSymptomStore((state) => state.error);
  const fetchLibrary = useSymptomStore((state) => state.fetchLibrary);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    fetchLibrary();
  }, [fetchLibrary]);

  const categories = useMemo(
    () => [...new Set(symptoms.map((symptom) => symptom.category).filter(Boolean))].sort(),
    [symptoms],
  );

  const questionCount = useMemo(
    () => symptoms.reduce((total, symptom) => total + symptom.questions.length, 0),
    [symptoms],
  );

  // Client-side over the whole library (the API has no search or paging).
  const filtered = useMemo(() => {
    const term = normalizeText(search);

    return symptoms.filter((symptom) => {
      if (category !== "all" && symptom.category !== category) return false;
      if (!term) return true;

      return [symptom.nameEn, symptom.nameAr, symptom.code, symptom.id, symptom.category, symptom.categoryAr].some(
        (value) => normalizeText(value).includes(term),
      );
    });
  }, [symptoms, search, category]);

  const selected = symptoms.find((symptom) => symptom.id === selectedId) ?? null;
  const hasFilters = search.trim() !== "" || category !== "all";
  const clearFilters = () => {
    setSearch("");
    setCategory("all");
  };

  const showSkeleton = isLoading && !isLoaded;
  const showError = Boolean(error) && !isLoaded;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          {embedded ? (
            <h2 className="text-2xl font-medium text-ink">Symptoms Library</h2>
          ) : (
            <h1 className="text-4xl font-medium text-ink">Symptoms Library</h1>
          )}
          <p className="mt-2 text-sm text-muted-strong">
            Browse the symptoms and questions available in the patient daily check-in.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchLibrary({ force: true })}
          disabled={isLoading}
          className="flex items-center gap-2 rounded-xl border border-line bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-surface-soft disabled:cursor-not-allowed disabled:text-disabled-text"
        >
          <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      {isLoaded && (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Symptoms" value={symptoms.length} />
          <Stat label="Questions" value={questionCount} />
          <Stat label="Categories" value={categories.length} />
          <Stat label="Library version" value={version ?? "—"} />
        </section>
      )}

      {/* Search and filters */}
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            dir="auto"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name (English or Arabic), code or category…"
            aria-label="Search symptoms"
            className="w-full rounded-xl border border-field bg-white py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus/25"
          />
        </div>

        <div className="relative w-full sm:w-[200px]">
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full appearance-none rounded-xl border border-field bg-white py-3 pl-4 pr-10 text-sm text-ink-soft outline-none transition focus:border-focus focus:ring-2 focus:ring-focus/25"
          >
            <option value="all">All categories</option>
            {categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <ChevronDown
            size={16}
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted-strong"
          />
        </div>
      </section>

      {/* Symptoms table */}
      <section className="overflow-hidden rounded-2xl border border-line bg-white">
        <div className="overflow-x-auto">
          <div className="min-w-[640px]">
            <div
              className={`${GRID} py-4 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-strong`}
            >
              <span>Symptom</span>
              <span>Category</span>
              <span>Questions</span>
              <span />
            </div>

            {showSkeleton ? (
              <SkeletonRows />
            ) : showError ? (
              <Message
                title="Couldn't load the symptoms"
                text={error}
                actionLabel="Try again"
                onAction={() => fetchLibrary({ force: true })}
              />
            ) : filtered.length === 0 ? (
              <Message
                title={hasFilters ? "No symptoms match your filters" : "The symptom library is empty"}
                text={hasFilters ? "Try a different search or clear the filters." : undefined}
                actionLabel={hasFilters ? "Clear filters" : undefined}
                onAction={clearFilters}
              />
            ) : (
              filtered.map((symptom) => (
                <button
                  key={symptom.id}
                  type="button"
                  onClick={() => setSelectedId(symptom.id)}
                  aria-label={`View details for ${symptomTitle(symptom)}`}
                  className={`${GRID} w-full border-t border-line-soft py-4 text-left transition hover:bg-surface-soft/70 focus-visible:bg-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus`}
                >
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-ink">{symptomTitle(symptom)}</p>
                    {symptom.nameEn && symptom.nameAr && (
                      <p dir="rtl" lang="ar" className="mt-0.5 break-words text-right text-sm text-ink-soft">
                        {symptom.nameAr}
                      </p>
                    )}
                  </div>

                  <div className="min-w-0 text-sm text-ink-soft">
                    {symptom.category ? (
                      <>
                        <p className="break-words">{symptom.category}</p>
                        {symptom.categoryAr && (
                          <p dir="rtl" lang="ar" className="break-words text-right text-xs text-muted-strong">
                            {symptom.categoryAr}
                          </p>
                        )}
                      </>
                    ) : (
                      "—"
                    )}
                  </div>

                  <span className="text-sm text-ink-soft">{symptom.questions.length}</span>

                  <ChevronRight size={18} className="text-muted-strong" />
                </button>
              ))
            )}
          </div>
        </div>
      </section>

      {isLoaded && (
        <p className="text-xs text-muted-strong">
          Showing {filtered.length} of {symptoms.length} symptoms
        </p>
      )}

      {/* Emergency signs: one list for the whole library, not tied to a symptom. */}
      {isLoaded && warningSigns.length > 0 && (
        <section className="rounded-2xl border border-danger-text/20 bg-danger-bg/40 p-6">
          <div className="flex items-center gap-2 text-danger-text">
            <TriangleAlert size={18} />
            <h2 className="text-sm font-bold">Warning signs ({warningSigns.length})</h2>
          </div>
          <p className="mt-1 text-xs text-muted-strong">
            Emergency signs shown on the patient app&apos;s &ldquo;contact your care team&rdquo; screen. They apply
            to the whole library, not to a single symptom.
          </p>

          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {warningSigns.map((sign, index) => (
              <li key={index} className="rounded-xl bg-white px-4 py-3">
                <p className="text-sm text-ink">{sign.en ?? "—"}</p>
                {sign.ar && (
                  <p dir="rtl" lang="ar" className="mt-0.5 text-right text-sm text-ink-soft">
                    {sign.ar}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {selected && <SymptomDetailsDrawer symptom={selected} onClose={() => setSelectedId(null)} />}
    </div>
  );
};

export default SymptomsLibrary;
