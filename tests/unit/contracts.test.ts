import { describe, expect, it } from "vitest";
import { modelIntentSchema } from "../../lib/contracts/modelIntent";

describe("modelIntentSchema", () => {
  const validIntent = {
    intent: "book",
    doctor: "nadia",
    date: "2026-12-18",
    time: "11:00",
    language: "en",
    clarification: null,
  };

  it.each([
    "book",
    "reschedule",
    "cancel",
    "check_availability",
    "list_appointments",
    "other",
  ] as const)("accepts the %s intent", (intent) => {
    expect(
      modelIntentSchema.safeParse({ ...validIntent, intent }).success,
    ).toBe(true);
  });

  it("rejects a doctor key outside the fixed list", () => {
    expect(
      modelIntentSchema.safeParse({ ...validIntent, doctor: "dentist" })
        .success,
    ).toBe(false);
  });

  it("rejects an intent missing a required field", () => {
    expect(
      modelIntentSchema.safeParse({
        intent: "book",
        doctor: "nadia",
        date: "2026-12-18",
        time: "11:00",
        clarification: null,
      }).success,
    ).toBe(false);
  });
});
