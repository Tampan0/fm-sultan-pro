const FIRST_NAMES = [
  "Rizky", "Bintang", "Dimas", "Arhan", "Marselino", "Rafael", "Luka", "Mateo", "Kylian", "Erling",
  "Jude", "Vinicius", "Pedri", "Gavi", "Lamine", "Cole", "Bukayo", "Declan", "Bruno", "Rodri",
  "Lautaro", "Julian", "Federico", "Jamal", "Florian", "Kenan", "Arda", "Endrick", "Estevao", "Warren",
  "Alessandro", "Nicolo", "Theo", "William", "Ruben", "Josko", "Achraf", "Alphonso", "Diogo", "Emiliano"
];

const LAST_NAMES = [
  "Pratama", "Ramadhan", "Sanjaya", "Wijaya", "Ferdinan", "Struick", "Modric", "Bellingham", "Haaland", "Mbappe",
  "Junior", "Yamal", "Palmer", "Saka", "Rice", "Fernandes", "Martinez", "Alvarez", "Valverde", "Musiala",
  "Wirtz", "Yildiz", "Guler", "Silva", "Saliba", "Dias", "Gvardiol", "Hakimi", "Davies", "Costa",
  "Bastoni", "Barella", "Hernandez", "De Bruyne", "Osimhen", "Leao", "Kvaratskhelia", "Wahi", "Sesko", "Zaire"
];

const NATIONS = ["Indonesia", "Brasil", "Argentina", "Prancis", "Spanyol", "Inggris", "Jerman", "Italia", "Portugal", "Belanda", "Jepang", "Korea Selatan"];

const RIVAL_CLUBS = [
  "Garuda Jaya FC", "Jakarta Metropolitan", "Bandung Maung United", "Surabaya Bajul FC",
  "Real Madridista", "FC Cataluna", "Manchester Sky", "Merseyside Reds", "London Gunners",
  "Munich Bavaria", "Milano Nerazzurri", "Torino Bianconeri", "Paris Saint-Etoile",
  "Amsterdam Ajaxia", "Lisbon Eagles", "Dortmund Yellows", "Napoli Azzurri", "Madrid Atletica", "Sevilla Rojiblancos"
];

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatMoney(num) {
  if (num >= 1000000000) return "$" + (num / 1000000000).toFixed(2) + "B";
  if (num >= 1000000) return "$" + (num / 1000000).toFixed(1) + "M";
  if (num >= 1000) return "$" + (num / 1000).toFixed(0) + "K";
  return "$" + num;
}

// Hitung Nilai Pasar Realistis berdasarkan OVR, Potensi, & Usia
function calculateMarketValue(ovr, pot, age) {
  let base = Math.pow(Math.max(1, ovr - 55), 2.55) * 18500;
  const potentialBonus = Math.max(0, pot - ovr) * 1400000;
  let ageFactor = 1.0;
  if (age <= 21) ageFactor = 1.35;
  else if (age <= 26) ageFactor = 1.25;
  else if (age >= 32) ageFactor = 0.55;
  else if (age >= 30) ageFactor = 0.75;

  const raw = Math.round(((base + potentialBonus) * ageFactor) / 100000) * 100000;
  return Math.max(500000, raw);
}

// Generator Pemain dengan Atribut Detail Lengkap
function generatePlayer(options = {}) {
  const positions = ["GK", "DEF", "MID", "FWD"];
  const pos = options.pos || positions[randInt(0, 3)];
  const age = options.age || randInt(17, 34);
  const targetOvr = options.ovr || randInt(68, 92);
  const pot = options.pot || Math.min(99, targetOvr + (age <= 22 ? randInt(4, 15) : randInt(0, 3)));

  // Distribusi atribut spesifik sesuai posisi
  let pac = randInt(targetOvr - 8, targetOvr + 8);
  let sho = randInt(targetOvr - 12, targetOvr + 6);
  let pas = randInt(targetOvr - 8, targetOvr + 8);
  let dri = randInt(targetOvr - 8, targetOvr + 8);
  let def = randInt(targetOvr - 14, targetOvr + 6);
  let phy = randInt(targetOvr - 8, targetOvr + 8);

  if (pos === "FWD") {
    sho = Math.min(99, targetOvr + randInt(2, 7));
    pac = Math.min(99, targetOvr + randInt(0, 6));
    def = randInt(32, 55);
  } else if (pos === "MID") {
    pas = Math.min(99, targetOvr + randInt(2, 7));
    dri = Math.min(99, targetOvr + randInt(1, 6));
  } else if (pos === "DEF") {
    def = Math.min(99, targetOvr + randInt(3, 7));
    phy = Math.min(99, targetOvr + randInt(1, 6));
    sho = randInt(40, 65);
  } else if (pos === "GK") {
    def = Math.min(99, targetOvr + randInt(2, 6)); // Diving/Reflexes
    phy = Math.min(99, targetOvr + randInt(1, 5)); // Handling/Positioning
    pac = randInt(42, 62);
    sho = randInt(35, 58);
  }

  const clamp = (v) => Math.max(30, Math.min(99, v));
  const stats = {
    pac: clamp(pac),
    sho: clamp(sho),
    pas: clamp(pas),
    dri: clamp(dri),
    def: clamp(def),
    phy: clamp(phy),
    composure: clamp(targetOvr + randInt(-5, 6)),
    staminaAttr: clamp(targetOvr + randInt(-4, 7))
  };

  const value = calculateMarketValue(targetOvr, pot, age);
  const wage = Math.max(15000, Math.round((value * 0.0042) / 5000) * 5000);
  const releaseClause = Math.round((value * (randInt(135, 185) / 100)) / 500000) * 500000;

  return {
    id: "PL_" + Date.now() + "_" + Math.random().toString(36).substring(2, 8),
    name: FIRST_NAMES[randInt(0, FIRST_NAMES.length - 1)] + " " + LAST_NAMES[randInt(0, LAST_NAMES.length - 1)],
    nation: NATIONS[randInt(0, NATIONS.length - 1)],
    pos,
    age,
    ovr: targetOvr,
    pot,
    stats,
    value,
    wage,
    releaseClause,
    contractYears: randInt(2, 5),
    stamina: 100,
    morale: "Sangat Senang",
    goals: 0,
    assists: 0,
    apps: 0,
    club: options.club || RIVAL_CLUBS[randInt(0, RIVAL_CLUBS.length - 1)],
    starter: false,
    listedForSale: false,
    askingPrice: value,
    marketTag: targetOvr >= 88 ? "GALACTICO" : (age <= 20 && pot >= 86 ? "WONDERKID" : (Math.random() < 0.25 ? "TRANSFER LISTED" : "REGULAR"))
  };
}
