import { describe, expect, it } from "vitest";
import { config } from "../../lib/config";
import type { Doctor, DoctorKey } from "../../lib/contracts";
import {
  isOnGrid,
  isPast,
  isWithinHours,
  isWorkingDay,
  validateSlot,
  withinHorizon,
} from "../../lib/clinic/rules";
import { freeSlots, nearestAlternatives } from "../../lib/clinic/slots";
import {
  addCalendarDays,
  clinicDateTimeToUtc,
  isValidClinicDate,
  parseClinicTime,
  utcToClinicDateTime,
} from "../../lib/clinic/time";

const doctors: Record<DoctorKey, Doctor> = {
  nadia: {
    id: "doctor-nadia",
    key: "nadia",
    name: "Dr. Nadia Rehman",
    speciality: "General Physician",
    workingDays: [1, 2, 3, 4, 5],
    startTime: "10:00",
    endTime: "13:00",
  },
  kashif: {
    id: "doctor-kashif",
    key: "kashif",
    name: "Dr. Kashif Mir",
    speciality: "Dentist",
    workingDays: [1, 3, 5],
    startTime: "15:00",
    endTime: "18:00",
  },
  amna: {
    id: "doctor-amna",
    key: "amna",
    name: "Dr. Amna Farooq",
    speciality: "Paediatrician",
    workingDays: [2, 4],
    startTime: "11:00",
    endTime: "14:00",
  },
};

function weekdayDate(targetWeekday: number): string {
  const clinicWeekday = new Date(
    `${config.clinicToday}T00:00:00.000Z`,
  ).getUTCDay();
  const daysAhead = (targetWeekday - clinicWeekday + 7) % 7;
  return addCalendarDays(config.clinicToday, daysAhead);
}

describe("clinic time helpers", () => {
  it.each([
    ["valid date", config.clinicToday, true],
    ["impossible date", "2026-02-30", false],
    ["incorrect format", "15-12-2026", false],
  ])("validates an ISO clinic date: %s", (_label, date, valid) => {
    expect(isValidClinicDate(date)).toBe(valid);
  });

  it.each([
    ["10:00", 600],
    ["23:30", 1410],
    ["10:15", 615],
    ["24:00", null],
    ["9:00", null],
    ["10:60", null],
  ])("parses clinic time %s", (time, minutes) => {
    expect(parseClinicTime(time)).toBe(minutes);
  });

  it("adds and subtracts calendar days without relying on the host timezone", () => {
    expect(addCalendarDays(config.clinicToday, 1)).not.toBe(
      config.clinicToday,
    );
    expect(
      addCalendarDays(addCalendarDays(config.clinicToday, 1), -1),
    ).toBe(config.clinicToday);
  });

  it("rejects non-integer day offsets", () => {
    expect(() => addCalendarDays(config.clinicToday, 1.5)).toThrow(
      RangeError,
    );
  });

  it("converts clinic-local date/time to UTC and back using the configured timezone", () => {
    const instant = clinicDateTimeToUtc(config.clinicToday, "11:00");

    expect(
      utcToClinicDateTime(instant.toISOString()),
    ).toEqual({ date: config.clinicToday, time: "11:00" });
  });

  it("rejects invalid clinic date/time conversions", () => {
    expect(() =>
      clinicDateTimeToUtc(config.clinicToday, "25:00"),
    ).toThrow(RangeError);
    expect(() =>
      utcToClinicDateTime("not-a-timestamp"),
    ).toThrow(RangeError);
  });
});

