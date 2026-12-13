import { useCallback, useEffect, useState } from "react";
import { extractApiErrorMessage } from "../../../shared/api/api-error";
import {
  createReading,
  deleteReading,
  fetchReadings,
  updateReading,
} from "../api/readings.api";
import type {
  CreateReadingPayload,
  GlucoseReading,
  UpdateReadingPayload,
} from "../types/reading.types";

export function useReadings(selectedDate: string) {
  const [dailyReadings, setDailyReadings] = useState<GlucoseReading[]>([]);
  const [historyReadings, setHistoryReadings] = useState<GlucoseReading[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReadings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [forDate, allHistory] = await Promise.all([
        fetchReadings(selectedDate),
        fetchReadings(),
      ]);
      setDailyReadings(forDate);
      setHistoryReadings(allHistory);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to load glucose readings."));
    } finally {
      setIsLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    let isMounted = true;

    const run = async () => {
      try {
        const [forDate, allHistory] = await Promise.all([
          fetchReadings(selectedDate),
          fetchReadings(),
        ]);
        if (isMounted) {
          setDailyReadings(forDate);
          setHistoryReadings(allHistory);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            extractApiErrorMessage(err, "Failed to load glucose readings."),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void run();

    return () => {
      isMounted = false;
    };
  }, [selectedDate]);

  const addReading = useCallback(
    async (payload: CreateReadingPayload) => {
      await createReading(payload);
      await loadReadings();
    },
    [loadReadings],
  );

  const editReading = useCallback(
    async (id: string, payload: UpdateReadingPayload) => {
      await updateReading(id, payload);
      await loadReadings();
    },
    [loadReadings],
  );

  const removeReading = useCallback(
    async (id: string) => {
      await deleteReading(id);
      await loadReadings();
    },
    [loadReadings],
  );

  return {
    dailyReadings,
    historyReadings,
    isLoading,
    error,
    reload: loadReadings,
    addReading,
    editReading,
    removeReading,
  };
}
