"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FileUp,
  MapPin,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import { API_BASE_URL, api } from "@/lib/api";
import type { DashboardStats, SurveySummary } from "@/lib/types";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [surveys, setSurveys] = useState<SurveySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [s, list] = await Promise.all([api.dashboardStats(), api.listSurveys()]);
        setStats(s);
        setSurveys(list);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to connect to backend API.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Dashboard</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Upload question PDFs with Gemini AI, capture runtime GPS, and run field surveys one by one.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/questions"
            className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:border-zinc-400 hover:bg-zinc-50"
          >
            <FileUp className="h-4 w-4" />
            Upload PDF
          </Link>
          <Link
            href="/surveys/new"
            className="inline-flex items-center gap-2 rounded-full bg-[#0A0A0A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
          >
            <Plus className="h-4 w-4" />
            Create Survey
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error} — Make sure the FastAPI backend is reachable at{" "}
          <code className="font-mono font-semibold">{API_BASE_URL}</code>.
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-semibold tracking-wider uppercase">Active Surveys</span>
            <ClipboardList className="h-4 w-4" />
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-zinc-950">
            {loading ? "—" : stats?.active_surveys ?? 0}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {stats?.completed_surveys ?? 0} completed
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-semibold tracking-wider uppercase">Questions Bank</span>
            <Sparkles className="h-4 w-4" />
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-zinc-950">
            {loading ? "—" : stats?.total_questions ?? 0}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Across {stats?.age_groups_count ?? 5} age groups
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-semibold tracking-wider uppercase">Participants</span>
            <Users className="h-4 w-4" />
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-zinc-950">
            {loading ? "—" : stats?.completed_participants ?? 0}
            <span className="text-lg font-normal text-zinc-400">
              /{stats?.total_participants ?? 0}
            </span>
          </p>
          <p className="mt-1 text-xs text-zinc-500">Numbered OTP-01, OTP-02...</p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-semibold tracking-wider uppercase">Saved Answers</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-zinc-950">
            {loading ? "—" : stats?.total_responses ?? 0}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Stored in database</p>
        </div>
      </div>

      {/* Quick Workflow Guide */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link
          href="/questions"
          className="group rounded-2xl border border-zinc-200 bg-white p-5 transition-all hover:border-zinc-950"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-zinc-950 text-xs font-bold text-white">
            1
          </span>
          <h3 className="mt-3 font-semibold text-zinc-950">Upload Questions PDF</h3>
          <p className="mt-1 text-xs leading-relaxed text-zinc-500">
            Gemini Flash reads your PDF and automatically sorts questions into matching age groups.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-zinc-950 group-hover:underline">
            Open Questions Builder <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          href="/surveys/new"
          className="group rounded-2xl border border-zinc-200 bg-white p-5 transition-all hover:border-zinc-950"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-zinc-950 text-xs font-bold text-white">
            2
          </span>
          <h3 className="mt-3 font-semibold text-zinc-950">Setup Institute & GPS</h3>
          <p className="mt-1 text-xs leading-relaxed text-zinc-500">
            Enter institute name, capture runtime GPS coordinates, pick age groups & participant counts.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-zinc-950 group-hover:underline">
            Create Field Survey <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          href="/surveys"
          className="group rounded-2xl border border-zinc-200 bg-white p-5 transition-all hover:border-zinc-950"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-zinc-950 text-xs font-bold text-white">
            3
          </span>
          <h3 className="mt-3 font-semibold text-zinc-950">Run One-by-One (OTP-01)</h3>
          <p className="mt-1 text-xs leading-relaxed text-zinc-500">
            Step through participants one by one with auto-generated IDs and save directly to Neon DB.
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-zinc-950 group-hover:underline">
            View Field Surveys <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </div>

      {/* Recent Surveys */}
      <div className="rounded-2xl border border-zinc-200 bg-white">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <h2 className="text-base font-semibold text-zinc-950">Recent Field Surveys</h2>
          <Link href="/surveys" className="text-xs font-semibold text-zinc-600 hover:text-zinc-950">
            View all →
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-zinc-500">Loading surveys...</div>
        ) : surveys.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-zinc-700">No surveys created yet.</p>
            <p className="mt-1 text-xs text-zinc-500">
              Start by uploading a question PDF or creating your first institute survey.
            </p>
            <Link
              href="/surveys/new"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#0A0A0A] px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" />
              New Field Survey
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {surveys.slice(0, 5).map((survey) => {
              const pct =
                survey.total_participants > 0
                  ? Math.round((survey.completed_participants / survey.total_participants) * 100)
                  : 0;
              return (
                <div
                  key={survey.id}
                  className="flex flex-col justify-between gap-4 px-6 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-zinc-950">{survey.institute_name}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          survey.status === "completed"
                            ? "bg-zinc-950 text-white"
                            : "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        {survey.status === "completed" ? "Completed" : "Active"}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                      <span>{survey.title}</span>
                      {survey.latitude != null && survey.longitude != null && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {survey.latitude.toFixed(4)}, {survey.longitude.toFixed(4)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="w-32">
                      <div className="flex justify-between text-[11px] font-medium text-zinc-600">
                        <span>
                          {survey.completed_participants}/{survey.total_participants}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                        <div
                          className="h-full rounded-full bg-zinc-950 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <Link
                      href={`/surveys/${survey.id}`}
                      className="rounded-full border border-zinc-200 px-3.5 py-1.5 text-xs font-semibold text-zinc-900 transition-colors hover:border-zinc-950 hover:bg-zinc-950 hover:text-white"
                    >
                      {survey.status === "completed" ? "Review" : "Run Survey"}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
