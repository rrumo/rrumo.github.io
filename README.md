# 2026 게임발굴단 GOTY Web (`balguldan.me`)

2026 게임발굴단 GOTY 시상식 공식 웹 허브 및 생방송 송출 패키지.

## 디렉터리 구조

- `/` (`index.html`): 시상식 랜딩 페이지 (일정·식순·출연진·부문 미리보기·3D 트로피)
- `/vote/`: 시청자 투표 및 Q&A 페이지 (`vote/data.js` + `shared/event-config.js`)
- `/luckydraw/`에서 유튜브 닉네임과 경품 수령 이메일로 응모
- `/roulette/`에서 시트 명단으로 4회 추첨 (5명 · 5명 · 4명 · 1명)
- `/qna/`: 생방송 ASK THE CAST Q&A (구글 시트 실시간 연동 · `레이아웃 01` 하단 오버레이 `?overlay=1` / OBS 독 `?dock=1` / `레이아웃 02` 스테이지 `?clean=1` 겸용)
- `/live/`: 12/30 본방송 통합 풀 슬라이드 50장 (`오프닝 · 2026 리캡 15장 · 6부문×4단계 시상 · 럭키드로우 1~3차 · Q&A · 클로징 후 최종 추첨`, `?obs=1` / `?demo=1` / `live/js/live-slots.js`)
- `/recap/`: 2026 연말 리캡 프레젠테이션 (`/recap/?obs=1`, `?rm=1`)
- `/briefing/`: 2차 회의 당시 기획안. 방송 당일 식순과 경품은 [최신 진행 가이드](live/HANDOFF_SLOTS.md) 기준
- `/shared/`: 공통 SSOT(`event-config.js`), 단계 DOM 동기화(`phase-dom.js`), 3D 트로피(`trophy-3d.js`)
- `/scripts/`: 배포 프리플라이트(`preflight.mjs`), 배포 스크립트(`deploy.cmd`), Apps Script(`goty-sheets-apps-script.gs`)

## 본방송 편집

[통합 덱의 문구 편집기](https://balguldan.me/live/?edit=1) · [영상 재생, 문구 수정, 백업과 공개 반영](live/HANDOFF_SLOTS.md)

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
