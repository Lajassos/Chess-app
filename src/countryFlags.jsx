import React, { useEffect, useRef, useState } from 'react';

// Declarative SVG flag specs + custom detailed SVGs for 125+ countries
// Formats:
// - ['h', top, mid, bot] (horizontal tricolor)
// - ['h2', top, bot] (horizontal bicolor)
// - ['v', left, mid, right] (vertical tricolor)
// - ['v2', left, right] (vertical bicolor)
// - ['nordic', bg, outer, inner]
// - ['disc', bg, fg, cx] (cx default 12)
// - ['diag', tl, br, stripe, border]
// - custom SVG renderers in CUSTOM_FLAGS

const FLAG_DEFS = {
  // South Asia & Asia-Pacific
  BD: { name: 'Bangladesh', spec: ['disc', '#006A4E', '#F42A41', 10.6] },
  IN: { name: 'India', custom: 'IN' },
  PK: { name: 'Pakistan', custom: 'PK' },
  LK: { name: 'Sri Lanka', custom: 'LK' },
  NP: { name: 'Nepal', custom: 'NP' },
  BT: { name: 'Bhutan', spec: ['h2', '#FFCC33', '#FF4E12'] },
  MV: { name: 'Maldives', custom: 'MV' },
  AF: { name: 'Afghanistan', spec: ['v', '#111111', '#D32011', '#007A36'] },
  JP: { name: 'Japan', spec: ['disc', '#FFFFFF', '#BC002D', 12] },
  KR: { name: 'South Korea', custom: 'KR' },
  CN: { name: 'China', custom: 'CN' },
  TW: { name: 'Taiwan', custom: 'TW' },
  HK: { name: 'Hong Kong', spec: ['disc', '#DE2910', '#FFFFFF', 12] },
  SG: { name: 'Singapore', custom: 'SG' },
  MY: { name: 'Malaysia', custom: 'MY' },
  ID: { name: 'Indonesia', spec: ['h2', '#CE1126', '#FFFFFF'] },
  TH: { name: 'Thailand', custom: 'TH' },
  VN: { name: 'Vietnam', custom: 'VN' },
  PH: { name: 'Philippines', custom: 'PH' },
  MM: { name: 'Myanmar', spec: ['h', '#FECB00', '#34B233', '#EA2839'] },
  KH: { name: 'Cambodia', spec: ['h', '#032EA1', '#E00025', '#032EA1'] },
  LA: { name: 'Laos', spec: ['h', '#CE1126', '#002868', '#CE1126'] },
  MN: { name: 'Mongolia', spec: ['v', '#DA2032', '#0066B3', '#DA2032'] },
  KZ: { name: 'Kazakhstan', spec: ['disc', '#00AFCA', '#FEC50C', 12] },
  UZ: { name: 'Uzbekistan', spec: ['h', '#0099B5', '#FFFFFF', '#1EB53A'] },
  KG: { name: 'Kyrgyzstan', spec: ['disc', '#E8112D', '#FFEF00', 12] },
  TJ: { name: 'Tajikistan', spec: ['h', '#CC0000', '#FFFFFF', '#006600'] },
  TM: { name: 'Turkmenistan', spec: ['v2', '#00843D', '#00843D'] },
  AU: { name: 'Australia', custom: 'AU' },
  NZ: { name: 'New Zealand', custom: 'NZ' },
  FJ: { name: 'Fiji', spec: ['h2', '#68BFE5', '#002868'] },
  PG: { name: 'Papua New Guinea', spec: ['diag', '#111111', '#CE1126', null, null] },

  // Middle East
  SA: { name: 'Saudi Arabia', custom: 'SA' },
  AE: { name: 'United Arab Emirates', custom: 'AE' },
  QA: { name: 'Qatar', custom: 'QA' },
  KW: { name: 'Kuwait', custom: 'KW' },
  BH: { name: 'Bahrain', custom: 'BH' },
  OM: { name: 'Oman', spec: ['h', '#FFFFFF', '#DB161B', '#008000'] },
  JO: { name: 'Jordan', custom: 'JO' },
  LB: { name: 'Lebanon', custom: 'LB' },
  IQ: { name: 'Iraq', spec: ['h', '#CE1126', '#FFFFFF', '#111111'] },
  IR: { name: 'Iran', spec: ['h', '#239F40', '#FFFFFF', '#DA0000'] },
  IL: { name: 'Israel', custom: 'IL' },
  PS: { name: 'Palestine', custom: 'PS' },
  SY: { name: 'Syria', spec: ['h', '#CE1126', '#FFFFFF', '#111111'] },
  YE: { name: 'Yemen', spec: ['h', '#CE1126', '#FFFFFF', '#111111'] },

  // Europe
  GB: { name: 'United Kingdom', custom: 'GB' },
  IE: { name: 'Ireland', spec: ['v', '#169B62', '#FFFFFF', '#FF883E'] },
  FR: { name: 'France', spec: ['v', '#0055A4', '#FFFFFF', '#EF4135'] },
  DE: { name: 'Germany', spec: ['h', '#111111', '#DD0000', '#FFCE00'] },
  IT: { name: 'Italy', spec: ['v', '#009246', '#FFFFFF', '#CE2B37'] },
  ES: { name: 'Spain', custom: 'ES' },
  PT: { name: 'Portugal', custom: 'PT' },
  NL: { name: 'Netherlands', spec: ['h', '#AE1C28', '#FFFFFF', '#21468B'] },
  BE: { name: 'Belgium', spec: ['v', '#111111', '#FAE042', '#ED2939'] },
  LU: { name: 'Luxembourg', spec: ['h', '#EA141D', '#FFFFFF', '#51ADDA'] },
  CH: { name: 'Switzerland', custom: 'CH' },
  AT: { name: 'Austria', spec: ['h', '#ED2939', '#FFFFFF', '#ED2939'] },
  PL: { name: 'Poland', spec: ['h2', '#FFFFFF', '#DC143C'] },
  CZ: { name: 'Czechia', custom: 'CZ' },
  SK: { name: 'Slovakia', spec: ['h', '#FFFFFF', '#0B4EA2', '#EE1C25'] },
  HU: { name: 'Hungary', spec: ['h', '#CE2939', '#FFFFFF', '#477050'] },
  RO: { name: 'Romania', spec: ['v', '#002B7F', '#FCD116', '#CE1126'] },
  BG: { name: 'Bulgaria', spec: ['h', '#FFFFFF', '#00966E', '#D62612'] },
  GR: { name: 'Greece', custom: 'GR' },
  TR: { name: 'Turkey', custom: 'TR' },
  UA: { name: 'Ukraine', spec: ['h2', '#005BBB', '#FFD500'] },
  RU: { name: 'Russia', spec: ['h', '#FFFFFF', '#0039A6', '#D52B1E'] },
  BY: { name: 'Belarus', spec: ['h2', '#C8313E', '#4AA657'] },
  MD: { name: 'Moldova', spec: ['v', '#0046AE', '#FFD200', '#CC092F'] },
  NO: { name: 'Norway', spec: ['nordic', '#BA0C2F', '#FFFFFF', '#00205B'] },
  SE: { name: 'Sweden', spec: ['nordic', '#006AA7', '#FECC02', '#FECC02'] },
  DK: { name: 'Denmark', spec: ['nordic', '#C8102E', '#FFFFFF', '#FFFFFF'] },
  FI: { name: 'Finland', spec: ['nordic', '#FFFFFF', '#003580', '#003580'] },
  IS: { name: 'Iceland', spec: ['nordic', '#02529C', '#FFFFFF', '#DC1E35'] },
  EE: { name: 'Estonia', spec: ['h', '#0072CE', '#111111', '#FFFFFF'] },
  LV: { name: 'Latvia', spec: ['h', '#9E3039', '#FFFFFF', '#9E3039'] },
  LT: { name: 'Lithuania', spec: ['h', '#FDB913', '#006A44', '#C1272D'] },
  HR: { name: 'Croatia', spec: ['h', '#FF0000', '#FFFFFF', '#171796'] },
  RS: { name: 'Serbia', spec: ['h', '#C6363C', '#0C4076', '#FFFFFF'] },
  SI: { name: 'Slovenia', spec: ['h', '#FFFFFF', '#005DA4', '#ED1C24'] },
  BA: { name: 'Bosnia & Herzegovina', custom: 'BA' },
  ME: { name: 'Montenegro', spec: ['disc', '#C40308', '#D4AF37', 12] },
  MK: { name: 'North Macedonia', spec: ['disc', '#D20000', '#FFE600', 12] },
  AL: { name: 'Albania', spec: ['disc', '#E41E20', '#111111', 12] },
  CY: { name: 'Cyprus', spec: ['disc', '#FFFFFF', '#D57800', 12] },
  MT: { name: 'Malta', spec: ['v2', '#FFFFFF', '#CF142B'] },
  GE: { name: 'Georgia', custom: 'GE' },
  AM: { name: 'Armenia', spec: ['h', '#D90012', '#0033A0', '#F2A800'] },
  AZ: { name: 'Azerbaijan', spec: ['h', '#00B5E2', '#EF3340', '#509E2F'] },

  // Americas
  US: { name: 'United States', custom: 'US' },
  CA: { name: 'Canada', custom: 'CA' },
  MX: { name: 'Mexico', spec: ['v', '#006847', '#FFFFFF', '#CE1126'] },
  BR: { name: 'Brazil', custom: 'BR' },
  AR: { name: 'Argentina', custom: 'AR' },
  CL: { name: 'Chile', custom: 'CL' },
  CO: { name: 'Colombia', custom: 'CO' },
  PE: { name: 'Peru', spec: ['v', '#D91023', '#FFFFFF', '#D91023'] },
  VE: { name: 'Venezuela', spec: ['h', '#FCE300', '#0033A0', '#CF142B'] },
  EC: { name: 'Ecuador', custom: 'CO' },
  BO: { name: 'Bolivia', spec: ['h', '#D52B1E', '#F9E300', '#007934'] },
  PY: { name: 'Paraguay', spec: ['h', '#D52B1E', '#FFFFFF', '#0038A8'] },
  UY: { name: 'Uruguay', custom: 'UY' },
  CU: { name: 'Cuba', custom: 'CU' },
  DO: { name: 'Dominican Republic', custom: 'DO' },
  PR: { name: 'Puerto Rico', custom: 'CU' },
  JM: { name: 'Jamaica', custom: 'JM' },
  CR: { name: 'Costa Rica', spec: ['h', '#002B7F', '#CE1126', '#002B7F'] },
  PA: { name: 'Panama', custom: 'PA' },
  GT: { name: 'Guatemala', spec: ['v', '#4997D0', '#FFFFFF', '#4997D0'] },
  HN: { name: 'Honduras', spec: ['h', '#0073CF', '#FFFFFF', '#0073CF'] },
  SV: { name: 'El Salvador', spec: ['h', '#0F47AF', '#FFFFFF', '#0F47AF'] },
  NI: { name: 'Nicaragua', spec: ['h', '#0067C6', '#FFFFFF', '#0067C6'] },

  // Africa
  EG: { name: 'Egypt', spec: ['h', '#CE1126', '#FFFFFF', '#111111'] },
  MA: { name: 'Morocco', custom: 'MA' },
  DZ: { name: 'Algeria', spec: ['v2', '#006233', '#FFFFFF'] },
  TN: { name: 'Tunisia', spec: ['disc', '#E70013', '#FFFFFF', 12] },
  LY: { name: 'Libya', spec: ['h', '#E70013', '#111111', '#239E46'] },
  NG: { name: 'Nigeria', spec: ['v', '#008751', '#FFFFFF', '#008751'] },
  GH: { name: 'Ghana', spec: ['h', '#CF0921', '#FCD20F', '#006B3F'] },
  KE: { name: 'Kenya', spec: ['h', '#111111', '#BB0000', '#006600'] },
  ET: { name: 'Ethiopia', spec: ['h', '#078930', '#FCDD09', '#DA121A'] },
  TZ: { name: 'Tanzania', spec: ['diag', '#1EB53A', '#00A3DD', '#111111', '#FCD116'] },
  UG: { name: 'Uganda', spec: ['h', '#111111', '#FCDC04', '#D90000'] },
  ZA: { name: 'South Africa', custom: 'ZA' },
  CM: { name: 'Cameroon', spec: ['v', '#007A5E', '#CE1126', '#FCD116'] },
  SN: { name: 'Senegal', spec: ['v', '#00853F', '#FDEF42', '#E31B23'] },
  CI: { name: "Côte d'Ivoire", spec: ['v', '#F77F00', '#FFFFFF', '#009E60'] },
  ML: { name: 'Mali', spec: ['v', '#14B53A', '#FCD116', '#CE1126'] },
  BF: { name: 'Burkina Faso', spec: ['h2', '#EF2B2D', '#009E49'] },
  NE: { name: 'Niger', spec: ['h', '#E05206', '#FFFFFF', '#0DB02B'] },
  ZM: { name: 'Zambia', spec: ['v', '#198A00', '#DE2010', '#111111'] },
  ZW: { name: 'Zimbabwe', spec: ['h', '#319208', '#FFD200', '#DE2010'] },
  AO: { name: 'Angola', spec: ['h2', '#CC092F', '#111111'] },
  MZ: { name: 'Mozambique', spec: ['h', '#007168', '#111111', '#FCE100'] },
  MG: { name: 'Madagascar', custom: 'MG' },
  MU: { name: 'Mauritius', spec: ['h', '#EA2839', '#1A206D', '#00A551'] },
  SD: { name: 'Sudan', spec: ['h', '#D21034', '#FFFFFF', '#111111'] },
  RW: { name: 'Rwanda', spec: ['h', '#00A1DE', '#FAD201', '#20603D'] },
  NA: { name: 'Namibia', spec: ['diag', '#003580', '#009543', '#D21034', '#FFFFFF'] },
  BW: { name: 'Botswana', spec: ['h', '#6DA9D2', '#111111', '#6DA9D2'] },
  TD: { name: 'Chad', spec: ['v', '#002664', '#FECB00', '#C60C30'] },
  GN: { name: 'Guinea', spec: ['v', '#CE1126', '#FCD116', '#009460'] },
  SL: { name: 'Sierra Leone', spec: ['h', '#1EB53A', '#FFFFFF', '#0072C6'] },
  LR: { name: 'Liberia', custom: 'US' },
  GA: { name: 'Gabon', spec: ['h', '#009E60', '#FCD116', '#3A75C4'] },
  CG: { name: 'Congo', spec: ['diag', '#009543', '#DC241F', '#FBDE4A', null] },
  CD: { name: 'DR Congo', spec: ['diag', '#007FFF', '#007FFF', '#CE1021', '#F7D618'] },
};

