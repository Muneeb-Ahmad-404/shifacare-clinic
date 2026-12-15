import { config } from "../config";
import type { ClinicDate, ClinicTime, IsoTimestamp } from "../contracts";

interface ClinicDateTime {
  date: ClinicDate;
  time: ClinicTime;
}

const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;

function parseDate(date: ClinicDate): [number, number, number] | null {
  const match = datePattern.exec(date);
  if (!match) {
    return null;
  }

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    year < 1000 ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }

  return [year, month, day];
}

export function isValidClinicDate(date: ClinicDate): boolean {
  return parseDate(date) !== null;
}

export function parseClinicTime(time: ClinicTime): number | null {
  const match = timePattern.exec(time);
  if (!match) {
    return null;
  }
  return Number(match[1]) * 60 + Number(match[2]);
}

function formatClinicDateTime(instant: Date): ClinicDateTime {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: config.clinicTimezone,
    calendar: "iso8601",
    numberingSystem: "latn",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  };
}

export function addCalendarDays(date: ClinicDate, amount: number): ClinicDate {
  const parsedDate = parseDate(date);
  if (!parsedDate) {
    throw new RangeError(`Invalid clinic date: ${date}`);
  }
  const [year, month, day] = parsedDate;
  if (!Number.isInteger(amount)) {
    throw new RangeError("Calendar day offset must be an integer.");
  }

  const result = new Date(Date.UTC(year, month - 1, day + amount));
  return result.toISOString().slice(0, 10);
}

export function clinicDateTimeToUtc(
  date: ClinicDate,
  time: ClinicTime,
): Date {
  const dateParts = parseDate(date);
  const minutes = parseClinicTime(time);
  if (!dateParts || minutes === null) {
    throw new RangeError(`Invalid clinic date/time: ${date} ${time}`);
  }

  const [year, month, day] = dateParts;
  const targetUtc = Date.UTC(
    year,
    month - 1,
    day,
    Math.floor(minutes / 60),
    minutes % 60,
  );
  const observed = formatClinicDateTime(new Date(targetUtc));
  const observedDate = parseDate(observed.date);
  const observedTime = parseClinicTime(observed.time);
  if (!observedDate || observedTime === null) {
    throw new RangeError("Could not resolve clinic timezone offset.");
  }

  const [observedYear, observedMonth, observedDay] = observedDate;
  const observedAsUtc = Date.UTC(
    observedYear,
    observedMonth - 1,
    observedDay,
    Math.floor(observedTime / 60),
    observedTime % 60,
  );
  const offset = observedAsUtc - targetUtc;
  return new Date(targetUtc - offset);
}

export function utcToClinicDateTime(
  instant: Date | IsoTimestamp,
): ClinicDateTime {
  const date = instant instanceof Date ? instant : new Date(instant);
  if (Number.isNaN(date.getTime())) {
    throw new RangeError(`Invalid UTC timestamp: ${instant}`);
  }
  return formatClinicDateTime(date);
}
