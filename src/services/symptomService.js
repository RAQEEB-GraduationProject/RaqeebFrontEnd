import api from "./api";
import { textOrNull } from "../utils/text";

/*
  Symptom library (SymptomsController): GET /Symptoms, any signed-in user.
  Read-only: the backend has no create / update / delete endpoint (the library
  is a JSON file on the server). The interceptor strips the envelope, so `data`
  below is the payload: { version, symptoms: [...], warningSigns: [...] }.
*/

const mapOption = (option) => ({
  value: option.value,
  labelEn: textOrNull(option.labelEn),
  labelAr: textOrNull(option.labelAr),
});

const mapQuestion = (question) => ({
  id: question.id,
  order: question.order ?? 0,
  textEn: textOrNull(question.textEn),
  textAr: textOrNull(question.textAr),
  type: textOrNull(question.type), // "single_choice" | "number"
  // Only on single_choice questions.
  options: Array.isArray(question.options) ? question.options.map(mapOption) : null,
  // Only on number questions.
  min: question.min ?? null,
  max: question.max ?? null,
  unitEn: textOrNull(question.unitEn),
  unitAr: textOrNull(question.unitAr),
});

const mapSymptom = (symptom) => ({
  id: symptom.id,
  code: textOrNull(symptom.code),
  nameEn: textOrNull(symptom.nameEn),
  nameAr: textOrNull(symptom.nameAr),
  category: textOrNull(symptom.category),
  categoryAr: textOrNull(symptom.categoryAr),
  questions: Array.isArray(symptom.questions)
    ? symptom.questions.map(mapQuestion).sort((a, b) => a.order - b.order)
    : [],
});

const symptomService = {
  // GET /Symptoms
  async getSymptomLibrary() {
    const { data } = await api.get("/Symptoms");

    return {
      version: textOrNull(data?.version),
      symptoms: Array.isArray(data?.symptoms) ? data.symptoms.map(mapSymptom) : [],
      // Emergency signs for the patient app's SOS screen (global, not per symptom).
      warningSigns: Array.isArray(data?.warningSigns)
        ? data.warningSigns.map((sign) => ({ en: textOrNull(sign.en), ar: textOrNull(sign.ar) }))
        : [],
    };
  },
};

export default symptomService;