export const FLAG_OPTIONS = Object.entries(FLAG_DEFS)
  .map(([code, def]) => ({ code, name: def.name }))
  .sort((a, b) => a.name.localeCompare(b.name));

// Timezone -> Country Code mapping for instant automatic detection
const TIMEZONE_TO_COUNTRY = {
  'Asia/Dhaka': 'BD', 'Asia/Dacca': 'BD',
  'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN',
  'Asia/Karachi': 'PK', 'Asia/Colombo': 'LK', 'Asia/Kathmandu': 'NP', 'Asia/Katmandu': 'NP',
  'Asia/Thimphu': 'BT', 'Indian/Maldives': 'MV', 'Asia/Kabul': 'AF',
  'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR', 'Asia/Shanghai': 'CN', 'Asia/Chongqing': 'CN',
  'Asia/Urumqi': 'CN', 'Asia/Taipei': 'TW', 'Asia/Hong_Kong': 'HK', 'Asia/Singapore': 'SG',
  'Asia/Kuala_Lumpur': 'MY', 'Asia/Kuching': 'MY', 'Asia/Jakarta': 'ID', 'Asia/Makassar': 'ID',
  'Asia/Jayapura': 'ID', 'Asia/Bangkok': 'TH', 'Asia/Ho_Chi_Minh': 'VN', 'Asia/Saigon': 'VN',
  'Asia/Manila': 'PH', 'Asia/Yangon': 'MM', 'Asia/Rangoon': 'MM', 'Asia/Phnom_Penh': 'KH',
  'Asia/Vientiane': 'LA', 'Asia/Ulaanbaatar': 'MN', 'Asia/Almaty': 'KZ', 'Asia/Tashkent': 'UZ',
  'Asia/Bishkek': 'KG', 'Asia/Dushanbe': 'TJ', 'Asia/Ashgabat': 'TM',
  'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU', 'Australia/Brisbane': 'AU',
  'Australia/Perth': 'AU', 'Australia/Adelaide': 'AU', 'Pacific/Auckland': 'NZ',
  'Pacific/Fiji': 'FJ', 'Pacific/Port_Moresby': 'PG',
  'Asia/Riyadh': 'SA', 'Asia/Dubai': 'AE', 'Asia/Qatar': 'QA', 'Asia/Kuwait': 'KW',
  'Asia/Bahrain': 'BH', 'Asia/Muscat': 'OM', 'Asia/Amman': 'JO', 'Asia/Beirut': 'LB',
  'Asia/Baghdad': 'IQ', 'Asia/Tehran': 'IR', 'Asia/Jerusalem': 'IL', 'Asia/Tel_Aviv': 'IL',
  'Asia/Gaza': 'PS', 'Asia/Hebron': 'PS', 'Asia/Damascus': 'SY', 'Asia/Aden': 'YE',
  'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Europe/Paris': 'FR', 'Europe/Berlin': 'DE',
  'Europe/Rome': 'IT', 'Europe/Madrid': 'ES', 'Europe/Lisbon': 'PT', 'Europe/Amsterdam': 'NL',
  'Europe/Brussels': 'BE', 'Europe/Luxembourg': 'LU', 'Europe/Zurich': 'CH', 'Europe/Vienna': 'AT',
  'Europe/Warsaw': 'PL', 'Europe/Prague': 'CZ', 'Europe/Bratislava': 'SK', 'Europe/Budapest': 'HU',
  'Europe/Bucharest': 'RO', 'Europe/Sofia': 'BG', 'Europe/Athens': 'GR', 'Europe/Istanbul': 'TR',
  'Asia/Istanbul': 'TR', 'Europe/Kiev': 'UA', 'Europe/Kyiv': 'UA', 'Europe/Moscow': 'RU',
  'Europe/Minsk': 'BY', 'Europe/Chisinau': 'MD', 'Europe/Oslo': 'NO', 'Europe/Stockholm': 'SE',
  'Europe/Copenhagen': 'DK', 'Europe/Helsinki': 'FI', 'Atlantic/Reykjavik': 'IS',
  'Europe/Tallinn': 'EE', 'Europe/Riga': 'LV', 'Europe/Vilnius': 'LT', 'Europe/Zagreb': 'HR',
  'Europe/Belgrade': 'RS', 'Europe/Ljubljana': 'SI', 'Europe/Sarajevo': 'BA', 'Europe/Podgorica': 'ME',
  'Europe/Skopje': 'MK', 'Europe/Tirane': 'AL', 'Asia/Nicosia': 'CY', 'Europe/Malta': 'MT',
  'Asia/Tbilisi': 'GE', 'Asia/Yerevan': 'AM', 'Asia/Baku': 'AZ',
  'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US',
  'America/Phoenix': 'US', 'America/Anchorage': 'US', 'Pacific/Honolulu': 'US',
  'America/Toronto': 'CA', 'America/Vancouver': 'CA', 'America/Edmonton': 'CA', 'America/Winnipeg': 'CA',
  'America/Halifax': 'CA', 'America/Mexico_City': 'MX', 'America/Cancun': 'MX', 'America/Tijuana': 'MX',
  'America/Sao_Paulo': 'BR', 'America/Manaus': 'BR', 'America/Fortaleza': 'BR',
  'America/Argentina/Buenos_Aires': 'AR', 'America/Buenos_Aires': 'AR', 'America/Santiago': 'CL',
  'America/Bogota': 'CO', 'America/Lima': 'PE', 'America/Caracas': 'VE', 'America/Guayaquil': 'EC',
  'America/La_Paz': 'BO', 'America/Asuncion': 'PY', 'America/Montevideo': 'UY', 'America/Havana': 'CU',
  'America/Santo_Domingo': 'DO', 'America/Puerto_Rico': 'PR', 'America/Jamaica': 'JM',
  'America/Costa_Rica': 'CR', 'America/Panama': 'PA', 'America/Guatemala': 'GT',
  'America/Tegucigalpa': 'HN', 'America/El_Salvador': 'SV', 'America/Managua': 'NI',
  'Africa/Cairo': 'EG', 'Africa/Casablanca': 'MA', 'Africa/Algiers': 'DZ', 'Africa/Tunis': 'TN',
  'Africa/Tripoli': 'LY', 'Africa/Lagos': 'NG', 'Africa/Accra': 'GH', 'Africa/Nairobi': 'KE',
  'Africa/Addis_Ababa': 'ET', 'Africa/Dar_es_Salaam': 'TZ', 'Africa/Kampala': 'UG',
  'Africa/Johannesburg': 'ZA', 'Africa/Douala': 'CM', 'Africa/Dakar': 'SN', 'Africa/Abidjan': 'CI',
  'Africa/Bamako': 'ML', 'Africa/Ouagadougou': 'BF', 'Africa/Niamey': 'NE', 'Africa/Lusaka': 'ZM',
  'Africa/Harare': 'ZW', 'Africa/Luanda': 'AO', 'Africa/Maputo': 'MZ', 'Indian/Antananarivo': 'MG',
  'Indian/Mauritius': 'MU', 'Africa/Khartoum': 'SD', 'Africa/Kigali': 'RW', 'Africa/Windhoek': 'NA',
  'Africa/Gaborone': 'BW', 'Africa/Ndjamena': 'TD', 'Africa/Conakry': 'GN', 'Africa/Freetown': 'SL',
  'Africa/Monrovia': 'LR', 'Africa/Libreville': 'GA', 'Africa/Brazzaville': 'CG', 'Africa/Kinshasa': 'CD',
};

