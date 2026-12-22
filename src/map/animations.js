const DASH_STEPS = [
  [0, 2, 3],
  [1, 2, 2],
  [2, 2, 1],
  [3, 2, 0],
  [0, 1, 3, 1],
];

let animFrameId = null;

export function startMapAnimations(getMapFn, isWiredFn) {
  if (animFrameId) cancelAnimationFrame(animFrameId);
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  let lastDashTick = 0;
  let dashIdx = 0;

  function frame(ts) {
    const map = getMapFn();
    if (!map || !isWiredFn()) {
      animFrameId = requestAnimationFrame(frame);
      return;
    }
    const phase = (ts % 2200) / 2200;
    const radius = 10 + phase * 14;
    const opacity = Math.max(0.05, 0.78 * (1 - phase));

    for (const id of ['layer-dams-pulse', 'layer-quakes-pulse', 'layer-eonet-pulse', 'layer-ports-pulse']) {
      if (map.getLayer(id)) {
        map.setPaintProperty(id, 'circle-radius', radius);
        map.setPaintProperty(id, 'circle-stroke-opacity', opacity);
      }
    }

    if (ts - lastDashTick > 160) {
      lastDashTick = ts;
      dashIdx = (dashIdx + 1) % DASH_STEPS.length;
      if (map.getLayer('layer-cables')) {
        map.setPaintProperty('layer-cables', 'line-dasharray', DASH_STEPS[dashIdx]);
      }
    }

    animFrameId = requestAnimationFrame(frame);
  }

  animFrameId = requestAnimationFrame(frame);
}
