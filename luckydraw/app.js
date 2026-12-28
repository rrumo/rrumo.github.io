// 2026 게임발굴단 GOTY — 생방송 럭키드로우 응모 페이지 (Google Sheets 자동 연동)
(function () {
  "use strict";

  const EV = window.BALGULDAN_EVENT;
  const STORAGE_ENTRY_ID = "balguldan_goty_2026_luckydraw_entry_id_v1";
  const STORAGE_SAVED = "balguldan_goty_2026_luckydraw_saved_v1";

  const $ = (id) => document.getElementById(id);

  function getOrCreateEntryId() {
    try {
      const existing = localStorage.getItem(STORAGE_ENTRY_ID);
      if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
    } catch {}
    const id =
      window.crypto && typeof window.crypto.randomUUID === "function"
        ? "ld_" + window.crypto.randomUUID().replace(/-/g, "").slice(0, 20)
        : `ld_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    try {
      localStorage.setItem(STORAGE_ENTRY_ID, id);
    } catch {}
    return id;
  }

  function loadSavedEntry() {
    try {
      const raw = localStorage.getItem(STORAGE_SAVED);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveEntryLocal(entry) {
    try {
      localStorage.setItem(STORAGE_SAVED, JSON.stringify(entry));
    } catch {}
  }

  let toastTimer = null;
  function showToast(msg, isError = false) {
    const el = $("toast");
    if (!el || !msg) return;
    el.textContent = msg;
    el.classList.toggle("is-error", Boolean(isError));
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), isError ? 3400 : 2400);
  }

  function isClosedBySchedule() {
    try {
      const params = new URLSearchParams(location.search);
      const h = location.hostname;
      const isLocal = location.protocol === "file:" || h === "localhost" || h === "127.0.0.1" || h === "";
      if (isLocal && params.get("closed") === "1") return true;
    } catch {}
    const closeIso = EV && EV.schedule && EV.schedule.luckyDrawCloseAt;
    if (!closeIso) return false;
    return Date.now() > Date.parse(closeIso);
  }

  function setFieldError(inputEl, errEl, msg) {
    if (!errEl) return;
    if (msg) {
      errEl.textContent = msg;
      errEl.hidden = false;
      if (inputEl) inputEl.setAttribute("aria-invalid", "true");
    } else {
      errEl.textContent = "";
      errEl.hidden = true;
      if (inputEl) inputEl.removeAttribute("aria-invalid");
    }
  }

  function showFormAlert(msg) {
    const el = $("formAlert");
    if (!el) return;
    if (msg) {
      el.textContent = msg;
      el.hidden = false;
    } else {
      el.textContent = "";
      el.hidden = true;
    }
  }

  function triggerShake(el) {
    if (!el) return;
    el.classList.remove("is-shaking");
    void el.offsetWidth;
    el.classList.add("is-shaking");
    el.addEventListener("animationend", () => el.classList.remove("is-shaking"), { once: true });
  }

  function showTicket(entry, fresh = false) {
    const form = $("luckyForm");
    const ticket = $("ticketCard");
    if (!form || !ticket || !entry) return;
    $("ticketHeading").textContent = entry.mode === "updated" ? "응모 정보가 수정되었습니다" : "응모가 완료되었습니다";
    $("ticketTimestamp").textContent = entry.submittedAt ? `등록 시각 ${entry.submittedAt}` : "생방송 추첨 명단에 반영되었습니다";
    $("ticketNickname").textContent = entry.nickname;
    $("ticketEmail").textContent = entry.email;
    form.hidden = true;
    ticket.classList.toggle("is-fresh", Boolean(fresh));
    ticket.hidden = false;
  }

  function showFormForEdit(entry) {
    const form = $("luckyForm");
    const ticket = $("ticketCard");
    if (!form || !ticket) return;
    if (entry) {
      $("nicknameInput").value = entry.nickname || "";
      $("emailInput").value = entry.email || "";
      $("consentCheck").checked = true;
      $("submitBtnLabel").textContent = "응모 정보 저장";
      $("cancelEditBtn").hidden = false;
    } else {
      $("submitBtnLabel").textContent = "럭키드로우 응모";
      $("cancelEditBtn").hidden = true;
    }
    ticket.hidden = true;
    form.hidden = false;
    $("nicknameInput").focus();
  }

  function applyClosedState(closed) {
    const notice = $("closedNotice");
    const form = $("luckyForm");
    const submitBtn = $("submitBtn");
    if (notice) notice.hidden = !closed;
    if (closed) {
      if (submitBtn) submitBtn.disabled = true;
      if (form) {
        form.querySelectorAll("input, button").forEach((el) => {
          el.disabled = true;
        });
      }
    }
  }

  async function postLuckyDraw(payload) {
    const endpoint = String((EV && EV.apiUrl) || "").trim();
    if (!endpoint) {
      return {
        ok: true,
        localOnly: true,
        mode: "created",
        nickname: payload.nickname,
        email: payload.email,
        submittedAt: new Date().toLocaleString("ko-KR")
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        redirect: "follow",
        signal: controller.signal
      });
      const text = await res.text();
      let json = null;
      try {
        json = JSON.parse(text);
      } catch {
        throw new Error("서버 응답을 해석하지 못했습니다. 잠시 후 다시 시도해 주세요.");
      }
      if (!res.ok || !json || json.ok === false) {
        const err = new Error((json && json.error) || "응모 등록에 실패했습니다.");
        err.code = json && json.code;
        throw err;
      }
      return json;
    } catch (err) {
      if (err && err.name === "AbortError") {
        throw new Error("응답 시간이 초과되었습니다. 네트워크 상태를 확인하고 다시 시도해 주세요.");
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  function boot() {
    const entryId = getOrCreateEntryId();
    const saved = loadSavedEntry();
    const closed = isClosedBySchedule();
    applyClosedState(closed);

    if (saved && saved.nickname && saved.email && !closed) {
      showTicket(saved);
    }

    const form = $("luckyForm");
    const nickEl = $("nicknameInput");
    const emailEl = $("emailInput");
    const consentEl = $("consentCheck");
    const submitBtn = $("submitBtn");
    const submitLabel = $("submitBtnLabel");

    nickEl.addEventListener("input", () => setFieldError(nickEl, $("nicknameError"), ""));
    emailEl.addEventListener("input", () => setFieldError(emailEl, $("emailError"), ""));
    consentEl.addEventListener("change", () => setFieldError(null, $("consentError"), ""));

    $("editEntryBtn").addEventListener("click", () => {
      if (isClosedBySchedule()) {
        showToast("응모가 마감되어 수정할 수 없습니다.", true);
        return;
      }
      showFormForEdit(loadSavedEntry());
    });

    $("cancelEditBtn").addEventListener("click", () => {
      const cur = loadSavedEntry();
      if (cur) showTicket(cur);
    });

    let submitting = false;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (submitting) return;
      showFormAlert("");

      const nickname = nickEl.value.trim();
      const email = emailEl.value.trim().toLowerCase();
      let valid = true;

      if (!nickname || nickname.length > 32) {
        setFieldError(nickEl, $("nicknameError"), "유튜브 채팅 닉네임을 1~32자 이내로 입력해 주세요.");
        valid = false;
      } else {
        setFieldError(nickEl, $("nicknameError"), "");
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) {
        setFieldError(emailEl, $("emailError"), "올바른 이메일 주소를 입력해 주세요.");
        valid = false;
      } else {
        setFieldError(emailEl, $("emailError"), "");
      }

      if (!consentEl.checked) {
        setFieldError(null, $("consentError"), "추첨 및 경품 발송을 위한 정보 수집 동의가 필요합니다.");
        valid = false;
      } else {
        setFieldError(null, $("consentError"), "");
      }

      if (!valid) {
        const firstErr = form.querySelector('[aria-invalid="true"]') || consentEl;
        triggerShake(firstErr === consentEl ? $("consentRow") : firstErr);
        firstErr.focus();
        return;
      }

      submitting = true;
      submitBtn.disabled = true;
      const prevLabel = submitLabel.textContent;
      submitLabel.textContent = "등록 중...";

      try {
        const res = await postLuckyDraw({
          type: "luckydraw",
          entryId,
          nickname,
          email
        });
        const record = {
          entryId,
          nickname: res.nickname || nickname,
          email: res.email || email,
          mode: res.mode || "created",
          submittedAt: res.submittedAt || ""
        };
        saveEntryLocal(record);
        showTicket(record, true);
        showToast(record.mode === "updated" ? "응모 정보가 업데이트되었습니다." : "럭키드로우 응모가 완료되었습니다.");
      } catch (err) {
        if (err && err.code === "LUCKYDRAW_CLOSED") {
          applyClosedState(true);
        }
        const msg = (err && err.message) || "일시적인 오류가 발생했습니다. 다시 시도해 주세요.";
        showFormAlert(msg);
        showToast(msg, true);
      } finally {
        submitting = false;
        if (!isClosedBySchedule()) {
          submitBtn.disabled = false;
        }
        submitLabel.textContent = prevLabel;
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
