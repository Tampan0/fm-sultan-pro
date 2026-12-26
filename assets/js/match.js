let matchTimer = null;
let matchSpeed = 1;
let matchMinute = 0;
let homeScore = 0;
let awayScore = 0;
let homeShots = 0;
let awayShots = 0;
let homePoss = 50;
let ball = { x: 310, y: 180 };
let dots = [];
let currentOpponent = null;
let matchFinished = false;

function prepareNextMatch() {
  matchMinute = 0; homeScore = 0; awayScore = 0;
  homeShots = 0; awayShots = 0; homePoss = 50;
  matchFinished = false;
  clearInterval(matchTimer);

  const rivals = gameState.standings.filter(t => !t.isUser);
  currentOpponent = rivals[(gameState.week - 1) % rivals.length];

  document.getElementById("m-home-name").innerText = gameState.clubName;
  document.getElementById("m-away-name").innerText = currentOpponent.name;
  document.getElementById("m-home-score").innerText = "0";
  document.getElementById("m-away-score").innerText = "0";
  document.getElementById("m-clock").innerText = "00'";
  document.getElementById("m-status").innerText = `Pekan ${gameState.week} • Liga Sultan`;
  document.getElementById("m-commentary").innerHTML = `<div class="comm-item">🏟️ Siap kick-off melawan <b>${currentOpponent.name}</b> (${currentOpponent.ovr} OVR).</div>`;
  document.getElementById("btn-kickoff").disabled = false;
  document.getElementById("btn-kickoff").innerText = "⚽ Kick Off";

  initPitchDots();
  drawPitch();
}

function initPitchDots() {
  dots = [];
  for (let i = 0; i < 11; i++) {
    dots.push({
      team: "home",
      baseX: i === 0 ? 35 : 110 + (i % 4) * 75,
      baseY: i === 0 ? 180 : 45 + ((i * 63) % 270),
      x: 150, y: 180
    });
    dots.push({
      team: "away",
      baseX: i === 0 ? 585 : 510 - (i % 4) * 75,
      baseY: i === 0 ? 180 : 45 + ((i * 63) % 270),
      x: 470, y: 180
    });
  }
}

