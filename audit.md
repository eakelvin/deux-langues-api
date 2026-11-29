I'm building a personal French-practice app: Node, Express, Postgres on Neon, Drizzle, pg, Zod on the backend, Next.js on the frontend. Everything planned for the MVP should now be built. I need you to audit it and tell me honestly whether it's done and solid.

Rules for this audit:
- Read the actual code and run things. Don't assume something works because a file exists.
- Do NOT change any code during the audit. Report first. I'll tell you what to fix and in what order.
- Be direct. If something is broken, missing or fragile, say so. Don't soften it, and don't pad the report with praise.
- For each finding, say what you checked, what you found, how serious it is (blocks use / should fix / nice to have), and the smallest fix.
- Start by telling me in a few lines how you'll go about it, then wait for my go-ahead.

WHAT SHOULD EXIST

Core flows
1. Written: fetch a topic from the AI, I post a response, I get corrections back.
2. Reading and mimic: AI generates sample text, browser speech synthesis reads it, optional voice note.
3. Conversation: I post a voice note, it is transcribed, and the AI replies using the conversation history.

Streak
- Counts a day only when all 3 flows are done. No stored counter that gets incremented.
- One row per local date, with a unique constraint and a done flag per flow. Updates are idempotent.
- Streak is computed by counting consecutive complete days backward from today.
- Uses an IANA time zone name, and "today" is computed on the server.

Notes
- One unified mistakes table filled from all 3 flows: original, corrected, explanation, error category from a fixed list, flow, message id, word count, timestamp.
- Repeats are computed when reading, not stored as counters.

Review
- Spaced repetition with due dates, and every attempt stored as its own row.

Progress
- Computed from stored data: days practiced, mistakes per 100 words, share of repeated mistakes, items learned, items reviewed.

WHAT TO CHECK

1. Does each flow work end to end? Run each one and report what happens, including with bad input.
2. AI output: is every AI response validated with Zod before it is used or saved? What happens when the model returns malformed or empty JSON, or an unexpected category? Does it fail gracefully, with a retry or a clear error?
3. Voice: does transcription sit behind a small interface? What happens when audio is empty, too long, too large, or in the wrong format, or when the microphone permission is denied?
4. History: are sessions stored in Postgres, and is only the last N messages sent to the AI? Is there anything stored only in server memory?
5. Streak: try to break it. Complete the same flow twice, send duplicate requests, cross midnight, change time zone. Does the streak ever go up twice in one day or reset wrongly?
6. Notes: do mistakes from all three flows actually arrive in the same table with the same shape? Is anything from flows 2 and 3 missing?
7. Review: does a correct answer push the next review out and a wrong one bring it back? Can an item become due twice, or get lost?
8. Progress: do the numbers match the raw data? Check at least two by hand. Do they behave sensibly with zero data?
9. Database: are there unique constraints, foreign keys, indexes on the columns I filter by (dates, conversation id, due date), and migrations that apply cleanly to a fresh database?
10. Security and secrets: are API keys only in environment variables, never in the repo or the frontend? Is input validated on every route? Is CORS set correctly? Is there any rate limiting or cost cap on AI calls, so a bug or a loop can't run up a large bill?
11. Errors and logging: do failures return clear messages without leaking internals? Can I tell from the logs what went wrong?
12. Frontend: loading, empty and error states on every screen. Does the Today screen reflect the real state of the day's flows? Does it work on a phone-sized screen?
13. Tests: what is covered? At minimum I want tests on the streak logic, the Zod schemas for AI output, and the review scheduling.
14. Deployment readiness: environment variables documented, build passes, migrations run, and nothing depends on my local machine.

REPORT FORMAT

Give me:
1. A short verdict: ready to use, ready after fixes, or not ready, and why.
2. Findings in order of severity.
3. Anything in the plan that was never built, or built differently from the plan.
4. Your top 5 fixes in the order you'd do them.

in case of OPEN QUESTIONS (ask me, don't decide for me)
