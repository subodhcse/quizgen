# AI Quiz Generator

An AI-powered web app that turns a **topic** or a **photo/PDF of questions** into a full timed mock test, with custom marking and detailed score analysis.

**Live demo:** https://quizgen-beige.vercel.app/

## Features

- **Two ways to create a quiz**
  - Enter a topic and the AI generates exam-style MCQs
  - Upload a photo or PDF of questions and they are converted into a quiz
- **Custom test settings:** marks per correct answer, optional negative marking (0.25, 0.33, 0.5, 1) and a time limit
- **Real test environment:** countdown timer, question palette (answered / marked / unanswered), mark for review, next/previous navigation and auto-submit when time ends
- **Result analysis:** score, correct / wrong / skipped counts, accuracy, time taken, topic-wise performance bars and a full answer review with explanations

## Tech Stack

| Area | Technology |
|---|---|
| Framework | Next.js (App Router), React |
| Language | TypeScript |
| Styling | Tailwind CSS |
| AI | Google Gemini API (`@google/genai`) with structured JSON output |
| Hosting | Vercel |

## How It Works

```
Upload (topic / photo / PDF)
        |
        v
POST /api/generate  --->  Gemini API  --->  quiz JSON
        |
        v
Settings (marking scheme + time)
        |
        v
Test page (timer, palette, review)
        |
        v
Result page (score + topic-wise analysis)
```

- The Gemini API key is used only in a server-side API route, so it is never exposed to the browser.
- The AI returns questions in a fixed JSON schema (question, options, correct answer, topic tag, explanation), so the UI can render and score them reliably.
- Quiz data, settings and attempts are stored in the browser (`localStorage`) in this version.

## Getting Started

### 1. Clone and install

```bash
git clone https://github.com/subodhcse/quizgen.git
cd quizgen
npm install
```

### 2. Add your API key

Create a `.env.local` file in the project root:

```
GEMINI_API_KEY=your_api_key_here
```

You can get a free key from [Google AI Studio](https://aistudio.google.com/).

### 3. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project Structure

```
app/
  api/generate/route.ts   # Backend: calls Gemini, returns quiz JSON
  page.tsx                # Upload page (topic / photo / PDF)
  settings/page.tsx       # Marking scheme + time limit
  test/page.tsx           # Timed test environment
  result/page.tsx         # Score and analysis
```

## Roadmap

- [ ] User login and saved test history (Supabase)
- [ ] Progress charts across multiple tests
- [ ] Export result as PDF
- [ ] Difficulty level selection

## Author

**Subodh Kumar**
B.Tech CSE (Data Science), Bihar Engineering University