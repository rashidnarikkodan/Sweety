import { BadRequestError } from "../errors";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Value Object representing a validated YYYY-MM-DD calendar date.
 */
export class ReadingDate {
  private constructor(private readonly dateValue: string) {}

  static create(raw: string): ReadingDate {
    const trimmed = raw.trim();
    if (!DATE_REGEX.test(trimmed)) {
      throw new BadRequestError("Date must be in YYYY-MM-DD format.");
    }

    const [yearStr, monthStr, dayStr] = trimmed.split("-");
    const year = Number(yearStr);
    const month = Number(monthStr);
    const day = Number(dayStr);

    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() + 1 !== month ||
      parsed.getUTCDate() !== day
    ) {
      throw new BadRequestError("Invalid calendar date.");
    }

    return new ReadingDate(trimmed);
  }

  static ensureNotFuture(raw: string, todayDate: string): ReadingDate {
    const date = ReadingDate.create(raw);
    if (date.value > todayDate) {
      throw new BadRequestError("Date cannot be in the future.");
    }
    return date;
  }

  static todayInTimeZone(timeZone: string): string {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  }

  static getMonthStart(dateStr: string): string {
    const [year, month] = dateStr.split("-");
    return `${year}-${month}-01`;
  }

  static getPreviousMonthRange(dateStr: string): {
    startDate: string;
    endDate: string;
  } {
    const [yearStr, monthStr] = dateStr.split("-");
    const year = Number(yearStr);
    const month = Number(monthStr);

    const prevYear = month === 1 ? year - 1 : year;
    const prevMonth = month === 1 ? 12 : month - 1;
    const lastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

    const paddedMonth = String(prevMonth).padStart(2, "0");
    const paddedDay = String(lastDay).padStart(2, "0");

    return {
      startDate: `${prevYear}-${paddedMonth}-01`,
      endDate: `${prevYear}-${paddedMonth}-${paddedDay}`,
    };
  }

  get value(): string {
    return this.dateValue;
  }
}
