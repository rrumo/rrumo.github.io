/* 발굴단 GOTY 2026 — Broadcast Custom Video Player Controller (6 Award Videos · Auto-Hide · Smooth Scrub) */
(function (W) {
  'use strict';

  const controllers = new WeakMap();

  function formatTime(sec) {
    const s = Math.max(0, Number.isFinite(sec) ? sec : 0);
    return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  }

  function mountOne(frame) {
    if (!frame || controllers.has(frame)) return controllers.get(frame);
    const video = frame.querySelector('video.ls-video-el');
    if (!video) return null;

    video.removeAttribute('controls');
    frame.querySelector('.ls-player-bar')?.remove();

    const panel = document.createElement('div');
    panel.className = 'ls-player-bar paused';
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-label', '영상 재생 제어');
    panel.innerHTML = `
      <button type="button" class="play-toggle" aria-label="재생">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path class="play-icon" d="M6.5 4.2v15.6L19.5 12Z"/>
          <path class="pause-icon" d="M5.5 4.5h4.5v15H5.5zm8.5 0h4.5v15H14z"/>
        </svg>
      </button>
      <div class="seek-bar" role="slider" tabindex="0" aria-label="영상 탐색" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0">
        <div class="seek-track"><div class="seek-progress"></div></div>
      </div>
      <span class="player-clock">0:00 / 0:00</span>
      <button type="button" class="mute-toggle" aria-label="음소거">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M2.5 8.5h4l5.5-4.8v16.6l-5.5-4.8h-4z"/>
          <g stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round">
            <path class="sound-icon" d="M15.5 8.2a5.5 5.5 0 0 1 0 7.6M18.6 5.2a9.6 9.6 0 0 1 0 13.6"/>
            <path class="mute-icon" d="m16 9 5.8 6m0-6-5.8 6"/>
          </g>
        </svg>
      </button>`;
    frame.appendChild(panel);

    const bar = panel.querySelector('.seek-bar');
    const clock = panel.querySelector('.player-clock');
    const playBtn = panel.querySelector('.play-toggle');
    const muteBtn = panel.querySelector('.mute-toggle');
    const slide = frame.closest('.slide');

    let drag = null;
    let hideTimer = 0;

    const isActive = () =>
      Boolean(slide && slide.classList.contains('is-active') && !document.body.classList.contains('editing-deck'));

    const getDuration = () => (Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0);

    function refresh() {
      const end = getDuration();
      const pos = Math.min(video.currentTime || 0, end || video.currentTime || 0);
      bar.style.setProperty('--elapsed', `${end ? (100 * pos) / end : 0}%`);
      bar.setAttribute('aria-valuemax', String(Math.ceil(end)));
      bar.setAttribute('aria-valuenow', String(Math.floor(pos)));
      bar.setAttribute('aria-valuetext', `${formatTime(pos)} / ${formatTime(end)}`);
      clock.textContent = `${formatTime(pos)} / ${formatTime(end)}`;
      playBtn.setAttribute('aria-label', video.paused ? '재생' : '일시정지');
      muteBtn.setAttribute('aria-label', video.muted ? '음소거 해제' : '음소거');
      panel.classList.toggle('paused', video.paused);
      panel.classList.toggle('muted', video.muted);
    }

    function hide() {
      clearTimeout(hideTimer);
      hideTimer = 0;
      if (!drag) panel.classList.remove('shown');
    }

    function reveal(ms = 2600) {
      if (!isActive()) return;
      clearTimeout(hideTimer);
      panel.classList.add('shown');
      hideTimer = W.setTimeout(hide, ms);
    }

    function togglePlay() {
      if (!isActive()) return;
      if (video.paused) {
        if (video.ended) video.currentTime = 0;
        video.play().catch(() => {});
      } else {
        video.pause();
      }
      refresh();
      reveal();
    }

    function toggleMute() {
      if (!isActive()) return;
      video.muted = !video.muted;
      refresh();
      reveal();
    }

    function seek(seconds) {
      const end = getDuration();
      if (!isActive() || !end) return;
      video.currentTime = Math.max(0, Math.min(seconds, Math.max(0, end - 0.08)));
      refresh();
      reveal();
    }

    function approach(e) {
      if (!isActive()) return;
      const rect = frame.getBoundingClientRect();
      const barH = Math.max(panel.getBoundingClientRect().height, rect.height * 0.13);
      if (drag || rect.bottom - e.clientY <= barH * 1.35) reveal();
      else hide();
    }

    frame.addEventListener('pointermove', approach, { passive: true });
    frame.addEventListener('pointerdown', (e) => {
      if (!isActive()) return;
      if (panel.contains(e.target)) {
        e.stopPropagation();
        reveal();
        return;
      }
      approach(e);
    });
    frame.addEventListener('pointerleave', hide);

    video.addEventListener('click', (e) => {
      if (!isActive()) return;
      e.stopPropagation();
      togglePlay();
    });

    panel.addEventListener('focusin', () => reveal(3200));
    panel.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!isActive()) return;
      reveal();
      if (playBtn.contains(e.target)) togglePlay();
      else if (muteBtn.contains(e.target)) toggleMute();
      if (e.detail) e.target.closest('button')?.blur();
    });
    panel.addEventListener('dblclick', (e) => e.stopPropagation());
    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.target.blur();
        hide();
      }
    });

    bar.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 10 : 5;
      const moves = { ArrowLeft: -step, ArrowRight: step, ArrowUp: step, ArrowDown: -step };
      if (e.key in moves) seek(video.currentTime + moves[e.key]);
      else if (e.key === 'Home') seek(0);
      else if (e.key === 'End') seek(getDuration());
      else if (e.key === ' ' || e.key === 'Enter') togglePlay();
      else return;
      e.preventDefault();
      e.stopPropagation();
    });

    function scrub(e) {
      if (!drag || drag.id !== e.pointerId) return;
      const rect = bar.getBoundingClientRect();
      if (rect.width) seek((getDuration() * (e.clientX - rect.left)) / rect.width);
    }

    bar.addEventListener('pointerdown', (e) => {
      if (drag || e.button !== 0 || !isActive() || !getDuration()) return;
      e.preventDefault();
      e.stopPropagation();
      if (document.activeElement === bar) bar.blur();
      bar.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, resume: !video.paused };
      video.pause();
      scrub(e);
    });
    bar.addEventListener('pointermove', scrub);

    function finishDrag(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      if (e && e.type === 'pointerup') scrub(e);
      const { resume, id } = drag;
      drag = null;
      if (bar.hasPointerCapture(id)) bar.releasePointerCapture(id);
      if (e && isActive()) {
        if (resume && video.paused) video.play().catch(() => {});
        reveal();
      } else {
        hide();
      }
    }

    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      bar.addEventListener(ev, finishDrag);
    }

    for (const ev of ['loadedmetadata', 'durationchange', 'timeupdate', 'play', 'pause', 'volumechange', 'emptied', 'seeked', 'ended']) {
      video.addEventListener(ev, refresh);
    }

    const ctrl = {
      video,
      panel,
      refresh,
      reveal,
      hide,
      togglePlay,
      toggleMute,
      finishDrag,
      play() {
        if (!isActive()) return Promise.resolve({ ok: false, reason: 'inactive' });
        if (video.ended) video.currentTime = 0;
        const p = video.play();
        if (p && typeof p.then === 'function') {
          return p.then(
            () => { refresh(); reveal(); return { ok: true }; },
            (err) => { refresh(); return { ok: false, reason: err?.name || 'play-failed', message: err?.message || '' }; }
          );
        }
        refresh();
        reveal();
        return Promise.resolve({ ok: true });
      },
      pause() {
        video.pause();
        refresh();
        return { ok: true };
      },
      restart() {
        video.currentTime = 0;
        return this.play();
      },
      seekTo(seconds) {
        seek(seconds);
        return { ok: true };
      },
      getState() {
        return {
          paused: Boolean(video.paused),
          ended: Boolean(video.ended),
          muted: Boolean(video.muted),
          currentTime: Number.isFinite(video.currentTime) ? Number(video.currentTime.toFixed(2)) : 0,
          duration: Number.isFinite(video.duration) && video.duration > 0 ? Number(video.duration.toFixed(2)) : 0,
        };
      },
    };
    controllers.set(frame, ctrl);
    refresh();
    return ctrl;
  }

  function mountAll(deckEl) {
    if (!deckEl) return;
    deckEl.querySelectorAll('.ls-video-full').forEach((frame) => mountOne(frame));
  }

  function onSlideChange(activeSlide) {
    const stage = document.getElementById('stage');
    const activeFrame = activeSlide?.querySelector('.ls-video-full') || null;
    if (stage) stage.classList.toggle('has-active-video', Boolean(activeFrame));

    document.querySelectorAll('.ls-video-full').forEach((frame) => {
      const ctrl = controllers.get(frame);
      if (!ctrl) return;
      if (frame !== activeFrame) {
        ctrl.finishDrag();
        ctrl.hide();
      } else {
        if (ctrl.video.preload === 'none') {
          ctrl.video.preload = 'metadata';
        }
        ctrl.refresh();
        ctrl.hide();
      }
    });
  }

  function getCtrl(slide) {
    const frame = slide?.querySelector('.ls-video-full');
    if (!frame) return null;
    return controllers.get(frame) || mountOne(frame);
  }

  function togglePlayForSlide(slide) {
    const ctrl = getCtrl(slide);
    if (!ctrl) return false;
    ctrl.togglePlay();
    return true;
  }

  function playForSlide(slide) {
    const ctrl = getCtrl(slide);
    if (!ctrl) return Promise.resolve({ ok: false, reason: 'no-video' });
    return ctrl.play();
  }

  function pauseForSlide(slide) {
    const ctrl = getCtrl(slide);
    if (!ctrl) return { ok: false, reason: 'no-video' };
    return ctrl.pause();
  }

  function restartForSlide(slide) {
    const ctrl = getCtrl(slide);
    if (!ctrl) return Promise.resolve({ ok: false, reason: 'no-video' });
    return ctrl.restart();
  }

  function seekForSlide(slide, sec) {
    const ctrl = getCtrl(slide);
    if (!ctrl) return { ok: false, reason: 'no-video' };
    return ctrl.seekTo(sec);
  }

  function getStateForSlide(slide) {
    const ctrl = getCtrl(slide);
    return ctrl ? ctrl.getState() : null;
  }

  W.LiveVideoPlayer = {
    mountAll,
    onSlideChange,
    togglePlayForSlide,
    playForSlide,
    pauseForSlide,
    restartForSlide,
    seekForSlide,
    getStateForSlide,
  };
})(window);
