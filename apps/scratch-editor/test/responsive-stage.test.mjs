// Build 28.2: the stage size follows the iframe's height as well as its width (pinned Scratch GUI 15.2.0 layout).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source = await readFile(new URL('../src/responsive-stage.js', import.meta.url), 'utf8');
const {chooseStageSize, largeStageFits} = await import('data:text/javascript,' + encodeURIComponent(source));

test('short laptop iframes get the small stage, so the sprite fields and a tile row fit under it', () => {
  assert.equal(chooseStageSize(1108, 391, null), 'small'); // owner's Chrome 1190x645 (before: large 480x360, sprite pane hidden)
  assert.equal(chooseStageSize(1284, 514, null), 'small'); // 1366x768
  assert.equal(chooseStageSize(1284, 514, 'large'), 'small'); // a student's large choice only when it fits
});
test("tall iframes keep the large stage and the student's choice", () => {
  assert.equal(chooseStageSize(1340, 600, null), 'large');
  assert.equal(chooseStageSize(1340, 600, 'small'), 'small');
  assert.equal(chooseStageSize(1000, 560, null), 'small'); // narrower than 1024: small unless chosen
  assert.equal(chooseStageSize(1000, 560, 'large'), 'large'); // 408x306 constrained stage fits in 560
  assert.equal(chooseStageSize(800, 1200, 'large'), 'small'); // narrower than 850: always small
});
test('the room needed: large 480x360 needs 597px, the constrained 408x306 543px, plus a shown menu bar', () => {
  assert.equal(largeStageFits(1200, 597), true); assert.equal(largeStageFits(1200, 596), false);
  assert.equal(largeStageFits(1000, 543), true); assert.equal(largeStageFits(1000, 542), false);
  assert.equal(largeStageFits(1200, 620, 48), false); assert.equal(largeStageFits(1200, 645, 48), true);
});
