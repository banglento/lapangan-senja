// Lapangan Senja — everything the eye sees. One job: draw. The sunset sky,
// the crowd ring, the striped pitch with its markings and goals, the players
// and the ball, the scoreboard and clock, the GOOOL! banner, the confetti,
// and the title / full-time screens. No game logic lives here.

import { BALL_R, GOAL, PITCH, PITCH_CX, PITCH_CY, PLAYER_R, TEAMS, VIEW_H, VIEW_W } from './constants.js';

export function makeCrowd() {
  const dots = [];
  const palette = ['#ffd166', '#ef476f', '#8ecae6', '#f8f9fa', '#ffb703', '#90be6d', '#f3722c', '#c77dff'];
  let seed = 20261207;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  // A ring of spectators hugging the pitch on all four sides.
  for (let x = PITCH.left + 10; x < PITCH.right - 10; x += 16) {
    dots.push({ x, y: PITCH.top - 26 - rnd() * 22, c: palette[Math.floor(rnd() * palette.length)], ph: rnd() * 6.28 });
    dots.push({ x, y: PITCH.bottom + 26 + rnd() * 22, c: palette[Math.floor(rnd() * palette.length)], ph: rnd() * 6.28 });
  }
  for (let y = PITCH.top + 10; y < PITCH.bottom - 10; y += 16) {
    dots.push({ x: PITCH.left - 26 - rnd() * 22, y, c: palette[Math.floor(rnd() * palette.length)], ph: rnd() * 6.28 });
    dots.push({ x: PITCH.right + 26 + rnd() * 22, y, c: palette[Math.floor(rnd() * palette.length)], ph: rnd() * 6.28 });
  }
  return dots;
}

export function drawSky(ctx, t, excitement) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#2b1a4d');
  g.addColorStop(0.45, '#7c2d5e');
  g.addColorStop(0.75, '#ff7e3d');
  g.addColorStop(1, '#ffb347');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Low sun sinking behind the stands.
  const sun = ctx.createRadialGradient(1050, 130, 8, 1050, 130, 130);
  sun.addColorStop(0, 'rgba(255,236,180,0.95)');
  sun.addColorStop(0.35, 'rgba(255,190,90,0.55)');
  sun.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(880, 0, 400, 300);
  ctx.fillStyle = '#ffdf9e';
  ctx.beginPath();
  ctx.arc(1050, 130, 34, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds, drawn as soft ellipses.
  ctx.fillStyle = 'rgba(255,210,180,0.20)';
  for (let i = 0; i < 4; i++) {
    const cx = ((t * 6 + i * 330) % (VIEW_W + 360)) - 180;
    const cy = 46 + i * 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  void excitement;
}

export function drawCrowd(ctx, crowd, t, excitement) {
  for (const d of crowd) {
    const jump = excitement > 0 ? Math.abs(Math.sin(t * 9 + d.ph)) * 10 * excitement : 0;
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, d.y - jump, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(d.x - 4, d.y + 4 - jump, 8, 6);
  }
}

export function drawPitch(ctx) {
  // Mown stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3f9e4d' : '#379244';
    ctx.fillRect(PITCH.left + (i * (PITCH.right - PITCH.left)) / 10, PITCH.top, (PITCH.right - PITCH.left) / 10 + 1, PITCH.bottom - PITCH.top);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Halfway line and centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(PITCH_CX, PITCH.top);
  ctx.lineTo(PITCH_CX, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [1, -1]) {
    const x0 = side === 1 ? PITCH.left : PITCH.right;
    const dir = side === 1 ? 1 : -1;
    ctx.strokeRect(x0, PITCH_CY - 150, dir * 150, 300);
    ctx.strokeRect(x0, PITCH_CY - 78, dir * 62, 156);
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, PITCH_CY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, PITCH_CY, 78, side === 1 ? -0.9 : Math.PI - 0.9, side === 1 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [
    [PITCH.left, PITCH.top, 0],
    [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI],
    [PITCH.left, PITCH.bottom, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

export function drawGoals(ctx) {
  for (const side of [1, -1]) {
    const x0 = side === 1 ? PITCH.left : PITCH.right;
    const gx = x0 + (side === 1 ? -GOAL.depth : 0);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, GOAL.top, GOAL.depth, GOAL.bottom - GOAL.top);
    ctx.strokeStyle = '#f8f9fa';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, GOAL.top, GOAL.depth, GOAL.bottom - GOAL.top);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let y = GOAL.top + 14; y < GOAL.bottom; y += 14) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + GOAL.depth, y);
      ctx.stroke();
    }
    for (let x = gx + 10; x < gx + GOAL.depth; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, GOAL.top);
      ctx.lineTo(x, GOAL.bottom);
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x0 - 3, GOAL.top - 4, 6, 8);
    ctx.fillRect(x0 - 3, GOAL.bottom - 4, 6, 8);
  }
}

