import { createOcrHandler } from "./handler";

// Node runtime (the Gemini SDK); Mumbai region is set for the project.
export const runtime = "nodejs";
// Up to two models x three keys, each with its own timeout, inside a 24 s budget.
export const maxDuration = 30;

export const POST = createOcrHandler();
