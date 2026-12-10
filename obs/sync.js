// Dual-mode state sync for Balguldan GOTY 2026 OBS Broadcast Kit
// - Localhost (server.py): uses /api/state + /api/events (SSE) for OBS Browser Source sync
// - Public static web (Azure): uses BroadcastChannel + localStorage + postMessage (0 network errors)
(function () {
  const STORAGE_KEY = "balguldan_goty_obs_state_v1";
  const CHANNEL_NAME = "balguldan_goty_obs_channel_v1";
  const IS_LOCAL =
    (location.hostname === "127.0.0.1" || location.hostname === "localhost") &&
    (location.port === "8780" || new URLSearchParams(location.search).get("sse") === "1");

  const DEFAULT_STATE = {
    mode: "STANDBY",
    categoryIndex: 0,
    showLowerThird: false,
    lowerThirdTitle: "발굴단 GOTY 2026",
    lowerThirdSub: "시청자가 뽑고, 발굴단이 시상합니다",
    questionId: "q1",
    standbyCountdown: "12.30 WED · 20:00 LIVE",
    luckyPrize: "CDPR 사이버펑크: 엣지러너 2 음료수 & 굿즈",
    luckySponsor: "PRESENTED BY 게임발굴단 파트너",
    luckyWinner: "",
    revision: 1,
  };

  let bc = null;
  try {
    if ("BroadcastChannel" in window) bc = new BroadcastChannel(CHANNEL_NAME);
  } catch {}

  function readLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return { ...DEFAULT_STATE, ...JSON.parse(raw) };
    } catch {}
    return { ...DEFAULT_STATE };
  }

  function writeLocalState(nextState) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch {}
  }

  function pushToIframes(state) {
    document.querySelectorAll("iframe").forEach((frame) => {
      try {
        frame.contentWindow?.postMessage({ type: "GOTY_OBS_STATE", state }, "*");
      } catch {}
    });
  }

  window.GOTY_OBS_SYNC = {
    isLocal: IS_LOCAL,

    async getState() {
      if (IS_LOCAL) {
        try {
          const res = await fetch("/api/state");
          if (res.ok) return await res.json();
        } catch {}
      }
      return readLocalState();
    },

    async patchState(patch) {
      if (IS_LOCAL) {
        try {
          const res = await fetch("/api/state", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patch),
          });
          if (res.ok) return await res.json();
        } catch {}
      }
      const cur = readLocalState();
      const next = { ...cur, ...patch, revision: (cur.revision || 1) + 1 };
      writeLocalState(next);
      try { bc?.postMessage(next); } catch {}
      pushToIframes(next);
      return next;
    },

    subscribe(onState, onStatus) {
      if (IS_LOCAL) {
        let es = null;
        let closed = false;
        const connect = () => {
          if (closed) return;
          es = new EventSource("/api/events");
          es.onopen = () => onStatus?.(true, "로컬 서버 실시간 동기화 중 (SSE)");
          es.onmessage = (e) => {
            try { onState(JSON.parse(e.data)); } catch {}
          };
          es.onerror = () => {
            onStatus?.(false, "서버 재연결 중…");
            es.close();
            setTimeout(connect, 1500);
          };
        };
        connect();
        return () => { closed = true; es?.close(); };
      }

      // Public static web sync (Azure)
      onStatus?.(true, "웹 시연 실시간 연동 (Azure)");

      const handleIncoming = (state) => {
        if (state && typeof state === "object" && state.mode) onState(state);
      };

      const onBc = (ev) => handleIncoming(ev.data);
      const onStorage = (ev) => {
        if (ev.key === STORAGE_KEY && ev.newValue) {
          try { handleIncoming(JSON.parse(ev.newValue)); } catch {}
        }
      };
      const onMessage = (ev) => {
        if (ev.data && ev.data.type === "GOTY_OBS_STATE") handleIncoming(ev.data.state);
      };

      bc?.addEventListener("message", onBc);
      window.addEventListener("storage", onStorage);
      window.addEventListener("message", onMessage);

      // Re-sync newly loaded child iframes automatically
      document.querySelectorAll("iframe").forEach((frame) => {
        frame.addEventListener("load", () => {
          try {
            frame.contentWindow?.postMessage({ type: "GOTY_OBS_STATE", state: readLocalState() }, "*");
          } catch {}
        });
      });

      return () => {
        bc?.removeEventListener("message", onBc);
        window.removeEventListener("storage", onStorage);
        window.removeEventListener("message", onMessage);
      };
    },
  };
})();
