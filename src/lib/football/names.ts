export const LEAGUES = [
  { id: "T1", name: "Süper Lig", country: "Türkiye", fd: "T1", om: "TUR_1_super-lig" },
  { id: "E0", name: "Premier League", country: "İngiltere", fd: "E0", om: "ENG_1_premier-league" },
  { id: "E1", name: "Championship", country: "İngiltere", fd: "E1", om: "ENG_2_championship" },
  { id: "SP1", name: "La Liga", country: "İspanya", fd: "SP1", om: "ESP_1_la-liga" },
  { id: "I1", name: "Serie A", country: "İtalya", fd: "I1", om: "ITA_1_serie-a" },
  { id: "D1", name: "Bundesliga", country: "Almanya", fd: "D1", om: "GER_1_bundesliga" },
  { id: "F1", name: "Ligue 1", country: "Fransa", fd: "F1", om: "FRA_1_ligue-1" },
  { id: "N1", name: "Eredivisie", country: "Hollanda", fd: "N1", om: "NED_1_eredivisie" },
  { id: "P1", name: "Primeira Liga", country: "Portekiz", fd: "P1", om: "POR_1_primeira-liga" },
] as const;

export type LeagueMeta = (typeof LEAGUES)[number];

const ALIAS: Record<string, Record<string, string>> = {
  E0: {
    "Man Utd": "Man United",
    "Manchester United": "Man United",
    "Manchester City": "Man City",
    "Nottingham Forest": "Nott'm Forest",
    "Wolverhampton Wanderers": "Wolves",
    "West Ham United": "West Ham",
    "Newcastle United": "Newcastle",
    "Brighton and Hove Albion": "Brighton",
    "Tottenham Hotspur": "Tottenham",
    Spurs: "Tottenham",
    "Leeds United": "Leeds",
  },
  E1: {
    "Birmingham City": "Birmingham",
    "Blackburn Rovers": "Blackburn",
    "Bolton Wanderers": "Bolton",
    "Cardiff City": "Cardiff",
    "Charlton Athletic": "Charlton",
    "Derby County": "Derby",
    "Lincoln City": "Lincoln",
    "Norwich City": "Norwich",
    "Preston North End": "Preston",
    "Queens Park Rangers": "QPR",
    "Stoke City": "Stoke",
    "Swansea City": "Swansea",
    "West Bromwich Albion": "West Brom",
    "West Ham United": "West Ham",
    "Wolverhampton Wanderers": "Wolves",
  },
  SP1: {
    "Athletic Club": "Ath Bilbao",
    "Atlético de Madrid": "Ath Madrid",
    "CA Osasuna": "Osasuna",
    "Deportivo Alavés": "Alaves",
    "Elche CF": "Elche",
    "FC Barcelona": "Barcelona",
    "Getafe CF": "Getafe",
    "Levante UD": "Levante",
    "Málaga CF": "Malaga",
    "R. Racing Club": "Santander",
    "RC Deportivo": "La Coruna",
    "RCD Espanyol de Barcelona": "Espanol",
    "Rayo Vallecano": "Vallecano",
    "Real Betis": "Betis",
    "Real Sociedad": "Sociedad",
    "Sevilla FC": "Sevilla",
    "Valencia CF": "Valencia",
    "Villarreal CF": "Villarreal",
  },
  I1: { Internazionale: "Inter" },
  D1: {
    "1. FC Köln": "FC Koln",
    "1. FC Union Berlin": "Union Berlin",
    "1. FSV Mainz 05": "Mainz",
    "Bayer 04 Leverkusen": "Leverkusen",
    "Borussia Dortmund": "Dortmund",
    "Borussia Mönchengladbach": "M'gladbach",
    "Eintracht Frankfurt": "Ein Frankfurt",
    "FC Augsburg": "Augsburg",
    "FC Bayern München": "Bayern Munich",
    "FC Schalke 04": "Schalke 04",
    "Hamburger SV": "Hamburg",
    "SC Freiburg": "Freiburg",
    "SC Paderborn 07": "Paderborn",
    "SV 07 Elversberg": "Elversberg",
    "SV Werder Bremen": "Werder Bremen",
    "TSG Hoffenheim": "Hoffenheim",
    "VfB Stuttgart": "Stuttgart",
  },
  F1: {
    "AJ Auxerre": "Auxerre",
    "AS Monaco": "Monaco",
    "Angers SCO": "Angers",
    "ESTAC Troyes": "Troyes",
    "FC Lorient": "Lorient",
    "Havre Athletic Club": "Le Havre",
    "LOSC Lille": "Lille",
    "Le Mans FC": "Le Mans",
    "OGC Nice": "Nice",
    "Olympique Lyonnais": "Lyon",
    "Olympique de Marseille": "Marseille",
    "Paris Saint-Germain": "Paris SG",
    "RC Lens": "Lens",
    "RC Strasbourg Alsace": "Strasbourg",
    "Stade Brestois 29": "Brest",
    "Stade Rennais": "Rennes",
    "Stade Rennais FC": "Rennes",
    "Toulouse FC": "Toulouse",
  },
  T1: {
    Eyüpspor: "Eyupspor",
    Fenerbahçe: "Fenerbahce",
    Gençlerbirligi: "Genclerbirligi",
    "Gençlerbirliği": "Genclerbirligi",
    Göztepe: "Goztep",
    "Istanbul Basaksehir": "Buyuksehyr",
    "İstanbul Başakşehir": "Buyuksehyr",
    "Çaykur Rizespor": "Rizespor",
    Çorum: "Corum",
  },
  N1: {
    "ADO Den Haag": "Den Haag",
    AZ: "AZ Alkmaar",
    "Excelsior Rotterdam": "Excelsior",
    "FC Groningen": "Groningen",
    "FC Twente": "Twente",
    "FC Utrecht": "Utrecht",
    "Fortuna Sittard": "For Sittard",
    "N.E.C. Nijmegen": "Nijmegen",
    "PEC Zwolle": "Zwolle",
    PSV: "PSV Eindhoven",
    "SC Cambuur": "Cambuur",
    "sc Heerenveen": "Heerenveen",
  },
  P1: {
    Académico: "Academico Viseu",
    "CD Nacional": "Nacional",
    "Casa Pia AC": "Casa Pia",
    "Estoril Praia": "Estoril",
    "Estrela Amadora": "Estrela",
    "FC Alverca": "Alverca",
    "FC Arouca": "Arouca",
    "FC Famalicão": "Famalicao",
    "FC Porto": "Porto",
    "Gil Vicente FC": "Gil Vicente",
    "Marítimo M.": "Maritimo",
    "Moreirense FC": "Moreirense",
    "Rio Ave FC": "Rio Ave",
    "SC Braga": "Sp Braga",
    "SL Benfica": "Benfica",
    "Sporting CP": "Sp Lisbon",
    "Vitória SC": "Guimaraes",
  },
};

