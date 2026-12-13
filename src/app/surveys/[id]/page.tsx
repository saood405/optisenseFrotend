"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  Loader2,
  MapPin,
} from "lucide-react";
import { api } from "@/lib/api";
import type { Participant, Question, SurveyDetail } from "@/lib/types";

export default function SurveyRunnerPage() {
  const params = useParams<{ id: string }>();
  const surveyId = Number(params.id);

  const [survey, setSurvey] = useState<SurveyDetail | null>(null);
  const [activeParticipantId, setActiveParticipantId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSurvey = useCallback(
    async (keepCurrentId?: number | null) => {
      try {
        const data = await api.getSurvey(surveyId);
        setSurvey(data);

        const targetId =
          keepCurrentId && data.participants.some((p) => p.id === keepCurrentId)
            ? keepCurrentId
            : data.participants.find((p) => p.status !== "completed")?.id ??
              data.participants[0]?.id ??
              null;

        setActiveParticipantId(targetId);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load survey.");
      } finally {
        setLoading(false);
      }
    },
    [surveyId]
  );

  useEffect(() => {
    if (!Number.isNaN(surveyId)) {
      loadSurvey();
    }
  }, [surveyId, loadSurvey]);

  const activeParticipant: Participant | undefined = useMemo(
    () => survey?.participants.find((p) => p.id === activeParticipantId),
    [survey, activeParticipantId]
  );

  useEffect(() => {
    if (!activeParticipant) return;
    let mounted = true;
    setLoadingQuestions(true);

    api
      .getParticipantQuestions(surveyId, activeParticipant.id)
      .then((qs) => {
        if (!mounted) return;
        setQuestions(qs);
        const prefilled: Record<number, string> = {};
        for (const resp of activeParticipant.responses) {
          prefilled[resp.question_id] = resp.answer;
        }
        setAnswers(prefilled);
      })
      .finally(() => {
        if (mounted) setLoadingQuestions(false);
      });

    return () => {
      mounted = false;
    };
  }, [surveyId, activeParticipant]);

  const handleSelectAnswer = (questionId: number, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSaveAndNext = async () => {
    if (!survey || !activeParticipant) return;

    const payloadResponses = questions
      .map((q) => ({
        question_id: q.id,
        answer: (answers[q.id] || "").trim(),
      }))
      .filter((r) => r.answer.length > 0);

    if (questions.length > 0 && payloadResponses.length === 0) {
      setError("Please answer at least one question before saving.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await api.submitParticipantResponses(survey.id, activeParticipant.id, {
        responses: payloadResponses,
      });

      const refreshed = await api.getSurvey(survey.id);
      setSurvey(refreshed);

      const currentIdx = refreshed.participants.findIndex(
        (p) => p.id === activeParticipant.id
      );
      const nextPending =
        refreshed.participants
          .slice(currentIdx + 1)
          .find((p) => p.status !== "completed") ??
        refreshed.participants.find((p) => p.status !== "completed") ??
        null;

      if (nextPending) {
        setActiveParticipantId(nextPending.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save responses.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center text-sm text-zinc-500">
        Loading field survey...
      </div>
    );
  }

  if (!survey) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center">
        <p className="text-sm font-semibold text-zinc-900">Survey not found</p>
        <Link href="/surveys" className="mt-4 inline-block text-xs font-semibold underline">
          Back to Field Surveys
        </Link>
      </div>
    );
  }

  const completedCount = survey.completed_participants;
  const totalCount = survey.total_participants;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const allCompleted = totalCount > 0 && completedCount === totalCount;

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-6 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <Link
            href="/surveys"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Field Surveys
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-zinc-950">
              {survey.institute_name}
            </h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                survey.status === "completed"
                  ? "bg-zinc-950 text-white"
                  : "bg-zinc-100 text-zinc-800"
              }`}
            >
              {completedCount}/{totalCount} Completed ({pct}%)
            </span>
          </div>
          {survey.latitude != null && survey.longitude != null && (
            <p className="inline-flex items-center gap-1 text-xs text-zinc-500">
              <MapPin className="h-3.5 w-3.5" />
              GPS: {survey.latitude.toFixed(5)}, {survey.longitude.toFixed(5)}
              {survey.location_label ? ` · ${survey.location_label}` : ""}
            </p>
          )}
        </div>

        <a
          href={api.exportSurveyCsvUrl(survey.id)}
          className="inline-flex items-center gap-2 self-start rounded-full border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-800 hover:border-zinc-950 sm:self-auto"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </a>
      </div>

      {/* Participant Queue Strip */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <p className="mb-3 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
          Participants Queue (Tap any ID to jump)
        </p>
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap">
          {survey.participants.map((p) => {
            const isActive = p.id === activeParticipantId;
            const isDone = p.status === "completed";
            return (
              <button
                key={p.id}
                onClick={() => setActiveParticipantId(p.id)}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-[#0A0A0A] text-white"
                    : isDone
                    ? "border border-zinc-300 bg-zinc-100 text-zinc-800"
                    : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                }`}
              >
                {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                {p.participant_code}
              </button>
            );
          })}
        </div>
      </div>

      {allCompleted && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-950 bg-zinc-950 p-6 text-white sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold">All {totalCount} participants completed!</h2>
            <p className="mt-1 text-xs text-zinc-300">
              Every response has been saved to the database. You can review any participant above or export CSV.
            </p>
          </div>
          <a
            href={api.exportSurveyCsvUrl(survey.id)}
            className="inline-flex items-center gap-2 self-start rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 sm:self-auto"
          >
            <Download className="h-3.5 w-3.5" />
            Download Results CSV
          </a>
        </div>
      )}

      {/* Active Participant Form */}
      {activeParticipant && (
        <div className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4">
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-[#0A0A0A] px-4 py-1.5 font-mono text-sm font-bold text-white">
                {activeParticipant.participant_code}
              </span>
              <div>
                <p className="text-sm font-semibold text-zinc-950">
                  {activeParticipant.age_group_name}
                </p>
                <p className="text-xs text-zinc-500">
                  Participant #{activeParticipant.sequence_number} of {totalCount}
                </p>
              </div>
            </div>

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                activeParticipant.status === "completed"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-zinc-100 text-zinc-600"
              }`}
            >
              {activeParticipant.status === "completed" ? "Completed" : "Pending"}
            </span>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          {loadingQuestions ? (
            <div className="py-10 text-center text-sm text-zinc-500">
              Loading age group questions...
            </div>
          ) : questions.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center">
              <p className="text-sm font-semibold text-amber-900">
                No questions found for {activeParticipant.age_group_name}
              </p>
              <p className="mt-1 text-xs text-amber-800">
                Go to{" "}
                <Link href="/questions" className="font-semibold underline">
                  Questions Builder
                </Link>{" "}
                to upload a PDF or add questions for this age group.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {questions.map((q, idx) => {
                const currentAnswer = answers[q.id] ?? "";
                const hasOptions = q.options && q.options.length > 0;
                return (
                  <div
                    key={q.id}
                    className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/50 p-5"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-[11px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <p className="text-sm font-semibold text-zinc-950">{q.text}</p>
                    </div>

                    {hasOptions ? (
                      <div className="grid grid-cols-1 gap-2 pt-1 sm:flex sm:flex-wrap">
                        {q.options!.map((opt) => {
                          const selected = currentAnswer === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => handleSelectAnswer(q.id, opt)}
                              className={`min-h-[44px] w-full rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition-colors sm:w-auto sm:rounded-full sm:py-2 sm:text-center sm:text-xs ${
                                selected
                                  ? "border-zinc-950 bg-[#0A0A0A] text-white"
                                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-950"
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <textarea
                        rows={2}
                        placeholder="Type participant's response..."
                        value={currentAnswer}
                        onChange={(e) => handleSelectAnswer(q.id, e.target.value)}
                        className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {questions.length > 0 && (
            <div className="flex justify-end border-t border-zinc-100 pt-4">
              <button
                type="button"
                onClick={handleSaveAndNext}
                disabled={saving}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#0A0A0A] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 disabled:bg-zinc-400 sm:w-auto"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving to Database...
                  </>
                ) : (
                  <>
                    Save & Next Participant
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
