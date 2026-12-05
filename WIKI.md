# Toolhub — 회원가입 없이 바로 쓰는 무료 웹 도구 모음

> **한 문장 요약**: 가격 비교부터 글자수 세기까지, 생활 속 계산과 변환을 브라우저에서 바로 처리하는 무료 웹 도구 모음. 설치도 회원가입도 필요 없습니다.

| 항목 | 값 |
|------|-----|
| slug | `hub` |
| 아키타입 | pure-static |
| 상태 | launched |
| 배포 | Cloudflare Worker `toolhub` · https://tool-hub.me/ (모노레포 rayvoidx/toolhub, main push = Workers Builds 배포) |
| 최종 갱신 | 2026-09-16 |
| 기준 커밋 | 6a31c092 |

## 1. 쉽게 이해하기
<!-- 비유 한 개 + "이것은 무엇인가" + "누가, 언제 쓰나" -->
필요할 때마다 쓸만한 무료 웹 도구를 찾아 헤매는 게 번거롭다 — 생활 속 작은 계산과 변환이 필요한 모든 사람가 쓴다.

## 2. 탄생 배경
<!-- 백로그의 어떤 아이디어에서 출발했고, 왜 지금 만들었나. 파생이면 원본과의 차이(기획 방향성) 명시 -->
백로그 `hub` 항목(priority 1)에서 출발. docs/HOSTING.md 의 3계층 구조(실험층 → 허브층 → 승격층) 중
허브층을 채우는 서비스로, unit-price(1호 서비스) 런칭 직후 두 번째로 파이프라인에 태웠다.
콘텐츠(도구 소개 글 + FAQ)가 쌓여야 AdSense 승인이 쉬워지므로, 단순 링크 목록이 아니라
사용법·활용 예시를 갖춘 콘텐츠 페이지로 기획했다.

| 시기 | 사건 | 의미 |
|------|------|------|
| 2026-07-09 | 스탬핑 | 팩토리 파이프라인 시작 |
| 2026-07-09 | 빌드 | 도구 디렉토리(카드 검색) + 사용법 콘텐츠 + FAQ 4개 구현 |

## 3. 도구의 동작
<!-- 핵심 입력 → 처리 → 출력 흐름. 상태는 어디 저장되나(localStorage 키 목록) -->
- 입력: 없음(계산형 도구 아님). 유일한 상호작용은 도구 카드 검색창(`#tool-search`) — 카드의
  `data-name`(이름+키워드)과 부분 일치하는 카드만 남기고 나머지는 `hidden` 처리한다.
- 처리: `ontology/services.yaml` 의 `status: launched` 서비스를 카드로 하드코딩한다
  (빌드타임 정적 HTML — 별도 API 호출·빌드 스텝 없음). 카드 블록은 `index.html` 안
  `<!-- MAINTAIN:CARDS-START -->` ~ `<!-- MAINTAIN:CARDS-END -->` 주석으로 감싸,
  새 도구가 launched 되면 `/maintain` 이 이 블록에 카드를 추가하도록 표시해 두었다.
- 출력: 카드 클릭 시 해당 서비스의 배포 URL로 이동. 검색 결과가 0건이면 `#tool-empty`
  안내 문구("검색 결과가 없습니다...")를 명시적으로 노출한다(조용한 실패 금지).
- 상태 저장: 없음. 검색어는 페이지 새로고침 시 초기화되며 localStorage/URL 파라미터를 쓰지 않는다
  (테마 토글만 셸 공통 로직이 `hub:theme` 키로 저장).
- 콘텐츠: 도구 사용법·활용 예시(단위가격 계산기 실사용 시나리오), "만든 사람의 다른 서비스"
  섹션(외부 링크: isitai.me — AI 생성 이미지/딥페이크 판별 도구).

## 4. 기술 구성
- 템플릿 버전: 1.0 (templates/web-app)
- 스택: 바닐라 HTML/CSS/JS, 빌드 스텝 없음, PWA(설치 가능)
- 외부 의존: 없음 (도구 목록은 빌드 시점에 정적 HTML로 하드코딩, 런타임 API 호출 없음)

## 5. 배포와 운영
- 배포: 모노레포 rayvoidx/toolhub main push = Cloudflare Workers Builds 자동 배포 (docs/HOSTING.md)
- 확인 방법: https://tool-hub.me/ 접속 → 도구 1회 실행 → 콘솔 에러 0 확인
- 롤백: 직전 커밋으로 revert push
- 색인 규칙 (2026-12-05, `worker/indexing.test.mjs` 가 CI 에서 강제): 홈과 카테고리 허브에는 색인 가능한(robots noindex 가 없는) 도구만 싣는다.
  도구가 3개 미만인 허브는 `noindex, follow` 를 달고 sitemap 에서 빼며, 홈의 '전체 보기' 링크도 걷는다(그 도구 카드는 홈에 남긴다).
  sitemap 에는 noindex 페이지를 넣지 않는다. 팩토리 생성기(홈 카드·카테고리 허브·sitemap)를 다시 돌린 뒤에도 이 테스트가 통과해야 배포한다.

