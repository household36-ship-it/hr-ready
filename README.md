# HR Ready — 평가제도 도입 준비도 진단

인사기획 전담자가 없는 중소기업 인사담당자가 **평가제도를 도입해도 되는지** 4가지 준비도로 진단하고, 판정 근거와 재진단 이력을 남기는 웹 앱입니다.
"기업 맞춤형 인사평가제도 설계 에이전트"의 첫 단계(MQ01)입니다.

**배포 주소:** https://hr-ready-web-li4p.onrender.com

> ⚠️ 가상 데이터 전용입니다. 실제 회사 정보를 입력하지 마세요.
> 무료 서버라 15분 이상 사용이 없으면 잠들고, 첫 접속 시 10초~1분 정도 걸릴 수 있습니다. "서버에 연결할 수 없어요"가 뜨면 잠시 후 새로고침하세요.

## 무엇을 하나

회원가입·로그인 → 회사 등록(계정당 1곳) → 진단 정보 입력 → 판정과 근거 확인 → 진단 이력에서 다시 보기 → 선행과제 해결 후 재진단

| 판정 | 조건 (위에서부터 적용) |
|---|---|
| **선행과제 우선** | 업무분장 또는 성과 측정 데이터가 '없음' |
| **제한적 시범운영** | '일부'가 1개 이상, 직무기술서 '없음', 평가자 경험 없음 중 하나 |
| **도입 가능** | 그 외 (4개 조건 모두 충족) |

평가 목적에 보상·승진이 있으면 규정·이의신청·재원을 먼저 확인하라는 **주의 안내**를 함께 표시합니다.
판정은 AI 없이 정해진 규칙으로 계산하며, 결과는 "초기 설계 가설"로 안내합니다.

## 구성

```
브라우저 (React 정적 사이트) ──▶ 백엔드 API (Express) ──▶ Supabase Postgres (RLS)
        └────────── 로그인 ──────────────────────────▶ Supabase Auth
```

| 구분 | 기술 | 배포 |
|---|---|---|
| 프론트 | React 19, React Router, Vite, TypeScript | Render 정적 사이트 |
| 백엔드 | Node 22, Express 5, zod, TypeScript | Render 웹 서비스 |
| DB·인증 | Supabase (Postgres, Auth) | Supabase |

- **판정은 DB 트리거가 계산**합니다. 화면이나 API가 보낸 판정값은 무시됩니다.
- **권한은 DB(RLS)가 막습니다.** 백엔드는 비밀 키 없이 사용자 본인의 토큰으로 DB에 접근하므로, 다른 계정의 회사·진단은 DB 단계에서 조회되지 않습니다.
- 진단 이력은 추가만 가능하고 수정·삭제할 수 없습니다. 판정 규칙 버전을 함께 저장해, 규칙이 바뀌어도 과거 결과가 그대로 남습니다.

## 검증 결과

| 항목 | 결과 |
|---|---|
| DB 단위 테스트 (판정 규칙, 입력 검증, 조작 무시, 계정 격리) | 23 / 23 통과 |
| 계정 2개 RLS·격리 테스트 (배포 API 대상) | 19 / 19 통과 |
| 완성 기준: 배포 주소에서 진단 3회 → 최신순 이력, 새로고침 유지, 다른 계정 차단 | 통과 |
| 약한 비밀번호 가입 → 서버 거부 | 통과 (422) |

자세한 방법과 기록은 [`docs/5_VERIFICATION.md`](docs/5_VERIFICATION.md)에 있습니다.

## 문서

| 문서 | 내용 |
|---|---|
| [`docs/1_PRD.md`](docs/1_PRD.md) | 범위, 판정 규칙, Must, 완성 기준, 검증 기록 |
| [`docs/0_DESIGN.md`](docs/0_DESIGN.md) | 설계 원칙, 6개월 로드맵 |
| [`docs/2_TECH_SPEC.md`](docs/2_TECH_SPEC.md) | 구성, 데이터 구조, 권한, API, 환경변수 |
| [`docs/3_WORK_UNITS.md`](docs/3_WORK_UNITS.md) | 단위 작업 순서와 작업별 완료 확인 |
| [`docs/4_FINAL_CHECKLIST.md`](docs/4_FINAL_CHECKLIST.md) | 최종 점검, 운영 전 미구현 항목 |
| [`docs/5_VERIFICATION.md`](docs/5_VERIFICATION.md) | 테스트 방법과 결과 |

## 로컬 실행

Node 22 이상과 Supabase 프로젝트가 필요합니다.

1. `supabase/migrations/`의 SQL을 순서대로 Supabase 프로젝트에 적용합니다.
2. `server/.env.example` → `server/.env`, `web/.env.example` → `web/.env.local`로 복사하고 Supabase 주소와 **공개(publishable) 키**를 넣습니다.
3. 실행합니다.

```bash
npm --prefix server install && npm --prefix server run dev   # API: http://localhost:8787
npm --prefix web install && npm --prefix web run dev         # 웹: http://localhost:5173
```

계정 격리 테스트: `npm --prefix server run rls-test` (계정 2개 필요, 비밀번호는 터미널에서만 입력)

## 폴더

```
server/     백엔드 API, RLS 테스트 스크립트
web/        프론트
supabase/   마이그레이션(스키마·RLS·판정 트리거), DB 테스트
docs/       설계·기술·검증 문서
render.yaml Render 배포 설정
```
