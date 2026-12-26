function refreshTransferMarket(manual = false) {
  const scoutLvl = gameState.facilities.scouting || 1;
  const newPool = [];

  for (let i = 0; i < 18; i++) {
    const roll = Math.random() * 100;
    let opts = {};

    if (roll < 12 + scoutLvl * 2.5) {
      opts = { ovr: randInt(88, 95), age: randInt(22, 30) };
    } else if (roll < 35 + scoutLvl * 3) {
      const baseOvr = randInt(70, 81);
      opts = { ovr: baseOvr, age: randInt(16, 20), pot: randInt(87, 97) };
    } else if (roll < 70) {
      opts = { ovr: randInt(80, 87), age: randInt(23, 31) };
    } else {
      opts = { ovr: randInt(72, 79), age: randInt(19, 33) };
    }

    const p = generatePlayer(opts);
    if (!gameState.activeDeals.some(d => d.player.name === p.name)) {
      newPool.push(p);
    }
  }

  gameState.transferMarket = newPool;
  if (manual) {
    showToast("🔄 Bursa Transfer di-refresh! 18 pemain baru tersedia.");
    addNews("Jaringan pemandu bakat memperbarui daftar incaran di Bursa Transfer.");
  }
  saveGame(false);
  renderTransferMarket();
}

function switchTransferSubtab(sub, btn) {
  document.querySelectorAll(".subtab-btn").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".tf-subpanel").forEach(p => p.classList.remove("active"));
  btn.classList.add("active");
  document.getElementById("tf-sub-" + sub).classList.add("active");

  if (sub === "market") renderTransferMarket();
  if (sub === "sell") renderSellTab();
  if (sub === "deals") renderDealsTab();
  if (sub === "history") renderHistoryTab();
}

