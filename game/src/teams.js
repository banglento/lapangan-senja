// Lapangan Senja — the two teams. One job: who the players are, where they
// stand, and how the nine players nobody controls think: keepers who track
// the ball, defenders who press, attackers who make runs, and a tackle that
// needs a real hold on the carrier instead of an instant steal.

import { GOAL, GOAL_CY, PITCH, PITCH_CX, PITCH_CY, PLAYER_R, TEAMS, TUNE } from './constants.js';

const ROLES = ['GK', 'DEF', 'DEF', 'MID', 'FWD'];

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function makePlayer(teamKey, index) {
  const team = TEAMS[teamKey];
  return {
    team: teamKey,
    role: ROLES[index],
    num: index + 1,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facing: team.attacksRight ? 0 : Math.PI,
    stamina: TUNE.staminaMax,
    sprinting: false,
    tackleTime: 0,
    home: { x: 0, y: 0 },
    controlled: false,
  };
}

export function makeTeams() {
  const senja = [];
  const malam = [];
  for (let i = 0; i < 5; i++) {
    senja.push(makePlayer('senja', i));
    malam.push(makePlayer('malam', i));
  }
  return { senja, malam };
}

function formationSpots(teamKey) {
  const dir = TEAMS[teamKey].attacksRight ? 1 : -1;
  const gx = dir === 1 ? PITCH.left : PITCH.right;
  const mid = (f) => PITCH_CX + dir * f;
  return [
    { x: gx + dir * 42, y: PITCH_CY }, // GK
    { x: mid(-260), y: PITCH_CY - 130 }, // DEF
    { x: mid(-260), y: PITCH_CY + 130 }, // DEF
    { x: mid(-60), y: PITCH_CY }, // MID
    { x: mid(130), y: PITCH_CY }, // FWD
  ];
}

export function placeKickoff(teams, kickingTeamKey) {
  for (const key of ['senja', 'malam']) {
    const spots = formationSpots(key);
    teams[key].forEach((p, i) => {
      p.x = spots[i].x;
      p.y = spots[i].y;
      p.home = { ...spots[i] };
      p.vx = 0;
      p.vy = 0;
      p.stamina = TUNE.staminaMax;
      p.tackleTime = 0;
      p.facing = TEAMS[key].attacksRight ? 0 : Math.PI;
    });
  }
  // The team that conceded kicks off from the centre spot.
  const kicker = teams[kickingTeamKey][4];
  kicker.x = PITCH_CX;
  kicker.y = PITCH_CY;
  kicker.facing = TEAMS[kickingTeamKey].attacksRight ? 0 : Math.PI;
  return kicker;
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    p.vx *= 0.8;
    p.vy *= 0.8;
    return;
  }
  const s = Math.min(speed, d / Math.max(dt, 0.001) * 0.9);
  p.vx = (dx / d) * s;
  p.vy = (dy / d) * s;
  p.facing = Math.atan2(dy, dx);
}

function clampToPitch(p) {
  p.x = clamp(p.x, PITCH.left + PLAYER_R, PITCH.right - PLAYER_R);
  p.y = clamp(p.y, PITCH.top + PLAYER_R, PITCH.bottom - PLAYER_R);
}

export function updatePlayer(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToPitch(p);
  // Players never overlap: a soft push keeps the pack readable.
  p.vx *= 0.86;
  p.vy *= 0.86;
}

