// Kitefall Coast — every tuning number, colour and shared constant lives here.
// The game draws into a fixed 1280x720 logical view; the renderer scales that to the window.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 4100, height: 2600 };
export const STEP = 1 / 60;

export const PLAYER = {
  walkSpeed: 190,
  bikeSpeed: 330,
  radius: 11,
  reach: 78,
  footZoom: 0.92,
  bikeZoom: 0.76,
};

// One game minute passes every two real seconds. The evening is the clock of the story:
// golden hour at the start, lanterns and fireflies by dusk, a deep blue night after.
export const CLOCK = {
  start: 17 * 60 + 20,
  rate: 0.5,
  duskStart: 17 * 60 + 55,
  duskEnd: 18 * 60 + 45,
  nightEnd: 19 * 60 + 50,
};

export const COLORS = {
  paper: '#f3e6c8',
  paperShade: '#e3cfa4',
  parchment: '#f8edd4',
  ink: '#3a2b21',
  inkSoft: '#6d5844',
  inkFaint: 'rgba(58, 43, 33, 0.18)',
  gold: '#efbf4e',
  goldDeep: '#c58a2b',
  coral: '#d9603f',
  coralDeep: '#a8442a',
  sea: '#2e6f78',
  seaDeep: '#1c4d59',
  foam: '#f7f0dd',
  leaf: '#7f9b45',
  leafDark: '#4d6d38',
  stone: '#b9ac93',
  stoneDark: '#8b7f69',
  wood: '#9a6a3f',
  woodDark: '#6d4727',
  wall: '#f2e4c6',
  wallShade: '#d6c199',
  warm: '#ffd27a',
  lamp: '#ffb347',
  night: '#1b1f3a',
};

export const FONTS = {
  title: 'Georgia, "Palatino Linotype", "Book Antiqua", serif',
  body: '"Trebuchet MS", "Segoe UI", Verdana, sans-serif',
};

export const BRIDGE = { x: 2338, y: 1240, width: 260, height: 80 };
export const PIER = { x: 938, y: 1715, width: 44, height: 195 };
export const RIVER = { width: 46 };
export const ROAD = { width: 36 };

// The player begins on the market square, a few steps from Wren and her post office.
export const SPAWN = { x: 948, y: 1508, facing: 'right' };

// A little quality-of-life list for the controls card and the README.
export const CONTROLS = [
  ['WASD / arrows', 'walk and steer'],
  ['F', 'mount or leave the bicycle'],
  ['E', 'talk, light, read'],
  ['M', 'open the island atlas'],
  ['Esc', 'pause'],
];
