import {
  START3,
  ROOMS3,
  OBSTACLES3,
  NOTE_SPOTS,
  NOTE_IDS,
  FINAL_SPOT,
  WORLD_BOUNDS,
} from './public/game/world.js';

const friends = { ley: [510, 178], joe: [244, 244], cing: [186, 122] };

const inside = (x, z) => ROOMS3.some(room =>
  x >= room.minX && x <= room.maxX && z >= room.minZ && z <= room.maxZ);

const hitsFurniture = (x, z) => OBSTACLES3.some(rect =>
  x > rect.minX && x < rect.maxX && z > rect.minZ && z < rect.maxZ);

export const newRun = (now = Date.now(), minFinalMs = 15 * 60 * 1000) => ({
  phase: '2d',
  x: 342,
  z: 300,
  movedAt: now,
  credit: 12,
  talked: new Set(),
  notes: new Set(),
  complete: false,
  enteredAt: 0,
  minFinalMs,
});

export function progress(run, event, now = Date.now()) {
  const near = (point, radius) => {
    if (!Array.isArray(point) || Math.hypot(run.x - point[0], run.z - point[1]) > radius) {
      throw new Error('Move near the object first.');
    }
  };

  if (event.action === 'move') {
    if (event.path !== undefined) {
      if (!Array.isArray(event.path) || event.path.length < 1 || event.path.length > 256) {
        throw new Error('Invalid movement.');
      }
      const copy = { ...run };
      for (const point of event.path) {
        if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.z)) {
          throw new Error('Invalid movement.');
        }
        progress(copy, { action: 'move', x: point.x, z: point.z }, now);
      }
      Object.assign(run, copy);
      return;
    }

    const { x, z } = event;
    const small = run.phase === '2d';
    const distance = Math.hypot(x - run.x, z - run.z);
    const credit = Math.min(
      small ? 1500 : 200,
      run.credit + Math.max(0, now - run.movedAt) / 1000 * (small ? 150 : 20),
    );

    if (!Number.isFinite(x) || !Number.isFinite(z) ||
        distance > credit ||
        x < (small ? 38 : WORLD_BOUNDS.minX) ||
        x > (small ? 602 : WORLD_BOUNDS.maxX) ||
        z < (small ? 88 : WORLD_BOUNDS.minZ) ||
        z > (small ? 338 : WORLD_BOUNDS.maxZ)) {
      throw new Error('Invalid movement.');
    }

    if (!small) {
      if (!inside(x, z)) throw new Error('Invalid movement.');
      const steps = Math.ceil(distance / 0.18);
      for (let i = 1; i <= steps; i += 1) {
        const px = run.x + (x - run.x) * i / steps;
        const pz = run.z + (z - run.z) * i / steps;
        if (!inside(px, pz)) throw new Error('Invalid movement through a wall.');
        if (hitsFurniture(px, pz)) throw new Error('Invalid movement through furniture.');
      }
    }

    Object.assign(run, { x, z, movedAt: now, credit: credit - distance });
  } else if (event.action === 'talk' && run.phase === '2d') {
    near(friends[event.id], 48);
    run.talked.add(event.id);
  } else if (event.action === 'enter' && run.phase === '2d' && run.talked.size === 3) {
    near([314, 70], 60);
    Object.assign(run, {
      phase: '3d',
      x: START3.x,
      z: START3.z,
      movedAt: now,
      credit: 20,
      enteredAt: now,
    });
  } else if (event.action === 'note' && run.phase === '3d') {
    near(NOTE_SPOTS[event.id], 6.5);
    run.notes.add(event.id);
  } else if (event.action === 'complete' && run.phase === '3d' && run.notes.size === NOTE_IDS.length) {
    near(FINAL_SPOT, 6.5);
    if (run.enteredAt && now - run.enteredAt < run.minFinalMs) {
      throw new Error('The house is not finished with you yet.');
    }
    run.complete = true;
  } else {
    throw new Error('The last page is still closed.');
  }
}
