// Build 17 – Hand in to my LMS: the pure parts (the LMS address, file names). The panel itself is the LMS's own
// (duet-lms-source lms-build/school/duet-handin.js) and is checked in the browser by the Build 17 e2e tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import {lmsRoot, fileName, PANEL_V, LMS_PATH} from './handin.js';

test('the LMS is on this same website, never another one', () => {
  assert.equal(lmsRoot({protocol: 'https:', origin: 'https://duetpower.in'}), 'https://duetpower.in/lms/');
  assert.equal(lmsRoot({protocol: 'http:', origin: 'http://127.0.0.1:8998'}), 'http://127.0.0.1:8998/lms/');
  assert.equal(lmsRoot({protocol: 'file:', origin: 'null'}), '');
  assert.equal(lmsRoot({protocol: 'chrome-extension:', origin: 'chrome-extension://x'}), '');
  assert.equal(lmsRoot(undefined), '');
  assert.equal(LMS_PATH, '/lms/'); assert.match(PANEL_V, /^h\d+$/);
});
test('file names the LMS keeps (letters, numbers, spaces, . _ ( ) -) with the right ending', () => {
  assert.equal(fileName('My first project', 'sb3'), 'My first project.sb3');
  assert.equal(fileName('पतंग <उड़ाओ>!', 'sb3'), 'पतंग उड़ाओ.sb3');
  assert.equal(fileName('../../etc/passwd', 'py'), 'etcpasswd.py');
  assert.equal(fileName('', 'py', 'my-program'), 'my-program.py');
  assert.equal(fileName('robot.sb3', 'sb3'), 'robot.sb3');
  assert.equal(fileName('x'.repeat(200), 'py').length, 63);
  assert.equal(fileName('name...', 'py'), 'name.py');
});
