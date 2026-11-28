// Cliente da Edge Function "calculations" do Supabase (substitui o server action antigo).
const EDGE_URL =
  import.meta.env.VITE_EDGE_URL ??
  'https://ylmwwwtnqhqjtufqmctf.supabase.co/functions/v1/calculations'

// Chave ANON (pública — pode ir no frontend). NUNCA a service_role aqui.
export const ANON =
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlsbXd3d3RucWhxanR1ZnFtY3RmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYwNTA2MjUsImV4cCI6MjA5MTYyNjYyNX0.qEFf4OBdLG4yq6TgQ7F5vSTuuSQVbTCrITiPV6ZLghE'

export interface Calculation {
  id: string
  userId: string
  calculationCode: string
  name: string
  age: number
  gender: string
  weight: number
  height: number
  bodyFat: number | null
  bodyFatEstimationMethod: string | null
  goal: string
  activityLevel: string
  restrictions: string | null
  prazo_meses: number | null
  meta_kg: number | null
  frequencia_treino: string | null
  duracao_treino: string | null
  strategy: string | null
  dieta: string | null
  analise: string | null
  trainingProgram: TrainingProgram | null
  results: any
  savedAt: string
}

// Token do usuário logado. O provedor assíncrono é registrado por supabase.ts (registrar aqui o
// supabase criaria ciclo de import); ele usa auth.getSession(), que RENOVA o token vencido.
// Sem provedor registrado, cai na leitura síncrona do localStorage — token velho, sem refresh.
type TokenProvider = () => Promise<string>;
let tokenProvider: TokenProvider | null = null;
export function setTokenProvider(fn: TokenProvider): void {
  tokenProvider = fn;
}

async function getAccessToken(): Promise<string> {
  if (tokenProvider) {
    try {
      const t = await tokenProvider();
      if (t) return t;
    } catch { /* cai no fallback abaixo */ }
  }
  try {
    const raw = localStorage.getItem('sb-ylmwwwtnqhqjtufqmctf-auth-token');
    if (!raw) return ANON;
    const parsed = JSON.parse(raw);
    return parsed?.access_token || ANON;
  } catch {
    return ANON;
  }
}

async function a1(action: string, params: Record<string, unknown>): Promise<any> {
  const res = await fetch(EDGE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getAccessToken()}`,
      apikey: ANON,
    },
    body: JSON.stringify({ action, ...params }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }))
    throw new Error(err.error || `HTTP ${res.status}`)
  }
  return res.json()
}

export function getUserId(): string {
  let id = localStorage.getItem('bh-userId')
  if (!id) {
    id = 'bh-user-' + crypto.randomUUID()
    localStorage.setItem('bh-userId', id)
  }
  return id
}

export const saveCalculation = (data: Record<string, unknown>) =>
  a1('save_new_calculation', { data })

export const getCalculations = (userId: string, email?: string): Promise<Calculation[]> =>
  a1('get_user_calculations', { userId, email })

export const deleteCalculation = (calculationId: string) =>
  a1('delete_calculation', { calculationId })

export const generateRaioX = (data: Record<string, unknown>): Promise<{ content: string }> =>
  a1('generate_raio_x', { data })

export const generateStrategy = (data: Record<string, unknown>): Promise<{ content: string }> =>
  a1('generate_strategy', { data })

export interface TrainingExercise {
  name: string
  sets: number
  reps: string
  rest?: string
}
export interface TrainingDay {
  name: string
  exercises: TrainingExercise[]
}
export interface TrainingProgram {
  split?: string
  days: TrainingDay[]
}

export const generateTraining = (data: Record<string, unknown>): Promise<{ program: TrainingProgram }> =>
  a1('generate_training', { data })

export interface DietaAlimento {
  descricao: string
  quantidade_g: number
  alimento: { id: number; descricao: string } | null
  macros: { kcal: number; proteina: number; carbo: number; gordura: number } | null
}
export interface DietaRefeicao {
  nome: string
  horario: string
  alimentos: DietaAlimento[]
  observacao: string
  totais: { kcal: number; proteina: number; carbo: number; gordura: number }
}
export interface DietaPlan {
  refeicoes: DietaRefeicao[]
  totais: { kcal: number; proteina: number; carbo: number; gordura: number }
  meta: { calorias: number | null; proteinaG: number | null; carbG: number | null; gorduraG: number | null }
  naoEncontrados: string[]
}

export const generateDieta = (data: Record<string, unknown>): Promise<DietaPlan> =>
  a1('generate_dieta', { data })

export interface Alimento {
  id: number
  descricao: string
  categoria: string | null
  energia_kcal: number | null
  proteina_g: number | null
  lipideos_g: number | null
  carboidrato_g: number | null
  fibra_g: number | null
  sodio_mg: number | null
}
export const searchAlimentos = (query: string): Promise<{ results: Alimento[] }> =>
  a1('search_alimentos', { query })

export interface Profile {
  id: string
  fullName: string
  address: string
  numero: string
  cep: string
  neighborhood: string
  city: string
  uf: string
  cpf: string
  whatsapp: string
  instagram: string
  photo: string | null
  termsAccepted: boolean
  birth_date?: string | null
}

export const saveProfile = (data: Record<string, unknown>): Promise<Profile> =>
  a1('save_profile', { data })

export const getProfile = (id: string): Promise<Profile | null> =>
  a1('get_profile', { id })

export interface AdminProfile {
  id: string
  fullName: string
  email?: string | null
  birth_date?: string | null
  whatsapp?: string
  city?: string
  uf?: string
  instagram?: string
  created_at?: string
}

export const getAllProfiles = (): Promise<AdminProfile[]> =>
  a1('get_all_profiles', {})

// --- Performance (calendário de treino + medidas) ---

export interface TrainingDayRecord {
  id: string
  userId: string
  clientCode?: string
  clientName: string
  trainedDate: string // YYYY-MM-DD
}

export interface Measurement {
  id: string
  userId: string
  clientCode?: string
  clientName: string
  measuredDate: string // YYYY-MM-DD
  weight: number
  bodyFat: number | null
}

export const saveTrainingDay = (clientCode: string, clientName: string, trainedDate: string): Promise<TrainingDayRecord> =>
  a1('save_training_day', { clientCode, clientName, trainedDate })

export const getTrainingDays = (clientCode: string): Promise<TrainingDayRecord[]> =>
  a1('get_training_days', { clientCode })

export const saveMeasurement = (data: {
  clientCode: string
  clientName: string
  measuredDate: string
  weight: number
  bodyFat: number | null
}): Promise<Measurement> =>
  a1('save_measurement', { data })

export const getMeasurements = (clientCode: string): Promise<Measurement[]> =>
  a1('get_measurements', { clientCode })

export interface SetLogEntry {
  weight: number | null
  reps: number | null
  rir: number | null
}

export const saveExerciseLog = (data: {
  clientCode: string
  exerciseName: string
  trainedDate: string
  sets: SetLogEntry[]
}): Promise<{ success: boolean; id: string }> =>
  a1('save_exercise_log', { data })

export const getExerciseLog = (
  clientCode: string,
  exerciseName: string
): Promise<{ sets: SetLogEntry[]; trainedDate: string } | null> =>
  a1('get_exercise_log', { clientCode, exerciseName })

export const saveProfessionalLead = (data: {
  name: string
  email: string
  area: string
  registro?: string
  precoSessao?: string
}): Promise<{ success: boolean; id: string }> =>
  a1('save_professional_lead', { data })
