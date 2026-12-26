let gameState = null;

function startNewCareer() {
  const clubName = document.getElementById("input-club-name").value.trim() || "Nusantara United FC";
  const managerName = document.getElementById("input-manager-name").value.trim() || "Coach Sultan";
  const budget = Number(document.getElementById("input-budget").value) || 500000000;
  const clubColor = document.getElementById("input-color").value || "#10b981";

  const initialSquad = [];
  const templatePos = ["GK", "GK", "DEF", "DEF", "DEF", "DEF", "DEF", "MID", "MID", "MID", "MID", "MID", "FWD", "FWD", "FWD", "FWD"];
  templatePos.forEach((pos, idx) => {
    const p = generatePlayer({ pos, ovr: randInt(79, 86), age: randInt(20, 28), club: clubName });
    if (idx === 0 || (idx >= 2 && idx <= 5) || (idx >= 7 && idx <= 9) || (idx >= 12 && idx <= 14)) {
      p.starter = true;
    }
    initialSquad.push(p);
  });

  const standings = [{ name: clubName, isUser: true, ovr: 83, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }];
  RIVAL_CLUBS.forEach(c => {
    standings.push({ name: c, isUser: false, ovr: randInt(76, 89), p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
  });

  gameState = {
    clubName, managerName, clubColor, budget,
    season: 1, week: 1,
    squad: initialSquad,
    transferMarket: [], activeDeals: [], incomingBids: [], transferHistory: [],
    standings,
    tactics: { formation: "4-3-3", style: "gegenpress", mentality: "balanced" },
    facilities: { stadium: 2, training: 2, scouting: 2, medical: 2 },
    news: [`Selamat datang ${managerName}! Dana ${formatMoney(budget)} siap membangun dinasti ${clubName}.`]
  };

  refreshTransferMarket(false);
  document.getElementById("setup-screen").classList.add("hidden");
  document.getElementById("app-container").classList.remove("hidden");
  prepareNextMatch();
  updateAllUI();
  saveGame(false);
}

function saveGame(notify = true) {
  if (!gameState) return;
  localStorage.setItem("FM_SULTAN_PRO_SAVE_V1", JSON.stringify(gameState));
  if (notify) showToast("💾 Progres klub tersimpan 100% offline!");
}

function loadGame() {
  const raw = localStorage.getItem("FM_SULTAN_PRO_SAVE_V1");
  if (!raw) return false;
  try {
    gameState = JSON.parse(raw);
    document.getElementById("setup-screen").classList.add("hidden");
    document.getElementById("app-container").classList.remove("hidden");
    prepareNextMatch();
    updateAllUI();
    return true;
  } catch (e) { return false; }
}

function resetCareer() {
  if (confirm("Hapus karier saat ini dan mulai klub baru?")) {
    localStorage.removeItem("FM_SULTAN_PRO_SAVE_V1");
    location.reload();
  }
}

function switchTab(tabId) {
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
  document.querySelector(`.nav-btn[data-tab="${tabId}"]`).classList.add("active");
  document.getElementById("tab-" + tabId).classList.add("active");

  if (tabId === "squad") renderSquadTab();
  if (tabId === "transfer") renderTransferMarket();
  if (tabId === "league") renderLeagueTab();
  if (tabId === "facilities") renderFacilitiesTab();
}

function getTeamOvr() {
  const starters = gameState.squad.filter(p => p.starter);
  if (starters.length === 0) return 75;
  return Math.round(starters.reduce((sum, p) => sum + p.ovr, 0) / starters.length);
}

function updateBadgeCounts() {
  document.getElementById("incoming-count").innerText = gameState.incomingBids.length;
  document.getElementById("active-deals-count").innerText = gameState.activeDeals.length;
}
function updateAllUI() {
  if (!gameState) return;
  const badge = document.getElementById("club-badge");
  badge.style.background = gameState.clubColor;
  badge.innerText = gameState.clubName.substring(0, 2).toUpperCase();

  document.getElementById("ui-club-name").innerText = gameState.clubName;
  document.getElementById("ui-season-week").innerText = `Musim ${gameState.season} • Pekan ${gameState.week}`;
  document.getElementById("ui-budget").innerText = formatMoney(gameState.budget);

  const totalWage = gameState.squad.reduce((sum, p) => sum + p.wage, 0);
  document.getElementById("ui-wage").innerText = formatMoney(totalWage);
  document.getElementById("ui-team-ovr").innerText = getTeamOvr() + " OVR";

  const sorted = [...gameState.standings].sort((a, b) => (b.pts - a.pts) || ((b.gf - b.ga) - (a.gf - a.ga)));
  document.getElementById("ui-league-pos").innerText = "#" + (sorted.findIndex(t => t.isUser) + 1);

  updateBadgeCounts();
  renderDashboard();
  renderSquadTab();
}

function renderDashboard() {
  const opp = currentOpponent ? currentOpponent.name : "Lawan Berikutnya";
  document.getElementById("ui-next-fixture").innerHTML = `
    <div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">LIGA SULTAN • PEKAN ${gameState.week}</div>
    <div>${gameState.clubName} <span style="color:#10b981;">VS</span> ${opp}</div>
    <button class="btn-primary mt-8" onclick="switchTab('match')">Masuk ke Stadion</button>
  `;

  const totalValue = gameState.squad.reduce((sum, p) => sum + p.value, 0);
  document.getElementById("ui-club-summary").innerHTML = `
    <div>Manajer: <b>${gameState.managerName}</b></div>
    <div>Nilai Skuad: <b style="color:#34d399;">${formatMoney(totalValue)}</b> (${gameState.squad.length} Pemain)</div>
    <div>Stadion: <b>${(gameState.facilities.stadium * 10000).toLocaleString()} Kursi (Lv.${gameState.facilities.stadium})</b></div>
    <div>Fasilitas: <b>Training Lv.${gameState.facilities.training} • Scouting Lv.${gameState.facilities.scouting}</b></div>
  `;

  document.getElementById("ui-news-feed").innerHTML = gameState.news.slice(0, 8).map(n => `<div class="news-item">${n}</div>`).join("");
}

function renderSquadTab() {
  const tbody = document.getElementById("ui-squad-body");
  if (!tbody) return;
  const sorted = [...gameState.squad].sort((a, b) => (b.starter - a.starter) || (b.ovr - a.ovr));

  tbody.innerHTML = sorted.map(p => `
    <tr style="${p.starter ? "background:rgba(16,185,129,0.08);" : ""}">
      <td>
        <button class="${p.starter ? "btn-primary" : "btn-secondary"}" style="padding:4px 8px;font-size:10px;" onclick="toggleStarter('${p.id}')">
          ${p.starter ? "INTI XI" : "CADANGAN"}
        </button>
      </td>
      <td><b>${p.name}</b></td>
      <td><span class="pos-tag pos-${p.pos}">${p.pos}</span></td>
      <td>${p.age}</td>
      <td><b style="color:#fbbf24;">${p.ovr}</b> / <span style="color:#38bdf8;">${p.pot}</span></td>
      <td style="font-size:10.5px;">${p.stats.pac}/${p.stats.sho}/${p.stats.pas}/${p.stats.dri}/${p.stats.def}/${p.stats.phy}</td>
      <td><b style="color:${p.stamina < 70 ? "#f87171" : "#34d399"};">${p.stamina}%</b></td>
      <td>${p.morale}</td>
      <td>${formatMoney(p.wage)}</td>
      <td style="color:#34d399;">${formatMoney(p.value)}</td>
      <td><button class="btn-secondary" style="padding:4px 8px;" onclick="openPlayerDetail('${p.id}', 'squad')">Info</button></td>
    </tr>
  `).join("");
}

function toggleStarter(playerId) {
  const p = gameState.squad.find(x => x.id === playerId);
  if (!p) return;
  if (!p.starter && gameState.squad.filter(x => x.starter).length >= 11) {
    showToast("⚠️ Starting XI sudah penuh (11 pemain)!");
    return;
  }
  p.starter = !p.starter;
  renderSquadTab();
  updateAllUI();
}

function autoPickXI() {
  gameState.squad.forEach(p => p.starter = false);
  const byPos = (pos, count) => {
    gameState.squad.filter(p => p.pos === pos).sort((a, b) => b.ovr - a.ovr).slice(0, count).forEach(p => p.starter = true);
  };
  byPos("GK", 1); byPos("DEF", 4); byPos("MID", 3); byPos("FWD", 3);
  renderSquadTab(); updateAllUI();
  showToast("⚡ 11 Pemain Terbaik otomatis dipasang!");
}

function restSquad() {
  if (gameState.budget < 2000000) { showToast("❌ Dana tidak cukup ($2M)."); return; }
  gameState.budget -= 2000000;
  gameState.squad.forEach(p => p.stamina = 100);
  renderSquadTab(); updateAllUI();
  showToast("💉 Stamina seluruh pemain pulih 100%!");
}

function updateTactics() {
  gameState.tactics.formation = document.getElementById("select-formation").value;
  gameState.tactics.style = document.getElementById("select-style").value;
  gameState.tactics.mentality = document.getElementById("select-mentality").value;
  showToast(`📋 Taktik: ${gameState.tactics.formation} (${gameState.tactics.style})`);
}

function updateStandingsAfterWeek(uGf, uGa, oppName) {
  gameState.standings.forEach(t => {
    if (t.isUser) {
      t.p++; t.gf += uGf; t.ga += uGa;
      if (uGf > uGa) { t.w++; t.pts += 3; } else if (uGf === uGa) { t.d++; t.pts += 1; } else { t.l++; }
    } else if (t.name === oppName) {
      t.p++; t.gf += uGa; t.ga += uGf;
      if (uGa > uGf) { t.w++; t.pts += 3; } else if (uGa === uGf) { t.d++; t.pts += 1; } else { t.l++; }
    } else {
      const gf = randInt(0, 3), ga = randInt(0, 3);
      t.p++; t.gf += gf; t.ga += ga;
      if (gf > ga) { t.w++; t.pts += 3; } else if (gf === ga) { t.d++; t.pts += 1; } else { t.l++; }
    }
  });
}

function renderLeagueTab() {
  const sorted = [...gameState.standings].sort((a, b) => (b.pts - a.pts) || ((b.gf - b.ga) - (a.gf - a.ga)));
  document.getElementById("ui-standings-body").innerHTML = sorted.map((t, i) => `
    <tr style="${t.isUser ? "background:rgba(16,185,129,0.16);font-weight:700;" : ""}">
      <td>${i + 1}</td><td>${t.name}</td><td>${t.p}</td><td>${t.w}</td><td>${t.d}</td><td>${t.l}</td>
      <td>${t.gf}</td><td>${t.ga}</td><td>${t.gf - t.ga}</td><td style="color:#fbbf24;font-weight:800;">${t.pts}</td>
    </tr>
  `).join("");

  const scorers = [...gameState.squad].filter(p => p.goals > 0).sort((a, b) => b.goals - a.goals).slice(0, 8);
  document.getElementById("ui-topscorers").innerHTML = scorers.length === 0
    ? `<div class="sub-text">Belum ada gol tercipta musim ini.</div>`
    : scorers.map((p, i) => `<div>#${i + 1} <b>${p.name}</b> — <span style="color:#10b981;font-weight:700;">${p.goals} Gol</span></div>`).join("");
}

function renderFacilitiesTab() {
  const facs = [
    { key: "stadium", title: "🏟️ Stadion Utama", desc: "Menambah kapasitas kursi & pemasukan tiket setiap pekan." },
    { key: "training", title: "🏋️ Pusat Latihan", desc: "Mempercepat kenaikan OVR pemain muda setiap pertandingan." },
    { key: "scouting", title: "🔭 Pemandu Bakat (Scouting)", desc: "Meningkatkan peluang munculnya Galactico & Wonderkid saat Refresh Bursa." },
    { key: "medical", title: "🏥 Pusat Medis", desc: "Mempercepat pemulihan stamina antar pertandingan." }
  ];

  document.getElementById("ui-facilities-grid").innerHTML = facs.map(f => {
    const lvl = gameState.facilities[f.key];
    const cost = lvl * 15000000;
    return `
      <div class="player-card">
        <div>
          <h3>${f.title}</h3>
          <div style="color:#fbbf24;font-weight:700;margin:4px 0;">Level ${lvl} / 10</div>
          <p class="sub-text">${f.desc}</p>
        </div>
        <div class="mt-12">
          ${lvl >= 10
            ? `<button class="btn-secondary" disabled style="width:100%;">LEVEL MAKSIMAL</button>`
            : `<button class="btn-primary" style="width:100%;" onclick="upgradeFacility('${f.key}', ${cost})">⬆️ Upgrade ke Lv.${lvl + 1} (${formatMoney(cost)})</button>`}
        </div>
      </div>
    `;
  }).join("");
}

function upgradeFacility(key, cost) {
  if (gameState.budget < cost) { showToast("❌ Dana klub tidak cukup!"); return; }
  gameState.budget -= cost;
  gameState.facilities[key]++;
  addNews(`INFRASTRUKTUR: Klub meng-upgrade ${key.toUpperCase()} ke Level ${gameState.facilities[key]}!`);
  showToast(`🏗️ Fasilitas naik ke Level ${gameState.facilities[key]}!`);
  renderFacilitiesTab(); updateAllUI(); saveGame(false);
}

function addNews(text) {
  gameState.news.unshift(`[M${gameState.season}-P${gameState.week}] ${text}`);
  if (gameState.news.length > 25) gameState.news.pop();
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.innerText = msg;
  t.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.add("hidden"), 2800);
}

window.addEventListener("DOMContentLoaded", () => { loadGame(); });

// Mode Sultan Unlimited Money
function enableUnlimitedMode() {
  if (!gameState) return;
  gameState.unlimitedMoney = true;
  gameState.budget = 999999999999999;
  updateAllUI();
  saveGame(false);
}

const _origFormatMoney = formatMoney;
formatMoney = function(num) {
  if (typeof gameState !== "undefined" && gameState && gameState.unlimitedMoney && num === gameState.budget) {
    return "$∞ UNLIMITED";
  }
  return _origFormatMoney(num);
};

const _origUpdateAllUI = updateAllUI;
updateAllUI = function() {
  if (gameState) {
    gameState.unlimitedMoney = true;
    gameState.budget = 999999999999999;
  }
  _origUpdateAllUI();
  const el = document.getElementById("ui-budget");
  if (el) el.innerText = "$∞ UNLIMITED";
};
