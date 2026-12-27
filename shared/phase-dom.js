// 2026 게임발굴단 GOTY — 선언형 이벤트 단계(phase) DOM 동기화
// <html data-phase="pre-vote|voting|closed|live|ended"> 및 [data-vote-cta] 일괄 제어.
(function (W, D) {
  "use strict";

  const EV = W.BALGULDAN_EVENT;
  if (!EV) return;

  function applyPhaseToDom(phase) {
    const p = phase || EV.getEventPhase();
    D.documentElement.dataset.phase = p;

    D.querySelectorAll("[data-vote-period]").forEach((el) => {
      el.textContent = EV.schedule.displayVotePeriod;
    });
    D.querySelectorAll("[data-live-short]").forEach((el) => {
      el.textContent = EV.schedule.displayLiveShort;
    });
    D.querySelectorAll("[data-live-date]").forEach((el) => {
      el.textContent = EV.schedule.displayLiveDate;
    });

    const isOpen = p === "voting";
    D.querySelectorAll("[data-vote-cta]").forEach((el) => {
      const mode = el.dataset.voteCta || "button";
      if (isOpen) {
        el.removeAttribute("aria-disabled");
        el.classList.remove("is-phase-disabled");
        return;
      }

      if (p === "closed" && mode === "compact") {
        if (el.tagName === "A") {
          el.href = "luckydraw/";
          el.removeAttribute("target");
          el.removeAttribute("rel");
        }
        el.textContent = "럭키드로우";
        el.removeAttribute("aria-disabled");
        el.classList.remove("is-phase-disabled");
        return;
      }

      if (p === "live") {
        if (el.tagName === "A") {
          el.href = mode === "compact" ? "luckydraw/" : EV.youtubeChannelUrl;
          if (mode === "compact") {
            el.removeAttribute("target");
            el.removeAttribute("rel");
          } else {
            el.target = "_blank";
            el.rel = "noopener";
          }
        }
        el.textContent = mode === "compact" ? "럭키드로우" : "라이브 보러가기 →";
        el.removeAttribute("aria-disabled");
        el.classList.remove("is-phase-disabled");
        return;
      }

      const closedLabel =
        p === "pre-vote"
          ? (mode === "compact" ? "오픈 예정" : "투표 오픈 예정")
          : p === "ended"
            ? (mode === "compact" ? "시상식 종료" : "시상식 종료")
            : (mode === "compact" ? "투표 마감" : "투표가 마감되었습니다");

      if (mode === "nav-item") {
        el.textContent = p === "ended" ? "Vote · 투표 종료" : "Vote · 투표 마감";
        if (el.tagName === "A") el.href = "#categories";
        el.setAttribute("aria-disabled", "true");
        el.classList.add("is-phase-disabled");
      } else {
        el.textContent = closedLabel;
        if (el.tagName === "A") {
          el.href = p === "closed" ? "#rundown" : "#categories";
        }
        el.setAttribute("aria-disabled", "true");
        el.classList.add("is-phase-disabled");
      }
    });

    return p;
  }

  W.BALGULDAN_PHASE = {
    apply: applyPhaseToDom,
    current: () => D.documentElement.dataset.phase || EV.getEventPhase()
  };

  if (D.readyState === "loading") {
    D.addEventListener("DOMContentLoaded", () => applyPhaseToDom(), { once: true });
  } else {
    applyPhaseToDom();
  }
})(window, document);
