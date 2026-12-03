import { eq } from "drizzle-orm";
import { env } from "../../config/env.js";
import { db } from "../../db/index.js";
import {
  conversationSessions,
  conversationTurns,
  dailyProgress,
  exercises,
  mistakes,
  reviewAttempts,
} from "../../db/schema.js";
import { progressReport } from "./stats.js";
import { wordCount } from "../notes.service.js";
import { localDate } from "../../utils/streak.js";

function phraseKey(category: string, phrase: string): string {
  return `${category}\0${phrase.trim().toLocaleLowerCase("fr-FR")}`;
}

function dated(timeZone: string, value: Date): string {
  return localDate(timeZone, value);
}

export const progressService = {
  async get(userId: string) {
    const timeZone = env.timeZone;
    const today = localDate(timeZone);
    const [progressRows, mistakeRows, attemptRows, exerciseRows, turnRows] = await Promise.all([
      db.select().from(dailyProgress).where(eq(dailyProgress.userId, userId)),
      db.select().from(mistakes).where(eq(mistakes.userId, userId)),
      db
        .select({
          mistakeId: reviewAttempts.mistakeId,
          result: reviewAttempts.result,
          createdAt: reviewAttempts.createdAt,
        })
        .from(reviewAttempts)
        .innerJoin(mistakes, eq(reviewAttempts.mistakeId, mistakes.id))
        .where(eq(mistakes.userId, userId)),
      db.select().from(exercises).where(eq(exercises.userId, userId)),
      db
        .select({
          role: conversationTurns.role,
          content: conversationTurns.content,
          createdAt: conversationTurns.createdAt,
        })
        .from(conversationTurns)
        .innerJoin(
          conversationSessions,
          eq(conversationTurns.sessionId, conversationSessions.id),
        )
        .where(eq(conversationSessions.userId, userId)),
    ]);

    return progressReport({
      today,
      practicedDates: progressRows
        .filter((row) => row.written || row.mimic || row.conversation)
        .map((row) => row.date),
      mistakes: mistakeRows.map((row) => ({
        id: row.id,
        key: phraseKey(row.category, row.phrase),
        at: row.createdAt.getTime(),
        date: dated(timeZone, row.createdAt),
      })),
      attempts: attemptRows.map((row) => ({
        mistakeId: row.mistakeId,
        result: row.result,
        at: row.createdAt.getTime(),
        date: dated(timeZone, row.createdAt),
      })),
      responses: [
        ...exerciseRows
          .filter((row) => row.response)
          .map((row) => ({
            date: dated(timeZone, row.updatedAt),
            words: wordCount(row.response ?? ""),
          })),
        ...turnRows
          .filter((row) => row.role === "user")
          .map((row) => ({
            date: dated(timeZone, row.createdAt),
            words: wordCount(row.content),
          })),
      ].filter((row) => row.words > 0),
    });
  },
};
