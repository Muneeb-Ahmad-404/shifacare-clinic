export const config = {
  clinicToday: process.env.CLINIC_TODAY ?? "2026-12-15",
  clinicTimezone: "Asia/Karachi",
  slotMinutes: 30,
  proposalTtlMinutes: 10,
  bookingHorizonDays: 60,
  chatHistoryLimit: 10,
  geminiModel: process.env.GEMINI_MODEL ?? "",
  geminiFallbackModel: process.env.GEMINI_FALLBACK_MODEL ?? "",
};