export function drawScoreboard(ctx, score, timeLeft, phase) {
  const bw = 560;
  const bx = (VIEW_W - bw) / 2;
  const by = 14;
  ctx.fillStyle = 'rgba(12,16,38,0.88)';
  roundRect(ctx, bx, by, bw, 52, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, bx, by, bw, 52, 12);
  ctx.stroke();
  // Team chips.
  chip(ctx, bx + 14, by + 10, 150, 32, TEAMS.senja.kit, TEAMS.senja.short);
  chip(ctx, bx + bw - 164, by + 10, 150, 32, TEAMS.malam.kit, TEAMS.malam.short);
  // Score.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${score.senja}  –  ${score.malam}`, VIEW_W / 2, by + 20);
  // Clock.
  const mm = String(Math.floor(Math.max(0, timeLeft) / 60)).padStart(2, '0');
  const ss = String(Math.floor(Math.max(0, timeLeft) % 60)).padStart(2, '0');
  ctx.fillStyle = timeLeft <= 15 && phase === 'play' ? '#ff5d5d' : '#ffd21f';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`${mm}:${ss}`, VIEW_W / 2, by + 43);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function chip(ctx, x, y, w, h, color, label) {
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPlayer(ctx, p, t) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + PLAYER_R - 2, PLAYER_R, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (p.controlled) {
    ctx.strokeStyle = '#ffd21f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd21f';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER_R - 16);
    ctx.lineTo(p.x - 6, p.y - PLAYER_R - 26);
    ctx.lineTo(p.x + 6, p.y - PLAYER_R - 26);
    ctx.closePath();
    ctx.fill();
  }
  // Body: kit circle with darker trim and a head dot.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.kitDark;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = team.trim;
  ctx.beginPath();
  ctx.arc(p.x + Math.cos(p.facing) * 3, p.y + Math.sin(p.facing) * 3 - 2, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 5);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Stamina arc under the controlled player.
  if (p.controlled) {
    const w = 34;
    const frac = Math.max(0, p.stamina / 100);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - w / 2, p.y + PLAYER_R + 8, w, 5);
    ctx.fillStyle = frac > 0.3 ? '#7ee787' : '#ff5d5d';
    ctx.fillRect(p.x - w / 2, p.y + PLAYER_R + 8, w * frac, 5);
  }
  void t;
}

export function drawBall(ctx, ball) {
  const lift = ball.z;
  const bx = ball.x;
  const by = ball.y - lift;
  // Shadow stays on the grass so a rising shot reads.
  const shScale = Math.max(0.45, 1 - lift / 90);
  ctx.fillStyle = `rgba(0,0,0,${0.3 * shScale})`;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 3, BALL_R * shScale, BALL_R * 0.45 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ball: white with a dark patch that spins.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1c22';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(bx, by, BALL_R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath();
  ctx.arc(bx + Math.cos(ball.spin) * 3.5, by + Math.sin(ball.spin) * 3.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx - Math.cos(ball.spin) * 4, by - Math.sin(ball.spin) * 4, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

export function drawConfetti(ctx, parts) {
  for (const p of parts) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.fillRect(-4, -2.5, 8, 5);
    ctx.restore();
  }
}

export function drawGoalBanner(ctx, t, scorerName) {
  const pulse = 1 + Math.sin(t * 6) * 0.04;
  ctx.save();
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(pulse, pulse);
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,10,40,0.85)';
  ctx.strokeText('GOOOL!', 0, 0);
  ctx.fillStyle = '#ffd21f';
  ctx.fillText('GOOOL!', 0, 0);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${scorerName} membobol gawang!`, 0, 62);
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

export function drawHud(ctx, controlled) {
  ctx.fillStyle = 'rgba(12,16,38,0.72)';
  roundRect(ctx, 70, VIEW_H - 34, 560, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#e8ecff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD gerak  •  X / klik: oper  •  Space: tembak  •  Shift: sprint  •  Tab: ganti pemain', 82, VIEW_H - 22);
  // Stamina gauge.
  const w = 150;
  const x = VIEW_W - 70 - w;
  ctx.fillStyle = 'rgba(12,16,38,0.72)';
  roundRect(ctx, x - 92, VIEW_H - 34, w + 92, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#e8ecff';
  ctx.fillText('SPRINT', x - 82, VIEW_H - 22);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x, VIEW_H - 28, w, 10);
  const frac = controlled ? Math.max(0, controlled.stamina / 100) : 0;
  ctx.fillStyle = frac > 0.3 ? '#7ee787' : '#ff5d5d';
  ctx.fillRect(x, VIEW_H - 28, w * frac, 10);
  ctx.textBaseline = 'alphabetic';
}

export function drawTitle(ctx, t) {
  ctx.fillStyle = 'rgba(20,10,40,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 88px system-ui, sans-serif';
  ctx.fillText('LAPANGAN SENJA', VIEW_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Street Soccer 5 lawan 5 — senja di lapangan kampung', VIEW_W / 2, 320);
  const bob = Math.sin(t * 3) * 4;
  ctx.fillStyle = '#7ee787';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Klik atau tekan Enter untuk mulai', VIEW_W / 2, 420 + bob);
  ctx.fillStyle = '#e8ecff';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Senja FC (oranye) vs Malam FC (teal)  •  2 menit  •  oper, tembak, sprint, dan jaga stamina', VIEW_W / 2, 480);
  ctx.fillText('WASD gerak  •  X / klik oper  •  Space tembak  •  Shift sprint  •  Tab ganti pemain', VIEW_W / 2, 512);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

export function drawFullTime(ctx, score, resultText) {
  ctx.fillStyle = 'rgba(20,10,40,0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('PELUIT AKHIR', VIEW_W / 2, 260);
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText(`${score.senja}  –  ${score.malam}`, VIEW_W / 2, 350);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(resultText, VIEW_W / 2, 440);
  ctx.fillStyle = '#e8ecff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Senja FC vs Malam FC  •  Tekan R untuk main lagi', VIEW_W / 2, 500);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}
