# HR Ready — 평가제도 도입 준비도 진단

# 1. 배포 URL

| 구분 | 주소 |
|---|---|
| 웹 사이트 | https://hr-ready-web-li4p.onrender.com |
| 백엔드 API | https://hr-ready-api-li4p.onrender.com (상태 확인: `/health`) |

> ⚠️ **가상 데이터 전용**입니다. 실제 회사 정보를 입력하지 마세요.
> 무료 서버라 15분 이상 사용이 없으면 잠들고, 첫 접속 시 10초~1분 정도 걸릴 수 있습니다. "서버에 연결할 수 없어요"가 뜨면 잠시 후 새로고침하세요.

# 2. APP 소개

인사기획 전담자가 없는 중소기업 인사담당자가 **평가제도를 도입해도 되는지** 4가지 준비도로 진단하고, 판정 근거와 재진단 이력을 남기는 웹 앱입니다.
"기업 맞춤형 인사평가제도 설계 에이전트"의 첫 단계(MQ01)입니다.

### 판정 규칙

| 판정 | 조건 (위에서부터 적용) |
|---|---|
| **선행과제 우선** | 업무분장 또는 성과 측정 데이터가 '없음' |
| **제한적 시범운영** | '일부'가 1개 이상, 직무기술서 '없음', 평가자 경험 없음 중 하나 |
| **도입 가능** | 그 외 (4개 조건 모두 충족) |

- 평가 목적에 보상·승진이 있으면 규정·이의신청·재원을 먼저 확인하라는 **주의 안내**를 함께 표시합니다.
- 판정은 AI 없이 정해진 규칙으로 계산하며, 결과는 "초기 설계 가설"로 안내합니다.

### 구성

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
- **권한은 DB(RLS)가 막습니다.** 백엔드는 비밀 키 없이 사용자 본인의 토큰으로 DB에 접근하므로, 다른 계정의 회사·진단은 조회되지 않습니다.
- 진단 이력은 추가만 가능하고 수정·삭제할 수 없습니다.

### 검증 결과

| 항목 | 결과 |
|---|---|
| DB 단위 테스트 (판정 규칙, 입력 검증, 조작 무시, 계정 격리) | 23 / 23 통과 |
| 계정 2개 RLS·격리 테스트 (배포 API 대상) | 19 / 19 통과 |
| 완성 기준: 배포 주소에서 진단 3회 → 최신순 이력, 새로고침 유지, 다른 계정 차단 | 통과 |
| 비정상 사용 (없는 계정·빈 비밀번호 로그인, 없는 주소, 큰 요청 등) | 통과 |

자세한 내용: [`docs/5_VERIFICATION.md`](docs/5_VERIFICATION.md), [`docs/4_FINAL_CHECKLIST.md`](docs/4_FINAL_CHECKLIST.md)

# 3. APP 사용 방법

### ① 회원가입·로그인

이메일과 비밀번호로 가입합니다. 비밀번호는 8자 이상이고 영문 대문자·소문자·숫자·특수문자를 모두 포함해야 합니다.

![로그인 화면](docs/images/01_login.jpg)

### ② 회사 등록

처음 로그인하면 회사 등록 화면이 나옵니다. 가상의 회사명과 업종을 입력합니다. 회사는 계정당 1곳만 등록할 수 있고, 등록 후에는 회사 정보에서 확인합니다.

![회사 정보 화면](docs/images/02_company.jpg)

### ③ 진단 입력

**진단하기**에서 지금 시점의 임직원 수·부서 수·성장단계, 평가 목적(복수 선택), 준비도 4가지를 고르고 **진단 실행**을 누릅니다. 두 번째 진단부터는 지난 진단값이 미리 채워집니다.

![진단 입력 화면](docs/images/03_diagnose.jpg)

### ④ 진단 결과

판정 단계, 충족 항목 수, 준비도 항목별 근거와 판정에 영향을 준 항목이 표시됩니다. 평가 목적에 보상·승진이 있으면 아래에 **도입 전 확인** 안내가 나옵니다.

![진단 결과 화면](docs/images/04_result.jpg)

### ⑤ 진단 이력

지금까지의 진단이 최신순으로 쌓입니다. 판정별 건수를 위에서 보고, 행을 누르면 그때의 결과를 다시 볼 수 있습니다. 선행과제를 해결한 뒤 **진단하기**로 다시 진단하면 새 이력으로 남습니다.

![진단 이력 화면](docs/images/05_history.jpg)

### ⑥ 모바일

모바일에서는 메뉴가 왼쪽 서랍으로 접히고, 표는 카드 형태로 바뀝니다.

<img src="docs/images/06_mobile.jpg" alt="모바일 진단 결과 화면" width="320">

# 4. github 폴더 구조

```
.
├── README.md            서비스 소개 (이 문서)
├── CLAUDE.md            AI 작업 규칙
├── retrospective.md     회고
├── render.yaml          Render 배포 설정 (백엔드 + 정적 사이트)
├── server/              백엔드 API (Express, TypeScript)
│   ├── src/             서버, 인증, API, 입력 검증, 오류 처리
│   └── scripts/         계정 격리(RLS) 테스트
├── web/                 프론트 (React, Vite)
│   └── src/             화면(pages), 공통 컴포넌트, API·인증
├── supabase/
│   ├── migrations/      스키마·RLS·판정 트리거
│   └── tests/           DB 단위 테스트
└── docs/                계획·기술·검증 문서 (목록: docs/README.md)
    └── images/          README 화면 캡처
```

| 문서 | 내용 |
|---|---|
| [`docs/README.md`](docs/README.md) | 문서 목록과 작업별로 읽을 문서 |
| [`docs/0_DESIGN.md`](docs/0_DESIGN.md) | 설계 원칙, 6개월 로드맵, 결정 기록 |
| [`docs/1_PRD.md`](docs/1_PRD.md) | 범위, 판정 규칙, Must, 완성 기준, 검증 기록 |
| [`docs/2_TECH_SPEC.md`](docs/2_TECH_SPEC.md) | 구성, 데이터 구조, 권한, API, 환경변수 |
| [`docs/3_WORK_UNITS.md`](docs/3_WORK_UNITS.md) | 단위 작업 순서와 작업별 완료 확인 |
| [`docs/4_FINAL_CHECKLIST.md`](docs/4_FINAL_CHECKLIST.md) | 최종 점검, 운영 전 미구현 항목 |
| [`docs/5_VERIFICATION.md`](docs/5_VERIFICATION.md) | 테스트 방법과 결과 |

### 로컬 실행

Node 22 이상과 Supabase 프로젝트가 필요합니다.

1. `supabase/migrations/`의 SQL을 순서대로 Supabase 프로젝트에 적용합니다.
2. `server/.env.example` → `server/.env`, `web/.env.example` → `web/.env.local`로 복사하고 Supabase 주소와 **공개(publishable) 키**를 넣습니다.
3. 실행합니다.

```bash
npm --prefix server install && npm --prefix server run dev   # API: http://localhost:8787
npm --prefix web install && npm --prefix web run dev         # 웹: http://localhost:5173
```

계정 격리 테스트: `npm --prefix server run rls-test` (계정 2개 필요, 비밀번호는 터미널에서만 입력)
