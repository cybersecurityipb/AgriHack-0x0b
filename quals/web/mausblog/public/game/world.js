// Shared geometry for the server validator and the browser game. Keep this file
// free of DOM or Node APIs so both sides can import it.

export const START3 = { x: 0, z: 24 };

export const WORLD_BOUNDS = {
  minX: -175,
  maxX: 175,
  minZ: -118,
  maxZ: 35,
};

// Rooms and connecting halls. Each rectangle is walkable. Where two rectangles
// meet, they overlap by at least two metres so the player's collision radius
// never catches on a doorway.
export const ROOMS3 = [
  { id: 'bedroom', label: 'the small room', kind: 'room', minX: -18, maxX: 18, minZ: 5, maxZ: 30, height: 7.2 },
  { id: 'hallA', label: 'the long hall', kind: 'corridor', minX: -3.5, maxX: 3.5, minZ: -19.5, maxZ: 7, height: 3.4 },
  { id: 'dining', label: 'the dining room', kind: 'room', minX: -22, maxX: 22, minZ: -48.5, maxZ: -18, height: 6.8 },
  { id: 'hallB', label: 'the narrow hall', kind: 'corridor', minX: -2.5, maxX: 2.5, minZ: -66, maxZ: -46.5, height: 3.0 },
  { id: 'last', label: 'the last room', kind: 'room', minX: -30, maxX: 30, minZ: -105, maxZ: -64, height: 12 },

  { id: 'eastHall1', label: 'the paper hall', kind: 'corridor', minX: 20, maxX: 42, minZ: -33, maxZ: -29, height: 3.4 },
  { id: 'library', label: 'the library', kind: 'room', minX: 40, maxX: 100, minZ: -50, maxZ: -5, height: 8.0 },
  { id: 'eastHall2', label: 'the reading hall', kind: 'corridor', minX: 98, maxX: 122, minZ: -33, maxZ: -29, height: 3.4 },
  { id: 'study', label: 'the study', kind: 'room', minX: 120, maxX: 170, minZ: -50, maxZ: -5, height: 6.4 },

  { id: 'westHall1', label: 'the rain hall', kind: 'corridor', minX: -42, maxX: -20, minZ: -33, maxZ: -29, height: 3.4 },
  { id: 'chapel', label: 'the chapel', kind: 'room', minX: -100, maxX: -40, minZ: -50, maxZ: -5, height: 10.0 },
  { id: 'westHall2', label: 'the garden hall', kind: 'corridor', minX: -112, maxX: -98, minZ: -33, maxZ: -29, height: 3.4 },
  { id: 'conservatory', label: 'the conservatory', kind: 'room', minX: -170, maxX: -110, minZ: -50, maxZ: -5, height: 8.5 },

  { id: 'eastLastHall', label: 'the mirror hall', kind: 'corridor', minX: 28, maxX: 52, minZ: -89, maxZ: -85, height: 3.0 },
  { id: 'mirrorRoom', label: 'the mirror room', kind: 'room', minX: 50, maxX: 110, minZ: -112, maxZ: -58, height: 8.5 },
  { id: 'westLastHall', label: 'the nursery hall', kind: 'corridor', minX: -52, maxX: -28, minZ: -89, maxZ: -85, height: 3.0 },
  { id: 'nursery', label: 'the nursery', kind: 'room', minX: -110, maxX: -50, minZ: -112, maxZ: -58, height: 6.5 },
];

// Footprints that are always solid. Existing hand-built furniture is listed
// first; wing furniture is added from FURNITURE3 below.
const FIXED_OBSTACLES3 = [
  { minX: 5.5, maxX: 16.5, minZ: 3.5, maxZ: 13.5 },      // bed
  { minX: -16.5, maxX: -8.5, minZ: 7, maxZ: 11 },        // desk
  { minX: -17.2, maxX: -12.8, minZ: 24, maxZ: 28 },      // wardrobe
  { minX: -17.4, maxX: -16.0, minZ: 16, maxZ: 20 },      // window seat
  { minX: 1.3, maxX: 3.1, minZ: 7.3, maxZ: 9.1 },        // bedside table
  { minX: 2.7, maxX: 3.5, minZ: -13, maxZ: -7 },         // hall console
  { minX: -3.4, maxX: -2.2, minZ: -16.2, maxZ: -14.6 },  // hall chair
  { minX: 12, maxX: 20, minZ: -42, maxZ: -36 },          // dining table
  { minX: -19, maxX: -9, minZ: -41, maxZ: -35 },        // sofa
  { minX: -18.5, maxX: -13.5, minZ: -25.5, maxZ: -22.5 },// coffee table
  { minX: -21, maxX: -17, minZ: -46, maxZ: -42 },        // sideboard
  { minX: -23, maxX: -21, minZ: -93, maxZ: -91 },        // tape recorder
  { minX: -27.5, maxX: -23.5, minZ: -96, maxZ: -88 },    // boxes
  { minX: 22.5, maxX: 27, minZ: -74, maxZ: -68 },        // boxes
];

