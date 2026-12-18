import { z } from 'zod';

const readiness = z.enum(['yes', 'partial', 'no'], '준비도를 선택하세요.');

export const companySchema = z.object({
  name: z.string('회사명을 입력하세요.').trim().min(1, '회사명을 입력하세요.').max(100, '회사명은 100자 이내로 입력하세요.'),
  industry: z.string('업종을 입력하세요.').trim().min(1, '업종을 입력하세요.').max(100, '업종은 100자 이내로 입력하세요.'),
});

export const diagnosisSchema = z
  .object({
    employee_count: z.number('임직원 수를 입력하세요.').int('임직원 수는 정수로 입력하세요.').min(1, '임직원 수는 1명 이상이어야 해요.'),
    department_count: z.number('부서 수를 입력하세요.').int('부서 수는 정수로 입력하세요.').min(1, '부서 수는 1개 이상이어야 해요.'),
    growth_stage: z.enum(['startup', 'growth', 'mature', 'transition'], '성장단계를 선택하세요.'),
    purposes: z
      .array(z.enum(['motivation', 'compensation', 'promotion', 'development', 'strategy']), '평가 목적을 선택하세요.')
      .min(1, '평가 목적을 1개 이상 고르세요.'),
    job_assignment: readiness,
    job_description: readiness,
    performance_data: readiness,
    evaluator_experience: z.boolean('평가자 경험을 선택하세요.'),
  })
  .refine((d) => d.department_count <= d.employee_count, {
    message: '부서 수는 임직원 수보다 많을 수 없어요.',
    path: ['department_count'],
  });

export const uuidSchema = z.uuid();

/** zod 오류 → { 필드: 메시지 } */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    out[key] ??= issue.message;
  }
  return out;
}
