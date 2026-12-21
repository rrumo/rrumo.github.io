(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const store = window.BalguldanStore;
  const games = store.getGames();

  // Build dynamic step map: topics with hasVideo get cover -> trailer -> info; others get cover -> info.
  const steps = [{ kind: 'intro', gameIndex: -1, phase: 'cover' }];
  games.forEach((g, idx) => {
    steps.push({ kind: 'game', gameIndex: idx, phase: 'cover' });
    if (g.hasVideo) steps.push({ kind: 'game', gameIndex: idx, phase: 'trailer' });
    steps.push({ kind: 'game', gameIndex: idx, phase: 'info' });
  });
  steps.push({ kind: 'outro', gameIndex: -1, phase: 'cover' });

  const totalSteps = steps.length;
  const last = totalSteps - 1;
  const stage = $('deck-stage');
  const slides = [$('view-intro'), $('view-game'), $('view-outro')];
  const game = $('view-game');
  const poster = $('stage-poster-img');
  const infoStill = $('info-still-img');
  const video = $('shared-video');
  const wipe = $('wipe-overlay');
  const calendar = $('outro-grid');
  const quiet = new URLSearchParams(location.search).get('rm') === '1';
  document.documentElement.classList.toggle('reduced-motion', quiet);

  let step = 0, pending = 0, index = -1, phase = 'cover', returnStep = 0;
  let loaded = '', muted = false, playRequest = 0, wipeCommitTimer, wipeCleanTimer, toastTimer;
  const editing = () => window.BalguldanEditor?.isEditing() || false;
  const clamp = n => Math.min(last, Math.max(0, Math.trunc(Number(n)) || 0));
  const stepInfo = n => steps[clamp(n)];
  const stepAt = (i, name = 'cover') => {
    const found = steps.findIndex(s => s.gameIndex === i && s.phase === name);
    return found >= 0 ? found : steps.findIndex(s => s.gameIndex === i);
  };
  const posterPath = g => 'assets/posters/' + (g.image || (g.slug + '.webp'));
  const videoPath = g => 'assets/trailers/' + g.slug + '.mp4';
  const readHash = () => clamp(Number(/^#\/(\d+)$/.exec(location.hash)?.[1]) - 1);

  function resize() {
    stage.style.setProperty('--zoom', Math.min(innerWidth / 1920, innerHeight / 1080));
  }
  resize();
  addEventListener('resize', resize);
  document.addEventListener('fullscreenchange', () => { resize(); requestAnimationFrame(resize); });

  function showToast(message, force = false) {
    if (!editing() && !force) return;
    $('toast').textContent = message;
    $('toast').classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('is-shown'), 1800);
  }

  function dateLabel(date) {
    return date.replace(/^(\d{1,2})\/(\d{1,2})$/, (_, m, d) => Number(m) + '월 ' + Number(d) + '일');
  }

  function fitLine(el, minimum) {
    if (!el.clientWidth) return;
    el.style.fontSize = '';
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (el.scrollWidth > el.clientWidth + 1) {
      const ratio = el.clientWidth / el.scrollWidth;
      el.style.fontSize = Math.max(minimum, Math.floor(size * ratio - 1)) + 'px';
    }
  }

  function renderSchedule() {
    const entries = store.getGames().map((g, i) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'entry';
      item.style.setProperty('--i', i);
      const date = document.createElement('time');
      date.textContent = dateLabel(g.date);
      const art = new Image();
      art.alt = '';
      art.src = posterPath(g);
      const title = document.createElement('span');
      title.textContent = g.shortTitle || g.title;
      item.append(date, art, title);
      item.onclick = () => go(stepAt(i, 'cover'));
      return item;
    });
    calendar.replaceChildren(...entries);
    calendar.querySelectorAll('span').forEach(el => fitLine(el, 24));
  }

  function renderList(id, kind, items) {
    $(id).replaceChildren(...items.map((text, i) => {
      const li = document.createElement('li');
      li.dataset.editable = kind + ':' + i;
      li.textContent = text;
      return li;
    }));
  }

  function applyGamePalette(g) {
    const pal = g?.palette || {};
    game.style.setProperty('--g-primary', pal.primary || '#174f38');
    game.style.setProperty('--g-secondary', pal.secondary || '#c89b3c');
    game.style.setProperty('--g-surface', pal.surface || '#0b1c15');
  }

  function renderGame(g) {
    applyGamePalette(g);
    const src = posterPath(g);
    if (poster.getAttribute('src') !== src) poster.src = src;
    if (infoStill && infoStill.getAttribute('src') !== src) infoStill.src = src;
    const focusY = (g.focusY ?? 38) + '%';
    poster.style.setProperty('--focus', focusY);
    if (infoStill) infoStill.style.setProperty('--focus', focusY);
    poster.style.setProperty('--art-scale', g.artScale ?? 1);

    if (video && infoStill) {
      const useVideo = Boolean(g.hasVideo);
      video.hidden = !useVideo;
      infoStill.hidden = useVideo;
    }

    $('cover-date').textContent = editing() ? g.date : dateLabel(g.date);
    $('cover-title').textContent = g.title;
    $('cover-oneliner').textContent = g.oneLiner;
    $('info-platforms').textContent = (g.platforms || []).join('   ·   ');
    $('info-price').textContent = g.price;
    $('info-lang-value').textContent = g.korean;
    renderList('info-points', 'point', g.points || []);
    renderList('info-tags', 'tag', g.tags || []);

    game.querySelectorAll('[data-editable]').forEach(el => {
      const style = g.customStyles?.[el.dataset.editable];
      el.style.fontSize = style?.fontSize || '';
      el.style.transform = style?.transform || '';
    });
    if (phase === 'trailer') return;
    fitLine($('cover-title'), 46);
    fitLine($('cover-oneliner'), 26);
    if (phase === 'info') {
      fitLine($('info-platforms'), 24);
      const tags = $('info-tags');
      tags.style.fontSize = '';
      while (tags.offsetHeight > 85 && parseFloat(getComputedStyle(tags).fontSize) > 23) {
        tags.style.fontSize = parseFloat(getComputedStyle(tags).fontSize) - 1 + 'px';
      }
    }
  }

  async function play() {
    if (!video) return;
    const request = ++playRequest;
    try {
      await video.play();
    } catch (err) {
      if (request !== playRequest || err.name === 'AbortError') return;
      if (err.name === 'NotAllowedError' && !video.muted) {
        video.muted = true;
        return play();
      }
    }
  }

  function releaseClip() {
    if (!video) return;
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
    loaded = '';
  }

  async function syncMedia(g) {
    if (!video) return;
    const request = ++playRequest;
    if (!g || !g.hasVideo) {
      if (loaded) releaseClip();
      return;
    }
    if (loaded !== g.slug) {
      if (loaded) releaseClip();
      loaded = g.slug;
      video.poster = posterPath(g);
      video.src = videoPath(g);
    }
    if (phase === 'cover') {
      video.pause();
      return;
    }
    if (playRequest !== request) return;
    video.muted = phase === 'info' || muted;
    video.loop = phase === 'info';
    if (phase === 'trailer') video.currentTime = 0;
    play();
  }

  if (video) {
    video.addEventListener('ended', () => {
      if (phase === 'trailer' && pending === step && video.ended) go(step + 1);
    });
  }

  function render() {
    if (step === last) renderSchedule();
    else if (index >= 0) renderGame(store.getGame(index));
    if (editing()) window.BalguldanEditor.refreshBind();
  }

  function retriggerAnim(el, cls) {
    el.classList.remove('anim-cover', 'anim-info');
    if (!cls || quiet) return;
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function commit(n, shouldAnimate = false) {
    if (n === last && step !== last) returnStep = step;
    step = n;
    const info = stepInfo(n);
    index = info.gameIndex;
    phase = info.phase;
    const active = info.kind === 'intro' ? slides[0] : info.kind === 'outro' ? slides[2] : game;
    slides.forEach(el => {
      el.hidden = el !== active;
      el.classList.toggle('active', el === active);
    });
    game.dataset.phase = phase;
    render();
    if (shouldAnimate && active === game) {
      retriggerAnim(game, phase === 'cover' ? 'anim-cover' : phase === 'info' ? 'anim-info' : '');
    } else {
      game.classList.remove('anim-cover', 'anim-info');
    }
    syncMedia(index < 0 ? null : store.getGame(index));
    const hash = '#/' + (n + 1);
    if (location.hash !== hash) history.replaceState(null, '', hash);
  }

  function go(n, instant = false) {
    const target = clamp(n);
    if (target === pending && !instant) return;
    pending = target;
    clearTimeout(wipeCommitTimer);
    clearTimeout(wipeCleanTimer);
    wipe.classList.remove('is-running-fwd', 'is-running-bwd');
    if (target === step) return;
    const targetInfo = stepInfo(target);
    const sameGame = index >= 0 && targetInfo.gameIndex === index;
    const animate = !instant && !quiet;
    const box = $('shared-video-box');
    box.getAnimations().forEach(a => a.cancel());

    if (!animate) {
      commit(target, false);
      return;
    }

    if (sameGame) {
      const prevPhase = phase;
      const nextPhase = targetInfo.phase;
      commit(target, true);
      if ((prevPhase === 'trailer' || prevPhase === 'cover') && nextPhase === 'info') {
        box.animate([
          { transform: 'translate(-86px, -322px) scale(' + (1920 / 1040) + ')', transformOrigin: '0 0', zIndex: 2 },
          { transform: 'none', transformOrigin: '0 0', zIndex: 2 },
        ], { duration: 480, easing: 'cubic-bezier(.22, 1, .36, 1)' });
      } else if (prevPhase === 'info' && nextPhase === 'trailer') {
        box.animate([
          { transform: 'translate(86px, 322px) scale(' + (1040 / 1920) + ')', transformOrigin: '0 0', zIndex: 2 },
          { transform: 'none', transformOrigin: '0 0', zIndex: 2 },
        ], { duration: 440, easing: 'cubic-bezier(.22, 1, .36, 1)' });
      }
      return;
    }

    const targetGame = targetInfo.gameIndex >= 0 ? store.getGame(targetInfo.gameIndex) : null;
    if (targetGame?.palette) {
      wipe.style.setProperty('--wipe-c1', targetGame.palette.secondary || '#ecd07c');
      wipe.style.setProperty('--wipe-c2', targetGame.palette.primary || '#174f38');
      wipe.style.setProperty('--wipe-c3', targetGame.palette.surface || '#081a12');
    } else {
      wipe.style.setProperty('--wipe-c1', '#ecd07c');
      wipe.style.setProperty('--wipe-c2', '#174f38');
      wipe.style.setProperty('--wipe-c3', '#081a12');
    }
    const direction = target > step ? 1 : -1;
    void wipe.offsetWidth;
    wipe.classList.add(direction > 0 ? 'is-running-fwd' : 'is-running-bwd');
    wipeCommitTimer = setTimeout(() => {
      if (target !== pending) return;
      commit(target, true);
    }, 260);
    wipeCleanTimer = setTimeout(() => {
      wipe.classList.remove('is-running-fwd', 'is-running-bwd');
    }, 680);
  }

  function pauseOrPlay() {
    if (!video) return;
    if (video.paused) play();
    else { ++playRequest; video.pause(); }
  }

  stage.addEventListener('click', e => {
    if (editing() || e.target.closest('a,button') || step === last) return;
    if (phase === 'trailer') pauseOrPlay();
    else go(pending + 1);
  });

  document.addEventListener('keydown', e => {
    if (e.isComposing || e.altKey) return;
    const key = e.code || e.key;
    if (e.ctrlKey || e.metaKey) {
      if (key === 'KeyS' && window.BalguldanEditor) {
        e.preventDefault();
        window.BalguldanEditor.exportCleanHtml();
      }
      return;
    }
    if (key === 'Escape' && editing()) return window.BalguldanEditor.toggle(false);
    if (e.target?.isContentEditable || e.target?.matches?.('input,textarea')) return;
    if (e.target?.closest?.('a,button') && ['Enter', 'Space'].includes(key)) return;
    if (e.repeat && !['KeyJ', 'KeyL'].includes(key)) return;
    const curGame = index >= 0 ? store.getGame(index) : null;
    const playable = Boolean(curGame?.hasVideo && phase !== 'cover');
    switch (key) {
      case 'ArrowRight': case 'PageDown': case 'Space': go(pending + 1); break;
      case 'ArrowLeft': case 'PageUp': go(pending - 1); break;
      case 'Home': go(0); break;
      case 'End': go(last); break;
      case 'KeyO': go(step === last ? returnStep : last); break;
      case 'Escape': if (step === last) go(returnStep); break;
      case 'KeyK': if (playable) pauseOrPlay(); break;
      case 'KeyJ': case 'KeyL':
        if (playable && video && Number.isFinite(video.duration)) {
          video.currentTime = Math.min(video.duration, Math.max(0, video.currentTime + (key === 'KeyJ' ? -5 : 5)));
        }
        break;
      case 'KeyM':
        if (playable && video) {
          video.muted = !video.muted;
          if (phase === 'trailer') muted = video.muted;
        }
        break;
      case 'KeyE':
        if (index >= 0 && phase !== 'trailer') window.BalguldanEditor.toggle();
        else showToast('토픽 표지 또는 정보 화면에서 E를 눌러 편집할 수 있어', true);
        break;
      case 'KeyB': case 'KeyF': case 'F11':
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else document.documentElement.requestFullscreen?.().catch(() => {});
        break;
      default: return;
    }
    e.preventDefault();
  });

  window.__DECK__ = {
    goTo: n => go(n, true),
    goToGame: (i, name = 'cover') => go(stepAt(i, name), true),
    getCurrentStep: () => step, getCurrentGameIndex: () => index,
    getCurrentPhase: () => phase, totalSteps, rerenderCurrent: render, showToast,
  };
  pending = readHash();
  commit(pending);
  addEventListener('hashchange', () => go(readHash(), true));
  Promise.all([document.fonts.load('600 36px Wanted'), document.fonts.load('900 78px Wanted'),
    document.fonts.ready]).then(() => { if (!editing()) render(); }).catch(() => {});
})();