export function separatePlayers(all) {
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

// --- AI: one think step per frame for every player nobody controls. ---
export function thinkAI(p, teams, ball, dt) {
  const mine = teams[p.team];
  const theirs = teams[p.team === 'senja' ? 'malam' : 'senja'];
  const myGoalX = TEAMS[p.team].attacksRight ? PITCH.left : PITCH.right;
  const theirGoalX = TEAMS[p.team].attacksRight ? PITCH.right : PITCH.left;
  const weHaveIt = ball.owner && ball.owner.team === p.team;
  const theyHaveIt = ball.owner && ball.owner.team !== p.team;
  const speed = TUNE.walkSpeed * 0.92;

  if (p.role === 'GK') {
    // Track the ball along the mouth; rush out when it gets close.
    const guardX = myGoalX + (TEAMS[p.team].attacksRight ? 34 : -34);
    let tx = guardX;
    let ty = clamp(ball.y, GOAL.top + 10, GOAL.bottom - 10);
    let s = speed * 0.8;
    const distBall = Math.hypot(ball.x - p.x, ball.y - p.y);
    if (ball.free && distBall < 190 && Math.abs(ball.x - myGoalX) < 260) {
      tx = ball.x;
      ty = ball.y;
      s = speed * 1.25;
    }
    moveToward(p, tx, ty, s, dt);
    return;
  }

  if (weHaveIt) {
    if (ball.owner === p) {
      // Carrier dribbles upfield, away from the nearest marker.
      const dir = TEAMS[p.team].attacksRight ? 1 : -1;
      let tx = p.x + dir * 120;
      let ty = p.y;
      let nearest = null;
      let nd = Infinity;
      for (const o of theirs) {
        const d = Math.hypot(o.x - p.x, o.y - p.y);
        if (d < nd) {
          nd = d;
          nearest = o;
        }
      }
      if (nearest && nd < 90) ty = p.y + (p.y > nearest.y ? 90 : -90);
      moveToward(p, tx, clamp(ty, PITCH.top + 30, PITCH.bottom - 30), speed, dt);
    } else {
      // Support: push into space ahead of the ball, spread wide.
      const dir = TEAMS[p.team].attacksRight ? 1 : -1;
      const lane = p.role === 'FWD' ? 170 : p.role === 'MID' ? 60 : -40;
      const tx = clamp(ball.x + dir * lane, PITCH.left + 40, PITCH.right - 40);
      const ty = clamp(p.home.y + (ball.y - PITCH_CY) * 0.35, PITCH.top + 30, PITCH.bottom - 30);
      moveToward(p, tx, ty, speed * 0.85, dt);
    }
    return;
  }

  if (theyHaveIt) {
    // Two nearest press the carrier; the rest drop goalside.
    const pressers = [...mine]
      .filter((q) => q.role !== 'GK')
      .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y))
      .slice(0, 2);
    if (pressers.includes(p)) {
      moveToward(p, ball.x, ball.y, speed * 1.05, dt);
    } else {
      const dir = TEAMS[p.team].attacksRight ? 1 : -1;
      const tx = clamp(ball.x - dir * 90, PITCH.left + 40, PITCH.right - 40);
      const ty = clamp(p.home.y * 0.6 + ball.y * 0.4, PITCH.top + 30, PITCH.bottom - 30);
      moveToward(p, tx, ty, speed * 0.9, dt);
    }
    return;
  }

  // Loose ball: the nearest outfield player chases; the rest hold shape.
  const chasers = [...mine]
    .filter((q) => q.role !== 'GK')
    .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
  if (chasers[0] === p) {
    moveToward(p, ball.x, ball.y, speed * 1.08, dt);
  } else {
    const tx = clamp(p.home.x + (ball.x - PITCH_CX) * 0.25, PITCH.left + 40, PITCH.right - 40);
    const ty = clamp(p.home.y + (ball.y - PITCH_CY) * 0.3, PITCH.top + 30, PITCH.bottom - 30);
    moveToward(p, tx, ty, speed * 0.8, dt);
  }
}

// --- Tackles: standing on the carrier for a beat wins the ball. ---
export function tryTackles(teams, ball, dt) {
  if (!ball.owner) return null;
  const carrier = ball.owner;
  const foes = teams[carrier.team === 'senja' ? 'malam' : 'senja'];
  for (const f of foes) {
    const d = Math.hypot(f.x - carrier.x, f.y - carrier.y);
    if (d < PLAYER_R + 12) {
      f.tackleTime += dt;
      if (f.tackleTime >= TUNE.tackleHold) {
        f.tackleTime = 0;
        return f; // new owner
      }
    } else {
      f.tackleTime = 0;
    }
  }
  return null;
}

// --- Pickups: a slow loose ball is collected by the nearest player. ---
export function tryPickup(teams, ball) {
  if (!ball.free || ball.speed > 240) return null;
  let best = null;
  let bd = 22;
  for (const key of ['senja', 'malam']) {
    for (const p of teams[key]) {
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
  }
  return best;
}

export function nearestTeammateToBall(team, ball) {
  let best = null;
  let bd = Infinity;
  for (const p of team) {
    if (p.role === 'GK') continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best || team[0];
}
