
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  LoaderCircle,
  RotateCcw,
  PlayCircle,
  Activity,
  BarChart3
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

type Prediction = {
  predicted_category: string;
  confidence: number;
  all_probabilities: Record<string, number>;
  model_version: string;
};

export default function DetectPage() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<Prediction | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function analyzeText() {
    if (!text.trim()) {
      setError("Please enter a message to analyze.");
      setResult(null);
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(`${API_URL}/api/predict`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: text.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Prediction failed. Please try again."
        );
      }

      setResult(data as Prediction);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the prediction API."
      );
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setText("");
    setResult(null);
    setError("");
  }

  const probabilities = result
    ? Object.entries(result.all_probabilities).sort(
        (a, b) => b[1] - a[1]
      )
    : [];

  return (
    <main className="min-h-screen bg-slate-50  text-slate-900 ">
          <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-6 md:flex">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-600 p-2 text-white">
              <ShieldCheck size={24} />
            </div>
            <div>
              <h1 className="font-bold">CyberSafe</h1>
              <p className="text-xs text-slate-500">Detection platform</p>
            </div>
          </div>

          <p className="mb-3 mt-10 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>


          <nav className="mt-10 space-y-2">
            <Link 
            href="/"
              className="flex items-center gap-3 rounded-xl bg-indigo-50 px-4 py-3 font-medium text-indigo-700"
            >
              <BarChart3 size={19} />
              Overview
            </Link>

            <Link
              href="/detect"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-slate-600 hover:bg-slate-50"
            >
              <ShieldCheck size={19} />
              Detection
            </Link>

            <Link
              href="/analytics"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-slate-600 hover:bg-slate-50"
            >
              <Activity size={19} />
              Analytics
            </Link>

            <Link
              href="/simulation"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-slate-600 hover:bg-slate-50"
            >
              <PlayCircle size={19} />
              Simulation
            </Link>
          </nav>


          {/* <div className="mt-auto rounded-xl bg-slate-50 p-4">
            <p className="text-sm font-semibold">Project status</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              PostgreSQL analytics connected through FastAPI.
            </p>
          </div> */}
        </aside>

      <div className="mx-auto mt-[100px] max-w-4xl">
        <header className="mb-8">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white">
            <ShieldCheck size={30} />
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Detect Cyberbullying
          </h1>

          <p className="mt-3 max-w-2xl leading-7 text-slate-600">
            Enter a message to analyze it using your trained DistilBERT
            text classifier. Review the predicted category and the
            model's probability scores.
          </p>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <label
            htmlFor="message"
            className="block text-sm font-semibold"
          >
            Message to analyze
          </label>

          <textarea
            id="message"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Type or paste a message here..."
            maxLength={10000}
            rows={7}
            className="mt-3 w-full resize-y rounded-xl border border-slate-300 p-4 text-sm leading-6 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />

          <div className="mt-2 flex items-center justify-between gap-3 text-xs text-slate-500">
            <span>Enter the message you want to classify.</span>
            <span>{text.length.toLocaleString()} / 10,000</span>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={analyzeText}
              disabled={loading || !text.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <ShieldCheck size={18} />
                  Analyze Text
                </>
              )}
            </button>

            <button
              onClick={resetForm}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RotateCcw size={17} />
              Clear
            </button>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="mt-6 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800"
          >
            <AlertTriangle className="mt-0.5 shrink-0" size={20} />
            <div>
              <p className="font-semibold">Unable to analyze the message</p>
              <p className="mt-1 text-sm">{error}</p>
            </div>
          </div>
        )}

        {result && (
          <section
            aria-live="polite"
            className="mt-8 space-y-6"
          >
            <div className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm sm:p-7">
              <div className="flex items-center gap-2 text-sm font-medium text-indigo-700">
                <CheckCircle2 size={19} />
                Analysis complete
              </div>

              <p className="mt-5 text-sm text-slate-500">
                Predicted category
              </p>

              <h2 className="mt-1 break-words text-3xl font-bold text-slate-900">
                {result.predicted_category}
              </h2>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-indigo-50 p-4">
                  <p className="text-sm text-indigo-700">
                    Model confidence
                  </p>
                  <p className="mt-2 text-3xl font-bold text-indigo-900">
                    {(result.confidence * 100).toFixed(2)}%
                  </p>
                  <p className="mt-2 text-xs leading-5 text-indigo-800">
                    Confidence is the model's score for its top prediction,
                    not a guarantee that the prediction is correct.
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Model version</p>
                  <p className="mt-2 break-words text-lg font-semibold">
                    {result.model_version}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Trained classifier used for this prediction
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
              <h3 className="text-lg font-bold">
                Category probability breakdown
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Compare the scores assigned to each category. Higher scores
                indicate categories the model considers more likely.
              </p>

              <div className="mt-6 space-y-5">
                {probabilities.map(([category, probability]) => {
                  const percentage = probability * 100;
                  const isTop =
                    category === result.predicted_category;

                  return (
                    <div key={category}>
                      <div className="mb-2 flex items-center justify-between gap-4">
                        <span className="break-words text-sm font-medium">
                          {category}
                          {isTop && (
                            <span className="ml-2 text-xs font-semibold text-indigo-600">
                              Top prediction
                            </span>
                          )}
                        </span>

                        <span className="shrink-0 text-sm font-semibold tabular-nums">
                          {percentage.toFixed(2)}%
                        </span>
                      </div>

                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isTop ? "bg-indigo-600" : "bg-slate-400"
                          }`}
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(100, percentage)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* <p className="rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900">
              <strong>Important:</strong> This is a machine-learning
              classification result, not a definitive judgment about a
              person or message. Review the message and context before
              taking action.
            </p> */}
          </section>
        )}
      </div>
      </div>
    </main>
  );
}
