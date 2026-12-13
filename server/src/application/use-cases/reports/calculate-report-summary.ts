import type { GlucoseReading } from "../../../domain/entities/glucose-reading.entity";

export interface ReportStatistics {
  highest: number | null;
  lowest: number | null;
  average: number | null;
  count: number;
}

/**
 * Computes highest, lowest, 1-decimal arithmetic average, and count.
 */
export function calculateReportStatistics(
  readings: GlucoseReading[],
): ReportStatistics {
  if (readings.length === 0) {
    return {
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    };
  }

  let highest = readings[0].value;
  let lowest = readings[0].value;
  let sum = 0;

  for (const reading of readings) {
    if (reading.value > highest) highest = reading.value;
    if (reading.value < lowest) lowest = reading.value;
    sum += reading.value;
  }

  const average = Math.round((sum / readings.length) * 10) / 10;

  return {
    highest,
    lowest,
    average,
    count: readings.length,
  };
}
