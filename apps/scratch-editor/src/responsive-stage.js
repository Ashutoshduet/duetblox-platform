// Scratch's upstream minimum layout is 1024px wide. An embedded editor has
// less room than the browser window, so choose its public small-stage mode
// from the iframe's own size. Keep a student's explicit size choice whenever
// it fits, and restore it after a temporarily small viewport becomes larger.
//
// Build 28.2: the iframe's HEIGHT counts too. Under the stage, Scratch's
// sprite pane needs the sprite fields (name, x, y, show, size, direction) and
// at least one whole row of sprite tiles; the large stage leaves no room for
// them in a short iframe (a laptop browser window), so the small stage is used
// there. Pinned GUI 15.2.0 layout: stage header 44px + 1px, the large stage is
// 480x360 (408x306 when the iframe is narrower than 1096px), then an 8px gap,
// the sprite fields (~101px), an 8px gap and a 64px tile row with 8px margin.
export const SPRITE_PANE_ROOM = 45 + 8 + 104 + 8 + 72;
export function largeStageFits(width, height, menuHeight = 0) {
  const stageHeight = width >= 1096 ? 360 : 306;
  return height >= menuHeight + stageHeight + SPRITE_PANE_ROOM;
}
export function chooseStageSize(width, height, preferred, menuHeight = 0) {
  if (width < 850 || !largeStageFits(width, height, menuHeight)) return 'small';
  return preferred || (width < 1024 ? 'small' : 'large');
}
export function createResponsiveStage(state, setStageSize, {menuHeight = () => 0} = {}) {
  let preferred = null;
  let applying = false;
  let disposed = false;
  let previous = state.store.getState().scratchGui.stageSize.stageSize;
  function update() {
    if (disposed || window.innerWidth <= 0 || window.innerHeight <= 0) return;
    const desired = chooseStageSize(window.innerWidth, window.innerHeight, preferred, menuHeight());
    if (state.store.getState().scratchGui.stageSize.stageSize === desired) return;
    applying = true;
    try {state.dispatch(setStageSize(desired));}
    finally {applying = false;}
  }
  const unsubscribe = state.store.subscribe(() => {
    const current = state.store.getState().scratchGui.stageSize.stageSize;
    if (current === previous) return;
    previous = current;
    if (!applying) {
      preferred = current;
      // Avoid dispatching inside another reducer notification.
      queueMicrotask(update);
    }
  });
  window.addEventListener('resize', update);
  update();
  const dispose = () => {disposed = true; unsubscribe(); window.removeEventListener('resize', update);};
  dispose.update = update; // the parent shows or hides Scratch's menu bar without a resize
  return dispose;
}
