"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  FileText,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { api } from "@/lib/api";
import type { AgeGroup, PdfAnalysisResponse, Question, QuestionType } from "@/lib/types";

export default function QuestionsBuilderPage() {
  const [ageGroups, setAgeGroups] = useState<AgeGroup[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedAgeGroupId, setSelectedAgeGroupId] = useState<number | "all">("all");
  const [loading, setLoading] = useState(true);

  // PDF Upload state
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<PdfAnalysisResponse | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Manual question form
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualText, setManualText] = useState("");
  const [manualAgeGroupId, setManualAgeGroupId] = useState<number>(0);
  const [manualType, setManualType] = useState<QuestionType>("multiple_choice");
  const [manualOptions, setManualOptions] = useState("Option A, Option B, Option C");
  const [savingManual, setSavingManual] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [ags, qs] = await Promise.all([
        api.listAgeGroups(),
        api.listQuestions(selectedAgeGroupId === "all" ? undefined : selectedAgeGroupId),
      ]);
      setAgeGroups(ags);
      setQuestions(qs);
      if (ags.length > 0 && manualAgeGroupId === 0) {
        setManualAgeGroupId(ags[0].id);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [selectedAgeGroupId, manualAgeGroupId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAnalyzePdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pdfFile) return;

    setAnalyzing(true);
    setUploadError(null);
    setAnalysisResult(null);

    try {
      const result = await api.analyzePdf(pdfFile, true);
      setAnalysisResult(result);
      setPdfFile(null);
      await loadData();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Failed to analyze PDF.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim() || !manualAgeGroupId) return;

    setSavingManual(true);
    try {
      let parsedOptions: string[] | null = null;
      if (manualType === "yes_no") {
        parsedOptions = ["Yes", "No"];
      } else if (manualType === "likert") {
        parsedOptions = ["Strongly Disagree", "Disagree", "Neutral", "Agree", "Strongly Agree"];
      } else if (manualType === "rating") {
        parsedOptions = ["1", "2", "3", "4", "5"];
      } else if (manualType === "multiple_choice") {
        parsedOptions = manualOptions
          .split(",")
          .map((o) => o.trim())
          .filter(Boolean);
      }

      await api.createQuestion({
        age_group_id: manualAgeGroupId,
        text: manualText.trim(),
        question_type: manualType,
        options: parsedOptions,
      });

      setManualText("");
      setShowManualForm(false);
      await loadData();
    } finally {
      setSavingManual(false);
    }
  };

  const handleDeleteQuestion = async (id: number) => {
    await api.deleteQuestion(id);
    await loadData();
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Questions Builder</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Upload a PDF of survey questions — Gemini Flash analyzes each question and adds it to the right age group.
          </p>
        </div>
        <button
          onClick={() => setShowManualForm((v) => !v)}
          className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-900 transition-colors hover:border-zinc-950"
        >
          <Plus className="h-4 w-4" />
          Add Question Manually
        </button>
      </div>

      {/* PDF Upload Card */}
      <form
        onSubmit={handleAnalyzePdf}
        className="rounded-2xl border border-zinc-200 bg-white p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-800">
              <Sparkles className="h-3.5 w-3.5" />
              Gemini Flash PDF Analyzer
            </div>
            <h2 className="mt-2.5 text-lg font-semibold text-zinc-950">
              Upload Survey Questions PDF
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              AI extracts questions, detects answer types (Multiple Choice, Yes/No, Likert, Text), and automatically assigns them to Age Groups.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center">
          <label className="flex flex-1 cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/70 px-5 py-6 text-sm transition-colors hover:border-zinc-950 hover:bg-zinc-50">
            <UploadCloud className="h-5 w-5 text-zinc-500" />
            <span className="font-medium text-zinc-700">
              {pdfFile ? pdfFile.name : "Choose a .pdf file with your survey questions"}
            </span>
            <input
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => {
                setPdfFile(e.target.files?.[0] ?? null);
                setUploadError(null);
              }}
            />
          </label>

          <button
            type="submit"
            disabled={!pdfFile || analyzing}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0A0A0A] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing with AI...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Analyze & Add to Age Groups
              </>
            )}
          </button>
        </div>

        {uploadError && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {uploadError}
          </div>
        )}

        {analysisResult && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Extracted {analysisResult.extracted_count} questions from {analysisResult.filename} and saved {analysisResult.saved_count} to age groups!
            </div>
          </div>
        )}
      </form>

      {/* Manual Question Form */}
      {showManualForm && (
        <form
          onSubmit={handleAddManual}
          className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6"
        >
          <h3 className="text-base font-semibold text-zinc-950">Add Manual Question</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">Age Group</label>
              <select
                value={manualAgeGroupId}
                onChange={(e) => setManualAgeGroupId(Number(e.target.value))}
                className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
              >
                {ageGroups.map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Question Type
              </label>
              <select
                value={manualType}
                onChange={(e) => setManualType(e.target.value as QuestionType)}
                className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
              >
                <option value="multiple_choice">Multiple Choice</option>
                <option value="yes_no">Yes / No</option>
                <option value="likert">Likert Scale (1-5)</option>
                <option value="rating">Numeric Rating (1-5)</option>
                <option value="text">Open Text</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-700">Question Text</label>
            <input
              type="text"
              required
              placeholder="e.g., How many hours per day do you use digital devices?"
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
            />
          </div>

          {manualType === "multiple_choice" && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Options (comma-separated)
              </label>
              <input
                type="text"
                value={manualOptions}
                onChange={(e) => setManualOptions(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
              />
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowManualForm(false)}
              className="rounded-full border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingManual}
              className="rounded-full bg-[#0A0A0A] px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              {savingManual ? "Saving..." : "Save Question"}
            </button>
          </div>
        </form>
      )}

      {/* Age Group Filter Pills */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap">
        <button
          onClick={() => setSelectedAgeGroupId("all")}
          className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
            selectedAgeGroupId === "all"
              ? "bg-[#0A0A0A] text-white"
              : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
          }`}
        >
          All Groups ({ageGroups.reduce((sum, ag) => sum + ag.question_count, 0)})
        </button>
        {ageGroups.map((ag) => (
          <button
            key={ag.id}
            onClick={() => setSelectedAgeGroupId(ag.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              selectedAgeGroupId === ag.id
                ? "bg-[#0A0A0A] text-white"
                : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
            }`}
          >
            {ag.name} ({ag.question_count})
          </button>
        ))}
      </div>

      {/* Questions List */}
      <div className="space-y-3">
        {loading ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
            Loading questions...
          </div>
        ) : questions.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center">
            <FileText className="mx-auto h-8 w-8 text-zinc-300" />
            <p className="mt-3 text-sm font-medium text-zinc-800">No questions in this group yet.</p>
            <p className="mt-1 text-xs text-zinc-500">
              Upload a PDF above or add a question manually.
            </p>
          </div>
        ) : (
          questions.map((q) => (
            <div
              key={q.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-start"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-zinc-950 px-2.5 py-0.5 text-[11px] font-medium text-white">
                    {q.age_group_name}
                  </span>
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700">
                    {q.question_type.replace("_", " ")}
                  </span>
                  {q.source_pdf && (
                    <span className="text-[11px] text-zinc-400">PDF: {q.source_pdf}</span>
                  )}
                </div>
                <p className="text-sm font-medium text-zinc-950">{q.text}</p>
                {q.options && q.options.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {q.options.map((opt, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs text-zinc-700"
                      >
                        {opt}
                      </span>
                    ))}
                  </div>
                )}
                {q.ai_reasoning && (
                  <p className="text-[11px] text-zinc-500">AI: {q.ai_reasoning}</p>
                )}
              </div>

              <button
                onClick={() => handleDeleteQuestion(q.id)}
                className="self-start rounded-full p-2 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-red-600"
                title="Delete question"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
