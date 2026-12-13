export interface AgeGroup {
  id: number;
  name: string;
  slug: string;
  min_age: number | null;
  max_age: number | null;
  description: string | null;
  question_count: number;
  created_at: string;
}

export type QuestionType = "multiple_choice" | "yes_no" | "likert" | "rating" | "text";

export interface Question {
  id: number;
  age_group_id: number;
  age_group_name: string | null;
  text: string;
  question_type: QuestionType | string;
  options: string[] | null;
  source_pdf: string | null;
  ai_reasoning: string | null;
  created_at: string;
}

export interface AnalyzedQuestion {
  text: string;
  question_type: QuestionType;
  options: string[] | null;
  age_group_id: number;
  age_group_name: string;
  ai_reasoning: string | null;
}

export interface PdfAnalysisResponse {
  filename: string;
  extracted_count: number;
  saved_count: number;
  auto_saved: boolean;
  questions: AnalyzedQuestion[];
}

export interface SurveyAgeGroupSummary {
  age_group_id: number;
  age_group_name: string;
  target_participants: number;
  completed_participants: number;
  question_count: number;
}

export interface SurveySummary {
  id: number;
  title: string;
  institute_name: string;
  latitude: number | null;
  longitude: number | null;
  location_accuracy: number | null;
  location_label: string | null;
  participant_prefix: string;
  status: "active" | "completed" | string;
  total_participants: number;
  completed_participants: number;
  created_at: string;
  completed_at: string | null;
  age_groups: SurveyAgeGroupSummary[];
}

export interface ParticipantResponseItem {
  id: number;
  question_id: number;
  question_text: string | null;
  answer: string;
  created_at: string;
}

export interface Participant {
  id: number;
  survey_id: number;
  age_group_id: number;
  age_group_name: string | null;
  participant_code: string;
  sequence_number: number;
  status: "pending" | "completed" | string;
  latitude: number | null;
  longitude: number | null;
  completed_at: string | null;
  responses: ParticipantResponseItem[];
}

export interface SurveyDetail extends SurveySummary {
  participants: Participant[];
}

export interface DashboardStats {
  active_surveys: number;
  completed_surveys: number;
  total_questions: number;
  total_participants: number;
  completed_participants: number;
  total_responses: number;
  age_groups_count: number;
}

export interface HealthStatus {
  status: string;
  database_backend: "neon_postgres" | "sqlite_fallback" | string;
  gemini_configured: boolean;
  gemini_model: string;
}
