// Lapangan Senja — screenshot presets. One job: given a ?shot= value in the
// URL, put the match into a fixed, photogenic state so the screenshots are
// real renders of the game code, not staged by hand.
//   ?shot=cover  mid-match, 1-0, 01:23 left, ball in open play
//   ?shot=goal   the GOOOL! celebration with confetti, 2-1
//   ?shot=end    the full-time screen, final score 2-1
// Anything else starts on the title screen like a normal visit.

import { GOAL_CY, PITCH, PITCH_CX, PITCH_CY } from './constants.js';

export function readShotPreset() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot') || '';
}

// Dev affordance for playtesting: ?clock=N starts the match with N
// seconds on the clock. Ignored by every ?shot= preset.
export function readClockOverride() {
  const n = Number(new URLSearchParams(window.location.search).get('clock'));
  return Number.isFinite(n) && n > 0 && n <= 120 ? n : null;
}

export function applyShotPreset(game, shot) {
  if (shot === 'cover') {
    game.phase = 'play';
    game.score = { senja: 1, malam: 0 };
    game.timeLeft = 83; // 01:23 on the clock
    game.kickoff('malam');
    // Open play: the ball loose near the centre, both teams spread out.
    game.ball.owner = null;
    game.ball.x = PITCH_CX + 120;
    game.ball.y = PITCH_CY - 40;
    game.ball.vx = 0;
    game.ball.vy = 0;
    const me = game.teams.senja[4];
    me.x = PITCH_CX + 60;
    me.y = PITCH_CY - 10;
    me.facing = 0;
    game.setControlled(me);
    const foe = game.teams.malam[2];
    foe.x = PITCH_CX + 170;
    foe.y = PITCH_CY + 30;
    // Spread the rest so the cover reads as a match, not a scrum.
    game.teams.senja[1].x = 500;
    game.teams.senja[1].y = 290;
    game.teams.senja[2].x = 470;
    game.teams.senja[2].y = 570;
    game.teams.senja[3].x = 640;
    game.teams.senja[3].y = 290;
    game.teams.malam[3].x = 920;
    game.teams.malam[3].y = 560;
    game.teams.malam[4].x = 960;
    game.teams.malam[4].y = 340;
    return true;
  }
  if (shot === 'goal') {
    game.phase = 'goal';
    game.phaseTime = 0;
    game.score = { senja: 2, malam: 1 };
    game.timeLeft = 47;
    game.goalScorer = 'SENJA FC';
    game.kickoff('malam');
    game.ball.owner = null;
    game.ball.x = PITCH.right + 6;
    game.ball.y = GOAL_CY;
    game.spawnConfetti(PITCH.right - 40, GOAL_CY, 130);
    game.excitement = 1;
    return true;
  }
  if (shot === 'end') {
    game.phase = 'fulltime';
    game.score = { senja: 2, malam: 1 };
    game.timeLeft = 0;
    game.kickoff('malam');
    game.ball.owner = null;
    game.ball.x = PITCH_CX;
    game.ball.y = PITCH_CY;
    return true;
  }
  return false;
}
