// ============================================================
// FILE: app/result/page.tsx  (URL: /result)
// KAAM: Test ke baad score + analysis dikhana:
//       score, correct/wrong/skipped, accuracy, time, topic-wise
//       performance, aur har question ka review (explanation ke saath).
// FLOW: Upload -> Settings -> Test -> [Result]
// ============================================================

"use client"; // localStorage browser mein hi hota hai

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// ---------- Types (data ke shape) ----------
type Question = {
  question: string;
  options: string[];
  correctIndex: number;
  topic: string;
  explanation: string;
};

type Settings = {
  correctMarks: number;
  negativeMarks: number;
  minutes: number;
};

type Attempt = {
  answers: (number | null)[]; // har question ka chuna hua option (null = skip)
  marked: boolean[];
  timeTakenSeconds: number;
};

export default function ResultPage() {
  const router = useRouter();

  // ---------- STATE ----------
  const [questions, setQuestions] = useState<Question[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [ready, setReady] = useState(false);

  // ---------- Page khulte hi teeno cheezein padhna ----------
  useEffect(() => {
    const q = localStorage.getItem("quiz");
    const s = localStorage.getItem("quizSettings");
    const a = localStorage.getItem("quizAttempt");
    if (q && s && a) {
      setQuestions(JSON.parse(q));
      setSettings(JSON.parse(s));
      setAttempt(JSON.parse(a));
    }
    setReady(true);
  }, []);

  if (!ready) return null; // data load hone tak kuch nahi

  // Agar koi data nahi mila (seedha /result khola) to wapas bhejo
  if (!settings || !attempt || questions.length === 0) {
    return (
      <main className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow p-6 text-center text-gray-900">
          <p className="mb-4">No result found. Please take a test first.</p>
          <button
            onClick={() => router.push("/")}
            className="bg-blue-600 text-white px-5 py-2 rounded-lg"
          >
            Go Home
          </button>
        </div>
      </main>
    );
  }

  // ============================================================
  // SCORE CALCULATION (asli logic yahin hai, interview mein poochte hain)
  // ============================================================
  let correct = 0;
  let wrong = 0;
  let skipped = 0;

  // Topic-wise tally: { "Deadlock": { correct: 2, total: 3 }, ... }
  // Record<string, {...}> ka matlab: key string hai, value object hai.
  const topicStats: Record<string, { correct: number; total: number }> = {};

  questions.forEach((q, i) => {
    const chosen = attempt.answers[i]; // user ka jawab

    // Is question ke topic ka entry banao agar pehli baar dikha
    if (!topicStats[q.topic]) topicStats[q.topic] = { correct: 0, total: 0 };
    topicStats[q.topic].total += 1;

    if (chosen === null) {
      skipped += 1; // jawab nahi diya
    } else if (chosen === q.correctIndex) {
      correct += 1; // sahi jawab
      topicStats[q.topic].correct += 1;
    } else {
      wrong += 1; // galat jawab
    }
  });

  // Final score = (sahi x marks) - (galat x negative marks)
  const score = correct * settings.correctMarks - wrong * settings.negativeMarks;
  const maxScore = questions.length * settings.correctMarks;
  const attempted = correct + wrong;
  // Accuracy = sahi / attempted (0 se divide na ho, isliye check)
  const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;

  // Seconds ko "mm:ss" mein badalna
  const mins = Math.floor(attempt.timeTakenSeconds / 60);
  const secs = attempt.timeTakenSeconds % 60;
  const timeText = `${mins}m ${secs}s`;

  // ---------- UI ----------
  return (
    <main className="min-h-screen bg-gray-100 text-gray-900 p-4">
      <div className="max-w-2xl mx-auto space-y-4">
        {/* ----- Score card ----- */}
        <div className="bg-white rounded-2xl shadow p-6 text-center">
          <p className="text-gray-500">Your Score</p>
          {/* toFixed(2) = 2 decimal tak (negative marking se decimals aa sakte hain);
              Number() se 5.00 ko 5 bana dete hain */}
          <p className="text-5xl font-bold mt-1">
            {Number(score.toFixed(2))}
            <span className="text-2xl text-gray-400"> / {maxScore}</span>
          </p>
        </div>

        {/* ----- Stats grid: 4 chhote boxes ----- */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-green-100 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-green-700">{correct}</p>
            <p className="text-sm">Correct</p>
          </div>
          <div className="bg-red-100 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-red-700">{wrong}</p>
            <p className="text-sm">Wrong</p>
          </div>
          <div className="bg-gray-200 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold">{skipped}</p>
            <p className="text-sm">Skipped</p>
          </div>
          <div className="bg-blue-100 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-blue-700">{accuracy}%</p>
            <p className="text-sm">Accuracy</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow p-4 text-sm flex justify-between">
          <span>Time taken: <b>{timeText}</b></span>
          <span>
            Negative marking:{" "}
            <b>{settings.negativeMarks > 0 ? `-${settings.negativeMarks}` : "Off"}</b>
          </span>
        </div>

        {/* ----- Topic-wise analysis (progress bars) ----- */}
        <div className="bg-white rounded-2xl shadow p-5">
          <h2 className="font-bold mb-3">Topic-wise Analysis</h2>
          {/* Object.entries se { topic: stats } ko [topic, stats] list banate hain */}
          {Object.entries(topicStats).map(([topic, st]) => {
            const pct = Math.round((st.correct / st.total) * 100);
            return (
              <div key={topic} className="mb-3">
                <div className="flex justify-between text-sm mb-1">
                  <span>{topic}</span>
                  <span>
                    {st.correct}/{st.total} ({pct}%)
                  </span>
                </div>
                {/* Bar: bahar grey, andar rangeen (width = percent) */}
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      pct >= 70
                        ? "bg-green-500"
                        : pct >= 40
                        ? "bg-yellow-500"
                        : "bg-red-500"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* ----- Question-by-question review ----- */}
        <div className="bg-white rounded-2xl shadow p-5">
          <h2 className="font-bold mb-3">Review Answers</h2>
          {questions.map((q, i) => {
            const chosen = attempt.answers[i];
            return (
              <div key={i} className="border-t py-4">
                <p className="font-medium mb-2">
                  {i + 1}. {q.question}
                </p>
                <div className="space-y-1">
                  {q.options.map((opt, j) => {
                    // Rang: sahi option hamesha hara, galat chuna hua laal
                    let style = "border-gray-200";
                    if (j === q.correctIndex) style = "border-green-500 bg-green-50";
                    else if (j === chosen) style = "border-red-500 bg-red-50";
                    return (
                      <div
                        key={j}
                        className={`border rounded-lg p-2 text-sm ${style}`}
                      >
                        <b>{String.fromCharCode(65 + j)}.</b> {opt}
                        {j === chosen && (
                          <span className="ml-2 text-xs text-gray-500">
                            (your answer)
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
                {chosen === null && (
                  <p className="text-sm text-gray-500 mt-1">Skipped</p>
                )}
                <p className="text-sm text-gray-600 mt-2">
                  <b>Explanation:</b> {q.explanation}
                </p>
              </div>
            );
          })}
        </div>

        <button
          onClick={() => router.push("/")}
          className="w-full bg-blue-600 text-white py-3 rounded-lg"
        >
          Take Another Test
        </button>
      </div>
    </main>
  );
}