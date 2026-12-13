"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { api } from "@/lib/api";
import type { AgeGroup, DashboardStats, SurveySummary } from "@/lib/types";

export default function AnalyticsPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [ageGroups, setAgeGroups] = useState<AgeGroup[]>([]);
  const [surveys, setSurveys] = useState<SurveySummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.dashboardStats(), api.listAgeGroups(), api.listSurveys()])
      .then(([s, ags, svs]) => {
        setStats(s);
        setAgeGroups(ags);
        setSurveys(svs);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Feature Analytics</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Completion rates across institutes and question distribution across age groups.
        </p>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500">
          Loading analytics...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <p className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                Completion Rate
              </p>
              <p className="mt-2 text-3xl font-bold text-zinc-950">
                {stats && stats.total_participants > 0
                  ? `${Math.round(
                      (stats.completed_participants / stats.total_participants) * 100
                    )}%`
                  : "0%"}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {stats?.completed_participants ?? 0} of {stats?.total_participants ?? 0} participants
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <p className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                Total Surveys
              </p>
              <p className="mt-2 text-3xl font-bold text-zinc-950">
                {(stats?.active_surveys ?? 0) + (stats?.completed_surveys ?? 0)}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {stats?.active_surveys ?? 0} active · {stats?.completed_surveys ?? 0} completed
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <p className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                Total Responses
              </p>
              <p className="mt-2 text-3xl font-bold text-zinc-950">
                {stats?.total_responses ?? 0}
              </p>
              <p className="mt-1 text-xs text-zinc-500">Recorded answers in database</p>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6">
            <h2 className="text-base font-semibold text-zinc-950">Questions per Age Group</h2>
            <div className="mt-4 space-y-3">
              {ageGroups.map((ag) => {
                const maxQ = Math.max(1, ...ageGroups.map((x) => x.question_count));
                const width = Math.round((ag.question_count / maxQ) * 100);
                return (
                  <div key={ag.id} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-zinc-900">{ag.name}</span>
                      <span className="text-zinc-500">{ag.question_count} questions</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                      <div
                        className="h-full rounded-full bg-zinc-950"
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6">
            <h2 className="text-base font-semibold text-zinc-950">Institute Survey Exports</h2>
            <div className="mt-4 divide-y divide-zinc-100">
              {surveys.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-zinc-950">{s.institute_name}</p>
                    <p className="text-xs text-zinc-500">
                      {s.completed_participants}/{s.total_participants} participants
                    </p>
                  </div>
                  <a
                    href={api.exportSurveyCsvUrl(s.id)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 px-3.5 py-1.5 text-xs font-semibold text-zinc-800 hover:border-zinc-950"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download CSV
                  </a>
                </div>
              ))}
              {surveys.length === 0 && (
                <p className="py-4 text-xs text-zinc-500">No surveys to export yet.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
