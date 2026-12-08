// Lapangan Senja — the match itself. One job: own the game state and the
// frame loop, and wire the other modules together: input moves the
// controlled player, the teams think, the ball flies, goals celebrate,
// and the clock ends the match.

import { Ball } from './ball.js';
import { GOAL, GOAL_CY, MATCH_SECONDS, PITCH, PITCH_CX, PITCH_CY, TEAMS, TUNE, VIEW_H, VIEW_W } from './constants.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { drawBall, drawConfetti, drawCrowd, drawFullTime, drawGoalBanner, drawGoals, drawHud, drawPitch, drawPlayer, drawScoreboard, drawSky, drawTitle, makeCrowd } from './pitch.js';
import { applyShotPreset, readClockOverride, readShotPreset } from './shots.js';
import { makeTeams, nearestTeammateToBall, placeKickoff, separatePlayers, thinkAI, tryPickup, tryTackles, updatePlayer } from './teams.js';

const CONFETTI_COLORS = ['#ffd21f', '#ff8c1a', '#ef476f', '#8ecae6', '#7ee787', '#c77dff'];

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = new SoundBank();
    this.input = new Input(canvas, () => this.sound.unlock());
    this.crowd = makeCrowd();
    this.teams = makeTeams();
    this.ball = new Ball();
    this.confetti = [];
    this.score = { senja: 0, malam: 0 };
    this.timeLeft = MATCH_SECONDS;
    this.phase = 'title'; // title | play | goal | fulltime
    this.phaseTime = 0;
    this.time = 0;
    this.goalScorer = '';
    this.excitement = 0;
    this.shake = 0;
    this.controlled = null;
    this.kickoff('senja');
    this.setControlled(this.teams.senja[4]);
    applyShotPreset(this, readShotPreset());
    const clockOverride = readClockOverride();
    if (clockOverride !== null) this.timeLeft = clockOverride;
    if (this.phase === 'play' && !this.ball.owner) this.setControlled(nearestTeammateToBall(this.teams.senja, this.ball));
  }

  kickoff(kickingTeamKey) {
    const kicker = placeKickoff(this.teams, kickingTeamKey);
    this.ball.reset();
    this.ball.stickTo(kicker);
    this.setControlled(this.teams.senja[4]);
  }

  setControlled(p) {
    if (this.controlled) this.controlled.controlled = false;
    this.controlled = p;
    if (p) p.controlled = true;
  }

  spawnConfetti(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.confetti.push({
        x: x + (Math.random() - 0.5) * 120,
        y: y + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 320,
        vy: -Math.random() * 260 - 40,
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 12,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        life: 3.2 + Math.random() * 1.0,
      });
    }
  }

  // --- Actions ------------------------------------------------------------
  passToward(tx, ty) {
    const me = this.controlled;
    if (!me || this.ball.owner !== me) return;
    // Best teammate: the one nearest the click, weighted toward the click's
    // direction so a pass upfield finds the runner, not the keeper.
    const dx = tx - me.x;
    const dy = ty - me.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    let best = null;
    let bestScore = -Infinity;
    for (const mate of this.teams.senja) {
      if (mate === me || mate.role === 'GK') continue;
      const mx = mate.x - me.x;
      const my = mate.y - me.y;
      const md = Math.hypot(mx, my) || 1;
      const align = (mx * ux + my * uy) / md;
      const near = 1 - Math.min(1, Math.hypot(mate.x - tx, mate.y - ty) / 500);
      const score = align * 1.4 + near;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    if (!best) return;
    const lead = 0.25;
    const aimX = best.x + best.vx * lead;
    const aimY = best.y + best.vy * lead;
    const angle = Math.atan2(aimY - this.ball.y, aimX - this.ball.x);
    this.ball.kick(angle, TUNE.passSpeed, 0);
    this.ball.lastTouch = me;
    this.sound.pass();
    this.setControlled(best);
  }

  shootAt(tx, ty) {
    const me = this.controlled;
    if (!me || this.ball.owner !== me) return;
    // Long shots lose power with distance: shape the move, don't just blast.
    const goalX = PITCH.right;
    const d = Math.hypot(goalX - me.x, GOAL_CY - me.y);
    const power = Math.max(520, TUNE.shootSpeed - d * 0.35);
    const spread = (Math.random() - 0.5) * 0.08;
    const angle = Math.atan2(ty - this.ball.y, tx - this.ball.x) + spread;
    this.ball.kick(angle, power, TUNE.shootLift);
    this.ball.lastTouch = me;
    this.shake = 7;
    this.sound.kick(true);
  }

  switchPlayer() {
    const next = nearestTeammateToBall(this.teams.senja, this.ball);
    if (next && next !== this.controlled) this.setControlled(next);
  }

  // --- Frame update -------------------------------------------------------
  update(dt) {
    this.time += dt;
    if (this.excitement > 0) this.excitement = Math.max(0, this.excitement - dt * 0.4);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    for (const p of this.confetti) {
      p.vy += 420 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.life -= dt;
    }
    this.confetti = this.confetti.filter((p) => p.life > 0 && p.y < VIEW_H + 20);

    if (this.phase === 'title') {
      if (this.input.consumePress('Enter') || this.input.takeClicks().length > 0) {
        this.phase = 'play';
        this.sound.whistle(false);
      }
      this.idleDrift(dt);
      return;
    }

    if (this.phase === 'fulltime') {
      if (this.input.consumePress('r') || this.input.consumePress('R')) this.restart();
      this.idleDrift(dt);
      return;
    }

    if (this.phase === 'goal') {
      this.phaseTime += dt;
      this.idleDrift(dt);
      if (this.phaseTime > 3.4) {
        this.phase = 'play';
        this.phaseTime = 0;
        this.kickoff(this.goalScorer === 'SENJA FC' ? 'malam' : 'senja');
      }
      return;
    }

    // phase === 'play'
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.phase = 'fulltime';
      this.sound.whistle(true);
      return;
    }

    this.handlePlayInput(dt);
    this.updatePlayers(dt);
    const scorer = this.ball.update(dt);
    if (scorer) this.onGoal(scorer);
    const thief = tryTackles(this.teams, this.ball, dt);
    if (thief) {
      this.ball.stickTo(thief);
      this.sound.kick(false);
      if (thief.team === 'malam') this.setControlled(nearestTeammateToBall(this.teams.senja, this.ball));
    }
    const picker = tryPickup(this.teams, this.ball);
    if (picker) {
      this.ball.stickTo(picker);
      if (picker.team === 'malam') this.setControlled(nearestTeammateToBall(this.teams.senja, this.ball));
      else if (picker !== this.controlled && this.ball.owner === picker) this.setControlled(picker);
    }
  }

  idleDrift(dt) {
    // Title and celebration screens keep the pitch alive behind the overlay.
    for (const key of ['senja', 'malam']) {
      for (const p of this.teams[key]) {
        p.x += Math.sin(this.time * 1.2 + p.num) * 2 * dt;
      }
    }
  }

  handlePlayInput(dt) {
    const me = this.controlled;
    if (!me) return;
    const mv = this.input.moveVector();
    const wantSprint = this.input.sprint && me.stamina > 1 && (mv.x !== 0 || mv.y !== 0);
    const speed = wantSprint ? TUNE.sprintSpeed : TUNE.walkSpeed;
    me.sprinting = wantSprint;
    me.vx = mv.x * speed;
    me.vy = mv.y * speed;
    if (mv.x !== 0 || mv.y !== 0) me.facing = Math.atan2(mv.y, mv.x);
    if (wantSprint) me.stamina = Math.max(0, me.stamina - TUNE.staminaDrain * dt);
    else me.stamina = Math.min(TUNE.staminaMax, me.stamina + TUNE.staminaRegen * dt);

    if (this.input.consumePress('Tab')) this.switchPlayer();
    if (this.input.consumePress('x') || this.input.consumePress('X')) {
      this.passToward(this.input.mouse.x, this.input.mouse.y);
    }
    if (this.input.consumePress(' ')) {
      this.shootAt(PITCH.right, GOAL_CY + (Math.random() - 0.5) * 60);
    }
    for (const c of this.input.takeClicks()) {
      if (this.ball.owner === me) {
        // A click near the opponent goal shoots; anywhere else passes.
        const nearGoal = c.x > PITCH.right - 260 && c.y > GOAL.top - 60 && c.y < GOAL.bottom + 60;
        if (nearGoal) this.shootAt(c.x, c.y);
        else this.passToward(c.x, c.y);
      }
    }
  }

  updatePlayers(dt) {
    const all = [...this.teams.senja, ...this.teams.malam];
    for (const p of all) {
      if (p === this.controlled) {
        updatePlayer(p, dt);
        continue;
      }
      thinkAI(p, this.teams, this.ball, dt);
      updatePlayer(p, dt);
    }
    separatePlayers(all);
  }

  onGoal(scorerKey) {
    const team = TEAMS[scorerKey];
    this.score[scorerKey] += 1;
    this.goalScorer = team.name;
    this.phase = 'goal';
    this.phaseTime = 0;
    this.excitement = 1;
    const gx = scorerKey === 'senja' ? PITCH.right : PITCH.left;
    this.spawnConfetti(gx, GOAL_CY, 140);
    this.sound.cheer();
    this.sound.whistle(false);
    this.ball.reset();
    this.ball.x = gx + (scorerKey === 'senja' ? 8 : -8);
    this.ball.y = GOAL_CY;
  }

  restart() {
    this.score = { senja: 0, malam: 0 };
    this.timeLeft = MATCH_SECONDS;
    this.phase = 'play';
    this.phaseTime = 0;
    this.confetti = [];
    this.kickoff('senja');
    this.sound.whistle(false);
  }

  resultText() {
    if (this.score.senja > this.score.malam) return 'SENJA FC MENANG! 🏆';
    if (this.score.senja < this.score.malam) return 'MALAM FC MENANG';
    return 'HASIL SERI';
  }

  // --- Frame render -------------------------------------------------------
  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    drawSky(ctx, this.time, this.excitement);
    drawCrowd(ctx, this.crowd, this.time, this.excitement);
    drawPitch(ctx);
    drawGoals(ctx);
    // Players sorted by y so nearer ones draw on top.
    const all = [...this.teams.senja, ...this.teams.malam].sort((a, b) => a.y - b.y);
    for (const p of all) drawPlayer(ctx, p, this.time);
    drawBall(ctx, this.ball);
    drawConfetti(ctx, this.confetti);
    drawScoreboard(ctx, this.score, this.timeLeft, this.phase);
    if (this.phase === 'play' || this.phase === 'goal') drawHud(ctx, this.controlled);
    if (this.phase === 'goal') drawGoalBanner(ctx, this.time, this.goalScorer);
    if (this.phase === 'title') drawTitle(ctx, this.time);
    if (this.phase === 'fulltime') drawFullTime(ctx, this.score, this.resultText());
    ctx.restore();
  }
}

function start() {
  const canvas = document.getElementById('game');
  const game = new Game(canvas);
  // Tiny read-only probe for local playtests (screenshots, clock checks):
  // the phase, the score, the clock and who has the ball, nothing more.
  window.__ls = () => ({
    phase: game.phase,
    score: { ...game.score },
    timeLeft: Math.round(game.timeLeft * 10) / 10,
    ball: {
      x: Math.round(game.ball.x),
      y: Math.round(game.ball.y),
      owner: game.ball.owner ? `${game.ball.owner.team}:${game.ball.owner.role}` : null,
    },
    controlled: game.controlled ? `${game.controlled.team}:${game.controlled.role}` : null,
  });
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.update(dt);
    game.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

start();
