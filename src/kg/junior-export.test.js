// The KG course is part of DUETBlox Junior: every lesson's answer opens as a real Junior project and compiles to the
// same Scratch program Junior Blocks runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {LESSONS} from './lessons.js';
import {solutionProgram, countBlocks} from './engine.js';
import {kgToJunior} from './junior-export.js';
import {compileJuniorProject, countJuniorBlocks} from '../junior/model.js';

test('every lesson (with blocks) opens in Titli Blocks and compiles for the Titli Blocks stage', () => {
  let n = 0;
  for (const lesson of LESSONS.filter((l) => l.kind !== 'tap')) {
    const sol = solutionProgram(lesson), junior = kgToJunior(lesson, sol, `KG ${lesson.id}`);
    assert.equal(junior.schema, 'duetblox-junior');
    const sprites = junior.scenes[0].sprites;
    assert.equal(sprites.length, lesson.scene.actors.length, `${lesson.id} characters`);
    const jBlocks = sprites.reduce((s, p) => s + p.scripts.reduce((t, sc) => t + countJuniorBlocks(sc.blocks), 0), 0);
    assert.ok(jBlocks >= countBlocks(sol), `${lesson.id}: ${jBlocks} Titli Blocks for ${countBlocks(sol)} KG blocks`);
    for (const p of sprites) { assert.ok(Math.abs(p.x) <= 240 && Math.abs(p.y) <= 180); }
    const compiled = compileJuniorProject(junior);
    assert.ok(compiled.project.targets.length === 1 + sprites.length, `${lesson.id} compiles`);
    n++;
  }
  assert.ok(n >= 40);
});
