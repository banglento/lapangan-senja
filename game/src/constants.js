// Lapangan Senja — shared field geometry, team identity and tuning numbers.
// One job: every other module reads the same pitch, so the goals, the keeper
// and the scoreboard can never disagree about where anything is.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// The pitch sits inside a sunset sky with a crowd ring around it.
export const PITCH = { left: 70, right: 1210, top: 104, bottom: 756 };
export const PITCH_CX = (PITCH.left + PITCH.right) / 2;
export const PITCH_CY = (PITCH.top + PITCH.bottom) / 2;
export const GOAL = { top: 360, bottom: 500, depth: 30 };
export const GOAL_CY = (GOAL.top + GOAL.bottom) / 2;

export const MATCH_SECONDS = 120;

export const TEAMS = {
  senja: {
    key: 'senja',
    name: 'SENJA FC',
    short: 'SENJA',
    kit: '#ff8c1a',
    kitDark: '#c85e00',
    trim: '#fff3d6',
    attacksRight: true,
  },
  malam: {
    key: 'malam',
    name: 'MALAM FC',
    short: 'MALAM',
    kit: '#0f766e',
    kitDark: '#0a4f4a',
    trim: '#d8fff4',
    attacksRight: false,
  },
};

export const PLAYER_R = 13;
export const BALL_R = 8;

// Movement tuning: sprint is fast but stamina forces you to pick your moments.
export const TUNE = {
  walkSpeed: 178,
  sprintSpeed: 268,
  staminaMax: 100,
  staminaDrain: 34,
  staminaRegen: 20,
  passSpeed: 560,
  shootSpeed: 830,
  shootLift: 300,
  ballFriction: 1.7,
  tackleHold: 0.38,
};
