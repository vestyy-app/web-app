import categoryLabels from "./categories.json"

type CategoryLabels = {
  fr: string
  en: string
  ar: string
}
const categories: Record<string, CategoryLabels> = categoryLabels

/** Categories use stable API codes; names belong to the local translation catalog. */
const arabicLabels: Record<string, string> = {
  Casablanca: "الدار البيضاء",
  Rabat: "الرباط",
  Marrakech: "مراكش",
  Tanger: "طنجة",
  Tangier: "طنجة",
  Fès: "فاس",
  Fes: "فاس",
  Fez: "فاس",
  Agadir: "أكادير",
  Meknès: "مكناس",
  Meknes: "مكناس",
  Oujda: "وجدة",
  Kenitra: "القنيطرة",
  Kénitra: "القنيطرة",
  Tétouan: "تطوان",
  Tetouan: "تطوان",
  Safi: "آسفي",
  Mohammédia: "المحمدية",
  Mohammedia: "المحمدية",
}

export function metadataLabel(name: string, locale: string): string {
  const category = Object.prototype.hasOwnProperty.call(categories, name)
    ? categories[name]
    : undefined
  if (category)
    return category[locale === "ar" ? "ar" : locale === "en" ? "en" : "fr"]
  const labels = locale === "ar" ? arabicLabels : undefined
  return labels && Object.prototype.hasOwnProperty.call(labels, name)
    ? labels[name]
    : name
}
