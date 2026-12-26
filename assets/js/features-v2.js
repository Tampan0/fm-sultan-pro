// 1. GENERATOR AVATAR WAJAH PEMAIN 100% OFFLINE (SVG)
function getPlayerAvatarSVG(player, size = 46) {
  let hash = 0;
  for (let i = 0; i < player.name.length; i++) {
    hash = player.name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const abs = Math.abs(hash);
  const skins = ["#f8d5c2", "#eab89d", "#c68642", "#8d5524", "#5c3818"];
  const hairs = ["#0f172a", "#3b2314", "#713f12", "#d97706", "#e2e8f0"];
  const jerseys = ["#10b981", "#2563eb", "#dc2626", "#7c3aed", "#d97706", "#0891b2"];

  const skin = skins[abs % skins.length];
  const hair = hairs[(abs >> 2) % hairs.length];
  const jersey = player.club === (typeof gameState !== "undefined" && gameState ? gameState.clubName : "")
    ? (gameState.clubColor || "#10b981")
    : jerseys[(abs >> 4) % jerseys.length];
  const hairStyle = abs % 3;
  const hasBeard = (abs % 4) === 0 && player.age >= 21;

  const hairSVG = hairStyle === 0
    ? `<path d="M22 34 Q40 12 58 34 L58 26 Q40 8 22 26 Z" fill="${hair}"/>`
    : hairStyle === 1
    ? `<circle cx="40" cy="24" r="18" fill="${hair}"/>`
    : `<path d="M20 36 Q24 14 40 14 Q56 14 60 36 Q52 24 40 24 Q28 24 20 36 Z" fill="${hair}"/>`;

  const beardSVG = hasBeard
    ? `<path d="M27 46 Q40 60 53 46 L51 53 Q40 63 29 53 Z" fill="${hair}" opacity="0.85"/>`
    : "";

  return `<svg width="${size}" height="${size}" viewBox="0 0 80 80" style="border-radius:10px;background:#0b1120;border:1px solid #334155;flex-shrink:0;">
    <path d="M14 80 Q18 58 40 58 Q62 58 66 80 Z" fill="${jersey}"/>
    <rect x="34" y="48" width="12" height="14" rx="4" fill="${skin}"/>
    <circle cx="40" cy="36" r="16" fill="${skin}"/>
    ${hairSVG}
    <circle cx="34" cy="35" r="2.2" fill="#0f172a"/>
    <circle cx="46" cy="35" r="2.2" fill="#0f172a"/>
    <path d="M36 44 Q40 47 44 44" stroke="#7c2d12" stroke-width="2" fill="none" stroke-linecap="round"/>
    ${beardSVG}
  </svg>`;
}

// 2. SISTEM LATIHAN PEMAIN (TRAINING CENTER)
function renderTrainingTab() {
  const panel = document.getElementById("tab-training");
  if (!panel || !gameState) return;

  const focus = gameState.trainingFocus || "balanced";
  panel.innerHTML = `
    <div class="tactics-bar card">
      <div>
        <label>Fokus Program Latihan Skuad:</label>
        <select id="train-focus" onchange="gameState.trainingFocus=this.value;saveGame(false);">
          <option value="balanced" ${focus==="balanced"?"selected":""}>⚖️ Semua Atribut (Balanced)</option>
          <option value="attack" ${focus==="attack"?"selected":""}>🎯 Finishing & Shooting</option>
          <option value="playmaking" ${focus==="playmaking"?"selected":""}>🧠 Passing & Dribbling</option>
          <option value="defense" ${focus==="defense"?"selected":""}>🛡️ Defending & Physical</option>
          <option value="speed" ${focus==="speed"?"selected":""}>⚡ Pace & Stamina</option>
        </select>
      </div>
      <button class="btn-primary" onclick="runSquadTraining()">🏋️ Latih Seluruh Skuad Sekarang</button>
      <button class="btn-refresh" onclick="restSquad()">💉 Pemulihan Fisik 100%</button>
    </div>

    <div class="market-grid mt-12">
      ${gameState.squad.map(p => `
        <div class="player-card">
          <div style="display:flex;gap:10px;align-items:center;">
            ${getPlayerAvatarSVG(p, 52)}
            <div style="flex:1;">
              <div><span class="pos-tag pos-${p.pos}">${p.pos}</span> <b>${p.name}</b></div>
              <div class="sub-text">Usia ${p.age} • Stamina <b style="color:${p.stamina<70?"#f87171":"#34d399"}">${p.stamina}%</b></div>
              <div style="margin-top:2px;font-size:12px;">Rating: <b style="color:#fbbf24;">${p.ovr} OVR</b> <span style="color:#38bdf8;">(POT ${p.pot})</span></div>
            </div>
          </div>
          <div class="pc-stats">
            <div>PAC: <b>${p.stats.pac}</b></div>
            <div>SHO: <b>${p.stats.sho}</b></div>
            <div>PAS: <b>${p.stats.pas}</b></div>
            <div>DRI: <b>${p.stats.dri}</b></div>
            <div>DEF: <b>${p.stats.def}</b></div>
            <div>PHY: <b>${p.stats.phy}</b></div>
          </div>
          <button class="btn-primary" style="width:100%;" onclick="trainSinglePlayer('${p.id}')">⬆️ Latihan Privat (+OVR & Stat)</button>
        </div>
      `).join("")}
    </div>
  `;
}

function applyStatBoost(p, focus) {
  const boost = (k) => { p.stats[k] = Math.min(99, p.stats[k] + randInt(1, 3)); };
  if (focus === "attack") { boost("sho"); boost("composure"); }
  else if (focus === "playmaking") { boost("pas"); boost("dri"); }
  else if (focus === "defense") { boost("def"); boost("phy"); }
  else if (focus === "speed") { boost("pac"); boost("staminaAttr"); }
  else { boost("pac"); boost("sho"); boost("pas"); boost("dri"); boost("def"); boost("phy"); }

  if (p.ovr < 99) {
    p.ovr = Math.min(99, p.ovr + 1);
    p.pot = Math.max(p.pot, p.ovr);
    p.value = calculateMarketValue(p.ovr, p.pot, p.age);
  }
}

function trainSinglePlayer(playerId) {
  const p = gameState.squad.find(x => x.id === playerId);
  if (!p) return;
  if (p.stamina < 40) {
    showToast("⚠️ Pemain kelelahan! Pulihkan stamina dulu.");
    return;
  }
  const focus = gameState.trainingFocus || "balanced";
  applyStatBoost(p, focus);
  p.stamina = Math.max(35, p.stamina - 8);
  showToast(`🏋️ ${p.name} naik ke ${p.ovr} OVR!`);
  renderTrainingTab();
  updateAllUI();
  saveGame(false);
}

function runSquadTraining() {
  const focus = gameState.trainingFocus || "balanced";
  let upgraded = 0;
  gameState.squad.forEach(p => {
    if (p.stamina >= 45 && p.ovr < 99) {
      applyStatBoost(p, focus);
      p.stamina = Math.max(40, p.stamina - 6);
      upgraded++;
    }
  });
  addNews(`SESI LATIHAN: ${upgraded} pemain mengalami peningkatan rating & atribut!`);
  showToast(`🔥 Sesi latihan selesai! ${upgraded} pemain naik OVR!`);
  renderTrainingTab();
  updateAllUI();
  saveGame(false);
}

// 3. SISTEM BANYAK KOMPETISI (LIGA, PIALA CUP & CHAMPIONS LEAGUE)
function ensureMultiComps() {
  if (!gameState.comps) {
    gameState.comps = {
      trophies: { league: 0, cup: 0, ucl: 0 },
      cupRound: "Babak 16 Besar",
      cupOpponent: "Garuda Jaya FC",
      cupAlive: true,
      uclStage: "Fase Grup (Matchday 1)",
      uclOpponent: "Real Madridista",
      uclPoints: 0,
      uclPlayed: 0,
      uclAlive: true
    };
  }
}

function renderMultiCompetitions() {
  ensureMultiComps();
  const c = gameState.comps;
  const host = document.getElementById("multi-comp-cards");
  if (!host) return;

  host.innerHTML = `
    <div class="market-grid mb-12">
      <div class="player-card galactico">
        <div>
          <div style="font-size:11px;color:#fbbf24;font-weight:700;">KOMPETISI 1 • UTAMA</div>
          <h3>🏆 Liga Sultan Divisi Utama</h3>
          <p class="sub-text mt-8">Kompetisi reguler 38 pekan melawan 19 klub terbaik.</p>
          <div style="margin-top:6px;font-size:12px;">Trofi Dimenangkan: <b>${c.trophies.league}x Juara</b></div>
        </div>
        <button class="btn-secondary mt-8" onclick="switchTab('match')">Mainkan Jadwal Liga</button>
      </div>

      <div class="player-card">
        <div>
          <div style="font-size:11px;color:#38bdf8;font-weight:700;">KOMPETISI 2 • SISTEM GUGUR</div>
          <h3>🏅 Piala Sultan Cup</h3>
          <p class="sub-text mt-8">Babak Saat Ini: <b>${c.cupAlive ? c.cupRound : "Tersingkir (Tunggu Musim Depan)"}</b></p>
          <div style="font-size:12px;">Lawan Berikutnya: <b>${c.cupOpponent}</b> • Trofi: <b>${c.trophies.cup}x</b></div>
        </div>
        <button class="btn-primary mt-8" ${!c.cupAlive?"disabled":""} onclick="playCupMatch()">⚔️ Mainkan Laga Piala Cup</button>
      </div>

      <div class="player-card">
        <div>
          <div style="font-size:11px;color:#a78bfa;font-weight:700;">KOMPETISI 3 • ANTARBENUA</div>
          <h3>🌟 Sultan Champions League</h3>
          <p class="sub-text mt-8">Tahap: <b>${c.uclAlive ? c.uclStage : "Selesai"}</b> (Poin Grup: ${c.uclPoints})</p>
          <div style="font-size:12px;">Lawan: <b>${c.uclOpponent}</b> • Trofi: <b>${c.trophies.ucl}x</b></div>
        </div>
        <button class="btn-refresh mt-8" ${!c.uclAlive?"disabled":""} onclick="playUCLMatch()">🌍 Mainkan Laga Champions</button>
      </div>
    </div>
  `;
}

function playCupMatch() {
  ensureMultiComps();
  const c = gameState.comps;
  const userOvr = getTeamOvr();
  const oppOvr = randInt(80, 90);
  let uG = randInt(0, 3) + (userOvr > oppOvr ? 1 : 0);
  let oG = randInt(0, 2);
  if (uG === oG) uG++; // Menang adu penalti

  const rounds = ["Babak 16 Besar", "Perempat Final", "Semifinal", "FINAL PIALA CUP"];
  const idx = rounds.indexOf(c.cupRound);

  if (uG > oG) {
    if (idx === rounds.length - 1) {
      c.trophies.cup++;
      c.cupAlive = false;
      addNews(`🏆 JUARA PIALA SULTAN CUP! ${gameState.clubName} mengalahkan ${c.cupOpponent} (${uG}-${oG}) di Final!`);
      showToast(`🏆 SELAMAT! ${gameState.clubName} JUARA PIALA CUP!`);
    } else {
      const prev = c.cupOpponent;
      c.cupRound = rounds[idx + 1];
      c.cupOpponent = RIVAL_CLUBS[randInt(0, RIVAL_CLUBS.length - 1)];
      addNews(`🏅 PIALA CUP: ${gameState.clubName} menyingkirkan ${prev} (${uG}-${oG}) dan lolos ke ${c.cupRound}!`);
      showToast(`✅ Menang ${uG}-${oG}! Lolos ke ${c.cupRound}!`);
    }
  } else {
    c.cupAlive = false;
    addNews(`❌ PIALA CUP: ${gameState.clubName} kalah ${uG}-${oG} dari ${c.cupOpponent}.`);
    showToast(`❌ Kalah ${uG}-${oG} di Piala Cup.`);
  }
  renderMultiCompetitions();
  updateAllUI();
  saveGame(false);
}

function playUCLMatch() {
  ensureMultiComps();
  const c = gameState.comps;
  const uG = randInt(1, 4);
  const oG = randInt(0, 3);
  c.uclPlayed++;

  if (uG > oG) c.uclPoints += 3;
  else if (uG === oG) c.uclPoints += 1;

  if (c.uclPlayed >= 6) {
    if (c.uclPoints >= 10) {
      c.trophies.ucl++;
      addNews(`🌟 JUARA SULTAN CHAMPIONS LEAGUE! ${gameState.clubName} mengangkat trofi Eropa/Asia usai menundukkan ${c.uclOpponent} (${uG}-${oG})!`);
      showToast(`🌟 JUARA CHAMPIONS LEAGUE! Trofi bertambah!`);
    } else {
      addNews(`🌟 CHAMPIONS LEAGUE: Langkah ${gameState.clubName} terhenti dengan ${c.uclPoints} poin.`);
      showToast(`Terhenti di Champions League (${c.uclPoints} poin).`);
    }
    c.uclAlive = false;
  } else {
    const prev = c.uclOpponent;
    c.uclStage = c.uclPlayed < 4 ? `Fase Grup (Matchday ${c.uclPlayed + 1})` : (c.uclPlayed === 4 ? "Semifinal UCL" : "FINAL CHAMPIONS LEAGUE");
    c.uclOpponent = RIVAL_CLUBS[randInt(4, RIVAL_CLUBS.length - 1)];
    addNews(`🌟 CHAMPIONS LEAGUE: ${gameState.clubName} ${uG}-${oG} ${prev}. Lanjut ke ${c.uclStage}!`);
    showToast(`🌟 Skor UCL: ${uG}-${oG} vs ${prev}!`);
  }
  renderMultiCompetitions();
  updateAllUI();
  saveGame(false);
}

// Sisipkan Avatar Wajah Pemain ke Skuad & Bursa Transfer
const _origRenderSquadTab = renderSquadTab;
renderSquadTab = function() {
  _origRenderSquadTab();
  const rows = document.querySelectorAll("#ui-squad-body tr");
  const sorted = [...gameState.squad].sort((a, b) => (b.starter - a.starter) || (b.ovr - a.ovr));
  rows.forEach((tr, i) => {
    const p = sorted[i];
    if (p && tr.children[1]) {
      tr.children[1].innerHTML = `<div style="display:flex;align-items:center;gap:8px;">${getPlayerAvatarSVG(p, 34)}<b>${p.name}</b></div>`;
    }
  });
};

const _origRenderTransferMarket = renderTransferMarket;
renderTransferMarket = function() {
  _origRenderTransferMarket();
  const cards = document.querySelectorAll("#ui-market-grid .player-card");
  cards.forEach(card => {
    const strong = card.querySelector(".pc-top strong");
    if (!strong) return;
    const p = gameState.transferMarket.find(x => x.name === strong.innerText.trim());
    const topDiv = card.querySelector(".pc-top");
    if (p && topDiv && !topDiv.dataset.avatarAdded) {
      topDiv.dataset.avatarAdded = "1";
      topDiv.insertAdjacentHTML("afterbegin", getPlayerAvatarSVG(p, 44));
    }
  });
};

const _origSwitchTab = switchTab;
switchTab = function(tabId) {
  _origSwitchTab(tabId);
  if (tabId === "training") renderTrainingTab();
  if (tabId === "league") renderMultiCompetitions();
};
