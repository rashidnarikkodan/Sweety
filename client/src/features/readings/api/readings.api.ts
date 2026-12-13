import { httpClient } from "../../../shared/api/http-client";
import type { ApiResponse } from "../../../shared/types/api.types";
import type {
  CreateReadingPayload,
  GlucoseReading,
  UpdateReadingPayload,
} from "../types/reading.types";

interface ReadingsListData {
  readings: GlucoseReading[];
}

interface ReadingItemData {
  reading: GlucoseReading;
}

export async function fetchReadings(date?: string): Promise<GlucoseReading[]> {
  const response = await httpClient.get<ApiResponse<ReadingsListData>>(
    "/readings",
    {
      params: date ? { date } : undefined,
    },
  );
  return response.data.data.readings;
}

export async function createReading(
  payload: CreateReadingPayload,
): Promise<GlucoseReading> {
  const response = await httpClient.post<ApiResponse<ReadingItemData>>(
    "/readings",
    payload,
  );
  return response.data.data.reading;
}

export async function updateReading(
  id: string,
  payload: UpdateReadingPayload,
): Promise<GlucoseReading> {
  const response = await httpClient.patch<ApiResponse<ReadingItemData>>(
    `/readings/${id}`,
    payload,
  );
  return response.data.data.reading;
}

export async function deleteReading(id: string): Promise<void> {
  await httpClient.delete(`/readings/${id}`);
}
