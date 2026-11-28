// ============================================================
// FILE: app/settings/page.tsx  (URL: /settings)
// KAAM: Quiz banne ke baad user marking scheme aur time chunta hai.
// FLOW: Upload -> [Settings] -> Test -> Result
// ============================================================

"use client"; // useState/useEffect/localStorage ke liye browser component

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function SettingsPage() {
  const router = useRouter();

  // ---------- STATE ----------
  const [total, setTotal] = useState(0); // quiz mein kitne questions hain
  const [correctMarks, setCorrectMarks] = useState(1); // sahi jawab ke marks
  const [negativeOn, setNegativeOn] = useState(false); // negative marking on/off
  const [negativeMarks, setNegativeMarks] = useState(0.25); // galat jawab pe kitna kategi
  const [minutes, setMinutes] = useState(10); // test ka time (minutes)

  // ---------- Page khulte hi quiz padhna ----------
  // useEffect page load hone ke baad ek baar chalta hai ([] ka matlab).
  // localStorage sirf browser mein hota hai, isliye hum use yahin padhte hain.
  useEffect(() => {
    const saved = localStorage.getItem("quiz");
    if (saved) {
      const questions = JSON.parse(saved); // text ko wapas array banana
      setTotal(questions.length);
      setMinutes(questions.length); // default: 1 minute per question
    }
  }, []);

  // ---------- Start Test dabane par ----------
  function handleStart() {
    // Saari settings ek object mein save karte hain
    const settings = {
      correctMarks,
      // negative off ho to 0, warna chuni hui value
      negativeMarks: negativeOn ? negativeMarks : 0,
      minutes,
    };
    localStorage.setItem("quizSettings", JSON.stringify(settings));
    router.push("/test"); // test page pe jao (agle step mein banayenge)
  }

  // Agar quiz hi nahi mila (seedha /settings khola), to wapas bhejo
  if (total === 0) {
    return (
      <main className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow p-6 text-center text-gray-900">
          <p className="mb-4">No quiz found. Please generate one first.</p>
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

  // Maximum marks = questions x marks per correct answer
  const maxMarks = total * correctMarks;

  return (
    <main className="min-h-screen bg-gray-100 text-gray-900 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow p-6">
        <h1 className="text-2xl font-bold mb-1">Test Settings</h1>
        <p className="text-gray-500 mb-5">{total} questions ready.</p>

        {/* ----- Sahi jawab ke marks ----- */}
        <label className="block text-sm text-gray-600">
          Marks per correct answer
        </label>
        <select
          value={correctMarks}
          onChange={(e) => setCorrectMarks(Number(e.target.value))}
          className="w-full border rounded-lg p-3 mt-1 mb-4"
        >
          {[1, 2, 4].map((m) => (
            <option key={m} value={m}>
              +{m}
            </option>
          ))}
        </select>

        {/* ----- Negative marking on/off (checkbox) ----- */}
        <label className="flex items-center gap-2 mb-2">
          <input
            type="checkbox"
            checked={negativeOn}
            onChange={(e) => setNegativeOn(e.target.checked)}
          />
          Enable negative marking
        </label>

        {/* Yeh dropdown sirf tab dikhega jab negative marking on ho */}
        {negativeOn && (
          <select
            value={negativeMarks}
            onChange={(e) => setNegativeMarks(Number(e.target.value))}
            className="w-full border rounded-lg p-3 mb-4"
          >
            {[0.25, 0.33, 0.5, 1].map((n) => (
              <option key={n} value={n}>
                -{n} per wrong answer
              </option>
            ))}
          </select>
        )}

        {/* ----- Time limit ----- */}
        <label className="block text-sm text-gray-600 mt-2">
          Time limit (minutes)
        </label>
        <input
          type="number"
          min={1}
          value={minutes}
          // Number() isliye ki input ki value text hoti hai
          onChange={(e) => setMinutes(Number(e.target.value))}
          className="w-full border rounded-lg p-3 mt-1"
        />

        {/* Summary: user ko pura scheme ek nazar mein dikhao */}
        <div className="mt-5 bg-gray-50 border rounded-lg p-3 text-sm">
          <p>Maximum marks: <b>{maxMarks}</b></p>
          <p>
            Negative marking:{" "}
            <b>{negativeOn ? `-${negativeMarks}` : "Off"}</b>
          </p>
          <p>Time: <b>{minutes} min</b></p>
        </div>

        <button
          onClick={handleStart}
          disabled={minutes < 1} // 0 ya negative time allow nahi
          className="w-full mt-5 bg-blue-600 text-white py-3 rounded-lg disabled:opacity-40"
        >
          Start Test
        </button>
      </div>
    </main>
  );
}