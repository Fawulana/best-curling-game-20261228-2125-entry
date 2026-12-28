// Sheet geometry, teams and match shape for Button & Broom.
// The whole rink is drawn in a 1280x720 stage; physics runs in the same pixels.

export const STAGE = { w: 1280, h: 720 };

// The sheet of ice, seen from above: hack at the bottom, house at the top.
export const SHEET = {
  left: 452, right: 828, top: 26, bottom: 694,
  centreX: 640,
  hackY: 648,          // where every stone is delivered from
  nearHogY: 566,       // release line at the delivery end
  farHogY: 308,        // a stone must cross this (or touch another) to stay
  teeY: 148,           // centre of the house
  backY: 44,           // stones fully past this are out
};
export const HOUSE = { x: SHEET.centreX, y: SHEET.teeY, rings: [112, 76, 40, 15] };
export const STONE_R = 16;

export const TEAMS = [
  { id: 0, name: 'CRIMSON', short: 'YOU', colour: '#b3202e', dark: '#7c1420', light: '#e05260' },
  { id: 1, name: 'GOLD', short: 'GOLD', colour: '#d99a16', dark: '#9a6a0c', light: '#f4c04a' },
];

export const MATCH = { ends: 4, stonesPerEnd: 6 };

// Ice physics, tuned so a draw to the button sits mid-meter and a peel flies.
export const ICE = {
  friction: 58,        // px/s^2 of slide deceleration on pebbled ice
  curlAccel: 15.5,     // lateral px/s^2 at full turn while the stone travels
  sweepFriction: 0.52, // sweeping multiplies friction by this…
  sweepCurl: 0.38,     // …and straightens the curl to this share
  restitution: 0.93,   // stone-on-stone liveliness
  stopSpeed: 4,        // below this a stone is at rest
  minSpeed: 150, maxSpeed: 470,
};

export const shotNameFor = (speed) =>
  speed < 205 ? 'GUARD WEIGHT' :
  speed < 262 ? 'DRAW WEIGHT' :
  speed < 318 ? 'HIT WEIGHT' :
  speed < 392 ? 'TAKEOUT' : 'PEEL — FULL WEIGHT';
