import type { Pool, PoolClient } from "pg";
import { GlucoseReading } from "../../domain/entities/glucose-reading.entity";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "../../domain/errors";
import type {
  CreateReadingInput,
  IReadingRepository,
  ListReadingsFilter,
  UpdateReadingInput,
} from "../../domain/interfaces/reading-repository.interface";
import {
  READING_SLOT_LABELS,
  type ReadingSlot,
} from "../../domain/value-objects/reading-slot.vo";

interface ReadingRow {
  id: string;
  user_id: string;
  reading_date: string;
  time_slot: ReadingSlot;
  glucose_value: number;
  created_at: Date;
  updated_at: Date;
}

const SLOT_ORDER_SQL = `
  CASE time_slot
    WHEN 'morning_fasting' THEN 1
    WHEN 'after_breakfast' THEN 2
    WHEN 'after_lunch' THEN 3
    ELSE 4
  END
`;

const SELECT_COLUMNS = `
  id,
  user_id,
  TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
  time_slot,
  glucose_value,
  created_at,
  updated_at
`;

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: string }).code === "23505";

/**
 * PostgreSQL implementation of IReadingRepository with advisory locks for daily limits.
 */
export class PgReadingRepository implements IReadingRepository {
  constructor(private readonly db: Pool) {}

  async findById(id: string): Promise<GlucoseReading | null> {
    const query = `
      SELECT ${SELECT_COLUMNS}
      FROM glucose_readings
      WHERE id = $1
      LIMIT 1
    `;
    const result = await this.db.query<ReadingRow>(query, [id]);
    const row = result.rows[0];
    return row ? this.toEntity(row) : null;
  }

  async findByUserId(
    userId: string,
    filter: ListReadingsFilter = {},
  ): Promise<GlucoseReading[]> {
    if (filter.date) {
      const query = `
        SELECT ${SELECT_COLUMNS}
        FROM glucose_readings
        WHERE user_id = $1 AND reading_date = $2::date
        ORDER BY ${SLOT_ORDER_SQL} ASC
      `;
      const result = await this.db.query<ReadingRow>(query, [
        userId,
        filter.date,
      ]);
      return result.rows.map((row) => this.toEntity(row));
    }

    const query = `
      SELECT ${SELECT_COLUMNS}
      FROM glucose_readings
      WHERE user_id = $1
      ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} ASC
    `;
    const result = await this.db.query<ReadingRow>(query, [userId]);
    return result.rows.map((row) => this.toEntity(row));
  }

  async findByUserAndDateRange(
    userId: string,
    startDate: string,
    endDate: string,
  ): Promise<GlucoseReading[]> {
    const query = `
      SELECT ${SELECT_COLUMNS}
      FROM glucose_readings
      WHERE user_id = $1
        AND reading_date >= $2::date
        AND reading_date <= $3::date
      ORDER BY reading_date ASC, ${SLOT_ORDER_SQL} ASC
    `;
    const result = await this.db.query<ReadingRow>(query, [
      userId,
      startDate,
      endDate,
    ]);
    return result.rows.map((row) => this.toEntity(row));
  }

  async createWithDailyLimitCheck(
    data: CreateReadingInput,
    maxPerDay: number,
  ): Promise<GlucoseReading> {
    const client = await this.db.connect();
    try {
      await client.query("BEGIN");
      await this.acquireUserDateLock(client, data.userId, data.readingDate);

      await this.assertSlotAndDailyLimit(
        client,
        data.userId,
        data.readingDate,
        data.slot,
        maxPerDay,
      );

      const insertQuery = `
        INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_value)
        VALUES ($1, $2::date, $3, $4)
        RETURNING ${SELECT_COLUMNS}
      `;
      const inserted = await client.query<ReadingRow>(insertQuery, [
        data.userId,
        data.readingDate,
        data.slot,
        data.value,
      ]);

      await client.query("COMMIT");
      return this.toEntity(inserted.rows[0]);
    } catch (error) {
      await client.query("ROLLBACK");
      if (isUniqueViolation(error)) {
        throw new ConflictError(
          `You already have a ${READING_SLOT_LABELS[data.slot]} reading for this date.`,
        );
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async updateWithDailyLimitCheck(
    id: string,
    userId: string,
    data: UpdateReadingInput,
    maxPerDay: number,
  ): Promise<GlucoseReading> {
    const client = await this.db.connect();
    try {
      await client.query("BEGIN");
      await this.acquireUserDateLock(client, userId, data.readingDate);

      await this.assertSlotAndDailyLimit(
        client,
        userId,
        data.readingDate,
        data.slot,
        maxPerDay,
        id,
      );

      const updateQuery = `
        UPDATE glucose_readings
        SET reading_date = $1::date,
            time_slot = $2,
            glucose_value = $3,
            updated_at = NOW()
        WHERE id = $4 AND user_id = $5
        RETURNING ${SELECT_COLUMNS}
      `;
      const updated = await client.query<ReadingRow>(updateQuery, [
        data.readingDate,
        data.slot,
        data.value,
        id,
        userId,
      ]);

      if (!updated.rows[0]) {
        throw new NotFoundError("Reading not found.");
      }

      await client.query("COMMIT");
      return this.toEntity(updated.rows[0]);
    } catch (error) {
      await client.query("ROLLBACK");
      if (isUniqueViolation(error)) {
        throw new ConflictError(
          `You already have a ${READING_SLOT_LABELS[data.slot]} reading for this date.`,
        );
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async delete(id: string): Promise<void> {
    await this.db.query("DELETE FROM glucose_readings WHERE id = $1", [id]);
  }

  private async acquireUserDateLock(
    client: PoolClient,
    userId: string,
    readingDate: string,
  ): Promise<void> {
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
      `${userId}:${readingDate}`,
    ]);
  }

  private async assertSlotAndDailyLimit(
    client: PoolClient,
    userId: string,
    readingDate: string,
    slot: ReadingSlot,
    maxPerDay: number,
    excludeId?: string,
  ): Promise<void> {
    const query = excludeId
      ? `
        SELECT id, time_slot
        FROM glucose_readings
        WHERE user_id = $1 AND reading_date = $2::date AND id <> $3
      `
      : `
        SELECT id, time_slot
        FROM glucose_readings
        WHERE user_id = $1 AND reading_date = $2::date
      `;

    const params = excludeId
      ? [userId, readingDate, excludeId]
      : [userId, readingDate];

    const result = await client.query<{ id: string; time_slot: ReadingSlot }>(
      query,
      params,
    );

    const hasDuplicateSlot = result.rows.some((row) => row.time_slot === slot);
    if (hasDuplicateSlot) {
      throw new ConflictError(
        `You already have a ${READING_SLOT_LABELS[slot]} reading for this date.`,
      );
    }

    if (result.rows.length >= maxPerDay) {
      throw new BadRequestError(
        `You can add only ${maxPerDay} readings per day.`,
      );
    }
  }

  private toEntity(row: ReadingRow): GlucoseReading {
    return new GlucoseReading({
      id: row.id,
      userId: row.user_id,
      readingDate: row.reading_date,
      slot: row.time_slot,
      value: Number(row.glucose_value),
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    });
  }
}
