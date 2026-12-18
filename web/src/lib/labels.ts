import type { GrowthStage, Purpose, Readiness, ReadinessItem, Verdict } from './types';

export const GROWTH_STAGES: [GrowthStage, string][] = [
  ['startup', '창업'],
  ['growth', '성장'],
  ['mature', '성숙'],
  ['transition', '전환'],
];

export const PURPOSES: [Purpose, string][] = [
  ['motivation', '동기부여'],
  ['compensation', '보상'],
  ['promotion', '승진'],
  ['development', '육성'],
  ['strategy', '전략 목표 연계'],
];

export const READINESS: [Readiness, string][] = [
  ['yes', '있음'],
  ['partial', '일부'],
  ['no', '없음'],
];

export const ITEMS: [ReadinessItem, string][] = [
  ['job_assignment', '업무분장 정리'],
  ['job_description', '직무기술서'],
  ['performance_data', '성과 측정 데이터'],
  ['evaluator_experience', '평가자의 평가 경험'],
];

export const VERDICTS: { key: Verdict; label: string; short: string; desc: string }[] = [
  { key: 'prerequisite_first', label: '선행과제 우선', short: '선행과제', desc: '업무분장·성과 데이터부터 정리' },
  { key: 'limited_pilot', label: '제한적 시범운영', short: '시범운영', desc: '일부 조건 보완하며 작게 시작' },
  { key: 'ready', label: '도입 가능', short: '도입 가능', desc: '4개 조건 모두 충족' },
];

export const label = <K extends string>(list: [K, string][], key: K) => list.find(([k]) => k === key)?.[1] ?? key;
export const verdictLabel = (v: Verdict) => VERDICTS.find((x) => x.key === v)?.label ?? v;

export const CAUTION_TEXT =
  '평가 결과를 보상·승진에 반영하려면 도입 전에 확인하세요: 취업규칙·평가규정 정비, 이의신청 절차, 성과급·인상 재원';

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}
