import type { ItemKind } from "@/lib/types"

export const MEDICINE_CATEGORIES = [
  "Analgesic",
  "Antibiotic",
  "Antacid",
  "Antihistamine",
  "Cardiac",
  "Diabetes",
  "Respiratory",
  "Vitamin",
  "Other",
]

export const MATERIAL_CATEGORIES = ["Dressing", "Injection", "PPE", "Disinfectant", "Other"]

export function suggestedCategories(kind: ItemKind) {
  return kind === "medicine" ? MEDICINE_CATEGORIES : MATERIAL_CATEGORIES
}

export function inventoryPath(kind: ItemKind) {
  return kind === "medicine" ? "/medicines" : "/materials"
}

export function inventoryTitle(kind: ItemKind) {
  return kind === "medicine" ? "Medicines" : "Treatment materials"
}
