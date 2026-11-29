import { z } from "zod";
import { HttpError } from "../../utils/http-error.js";
import type { Transcriber } from "../../types/transcription.js";

const transcriptSchema = z.string().trim().min(1).max(8000);

export const browserTranscriber: Transcriber = {
  async transcribe(input) {
    const parsed = transcriptSchema.safeParse(input.transcript);
    if (!parsed.success) {
      const tooLong = parsed.error.issues.some((issue) => issue.code === "too_big");
      throw new HttpError(
        400,
        tooLong ? "Transcript must be at most 8000 characters" : "A transcript is required",
      );
    }
    return { provider: "browser", text: parsed.data };
  },
};
