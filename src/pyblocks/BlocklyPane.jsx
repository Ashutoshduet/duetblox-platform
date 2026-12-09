import React, {forwardRef, useEffect, useImperativeHandle, useRef} from 'react';
import * as BlocklyModule from 'blockly/core';
import 'blockly/blocks';
import {pythonGenerator, Order} from 'blockly/python';
import * as En from 'blockly/msg/en';
import * as Hi from 'blockly/msg/hi';
import {appPath} from '../app-paths.js';
import {applyLocale, defineBlocks, generatePython, countBlocks, toolbox, makeTheme, codeFromState} from './blocks.js';
import {pythonToBlocks} from './pyparse.js';
import {pageZoom} from '../fit-zoom.js';

export const Blockly = BlocklyModule.default?.setLocale ? BlocklyModule.default : BlocklyModule;
let theme = null;
// Build 28: on a zoomed classroom panel (fit-zoom.js) Blockly does its own pointer maths, so its area cancels the page
// zoom (CSS) and grows with its own scale instead; its pop-ups (dropdowns, tooltips, menus) live in a layer that also
// cancels the zoom, so they open where the finger is.
function blocklyLayer() {
  let layer = document.getElementById('duet-blockly-layer');
  if (!layer) {layer = document.createElement('div'); layer.id = 'duet-blockly-layer'; document.body.appendChild(layer);}
  return layer;
}
export function prepareBlockly(locale) {
  try {Blockly.common.setParentContainer?.(blocklyLayer());} catch {}
  applyLocale(Blockly, locale, {en: En, hi: Hi});
  defineBlocks(Blockly, pythonGenerator, Order);
  theme ||= makeTheme(Blockly);
}
export const headlessCode = state => codeFromState(Blockly, pythonGenerator, state);
// Build 21: Python text back to blocks, with the generator's own list of names it would rename
export const textToBlocks = code => pythonToBlocks(code, {reserved: pythonGenerator.RESERVED_WORDS_});

// Build 21 (step debugger): the blocks a value chip sits beside, and the name it shows there
const VALUE_BLOCKS = new Set(['variables_set', 'math_change', 'controls_for', 'controls_forEach']);
function chipName(block) {
  if (VALUE_BLOCKS.has(block.type)) return block.getField('VAR')?.getText?.() || null;
  if (block.type === 'py_list_append') {const list = block.getInputTargetBlock('LIST'); return list?.type === 'variables_get' ? list.getField('VAR')?.getText?.() || null : null;}
  return null;
}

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
const BlocklyPane = forwardRef(function BlocklyPane({locale, initialState, onChange, onSelect, label}, ref) {
  const host = useRef(null), workspace = useRef(null), layout = useRef(null), timer = useRef(0), changeRef = useRef(onChange), localeRef = useRef(locale);
  const chipLayer = useRef(null), chipValues = useRef(null), chipFrame = useRef(0);
  const pendingState = useRef(initialState);
  changeRef.current = onChange;
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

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
    const zoom = pageZoom(), width = (host.current.getBoundingClientRect().width || 800) / zoom;
    const saved = workspace.current ? Blockly.serialization.workspaces.save(workspace.current) : pendingState.current;
    workspace.current?.dispose();
    prepareBlockly(localeRef.current);
    layout.current = layoutFor(width);
    const ws = Blockly.inject(host.current, {
      toolbox: toolbox(), theme, renderer: 'zelos', media: appPath('/pyblocks/media/'), sounds: false,
      trashcan: true, horizontalLayout: layout.current === 'top', toolboxPosition: 'start',
      zoom: {controls: true, wheel: true, startScale: scaleFor(width) * zoom, maxScale: 2.2 * zoom, minScale: 0.4, scaleSpeed: 1.15, pinch: true},
      move: {scrollbars: true, drag: true, wheel: false},
      grid: {spacing: 28, length: 2, colour: '#dbe7df', snap: false},
      maxTrashcanContents: 30
    });
    workspace.current = ws;
    load(saved);
    ws.addChangeListener(event => {
      if (chipValues.current && (event.type === Blockly.Events.VIEWPORT_CHANGE || event.type === Blockly.Events.BLOCK_MOVE)) placeChipsSoon();
      if (event.type === Blockly.Events.SELECTED && event.newElementId) selectRef.current?.(event.newElementId);
      if (event.isUiEvent || IGNORED.has(event.type)) return;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {timer.current = 0; emit(false);}, 120);
    });
  };

  // Value chips: "= 40" beside every block that sets a variable, while the step debugger is open. They sit on a
  // layer over the workspace that never catches a tap, and follow scrolling and zooming.
  const placeChips = () => {
    chipFrame.current = 0;
    const layer = chipLayer.current, ws = workspace.current, values = chipValues.current;
    if (!layer) return;
    layer.replaceChildren();
    if (!ws || !values) return;
    const box = host.current.getBoundingClientRect();
    for (const block of ws.getAllBlocks(false)) {
      const name = chipName(block);
      const value = name && values[name];
      if (!value) continue;
      const rect = block.getSvgRoot?.()?.getBoundingClientRect?.();
      if (!rect || rect.bottom < box.top || rect.top > box.bottom) continue;
      const chip = document.createElement('span');
      chip.className = `pyb-value-chip${value.changed ? ' is-changed' : ''}`;
      chip.textContent = `= ${value.text}`;
      chip.style.left = `${Math.round(rect.right - box.left + 6)}px`;
      chip.style.top = `${Math.round(rect.top - box.top + 3)}px`;
      layer.appendChild(chip);
    }
  };
  const placeChipsSoon = () => {if (!chipFrame.current) chipFrame.current = requestAnimationFrame(placeChips);};

  useEffect(() => {
    inject();
    const observer = new ResizeObserver(() => {
      if (!host.current || !workspace.current) return;
      const width = host.current.getBoundingClientRect().width / pageZoom();
      if (width > 0 && layoutFor(width) !== layout.current) inject();
      else Blockly.svgResize(workspace.current);
      placeChipsSoon();
    });
    observer.observe(host.current);
    return () => {observer.disconnect(); clearTimeout(timer.current); cancelAnimationFrame(chipFrame.current); workspace.current?.dispose(); workspace.current = null;};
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
    // Build 21: value chips ({name: {text, changed}} or null to remove them) and the block the child picked
    showValues(values) {chipValues.current = values || null; placeChipsSoon();},
    selectedId() {
      try {const picked = Blockly.common.getSelected?.(); return picked && picked.id && workspace.current?.getBlockById(picked.id) ? picked.id : null;} catch {return null;}
    },
    undo: () => workspace.current?.undo(false),
    redo: () => workspace.current?.undo(true),
    cleanUp: () => workspace.current?.cleanUp(),
    resize: () => workspace.current && Blockly.svgResize(workspace.current)
  }));

  return <>
    <div className="pyb-blockly" ref={host} aria-label={label} role="application"/>
    <div className="pyb-chips" ref={chipLayer} aria-hidden="true"/>
  </>;
});

export default BlocklyPane;
