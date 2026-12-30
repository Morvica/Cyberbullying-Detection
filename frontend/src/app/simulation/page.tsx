
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Activity,
  AlertTriangle,
  PlayCircle,
  ShieldCheck,
  BarChart3,
} from "lucide-react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

type Batch = {
  batch_id: number;
  total_records: number;
  first_order: number | null;
  last_order: number | null;
};

type RecordItem = {
  tweet_id: string | number | null;
  tweet_text: string | null;
  actual_category: string | null;
  predicted_category: string | null;
  prediction_confidence: number | string | null;
  toxicity_percent: number | string | null;
  severity_band: string | null;
  sentiment: string | null;
  simulation_order: number | null;
  simulation_batch: number;
};

const CHART_COLORS = [
  "#6366f1",
  "#ef4444",
  "#f59e0b",
  "#10b981",
  "#8b5cf6",
  "#06b6d4",
  "#ec4899",
  "#64748b",
];

export default function SimulationPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatch, setSelectedBatch] = useState("");
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState("1000");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPlayback = useCallback(() => {
    setPlaying(false);

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Load available simulation batches.
  useEffect(() => {
    let cancelled = false;

    async function loadBatches() {
      try {
        const response = await fetch(
          `${API_URL}/api/simulation/batches`
        );

        if (!response.ok) {
          throw new Error("Could not load batches.");
        }

        const result = await response.json();

        if (!cancelled) {
          const items: Batch[] = result.batches ?? [];
          setBatches(items);

          if (items.length > 0) {
            setSelectedBatch(String(items[0].batch_id));
          } else {
            setLoading(false);
          }
        }
      } catch {
        if (!cancelled) {
          setError(
            "Unable to load batches. Check that the FastAPI server is running."
          );
          setLoading(false);
        }
      }
    }

    void loadBatches();

    return () => {
      cancelled = true;
    };
  }, []);

  // Load the records belonging to the selected batch.
  useEffect(() => {
    if (!selectedBatch) return;

    let cancelled = false;

    stopPlayback();
    setLoading(true);
    setError("");
    setRecords([]);
    setIndex(0);

    async function loadRecords() {
      try {
        const response = await fetch(
          `${API_URL}/api/simulation/batches/${encodeURIComponent(
            selectedBatch
          )}`
        );

        if (!response.ok) {
          throw new Error("Could not load this batch.");
        }

        const result = await response.json();

        if (!cancelled) {
          setRecords(result.records ?? []);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load records for this batch.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadRecords();

    return () => {
      cancelled = true;
    };
  }, [selectedBatch, stopPlayback]);

  // Advance the simulation at the selected playback speed.
  useEffect(() => {
    if (!playing || records.length === 0) return;

    timerRef.current = setInterval(() => {
      setIndex((previousIndex) => {
        if (previousIndex >= records.length - 1) {
          setPlaying(false);
          return previousIndex;
        }

        return previousIndex + 1;
      });
    }, Number(speed));

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [playing, speed, records.length]);

  // Stop the timer when the component is removed.
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const current = records[index];

  // Number of records reached so far, including the current record.
  const completed = records.length > 0 ? index + 1 : 0;

  const progress = records.length
    ? (completed / records.length) * 100
    : 0;

  const confidence = Number(
    current?.prediction_confidence ?? 0
  );

  const toxicity = Number(current?.toxicity_percent ?? 0);

  // Only include records reached during playback.
  const processedRecords = records.slice(0, completed);

  // Build the cumulative predicted-category activity chart.
  const categoryTotals: Record<string, number> = {};

  const categoryTrend = processedRecords.map((record, i) => {
    const category = record.predicted_category || "Unknown";

    categoryTotals[category] =
      (categoryTotals[category] || 0) + 1;

    return {
      record: i + 1,
      ...categoryTotals,
    };
  });

  // Data for the category distribution donut chart.
  const categoryCounts = Object.entries(categoryTotals).map(
    ([category, count]) => ({
      category,
      count,
    })
  );

  // Build severity counts from processed records.
  const severityTotals: Record<string, number> = {};

  processedRecords.forEach((record) => {
    const severity = record.severity_band || "Unknown";

    severityTotals[severity] =
      (severityTotals[severity] || 0) + 1;
  });

  const severityCounts = Object.entries(severityTotals).map(
    ([severity, count]) => ({
      severity,
      count,
    })
  );

  // Build the toxicity trend chart.
  const toxicityTrend = processedRecords.map((record, i) => ({
    record: i + 1,
    toxicity: Number(record.toxicity_percent ?? 0),
  }));

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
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
      <div className="mx-auto mt-[10px] max-w-7xl">
        {/* Page heading */}
        <header className="mt-7">
          <div className="flex items-center gap-2 text-indigo-600">
            <Activity size={22} />
            <span className="text-sm font-semibold">
              Dataset replay
            </span>
          </div>

          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
            Simulation Monitor
          </h1>

          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-500">
            Replay stored cyberbullying analytics records and observe
            how category counts, toxicity trends, and severity
            distributions change as the simulation progresses.
            This is a dataset replay, not a live social media feed.
          </p>
        </header>

        {/* Batch selection and playback controls */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <label
            htmlFor="batch"
            className="block text-sm font-semibold"
          >
            Select simulation batch
          </label>

          <select
            id="batch"
            value={selectedBatch}
            onChange={(event) =>
              setSelectedBatch(event.target.value)
            }
            disabled={loading || batches.length === 0}
            className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-3 sm:max-w-sm"
          >
            {batches.length === 0 && (
              <option value="">No batches available</option>
            )}

            {batches.map((batch) => (
              <option
                key={batch.batch_id}
                value={String(batch.batch_id)}
              >
                Batch {batch.batch_id} — {batch.total_records} records
              </option>
            ))}
          </select>

          {/* Summary cards */}
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">
                Batch records
              </p>
              <p className="mt-2 text-2xl font-bold">
                {records.length.toLocaleString("en-IN")}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">
                Current record
              </p>
              <p className="mt-2 text-2xl font-bold">
                {completed.toLocaleString("en-IN")}
                <span className="text-base font-medium text-slate-400">
                  {" "}/ {records.length}
                </span>
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">
                Playback status
              </p>
              <p className="mt-2 text-2xl font-bold">
                {loading
                  ? "Loading"
                  : playing
                    ? "Playing"
                    : records.length > 0 &&
                        completed === records.length
                      ? "Completed"
                      : "Paused"}
              </p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mt-6">
            <div className="mb-2 flex justify-between text-xs text-slate-500">
              <span>Replay progress</span>
              <span>{progress.toFixed(0)}%</span>
            </div>

            <div
              className="h-3 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Playback buttons */}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                if (records.length === 0) return;

                if (index >= records.length - 1) {
                  setIndex(0);
                }

                setPlaying(true);
              }}
              disabled={loading || records.length === 0 || playing}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Play size={17} />
              Play
            </button>

            <button
              onClick={stopPlayback}
              disabled={!playing}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold disabled:opacity-50"
            >
              <Pause size={17} />
              Pause
            </button>

            <button
              onClick={() => {
                stopPlayback();
                setIndex(0);
              }}
              disabled={records.length === 0}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold disabled:opacity-50"
            >
              <RotateCcw size={17} />
              Restart
            </button>

            <button
              onClick={() => {
                stopPlayback();
                setIndex((value) => Math.max(0, value - 1));
              }}
              disabled={index === 0 || records.length === 0}
              aria-label="Previous record"
              className="rounded-xl border border-slate-300 p-3 disabled:opacity-50"
            >
              <SkipBack size={17} />
            </button>

            <button
              onClick={() => {
                stopPlayback();
                setIndex((value) =>
                  Math.min(records.length - 1, value + 1)
                );
              }}
              disabled={
                index >= records.length - 1 ||
                records.length === 0
              }
              aria-label="Next record"
              className="rounded-xl border border-slate-300 p-3 disabled:opacity-50"
            >
              <SkipForward size={17} />
            </button>

            <label className="ml-auto flex items-center gap-2 text-sm text-slate-600">
              Speed
              <select
                value={speed}
                onChange={(event) => setSpeed(event.target.value)}
                className="rounded-lg border border-slate-300 bg-white p-2"
              >
                <option value="2000">Slow</option>
                <option value="1000">Normal</option>
                <option value="400">Fast</option>
              </select>
            </label>
          </div>
        </section>

        {/* Error message */}
        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertTriangle className="mr-2 inline" size={18} />
            {error}
          </div>
        )}

        {/* Empty batch message */}
        {!loading && !error && records.length === 0 && (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-900">
            No records were found in this batch. Check the simulation
            batch values in PostgreSQL.
          </div>
        )}

        {/* Charts */}
        {!loading && !error && processedRecords.length > 0 && (
          <section className="mt-6 space-y-6">
            <div className="flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                {playing && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex h-3 w-3 rounded-full ${
                    playing ? "bg-emerald-500" : "bg-slate-400"
                  }`}
                />
              </span>

              <div>
                <h2 className="text-xl font-bold">
                  Simulation Analytics
                </h2>
                <p className="text-sm text-slate-500">
                  Showing {completed} of {records.length} processed
                  records
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* 1. Cumulative activity line chart */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold">
                  Cyberbullying Activity
                </h3>
                <p className="mb-4 mt-1 text-sm text-slate-500">
                  Cumulative messages by predicted category
                </p>

                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={categoryTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                        <XAxis
                        dataKey="record"
                        tick={{ fontSize: 11 }}
                        label={{
                            value: "Processed record",
                            position: "insideBottom",
                            offset: -5,
                            dy: 5,
                        }}
                        />

                        <YAxis allowDecimals={false} />
                        <Tooltip />

                        <Legend
                        verticalAlign="bottom"
                        wrapperStyle={{
                            paddingTop: "20px",
                            lineHeight: "24px",
                        }}
                        />


                      {Object.keys(categoryTotals).map(
                        (category, i) => (
                          <Line
                            key={category}
                            type="monotone"
                            dataKey={category}
                            name={category}
                            stroke={
                              CHART_COLORS[
                                i % CHART_COLORS.length
                              ]
                            }
                            strokeWidth={2}
                            dot={false}
                            connectNulls
                            isAnimationActive={false}
                          />
                        )
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 2. Category distribution donut chart */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold">
                  Predicted Category Distribution
                </h3>
                <p className="mb-4 mt-1 text-sm text-slate-500">
                  Share of processed messages
                </p>

                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryCounts}
                        dataKey="count"
                        nameKey="category"
                        cx="50%"
                        cy="45%"
                        outerRadius={85}
                        paddingAngle={2}
                        isAnimationActive={false}
                      >
                        {categoryCounts.map((item, i) => (
                          <Cell
                            key={item.category}
                            fill={
                              CHART_COLORS[
                                i % CHART_COLORS.length
                              ]
                            }
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 3. Toxicity trend line chart */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold">Toxicity Trend</h3>
                <p className="mb-4 mt-1 text-sm text-slate-500">
                  Stored toxicity percentage per processed record
                </p>

                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={toxicityTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis
                        dataKey="record"
                        tick={{ fontSize: 11 }}
                        label={{
                          value: "Processed record",
                          position: "insideBottom",
                          offset: -5,
                        }}
                      />
                      <YAxis domain={[0, 100]} />
                      <Tooltip
                        formatter={(value) => [
                          `${Number(value).toFixed(2)}%`,
                          "Toxicity",
                        ]}
                      />
                      <Line
                        type="monotone"
                        dataKey="toxicity"
                        name="Toxicity"
                        stroke="#ef4444"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 4. Severity distribution bar chart */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold">
                  Severity Distribution
                </h3>
                <p className="mb-4 mt-1 text-sm text-slate-500">
                  Processed messages grouped by severity band
                </p>

                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={severityCounts}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis
                        dataKey="severity"
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar
                        dataKey="count"
                        name="Messages"
                        fill="#6366f1"
                        radius={[5, 5, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Current record details */}
        {current && !loading && (
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <p className="text-sm font-semibold text-indigo-600">
              Record {completed} of {records.length}
              {" · "}Batch {current.simulation_batch}
              {" · "}Order {current.simulation_order ?? "N/A"}
            </p>

            <h2 className="mt-4 text-lg font-bold">
              Message text
            </h2>

            <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-sm leading-7">
              {current.tweet_text || "(No text available)"}
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-sm text-slate-500">
                  Actual category
                </p>
                <p className="mt-2 break-words font-semibold">
                  {current.actual_category || "Unknown"}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-sm text-slate-500">
                  Predicted category
                </p>
                <p className="mt-2 break-words font-semibold">
                  {current.predicted_category || "Unknown"}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-sm text-slate-500">
                  Stored prediction confidence
                </p>
                <p className="mt-2 text-2xl font-bold">
                  {(confidence * 100).toFixed(2)}%
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-sm text-slate-500">
                  Stored toxicity percentage
                </p>
                <p className="mt-2 text-2xl font-bold">
                  {toxicity.toFixed(2)}%
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-sm text-slate-500">
                  Severity band
                </p>
                <p className="mt-2 font-semibold">
                  {current.severity_band || "Unknown"}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-sm text-slate-500">
                  Sentiment
                </p>
                <p className="mt-2 font-semibold">
                  {current.sentiment || "Unknown"}
                </p>
              </div>
            </div>

            <p className="mt-5 text-xs leading-5 text-slate-500">
              Confidence and toxicity are read from the stored
              analytics dataset. The charts update as records are
              replayed; this page does not receive live social media
              posts or rerun the prediction model.
            </p>
          </section>
        )}
      </div>
      </div>
    </main>
  );
}
