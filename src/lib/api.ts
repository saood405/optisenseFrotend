import type {
  AgeGroup,
  DashboardStats,
  HealthStatus,
  Participant,
  PdfAnalysisResponse,
  Question,
  QuestionType,
  SurveyDetail,
  SurveySummary,
} from "./types";

const DEFAULT_API_URL =
  typeof window !== "undefined" &&
  window.location.hostname !== "localhost" &&
  window.location.hostname !== "127.0.0.1"
    ? "https://optisense-backend.vercel.app"
    : "http://localhost:8000";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || DEFAULT_API_URL;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    cache: "no-store",
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (typeof data?.detail === "string") {
        message = data.detail;
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<HealthStatus>("/api/health"),
  dashboardStats: () => request<DashboardStats>("/api/dashboard/stats"),

  listAgeGroups: () => request<AgeGroup[]>("/api/age-groups"),
  createAgeGroup: (payload: {
    name: string;
    min_age?: number | null;
    max_age?: number | null;
    description?: string | null;
  }) =>
    request<AgeGroup>("/api/age-groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  listQuestions: (ageGroupId?: number) => {
    const qs = ageGroupId ? `?age_group_id=${ageGroupId}` : "";
    return request<Question[]>(`/api/questions${qs}`);
  },
  createQuestion: (payload: {
    age_group_id: number;
    text: string;
    question_type: QuestionType;
    options?: string[] | null;
  }) =>
    request<Question>("/api/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  deleteQuestion: (id: number) =>
    request<void>(`/api/questions/${id}`, { method: "DELETE" }),

  analyzePdf: async (file: File, autoSave = true): Promise<PdfAnalysisResponse> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("auto_save", String(autoSave));

    const res = await fetch(`${API_BASE_URL}/api/questions/analyze-pdf`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      let message = `PDF analysis failed (${res.status})`;
      try {
        const data = await res.json();
        if (typeof data?.detail === "string") message = data.detail;
      } catch {
        // ignore
      }
      throw new Error(message);
    }
    return res.json() as Promise<PdfAnalysisResponse>;
  },

  listSurveys: () => request<SurveySummary[]>("/api/surveys"),
  createSurvey: (payload: {
    title?: string;
    institute_name: string;
    latitude?: number | null;
    longitude?: number | null;
    location_accuracy?: number | null;
    location_label?: string | null;
    participant_prefix: string;
    age_groups: { age_group_id: number; target_participants: number }[];
  }) =>
    request<SurveyDetail>("/api/surveys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  getSurvey: (id: number) => request<SurveyDetail>(`/api/surveys/${id}`),
  deleteSurvey: (id: number) =>
    request<void>(`/api/surveys/${id}`, { method: "DELETE" }),

  getParticipantQuestions: (surveyId: number, participantId: number) =>
    request<Question[]>(`/api/surveys/${surveyId}/participants/${participantId}/questions`),

  submitParticipantResponses: (
    surveyId: number,
    participantId: number,
    payload: {
      responses: { question_id: number; answer: string }[];
      latitude?: number | null;
      longitude?: number | null;
    }
  ) =>
    request<Participant>(`/api/surveys/${surveyId}/participants/${participantId}/responses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  listParticipants: (surveyId?: number, ageGroupId?: number) => {
    const params = new URLSearchParams();
    if (surveyId) params.set("survey_id", String(surveyId));
    if (ageGroupId) params.set("age_group_id", String(ageGroupId));
    const qs = params.toString() ? `?${params.toString()}` : "";
    return request<Participant[]>(`/api/participants${qs}`);
  },

  exportSurveyCsvUrl: (surveyId: number) =>
    `${API_BASE_URL}/api/surveys/${surveyId}/export`,
};
