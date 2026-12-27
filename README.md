# 2026 게임발굴단 GOTY Web (`balguldan.me`)

2026 게임발굴단 GOTY 시상식 공식 웹 허브 및 생방송 송출 패키지.

## 디렉터리 구조

- `/` (`index.html`): 시상식 랜딩 페이지 (일정·식순·출연진·부문 미리보기·3D 트로피)
- `/vote/`: 시청자 투표 및 Q&A 페이지 (`vote/data.js` + `shared/event-config.js`)
- `/roulette/`: 생방송 럭키드로우 룰렛 OBS 오버레이
- `/qna/`: 생방송 ASK THE CAST Q&A (구글 시트 실시간 연동 · `레이아웃 01` 하단 오버레이 `?overlay=1` / OBS 독 `?dock=1` / `레이아웃 02` 스테이지 `?clean=1` 겸용)
- `/live/`: 12/30 본방송 통합 풀 슬라이드 49장 (`오프닝 · 2026 리캡 15장 · 6부문×4단계 시상 · 럭키드로우 3회 · Q&A · 클로징`, `?obs=1` / `?demo=1` / `live/js/live-slots.js`)
- `/recap/`: 2026 연말 리캡 프레젠테이션 (`/recap/?obs=1`, `?rm=1`)
- `/briefing/`: 내부 제작/스튜디오 브리핑 문서
- `/shared/`: 공통 SSOT(`event-config.js`), 단계 DOM 동기화(`phase-dom.js`), 3D 트로피(`trophy-3d.js`)
- `/scripts/`: 배포 프리플라이트(`preflight.mjs`), 배포 스크립트(`deploy.cmd`), Apps Script(`goty-sheets-apps-script.gs`)

## 로컬 실행 및 QA

```powershell
npx serve .
```

- 단계 강제 미리보기: `?phase=pre-vote` | `voting` | `closed` | `live` | `ended`
- 리캡 OBS/모션 감소 모드: `/recap/?obs=1`, `/recap/?rm=1`

## 배포 전 점검

```cmd
scripts\deploy.cmd
```
