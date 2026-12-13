"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Download, MapPin, Play, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { SurveySummary } from "@/lib/types";

export default function SurveysListPage() {
  const [surveys, setSurveys] = useState<SurveySummary[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const data = await api.listSurveys();
      setSurveys(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: number) => {
    await api.deleteSurvey(id);
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Field Surveys</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Create institute surveys with runtime GPS, age groups, and participant numbering (OTP-01...).
          </p>
        </div>
        <Link
          href="/surveys/new"
          className="inline-flex items-center gap-2 rounded-full bg-[#0A0A0A] px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800"
        >
          <Plus className="h-4 w-4" />
          New Field Survey
        </Link>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500">
          Loading surveys...
        </div>
      ) : surveys.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-zinc-900">No field surveys yet</p>
          <p className="mt-1 text-xs text-zinc-500">
            Create a survey for an institute, capture GPS, and start recording participant responses.
          </p>
          <Link
            href="/surveys/new"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#0A0A0A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            <Plus className="h-4 w-4" />
            Create First Survey
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {surveys.map((survey) => {
            const pct =
              survey.total_participants > 0
                ? Math.round((survey.completed_participants / survey.total_participants) * 100)
                : 0;
            return (
              <div
                key={survey.id}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-zinc-200 bg-white p-6 md:flex-row md:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-semibold text-zinc-950">{survey.institute_name}</h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        survey.status === "completed"
                          ? "bg-zinc-950 text-white"
                          : "bg-zinc-100 text-zinc-800"
                      }`}
                    >
                      {survey.status === "completed" ? "Completed" : "Active"}
                    </span>
                    <span className="rounded-full border border-zinc-200 px-2.5 py-0.5 font-mono text-[11px] text-zinc-600">
                      {survey.participant_prefix}-01..{String(survey.total_participants).padStart(2, "0")}
                    </span>
                  </div>

                  <p className="text-xs text-zinc-500">{survey.title}</p>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {survey.latitude != null && survey.longitude != null && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-700">
                        <MapPin className="h-3 w-3" />
                        {survey.latitude.toFixed(5)}, {survey.longitude.toFixed(5)}
                        {survey.location_label ? ` · ${survey.location_label}` : ""}
                      </span>
                    )}
                    {survey.age_groups.map((ag) => (
                      <span
                        key={ag.age_group_id}
                        className="rounded-full border border-zinc-200 px-2.5 py-0.5 text-[11px] text-zinc-600"
                      >
                        {ag.age_group_name}: {ag.completed_participants}/{ag.target_participants}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="mr-2 w-28">
                    <div className="flex justify-between text-xs font-semibold text-zinc-800">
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
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0A] px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {survey.status === "completed" ? "View" : "Start / Resume"}
                  </Link>

                  <a
                    href={api.exportSurveyCsvUrl(survey.id)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-700 hover:border-zinc-950 hover:text-zinc-950"
                  >
                    <Download className="h-3.5 w-3.5" />
                    CSV
                  </a>

                  <button
                    onClick={() => handleDelete(survey.id)}
                    className="rounded-full p-2 text-zinc-400 hover:bg-zinc-100 hover:text-red-600"
                    title="Delete survey"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