function drawPitch() {
  const canvas = document.getElementById("pitch-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;

  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#15803d" : "#166534";
    ctx.fillRect(i * (w / 10), 0, w / 10, h);
  }

  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.beginPath(); ctx.moveTo(w / 2, 14); ctx.lineTo(w / 2, h - 14); ctx.stroke();
  ctx.beginPath(); ctx.arc(w / 2, h / 2, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(14, h / 2 - 75, 85, 150);
  ctx.strokeRect(w - 99, h / 2 - 75, 85, 150);

  dots.forEach(d => {
    ctx.beginPath(); ctx.arc(d.x, d.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = d.team === "home" ? (gameState.clubColor || "#10b981") : "#ef4444";
    ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = "#fff"; ctx.stroke();
  });

  ctx.beginPath(); ctx.arc(ball.x, ball.y, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = "#000"; ctx.stroke();
}

function startLiveMatch() {
  if (matchFinished) { prepareNextMatch(); return; }
  document.getElementById("btn-kickoff").disabled = true;
  document.getElementById("m-status").innerText = "Pertandingan Berlangsung";
  clearInterval(matchTimer);
  matchTimer = setInterval(tickMatchMinute, 420 / matchSpeed);
}

function setMatchSpeed(spd) {
  matchSpeed = spd;
  if (!matchFinished && document.getElementById("btn-kickoff").disabled) {
    clearInterval(matchTimer);
    matchTimer = setInterval(tickMatchMinute, 420 / matchSpeed);
  }
}

function shoutInstruction(type) {
  if (type === "attack") {
    gameState.tactics.mentality = "attacking";
    addCommentary(`📣 Instruksi: "${gameState.clubName} naikkan serangan total!"`);
  } else {
    gameState.tactics.mentality = "defensive";
    addCommentary(`🛡️ Instruksi: "Rapatkan barisan pertahanan!"`);
  }
}

function tickMatchMinute() {
  matchMinute++;
  document.getElementById("m-clock").innerText = matchMinute + "'";

  const attackBias = gameState.tactics.mentality === "attacking" ? 35 : (gameState.tactics.mentality === "defensive" ? -35 : 0);
  ball.x = Math.max(25, Math.min(595, ball.x + randInt(-65, 65) + attackBias * 0.25));
  ball.y = Math.max(25, Math.min(335, ball.y + randInt(-55, 55)));

  dots.forEach((d, idx) => {
    if (idx === 0 || idx === 1) {
      d.y = Math.max(135, Math.min(225, ball.y));
    } else {
      const shiftX = (ball.x - 310) * 0.45 + (d.team === "home" ? attackBias : 0);
      d.x = Math.max(24, Math.min(596, d.baseX + shiftX + randInt(-14, 14)));
      d.y = Math.max(24, Math.min(336, d.baseY + (ball.y - 180) * 0.3 + randInt(-14, 14)));
    }
  });
  drawPitch();

  const userOvr = getTeamOvr();
  const oppOvr = currentOpponent.ovr;
  const styleBonus = gameState.tactics.style === "tikitaka" ? 6 : 0;
  homePoss = Math.max(30, Math.min(72, Math.round(50 + (userOvr - oppOvr) * 1.4 + styleBonus)));

  const homeChance = (userOvr / (userOvr + oppOvr)) * (gameState.tactics.mentality === "attacking" ? 0.088 : 0.068);
  const awayChance = (oppOvr / (userOvr + oppOvr)) * (gameState.tactics.mentality === "defensive" ? 0.048 : 0.066);

  const starters = gameState.squad.filter(p => p.starter);
  const pool = starters.filter(p => p.pos === "FWD" || p.pos === "MID");
  const activePool = pool.length > 0 ? pool : starters;

  if (Math.random() < homeChance) {
    homeShots++;
    if (Math.random() < 0.46) {
      homeScore++; ball.x = 595; ball.y = 180; drawPitch();
      const scorer = activePool[randInt(0, activePool.length - 1)];
      if (scorer) scorer.goals++;
      document.getElementById("m-home-score").innerText = homeScore;
      addCommentary(`⚽ GOL!! Menit ${matchMinute}' — <b>${scorer ? scorer.name : "Striker"}</b> mencetak gol! (${homeScore}-${awayScore})`, true);
    } else {
      addCommentary(`🔥 Menit ${matchMinute}': Tembakan pemain ${gameState.clubName} masih melenceng tipis!`);
    }
  } else if (Math.random() < awayChance) {
    awayShots++;
    if (Math.random() < 0.42) {
      awayScore++; ball.x = 25; ball.y = 180; drawPitch();
      document.getElementById("m-away-score").innerText = awayScore;
      addCommentary(`🚨 GOL LAWAN! Menit ${matchMinute}' — ${currentOpponent.name} mencetak gol. (${homeScore}-${awayScore})`, true);
    } else {
      addCommentary(`🧤 Menit ${matchMinute}': Penyelamatan gemilang kiper ${gameState.clubName}!`);
    }
  }

  document.getElementById("m-stats").innerText = `Penguasaan: ${homePoss}% - ${100 - homePoss}% | Tembakan: ${homeShots} - ${awayShots}`;
  if (matchMinute >= 90) finishMatch();
}

function addCommentary(html, isGoal = false) {
  const feed = document.getElementById("m-commentary");
  const div = document.createElement("div");
  div.className = "comm-item" + (isGoal ? " comm-goal" : "");
  div.innerHTML = html;
  feed.prepend(div);
}

function finishMatch() {
  clearInterval(matchTimer);
  matchFinished = true;
  document.getElementById("m-status").innerText = "FULL TIME (90')";
  addCommentary(`🏁 PELUIT PANJANG! <b>${gameState.clubName} ${homeScore} - ${awayScore} ${currentOpponent.name}</b>.`, true);

  gameState.squad.forEach(p => {
    if (p.starter) {
      p.apps++;
      p.stamina = Math.max(45, p.stamina - randInt(10, 18));
      if (p.age <= 22 && p.ovr < p.pot && Math.random() < 0.35 + (gameState.facilities.training * 0.05)) {
        p.ovr++;
        p.value = calculateMarketValue(p.ovr, p.pot, p.age);
      }
    } else {
      p.stamina = Math.min(100, p.stamina + 15);
    }
  });

  updateStandingsAfterWeek(homeScore, awayScore, currentOpponent.name);

  const stadiumIncome = gameState.facilities.stadium * 850000 + (homeScore > awayScore ? 500000 : 200000);
  const totalWage = gameState.squad.reduce((sum, p) => sum + p.wage, 0);
  gameState.budget += (stadiumIncome - totalWage);

  addNews(`Hasil Pekan ${gameState.week}: ${gameState.clubName} ${homeScore}-${awayScore} ${currentOpponent.name}. Tiket +${formatMoney(stadiumIncome)}, Gaji -${formatMoney(totalWage)}.`);

  gameState.week++;
  if (gameState.week > 38) {
    gameState.season++;
    gameState.week = 1;
    gameState.standings.forEach(t => { t.p = t.w = t.d = t.l = t.gf = t.ga = t.pts = 0; });
    addNews(`🏆 MUSIM BARU DIMULAI! Selamat datang di Musim ${gameState.season}!`);
  }

  refreshTransferMarket(false);
  const btn = document.getElementById("btn-kickoff");
  btn.disabled = false;
  btn.innerText = "▶ Lanjut ke Pekan " + gameState.week;

  updateAllUI();
  saveGame(false);
}
