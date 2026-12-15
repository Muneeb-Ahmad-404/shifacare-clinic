import { config } from "../config";
import type { ClinicDate, ClinicTime, Doctor, IsoTimestamp, Slot } from "../contracts";
import { isWorkingDay, validateSlot } from "./rules";
import {
  addCalendarDays,
  isValidClinicDate,
  parseClinicTime,
} from "./time";

function formatTime(minutes: number): ClinicTime {
  const hoursPart = Math.floor(minutes / 60).toString().padStart(2, "0");
  const minutesPart = (minutes % 60).toString().padStart(2, "0");
  return `${hoursPart}:${minutesPart}`;
}

export function freeSlots(
  doctor: Doctor,
  date: ClinicDate,
  bookedStarts: readonly IsoTimestamp[] = [],
): Slot[] {
  if (!isValidClinicDate(date) || !isWorkingDay(doctor, date)) {
    return [];
  }

  const start = parseClinicTime(doctor.startTime);
  const end = parseClinicTime(doctor.endTime);
  if (start === null || end === null) {
    return [];
  }

  const slots: Slot[] = [];
  for (
    let minutes = start;
    minutes + config.slotMinutes <= end;
    minutes += config.slotMinutes
  ) {
    const time = formatTime(minutes);
    if (validateSlot(doctor, date, time, bookedStarts) === null) {
      slots.push({ doctorKey: doctor.key, date, time });
    }
  }
  return slots;
}

export function nearestAlternatives(
  doctor: Doctor,
  date: ClinicDate,
  time: ClinicTime,
  bookedStarts: readonly IsoTimestamp[] = [],
  limit = 3,
): Slot[] {
  const requestedMinutes = parseClinicTime(time);
  if (
    !isValidClinicDate(date) ||
    requestedMinutes === null ||
    !Number.isInteger(limit) ||
    limit <= 0
  ) {
    return [];
  }

  const firstDate =
    date < config.clinicToday ? config.clinicToday : date;
  const lastDate = addCalendarDays(
    config.clinicToday,
    config.bookingHorizonDays,
  );
  const searchStart = firstDate > lastDate ? lastDate : firstDate;
  const requestedDay = Date.parse(`${date}T00:00:00.000Z`);
  const candidates: Slot[] = [];

  for (let cursor = searchStart; cursor <= lastDate; cursor = addCalendarDays(cursor, 1)) {
    candidates.push(...freeSlots(doctor, cursor, bookedStarts));
  }

  return candidates
    .sort((left, right) => {
      const leftDistance =
        Math.abs(Date.parse(`${left.date}T00:00:00.000Z`) - requestedDay) +
        Math.abs(parseClinicTime(left.time)! - requestedMinutes) * 60_000;
      const rightDistance =
        Math.abs(Date.parse(`${right.date}T00:00:00.000Z`) - requestedDay) +
        Math.abs(parseClinicTime(right.time)! - requestedMinutes) * 60_000;
      return leftDistance - rightDistance;
    })
    .slice(0, limit);
}