const LANG_TO_COUNTRY = {
  bn: 'BD', hi: 'IN', ur: 'PK', si: 'LK', ne: 'NP', ja: 'JP', ko: 'KR', zh: 'CN',
  th: 'TH', vi: 'VN', id: 'ID', ms: 'MY', tl: 'PH', fil: 'PH', tr: 'TR', uk: 'UA',
  ru: 'RU', pl: 'PL', de: 'DE', fr: 'FR', es: 'ES', it: 'IT', pt: 'PT', nl: 'NL',
  sv: 'SE', nb: 'NO', nn: 'NO', no: 'NO', da: 'DK', fi: 'FI', el: 'GR', cs: 'CZ',
  hu: 'HU', ro: 'RO', bg: 'BG', hr: 'HR', sr: 'RS', sk: 'SK', sl: 'SI', he: 'IL',
  ar: 'SA', fa: 'IR', sw: 'KE', am: 'ET', ka: 'GE', hy: 'AM', az: 'AZ', kk: 'KZ',
};

export function detectPlayerCountrySync() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_TO_COUNTRY[tz]) return TIMEZONE_TO_COUNTRY[tz];
  } catch {}
  try {
    const langs = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : [navigator.language].filter(Boolean);
    for (const l of langs) {
      const parts = String(l).split(/[-_]/);
      if (parts.length >= 2) {
        const reg = parts[1].toUpperCase();
        if (FLAG_DEFS[reg]) return reg;
      }
      const base = parts[0].toLowerCase();
      if (LANG_TO_COUNTRY[base]) return LANG_TO_COUNTRY[base];
    }
  } catch {}
  return 'US';
}

