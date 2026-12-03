export type SupportedLanguage = 'en' | 'hi' | 'mr';

export interface AuthUser {
  id: string;
  email: string;
  role?: string;
}

export interface AuthSessionTokens {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
}

export interface ProfileResponse {
  id: string;
  full_name?: string | null;
  phone?: string | null;
  preferred_language: string;
  state?: string | null;
  district?: string | null;
  village?: string | null;
  total_acreage?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  onboarding_completed: boolean;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface ProfileUpdate {
  full_name?: string;
  phone?: string;
  preferred_language?: string;
  state?: string;
  district?: string;
  village?: string;
  total_acreage?: number;
  latitude?: number;
  longitude?: number;
}

export interface OtpVerifyResponse {
  user: AuthUser;
  session: AuthSessionTokens;
  is_new_user: boolean;
  profile?: ProfileResponse | null;
}

export interface CropStageDefinition {
  key: string;
  days?: number;
  label?: string;
  start_day?: number;
  end_day?: number;
  status?: string;
  [key: string]: unknown;
}

export interface CropCatalogItem {
  id: string;
  name: string;
  hindi_name: string;
  marathi_name: string;
  variety: string;
  category: string;
  icon: string;
  season?: string | null;
  growth_duration_days?: number | null;
  stages?: CropStageDefinition[] | null;
  aliases: string[];
}

export interface UserCropCreate {
  crop_type_id?: string | null;
  custom_name?: string | null;
  variety?: string | null;
  acreage?: number | null;
  planted_date?: string | null;
  reported_stage?: string | null;
  notes?: string | null;
  source?: 'manual' | 'diagnosis' | 'voice';
}

export interface UserCropUpdate {
  custom_name?: string | null;
  variety?: string | null;
  acreage?: number | null;
  planted_date?: string | null;
  reported_stage?: string | null;
  notes?: string | null;
}

export interface LatestIssueSummary {
  id?: string;
  disease_name?: string;
  severity?: string;
  resolved?: boolean;
  created_at?: string;
}

export interface UserCropResponse {
  id: string;
  user_id: string;
  crop_type_id?: string | null;
  name: string;
  hindi_name?: string | null;
  marathi_name?: string | null;
  variety?: string | null;
  acreage?: number | null;
  category?: string | null;
  icon?: string | null;
  planted_date?: string | null;
  days_since_planted?: number | null;
  percent_complete?: number | null;
  days_to_harvest?: number | null;
  past_cycle?: boolean | null;
  stage_key?: string | null;
  stages?: CropStageDefinition[] | null;
  reported_stage?: string | null;
  status: string;
  latest_issue?: LatestIssueSummary | null;
  notes?: string | null;
  source: string;
  created_at?: string | null;
}

export interface UserCropDetailResponse extends UserCropResponse {
  tasks: Array<Record<string, unknown>>;
  diagnoses: Array<DiagnosticResultResponse>;
}

export interface FarmCropTask {
  id: string;
  title: string;
  hindi_title?: string | null;
  marathi_title?: string | null;
  type: string;
  due_date: string;
  priority: string;
  completed: boolean;
  notes?: string | null;
}

export interface FarmCropResponse {
  id: string;
  farm_id: string;
  crop_type_id?: string | null;
  name: string;
  hindi_name?: string | null;
  marathi_name?: string | null;
  variety?: string | null;
  acreage: number;
  planted_date: string;
  stage: string;
  stage_progress: number;
  health_score: number;
  status: string;
  category?: string | null;
  icon?: string | null;
  tasks: FarmCropTask[];
}

export interface FarmResponse {
  id: string;
  user_id: string;
  name: string;
  location?: string | null;
  village?: string | null;
  district?: string | null;
  state?: string | null;
  total_acreage: number;
  soil_type?: string | null;
  crops: FarmCropResponse[];
  created_at?: string | null;
}

export interface FarmCreate {
  name: string;
  location?: string | null;
  village?: string | null;
  district?: string | null;
  state?: string | null;
  total_acreage: number;
  soil_type?: string | null;
}

export interface FarmCropCreate {
  crop_type_id?: string | null;
  name: string;
  hindi_name?: string | null;
  marathi_name?: string | null;
  variety?: string | null;
  acreage: number;
  planted_date?: string | null;
  stage?: string;
  category?: string | null;
  icon?: string | null;
}

export interface FarmCropUpdate {
  name?: string;
  variety?: string;
  acreage?: number;
  stage?: string;
  stage_progress?: number;
  health_score?: number;
  status?: string;
}

export interface DiagnosticResultResponse {
  id?: string | null;
  farm_crop_id?: string | null;
  disease_name: string;
  scientific_name?: string | null;
  crop: string;
  crop_suggestion?: Record<string, unknown> | null;
  pathogen_type?: string | null;
  severity?: string | null;
  severity_score?: number | null;
  confidence_score?: number | null;
  symptoms?: string[];
  organic_remedies?: string[];
  chemical_treatments?: string[];
  preventive_measures?: string[];
  advisory_note?: string | null;
  image_url?: string | null;
  image_path?: string | null;
  user_notes?: string | null;
  resolved: boolean;
  resolved_at?: string | null;
  created_at?: string | null;
}

export interface AssistantMessageRequest {
  conversation_id?: string;
  input_mode: 'voice' | 'text';
  audio_media_id?: string | null;
  image_media_ids?: string[] | null;
  text?: string | null;
  language?: string;
  crop_id?: string | null;
}

export interface AssistantMessageResponse {
  reply_text: string;
  audio_url?: string | null;
  transcript?: string | null;
  intent?: string | null;
  confidence?: number | null;
  is_followup: boolean;
  follow_up_question?: string | null;
  detected_crop?: string | null;
  crop_type_id?: string | null;
  conversation_id?: string | null;
  source?: string | null;
}

export interface MediaUploadResponse {
  success: boolean;
  media_id: string;
  url?: string | null;
  content_type?: string;
  filename?: string;
  size?: number;
}

export interface VoiceTranscribeResponse {
  success: boolean;
  text: string;
  transcript: string;
  language: string;
}

export interface VoiceQueryResponse {
  success: boolean;
  transcript: string;
  transcription?: string;
  reply_text: string;
  plant_response?: string;
  audio_base64?: string | null;
  detected_crop?: string | null;
  language: string;
  active_issue?: string | null;
  has_memory?: boolean;
}

export interface SessionClientState {
  authenticated: boolean;
  user: AuthUser | null;
  profile: ProfileResponse | null;
}

export interface EditorialPlantEntry {
  id: string;
  commonName: string;
  scientificName: string;
  family: string;
  category: 'Solanaceae' | 'Cereals & Grains' | 'Fiber & Oilseed' | 'Spices & Alliums';
  catalogCropId?: string;
  imageSrc: string;
  imageAlt: string;
  summary: string;
  keyObservations: string[];
  typicalCycleDays: number;
  seasonNote: string;
  sourceLabel: 'Editorial Botanical Reference';
}
