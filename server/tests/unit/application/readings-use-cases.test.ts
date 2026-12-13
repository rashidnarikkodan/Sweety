import { describe, expect, it } from "vitest";
import { CreateReadingUseCase } from "../../../src/application/use-cases/readings/create-reading.use-case";
import { DeleteReadingUseCase } from "../../../src/application/use-cases/readings/delete-reading.use-case";
import { GetReadingByIdUseCase } from "../../../src/application/use-cases/readings/get-reading-by-id.use-case";
import { ListReadingsUseCase } from "../../../src/application/use-cases/readings/list-readings.use-case";
import { UpdateReadingUseCase } from "../../../src/application/use-cases/readings/update-reading.use-case";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../../src/domain/errors";
import { InMemoryReadingRepository } from "../../helpers/in-memory-reading.repository";

const TODAY = "2026-12-13";
const getToday = () => TODAY;

describe("Readings use cases", () => {
  it("creates, lists, updates, and deletes readings with validation and limits", async () => {
    const repo = new InMemoryReadingRepository();
    const createUseCase = new CreateReadingUseCase(repo, getToday);
    const listUseCase = new ListReadingsUseCase(repo);
    const getByIdUseCase = new GetReadingByIdUseCase(repo);
    const updateUseCase = new UpdateReadingUseCase(repo, getToday);
    const deleteUseCase = new DeleteReadingUseCase(repo);

    const created = await createUseCase.execute({
      userId: "user-1",
      readingDate: TODAY,
      slot: "morning_fasting",
      value: 95,
    });

    expect(created.value).toBe(95);

    await expect(
      createUseCase.execute({
        userId: "user-1",
        readingDate: TODAY,
        slot: "morning_fasting",
        value: 100,
      }),
    ).rejects.toThrow(ConflictError);

    await createUseCase.execute({
      userId: "user-1",
      readingDate: TODAY,
      slot: "after_breakfast",
      value: 130,
    });
    await createUseCase.execute({
      userId: "user-1",
      readingDate: TODAY,
      slot: "after_lunch",
      value: 125,
    });
    await createUseCase.execute({
      userId: "user-1",
      readingDate: TODAY,
      slot: "after_dinner",
      value: 118,
    });

    const list = await listUseCase.execute({ userId: "user-1", date: TODAY });
    expect(list).toHaveLength(4);

    // Ownership checks
    await expect(getByIdUseCase.execute(created.id, "user-2")).rejects.toThrow(
      ForbiddenError,
    );
    await expect(
      updateUseCase.execute({
        readingId: created.id,
        userId: "user-2",
        value: 105,
      }),
    ).rejects.toThrow(ForbiddenError);
    await expect(deleteUseCase.execute(created.id, "user-2")).rejects.toThrow(
      ForbiddenError,
    );

    // Update valid
    const updated = await updateUseCase.execute({
      readingId: created.id,
      userId: "user-1",
      value: 102,
    });
    expect(updated.value).toBe(102);

    // Delete frees slot
    await deleteUseCase.execute(created.id, "user-1");
    await expect(getByIdUseCase.execute(created.id, "user-1")).rejects.toThrow(
      NotFoundError,
    );

    const recreated = await createUseCase.execute({
      userId: "user-1",
      readingDate: TODAY,
      slot: "morning_fasting",
      value: 99,
    });
    expect(recreated.value).toBe(99);
  });

  it("rejects future dates", async () => {
    const repo = new InMemoryReadingRepository();
    const createUseCase = new CreateReadingUseCase(repo, getToday);

    await expect(
      createUseCase.execute({
        userId: "user-1",
        readingDate: "2026-12-14",
        slot: "morning_fasting",
        value: 95,
      }),
    ).rejects.toThrow(BadRequestError);
  });
});
