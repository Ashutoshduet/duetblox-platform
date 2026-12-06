import React, {forwardRef, useEffect, useImperativeHandle, useRef} from 'react';
import * as BlocklyModule from 'blockly/core';
import 'blockly/blocks';
import {pythonGenerator, Order} from 'blockly/python';
import * as En from 'blockly/msg/en';
import * as Hi from 'blockly/msg/hi';
import {appPath} from '../app-paths.js';
import {applyLocale, defineBlocks, generatePython, countBlocks, toolbox, makeTheme, codeFromState} from './blocks.js';

export const Blockly = BlocklyModule.default?.setLocale ? BlocklyModule.default : BlocklyModule;
let theme = null;
export function prepareBlockly(locale) {
  applyLocale(Blockly, locale, {en: En, hi: Hi});
  defineBlocks(Blockly, pythonGenerator, Order);
  theme ||= makeTheme(Blockly);
}
export const headlessCode = state => codeFromState(Blockly, pythonGenerator, state);

// Scroll so the first blocks start near the top-left corner, beside the toolbox.
function showTopLeft(ws) {
  try {
    const box = ws.getBlocksBoundingBox();
    if (!box || !Number.isFinite(box.left) || box.right <= box.left) {ws.scrollCenter(); return;}
    ws.scroll(28 - box.left * ws.scale, 24 - box.top * ws.scale);
  } catch {ws.scrollCenter?.();}
}
const layoutFor = width => width < 470 ? 'top' : 'side';
const scaleFor = width => width < 420 ? 0.72 : width < 700 ? 0.82 : width > 1100 ? 1 : 0.9;
const IGNORED = new Set([Blockly.Events.UI, Blockly.Events.VIEWPORT_CHANGE, Blockly.Events.CLICK, Blockly.Events.SELECTED, Blockly.Events.THEME_CHANGE, Blockly.Events.TOOLBOX_ITEM_SELECT, Blockly.Events.TRASHCAN_OPEN, Blockly.Events.BUBBLE_OPEN, Blockly.Events.BLOCK_DRAG].filter(Boolean));

// Wraps one Blockly workspace.  The parent receives the saved blocks, the Python
// text and the line→block map after every change.
const BlocklyPane = forwardRef(function BlocklyPane({locale, initialState, onChange, label}, ref) {
  const host = useRef(null), workspace = useRef(null), layout = useRef(null), timer = useRef(0), changeRef = useRef(onChange), localeRef = useRef(locale);
  const pendingState = useRef(initialState);
  changeRef.current = onChange;

  // programmatic: the workspace was loaded by the page (activity switch, undo of a
  // replace), not edited by the child, so the page must not treat it as new work.
  const emit = (programmatic = false) => {
    const ws = workspace.current;
    if (!ws) return null;
    const {code, lineBlocks} = generatePython(ws, pythonGenerator);
    const next = {state: Blockly.serialization.workspaces.save(ws), code, lineBlocks, blocks: countBlocks(ws), programmatic};
    changeRef.current?.(next);
    return next;
  };
  const load = state => {
    const ws = workspace.current;
    if (!ws) {pendingState.current = state; return;}
    Blockly.Events.disable();
    try {
      ws.clear();
      try {Blockly.serialization.workspaces.load(state || {}, ws);}
      catch {ws.clear();}
    } finally {Blockly.Events.enable();}
    ws.clearUndo();
    showTopLeft(ws);
    clearTimeout(timer.current);
    emit(true);
  };
  const inject = () => {
    const width = host.current.getBoundingClientRect().width || 800;
    const saved = workspace.current ? Blockly.serialization.workspaces.save(workspace.current) : pendingState.current;
    workspace.current?.dispose();
    prepareBlockly(localeRef.current);
    layout.current = layoutFor(width);
    const ws = Blockly.inject(host.current, {
      toolbox: toolbox(), theme, renderer: 'zelos', media: appPath('/pyblocks/media/'), sounds: false,
      trashcan: true, horizontalLayout: layout.current === 'top', toolboxPosition: 'start',
      zoom: {controls: true, wheel: true, startScale: scaleFor(width), maxScale: 2.2, minScale: 0.4, scaleSpeed: 1.15, pinch: true},
      move: {scrollbars: true, drag: true, wheel: false},
      grid: {spacing: 28, length: 2, colour: '#dbe7df', snap: false},
      maxTrashcanContents: 30
    });
    workspace.current = ws;
    load(saved);
    ws.addChangeListener(event => {
      if (event.isUiEvent || IGNORED.has(event.type)) return;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {timer.current = 0; emit(false);}, 120);
    });
  };

  useEffect(() => {
    inject();
    const observer = new ResizeObserver(() => {
      if (!host.current || !workspace.current) return;
      const width = host.current.getBoundingClientRect().width;
      if (width > 0 && layoutFor(width) !== layout.current) inject();
      else Blockly.svgResize(workspace.current);
    });
    observer.observe(host.current);
    return () => {observer.disconnect(); clearTimeout(timer.current); workspace.current?.dispose(); workspace.current = null;};
  }, []);

  useEffect(() => {
    if (localeRef.current === locale) return;
    localeRef.current = locale;
    if (workspace.current) inject();
  }, [locale]);

  useImperativeHandle(ref, () => ({
    load,
    // Run reads the code through flush(), so an edit made just before pressing Run
    // (inside the 120 ms debounce) is never left out.
    flush() {
      const waiting = timer.current;
      clearTimeout(timer.current);
      timer.current = 0;
      // Nothing waiting: the page already has the current code.
      return waiting && workspace.current ? emit(false) : null;
    },
    save: () => workspace.current ? Blockly.serialization.workspaces.save(workspace.current) : pendingState.current,
    highlight(id) {
      const ws = workspace.current;
      if (!ws) return;
      try {ws.highlightBlock(id && ws.getBlockById(id) ? id : null);} catch { /* block removed while running */ }
    },
    warn(id, text) {
      const ws = workspace.current;
      for (const block of ws?.getAllBlocks(false) || []) if (block.warning || block.getIcon?.('warning')) block.setWarningText(null);
      const block = id && ws?.getBlockById(id);
      if (block) {block.setWarningText(text); ws.centerOnBlock(id);}
    },
    select(id) {
      const block = id && workspace.current?.getBlockById(id);
      if (!block) return;
      workspace.current.centerOnBlock(id);
      try {Blockly.common.setSelected(block);} catch { /* selection is optional */ }
    },
    undo: () => workspace.current?.undo(false),
    redo: () => workspace.current?.undo(true),
    cleanUp: () => workspace.current?.cleanUp(),
    resize: () => workspace.current && Blockly.svgResize(workspace.current)
  }));

  return <div className="pyb-blockly" ref={host} aria-label={label} role="application"/>;
});

export default BlocklyPane;
