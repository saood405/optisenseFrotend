"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, MapPin } from "lucide-react";
import { api } from "@/lib/api";
import type { AgeGroup, Participant } from "@/lib/types";

export default function ParticipantsPage() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [ageGroups, setAgeGroups] = useState<AgeGroup[]>([]);
  const [selectedAg, setSelectedAg] = useState<number | "all">("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.listParticipants(undefined, selectedAg === "all" ? undefined : selectedAg),
      api.listAgeGroups(),
    ])
      .then(([ps, ags]) => {
        setParticipants(ps);
        setAgeGroups(ags);
      })
      .finally(() => setLoading(false));
  }, [selectedAg]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Participants</h1>
        <p className="mt-1 text-sm text-zinc-500">
          All numbered participants (OTP-01, OTP-02...) across your field surveys.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedAg("all")}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
            selectedAg === "all"
              ? "bg-[#0A0A0A] text-white"
              : "border border-zinc-200 bg-white text-zinc-600"
          }`}
        >
          All Age Groups
        </button>
        {ageGroups.map((ag) => (
          <button
            key={ag.id}
            onClick={() => setSelectedAg(ag.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
              selectedAg === ag.id
                ? "bg-[#0A0A0A] text-white"
                : "border border-zinc-200 bg-white text-zinc-600"
            }`}
          >
            {ag.name}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500">
          Loading participants...
        </div>
      ) : participants.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500">
          No participants recorded yet. Create a survey to generate participant IDs.
        </div>
      ) : (
        <div className="space-y-3">
          {participants.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-zinc-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-[#0A0A0A] px-3 py-1 font-mono text-xs font-bold text-white">
                    {p.participant_code}
                  </span>
                  <span className="text-sm font-semibold text-zinc-950">
                    {p.age_group_name}
                  </span>
                  <Link
                    href={`/surveys/${p.survey_id}`}
                    className="text-xs font-medium text-zinc-500 underline hover:text-zinc-950"
                  >
                    Survey #{p.survey_id}
                  </Link>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  {p.latitude != null && p.longitude != null && (
                    <span className="inline-flex items-center gap-1 text-zinc-500">
                      <MapPin className="h-3.5 w-3.5" />
                      {p.latitude.toFixed(4)}, {p.longitude.toFixed(4)}
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                      p.status === "completed"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-zinc-100 text-zinc-600"
                    }`}
                  >
                    {p.status === "completed" ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    {p.status}
                  </span>
                </div>
              </div>

              {p.responses.length > 0 && (
                <div className="mt-4 grid grid-cols-1 gap-2 border-t border-zinc-100 pt-3 sm:grid-cols-2">
                  {p.responses.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl bg-zinc-50 px-3.5 py-2.5 text-xs"
                    >
                      <p className="font-medium text-zinc-500">{r.question_text}</p>
                      <p className="mt-0.5 font-semibold text-zinc-950">{r.answer}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
