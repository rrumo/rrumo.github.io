/* 발굴단 GOTY 2026 — 확정 리캡 15장 통합 브릿지
   recap/js/slides-render.js 단일 렌더러에 직접 위임 (중복 코드 제거) */
(function (W) {
  'use strict';

  function recapAsset(rel) {
    if (!rel) return '';
    if (/^(https?:|data:|\.\.\/)/i.test(rel)) return rel;
    return '../recap/' + String(rel).replace(/^\.?\//, '');
  }

  function buildRecapSlidesHtml() {
    if (!W.RecapRenderer || typeof W.RecapRenderer.buildSlidesHtml !== 'function') return [];
    return W.RecapRenderer.buildSlidesHtml({ assetPrefix: '../recap/', mode: 'live' });
  }

  function bindRecapWidgets() {
    if (W.RecapRenderer && typeof W.RecapRenderer.bindWidgets === 'function') {
      W.RecapRenderer.bindWidgets({ assetPrefix: '../recap/' });
    }
  }

  W.LiveRecapBridge = { recapAsset, buildRecapSlidesHtml, bindRecapWidgets };
})(window);
