import { verdictLabel } from '../lib/labels';
import type { Verdict } from '../lib/types';

/** 판정 배지 — 가이드의 상태 배지 3종에 대응: 선행과제=검토 중(코랄) · 시범운영=작성 중(라임) · 도입 가능=완료(세이지) */
export function VerdictPill({ verdict, short }: { verdict: Verdict; short?: boolean }) {
  const text = verdictLabel(verdict);
  return <span className={`pill pill-${verdict}`}>{short ? text.replace('제한적 ', '') : text}</span>;
}
