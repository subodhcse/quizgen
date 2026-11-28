// ============================================================
// FILE: app/api/generate/route.ts  (BACKEND API ENDPOINT)
// URL:  POST /api/generate
// KAAM: Frontend se topic YA photo/PDF lena, Gemini AI ko
//       bhejna, aur quiz ke questions JSON mein wapas dena.
// INTERVIEW NOTE: Next.js mein "route.ts" file ek backend API
// ban jaati hai. Yeh code SERVER pe chalta hai, browser mein nahi,
// isliye API key user ko kabhi dikhti nahi (secure).
// ============================================================

import { GoogleGenAI, Type } from "@google/genai";
import type { Part } from "@google/genai";
import { NextResponse } from "next/server";

// Model ka naam ek jagah rakha hai. Agar kabhi "model not found"
// error aaye to sirf yeh ek line badalni hogi.
const MODEL = "gemini-3.6-flash";

// Vercel pe function ko max 60 second tak chalne do (AI ko time lagta hai)
export const maxDuration = 60;

// POST function tab chalta hai jab frontend is URL pe POST request bheje.
export async function POST(req: Request) {
  try {
    // ---------- 1. Frontend ka data padhna ----------
    // FormData isliye use kiya kyunki hum file bhi bhej rahe hain
    // (normal JSON mein file nahi bhej sakte).
    const formData = await req.formData();
    const topic = (formData.get("topic") as string) || "";
    const file = formData.get("file") as File | null;
    const count = Number(formData.get("count")) || 10; // kitne questions

    // ---------- 2. API key check ----------
    // process.env se .env.local wali secret value milti hai.
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "API key missing" }, { status: 500 });
    }
    const ai = new GoogleGenAI({ apiKey });

    // ---------- 3. AI ko bhejne ke liye "parts" banana ----------
    // Part = message ka ek tukda (text ya file). AI ko hum
    // file + instruction dono bhejte hain.
    const parts: Part[] = [];

    if (file) {
      // CASE A: user ne photo/PDF di hai.
      // File ko bytes mein padhke base64 text mein badalte hain,
      // kyunki AI API ko file isi form mein chahiye.
      const buffer = Buffer.from(await file.arrayBuffer());
      parts.push({
        inlineData: { mimeType: file.type, data: buffer.toString("base64") },
      });
      parts.push({
        text: `This file contains exam questions. Extract every question and convert it into a multiple-choice quiz. Keep the original questions and options exactly as written. If a question has no options, create 4 sensible options. Mark the correct option index (0-3) and give a short explanation. Give each question a short topic tag. Return at most ${count} questions.`,
      });
    } else if (topic) {
      // CASE B: user ne sirf topic likha hai.
      // AI khud questions generate karega.
      parts.push({
        text: `Create ${count} multiple-choice questions on the topic: "${topic}". Each must have exactly 4 options, one correct option index (0-3), a short explanation, and a short topic tag. Make them exam-style and mixed difficulty.`,
      });
    } else {
      // Na topic, na file: galat request. 400 = Bad Request.
      return NextResponse.json(
        { error: "Send a topic or a file" },
        { status: 400 }
      );
    }

    // ---------- 4. Gemini ko call karna ----------
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: [{ role: "user", parts }],
      config: {
        // AI ko force karte hain ki sirf JSON de, extra text nahi.
        responseMimeType: "application/json",
        // Schema = JSON ka exact structure. Isse har baar same
        // format milta hai, aur frontend aasaani se use kar leta hai.
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctIndex: { type: Type.INTEGER }, // sahi option ka number
              topic: { type: Type.STRING }, // analysis ke liye tag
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

    // ---------- 5. Jawab frontend ko wapas dena ----------
    // response.text ek JSON string hai; JSON.parse se usse
    // JavaScript array mein badalte hain.
    const questions = JSON.parse(response.text ?? "[]");
    return NextResponse.json({ questions });
  } catch (err) {
    // Koi bhi error aaye to server crash nahi hoga; error message
    // wapas bhejte hain aur terminal mein print karte hain.
    console.error("Generate error:", err);
    return NextResponse.json(
      { error: "Failed to generate quiz" },
      { status: 500 }
    );
  }
}