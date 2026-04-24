/**
 * Precise capital city coordinates for every country, keyed by ISO 3166-1 alpha-2 code.
 * The world-countries package only provides country geographic centers (latlng),
 * not the capital city location. This lookup provides the actual capital city lat/lng.
 * Falls back to the country centroid for territories not listed here.
 */
const CAPITAL_COORDS: Record<string, [number, number]> = {
  // Africa
  DZ: [36.7372, 3.0869],    // Algiers
  AO: [-8.836, 13.2343],    // Luanda
  BJ: [6.3654, 2.4183],     // Porto-Novo
  BW: [-24.6464, 25.9086],  // Gaborone
  BF: [12.3569, -1.5352],   // Ouagadougou
  BI: [-3.3818, 29.3622],   // Gitega
  CM: [3.8667, 11.5167],    // Yaoundé
  CV: [14.9177, -23.5092],  // Praia
  CF: [4.3612, 18.5550],    // Bangui
  TD: [12.1092, 15.0444],   // N'Djamena
  KM: [-11.7022, 43.2551],  // Moroni
  CG: [-4.2634, 15.2429],   // Brazzaville
  CD: [-4.3272, 15.3277],   // Kinshasa
  CI: [6.8276, -5.2893],    // Yamoussoukro
  DJ: [11.5806, 43.1451],   // Djibouti
  EG: [30.0444, 31.2357],   // Cairo
  GQ: [3.7523, 8.7742],     // Malabo
  ER: [15.3381, 38.9316],   // Asmara
  ET: [9.0069, 38.7525],    // Addis Ababa
  GA: [0.3924, 9.4536],     // Libreville
  GM: [13.4531, -16.5790],  // Banjul
  GH: [5.5518, -0.2169],    // Accra
  GN: [9.5370, -13.6773],   // Conakry
  GW: [11.8636, -15.5977],  // Bissau
  KE: [-1.2921, 36.8219],   // Nairobi
  LS: [-29.3142, 27.4833],  // Maseru
  LR: [6.2907, -10.7605],   // Monrovia
  LY: [32.8872, 13.1913],   // Tripoli
  MG: [-18.9100, 47.5362],  // Antananarivo
  MW: [-13.9669, 33.7873],  // Lilongwe
  ML: [12.6392, -8.0029],   // Bamako
  MR: [18.0735, -15.9582],  // Nouakchott
  MU: [-20.1654, 57.4896],  // Port Louis
  YT: [-12.7806, 45.2278],  // Mamoudzou
  MA: [34.0209, -6.8416],   // Rabat
  MZ: [-25.9654, 32.5892],  // Maputo
  NA: [-22.5609, 17.0658],  // Windhoek
  NE: [13.5137, 2.1098],    // Niamey
  NG: [9.0765, 7.3986],     // Abuja
  RE: [-20.8823, 55.4504],  // Saint-Denis
  RW: [-1.9706, 30.1044],   // Kigali
  SH: [-15.9251, -5.7179],  // Jamestown
  ST: [0.3365, 6.7273],     // São Tomé
  SN: [14.7167, -17.4677],  // Dakar
  SC: [-4.6236, 55.4522],   // Victoria
  SL: [8.4875, -13.2340],   // Freetown
  SO: [2.0469, 45.3182],    // Mogadishu
  ZA: [-25.7448, 28.1876],  // Pretoria (administrative)
  SS: [4.8594, 31.5713],    // Juba
  SD: [15.5007, 32.5599],   // Khartoum
  SR: [5.8664, -55.1668],   // Paramaribo
  SZ: [-26.3186, 31.1410],  // Mbabane
  TZ: [-6.1722, 35.7395],   // Dodoma
  TG: [6.1375, 1.2123],     // Lomé
  TN: [36.8190, 10.1658],   // Tunis
  UG: [0.3163, 32.5822],    // Kampala
  ZM: [-15.3875, 28.3228],  // Lusaka
  ZW: [-17.8252, 31.0335],  // Harare

  // Americas
  AG: [17.1175, -61.8456],  // Saint John's
  AR: [-34.6132, -58.3772], // Buenos Aires
  BS: [25.0480, -77.3553],  // Nassau
  BB: [13.0975, -59.6167],  // Bridgetown
  BZ: [17.2514, -88.7590],  // Belmopan
  BO: [-16.5000, -68.1500], // Sucre / La Paz (seat of govt)
  BR: [-15.7801, -47.9292], // Brasília
  CA: [45.4215, -75.6972],  // Ottawa
  CL: [-33.4489, -70.6693], // Santiago
  CO: [4.7110, -74.0721],   // Bogotá
  CR: [9.9281, -84.0907],   // San José
  CU: [23.1136, -82.3666],  // Havana
  DM: [15.3017, -61.3881],  // Roseau
  DO: [18.4861, -69.9312],  // Santo Domingo
  EC: [-0.2295, -78.5243],  // Quito
  SV: [13.6929, -89.2182],  // San Salvador
  GD: [12.0564, -61.7485],  // St. George's
  GT: [14.6349, -90.5069],  // Guatemala City
  GY: [6.8013, -58.1551],   // Georgetown
  HT: [18.5944, -72.3074],  // Port-au-Prince
  HN: [14.0818, -87.2068],  // Tegucigalpa
  JM: [17.9970, -76.7932],  // Kingston
  MX: [19.4326, -99.1332],  // Mexico City
  NI: [12.1364, -86.2514],  // Managua
  PA: [8.9943, -79.5188],   // Panama City
  PY: [-25.2867, -57.6470], // Asunción
  PE: [-12.0432, -77.0282], // Lima
  KN: [17.2948, -62.7246],  // Basseterre
  LC: [14.0101, -60.9875],  // Castries
  VC: [13.1600, -61.2248],  // Kingstown
  TT: [10.6549, -61.5019],  // Port of Spain
  US: [38.8951, -77.0364],  // Washington D.C.
  UY: [-34.9011, -56.1645], // Montevideo
  VE: [10.4806, -66.9036],  // Caracas

  // Asia
  AF: [34.5253, 69.1783],   // Kabul
  AM: [40.1872, 44.5152],   // Yerevan
  AZ: [40.4093, 49.8671],   // Baku
  BH: [26.2154, 50.5832],   // Manama
  BD: [23.7104, 90.4074],   // Dhaka
  BT: [27.4728, 89.6393],   // Thimphu
  BN: [4.9400, 114.9480],   // Bandar Seri Begawan
  KH: [11.5564, 104.9282],  // Phnom Penh
  CN: [39.9042, 116.4074],  // Beijing
  CY: [35.1676, 33.3736],   // Nicosia
  GE: [41.7151, 44.8271],   // Tbilisi
  IN: [28.6139, 77.2090],   // New Delhi
  ID: [-6.2088, 106.8456],  // Jakarta
  IR: [35.6892, 51.3890],   // Tehran
  IQ: [33.3152, 44.3661],   // Baghdad
  IL: [31.7683, 35.2137],   // Jerusalem
  JP: [35.6762, 139.6503],  // Tokyo
  JO: [31.9539, 35.9106],   // Amman
  KZ: [51.1801, 71.4460],   // Astana (Nur-Sultan)
  KW: [29.3697, 47.9783],   // Kuwait City
  KG: [42.8746, 74.5698],   // Bishkek
  LA: [17.9757, 102.6331],  // Vientiane
  LB: [33.8938, 35.5018],   // Beirut
  MY: [3.1390, 101.6869],   // Kuala Lumpur
  MV: [4.1755, 73.5093],    // Malé
  MN: [47.8864, 106.9057],  // Ulaanbaatar
  MM: [19.7633, 96.0785],   // Naypyidaw
  NP: [27.7172, 85.3240],   // Kathmandu
  KP: [39.0299, 125.7533],  // Pyongyang
  OM: [23.5880, 58.3829],   // Muscat
  PK: [33.7215, 73.0433],   // Islamabad
  PS: [31.9038, 35.2034],   // Ramallah
  PH: [14.5995, 120.9842],  // Manila
  QA: [25.2854, 51.5310],   // Doha
  SA: [24.6877, 46.7219],   // Riyadh
  SG: [1.3521, 103.8198],   // Singapore
  KR: [37.5519, 126.9918],  // Seoul
  LK: [6.9108, 79.8878],    // Sri Jayawardenepura Kotte
  SY: [33.5102, 36.2913],   // Damascus
  TW: [25.0330, 121.5654],  // Taipei
  TJ: [38.5598, 68.7737],   // Dushanbe
  TH: [13.7563, 100.5018],  // Bangkok
  TL: [-8.5568, 125.5788],  // Dili
  TM: [37.9601, 58.3261],   // Ashgabat
  AE: [24.4539, 54.3773],   // Abu Dhabi
  UZ: [41.2995, 69.2401],   // Tashkent
  VN: [21.0278, 105.8342],  // Hanoi
  YE: [15.3694, 44.1910],   // Sana'a

  // Europe
  AL: [41.3275, 19.8187],   // Tirana
  AD: [42.5063, 1.5218],    // Andorra la Vella
  AT: [48.2082, 16.3738],   // Vienna
  BY: [53.9045, 27.5615],   // Minsk
  BE: [50.8503, 4.3517],    // Brussels
  BA: [43.8519, 18.3866],   // Sarajevo
  BG: [42.6977, 23.3219],   // Sofia
  HR: [45.8150, 15.9819],   // Zagreb
  CZ: [50.0755, 14.4378],   // Prague
  DK: [55.6761, 12.5683],   // Copenhagen
  EE: [59.4370, 24.7536],   // Tallinn
  FI: [60.1699, 24.9384],   // Helsinki
  FR: [48.8566, 2.3522],    // Paris
  DE: [52.5200, 13.4050],   // Berlin
  GR: [37.9838, 23.7275],   // Athens
  HU: [47.4979, 19.0402],   // Budapest
  IS: [64.1355, -21.8954],  // Reykjavík
  IE: [53.3498, -6.2603],   // Dublin
  IT: [41.9028, 12.4964],   // Rome
  XK: [42.6629, 21.1655],   // Pristina
  LV: [56.9496, 24.1052],   // Riga
  LI: [47.1410, 9.5209],    // Vaduz
  LT: [54.6872, 25.2797],   // Vilnius
  LU: [49.6117, 6.1319],    // Luxembourg City
  MT: [35.8997, 14.5147],   // Valletta
  MD: [47.0105, 28.8638],   // Chișinău
  MC: [43.7384, 7.4246],    // Monaco
  ME: [42.4304, 19.2594],   // Podgorica
  NL: [52.3676, 4.9041],    // Amsterdam
  MK: [41.9981, 21.4254],   // Skopje
  NO: [59.9139, 10.7522],   // Oslo
  PL: [52.2297, 21.0122],   // Warsaw
  PT: [38.7223, -9.1393],   // Lisbon
  RO: [44.4268, 26.1025],   // Bucharest
  RU: [55.7558, 37.6176],   // Moscow
  SM: [43.9424, 12.4578],   // San Marino
  RS: [44.7866, 20.4489],   // Belgrade
  SK: [48.1486, 17.1077],   // Bratislava
  SI: [46.0569, 14.5058],   // Ljubljana
  ES: [40.4168, -3.7038],   // Madrid
  SE: [59.3293, 18.0686],   // Stockholm
  CH: [46.9480, 7.4474],    // Bern
  UA: [50.4501, 30.5234],   // Kyiv
  GB: [51.5074, -0.1278],   // London
  VA: [41.9029, 12.4534],   // Vatican City

  // Oceania
  AU: [-35.3082, 149.1244], // Canberra
  FJ: [-18.1416, 178.4419], // Suva
  KI: [1.3291, 172.9797],   // South Tarawa
  MH: [7.1164, 171.1858],   // Majuro
  FM: [6.9248, 158.1610],   // Palikir
  NR: [-0.5477, 166.9209],  // Yaren (no official capital)
  NZ: [-41.2865, 174.7762], // Wellington
  PW: [7.5000, 134.6244],   // Ngerulmud
  PG: [-9.4438, 147.1803],  // Port Moresby
  WS: [-13.8314, -171.7674],// Apia
  SB: [-9.4333, 160.0333],  // Honiara
  TO: [-21.1789, -175.1982],// Nukuʻalofa
  TV: [-8.5211, 179.1962],  // Funafuti
  VU: [-17.7334, 168.3210], // Port Vila
}

/**
 * Returns the capital city's [lat, lng], falling back to the country centroid
 * if no precise capital coordinate is recorded.
 */
export function capitalCoords(cca2: string, fallbackLat: number, fallbackLng: number): [number, number] {
  return CAPITAL_COORDS[cca2] ?? [fallbackLat, fallbackLng]
}
