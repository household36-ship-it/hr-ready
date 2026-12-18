export type GrowthStage = 'startup' | 'growth' | 'mature' | 'transition';
export type Readiness = 'yes' | 'partial' | 'no';
export type Purpose = 'motivation' | 'compensation' | 'promotion' | 'development' | 'strategy';
export type Verdict = 'prerequisite_first' | 'limited_pilot' | 'ready';
export type ReadinessItem = 'job_assignment' | 'job_description' | 'performance_data' | 'evaluator_experience';

export interface Company {
  id: string;
  name: string;
  industry: string;
  created_at: string;
}

export interface DiagnosisInput {
  employee_count: number;
  department_count: number;
  growth_stage: GrowthStage;
  purposes: Purpose[];
  job_assignment: Readiness;
  job_description: Readiness;
  performance_data: Readiness;
  evaluator_experience: boolean;
}

export interface Reason {
  item: ReadinessItem;
  value: Readiness;
  message: string;
}

export interface Diagnosis extends DiagnosisInput {
  id: string;
  company_id: string;
  verdict: Verdict;
  reasons: Reason[];
  show_caution: boolean;
  rule_version: string;
  created_at: string;
}