// Additive furniture for the wings. x/z are centres; w/d are footprints.
export const FURNITURE3 = [
  // Library
  { room: 'library', kind: 'bookshelf', x: 50, z: -48.2, w: 8, d: 2, h: 6 },
  { room: 'library', kind: 'bookshelf', x: 66, z: -48.2, w: 8, d: 2, h: 6 },
  { room: 'library', kind: 'bookshelf', x: 82, z: -48.2, w: 8, d: 2, h: 6 },
  { room: 'library', kind: 'bookshelf', x: 96, z: -48.2, w: 6, d: 2, h: 6 },
  { room: 'library', kind: 'bookshelf', x: 50, z: -6.8, w: 8, d: 2, h: 6 },
  { room: 'library', kind: 'bookshelf', x: 70, z: -6.8, w: 8, d: 2, h: 6 },
  { room: 'library', kind: 'bookshelf', x: 90, z: -6.8, w: 8, d: 2, h: 6 },
  { room: 'library', kind: 'table', x: 70, z: -26, w: 10, d: 3, h: 1.0 },
  { room: 'library', kind: 'chair', x: 64, z: -22.5, w: 1.4, d: 1.4, h: 1.1 },
  { room: 'library', kind: 'chair', x: 76, z: -22.5, w: 1.4, d: 1.4, h: 1.1 },
  { room: 'library', kind: 'chair', x: 64, z: -29.5, w: 1.4, d: 1.4, h: 1.1 },
  { room: 'library', kind: 'chair', x: 76, z: -29.5, w: 1.4, d: 1.4, h: 1.1 },
  { room: 'library', kind: 'fileCabinet', x: 45, z: -15, w: 3, d: 5, h: 2.2 },
  { room: 'library', kind: 'armchair', x: 92, z: -40, w: 2.8, d: 2.8, h: 1.4 },
  { room: 'library', kind: 'sideTable', x: 92, z: -35, w: 2, d: 2, h: 0.8 },
  { room: 'library', kind: 'globe', x: 94, z: -12, w: 1.4, d: 1.4, h: 1.6 },
  { room: 'library', kind: 'rug', x: 70, z: -26, w: 18, d: 12, h: 0.02, solid: false },
  { room: 'library', kind: 'floorLamp', x: 86, z: -16, w: 0.8, d: 0.8, h: 2.4, solid: false },
  { room: 'library', kind: 'ladder', x: 60, z: -46, w: 1, d: 4, h: 3, solid: false },

  // Study
  { room: 'study', kind: 'desk', x: 145, z: -27, w: 9, d: 3, h: 1.1 },
  { room: 'study', kind: 'chair', x: 145, z: -22, w: 1.5, d: 1.5, h: 1.2 },
  { room: 'study', kind: 'bookshelf', x: 130, z: -48.2, w: 8, d: 2, h: 6 },
  { room: 'study', kind: 'bookshelf', x: 146, z: -48.2, w: 8, d: 2, h: 6 },
  { room: 'study', kind: 'bookshelf', x: 162, z: -48.2, w: 8, d: 2, h: 6 },
  { room: 'study', kind: 'fileCabinet', x: 125, z: -42, w: 3, d: 4, h: 2 },
  { room: 'study', kind: 'fileCabinet', x: 165, z: -42, w: 3, d: 4, h: 2 },
  { room: 'study', kind: 'armchair', x: 160, z: -15, w: 2.8, d: 2.8, h: 1.4 },
  { room: 'study', kind: 'sideTable', x: 154, z: -15, w: 2, d: 2, h: 0.8 },
  { room: 'study', kind: 'grandfatherClock', x: 167, z: -48, w: 1.6, d: 1.6, h: 6 },
  { room: 'study', kind: 'globe', x: 125, z: -10, w: 1.4, d: 1.4, h: 1.6 },
  { room: 'study', kind: 'rug', x: 145, z: -27, w: 16, d: 10, h: 0.02, solid: false },

  // Chapel
  { room: 'chapel', kind: 'pew', x: -84, z: -18, w: 18, d: 2, h: 1.2 },
  { room: 'chapel', kind: 'pew', x: -56, z: -18, w: 18, d: 2, h: 1.2 },
  { room: 'chapel', kind: 'pew', x: -84, z: -24, w: 18, d: 2, h: 1.2 },
  { room: 'chapel', kind: 'pew', x: -56, z: -24, w: 18, d: 2, h: 1.2 },
  { room: 'chapel', kind: 'pew', x: -84, z: -30, w: 18, d: 2, h: 1.2 },
  { room: 'chapel', kind: 'pew', x: -56, z: -30, w: 18, d: 2, h: 1.2 },
  { room: 'chapel', kind: 'pew', x: -84, z: -36, w: 18, d: 2, h: 1.2 },
  { room: 'chapel', kind: 'pew', x: -56, z: -36, w: 18, d: 2, h: 1.2 },
  { room: 'chapel', kind: 'altar', x: -70, z: -46, w: 12, d: 3, h: 1.6 },
  { room: 'chapel', kind: 'statue', x: -70, z: -49, w: 2, d: 2, h: 3 },
  { room: 'chapel', kind: 'lectern', x: -62, z: -40, w: 1.6, d: 1.6, h: 1.4 },
  { room: 'chapel', kind: 'candleStand', x: -84, z: -42, w: 1, d: 1, h: 1.4, solid: false },
  { room: 'chapel', kind: 'candleStand', x: -56, z: -42, w: 1, d: 1, h: 1.4, solid: false },
  { room: 'chapel', kind: 'rug', x: -70, z: -28, w: 3, d: 26, h: 0.02, solid: false },

  // Conservatory
  { room: 'conservatory', kind: 'planter', x: -166, z: -42, w: 5, d: 8, h: 1.4 },
  { room: 'conservatory', kind: 'planter', x: -166, z: -24, w: 5, d: 8, h: 1.4 },
  { room: 'conservatory', kind: 'planter', x: -114, z: -42, w: 5, d: 8, h: 1.4 },
  { room: 'conservatory', kind: 'planter', x: -114, z: -24, w: 5, d: 8, h: 1.4 },
  { room: 'conservatory', kind: 'fountain', x: -140, z: -27, w: 7, d: 7, h: 1.6 },
  { room: 'conservatory', kind: 'bench', x: -154, z: -14, w: 8, d: 2, h: 1.0 },
  { room: 'conservatory', kind: 'bench', x: -126, z: -42, w: 8, d: 2, h: 1.0 },
  { room: 'conservatory', kind: 'bench', x: -154, z: -42, w: 8, d: 2, h: 1.0 },
  { room: 'conservatory', kind: 'plant', x: -150, z: -33, w: 2, d: 2, h: 3 },
  { room: 'conservatory', kind: 'plant', x: -130, z: -20, w: 2, d: 2, h: 3 },
  { room: 'conservatory', kind: 'rug', x: -140, z: -27, w: 18, d: 14, h: 0.02, solid: false },

  // Mirror room
  { room: 'mirrorRoom', kind: 'vanity', x: 80, z: -90, w: 8, d: 2, h: 1.2 },
  { room: 'mirrorRoom', kind: 'mirror', x: 80, z: -92.2, w: 8, d: 0.5, h: 4, solid: false },
  { room: 'mirrorRoom', kind: 'chaise', x: 62, z: -80, w: 8, d: 3, h: 1.2 },
  { room: 'mirrorRoom', kind: 'dresser', x: 100, z: -100, w: 6, d: 2, h: 1.4 },
  { room: 'mirrorRoom', kind: 'wardrobe', x: 106, z: -70, w: 4, d: 2, h: 5 },
  { room: 'mirrorRoom', kind: 'mirror', x: 52, z: -106, w: 3, d: 1, h: 5 },
  { room: 'mirrorRoom', kind: 'mirror', x: 108, z: -106, w: 3, d: 1, h: 5 },
  { room: 'mirrorRoom', kind: 'armchair', x: 100, z: -84, w: 2.8, d: 2.8, h: 1.4 },
  { room: 'mirrorRoom', kind: 'sideTable', x: 95, z: -88, w: 2, d: 2, h: 0.8 },
  { room: 'mirrorRoom', kind: 'rug', x: 80, z: -88, w: 18, d: 14, h: 0.02, solid: false },

  // Nursery
  { room: 'nursery', kind: 'crib', x: -80, z: -100, w: 4, d: 6, h: 1.3 },
  { room: 'nursery', kind: 'rockingChair', x: -92, z: -80, w: 2.4, d: 2.4, h: 1.2 },
  { room: 'nursery', kind: 'toyChest', x: -60, z: -105, w: 4, d: 2, h: 1.0 },
  { room: 'nursery', kind: 'shelves', x: -104, z: -70, w: 2, d: 8, h: 4 },
  { room: 'nursery', kind: 'smallBed', x: -100, z: -105, w: 4, d: 7, h: 1.1 },
  { room: 'nursery', kind: 'dresser', x: -60, z: -65, w: 5, d: 2, h: 1.4 },
  { room: 'nursery', kind: 'rug', x: -80, z: -90, w: 16, d: 14, h: 0.02, solid: false },
  { room: 'nursery', kind: 'mobile', x: -80, z: -100, w: 0.5, d: 0.5, h: 3, solid: false },

  // Connecting halls
  { room: 'eastHall1', kind: 'console', x: 30, z: -32.2, w: 4, d: 1.0, h: 1.1 },
  { room: 'eastHall1', kind: 'chair', x: 36, z: -29.8, w: 1.2, d: 1.2, h: 1.0 },
  { room: 'eastHall2', kind: 'bookshelf', x: 110, z: -32.2, w: 6, d: 1.2, h: 3 },
  { room: 'eastHall2', kind: 'plant', x: 116, z: -29.8, w: 1.2, d: 1.2, h: 2 },
  { room: 'westHall1', kind: 'cabinet', x: -30, z: -32.2, w: 4, d: 1.0, h: 1.2 },
  { room: 'westHall1', kind: 'bench', x: -36, z: -29.8, w: 3, d: 1.2, h: 0.9 },
  { room: 'westHall2', kind: 'plant', x: -104, z: -32.2, w: 1.2, d: 1.2, h: 2 },
  { room: 'westHall2', kind: 'console', x: -108, z: -29.8, w: 3, d: 1.2, h: 1.0 },
  { room: 'eastLastHall', kind: 'sideTable', x: 38, z: -87.2, w: 3, d: 1.0, h: 1.0 },
  { room: 'eastLastHall', kind: 'plant', x: 46, z: -86.8, w: 1.2, d: 1.2, h: 2 },
  { room: 'westLastHall', kind: 'coatRack', x: -38, z: -87.2, w: 1.2, d: 1.2, h: 2.2 },
  { room: 'westLastHall', kind: 'chair', x: -44, z: -86.8, w: 1.2, d: 1.2, h: 1.0 },
];

export const OBSTACLES3 = [
  ...FIXED_OBSTACLES3,
  ...FURNITURE3.filter(piece => piece.solid !== false).map(piece => ({
    minX: piece.x - piece.w / 2,
    maxX: piece.x + piece.w / 2,
    minZ: piece.z - piece.d / 2,
    maxZ: piece.z + piece.d / 2,
  })),
];

export const NOTE_SPOTS = {
  window: [-16.2, 18.0],
  photo: [2.2, 8.2],
  calendar: [2.9, -10.0],
  cup: [16.5, -36.1],
  drawing: [70.0, -26.0],
  key: [145.0, -27.0],
  garden: [-140.0, -27.0],
  chair: [-74.0, -30.0],
  voice: [-20.0, -92.0],
  mirror: [80.0, -90.0],
};

export const NOTE_IDS = Object.keys(NOTE_SPOTS);

export const FINAL_SPOT = [0, -101.8];
