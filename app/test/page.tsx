// ============================================================
// FILE: app/test/page.tsx  (URL: /test)
// KAAM: Asli test screen. Timer, question palette, mark for review,
//       next/previous, aur submit (ya time khatam hone par auto-submit).
// FLOW: Upload -> Settings -> [Test] -> Result
// ============================================================

"use client"; // timer, state, localStorage: sab browser mein chalta hai

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

// Ek question ka shape (backend ke JSON se match karta hai)
type Question = {
  question: string;
  options: string[];
  correctIndex: number;
  topic: string;
  explanation: string;
};

// Settings page se aayi hui settings ka shape
type Settings = {
  correctMarks: number;
  negativeMarks: number;
  minutes: number;
};

export default function TestPage() {
  const router = useRouter();

  // ---------- STATE ----------
  const [questions, setQuestions] = useState<Question[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [current, setCurrent] = useState(0); // abhi kaunsa question khula hai
  // answers[i] = i-th question ka chuna hua option number (ya null = skip)
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  // marked[i] = true ho to question "review ke liye mark" hai
  const [marked, setMarked] = useState<boolean[]>([]);
  const [timeLeft, setTimeLeft] = useState(0); // bacha hua time (seconds)
  const [ready, setReady] = useState(false); // data load ho gaya?

  // useRef: aisi value jo re-render nahi karati. Yahan double-submit
  // rokne aur total time yaad rakhne ke kaam aati hai.
  const submitted = useRef(false);
  const totalSeconds = useRef(0);

  // ---------- 1. Page khulte hi quiz + settings padhna ----------
  useEffect(() => {
    const q = localStorage.getItem("quiz");
    const s = localStorage.getItem("quizSettings");
    if (q && s) {
      const parsedQ: Question[] = JSON.parse(q);
      const parsedS: Settings = JSON.parse(s);
      setQuestions(parsedQ);
      setSettings(parsedS);
      // Shuru mein koi answer nahi (null), koi mark nahi (false)
      setAnswers(new Array(parsedQ.length).fill(null));
      setMarked(new Array(parsedQ.length).fill(false));
      setTimeLeft(parsedS.minutes * 60); // minutes ko seconds mein
      totalSeconds.current = parsedS.minutes * 60;
    }
    setReady(true);
  }, []);

  // ---------- 2. Timer: har 1 second pe time 1 kam ----------
  useEffect(() => {
    if (!ready || questions.length === 0) return;
    const id = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    // cleanup: page chhodte waqt timer band, warna memory leak hoga
    return () => clearInterval(id);
  }, [ready, questions.length]);

  // ---------- 3. Time 0 hote hi auto-submit ----------
  useEffect(() => {
    if (ready && questions.length > 0 && timeLeft <= 0) submitTest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, ready, questions.length]);

  // ---------- Submit: attempt save karke result page pe jao ----------
  function submitTest() {
    if (submitted.current) return; // pehle hi submit ho chuka to ruk jao
    submitted.current = true;
    const attempt = {
      answers,
      marked,
      // kitna time laga = total time - bacha hua time
      timeTakenSeconds: totalSeconds.current - Math.max(timeLeft, 0),
    };
    localStorage.setItem("quizAttempt", JSON.stringify(attempt));
    router.push("/result"); // result page agle step mein banayenge
  }

  // Button se submit: pehle user se confirm karwate hain
  function handleSubmitClick() {
    const unanswered = answers.filter((a) => a === null).length;
    const ok = window.confirm(
      unanswered > 0
        ? `${unanswered} question(s) unanswered. Submit anyway?`
        : "Submit the test?"
    );
    if (ok) submitTest();
  }

  // ---------- Helper functions ----------
  // Option chunna: answers array ki copy banake sirf current index badalna.
  // (React mein state ko seedha badalte nahi, nayi copy banate hain.)
  function selectOption(optionIndex: number) {
    setAnswers((prev) => {
      const copy = [...prev];
      copy[current] = optionIndex;
      return copy;
    });
  }

  function clearAnswer() {
    setAnswers((prev) => {
      const copy = [...prev];
      copy[current] = null;
      return copy;
    });
  }

  // Mark for review ko on/off (toggle) karna
  function toggleMark() {
    setMarked((prev) => {
      const copy = [...prev];
      copy[current] = !copy[current];
      return copy;
    });
  }

  // Seconds ko mm:ss format mein badalna (jaise 5:03)
  function formatTime(sec: number) {
    const s = Math.max(sec, 0);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r.toString().padStart(2, "0")}`;
  }

  // ---------- Guard screens ----------
  if (!ready) return null; // data load hone tak kuch nahi dikhao

  if (questions.length === 0 || !settings) {
    return (
      <main className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow p-6 text-center text-gray-900">
          <p className="mb-4">No test found. Please generate a quiz first.</p>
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

  const q = questions[current]; // abhi wala question

  // ---------- UI ----------
  return (
    <main className="min-h-screen bg-gray-100 text-gray-900 p-4">
      <div className="max-w-2xl mx-auto">
        {/* ----- Top bar: question number + timer ----- */}
        <div className="bg-white rounded-2xl shadow p-4 flex justify-between items-center mb-4">
          <span className="font-semibold">
            Question {current + 1} / {questions.length}
          </span>
          {/* Last 1 minute mein timer laal ho jaata hai */}
          <span
            className={`font-mono text-lg font-bold ${
              timeLeft <= 60 ? "text-red-600" : "text-gray-800"
            }`}
          >
            ⏱ {formatTime(timeLeft)}
          </span>
        </div>

        {/* ----- Question card ----- */}
        <div className="bg-white rounded-2xl shadow p-5 mb-4">
          <p className="font-medium mb-4">{q.question}</p>

          {/* Options: map() se har option ka button banta hai */}
          <div className="space-y-2">
            {q.options.map((opt, i) => (
              <button
                key={i}
                onClick={() => selectOption(i)}
                className={`w-full text-left border rounded-lg p-3 ${
                  answers[current] === i
                    ? "border-blue-600 bg-blue-50" // chuna hua option
                    : "border-gray-300 bg-white"
                }`}
              >
                {/* String.fromCharCode(65+i) = A, B, C, D */}
                <b>{String.fromCharCode(65 + i)}.</b> {opt}
              </button>
            ))}
          </div>

          {/* ----- Action buttons ----- */}
          <div className="flex flex-wrap gap-2 mt-5">
            <button
              onClick={() => setCurrent((c) => Math.max(c - 1, 0))}
              disabled={current === 0}
              className="px-4 py-2 rounded-lg bg-gray-200 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              onClick={() =>
                setCurrent((c) => Math.min(c + 1, questions.length - 1))
              }
              disabled={current === questions.length - 1}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white disabled:opacity-40"
            >
              Next
            </button>
            <button
              onClick={toggleMark}
              className={`px-4 py-2 rounded-lg ${
                marked[current]
                  ? "bg-purple-600 text-white"
                  : "bg-purple-100 text-purple-800"
              }`}
            >
              {marked[current] ? "Unmark" : "Mark for review"}
            </button>
            <button
              onClick={clearAnswer}
              className="px-4 py-2 rounded-lg bg-gray-100"
            >
              Clear
            </button>
          </div>
        </div>

        {/* ----- Question palette: sabhi questions ke number buttons ----- */}
        <div className="bg-white rounded-2xl shadow p-4 mb-4">
          <p className="text-sm text-gray-500 mb-2">
            Green = answered, Purple = marked, Grey = not answered
          </p>
          <div className="flex flex-wrap gap-2">
            {questions.map((_, i) => {
              // Rang ka order: marked > answered > default
              let color = "bg-gray-200";
              if (answers[i] !== null) color = "bg-green-500 text-white";
              if (marked[i]) color = "bg-purple-600 text-white";
              return (
                <button
                  key={i}
                  onClick={() => setCurrent(i)}
                  // ring-2 = abhi khule question pe neeli outline
                  className={`w-10 h-10 rounded-lg ${color} ${
                    i === current ? "ring-2 ring-blue-600" : ""
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>

        <button
          onClick={handleSubmitClick}
          className="w-full bg-red-600 text-white py-3 rounded-lg"
        >
          Submit Test
        </button>
      </div>
    </main>
  );
}