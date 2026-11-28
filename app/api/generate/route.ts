// ============================================================
// FILE: app/api/generate/route.ts  (BACKEND API ENDPOINT)
// URL:  POST /api/generate
// KAAM: Topic ya photo/PDF lekar Gemini se quiz JSON banwana.
// NAYA: Agar Gemini busy ho (503) to retry karo, aur phir bhi na
//       chale to doosre model pe fallback karo.
// ============================================================

import { GoogleGenAI, Type } from "@google/genai";
import type { Part } from "@google/genai";
import { NextResponse } from "next/server";

// Models ki list: pehla main model, baaki backup (fallback).
// Koi model busy/unavailable ho to agla try hoga.
const MODELS = [
  "gemini-3.8-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
];

// Vercel pe function ko max 60 second tak chalne do
export const maxDuration = 60;

// Chhota helper: ms milliseconds ruko (retry ke beech gap ke liye)
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Sirf temporary errors pe retry karte hain:
// 503 = server busy, 429 = bahut requests, 500 = server error

function isRetryable(err: unknown) {
  const status = (err as { status?: number }).status;
  // Sirf 503/500 pe dobara koshish. 429 (din ki limit khatam) pe retry
  // bekaar hai, isliye seedha agle model pe jaate hain.
  return status === 503 || status === 500;
}

export async function POST(req: Request) {
  try {
    // ---------- 1. Frontend ka data padhna ----------
    const formData = await req.formData();
    const topic = (formData.get("topic") as string) || "";
    const file = formData.get("file") as File | null;
    const count = Number(formData.get("count")) || 10;

    // ---------- 2. API key check ----------
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "API key missing" }, { status: 500 });
    }
    const ai = new GoogleGenAI({ apiKey });

    // ---------- 3. AI ko bhejne ke liye parts banana ----------
    const parts: Part[] = [];

    if (file) {
      // CASE A: photo/PDF -> base64 mein badalke bhejna
      const buffer = Buffer.from(await file.arrayBuffer());
      parts.push({
        inlineData: { mimeType: file.type, data: buffer.toString("base64") },
      });
      parts.push({
        text: `This file contains exam questions. Extract every question and convert it into a multiple-choice quiz. Keep the original questions and options exactly as written. If a question has no options, create 4 sensible options. Mark the correct option index (0-3) and give a short explanation. Give each question a short topic tag. Return at most ${count} questions.`,
      });
    } else if (topic) {
      // CASE B: sirf topic -> AI khud questions banayega
      parts.push({
        text: `Create ${count} multiple-choice questions on the topic: "${topic}". Each must have exactly 4 options, one correct option index (0-3), a short explanation, and a short topic tag. Make them exam-style and mixed difficulty.`,
      });
    } else {
      return NextResponse.json(
        { error: "Send a topic or a file" },
        { status: 400 }
      );
    }

    // ---------- 4. Gemini call: retry + fallback ----------
    // Bahar ka loop: har model ke liye. Andar ka loop: har model pe 2 koshish.
    let lastError: unknown = null;

    for (const model of MODELS) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: [{ role: "user", parts }],
            config: {
              // Sirf JSON do, extra text nahi
              responseMimeType: "application/json",
              // Schema = JSON ka exact structure
              responseSchema: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    topic: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                  },
                  required: [
                    "question",
                    "options",
                    "correctIndex",
                    "topic",
                    "explanation",
                  ],
                },
              },
            },
          });

          // Kaam ho gaya: JSON ko array banao aur wapas bhejo
          const questions = JSON.parse(response.text ?? "[]");
          return NextResponse.json({ questions });
        } catch (err) {
          lastError = err;
          console.error(`Model ${model}, attempt ${attempt} failed:`, err);

          // Agar error temporary nahi hai (jaise 400/404), retry ka
          // faayda nahi; seedha agle model pe jao.
          if (!isRetryable(err)) break;

          // Temporary error: thoda ruko, phir dobara try karo
          if (attempt < 2) await sleep(1500);
        }
      }
    }

    // Saare models fail ho gaye
    console.error("All models failed:", lastError);
    return NextResponse.json(
      { error: "AI is busy right now. Please try again in a minute." },
      { status: 503 }
    );
  } catch (err) {
    console.error("Generate error:", err);
    return NextResponse.json(
      { error: "Failed to generate quiz" },
      { status: 500 }
    );
  }
}