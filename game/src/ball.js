// Lapangan Senja — the ball. One job: physics only. It rolls with friction,
// rises on a shot (with a shadow that stays on the grass so the lift reads),
// bounces off the pitch walls, and reports when it crosses a goal line.

import { BALL_R, GOAL, PITCH, TUNE } from './constants.js';

export class Ball {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = (PITCH.left + PITCH.right) / 2;
    this.y = (PITCH.top + PITCH.bottom) / 2;
    this.vx = 0;
    this.vy = 0;
    this.z = 0; // height above the grass; a shot lifts it
    this.vz = 0;
    this.owner = null;
    this.lastTouch = null;
    this.spin = 0;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  get free() {
    return this.owner === null;
  }

  kick(angle, power, lift) {
    this.owner = null;
    this.vx = Math.cos(angle) * power;
    this.vy = Math.sin(angle) * power;
    this.vz = lift;
  }

  stickTo(player) {
    this.owner = player;
    this.vx = 0;
    this.vy = 0;
    this.z = 0;
    this.vz = 0;
  }

  update(dt) {
    if (this.owner) {
      // Dribble: the ball rides just ahead of its owner's feet.
      const a = this.owner.facing;
      this.x = this.owner.x + Math.cos(a) * 17;
      this.y = this.owner.y + Math.sin(a) * 17;
      this.z = 0;
      return null;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const damp = Math.exp(-TUNE.ballFriction * dt);
    this.vx *= damp;
    this.vy *= damp;
    if (this.speed < 6) {
      this.vx = 0;
      this.vy = 0;
    }
    this.spin += this.speed * dt * 0.02;

    // Shot lift: gravity pulls the ball back to the grass.
    if (this.z > 0 || this.vz !== 0) {
      this.vz -= 950 * dt;
      this.z += this.vz * dt;
      if (this.z <= 0) {
        this.z = 0;
        this.vz = Math.abs(this.vz) > 90 ? -this.vz * 0.35 : 0;
      }
    }

    // Goal mouths are open; the rest of the boundary bounces the ball back.
    if (this.y < GOAL.top || this.y > GOAL.bottom) {
      if (this.x < PITCH.left + BALL_R) {
        this.x = PITCH.left + BALL_R;
        this.vx = Math.abs(this.vx) * 0.55;
      } else if (this.x > PITCH.right - BALL_R) {
        this.x = PITCH.right - BALL_R;
        this.vx = -Math.abs(this.vx) * 0.55;
      }
    }
    if (this.y < PITCH.top + BALL_R) {
      this.y = PITCH.top + BALL_R;
      this.vy = Math.abs(this.vy) * 0.55;
    } else if (this.y > PITCH.bottom - BALL_R) {
      this.y = PITCH.bottom - BALL_R;
      this.vy = -Math.abs(this.vy) * 0.55;
    }

    // A goal is the ball crossing a goal line inside the mouth.
    if (this.x < PITCH.left - 2 && this.y > GOAL.top && this.y < GOAL.bottom) return 'malam';
    if (this.x > PITCH.right + 2 && this.y > GOAL.top && this.y < GOAL.bottom) return 'senja';
    return null;
  }
}