export async function detectPlayerCountryLive() {
  const endpoints = [
    async () => {
      const r = await fetch('https://api.country.is/', { signal: AbortSignal.timeout(3500) });
      if (!r.ok) return null;
      const d = await r.json();
      return d?.country?.toUpperCase() || null;
    },
    async () => {
      const r = await fetch('https://ipapi.co/country/', { signal: AbortSignal.timeout(3500) });
      if (!r.ok) return null;
      const t = (await r.text()).trim().toUpperCase();
      return /^[A-Z]{2}$/.test(t) ? t : null;
    },
  ];
  for (const fn of endpoints) {
    try {
      const code = await fn();
      if (code && FLAG_DEFS[code]) return code;
    } catch {}
  }
  return null;
}

function renderCustomFlag(c) {
  switch (c) {
    case 'US':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#B22234" />
          <path d="M0 2.3H24M0 4.8H24M0 7.3H24M0 9.8H24M0 12.3H24M0 14.8H24" stroke="#FFFFFF" strokeWidth="1.2" />
          <rect width="10.5" height="8.5" fill="#3C3B6E" />
          <circle cx="2.5" cy="2.2" r="0.6" fill="#FFFFFF" />
          <circle cx="5.2" cy="2.2" r="0.6" fill="#FFFFFF" />
          <circle cx="7.9" cy="2.2" r="0.6" fill="#FFFFFF" />
          <circle cx="3.8" cy="4.2" r="0.6" fill="#FFFFFF" />
          <circle cx="6.6" cy="4.2" r="0.6" fill="#FFFFFF" />
          <circle cx="2.5" cy="6.2" r="0.6" fill="#FFFFFF" />
          <circle cx="5.2" cy="6.2" r="0.6" fill="#FFFFFF" />
          <circle cx="7.9" cy="6.2" r="0.6" fill="#FFFFFF" />
        </svg>
      );
    case 'GB':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#012169" />
          <path d="M0 0L24 16M24 0L0 16" stroke="#FFFFFF" strokeWidth="2.8" />
          <path d="M0 0L24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.4" />
          <path d="M12 0V16M0 8H24" stroke="#FFFFFF" strokeWidth="4.4" />
          <path d="M12 0V16M0 8H24" stroke="#C8102E" strokeWidth="2.4" />
        </svg>
      );
    case 'CA':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="6" height="16" fill="#D80621" />
          <rect x="6" width="12" height="16" fill="#FFFFFF" />
          <rect x="18" width="6" height="16" fill="#D80621" />
          <path d="M12 3.2L13 6L15.4 5.4L14.3 7.8L15.8 8.9L12.6 9.6L12.4 12.6H11.6L11.4 9.6L8.2 8.9L9.7 7.8L8.6 5.4L11 6Z" fill="#D80621" />
        </svg>
      );
    case 'IN':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="5.34" fill="#FF9933" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <rect y="10.66" width="24" height="5.34" fill="#138808" />
          <circle cx="12" cy="8" r="1.9" stroke="#000080" strokeWidth="0.7" fill="none" />
        </svg>
      );
    case 'PK':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="6" height="16" fill="#FFFFFF" />
          <rect x="6" width="18" height="16" fill="#01411C" />
          <circle cx="15" cy="8" r="4" fill="#FFFFFF" />
          <circle cx="16.2" cy="7.4" r="3.4" fill="#01411C" />
        </svg>
      );
    case 'LK':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#FFBE29" />
          <rect x="1.5" y="1.5" width="3.5" height="13" fill="#00534E" />
          <rect x="5" y="1.5" width="3.5" height="13" fill="#EB7400" />
          <rect x="9.5" y="1.5" width="13" height="13" fill="#8D153A" />
        </svg>
      );
    case 'NP':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#003893" />
          <polygon points="3,1 17,8 9,8 19,15 3,15" fill="#DC143C" stroke="#FFFFFF" strokeWidth="1" />
        </svg>
      );
    case 'MV':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#D21034" />
          <rect x="3.5" y="3" width="17" height="10" fill="#007E3A" />
          <circle cx="12.5" cy="8" r="3" fill="#FFFFFF" />
          <circle cx="13.7" cy="8" r="2.7" fill="#007E3A" />
        </svg>
      );
    case 'KR':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#FFFFFF" />
          <circle cx="12" cy="8" r="3.8" fill="#CD2E3A" />
          <path d="M8.2 8A3.8 3.8 0 0 0 15.8 8A1.9 1.9 0 0 0 12 8A1.9 1.9 0 0 1 8.2 8Z" fill="#0047A0" />
          <path d="M4 3.5L6.5 2M17.5 2L20 3.5M4 12.5L6.5 14M17.5 14L20 12.5" stroke="#111111" strokeWidth="1.2" />
        </svg>
      );
    case 'CN':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#DE2910" />
          <circle cx="5.2" cy="4.8" r="2" fill="#FFDE00" />
          <circle cx="8.8" cy="2.6" r="0.6" fill="#FFDE00" />
          <circle cx="9.8" cy="4.2" r="0.6" fill="#FFDE00" />
          <circle cx="9.5" cy="6.1" r="0.6" fill="#FFDE00" />
          <circle cx="8.1" cy="7.4" r="0.6" fill="#FFDE00" />
        </svg>
      );
    case 'TW':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#FE0000" />
          <rect width="12" height="8" fill="#000095" />
          <circle cx="6" cy="4" r="2.2" fill="#FFFFFF" />
        </svg>
      );
    case 'SG':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="8" fill="#EF3340" />
          <rect y="8" width="24" height="8" fill="#FFFFFF" />
          <circle cx="5.5" cy="4" r="2.4" fill="#FFFFFF" />
          <circle cx="6.5" cy="4" r="2" fill="#EF3340" />
        </svg>
      );
    case 'MY':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#CC0001" />
          <path d="M0 2.3H24M0 4.8H24M0 7.3H24M0 9.8H24M0 12.3H24M0 14.8H24" stroke="#FFFFFF" strokeWidth="1.2" />
          <rect width="11.5" height="8.5" fill="#010066" />
          <circle cx="5.2" cy="4.2" r="2.3" fill="#FFCC00" />
          <circle cx="6.1" cy="4.2" r="1.9" fill="#010066" />
        </svg>
      );
    case 'TH':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#A51931" />
          <rect y="2.6" width="24" height="10.8" fill="#F4F5F8" />
          <rect y="5.2" width="24" height="5.6" fill="#2D2A4A" />
        </svg>
      );
    case 'VN':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#DA251D" />
          <polygon points="12,3.5 13.3,7 17,7 14,9.2 15.1,12.7 12,10.5 8.9,12.7 10,9.2 7,7 10.7,7" fill="#FFFF00" />
        </svg>
      );
    case 'PH':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="8" fill="#0038A8" />
          <rect y="8" width="24" height="8" fill="#CE1126" />
          <polygon points="0,0 11,8 0,16" fill="#FFFFFF" />
          <circle cx="4.2" cy="8" r="1.8" fill="#FCD116" />
        </svg>
      );
    case 'AU':
    case 'NZ':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#00008B" />
          <rect width="11" height="8" fill="#012169" />
          <path d="M0 0L11 8M11 0L0 8" stroke="#FFFFFF" strokeWidth="1.4" />
          <path d="M5.5 0V8M0 4H11" stroke="#FFFFFF" strokeWidth="2.2" />
          <path d="M5.5 0V8M0 4H11" stroke="#C8102E" strokeWidth="1.1" />
          <circle cx="17.5" cy="4.2" r="0.8" fill={c === 'NZ' ? '#C8102E' : '#FFFFFF'} />
          <circle cx="20.5" cy="7" r="0.8" fill={c === 'NZ' ? '#C8102E' : '#FFFFFF'} />
          <circle cx="15.5" cy="7.5" r="0.8" fill={c === 'NZ' ? '#C8102E' : '#FFFFFF'} />
          <circle cx="18" cy="12" r="0.9" fill={c === 'NZ' ? '#C8102E' : '#FFFFFF'} />
        </svg>
      );
    case 'SA':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#006C35" />
          <path d="M6 6.5H18M7 10.5H17" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'AE':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect x="6" width="18" height="5.34" fill="#00732F" />
          <rect x="6" y="5.33" width="18" height="5.34" fill="#FFFFFF" />
          <rect x="6" y="10.66" width="18" height="5.34" fill="#111111" />
          <rect width="6" height="16" fill="#FF0000" />
        </svg>
      );
    case 'QA':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#8D1B3D" />
          <polygon points="0,0 7,0 9,1.6 7,3.2 9,4.8 7,6.4 9,8 7,9.6 9,11.2 7,12.8 9,14.4 7,16 0,16" fill="#FFFFFF" />
        </svg>
      );
    case 'KW':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="5.34" fill="#007A3D" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <rect y="10.66" width="24" height="5.34" fill="#CE1126" />
          <polygon points="0,0 7,5.33 7,10.66 0,16" fill="#111111" />
        </svg>
      );
    case 'BH':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#CE1126" />
          <polygon points="0,0 7,0 9.5,2 7,4 9.5,6 7,8 9.5,10 7,12 9.5,14 7,16 0,16" fill="#FFFFFF" />
        </svg>
      );
    case 'JO':
    case 'PS':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="5.34" fill="#111111" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <rect y="10.66" width="24" height="5.34" fill="#007A3D" />
          <polygon points="0,0 11,8 0,16" fill="#CE1126" />
        </svg>
      );
    case 'LB':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="4" fill="#ED1C24" />
          <rect y="4" width="24" height="8" fill="#FFFFFF" />
          <rect y="12" width="24" height="4" fill="#ED1C24" />
          <polygon points="12,5 15,10.5 9,10.5" fill="#00A651" />
        </svg>
      );
    case 'IL':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#FFFFFF" />
          <rect y="2" width="24" height="2.2" fill="#0038B8" />
          <rect y="11.8" width="24" height="2.2" fill="#0038B8" />
          <polygon points="12,5.2 14.4,9.4 9.6,9.4" stroke="#0038B8" strokeWidth="0.9" fill="none" />
          <polygon points="12,10.8 14.4,6.6 9.6,6.6" stroke="#0038B8" strokeWidth="0.9" fill="none" />
        </svg>
      );
    case 'ES':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="4" fill="#AA151B" />
          <rect y="4" width="24" height="8" fill="#F1BF00" />
          <rect y="12" width="24" height="4" fill="#AA151B" />
          <rect x="5" y="6" width="3" height="4" rx="0.5" fill="#AA151B" />
        </svg>
      );
    case 'PT':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="9.5" height="16" fill="#006600" />
          <rect x="9.5" width="14.5" height="16" fill="#FF0000" />
          <circle cx="9.5" cy="8" r="2.8" fill="#FFCC00" />
        </svg>
      );
    case 'CH':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#D52B1E" />
          <rect x="10.2" y="3.5" width="3.6" height="9" fill="#FFFFFF" />
          <rect x="7.5" y="6.2" width="9" height="3.6" fill="#FFFFFF" />
        </svg>
      );
    case 'CZ':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="8" fill="#FFFFFF" />
          <rect y="8" width="24" height="8" fill="#D7141A" />
          <polygon points="0,0 11,8 0,16" fill="#11457E" />
        </svg>
      );
    case 'GR':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#0D5EAF" />
          <path d="M0 3.2H24M0 6.8H24M0 10.4H24M0 14H24" stroke="#FFFFFF" strokeWidth="1.6" />
          <rect width="9" height="8.5" fill="#0D5EAF" />
          <path d="M4.5 0V8.5M0 4.25H9" stroke="#FFFFFF" strokeWidth="1.8" />
        </svg>
      );
    case 'TR':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#E30A17" />
          <circle cx="9.5" cy="8" r="3.8" fill="#FFFFFF" />
          <circle cx="10.7" cy="8" r="3" fill="#E30A17" />
          <circle cx="14.2" cy="8" r="1.1" fill="#FFFFFF" />
        </svg>
      );
    case 'BA':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#002395" />
          <polygon points="6,0 18,0 18,16" fill="#FECB00" />
        </svg>
      );
    case 'GE':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#FFFFFF" />
          <path d="M12 0V16M0 8H24" stroke="#FF0000" strokeWidth="3.2" />
          <path d="M5 3V5M4 4H6M19 3V5M18 4H20M5 11V13M4 12H6M19 11V13M18 12H20" stroke="#FF0000" strokeWidth="1.2" />
        </svg>
      );
    case 'BR':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#009C3B" />
          <polygon points="12,2 21,8 12,14 3,8" fill="#FFDF00" />
          <circle cx="12" cy="8" r="3" fill="#002776" />
        </svg>
      );
    case 'AR':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="5.34" fill="#74ACDF" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <rect y="10.66" width="24" height="5.34" fill="#74ACDF" />
          <circle cx="12" cy="8" r="1.7" fill="#F6B40E" />
        </svg>
      );
    case 'CL':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="8" fill="#FFFFFF" />
          <rect y="8" width="24" height="8" fill="#D52B1E" />
          <rect width="8.5" height="8" fill="#0039A6" />
          <circle cx="4.25" cy="4" r="1.5" fill="#FFFFFF" />
        </svg>
      );
    case 'CO':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="8" fill="#FCD116" />
          <rect y="8" width="24" height="4" fill="#003893" />
          <rect y="12" width="24" height="4" fill="#CE1126" />
        </svg>
      );
    case 'UY':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#FFFFFF" />
          <path d="M0 2.6H24M0 6H24M0 9.4H24M0 12.8H24" stroke="#0038A8" strokeWidth="1.6" />
          <rect width="9" height="8" fill="#FFFFFF" />
          <circle cx="4.5" cy="4" r="2" fill="#FCD116" />
        </svg>
      );
    case 'CU':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#002A8F" />
          <rect y="3.2" width="24" height="3.2" fill="#FFFFFF" />
          <rect y="9.6" width="24" height="3.2" fill="#FFFFFF" />
          <polygon points="0,0 11,8 0,16" fill="#CF142B" />
        </svg>
      );
    case 'DO':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="10.5" height="6.5" fill="#002D62" />
          <rect x="13.5" width="10.5" height="6.5" fill="#CE1126" />
          <rect y="9.5" width="10.5" height="6.5" fill="#CE1126" />
          <rect x="13.5" y="9.5" width="10.5" height="6.5" fill="#002D62" />
          <path d="M12 0V16M0 8H24" stroke="#FFFFFF" strokeWidth="3" />
        </svg>
      );
    case 'JM':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#009B3A" />
          <polygon points="0,1 10,8 0,15" fill="#111111" />
          <polygon points="24,1 14,8 24,15" fill="#111111" />
          <path d="M0 0L24 16M24 0L0 16" stroke="#FED100" strokeWidth="2.2" />
        </svg>
      );
    case 'PA':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="12" height="8" fill="#FFFFFF" />
          <rect x="12" width="12" height="8" fill="#D21034" />
          <rect y="8" width="12" height="8" fill="#005293" />
          <rect x="12" y="8" width="12" height="8" fill="#FFFFFF" />
        </svg>
      );
    case 'MA':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="16" fill="#C1272D" />
          <polygon points="12,4.5 13.8,10.5 8.8,6.8 15.2,6.8 10.2,10.5" stroke="#006233" strokeWidth="1" fill="none" />
        </svg>
      );
    case 'ZA':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="24" height="8" fill="#E03C31" />
          <rect y="8" width="24" height="8" fill="#001489" />
          <path d="M0 0L10 8L0 16M10 8H24" stroke="#FFFFFF" strokeWidth="4.6" fill="none" />
          <path d="M0 0L10 8L0 16M10 8H24" stroke="#007749" strokeWidth="3" fill="none" />
          <polygon points="0,2.4 7,8 0,13.6" fill="#111111" stroke="#FFB81C" strokeWidth="0.9" />
        </svg>
      );
    case 'MG':
      return (
        <svg viewBox="0 0 24 16" className="w-full h-full">
          <rect width="8" height="16" fill="#FFFFFF" />
          <rect x="8" width="16" height="8" fill="#FC3D32" />
          <rect x="8" y="8" width="16" height="8" fill="#007E3A" />
        </svg>
      );
    default:
      return null;
  }
}