function renderTransferMarket() {
  const grid = document.getElementById("ui-market-grid");
  if (!grid) return;

  const q = (document.getElementById("tf-search")?.value || "").toLowerCase();
  const posF = document.getElementById("tf-pos-filter")?.value || "ALL";
  const tierF = document.getElementById("tf-tier-filter")?.value || "ALL";

  const filtered = gameState.transferMarket.filter(p => {
    if (q && !p.name.toLowerCase().includes(q) && !p.club.toLowerCase().includes(q)) return false;
    if (posF !== "ALL" && p.pos !== posF) return false;
    if (tierF === "GALACTICO" && p.ovr < 88) return false;
    if (tierF === "STAR" && (p.ovr < 80 || p.ovr > 87)) return false;
    if (tierF === "WONDERKID" && !(p.age <= 21 && p.pot >= 85)) return false;
    return true;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="card">Tidak ada pemain yang cocok. Klik <b>Refresh Bursa Pemain</b> untuk memunculkan pemain baru!</div>`;
    return;
  }

  grid.innerHTML = filtered.map(p => {
    const isGold = p.ovr >= 88 || p.pot >= 92;
    const tagBadge = p.marketTag === "GALACTICO"
      ? `<span style="color:#fbbf24;font-size:10px;font-weight:700;">★ GALACTICO</span>`
      : p.marketTag === "WONDERKID"
      ? `<span style="color:#38bdf8;font-size:10px;font-weight:700;">💎 WONDERKID</span>`
      : p.marketTag === "TRANSFER LISTED"
      ? `<span style="color:#34d399;font-size:10px;font-weight:700;">🏷️ DIJUAL MURAH</span>`
      : `<span style="color:#94a3b8;font-size:10px;">${p.club}</span>`;

    return `
      <div class="player-card ${isGold ? "galactico" : ""}">
        <div>
          <div class="pc-top">
            <div>
              <span class="pos-tag pos-${p.pos}">${p.pos}</span>
              <strong style="font-size:13px;margin-left:4px;">${p.name}</strong>
              <div style="margin-top:3px;">${tagBadge} • ${p.age} thn (${p.nation})</div>
            </div>
            <div style="text-align:right;">
              <div class="pc-ovr">${p.ovr}</div>
              <div style="font-size:10px;color:#38bdf8;">POT ${p.pot}</div>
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
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <div>
              <div style="font-size:10px;color:#94a3b8;">Nilai Pasar / Rilis</div>
              <div class="pc-price">${formatMoney(p.value)} <span style="font-size:10px;color:#94a3b8;">(${formatMoney(p.releaseClause)})</span></div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:10px;color:#94a3b8;">Est. Gaji</div>
              <div style="font-size:11px;font-weight:600;">${formatMoney(p.wage)}/wk</div>
            </div>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="btn-secondary" style="flex:1;" onclick="openPlayerDetail('${p.id}', 'market')">📊 Detail</button>
            <button class="btn-primary" style="flex:1.4;" onclick="openNegotiationModal('${p.id}')">🤝 Tawar / Beli</button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function openPlayerDetail(playerId, source) {
  let p = source === "market"
    ? gameState.transferMarket.find(x => x.id === playerId)
    : gameState.squad.find(x => x.id === playerId);
  if (!p) return;

  const modal = document.getElementById("player-modal");
  const box = document.getElementById("player-modal-content");
  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #26334d;padding-bottom:12px;margin-bottom:14px;">
      <div>
        <span class="pos-tag pos-${p.pos}">${p.pos}</span>
        <h2 style="display:inline;margin-left:8px;font-size:20px;">${p.name}</h2>
        <div class="sub-text" style="margin-top:4px;">${p.club} • ${p.nation} • Usia ${p.age} Tahun • Kontrak ${p.contractYears} Tahun</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:28px;font-weight:800;color:#fbbf24;">${p.ovr} OVR</div>
        <div style="font-size:12px;color:#38bdf8;">Potensi Maksimal: ${p.pot}</div>
      </div>
    </div>
    <div class="grid-2" style="margin-bottom:14px;">
      <div class="card">
        <h4 style="margin-bottom:8px;color:#10b981;">Atribut Teknis & Fisik</h4>
        <div class="summary-list">
          <div>Pace: <b>${p.stats.pac}/99</b></div>
          <div>Shooting: <b>${p.stats.sho}/99</b></div>
          <div>Passing: <b>${p.stats.pas}/99</b></div>
          <div>Dribbling: <b>${p.stats.dri}/99</b></div>
          <div>Defending / Reflex: <b>${p.stats.def}/99</b></div>
          <div>Physical / Handling: <b>${p.stats.phy}/99</b></div>
          <div>Composure: <b>${p.stats.composure}/99</b></div>
          <div>Natural Stamina: <b>${p.stats.staminaAttr}/99</b></div>
        </div>
      </div>
      <div class="card">
        <h4 style="margin-bottom:8px;color:#fbbf24;">Valuasi & Statistik</h4>
        <div class="summary-list">
          <div>Nilai Pasar: <b style="color:#34d399;">${formatMoney(p.value)}</b></div>
          <div>Klausul Rilis: <b>${formatMoney(p.releaseClause)}</b></div>
          <div>Gaji Mingguan: <b>${formatMoney(p.wage)} / pekan</b></div>
          <div>Stamina: <b>${p.stamina}%</b></div>
          <div>Moral: <b>${p.morale}</b></div>
          <div>Musim Ini: <b>${p.apps} Main • ${p.goals} Gol</b></div>
        </div>
      </div>
    </div>
    <div style="display:flex;gap:8px;justify-content:flex-end;">
      ${source === "market" ? `<button class="btn-primary" onclick="openNegotiationModal('${p.id}')">🤝 Ajukan Penawaran</button>` : ""}
      <button class="btn-secondary" onclick="closeModal()">Tutup</button>
    </div>
  `;
  modal.classList.remove("hidden");
}

function openNegotiationModal(playerId) {
  const p = gameState.transferMarket.find(x => x.id === playerId);
  if (!p) return;

  const discountFactor = p.marketTag === "TRANSFER LISTED" ? 0.85 : 1.0;
  const recommendedOffer = Math.round((p.value * discountFactor) / 100000) * 100000;

  const modal = document.getElementById("player-modal");
  const box = document.getElementById("player-modal-content");
  box.innerHTML = `
    <h2 style="color:#10b981;margin-bottom:4px;">🤝 Ruang Negosiasi Klub: ${p.name}</h2>
    <p class="sub-text" style="margin-bottom:14px;">Klub: <b>${p.club}</b> • Pasar: <b>${formatMoney(p.value)}</b> • Rilis: <b>${formatMoney(p.releaseClause)}</b></p>
    <div class="form-grid">
      <div>
        <label>Tawaran Biaya Transfer Pokok ($)</label>
        <input type="number" id="neg-fee" value="${recommendedOffer}" step="500000" />
      </div>
      <div>
        <label>Bonus Setelah 20 Gol ($)</label>
        <input type="number" id="neg-goal-bonus" value="${Math.round(p.value * 0.08)}" step="250000" />
      </div>
      <div>
        <label>Klausul Sell-On (%)</label>
        <select id="neg-sellon">
          <option value="0">0%</option>
          <option value="10" selected>10%</option>
          <option value="20">20%</option>
        </select>
      </div>
      <div>
        <label>Opsi Instan</label>
        <button class="btn-refresh" style="width:100%;" onclick="payReleaseClause('${p.id}')">⚡ Tebus Rilis (${formatMoney(p.releaseClause)})</button>
      </div>
    </div>
    <div id="neg-club-feedback" class="card mb-12" style="background:#0d1424;font-size:12px;">
      💬 Direktur ${p.club}: <i>"Kami siap mendengar tawaran serius untuk ${p.name}."</i>
    </div>
    <div style="display:flex;gap:8px;justify-content:flex-end;">
      <button class="btn-secondary" onclick="closeModal()">Batal</button>
      <button class="btn-primary" onclick="submitClubOffer('${p.id}')">Kirim Tawaran</button>
    </div>
  `;
  modal.classList.remove("hidden");
}
function payReleaseClause(playerId) {
  const p = gameState.transferMarket.find(x => x.id === playerId);
  if (!p) return;
  if (gameState.budget < p.releaseClause) {
    showToast("❌ Dana transfer tidak cukup!");
    return;
  }
  openContractModal(p, p.releaseClause, 0, 0);
}

function submitClubOffer(playerId) {
  const p = gameState.transferMarket.find(x => x.id === playerId);
  if (!p) return;

  const fee = Number(document.getElementById("neg-fee").value) || 0;
  const bonus = Number(document.getElementById("neg-goal-bonus").value) || 0;
  const sellon = Number(document.getElementById("neg-sellon").value) || 0;

  if (fee > gameState.budget) {
    showToast("❌ Dana transfer tidak mencukupi!");
    return;
  }

  const effectiveValue = fee + (bonus * 0.65) + (p.value * (sellon / 100) * 0.5);
  const minDemand = p.marketTag === "TRANSFER LISTED" ? p.value * 0.85 : p.value * 1.04;
  const feedback = document.getElementById("neg-club-feedback");

  if (effectiveValue >= minDemand) {
    showToast(`✅ ${p.club} menerima tawaran!`);
    openContractModal(p, fee, bonus, sellon);
  } else if (effectiveValue >= minDemand * 0.82) {
    const counterPrice = Math.round((minDemand * 1.03) / 100000) * 100000;
    document.getElementById("neg-fee").value = counterPrice;
    feedback.innerHTML = `⚠️ <b>Counter-Offer ${p.club}:</b> <i>"Naikkan biaya pokok jadi <b>${formatMoney(counterPrice)}</b>, dan kami lepas ${p.name}!"</i>`;
  } else {
    feedback.innerHTML = `❌ <b>Ditolak ${p.club}:</b> <i>"Tawaran terlalu jauh dari penilaian kami (${formatMoney(Math.round(minDemand))})."</i>`;
  }
}

function openContractModal(player, agreedFee, goalBonus, sellon) {
  const modal = document.getElementById("player-modal");
  const box = document.getElementById("player-modal-content");
  box.innerHTML = `
    <h2 style="color:#38bdf8;margin-bottom:4px;">✍️ Kontrak Pemain: ${player.name}</h2>
    <p class="sub-text" style="margin-bottom:14px;">Transfer: <b style="color:#34d399;">${formatMoney(agreedFee)}</b> • Permintaan Gaji: <b>${formatMoney(player.wage)}/pekan</b></p>
    <div class="form-grid">
      <div>
        <label>Tawaran Gaji Mingguan ($)</label>
        <input type="number" id="con-wage" value="${player.wage}" step="5000" />
      </div>
      <div>
        <label>Durasi Kontrak</label>
        <select id="con-years">
          <option value="3">3 Tahun</option>
          <option value="4" selected>4 Tahun</option>
          <option value="5">5 Tahun</option>
        </select>
      </div>
      <div>
        <label>Peran Skuad</label>
        <select id="con-role">
          <option value="star" selected>Pemain Bintang Utama</option>
          <option value="first">Pemain Inti</option>
          <option value="rotation">Rotasi Skuad</option>
        </select>
      </div>
      <div>
        <label>Signing Bonus Agen ($)</label>
        <input type="number" id="con-sign-bonus" value="${Math.round(player.wage * 6)}" step="50000" />
      </div>
    </div>
    <div id="con-feedback" class="card mb-12" style="background:#0d1424;font-size:12px;">
      💬 Agen ${player.name}: <i>"Klien kami siap bergabung jika gaji dan perannya sesuai."</i>
    </div>
    <div style="display:flex;gap:8px;justify-content:flex-end;">
      <button class="btn-secondary" onclick="saveDealForLater('${player.id}', ${agreedFee}, ${goalBonus}, ${sellon})">Simpan Deal</button>
      <button class="btn-primary" onclick="finalizeTransfer('${player.id}', ${agreedFee}, ${goalBonus}, ${sellon})">✅ Tanda Tangani Kontrak!</button>
    </div>
  `;
  modal.classList.remove("hidden");
}

function saveDealForLater(playerId, fee, bonus, sellon) {
  const p = gameState.transferMarket.find(x => x.id === playerId);
  if (!p) return;
  gameState.activeDeals.push({ id: "DEAL_" + Date.now(), player: p, fee, bonus, sellon });
  updateBadgeCounts();
  closeModal();
  showToast("📌 Disimpan di Ruang Negosiasi Aktif.");
}

function finalizeTransfer(playerId, fee, bonus, sellon) {
  const p = gameState.transferMarket.find(x => x.id === playerId);
  if (!p) return;

  const offeredWage = Number(document.getElementById("con-wage").value) || 0;
  const years = Number(document.getElementById("con-years").value) || 4;
  const role = document.getElementById("con-role").value;
  const signBonus = Number(document.getElementById("con-sign-bonus").value) || 0;

  const totalUpfront = fee + signBonus;
  if (gameState.budget < totalUpfront) {
    showToast("❌ Dana tidak cukup untuk biaya + signing bonus!");
    return;
  }

  const fb = document.getElementById("con-feedback");
  if (p.ovr >= 86 && role === "rotation") {
    fb.innerHTML = `❌ <b>Agen Menolak:</b> <i>"${p.name} menolak peran Rotasi!"</i>`;
    return;
  }
  if (offeredWage < p.wage * 0.9) {
    fb.innerHTML = `❌ <b>Agen Menolak:</b> <i>"Gaji terlalu rendah. Minimal ${formatMoney(Math.round(p.wage * 0.95))}/pekan."</i>`;
    return;
  }

  gameState.budget -= totalUpfront;
  const oldClub = p.club;
  p.club = gameState.clubName;
  p.wage = offeredWage;
  p.contractYears = years;
  p.morale = "Sangat Senang";
  p.starter = gameState.squad.filter(s => s.starter).length < 11;

  gameState.squad.push(p);
  gameState.transferMarket = gameState.transferMarket.filter(x => x.id !== playerId);
  gameState.activeDeals = gameState.activeDeals.filter(d => d.player.id !== playerId);

  gameState.transferHistory.unshift({
    week: `M${gameState.season}-P${gameState.week}`,
    type: "BELI",
    playerName: `${p.name} (${p.ovr} OVR)`,
    club: oldClub,
    amount: totalUpfront,
    detail: `Gaji ${formatMoney(offeredWage)}/wk • Sell-on ${sellon}%`
  });

  addNews(`RESMI! ${gameState.clubName} mendatangkan ${p.name} (${p.pos}, ${p.ovr} OVR) dari ${oldClub} senilai ${formatMoney(fee)}!`);
  showToast(`🎉 Selamat! ${p.name} resmi bergabung!`);
  closeModal();
  updateAllUI();
  saveGame(false);
}

function renderSellTab() {
  const bidsGrid = document.getElementById("ui-incoming-bids");
  const tbody = document.getElementById("ui-sell-body");

  if (gameState.incomingBids.length === 0) {
    bidsGrid.innerHTML = `<div class="sub-text">Belum ada tawaran masuk. Klik <b>Tawarkan ke Klub</b> pada pemain di bawah untuk memancing tawaran AI!</div>`;
  } else {
    bidsGrid.innerHTML = gameState.incomingBids.map(b => `
      <div class="player-card">
        <div>
          <div style="font-size:11px;color:#38bdf8;font-weight:700;">TAWARAN DARI ${b.buyerClub.toUpperCase()}</div>
          <strong style="font-size:14px;">${b.playerName}</strong>
          <div class="pc-price" style="margin:6px 0;">Tawaran: ${formatMoney(b.offerAmount)}</div>
        </div>
        <div style="display:flex;gap:5px;">
          <button class="btn-primary" style="flex:1;" onclick="acceptIncomingBid('${b.id}')">✅ Terima</button>
          <button class="btn-refresh" style="flex:1;" onclick="counterIncomingBid('${b.id}')">📈 +15%</button>
          <button class="btn-secondary" onclick="rejectIncomingBid('${b.id}')">✖</button>
        </div>
      </div>
    `).join("");
  }

  tbody.innerHTML = gameState.squad.map(p => `
    <tr>
      <td><b>${p.name}</b></td>
      <td><span class="pos-tag pos-${p.pos}">${p.pos}</span></td>
      <td>${p.age}</td>
      <td><b>${p.ovr}</b> / <span style="color:#38bdf8;">${p.pot}</span></td>
      <td style="color:#34d399;font-weight:700;">${formatMoney(p.value)}</td>
      <td>${p.listedForSale ? `<span style="color:#fbbf24;">Dijual (${formatMoney(p.askingPrice)})</span>` : `<span class="sub-text">Tidak Dijual</span>`}</td>
      <td style="display:flex;gap:5px;">
        <button class="btn-secondary" onclick="offerPlayerToClubs('${p.id}')">📢 Tawarkan</button>
        <button class="btn-refresh" onclick="quickSellPlayer('${p.id}')">⚡ Jual Cepat (${formatMoney(Math.round(p.value * 0.8))})</button>
      </td>
    </tr>
  `).join("");
}

function offerPlayerToClubs(playerId) {
  const p = gameState.squad.find(x => x.id === playerId);
  if (!p) return;
  if (gameState.squad.length <= 14) {
    showToast("⚠️ Minimal harus menyisakan 14 pemain di skuad!");
    return;
  }

  p.listedForSale = true;
  p.askingPrice = Math.round((p.value * 1.1) / 100000) * 100000;

  const buyer = RIVAL_CLUBS[randInt(0, RIVAL_CLUBS.length - 1)];
  const offer = Math.round((p.value * (randInt(92, 118) / 100)) / 100000) * 100000;

  gameState.incomingBids.push({
    id: "BID_" + Date.now() + "_" + randInt(10, 99),
    playerId: p.id,
    playerName: `${p.name} (${p.pos}, ${p.ovr} OVR)`,
    buyerClub: buyer,
    offerAmount: offer
  });

  updateBadgeCounts();
  renderSellTab();
  showToast(`📩 ${buyer} mengirim tawaran ${formatMoney(offer)} untuk ${p.name}!`);
}

function acceptIncomingBid(bidId) {
  const bid = gameState.incomingBids.find(b => b.id === bidId);
  if (!bid) return;
  const p = gameState.squad.find(x => x.id === bid.playerId);

  if (p && gameState.squad.length <= 14) {
    showToast("⚠️ Skuad minimal 14 pemain!");
    return;
  }

  gameState.budget += bid.offerAmount;
  gameState.squad = gameState.squad.filter(x => x.id !== bid.playerId);
  gameState.incomingBids = gameState.incomingBids.filter(b => b.playerId !== bid.playerId);

  gameState.transferHistory.unshift({
    week: `M${gameState.season}-P${gameState.week}`,
    type: "JUAL",
    playerName: bid.playerName,
    club: bid.buyerClub,
    amount: bid.offerAmount,
    detail: "Kesepakatan Transfer Resmi"
  });

  addNews(`TERJUAL! ${bid.playerName} dilepas ke ${bid.buyerClub} seharga ${formatMoney(bid.offerAmount)}.`);
  showToast(`💰 Deal! +${formatMoney(bid.offerAmount)} masuk ke kas klub.`);
  updateAllUI();
  renderSellTab();
  saveGame(false);
}

function counterIncomingBid(bidId) {
  const bid = gameState.incomingBids.find(b => b.id === bidId);
  if (!bid) return;
  if (Math.random() < 0.72) {
    bid.offerAmount = Math.round((bid.offerAmount * 1.15) / 100000) * 100000;
    showToast(`✅ ${bid.buyerClub} naikkan tawaran jadi ${formatMoney(bid.offerAmount)}!`);
  } else {
    gameState.incomingBids = gameState.incomingBids.filter(b => b.id !== bidId);
    showToast(`❌ ${bid.buyerClub} mundur dari negosiasi.`);
  }
  updateBadgeCounts();
  renderSellTab();
}

function rejectIncomingBid(bidId) {
  gameState.incomingBids = gameState.incomingBids.filter(b => b.id !== bidId);
  updateBadgeCounts();
  renderSellTab();
}

function quickSellPlayer(playerId) {
  const p = gameState.squad.find(x => x.id === playerId);
  if (!p) return;
  if (gameState.squad.length <= 14) {
    showToast("⚠️ Minimal harus menyisakan 14 pemain di skuad!");
    return;
  }
  const instantCash = Math.round((p.value * 0.8) / 100000) * 100000;
  gameState.budget += instantCash;
  gameState.squad = gameState.squad.filter(x => x.id !== playerId);
  gameState.incomingBids = gameState.incomingBids.filter(b => b.playerId !== playerId);

  gameState.transferHistory.unshift({
    week: `M${gameState.season}-P${gameState.week}`,
    type: "JUAL INSTAN",
    playerName: `${p.name} (${p.ovr} OVR)`,
    club: "Klub Luar",
    amount: instantCash,
    detail: "Pelepasan Instan (80% Nilai Pasar)"
  });

  showToast(`⚡ ${p.name} terjual cepat seharga ${formatMoney(instantCash)}!`);
  updateAllUI();
  renderSellTab();
  saveGame(false);
}

function renderDealsTab() {
  const list = document.getElementById("ui-deals-list");
  if (gameState.activeDeals.length === 0) {
    list.innerHTML = `<div class="card">Tidak ada negosiasi tertunda.</div>`;
    return;
  }
  list.innerHTML = gameState.activeDeals.map(d => `
    <div class="player-card">
      <div>
        <div style="font-size:10px;color:#fbbf24;">MENUNGGU KONTRAK</div>
        <strong>${d.player.name} (${d.player.ovr} OVR)</strong>
        <div class="sub-text">Biaya: ${formatMoney(d.fee)} • Sell-On: ${d.sellon}%</div>
      </div>
      <button class="btn-primary mt-8" onclick="openContractModal(gameState.activeDeals.find(x=>x.id==='${d.id}').player, ${d.fee}, ${d.bonus}, ${d.sellon})">Lanjutkan Kontrak</button>
    </div>
  `).join("");
}

function renderHistoryTab() {
  const tbody = document.getElementById("ui-history-body");
  tbody.innerHTML = gameState.transferHistory.map(h => `
    <tr>
      <td>${h.week}</td>
      <td><b style="color:${h.type === "BELI" ? "#f87171" : "#34d399"};">${h.type}</b></td>
      <td><b>${h.playerName}</b></td>
      <td>${h.club}</td>
      <td style="font-weight:700;">${formatMoney(h.amount)}</td>
      <td class="sub-text">${h.detail}</td>
    </tr>
  `).join("");
}

function closeModal() {
  document.getElementById("player-modal").classList.add("hidden");
}
