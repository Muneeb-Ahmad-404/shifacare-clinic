import { config } from "../config";
import type { ClinicDate, ClinicTime, Doctor, IsoTimestamp } from "../contracts";
import type { ErrorCode } from "../contracts/errors";
import {
  addCalendarDays,
  isValidClinicDate,
  parseClinicTime,
  utcToClinicDateTime,
} from "./time";

function weekday(date: ClinicDate): number | null {
  if (!isValidClinicDate(date)) {
    return null;
  }
  return new Date(`${date}T00:00:00.000Z`).getUTCDay();
}

export function isWorkingDay(doctor: Doctor, date: ClinicDate): boolean {
  const day = weekday(date);
  return (
    day !== null &&
    day !== 0 &&
    day !== 6 &&
    doctor.workingDays.some((workingDay) => workingDay === day)
  );
}

export function isWithinHours(doctor: Doctor, time: ClinicTime): boolean {
  const requested = parseClinicTime(time);
  const start = parseClinicTime(doctor.startTime);
  const end = parseClinicTime(doctor.endTime);
  return (
    requested !== null &&
    start !== null &&
    end !== null &&
    requested >= start &&
    requested + config.slotMinutes <= end
  );
}

export function isOnGrid(
  time: ClinicTime,
  startTime: ClinicTime = "00:00",
): boolean {
  const requested = parseClinicTime(time);
  const start = parseClinicTime(startTime);
  return (
    requested !== null &&
    start !== null &&
    (requested - start) % config.slotMinutes === 0
  );
}

export function isPast(date: ClinicDate): boolean {
  return isValidClinicDate(date) && date < config.clinicToday;
}

export function withinHorizon(date: ClinicDate): boolean {
  if (!isValidClinicDate(date)) {
    return false;
  }
  const lastDate = addCalendarDays(
    config.clinicToday,
    config.bookingHorizonDays,
  );
  return date >= config.clinicToday && date <= lastDate;
}

function isClinicClosed(date: ClinicDate): boolean {
  const day = weekday(date);
  return day === 0 || day === 6;
}

function isBooked(
  date: ClinicDate,
  time: ClinicTime,
  bookedStarts: readonly IsoTimestamp[],
): boolean {
  return bookedStarts.some((start) => {
    const clinicStart = utcToClinicDateTime(start);
    return clinicStart.date === date && clinicStart.time === time;
  });
}

export function validateSlot(
  doctor: Doctor,
  date: ClinicDate,
  time: ClinicTime,
  bookedStarts: readonly IsoTimestamp[] = [],
): ErrorCode | null {
  const day = weekday(date);
  if (day === null || parseClinicTime(time) === null) {
    return "INVALID_REQUEST";
  }
  if (isPast(date)) {
    return "PAST_DATE";
  }
  if (!withinHorizon(date)) {
    return "DATE_OUT_OF_RANGE";
  }
  if (isClinicClosed(date)) {
    return "CLINIC_CLOSED";
  }
  if (!doctor.workingDays.some((workingDay) => workingDay === day)) {
    return "DOCTOR_NOT_WORKING";
  }
  if (!isOnGrid(time, doctor.startTime)) {
    return "NOT_ON_GRID";
  }
  if (!isWithinHours(doctor, time)) {
    return "OUTSIDE_HOURS";
  }
  if (isBooked(date, time, bookedStarts)) {
    return "SLOT_TAKEN";
  }
  return null;
}
