
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowLeft,
  BarChart3,
  RefreshCw,
  Activity,
  MessageSquare,
  ShieldCheck,
  PlayCircle,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

type AnalyticsData = {
  summary: {
    total_records: number;
    average_toxicity: number | string | null;
    average_sentiment_polarity: number | string | null;
  };
  categories: {
    category: string;
    count: number;
    average_toxicity: number | string | null;
  }[];
  severity: {
    severity: string;
    count: number;
    average_toxicity: number | string | null;
  }[];
  sentiments: {
    sentiment: string;
    count: number;
  }[];
};

const colors = [
  "#4f46e5",
  "#0891b2",
  "#059669",
  "#d97706",
  "#dc2626",
  "#7c3aed",
];

function ChartCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
      <div className="mt-5 h-80">{children}</div>
    </section>
  );
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/analytics`);

      if (!response.ok) {
        throw new Error("Could not retrieve analytics.");
      }

      setData(await response.json());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the backend."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const total = Number(data?.summary.total_records ?? 0);
  const toxicity = Number(data?.summary.average_toxicity ?? 0);
  const polarity = Number(
    data?.summary.average_sentiment_polarity ?? 0
  );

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
      <div className="mx-auto mt-[20px] max-w-7xl">
        <header className="mt-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-indigo-600">
              {/* <BarChart3 size={22} />
              <span className="text-sm font-semibold">
                Data exploration
              </span> */}
            </div>
            <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
              Cyberbullying Analytics
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
              Explore dataset categories, severity bands, toxicity
              scores, and sentiment distributions.
            </p>
          </div>

          <button
            onClick={() => void loadData()}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </header>

        {loading && (
          <p className="mt-8 rounded-xl bg-white p-5">
            Loading analytics...
          </p>
        )}

        {error && (
          <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
            {error}
            <button
              onClick={() => void loadData()}
              className="ml-3 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {data && !loading && !error && (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <MessageSquare className="text-indigo-600" size={22} />
                <p className="mt-4 text-sm text-slate-500">
                  Total records
                </p>
                <p className="mt-1 text-3xl font-bold">
                  {total.toLocaleString("en-IN")}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <Activity className="text-amber-600" size={22} />
                <p className="mt-4 text-sm text-slate-500">
                  Average toxicity
                </p>
                <p className="mt-1 text-3xl font-bold">
                  {toxicity.toFixed(2)}%
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <BarChart3 className="text-emerald-600" size={22} />
                <p className="mt-4 text-sm text-slate-500">
                  Average sentiment polarity
                </p>
                <p className="mt-1 text-3xl font-bold">
                  {polarity.toFixed(3)}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Interpretation depends on your sentiment scoring method.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-2">
              <ChartCard
                title="Records by category"
                description="Counts grouped by actual dataset label"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.categories}
                    margin={{ top: 10, right: 10, left: 0, bottom: 35 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="category"
                      angle={-20}
                      textAnchor="end"
                      interval={0}
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      name="Records"
                      fill="#4f46e5"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard
                title="Severity distribution"
                description="Records grouped by stored severity band"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.severity}
                      dataKey="count"
                      nameKey="severity"
                      cx="50%"
                      cy="50%"
                      outerRadius={105}
                      label
                    >
                      {data.severity.map((item, index) => (
                        <Cell
                          key={item.severity}
                          fill={colors[index % colors.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard
                title="Sentiment distribution"
                description="Counts grouped by stored sentiment label"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.sentiments}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis dataKey="sentiment" />
                    <YAxis />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      name="Records"
                      fill="#0891b2"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard
                title="Average toxicity by category"
                description="Mean toxicity_percent for each actual label"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.categories}
                    margin={{ bottom: 35 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="category"
                      angle={-20}
                      textAnchor="end"
                      interval={0}
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis unit="%" />
                    <Tooltip />
                    <Bar
                      dataKey="average_toxicity"
                      name="Average toxicity (%)"
                      fill="#d97706"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>

            {/* <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900">
              <strong>Interpretation note:</strong> These charts summarize
              the stored dataset. Toxicity scores and severity bands are
              the values already present in your CSV; they are not newly
              calculated by DistilBERT for each message submitted on the
              detection page.
            </p> */}
          </>
        )}
      </div>
      </div>
    </main>
  );
}
