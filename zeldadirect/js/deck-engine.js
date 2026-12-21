/* ============================================================
   ZELDA DIRECT 2026 — BROADCAST SLIDE ENGINE + INLINE EDITOR
   Parity with TGA 2026 v2 Deck Engine (E=Edit, O=Overview, N=Notes, S=Presenter, F=Fullscreen)
   ============================================================ */
(function () {
  'use strict';

  var stage = document.getElementById('zd-stage');
  var slides = Array.prototype.slice.call(document.querySelectorAll('.zd-slide'));
  var total = slides.length;
  var current = 0;
  var currentStageScale = 1;

  var overviewEl = document.getElementById('zd-overview');
  var overviewGrid = document.getElementById('zd-overview-grid');
  var overviewCloseBtn = document.getElementById('zd-overview-close');
  var overviewBuilt = false;

  var notesDrawer = document.getElementById('zd-notes-drawer');
  var notesContent = document.getElementById('zd-notes-content');

  var presenterWin = null;

  /* Inline Editor State */
  var STORAGE_KEY = 'zeldadirect_2026_edits_v1';
  var editMode = false;
  var selectedEl = null;
  var hoveredEl = null;
  var editingTextEl = null;
  var dragState = null;
  var editBar = null;
  var editToast = null;
  var editToastTimer = null;
  var undoStacks = {};
  var originalSlidesHtml = slides.map(function (s) { return s.innerHTML; });

  function scaleStage() {
    if (!stage) return;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var sc = Math.min(vw / 1920, vh / 1080);
    currentStageScale = sc;
    stage.style.transform = 'scale(' + sc.toFixed(5) + ')';
  }

  function updateNotes() {
    if (!notesContent || !slides[current]) return;
    var aside = slides[current].querySelector('aside.notes');
    notesContent.textContent = aside ? aside.textContent.trim() : '발표자 메모 없음';
  }

  function syncPresenter() {
    if (!presenterWin || presenterWin.closed) return;
    try {
      var doc = presenterWin.document;
      var curEl = doc.getElementById('p-cur');
      var nextEl = doc.getElementById('p-next');
      var noteEl = doc.getElementById('p-note');
      var numEl = doc.getElementById('p-num');
      if (numEl) numEl.textContent = (current + 1) + ' / ' + total;
      if (curEl) {
        curEl.innerHTML = '';
        var c = slides[current].cloneNode(true);
        c.classList.add('active');
        curEl.appendChild(c);
      }
      if (nextEl) {
        nextEl.innerHTML = '';
        if (current + 1 < total) {
          var n = slides[current + 1].cloneNode(true);
          n.classList.add('active');
          nextEl.appendChild(n);
        }
      }
      if (noteEl) {
        var aside = slides[current].querySelector('aside.notes');
        noteEl.textContent = aside ? aside.textContent.trim() : '발표자 메모 없음';
      }
    } catch (_) {}
  }

  function goTo(idx) {
    if (total === 0) return;
    var clamped = Math.max(0, Math.min(total - 1, idx));
    slides[current].classList.remove('active');
    current = clamped;
    slides[current].classList.add('active');
    if (window.location.hash !== '#' + (current + 1)) {
      try {
        history.replaceState(null, '', '#' + (current + 1));
      } catch (_) {
        window.location.hash = '#' + (current + 1);
      }
    }
    updateNotes();
    updateEditBarSlideLabel();
    syncPresenter();
  }

  function next() { goTo(current + 1); }
  function prev() { goTo(current - 1); }

  function scaleOverviewThumbs() {
    if (!overviewGrid) return;
    var thumbs = overviewGrid.querySelectorAll('.zd-thumb');
    for (var i = 0; i < thumbs.length; i++) {
      var inner = thumbs[i].querySelector('.zd-thumb-inner');
      if (!inner) continue;
      var w = thumbs[i].clientWidth || 300;
      inner.style.transform = 'scale(' + (w / 1920).toFixed(4) + ')';
    }
  }

  function buildOverview() {
    if (!overviewGrid) return;
    overviewGrid.innerHTML = '';
    for (var i = 0; i < total; i++) {
      (function (idx) {
        var wrap = document.createElement('div');
        wrap.className = 'zd-thumb' + (idx === current ? ' current' : '');
        var inner = document.createElement('div');
        inner.className = 'zd-thumb-inner';
        var clone = slides[idx].cloneNode(true);
        clone.classList.add('active');
        inner.appendChild(clone);
        var num = document.createElement('div');
        num.className = 'zd-thumb-num';
        num.textContent = (idx + 1 < 10 ? '0' : '') + (idx + 1);
        wrap.appendChild(inner);
        wrap.appendChild(num);
        wrap.addEventListener('click', function () {
          goTo(idx);
          toggleOverview(false);
        });
        overviewGrid.appendChild(wrap);
      })(i);
    }
    overviewBuilt = true;
    requestAnimationFrame(scaleOverviewThumbs);
  }

  function toggleOverview(force) {
    if (!overviewEl) return;
    var open = typeof force === 'boolean' ? force : !overviewEl.classList.contains('open');
    if (open) {
      if (!overviewBuilt) buildOverview();
      else {
        var thumbs = overviewGrid.querySelectorAll('.zd-thumb');
        for (var i = 0; i < thumbs.length; i++) {
          thumbs[i].classList.toggle('current', i === current);
        }
        requestAnimationFrame(scaleOverviewThumbs);
      }
      overviewEl.classList.add('open');
    } else {
      overviewEl.classList.remove('open');
    }
  }

  function toggleNotes(force) {
    if (!notesDrawer) return;
    var open = typeof force === 'boolean' ? force : !notesDrawer.classList.contains('open');
    notesDrawer.classList.toggle('open', open);
    if (open) updateNotes();
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
    }
  }

  function openPresenter() {
    if (presenterWin && !presenterWin.closed) {
      presenterWin.focus();
      syncPresenter();
      return;
    }
    presenterWin = window.open('', 'zdPresenter', 'width=1280,height=780');
    if (!presenterWin) {
      showToast('팝업 차단을 해제해줘');
      return;
    }
    var styles = Array.prototype.slice.call(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map(function (el) { return el.outerHTML; }).join('\n');
    presenterWin.document.open();
    presenterWin.document.write(
      '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>젤다 다이렉트 발표자 모드</title>' +
      styles +
      '<style>body{background:#050d0a;color:#f4efe4;padding:18px;overflow:auto;display:grid;grid-template-columns:1.35fr 0.85fr;grid-template-rows:auto 1fr;gap:16px;height:100vh;}' +
      '.p-head{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;font-weight:800;color:#f2d283;}' +
      '.p-box{position:relative;aspect-ratio:16/9;overflow:hidden;border:1.5px solid rgba(217,178,95,0.4);border-radius:12px;background:#07120e;}' +
      '.p-box .zd-slide{transform:scale(0.36);transform-origin:top left;}' +
      '.p-note{background:#0d1f18;border:1px solid rgba(72,201,176,0.35);border-radius:12px;padding:18px;font-size:20px;line-height:1.65;white-space:pre-wrap;overflow:auto;}' +
      '</style></head><body>' +
      '<div class="p-head"><span>ZELDA DIRECT 발표자 모드</span><span id="p-num"></span></div>' +
      '<div style="display:flex;flex-direction:column;gap:12px;"><div class="p-box" id="p-cur"></div><div class="p-note" id="p-note"></div></div>' +
      '<div style="display:flex;flex-direction:column;gap:12px;"><div style="font-size:14px;color:#8fa89d;font-weight:700;">NEXT SLIDE</div><div class="p-box" id="p-next"></div></div>' +
      '</body></html>'
    );
    presenterWin.document.close();
    presenterWin.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight' || ev.key === ' ') { ev.preventDefault(); next(); }
      else if (ev.key === 'ArrowLeft') { ev.preventDefault(); prev(); }
    });
    setTimeout(syncPresenter, 100);
  }

  /* ============================================================
     INLINE ELEMENT & TEXT EDITOR (Press 'E' to toggle)
     ============================================================ */
  function showToast(msg) {
    if (!editToast) {
      editToast = document.createElement('div');
      editToast.className = 'zd-edit-toast';
      document.body.appendChild(editToast);
    }
    editToast.textContent = msg;
    editToast.classList.add('show');
    if (editToastTimer) clearTimeout(editToastTimer);
    editToastTimer = setTimeout(function () {
      if (editToast) editToast.classList.remove('show');
    }, 1800);
  }

  function loadSavedEdits() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var map = JSON.parse(raw);
      if (!map || typeof map !== 'object') return;
      for (var k in map) {
        if (!Object.prototype.hasOwnProperty.call(map, k)) continue;
        var idx = parseInt(k, 10);
        if (!isNaN(idx) && idx >= 0 && idx < total && typeof map[k] === 'string') {
          slides[idx].innerHTML = map[k];
        }
      }
    } catch (_) {}
  }

  function getCleanSlideInnerHtml(idx) {
    var clone = slides[idx].cloneNode(true);
    var marked = clone.querySelectorAll('.zd-edit-selected, .zd-edit-hover, [contenteditable]');
    for (var i = 0; i < marked.length; i++) {
      marked[i].classList.remove('zd-edit-selected', 'zd-edit-hover');
      marked[i].removeAttribute('contenteditable');
    }
    return clone.innerHTML;
  }

  function saveSlideEdit(idx) {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      var map = raw ? JSON.parse(raw) : {};
      if (!map || typeof map !== 'object') map = {};
      var html = getCleanSlideInnerHtml(idx);
      if (html === originalSlidesHtml[idx]) delete map[String(idx)];
      else map[String(idx)] = html;
      if (Object.keys(map).length === 0) window.localStorage.removeItem(STORAGE_KEY);
      else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch (_) {}
    overviewBuilt = false;
    syncPresenter();
  }

  function pushUndo(idx) {
    if (!undoStacks[idx]) undoStacks[idx] = [];
    var snap = getCleanSlideInnerHtml(idx);
    var st = undoStacks[idx];
    if (st.length === 0 || st[st.length - 1] !== snap) {
      st.push(snap);
      if (st.length > 30) st.shift();
    }
  }

  function stopTextEditing() {
    if (editingTextEl) {
      editingTextEl.removeAttribute('contenteditable');
      editingTextEl = null;
      saveSlideEdit(current);
    }
  }

  function clearSelection() {
    stopTextEditing();
    if (selectedEl) {
      selectedEl.classList.remove('zd-edit-selected');
      selectedEl = null;
    }
    if (hoveredEl) {
      hoveredEl.classList.remove('zd-edit-hover');
      hoveredEl = null;
    }
  }

  function selectElement(el) {
    if (selectedEl === el) return;
    stopTextEditing();
    if (selectedEl) selectedEl.classList.remove('zd-edit-selected');
    selectedEl = el;
    if (selectedEl) {
      selectedEl.classList.remove('zd-edit-hover');
      selectedEl.classList.add('zd-edit-selected');
    }
  }

  function getEditableTarget(rawTarget) {
    var activeSlide = slides[current];
    if (!activeSlide || !rawTarget || !activeSlide.contains(rawTarget)) return null;
    if (rawTarget === activeSlide) return null;
    if (rawTarget.classList && rawTarget.classList.contains('zd-backdrop')) return null;
    if (rawTarget.closest && rawTarget.closest('aside.notes')) return null;
    return rawTarget;
  }

  function applyElementTransform(el, dx, dy, sc) {
    el.setAttribute('data-zd-dx', String(Math.round(dx)));
    el.setAttribute('data-zd-dy', String(Math.round(dy)));
    el.setAttribute('data-zd-sc', sc.toFixed(3));
    el.style.transform = 'translate(' + Math.round(dx) + 'px, ' + Math.round(dy) + 'px) scale(' + sc.toFixed(3) + ')';
  }

  function readElementTransform(el) {
    return {
      dx: parseFloat(el.getAttribute('data-zd-dx') || '0') || 0,
      dy: parseFloat(el.getAttribute('data-zd-dy') || '0') || 0,
      sc: parseFloat(el.getAttribute('data-zd-sc') || '1') || 1
    };
  }

  function adjustFontSize(delta) {
    if (!selectedEl) { showToast('먼저 요소를 클릭해 선택해줘'); return; }
    pushUndo(current);
    var cur = parseFloat(window.getComputedStyle(selectedEl).fontSize) || 24;
    var nextSize = Math.max(12, Math.min(180, Math.round(cur + delta)));
    selectedEl.style.fontSize = nextSize + 'px';
    saveSlideEdit(current);
    showToast('글자 크기: ' + nextSize + 'px');
  }

  function adjustScale(delta) {
    if (!selectedEl) { showToast('먼저 요소를 클릭해 선택해줘'); return; }
    pushUndo(current);
    var t = readElementTransform(selectedEl);
    var nextSc = Math.max(0.25, Math.min(3.0, t.sc + delta));
    applyElementTransform(selectedEl, t.dx, t.dy, nextSc);
    saveSlideEdit(current);
    showToast('요소 크기: ' + Math.round(nextSc * 100) + '%');
  }

  function deleteSelected() {
    if (!selectedEl) { showToast('먼저 삭제할 요소를 선택해줘'); return; }
    var target = selectedEl;
    pushUndo(current);
    clearSelection();
    if (target.parentNode) target.parentNode.removeChild(target);
    saveSlideEdit(current);
    showToast('요소 삭제됨 (Ctrl+Z 되돌리기)');
  }

  function resetSelectedTransform() {
    if (!selectedEl) { showToast('먼저 요소를 선택해줘'); return; }
    pushUndo(current);
    selectedEl.removeAttribute('data-zd-dx');
    selectedEl.removeAttribute('data-zd-dy');
    selectedEl.removeAttribute('data-zd-sc');
    selectedEl.style.transform = '';
    selectedEl.style.fontSize = '';
    saveSlideEdit(current);
    showToast('선택 요소 위치/크기 초기화됨');
  }

  function startTextEditing(el, skipUndo) {
    if (!el) return;
    if (el.tagName && el.tagName.toLowerCase() === 'img') {
      showToast('이미지는 드래그 이동 및 확대/축소 가능');
      return;
    }
    if (!skipUndo) pushUndo(current);
    editingTextEl = el;
    el.setAttribute('contenteditable', 'true');
    el.focus();
  }

  function addFreeText() {
    var activeSlide = slides[current];
    if (!activeSlide) return;
    pushUndo(current);
    var box = document.createElement('div');
    box.className = 'zd-free-text';
    box.textContent = '새 텍스트 (더블클릭 수정)';
    applyElementTransform(box, -120, -40, 1);
    activeSlide.appendChild(box);
    selectElement(box);
    startTextEditing(box, true);
    saveSlideEdit(current);
  }

  function undoCurrentSlide() {
    var st = undoStacks[current];
    if (!st || st.length === 0) { showToast('되돌릴 작업 없음'); return; }
    clearSelection();
    slides[current].innerHTML = st.pop();
    saveSlideEdit(current);
    showToast('실행 취소됨');
  }

  function resetCurrentSlide() {
    pushUndo(current);
    clearSelection();
    slides[current].innerHTML = originalSlidesHtml[current];
    saveSlideEdit(current);
    showToast('현재 슬라이드 원본 복구됨');
  }

  function exportEditedHtml() {
    stopTextEditing();
    var wasEditing = editMode;
    if (wasEditing) {
      clearSelection();
      document.body.classList.remove('zd-editing');
    }
    var docClone = document.documentElement.cloneNode(true);
    ['#zd-edit-bar', '.zd-edit-toast'].forEach(function (sel) {
      var n = docClone.querySelector(sel);
      if (n && n.parentNode) n.parentNode.removeChild(n);
    });
    var ov = docClone.querySelector('#zd-overview');
    if (ov) {
      ov.classList.remove('open');
      var og = ov.querySelector('#zd-overview-grid');
      if (og) og.innerHTML = '';
    }
    var nd = docClone.querySelector('#zd-notes-drawer');
    if (nd) nd.classList.remove('open');
    var marked = docClone.querySelectorAll('.zd-edit-selected, .zd-edit-hover, [contenteditable]');
    for (var i = 0; i < marked.length; i++) {
      marked[i].classList.remove('zd-edit-selected', 'zd-edit-hover');
      marked[i].removeAttribute('contenteditable');
    }
    var outHtml = '<!DOCTYPE html>\n' + docClone.outerHTML;
    if (wasEditing) document.body.classList.add('zd-editing');
    var blob = new Blob([outHtml], { type: 'text/html;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'ZELDA-DIRECT-2026-edited.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    showToast('편집본 HTML 저장됨 (ZELDA-DIRECT-2026-edited.html)');
  }

  function ensureEditBar() {
    if (editBar) return;
    editBar = document.createElement('div');
    editBar.id = 'zd-edit-bar';
    editBar.className = 'zd-edit-bar';
    editBar.innerHTML = [
      '<span class="zd-edit-pill" id="zd-edit-slide-pill">편집 #01</span>',
      '<span class="zd-edit-sep"></span>',
      '<button type="button" class="zd-edit-btn" data-ed="font-minus">A-</button>',
      '<button type="button" class="zd-edit-btn" data-ed="font-plus">A+</button>',
      '<button type="button" class="zd-edit-btn" data-ed="scale-minus">축소</button>',
      '<button type="button" class="zd-edit-btn" data-ed="scale-plus">확대</button>',
      '<button type="button" class="zd-edit-btn" data-ed="add-text">+ 텍스트</button>',
      '<button type="button" class="zd-edit-btn" data-ed="reset-el">원위치</button>',
      '<button type="button" class="zd-edit-btn danger" data-ed="delete">삭제</button>',
      '<span class="zd-edit-sep"></span>',
      '<button type="button" class="zd-edit-btn" data-ed="undo">되돌리기</button>',
      '<button type="button" class="zd-edit-btn" data-ed="reset-slide">슬라이드 복구</button>',
      '<button type="button" class="zd-edit-btn primary" data-ed="export">HTML 저장</button>',
      '<button type="button" class="zd-edit-btn" data-ed="close">완료 (E)</button>'
    ].join('');
    document.body.appendChild(editBar);

    editBar.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('[data-ed]') : null;
      if (!btn) return;
      ev.stopPropagation();
      var act = btn.getAttribute('data-ed');
      if (act === 'font-minus') adjustFontSize(-4);
      else if (act === 'font-plus') adjustFontSize(4);
      else if (act === 'scale-minus') adjustScale(-0.08);
      else if (act === 'scale-plus') adjustScale(0.08);
      else if (act === 'add-text') addFreeText();
      else if (act === 'reset-el') resetSelectedTransform();
      else if (act === 'delete') deleteSelected();
      else if (act === 'undo') undoCurrentSlide();
      else if (act === 'reset-slide') resetCurrentSlide();
      else if (act === 'export') exportEditedHtml();
      else if (act === 'close') toggleEditMode(false);
    });
  }

  function updateEditBarSlideLabel() {
    var pill = document.getElementById('zd-edit-slide-pill');
    if (pill) {
      var n = (current + 1 < 10 ? '0' : '') + (current + 1);
      pill.textContent = '편집 #' + n;
    }
  }

  function toggleEditMode(force) {
    var nextState = typeof force === 'boolean' ? force : !editMode;
    if (nextState === editMode) return;
    editMode = nextState;
    if (editMode) {
      ensureEditBar();
      toggleOverview(false);
      document.body.classList.add('zd-editing');
      updateEditBarSlideLabel();
      showToast('편집 모드 ON (클릭: 이동 · 더블클릭: 텍스트 · E: 종료)');
    } else {
      clearSelection();
      document.body.classList.remove('zd-editing');
      showToast('편집 모드 OFF (변경 자동 저장됨)');
    }
  }

  if (stage) {
    stage.addEventListener('mousemove', function (ev) {
      if (!editMode) return;
      if (dragState) {
        var dx = dragState.startDx + (ev.clientX - dragState.startX) / currentStageScale;
        var dy = dragState.startDy + (ev.clientY - dragState.startY) / currentStageScale;
        if (!dragState.moved && (Math.abs(ev.clientX - dragState.startX) > 3 || Math.abs(ev.clientY - dragState.startY) > 3)) {
          dragState.moved = true;
          pushUndo(current);
        }
        if (dragState.moved) applyElementTransform(dragState.el, dx, dy, dragState.sc);
        return;
      }
      if (editingTextEl) return;
      var t = getEditableTarget(ev.target);
      if (hoveredEl && hoveredEl !== t) hoveredEl.classList.remove('zd-edit-hover');
      hoveredEl = (t && t !== selectedEl) ? t : null;
      if (hoveredEl) hoveredEl.classList.add('zd-edit-hover');
    });

    stage.addEventListener('mousedown', function (ev) {
      if (!editMode || ev.button !== 0) return;
      var t = getEditableTarget(ev.target);
      if (!t) { clearSelection(); return; }
      if (editingTextEl && (editingTextEl === t || editingTextEl.contains(t))) return;
      selectElement(t);
      var tr = readElementTransform(t);
      dragState = {
        el: t,
        startX: ev.clientX,
        startY: ev.clientY,
        startDx: tr.dx,
        startDy: tr.dy,
        sc: tr.sc,
        moved: false
      };
      ev.preventDefault();
    });

    window.addEventListener('mouseup', function () {
      if (dragState) {
        var didMove = dragState.moved;
        dragState = null;
        if (didMove) saveSlideEdit(current);
      }
    });

    stage.addEventListener('dblclick', function (ev) {
      if (!editMode) return;
      var t = getEditableTarget(ev.target);
      if (!t) return;
      ev.preventDefault();
      ev.stopPropagation();
      selectElement(t);
      startTextEditing(t);
    });

    /* Interactive Poll Highlight on Slide #17 (when not editing) */
    stage.addEventListener('click', function (ev) {
      if (editMode) return;
      var opt = ev.target && ev.target.closest ? ev.target.closest('.poll-option') : null;
      if (!opt) return;
      opt.classList.toggle('picked');
    });
  }

  /* Discreet hover dock buttons */
  var dock = document.getElementById('zd-hover-dock');
  if (dock) {
    dock.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      if (act === 'prev') prev();
      else if (act === 'next') next();
      else if (act === 'edit') toggleEditMode();
      else if (act === 'overview') toggleOverview();
      else if (act === 'notes') toggleNotes();
      else if (act === 'presenter') openPresenter();
      else if (act === 'fullscreen') toggleFullscreen();
    });
  }

  document.addEventListener('keydown', function (ev) {
    var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
    var isEditable = (tag === 'input' || tag === 'textarea' || tag === 'select' || (ev.target && ev.target.isContentEditable));

    if (editMode && (ev.ctrlKey || ev.metaKey) && (ev.key === 'z' || ev.key === 'Z') && !isEditable) {
      ev.preventDefault();
      undoCurrentSlide();
      return;
    }
    if (isEditable) {
      if (ev.key === 'Escape') { ev.preventDefault(); stopTextEditing(); }
      return;
    }
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;

    var key = ev.key;
    if (key === 'e' || key === 'E') { ev.preventDefault(); toggleEditMode(); return; }
    if (editMode) {
      if ((key === 'Delete' || key === 'Backspace') && selectedEl) {
        ev.preventDefault();
        deleteSelected();
        return;
      } else if (key === 'Escape') {
        ev.preventDefault();
        if (selectedEl) clearSelection();
        else toggleEditMode(false);
        return;
      }
    }

    if (key === 'ArrowRight' || key === 'ArrowDown' || key === ' ' || key === 'PageDown') {
      ev.preventDefault();
      if (editMode) clearSelection();
      next();
    } else if (key === 'ArrowLeft' || key === 'ArrowUp' || key === 'PageUp') {
      ev.preventDefault();
      if (editMode) clearSelection();
      prev();
    } else if (key === 'Home') {
      ev.preventDefault();
      if (editMode) clearSelection();
      goTo(0);
    } else if (key === 'End') {
      ev.preventDefault();
      if (editMode) clearSelection();
      goTo(total - 1);
    } else if (key === 'o' || key === 'O') {
      ev.preventDefault();
      toggleOverview();
    } else if (key === 'n' || key === 'N') {
      ev.preventDefault();
      toggleNotes();
    } else if (key === 'f' || key === 'F') {
      ev.preventDefault();
      toggleFullscreen();
    } else if (key === 's' || key === 'S') {
      ev.preventDefault();
      openPresenter();
    } else if (key === 'Escape') {
      if (overviewEl && overviewEl.classList.contains('open')) { ev.preventDefault(); toggleOverview(false); }
      else if (notesDrawer && notesDrawer.classList.contains('open')) { ev.preventDefault(); toggleNotes(false); }
    }
  });

  if (overviewCloseBtn) {
    overviewCloseBtn.addEventListener('click', function () { toggleOverview(false); });
  }

  window.addEventListener('resize', function () {
    scaleStage();
    if (overviewEl && overviewEl.classList.contains('open')) scaleOverviewThumbs();
  });

  window.addEventListener('hashchange', function () {
    var m = /^#(\d+)$/.exec(window.location.hash || '');
    if (m) {
      var n = parseInt(m[1], 10) - 1;
      if (n >= 0 && n < total && n !== current) goTo(n);
    }
  });

  window.__ZD_DECK__ = {
    goTo: goTo,
    next: next,
    prev: prev,
    toggleEditMode: toggleEditMode,
    exportEditedHtml: exportEditedHtml,
    toggleOverview: toggleOverview,
    toggleNotes: toggleNotes,
    openPresenter: openPresenter,
    get current() { return current; },
    get total() { return total; }
  };

  loadSavedEdits();
  scaleStage();
  var initMatch = /^#(\d+)$/.exec(window.location.hash || '');
  var initIdx = initMatch ? parseInt(initMatch[1], 10) - 1 : 0;
  goTo(isNaN(initIdx) ? 0 : initIdx);
})();