describe("clinic rules", () => {
  it.each([
    ["Nadia on Monday", "nadia", 1, true],
    ["Nadia on Friday", "nadia", 5, true],
    ["Kashif on Wednesday", "kashif", 3, true],
    ["Kashif on Tuesday", "kashif", 2, false],
    ["Amna on Thursday", "amna", 4, true],
    ["Amna on Monday", "amna", 1, false],
    ["any doctor on Saturday", "nadia", 6, false],
    ["any doctor on Sunday", "kashif", 0, false],
  ] as const)("checks working days: %s", (_label, key, day, expected) => {
    expect(isWorkingDay(doctors[key], weekdayDate(day))).toBe(expected);
  });

  it.each([
    ["10:00", true],
    ["12:30", true],
    ["13:00", false],
    ["09:30", false],
    ["10:15", true],
    ["invalid", false],
  ])("checks Nadia's clinic hours at %s", (time, expected) => {
    expect(isWithinHours(doctors.nadia, time)).toBe(expected);
  });

  it.each([
    ["10:00", true],
    ["10:30", true],
    ["10:15", false],
    ["15:30", true],
  ])("checks the slot grid at %s", (time, expected) => {
    expect(isOnGrid(time)).toBe(expected);
  });

  it("checks a grid relative to the doctor's start time", () => {
    expect(isOnGrid("15:30", doctors.kashif.startTime)).toBe(true);
    expect(isOnGrid("15:15", doctors.kashif.startTime)).toBe(false);
  });

  it("treats the configured clinic date as today, not past", () => {
    expect(isPast(config.clinicToday)).toBe(false);
  });

  it("detects dates before and after the configured clinic date", () => {
    expect(isPast(addCalendarDays(config.clinicToday, -1))).toBe(true);
    expect(isPast(addCalendarDays(config.clinicToday, 1))).toBe(false);
  });

  it("does not classify malformed dates as past", () => {
    expect(isPast("not-a-date")).toBe(false);
  });

  it("includes today and the configured last horizon date", () => {
    expect(withinHorizon(config.clinicToday)).toBe(true);
    expect(
      withinHorizon(
        addCalendarDays(config.clinicToday, config.bookingHorizonDays),
      ),
    ).toBe(true);
  });

  it("rejects dates outside the configured booking horizon", () => {
    expect(withinHorizon(addCalendarDays(config.clinicToday, -1))).toBe(
      false,
    );
    expect(
      withinHorizon(
        addCalendarDays(config.clinicToday, config.bookingHorizonDays + 1),
      ),
    ).toBe(false);
    expect(withinHorizon("not-a-date")).toBe(false);
  });

  it("accepts a free valid slot", () => {
    expect(
      validateSlot(doctors.nadia, weekdayDate(1), "11:00"),
    ).toBeNull();
  });

  it("returns INVALID_REQUEST for invalid date or time", () => {
    expect(validateSlot(doctors.nadia, "not-a-date", "11:00")).toBe(
      "INVALID_REQUEST",
    );
    expect(
      validateSlot(doctors.nadia, weekdayDate(1), "25:00"),
    ).toBe("INVALID_REQUEST");
  });

  it("returns PAST_DATE before checking the schedule", () => {
    expect(
      validateSlot(
        doctors.nadia,
        addCalendarDays(config.clinicToday, -1),
        "11:00",
      ),
    ).toBe("PAST_DATE");
  });

  it("returns DATE_OUT_OF_RANGE beyond the booking horizon", () => {
    expect(
      validateSlot(
        doctors.nadia,
        addCalendarDays(config.clinicToday, config.bookingHorizonDays + 1),
        "11:00",
      ),
    ).toBe("DATE_OUT_OF_RANGE");
  });

  it("returns CLINIC_CLOSED on Saturday before doctor-specific checks", () => {
    expect(validateSlot(doctors.kashif, weekdayDate(6), "16:00")).toBe(
      "CLINIC_CLOSED",
    );
  });

  it("returns DOCTOR_NOT_WORKING for the dentist on Tuesday", () => {
    expect(validateSlot(doctors.kashif, weekdayDate(2), "16:00")).toBe(
      "DOCTOR_NOT_WORKING",
    );
  });

  it("rejects the closing time but accepts the last full slot", () => {
    const date = weekdayDate(1);
    expect(validateSlot(doctors.nadia, date, "13:00")).toBe(
      "OUTSIDE_HOURS",
    );
    expect(validateSlot(doctors.nadia, date, "12:30")).toBeNull();
  });

  it("returns NOT_ON_GRID for a quarter-hour start", () => {
    expect(
      validateSlot(doctors.nadia, weekdayDate(1), "10:15"),
    ).toBe("NOT_ON_GRID");
  });

  it("detects an occupied clinic-local start from a UTC booking timestamp", () => {
    const date = weekdayDate(1);
    const booked = clinicDateTimeToUtc(date, "11:00").toISOString();

    expect(validateSlot(doctors.nadia, date, "11:00", [booked])).toBe(
      "SLOT_TAKEN",
    );
  });
});

describe("slot generation", () => {
  it("returns every half-hour Nadia slot including the last start", () => {
    const slots = freeSlots(doctors.nadia, weekdayDate(1));

    expect(slots.map((slot) => slot.time)).toEqual([
      "10:00",
      "10:30",
      "11:00",
      "11:30",
      "12:00",
      "12:30",
    ]);
  });

  it("excludes a booked start after converting it from UTC", () => {
    const date = weekdayDate(1);
    const booked = clinicDateTimeToUtc(date, "11:00").toISOString();

    expect(
      freeSlots(doctors.nadia, date, [booked]).some(
        (slot) => slot.time === "11:00",
      ),
    ).toBe(false);
  });

  it("returns no slots when the clinic is closed", () => {
    expect(freeSlots(doctors.nadia, weekdayDate(6))).toEqual([]);
  });

  it("returns no slots when the doctor does not work that day", () => {
    expect(freeSlots(doctors.kashif, weekdayDate(2))).toEqual([]);
  });

  it("returns no slots for a past date or a date beyond the horizon", () => {
    expect(
      freeSlots(doctors.nadia, addCalendarDays(config.clinicToday, -1)),
    ).toEqual([]);
    expect(
      freeSlots(
        doctors.nadia,
        addCalendarDays(config.clinicToday, config.bookingHorizonDays + 1),
      ),
    ).toEqual([]);
  });

  it("returns no slots for malformed dates", () => {
    expect(freeSlots(doctors.nadia, "not-a-date")).toEqual([]);
  });
});

describe("nearest alternatives", () => {
  it("returns up to three free slots ordered nearest to the request", () => {
    const date = weekdayDate(2);
    const booked = clinicDateTimeToUtc(date, "10:30").toISOString();
    const alternatives = nearestAlternatives(
      doctors.nadia,
      date,
      "10:30",
      [booked],
    );

    expect(alternatives).toHaveLength(3);
    expect(alternatives.map((slot) => slot.time)).toEqual([
      "10:00",
      "11:00",
      "11:30",
    ]);
  });

  it("moves a Tuesday dentist request to the next working day", () => {
    const tuesday = weekdayDate(2);
    const alternatives = nearestAlternatives(
      doctors.kashif,
      tuesday,
      "16:00",
    );

    expect(alternatives[0]?.date).toBe(addCalendarDays(tuesday, 1));
    expect(alternatives[0]?.time).toBe("16:00");
  });

  it("returns no alternatives for invalid date or time", () => {
    expect(
      nearestAlternatives(doctors.nadia, "not-a-date", "11:00"),
    ).toEqual([]);
    expect(
      nearestAlternatives(doctors.nadia, config.clinicToday, "25:00"),
    ).toEqual([]);
  });

  it("returns no alternatives for a non-positive limit", () => {
    expect(
      nearestAlternatives(
        doctors.nadia,
        config.clinicToday,
        "11:00",
        [],
        0,
      ),
    ).toEqual([]);
  });
});
