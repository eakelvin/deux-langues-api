import { and, eq } from "drizzle-orm";
import { requestMimicMistakes } from "../ai/mistakes.js";
import { AiParseError } from "../ai/request.js";
import { requestPassage } from "../ai/mimic.js";
import { db } from "../db/index.js";
import { exercises } from "../db/schema.js";
import { notesService } from "./notes.service.js";
import { streakService } from "./streak.service.js";
import { transcriber } from "./transcription/index.js";
import { HttpError } from "../utils/http-error.js";

async function findMimic(userId: string, id: string) {
  const [exercise] = await db
    .select()
    .from(exercises)
    .where(and(eq(exercises.id, id), eq(exercises.userId, userId), eq(exercises.flow, "mimic")));
  if (!exercise) {
    throw new HttpError(404, "Exercise not found");
  }
  return exercise;
}

export const mimicService = {
  async create(userId: string) {
    let passage: string;
    try {
      const result = await requestPassage();
      passage = result.passage;
    } catch (error) {
      if (error instanceof AiParseError) {
        throw new HttpError(502, "The passage could not be read.");
      }
      throw error;
    }

    const [exercise] = await db
      .insert(exercises)
      .values({ userId, flow: "mimic", prompt: passage })
      .returning();
    return exercise;
  },

  get(userId: string, id: string) {
    return findMimic(userId, id);
  },

  async record(userId: string, id: string, transcript: string) {
    const exercise = await findMimic(userId, id);
    if (exercise.response !== null) return exercise;

    const transcription = await transcriber.transcribe({
      provider: "browser",
      transcript,
    });
    const [updated] = await db
      .update(exercises)
      .set({ response: transcription.text, updatedAt: new Date() })
      .where(eq(exercises.id, id))
      .returning();
    await streakService.mark(userId, "mimic");
    try {
      const compared = await requestMimicMistakes(updated.prompt, transcription.text);
      await notesService.record({
        userId,
        flow: "mimic",
        sourceId: id,
        responseText: transcription.text,
        mistakes: compared.mistakes,
      });
    } catch (error) {
      if (error instanceof AiParseError) {
        console.error(error);
        throw new HttpError(502, "The comparison could not be read. Your transcript was saved.");
      }
      throw error;
    }
    return updated;
  },
};
