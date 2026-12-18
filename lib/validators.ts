import { z } from "zod"

export const signInSchema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
})

export const medicineSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(160),
  purchasePrice: z.coerce.number().min(0, "Purchase price cannot be negative"),
  sellingPrice: z.coerce.number().min(0, "Selling price cannot be negative"),
  quantity: z.coerce.number().int("Quantity must be a whole number").min(0, "Quantity cannot be negative"),
  expiryDate: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value), "Enter a valid date"),
})

export const saleSchema = z.object({
  medicineId: z.uuid("Choose a medicine"),
  quantity: z.coerce.number().int("Quantity must be a whole number").positive("Quantity must be at least 1").max(100000),
})

export const inventorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(160),
  genericName: z.string().trim().max(160),
  brand: z.string().trim().max(160),
  strength: z.string().trim().max(120),
  manufacturer: z.string().trim().max(160),
  batchNumber: z.string().trim().max(80),
  expiryDate: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value), "Enter a valid date"),
  purchasePrice: z.coerce.number().min(0, "Purchase price cannot be negative"),
  sellingPrice: z.coerce.number().min(0, "Selling price cannot be negative"),
  quantity: z.coerce.number().int("Quantity must be a whole number").min(0, "Quantity cannot be negative"),
  minStock: z.coerce.number().int("Minimum stock must be a whole number").min(0),
  category: z.string().trim().max(80),
})

export const stockSchema = z.object({
  id: z.uuid("Choose an item"),
  amount: z.coerce.number().int("Enter a whole number").positive("Enter a quantity above zero").max(100000),
  direction: z.enum(["add", "remove"]),
  reason: z.string().trim().min(3, "Give a short reason").max(200),
})

export const patientSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(160),
  phone: z.string().trim().max(40),
  age: z
    .string()
    .trim()
    .refine((value) => value === "" || (/^\d+$/.test(value) && Number(value) <= 130), "Enter an age from 0 to 130"),
  gender: z.enum(["", "male", "female", "other"]),
  address: z.string().trim().max(300),
  notes: z.string().trim().max(2000),
})

export const billLineSchema = z.object({
  kind: z.enum(["medicine", "material"]),
  id: z.uuid(),
  quantity: z.number().int().positive().max(100000),
})

export const billSchema = z.object({
  patientId: z.union([z.literal(""), z.uuid("Choose a valid patient")]),
  customerName: z.string().trim().max(160),
  discount: z.coerce.number().min(0, "Discount cannot be negative"),
  taxPercent: z.coerce.number().min(0, "Tax cannot be negative").max(100, "Tax cannot exceed 100%"),
  status: z.enum(["paid", "unpaid"]),
  notes: z.string().trim().max(500),
  items: z.array(billLineSchema).min(1, "Add at least one item").max(40),
})

export function zodFieldErrors(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path[0]
    if (typeof key === "string" && !fieldErrors[key]) fieldErrors[key] = issue.message
  }
  return fieldErrors
}
