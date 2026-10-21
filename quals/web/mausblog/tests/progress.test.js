import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newRun, progress } from '../progress.js';

test('progress rejects skipped phases, teleports, and remote interactions', () => {
  const run = newRun(0, 0);
  assert.throws(() => progress(run, { action: 'complete' }, 100), /closed/);
  assert.throws(() => progress(run, { action: 'enter' }, 100), /closed/);
  assert.throws(() => progress(run, { action: 'move', x: 186, z: 190 }, 1), /movement/);
  assert.throws(() => progress(run, { action: 'talk', id: 'cing' }, 100), /near/);
  assert.throws(() => progress(run, { action: 'move', x: null, z: 190 }, 1000), /movement/);
  assert.throws(() => progress(run, { action: 'talk', id: 'toString' }, 1000), /near/);
  assert.throws(() => progress(run, { action: 'talk', id: '__proto__' }, 1000), /near/);
  progress(run, { action: 'move', x: 350, z: 300 }, 0);
  assert.throws(() => progress(run, { action: 'move', x: 358, z: 300 }, 0), /movement/);
  assert.throws(() => progress(run, { action: 'move', path: [{ x: 351, z: 300 }, { x: null, z: 300 }] }, 1000), /movement/);
  assert.equal(run.x, 350, 'a rejected movement packet must not partly update position');
});

test('a complete run requires all friends, all ten notes, and the final door', () => {
  const run = newRun(0, 0);
  let now = 0;
  const move = (x, z) => progress(run, { action: 'move', x, z }, now += 10000);
  const take = id => progress(run, { action: 'note', id }, now);

  move(244, 244); progress(run, { action: 'talk', id: 'joe' }, now);
  move(200, 190); move(186, 190); move(205, 150); move(205, 122);
  progress(run, { action: 'talk', id: 'cing' }, now);
  move(205, 190); move(510, 178); progress(run, { action: 'talk', id: 'ley' }, now);
  move(440, 178); move(314, 100); progress(run, { action: 'enter' }, now);
  assert.equal(run.phase, '3d');

  assert.throws(() => progress(run, { action: 'note', id: '__proto__' }, now), /near/);
  assert.throws(() => progress(run, { action: 'move', x: 10, z: 8 }, now + 10000), /furniture/);
  assert.throws(() => progress(run, { action: 'note', id: 'window' }, now), /near/);

  move(-14.8, 18); take('window');
  move(0.5, 8.2); take('photo');
  move(1, -10); take('calendar');
  move(1, -33); move(10, -35.2); move(16.5, -35.2); take('cup');

  move(10, -31); move(25, -31); move(45, -31); move(60, -31); move(60, -18); move(70, -18); move(70, -22); take('drawing');
  move(70, -18); move(80, -18); move(80, -31); move(95, -31); move(105, -31); move(115, -31); move(145, -31); take('key');

  move(115, -31); move(80, -31); move(45, -31); move(10, -31); move(0, -31);
  move(-10, -31); move(-25, -31); move(-45, -31); move(-45, -34);
  move(-70, -34); move(-95, -34); move(-105, -31); move(-120, -31); move(-135, -27); take('garden');

  move(-125, -31); move(-105, -31); move(-95, -34); move(-70, -34); move(-70, -30); take('chair');

  move(-70, -34); move(-45, -34); move(-45, -31); move(-25, -31); move(-10, -31); move(0, -31);
  move(0, -47); move(0, -70); move(-18.5, -92); take('voice');

  move(0, -87); move(20, -87); move(34, -86); move(42, -86); move(42, -88);
  move(49, -88); move(55, -87); move(70, -87); move(80, -86); take('mirror');

  assert.throws(() => progress(run, { action: 'complete' }, now), /near/);
  move(70, -87); move(55, -87); move(49, -88); move(42, -88); move(42, -86);
  move(34, -86); move(20, -87); move(0, -87); move(0, -95); move(0, -100);
  progress(run, { action: 'complete' }, now);
  assert.equal(run.complete, true);
});

test('the final door respects the minimum play time', () => {
  const run = newRun(0, 15 * 60 * 1000);
  run.phase = '3d';
  run.enteredAt = 1000;
  run.x = 0;
  run.z = -100;
  for (const id of ['window', 'photo', 'calendar', 'cup', 'drawing', 'key', 'garden', 'chair', 'voice', 'mirror']) {
    run.notes.add(id);
  }
  assert.throws(() => progress(run, { action: 'complete' }, 1000 + 14 * 60 * 1000), /not finished/);
  progress(run, { action: 'complete' }, 1000 + 15 * 60 * 1000);
  assert.equal(run.complete, true);
});