function renderSpecFlag(spec) {
  const [kind, a, b, c, d] = spec;
  if (kind === 'h') {
    return (
      <svg viewBox="0 0 24 16" className="w-full h-full">
        <rect width="24" height="5.34" fill={a} />
        <rect y="5.33" width="24" height="5.34" fill={b} />
        <rect y="10.66" width="24" height="5.34" fill={c} />
      </svg>
    );
  }
  if (kind === 'h2') {
    return (
      <svg viewBox="0 0 24 16" className="w-full h-full">
        <rect width="24" height="8" fill={a} />
        <rect y="8" width="24" height="8" fill={b} />
      </svg>
    );
  }
  if (kind === 'v') {
    return (
      <svg viewBox="0 0 24 16" className="w-full h-full">
        <rect width="8" height="16" fill={a} />
        <rect x="8" width="8" height="16" fill={b} />
        <rect x="16" width="8" height="16" fill={c} />
      </svg>
    );
  }
  if (kind === 'v2') {
    return (
      <svg viewBox="0 0 24 16" className="w-full h-full">
        <rect width="12" height="16" fill={a} />
        <rect x="12" width="12" height="16" fill={b} />
      </svg>
    );
  }
  if (kind === 'nordic') {
    return (
      <svg viewBox="0 0 24 16" className="w-full h-full">
        <rect width="24" height="16" fill={a} />
        <path d="M8.5 0V16M0 8H24" stroke={b} strokeWidth="4" />
        <path d="M8.5 0V16M0 8H24" stroke={c} strokeWidth="2" />
      </svg>
    );
  }
  if (kind === 'disc') {
    return (
      <svg viewBox="0 0 24 16" className="w-full h-full">
        <rect width="24" height="16" fill={a} />
        <circle cx={c || 12} cy="8" r="4.4" fill={b} />
      </svg>
    );
  }
  if (kind === 'diag') {
    return (
      <svg viewBox="0 0 24 16" className="w-full h-full">
        <polygon points="0,0 24,0 0,16" fill={a} />
        <polygon points="24,0 24,16 0,16" fill={b} />
        {d && <path d="M0 16L24 0" stroke={d} strokeWidth="4.4" />}
        {c && <path d="M0 16L24 0" stroke={c} strokeWidth="2.6" />}
      </svg>
    );
  }
  return null;
}

