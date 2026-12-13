import { ReadingDate } from "../../domain/value-objects/reading-date.vo";
import { READING_SLOTS } from "../../domain/value-objects/reading-slot.vo";
import { connectDatabase, pool } from "../../shared/config/db.config";
import { env } from "../../shared/config/env";
import { PgUserRepository } from "../repositories/pg-user.repository";
import { BcryptPasswordHasher } from "../services/bcrypt-password-hasher.service";
import { initDatabase } from "./init-database";

const DEMO_USER = {
  name: "Sweety Demo",
  email: "demo@sweety.app",
  password: "DemoPass123!",
};

function formatDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

async function seed(): Promise<void> {
  await connectDatabase();
  await initDatabase(pool);

  const userRepository = new PgUserRepository(pool);
  const passwordHasher = new BcryptPasswordHasher();

  let demoUser = await userRepository.findByEmail(DEMO_USER.email);
  if (!demoUser) {
    const hashedPassword = await passwordHasher.hash(DEMO_USER.password);
    demoUser = await userRepository.create({
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      password: hashedPassword,
      isVerified: true,
    });
  } else if (!demoUser.isVerified) {
    demoUser =
      (await userRepository.markEmailVerified(demoUser.id)) ?? demoUser;
  }

  const today = ReadingDate.todayInTimeZone(env.APP_TIMEZONE);
  const [yearStr, monthStr, dayStr] = today.split("-");
  const currentYear = Number(yearStr);
  const currentMonth = Number(monthStr);
  const currentDay = Number(dayStr);

  const prevRange = ReadingDate.getPreviousMonthRange(today);
  const [prevYearStr, prevMonthStr] = prevRange.startDate.split("-");
  const prevYear = Number(prevYearStr);
  const prevMonth = Number(prevMonthStr);

  const sampleValues = [96, 134, 128, 118];
  const entries: Array<{ date: string; slot: string; value: number }> = [];

  // Previous month sample readings (days 2, 7, 14, 21, 25)
  for (const [idx, day] of [2, 7, 14, 21, 25].entries()) {
    const date = formatDate(prevYear, prevMonth, day);
    for (const [slotIdx, slot] of READING_SLOTS.entries()) {
      entries.push({
        date,
        slot,
        value: sampleValues[slotIdx] + ((idx * 7 + slotIdx * 3) % 18) - 6,
      });
    }
  }

  // Current month-to-date sample readings up to yesterday (leave today partial)
  const daysInCurrentMonth = Math.max(1, currentDay - 1);
  const startDay = Math.max(1, daysInCurrentMonth - 4);
  for (let day = startDay; day <= daysInCurrentMonth; day += 1) {
    if (day === currentDay) continue;
    const date = formatDate(currentYear, currentMonth, day);
    for (const [slotIdx, slot] of READING_SLOTS.entries()) {
      entries.push({
        date,
        slot,
        value: sampleValues[slotIdx] + ((day * 5 + slotIdx * 4) % 15) - 5,
      });
    }
  }

  // Add 2 readings for today so user can test adding/editing slots immediately
  entries.push({ date: today, slot: "morning_fasting", value: 94 });
  entries.push({ date: today, slot: "after_breakfast", value: 132 });

  for (const entry of entries) {
    await pool.query(
      `
        INSERT INTO glucose_readings (user_id, reading_date, time_slot, glucose_value)
        VALUES ($1, $2::date, $3, $4)
        ON CONFLICT (user_id, reading_date, time_slot) DO NOTHING
      `,
      [demoUser.id, entry.date, entry.slot, entry.value],
    );
  }

  console.log("Seed completed successfully.");
  console.log(`Demo email: ${DEMO_USER.email}`);
  console.log(`Demo password: ${DEMO_USER.password}`);
  console.log(`Sample readings ensured: ${entries.length}`);
}

try {
  await seed();
} finally {
  await pool.end();
}
