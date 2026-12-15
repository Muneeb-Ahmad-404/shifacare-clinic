import { z } from "zod";
import { DOCTOR_KEYS } from "./types";

export const MODEL_INTENTS = [
  "book",
  "reschedule",
  "cancel",
  "check_availability",
  "list_appointments",
  "other",
] as const;

const clinicTimeSchema = z
  .string()
  .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);

export const modelIntentSchema = z
  .object({
    intent: z.enum(MODEL_INTENTS),
    doctor: z.enum(DOCTOR_KEYS).nullable(),
    date: z.iso.date().nullable(),
    time: clinicTimeSchema.nullable(),
    language: z.enum(["en", "roman-urdu"]),
    clarification: z.string().nullable(),
  })
  .strict();

export type ModelIntent = z.infer<typeof modelIntentSchema>;
