// Search text normalised so Arabic matches regardless of diacritics (tashkeel),
// tatweel and alef / ya / ta-marbuta spelling variants.
export const normalizeText = (value) =>
  String(value ?? "")
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .trim();

export const symptomTitle = (symptom) => symptom.nameEn ?? symptom.nameAr ?? symptom.code ?? symptom.id;

export const TYPE_LABELS = {
  single_choice: "Single choice",
  number: "Number",
};

export const typeLabel = (type) => TYPE_LABELS[type] ?? type ?? "—";