## 6. 사건 파일
<!-- 런칭 후 발생한 문제와 해결을 날짜와 함께 박제. "사고가 아키텍처를 만든다" -->
- **2026-07-10 — 글로벌 i18n 도입 (반전 결정)**: 사용자 지시("toolhub 는 글로벌 겨냥,
  세계 인구 70%가 쓰는 모든 언어")로 기본 언어를 ko → en 으로 전환하고 14개 언어
  스위처(js/i18n.js + js/locales.js, 세계 인구 ~75% 커버)를 탑재했다. ar·ur 은 RTL 렌더.
  언어 결정: `?lang=` → localStorage(`hub:lang`) → 브라우저 언어 → en.
  카드 검색은 data-name(영·한) + 표시 언어 textContent 를 함께 매칭하도록 변경.
  이후 새 도구 등재 시 locales.js 전 언어에 `tool.<slug>.*` 키를 같은 커밋에서
  추가해야 한다(게이트 F-4, docs/I18N.md). 한국어 baked SEO 를 잃는 대신 글로벌
  기본을 얻는 트레이드오프 — 언어별 정적 페이지 + hreflang 은 지표 검증 후 승격 과제.
- **2026-07-10 — tool-hub.me 도구 경로 전면 404 장애 (원인·수리 박제)**: 커스텀 도메인
  연결이 'DNS → GitHub Pages'가 아니라 'Workers 커스텀 도메인 → toolhub Worker'로
  구성됐는데, Worker 가 허브 자산만 서빙해 `/​<slug>/` 가 전부 404. 동시에 허브 레포의
  CNAME 파일 때문에 github.io 쪽은 301 → tool-hub.me 로 회송 = **모든 도구가 외부에서
  접속 불가**. 수리(d8741cc): ① worker/index.js — 자산에 없는 경로를 rayvoidx.github.io
  로 프록시(새 도구 자동 편입, 재배포 불필요) ② CNAME 제거(301 루프 해소) ③ .assetsignore
  신설 — 기존 배포가 `/.git/config` 를 200 으로 노출하던 문제 차단. 수리 후 10개 도구
  전부 200 실측. **재발 방지: CNAME 파일을 절대 되살리지 말 것, 서비스 레포는 공개 유지.**
- **2026-09-07 — AdSense "가치가 별로 없는 콘텐츠" 정책 위반 (원인·수리 박제)**: 사이트 검토가
  저가치 콘텐츠로 반려됐다. 진단: ① 8/27~30 도입한 언어별 정적 페이지 /<slug>/{ko,ja,es}/ 966종이
  <title>·meta 만 번역되고 정적 HTML 본문(UI 라벨·가이드·FAQ)은 영어 원문 — 번역은 런타임 JS
  (locales.js + lazy guide-i18n.js)로만 일어난다. 사이트맵 1308 URL 중 984 개가 영어 페이지의 중복이면서
  `<html lang>` 선언만 다른 상태. 번역 자체도 에이전트 자동 번역(사람 검수 없음)이라 구글 스팸 정책의
  "검수 없는 자동 번역 콘텐츠"에 해당. ② hreflang 이 13언어 `?lang=` URL 을 언어 버전으로 선언 — 같은 HTML
  이고 robots.txt 가 차단하는 URL. ③ macOS 복사 잔재("index 2.html"·"privacy 2.html"·"sw 2.js" 등) 159파일
  (35종 도구)이 배포 트리에 커밋돼 라이브 노출 — 정합성 게이트가 hub 루트만 검사하던 사각. ④ 홈 ItemList
  스키마 numberOfItems 109 (실제 328). 수리(hub 7a2f723c): 언어 하위 페이지 전량 삭제 +
  STATIC_LANGS=[] · hreflang 전면 제거(도구·홈·카테고리 — gen-hreflang/gen-lang-pages/gen-category-pages
  동일 규칙) · 잔재 159 삭제 + check-consistency 가 도구 디렉터리 잔재·폐기 언어 디렉터리까지 검출 ·
  worker 301 /<slug>/(ko|ja|es)/ → /<slug>/?lang=xx · ItemList 328. 사이트맵 1308 → 342.
  **재발 방지: 색인 대상 페이지는 정적 HTML 본문이 그 언어여야 한다 — JS 스왑 의존 페이지를 언어 버전으로
  내지 않는다. 자동 번역은 런타임 스위처 UX 로만 쓴다. 배포 전 check-consistency 필수.**
  잔여 후보: H1 중복 쌍 3(binary-text-conv/binary-translator · hourly-to-salary-calc/hourly-to-salary ·
  protein-calc/protein-intake-calc) — /maintain 에서 통합(sunset+301) 판정. AdSense 재검토 요청은 콘솔 수동.
- **2026-09-08 — 중복 도구 쌍 3 통합(sunset)**: 9/7 저가치 판정 수리의 잔여 후보. H1·검색 의도가 완전히 같은
  쌍 — hourly-to-salary → hourly-to-salary-calc(본문 665→1035단어) · protein-calc → protein-intake-calc(키워드
  slug·선런칭) · binary-translator → binary-text-conv(2진 전용 → 2진·16진·10진 상위집합). 배포 트리 3종 제거,
  홈 타일·ItemList·locales 14언어 키 42개 제거, worker SUNSET 맵 301(하위 경로·쿼리 보존), 레지스트리
  status: sunset + sunset_redirect(SCHEMA 명문화), 소스·SERVICE.yaml·WIKI 보존. check-consistency 가 sunset 을
  "배포 없음 정상 / 배포 잔존 🔴" 로 판정. 도구 328 → 325. **이후 sunset 은 이 절차 그대로**(maintenance.md §Sunset).
- **2026-09-09 — 서비스워커가 배포를 삼키고 있었다 (최중대 결함 박제)**: 전수 감사 중 발견. 템플릿
  `templates/web-app/sw.js` 가 **cache-first + 고정 캐시 이름**(`var CACHE = "<slug>-v1"`, 런칭 이후 한 번도
  안 올림, 325종 전부 v1)이었다. `caches.match(req).then(hit => hit || fetch(req))` 는 캐시에 있으면 네트워크를
  아예 보지 않으므로, **한 번이라도 도구를 연 방문자는 그때의 HTML/JS 에 영구 고정**된다. 2026-07 이후의 모든
  수리 — i18n 도입·퍼머링크 토큰 유출 보안수정(8/26)·CSP 강화·디자인 v2~v4·hreflang 제거(9/7)·sunset 301(9/8)
  — 이 재방문자에게 한 번도 닿지 않았다. "배포했으니 됐다"가 거짓이었던 것(철칙 5 조용한 실패의 최악 형태).
  수리: `factory/gen-sw.js` 신설 — HTML 내비게이션 network-first(재방문자가 항상 최신 배포를 봄),
  동일 출처 정적 자산 stale-while-revalidate(빠르면서 스스로 회복), 교차 출처 미개입, 캐시 세대 v2 로 올려
  오염된 v1 캐시를 activate 에서 일괄 삭제. 570파일 재작성 + 스탬프 템플릿 동반 수정(신규 도구 재발 방지)
  + pipeline-post 편입. **교훈: 정적 사이트에서 cache-first 서비스워커는 배포 파이프라인을 무력화한다.
  HTML 은 반드시 network-first, 캐시 이름에 세대를 넣고 전략 변경 시 올린다.**
- **2026-09-09 — 관련도구 JS 97% 감량**: `related.js` 가 링크 4개를 그리려고 CATALOG 전체(325종 × 14언어 이름
  = 142KB)를 325개 파일에 통째로 인라인해 페이지마다 ~200KB 를 받게 하고 있었다. 형제 선택 규칙이
  결정적(알파벳 회전)이라 빌드 시점에 확정 가능 — `gen-link-graph.js` 가 그 도구의 형제 4종만 싣도록 변경.
  200,773 → 5,668 바이트(도구당 −195KB). baked 정적 링크와 런타임 SIBS 가 325/325 완전 일치 실측 검증.
- **2026-09-09 — SERP 스니펫 절단 정합화**: meta description 이 165자를 넘는 도구 104종(최대 464자),
  `csv-diff` 는 `<title>` 이 130자("제목 — 설명"이 통째로 title 에 들어간 스탬핑 사고). 구글이 문장 중간에서
  자르게 두지 않고 `factory/gen-meta-fit.js` 가 160자 이내 마지막 문장 경계에서 끊는다(title 62자, " — "
  조각 단위). og/twitter 설명·locales `en` 블록까지 쌍 갱신(철칙 2). 200파일 description·2파일 title 정리.
  한계 박제: 비영어 로케일은 건드리지 않는다 — 크롤러가 보는 건 baked EN 이고 CJK 는 문장 경계 규칙이 달라
  기계 절단이 번역을 훼손한다.

- **2026-09-14 — 전면 개선 패스: 성능·AdSense 준비·UX 결함 (Lighthouse 실측 기반)**: 사용자 지시("전체 개선 + AdSense 등록되도록 SEO").
  진단(모바일 LH, 라이브): 홈 perf 57 (LCP 9.1s) · 도구 83 (LCP 3.9s). 원인 ① 홈 `js/locales.js` 14언어×325도구 = 933KB(br 247KB)
  렌더 차단(1,060ms) ② 홈 AdSense 로더가 미승인 상태에서 ~250KB 서드파티 JS(adsbygoogle·show_ads_impl·sodar) + 3rd-party 쿠키 +
  doubleclick 403 ③ body 끝 동기 스크립트 6종 파서 차단(460ms) ④ `<meta charset>` 이 동의모드/GTM 인라인 뒤(첫 1024바이트 위반)
  ⑤ 도구 171페이지 ca-pub-0000000000000000 플레이스홀더(스탬핑 잔재) ⑥ 홈 `data-theme="dark"` 강제(도구 321종은 auto) → 다크에서
  액센트 링크 3:1, 라이트에서 카테고리색 "View all" 3:1 (WCAG FAIL) ⑦ 도구 푸터가 도구별 privacy.html(10종 한국어 잔존)만 링크 —
  About/Contact/Terms 는 홈 한 단계 뒤 ⑧ state 8종 `stage: qa` 잔존(레지스트리 launched·배포 존재).
  수리: `gen-hub-locales.js`(진본 카탈로그 → `js/locales/<lang>.js` 14분할, i18n.js 허브 변형이 en 동기 + 나머지 lazy) ·
  `gen-html-fit.js`(charset 첫 자식·`<meta name="google-adsense-account">` 1,724페이지·플레이스홀더 256 치환·로더 config
  `adsense_loader` 토글 OFF·셸 스크립트 defer 571) · `gen-footer-nav.js`(푸터 About·Contact·Terms·Privacy 허브 1벌 570파일 +
  locales 14언어 키 557파일) · `--link` 토큰(라이트 액센트 55%+잉크, 다크 45%+화이트 — 82액센트 최악 4.95:1) · 홈 auto 테마 ·
  "View all" 에 sr-only 카테고리명. 세 생성기 pipeline-post 편입(15→18단계), deploy-tools/gen-category-pages 는 GTM 블록을
  마커로 추출(charset 앞 슬라이스 의존 제거). 검증: 표준 15/15 샘플·심층 전수 325/325, i18n 게이트 552/556(FAIL 2쌍 csv-diff·dividend-calc 는
  기존 죽은 마크업 64키 — 별건), 로컬·라이브 실브라우저(ja/ar lazy 로드·RTL·검색·계산·푸터·콘솔 0), 정합성 OK.
  결과(라이브 LH 모바일): 홈 perf 57→89 · SEO 92→100 · a11y 95→100 · BP 71→96, LCP 9.1→3.3s, 전송 829→345KB;
  도구 perf 83→90 · a11y 96→100, LCP 3.9→3.4s. hub 6a31c092.
  **남은 병목 = GTM(gtm.js+게이트웨이 253KB)**. **별건 발견(레포 밖)**: GTM Google 태그 ID 가 "G-S9LBSQR5W9, GT-MKP9B7GT" 두 개 병기 →
  게이트웨이 `/9xr5/` 400 (단일 ID 는 200 실측) → 전 페이지 콘솔 에러 2 + GA4 수집 hit 400. **GTM 콘솔에서 태그 ID 하나로 수정 필요(사용자).**
  AdSense 승인 후: config `adsense_loader: true` → pipeline-post 가 전 페이지 로더 ON.

- **2026-09-17 — 추가 개선 30분: 카테고리 본문·보안 헤더·csv-diff 크래시·i18n 백필**: ① 카테고리 랜딩 10종이 프로즈 83~116단어·FAQ 없음(AdSense 얇은 콘텐츠 후보)
  → `factory/cat-intro-data.js`(플래너 작성, 실제 타일 도구명만 언급) + gen-category-pages 가 문단 3·FAQ 3·FAQPage JSON-LD 렌더 → 475~503단어. ② 응답 보안 헤더 —
  worker `secure()`(HSTS·nosniff·referrer·permissions·XFO). **발견: 루트 자산(홈·정책·카테고리·css/js)은 워커를 거치지 않고 자산 계층이 직접 서빙**해 워커
  헤더가 안 닿는다 → `_headers` 파일로 동일 규칙(둘 다 라이브 실측, `/_headers` 자체는 404). ③ csv-diff `renderConfig()` 가 `bothPairs()`(객체 배열)를 인덱스로 써
  공통 열이 있으면 항상 TypeError — 샘플 버튼이 빈 문자열을 싣던 탓에 QA 가 못 잡던 실사용 크래시. 인덱스 재계산으로 수리(양 트리). ④ i18n 죽은 마크업 백필:
  csv-diff 108키·dividend-calc 75키 ×14언어(빌더 2 병렬), dividend-calc 배지 span 을 감싸던 훅 분리. 발견: 도구 내부 `t()` 래퍼 폴백이 "" 라 누락 키가 전 언어에서
  공백 렌더(csv-diff 47문구) — check-i18n 이 `I18N.t(` 만 스캔하던 사각. 로컬 `t("…")` 스캔을 경고로 추가 → **22종 잔존**(apy-calc·body-fat-calc·box-shadow-generator·
  cron-parser·date-add-calc·fuel-cost-calc·gpa-calc·gradient-generator·landed-cost-batch·oven-temp-conv·pace-calc·packing-list-cbm·paygap-report·pregnancy-due-date-calc·
  pregnancy-week-calc·random-word-gen·stock-ledger-recon·temp-conv·timesheet-batch-agg·timesheet-calc·vehicle-log-agg·wbs-progress-rollup) — 다음 유지보수 백필 대상.
  검증: CWV 전수 325(LCP p75 64ms·임계 초과 0·CLS 0 — defer 회귀 없음), 표준·심층 4/4, 정합성 OK, 실브라우저(카테고리 FAQ·언어 14·csv-diff en/ko 샘플 +1/−1/~2/=2·
  dividend-calc ko 훅 35·콘솔 0), 라이브 헤더·FAQ·수리본 확인, 카테고리 LH 모바일 perf 82/SEO 100/a11y 100/BP 96. hub 7dbbd709·23685236.

- **2026-10-13 — 전체 소스 분석·고도화 1시간 (리뷰어 4 병렬 + 함대 정적 스캔)**: ① **ux.js 분기 사고(최대 발견)** — 셸 공통 ux.js 에 진본이 없어 8/03
  리빌드가 137종을 v1 로 되돌린 뒤 v2.1·v2.2·보안수정·텔레메트리가 양쪽 변종에 각각 덧붙여져 아무도 분기를 못 봤다. 배포 137·진본 150 종이 공유·입력 기억·예시·
  방문 로그(홈 "최근 사용") 없이 두 달 운영, 템플릿은 v1(103줄). 수리: `factory/ux-canon.js` 진본 승격 + `gen-ux.js`(pipeline-post 편입) 288파일 전파.
  템플릿 i18n.js(경로 언어 감지·제목 추종·가이드 lazy 누락)·CSS(v1) 도 함대 캔온으로 동기. ② 보안(리뷰어): exchange-rate-conv `?amount=` 무제한 길이가
  2차 복잡도 천단위 regex 로 들어가 공유 링크 DoS 가능(50KB=1.3s 실측) → 32자 클램프; 워커 리다이렉트 4경로 보안 헤더 누락 + 폴백 오리진 외부 Location
  패스스루(오픈 리다이렉트 잠재) → secure() 래핑·호스트 허용목록. ③ a11y(리뷰어, WCAG 2.2): `#tool` 전체 aria-live 가 입력·325 타일 토글까지 낭독(검색 매
  키 폭주) → 제거하고 결과 영역만 라이브(ux 캔온), 홈 검색 결과 수 status(`#tool-count` "n / 325"), 스킵 링크 전 페이지(gen-html-fit + 캔온 CSS), 테마 토글
  aria-pressed(532 app.js), RTL 셰브런·"View all" 화살표 logical property. ④ SEO(리뷰어): 홈 og:image `.jpg`(부재, 라이브 404) → `.png` 2곳, 홈 ItemList 이름
  17건 절단 복원(도구 `<title>` 기준 재생성), BreadcrumbList 2단계 → 3단계(가시 크럼의 카테고리 href·텍스트 재사용, 567파일), 사이트맵 정책 페이지 URL 을
  캐노니컬과 같은 확장자 없는 형태로(check-consistency 허용 규칙 추가), 404 페이지 한국어·중복 robots 메타 정리. ⑤ 생성기(리뷰어): gen-faq-schema 절대경로
  하드코딩 제거, gen-freshness null 가드. ⑥ check-i18n 로컬 t() 스캔 오탐 — `t("tool.freq." + key)` 동적 접두어를 키로 오인(9/17 "22종 잔존"은 전부 오탐,
  빌더 2 가 백필 거부·근거 제시) → 리터럴 종료 앵커, 진짜 누락 0. 검증: 표준 15/15·심층 전수 325/325, 정합 OK, 실브라우저(a1c-calc v2 복원·스킵 링크·
  결과 aria-live·aria-pressed·ar RTL·검색 status, 콘솔 0). **교훈: 셸 공통 파일은 반드시 캔온+생성기 — 손 전파는 리빌드 한 번에 분기한다.**

- **2026-10-17 — 추가 30분: 드리프트 게이트·stage 어휘·크럼 대비 + 10/18 예약**: ① check-consistency 에 셸 공통 파일 드리프트 🔴 추가(ux.js=ux-canon,
  i18n.js=템플릿, css=style-canon 액센트 치환 — 10/13 사고 재발 방지, 주입 자가검증 통과) ② state 파일 `stage: launched`(155) → `launch`(SCHEMA·operator 어휘)
  통일 ③ 배포 후 LH: 홈 85/100/100/96(LCP 3.6s), a1c-calc 85/100/96/96 — 다크 테마 카테고리 크럼 칩 13px 대비 4.28:1 검출 → 캔온 라이트 60%+잉크(10색 최악 5.92)·
  다크 50%+화이트(7.33) → 325 CSS 재생성·배포(hub fef6e695). ④ 10/18 작업 예약: 로컬 세션 one-shot(09:03 KST) 등록. 클라우드 루틴은 GitHub 계정 미연결
  (401 github_token_missing)로 생성 불가 — 로컬 세션이 살아 있어야 실행된다(사용자가 /web-setup 로 연결하면 클라우드 폴백 가능).

- **2026-10-18 — 무인 예약 실행 1회차(launchd + claude -p, 09:03 KST): 주간 유지보수 + 레거시 ko 4종 i18n 이관**: 사람 개입 0 으로
  런북 v2 전 단계 그린 — 정합성 OK(325=325=325, 셸 드리프트 0) · QA 표준 15/15 · 심층 325/325 · 오라클 27/27 · CWV 325종 LCP p75 84ms 초과 0 ·
  프로덕션 6/6 200 · 신선도 만료 1(ppf-calc PPF 금리 10/1) → 재무부 9/30 고시 Q3 FY27 7.1% 유지 확인, valid_through 2027-01-01.
  개선 ① 레거시 ko 4종(age/dday/salary/tax-calc) i18n 1.1 이관 — locales.js 14언어 신설(age 51·dday 45·salary 64 서비스 키, tax +meta 2),
  전 문구 data-i18n 훅·lang-select·app.js t() 재렌더, check-i18n 4/4 PASS. 이관 중 발견: dday·tax guide-i18n.js 에 en 가이드 부재(13언어만) → 추가,
  공통 i18n.js 가 `lang==="en"` 을 baked 로 가정해 ko baked 페이지는 영어에서도 한국어 가이드 노출 → `BAKED=<html lang>` 기준으로 수정(559 전파,
  en baked 322종 동작 동일). ② ux-canon 4c: 입력 제약 위반 시 aria-invalid 자동 토글(WCAG 3.3.1), 도구 자체 값은 data-ux-invalid 로 구분(560 전파).
  gen-ux.js 가 i18n.js 도 전파(드리프트 게이트와 동일 기준). 변경 후 QA 표준 19/19 · 심층 325/325 · 실브라우저 age/dday en 전환·가이드 스왑·콘솔 0.
  hub 16b4ab35. **교훈: ko baked 레거시 i18n 이관은 locales 뿐 아니라 guide-i18n en 공백·공통 i18n.js 의 en=baked 가정까지 봐야 한다. 비대화형 `claude -p` 에서도 백그라운드 에이전트·알림 정상 — 무인 병렬 위임 가능(09:03 시작, 09:33 QA 완주).**

- **2026-11-01 — AdSense 심사 중 무가시 감사: 죽은 폴백 오리진 제거**: 실측 — 사이트맵 344 loc 전부 파일 존재·캐노니컬 일치·noindex 0, soft-404 없음(미존재 경로 5종 전부 404), 업타임 20/20 성공. 발견: 워커가 자산에 없는 모든 경로를 rayvoidx.github.io 로 프록시했는데 오리진은 /·/loan-calc/ 포함 전 경로 404(죽음) → 404 마다 외부 서브요청 1회·응답 0.37~0.8s(히트 0.19s). 수리: 폴백 제거, 미존재 경로는 바로 404.html(status 404, 보안 헤더, HEAD 본문 없음) — 오프라인 자가검증 10케이스·외부 서브요청 0. 미수리(별건·생성기 소관): 도구 314종 apple-touch-icon·manifest 의 icons/icon-192.png 부재(404 = 워커 호출), 도구 sw.js activate 가 타 도구·허브 캐시까지 전부 삭제, /services/<slug>/ 가 200 중복 URL(캐노니컬로 완화), 도구 페이지·자산 전량이 루트 자산이 아니라 워커 경유(무료 10만 req/일 소모), SERVICE.yaml deploy.host 가 github-pages 로 낡음.
- **2026-11-07 — 검색 진입 UX와 단일 PWA 기반**: 홈을 검색·실제 카테고리 필터·즐겨찾기·최근 사용 중심으로 개편하고 14언어 문구를 추가했다. 325개 도구는 같은 루트 매니페스트와 탐색·저장·설치 UI를 사용한다. 신규 스탬핑에도 적용하도록 `gen-app-shell.js`를 표준 체인에 넣었다. 기존 SW의 activate가 동일 출처의 다른 도구 캐시까지 삭제하던 결함을 도구별 namespace로 수정하고, 내용 기반 캐시 세대·96개 런타임 제한·고정 앱 셸을 적용했다. 실제 오프라인 시험에서 `index.html` 및 `offline.html`의 Cloudflare canonical 리다이렉트 응답이 `redirect=manual` 내비게이션에 재사용될 수 없음을 발견해 캐시 저장 시 새 Response로 정규화했다. Worker-first 라우팅으로 `/services/` 중복 URL의 301, 개인 필터 noindex, 정확한 404와 보안 헤더를 보장하고 죽은 GitHub 폴백을 제거했다. 검증: 회귀 10/10, 대표 도구 기능·심층 각 6/6, 모바일 14언어 overflow 0, 홈·기방문 계산기 오프라인 복원 및 미방문 페이지 안내 통과. Android 패키지·서명·assetlinks는 실제 앱 ID 결정 후 설정한다.

- **2026-11-17 — UI/UX 품질 고도화**: 모바일 첫 도구 위치를 390px 한국어 첫 방문 기준 791→551px로 개선하고, 전체 카테고리 선택 상자·카드 가독성·44px 주요 터치 영역을 적용했다. 기호 검색 전부 매칭 오류를 수정하고 이름 일치 우선 순위와 DOM/키보드 순서를 맞췄다. 필터 전환은 뒤로가기, 즐겨찾기는 확인·실행 취소·저장 실패 처리·포커스 보존을 제공한다. 언어/테마를 페이지 간 유지하고 lazy 언어 경합을 방지한다. 공통 Escape가 계산기 전체 입력을 지우던 동작을 제거했다. 회귀 19/19, 브라우저 23/23, 대표 도구 기능·심층 각 6/6, 14언어×320/390/768/1440px 가로 넘침 없음. 신규 템플릿에도 캔온/생성기로 반영. 기록: docs/worklog/261117_toolhub_ui-ux-quality.html.

- **2026-11-18 — Codex 11/07·11/17 작업 수습 + origin 10커밋 합류 (프로덕션 ↔ git 괴리 해소)**: Codex 두 회차는 Wrangler 직배포(06d641ed·15f934bb)만 하고
  커밋·푸시를 안 해 팩토리 964·허브 1345 파일이 작업 폴더에만 있었고, 허브 origin/main 에는 그 사이 타 세션 10커밋(10/24~11/05: Pocket 워크스페이스·원본 가이드·검색 우선 히어로·
  워커 수정 4건)이 있었다. 라이브 = Codex 트리(unit-price md5 일치) → origin 의 /guides/·/workspace/ 는 라이브 404, /constructor/ 301 버그·og-image.png 404 는 라이브 잔존.
  다음 main push 가 Workers Builds 로 Codex 작업을 되돌릴 위험. 수습: Codex 트리를 브랜치에 커밋 → origin/main 머지(충돌 19 = 생성물·홈·검색·WIKI·워커, 전부 Codex 우선) →
  워커에 origin 의 `Object.hasOwn(SUNSET)`·아이콘/og 자산 폴백 포팅, 홈에 프로모 2종(Pocket·한국어 가이드) + 검색 중 접기(`is-searching`, hub-directory 캔온에 편입 — app.js 는
  생성물이라 직접 패치가 재생성에 지워짐), WIKI 합집합, 검색 테스트를 Codex 검색 API 기준으로 재작성. 팩토리: gen-sitemap 루트 페이지 자동 편입(guides/·workspace/, 344 URL),
  check-consistency 하위 경로 허용. 검증: 워커 테스트 11/11, 앱 플랫폼 19/19, ui-experience 23/23(로컬 wrangler dev), 표준 15/15, 심층 전수 325/325, i18n 1087키 패리티, 정합 OK.
  **교훈: 다른 도구(Codex)로 작업할 때도 커밋·푸시까지가 배포다 — 직배포만 하면 다음 git 배포가 되돌린다. 생성물(js/app.js 등)은 캔온을 고친다.**

- **2026-11-18 (2) — Codex 앱셸 이후 Lighthouse 회귀 수리**: 라이브 LH 모바일 홈 86/100/90/96 · 도구 76/100/93/96 — a11y 항목 4종 수리. ① 헤더 설치 버튼이 좁은 폭에서
  라벨 span `display:none` → 접근 가능한 이름 없음(button-name) → app-shell 캔온의 텍스트 적용 루프가 버튼에도 `aria-label` 부여(583 페이지 toolhub.js). ② 홈 카테고리 제목 h3 →
  h2(heading-order, h1 다음). ③ 가이드 프로모 킥커 `var(--accent)` 2.79:1 → `var(--link)`. ④ `.btn` 흰 글자가 액센트 82종 중 21종(앰버·시안·에메랄드)에서 4.5:1 미달(LH 4.09) →
  캔온 `--btn-bg` 토큰 신설, gen-restyle 이 액센트별로 잉크를 5% 단위 혼합해 AA 통과하는 첫 값을 주입(59종 어두워짐, 최악 4.51, 나머지 액센트 그대로), check-consistency 드리프트
  게이트에 토큰 반영. ⑤ 라벨 없는 `<select>` 5종(loan-calc term-unit·cap-rate rentper·csv-diff cd-tol-mode·molar-mass sample-unit·ppi diag-unit) aria-label(양 트리).
  검증: 테스트 30/30, ui-experience 23/23(wrangler dev), 표준 10/10·심층 10/10, i18n·정합 OK. 교훈: SW stale-while-revalidate 때문에 로컬 재검증 시 SW·캐시를 지우고 봐야 한다.

- **2026-11-21 — AdSense 재심사 대비: 언어 자동 전환 폐기·얇은 페이지 noindex·도구 수 정정**: 브라우저 언어(navigator.languages)만으로 본문 전체를
  검수 없는 자동 번역으로 바꾸던 동작을 폐기했다. 언어는 `?lang=` 또는 스위처 선택(새 키 `toolhub:lang-choice`, 옛 키는 자동 감지값이 섞여 있어 버림)으로만
  바뀌고, 없으면 페이지의 baked `<html lang>`. 허브 i18n.js·도구 325종(템플릿 → gen-ux.js)·카테고리 10종·offline.js 동일 규칙. /workspace/·한국어 전용 /guides/ 와
  가이드 3종 noindex, gen-sitemap 이 noindex 페이지를 건너뜀(344 → 339 URL). About 도구 수 "two hundred" → 325. i18n.js 가 바뀌었으므로 gen-sw.js 재실행으로
  SW 캐시 세대 560개 갱신(허브 8ced8e43e5a2 → 80ca7b2f29f1) — 재방문자에게 새 i18n.js 가 닿게 함(9/09 교훈). hub 819e9b39·837ba4a9, 팩토리 2a4eb03e·8cb55843.
  검증: 정합 OK, 앱 플랫폼 10/10·UI 선호 12/12·워커 11/11. 라이브(push 후 약 2분 반영, 헤드리스 ko-KR 클린 프로필): /loan-calc/ 영어 원문 렌더, `?lang=ko` 한국어 전환,
  noindex 5페이지 확인, sitemap 339 loc·해당 페이지 부재, 홈·btu-calc·random-number-gen 콘솔 에러는 기지의 GTM `/9xr5/` 400 뿐, ads.txt 200 text/plain.

- **2026-11-22 — 색인 비율 조정: 도구 85종만 색인, 240종 noindex (AdSense 스케일 콘텐츠 대응)**: 사이트맵 349 URL 중 직접 쓴 글은 가이드 9편뿐이고
  나머지는 한 템플릿의 도구 325종이었다. `factory/gen-index-tiers.js --classify` 가 재현 가능한 규칙으로 `docs/index-tiers.json`(slug·tier·reason·metrics)을 만든다:
  K1 색인 가이드가 링크한 도구 37 → keep / N1 답변 상자류(단순 단위 변환·타이머·난수·텍스트 변형·한 공식 수학·단순 날짜) 86 / N2 같은 공식 변형 묶음의 비대표 63 /
  N3 셈·분기 토큰 부족 35 → noindex / 나머지 K2 는 점수(토큰+입력×4+고유 문장 단어/100)순으로 상한 85 까지 keep 48, 넘친 56 은 N4 noindex.
  고유 문장 비율은 중앙값 100%라 변별력이 없었다(본문은 도구별로 써 있음 — 문제는 같은 형식 페이지의 수). 레포에 Search Console·애널리틱스 익스포트 없음 → 트래픽 미반영.
  적용(pipeline-post 편입, gen-html-fit 앞): noindex 도구에 `noindex, follow`, gen-sitemap 제외, gen-html-fit 이 AdSense 메타·로더 주석 블록 제거(로더는 원래 전 페이지 OFF —
  config adsense_loader=false), 홈 그룹 타일 keep 우선 + 가이드 카드를 디렉터리 위로, 카테고리 페이지에 관련 가이드·Featured/More 분리. 발견: gen-category-pages 가 Codex
  tool-copy 마크업 이후 타일 0개로 파싱해 아무것도 쓰지 못하던 상태 → 정규식 수리. check-consistency: noindex 도구가 사이트맵에 있으면 🔴. 결과 sitemap 349 → 109
  (홈 1·도구 85·가이드 10·카테고리 10·문서 3). 검증: 정합 OK, 워커 20/20·앱 플랫폼 10/10·UI 선호 12/12, qa-runner 10/10, qa-deep 325/325, 로컬 wrangler dev·라이브 헤드리스 ko-KR
  (loan-calc 계산·length-conv 변환 동작, noindex 메타·AdSense 부재·사이트맵 부재, 홈·가이드·카테고리 콘솔 에러 0, 영어 유지, ads.txt 200). 팩토리 afbf5745, hub dce05dfe.
  tier 수동 조정은 JSON 에 `"override": true` 로 남기면 --classify 가 보존한다.

- **2026-12-05 — AdSense 재심사 마감 손질: 얇은 허브 noindex·허브 문구·잘린 이름·Pocket 한국어 전용**: math-calculators(도구 1)·text-tools(2)를
  random-generators 처럼 `noindex, follow`·sitemap 제외(111 → 109 URL)·홈 '전체 보기' 링크 제거. 색인 허브 7곳의 소개·FAQ·설명(cat-i18n 14언어 t/d)을 지금 싣는
  도구만 말하도록 고치고 바뀐 cat-i18n 해시를 CSP 에 반영. 생성기가 44자에서 자른 도구 이름("…Weight Calcula" 등)을 각 도구 페이지 제목으로 복원(js/locales.js·
  js/locales/*.js·홈·business-tools). Pocket 워크스페이스는 한국어 전용 UI 라 홈 CTA·쇼케이스·프로모를 `template[data-lang-only=ko]` 로 감싸고 js/i18n.js 가
  한국어일 때만 꺼낸다(i18n.js 변경 → sw.js 캐시 버전 수동 갱신). 위 색인 규칙 테스트 추가. adsense_loader 는 승인 전까지 false 유지.

## 7. 연관 문서
- [팩토리 파이프라인](../../docs/PIPELINE.md)
- [서비스 레지스트리](../../ontology/services.yaml)
<!-- 파생/원본 서비스 링크 -->