function getStoredPlayerFlag() {
  try {
    const raw = localStorage.getItem('chess_settings_v5');
    const s = raw ? JSON.parse(raw) : null;
    if (s?.playerFlag) return String(s.playerFlag).toUpperCase();
  } catch {}
  return detectPlayerCountrySync();
}

export function CountryFlag({ code, className = 'w-[18px] h-[13px]' }) {
  const propCode = (code || '').toUpperCase();
  const [overrideCode, setOverrideCode] = useState(null);
  const [isPlayerInteractive, setIsPlayerInteractive] = useState(false);
  const spanRef = useRef(null);

  useEffect(() => {
    setOverrideCode(null);
  }, [propCode]);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;
    const inButton = Boolean(el.closest('button'));
    const curFlag = getStoredPlayerFlag();
    const effective = (overrideCode || propCode || '').toUpperCase();
    setIsPlayerInteractive(!inButton && effective === curFlag);
  }, [propCode, overrideCode]);

  useEffect(() => {
    const onFlagChanged = (e) => {
      const el = spanRef.current;
      if (!el || el.closest('button')) return;
      const { prevCode, newCode } = e.detail || {};
      if (!newCode) return;
      const active = (overrideCode || propCode || '').toUpperCase();
      if (active === String(prevCode || '').toUpperCase() || isPlayerInteractive) {
        setOverrideCode(String(newCode).toUpperCase());
        setIsPlayerInteractive(true);
      }
    };
    window.addEventListener('veritas-flag-changed', onFlagChanged);
    return () => window.removeEventListener('veritas-flag-changed', onFlagChanged);
  }, [propCode, overrideCode, isPlayerInteractive]);

  const c = (overrideCode || propCode || '').toUpperCase();
  if (!c) return null;
  const def = FLAG_DEFS[c];
  const inner = def?.custom
    ? renderCustomFlag(def.custom)
    : def?.spec
    ? renderSpecFlag(def.spec)
    : (
      <svg viewBox="0 0 24 16" className="w-full h-full">
        <rect width="24" height="16" fill="#243452" />
        <circle cx="12" cy="8" r="4.5" stroke="#FFFFFF" strokeWidth="1.2" fill="none" />
        <path d="M7.5 8H16.5M12 3.5V12.5" stroke="#FFFFFF" strokeWidth="1" />
      </svg>
    );

  const handleClick = (e) => {
    if (!isPlayerInteractive) return;
    e.stopPropagation();
    window.dispatchEvent(new CustomEvent('veritas-open-flag-picker'));
  };

  return (
    <span
      ref={spanRef}
      onClick={handleClick}
      role={isPlayerInteractive ? 'button' : undefined}
      tabIndex={isPlayerInteractive ? 0 : undefined}
      onKeyDown={
        isPlayerInteractive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent('veritas-open-flag-picker'));
              }
            }
          : undefined
      }
      title={isPlayerInteractive ? `${def?.name || c} (Click to change)` : (def?.name || c)}
      aria-label={isPlayerInteractive ? `Change country flag (${def?.name || c})` : (def?.name || c)}
      className={`inline-flex overflow-hidden rounded-[2px] border border-white/20 shrink-0 align-middle ${
        isPlayerInteractive ? 'cursor-pointer hover:ring-1 hover:ring-white/60 active:scale-95 transition' : ''
      } ${className}`}
    >
      {inner}
    </span>
  );
}
