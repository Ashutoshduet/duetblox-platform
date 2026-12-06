// Child buttons act when the finger lifts (pointerup on the same button it went down on): quick on old tablet
// browsers, works with touch, mouse and pen, and a block dragged over a button never presses it. Keyboard
// activation (Enter/Space gives a click with detail 0) still works for accessibility.
export function press(fn) {
  return {
    onPointerDown: (e) => { e.currentTarget.dataset.kgDown = String(e.pointerId); },
    onPointerUp: (e) => {
      const el = e.currentTarget;
      if (el.dataset.kgDown !== String(e.pointerId) || el.disabled) return;
      delete el.dataset.kgDown;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      fn(e);
    },
    onPointerLeave: (e) => { delete e.currentTarget.dataset.kgDown; },
    onClick: (e) => { if (e.detail === 0) fn(e); },
  };
}