const DISPLAY: Record<string, string> = {
  "Man United": "Man Utd",
  "Ath Madrid": "Atlético",
  "Ath Bilbao": "Athletic",
  Espanol: "Espanyol",
  "La Coruna": "Deportivo",
  Sociedad: "Real Sociedad",
  Vallecano: "Rayo",
  Santander: "Racing",
  "Paris SG": "PSG",
  "Ein Frankfurt": "Frankfurt",
  "M'gladbach": "Gladbach",
  "Bayern Munich": "Bayern",
  "FC Koln": "Köln",
  Buyuksehyr: "Başakşehir",
  Fenerbahce: "Fenerbahçe",
  Besiktas: "Beşiktaş",
  Goztep: "Göztepe",
  Genclerbirligi: "Gençlerbirliği",
  Kasimpasa: "Kasımpaşa",
  Corum: "Çorum",
  Eyupspor: "Eyüpspor",
  Rizespor: "Rizespor",
  "Sp Braga": "Braga",
  "Sp Lisbon": "Sporting",
  "PSV Eindhoven": "PSV",
  "AZ Alkmaar": "AZ",
  "For Sittard": "Sittard",
  "Academico Viseu": "Académico",
};

function normalName(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function canon(league: string, name: string): string {
  const trimmed = name.trim();
  const aliases = ALIAS[league] ?? {};
  if (aliases[trimmed]) return aliases[trimmed];
  const needle = normalName(trimmed);
  const match = Object.entries(aliases).find(([source]) => normalName(source) === needle);
  if (match) return match[1];
  const targetMatch = Object.values(aliases).find((target) => normalName(target) === needle);
  if (targetMatch) return targetMatch;
  return trimmed;
}

export function teamLabel(name: string): string {
  return DISPLAY[name] ?? name;
}

export function leagueName(id: string): string {
  return LEAGUES.find((l) => l.id === id)?.name ?? id;
}
