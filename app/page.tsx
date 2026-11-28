// ============================================================
// FILE: app/page.tsx  (HOME / UPLOAD PAGE)
// KAAM: User topic ya photo/PDF deta hai -> hum /api/generate ko
//       bhejte hain -> AI se questions aate hain -> save karke
//       settings page pe bhej dete hain.
// FLOW: [Upload] -> Settings -> Test -> Result
// ============================================================

"use client"; // Browser mein chalega (state + events chahiye)

import { useState } from "react";
import { useRouter } from "next/navigation"; // page badalne (navigation) ke liye

// Ek question ka shape (backend ke JSON schema se match karta hai)
type Question = {
  question: string;
  options: string[];
  correctIndex: number; // sahi option ka number (0-3)
  topic: string; // analysis ke liye tag
  explanation: string;
};

export default function Home() {
  // router se hum doosre page pe ja sakte hain (router.push)
  const router = useRouter();

  // ---------- STATE ----------
  const [mode, setMode] = useState<"topic" | "file">("topic");
  const [topic, setTopic] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [count, setCount] = useState(10); // kitne questions chahiye
  const [loading, setLoading] = useState(false); // AI kaam kar raha hai?
  const [error, setError] = useState(""); // error message
  const [questions, setQuestions] = useState<Question[]>([]); // AI ke questions

  // ---------- Generate button dabane par ----------
  async function handleGenerate() {
    setLoading(true); // button "Generating..." dikhayega
    setError(""); // purana error saaf
    setQuestions([]); // purane questions saaf

    try {
      // FormData: file + text ek saath bhejne ka tareeka
      const formData = new FormData();
      formData.append("count", String(count));
      if (mode === "topic") formData.append("topic", topic);
      else if (file) formData.append("file", file);

      // fetch: browser se server (humari API) ko request bhejna
      const res = await fetch("/api/generate", {
        method: "POST",
        body: formData,
      });
      const data = await res.json(); // jawab ko JSON mein padhna

      // res.ok false ho to server ne error diya; catch block pakdega
      if (!res.ok) throw new Error(data.error || "Something went wrong");

      setQuestions(data.questions);
      // localStorage mein save, taaki agle pages (settings/test) padh sakein
      localStorage.setItem("quiz", JSON.stringify(data.questions));
      router.push("/settings"); // settings page kholo
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      // success ho ya error, loading band karna zaroori hai
      setLoading(false);
    }
  }

  // ---------- UI ----------
  return (
    <main className="min-h-screen bg-gray-100 text-gray-900 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow p-6">
        <h1 className="text-2xl font-bold mb-1">AI Quiz Generator</h1>
        <p className="text-gray-500 mb-5">
          Upload questions or enter a topic to start a test.
        </p>

        {/* Toggle: Topic / Photo-PDF */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setMode("topic")}
            className={`flex-1 py-2 rounded-lg ${
              mode === "topic" ? "bg-blue-600 text-white" : "bg-gray-200"
            }`}
          >
            Topic
          </button>
          <button
            onClick={() => setMode("file")}
            className={`flex-1 py-2 rounded-lg ${
              mode === "file" ? "bg-blue-600 text-white" : "bg-gray-200"
            }`}
          >
            Photo / PDF
          </button>
        </div>

        {/* Conditional rendering: mode ke hisaab se input */}
        {mode === "topic" ? (
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Operating Systems, Deadlocks"
            className="w-full border rounded-lg p-3"
          />
        ) : (
          <input
            type="file"
            accept="image/*,application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full border rounded-lg p-3"
          />
        )}

        {/* Questions ki sankhya chunne ka dropdown */}
        <label className="block mt-4 text-sm text-gray-600">
          Number of questions
        </label>
        <select
          value={count}
          onChange={(e) => setCount(Number(e.target.value))}
          className="w-full border rounded-lg p-3 mt-1"
        >
          {[5, 10, 15, 20].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>

        {/* Generate button: input khaali ho ya loading ho to disabled */}
        <button
          onClick={handleGenerate}
          disabled={(mode === "topic" ? !topic : !file) || loading}
          className="w-full mt-5 bg-blue-600 text-white py-3 rounded-lg disabled:opacity-40"
        >
          {loading ? "Generating..." : "Generate Quiz"}
        </button>

        {/* Error ho to laal text dikhao */}
        {error && <p className="mt-3 text-red-600 text-sm">{error}</p>}
      </div>
    </main>
  );
}