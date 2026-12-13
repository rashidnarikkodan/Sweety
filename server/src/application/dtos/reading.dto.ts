import type { ReadingSlot } from "../../domain/value-objects/reading-slot.vo";

export interface CreateReadingDTO {
  userId: string;
  readingDate: string;
  slot: ReadingSlot;
  value: number;
}

export interface UpdateReadingDTO {
  readingId: string;
  userId: string;
  readingDate?: string;
  slot?: ReadingSlot;
  value?: number;
}

export interface ListReadingsDTO {
  userId: string;
  date?: string;
}

export interface ReadingResponseDTO {
  id: string;
  userId: string;
  readingDate: string;
  slot: ReadingSlot;
  value: number;
  createdAt: Date;
  updatedAt: Date;
}
