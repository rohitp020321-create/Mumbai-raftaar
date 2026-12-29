/* Routes, bikes and rivals. Pure data: nothing here touches the DOM or three.js.
   Section: len (m), turn (degrees, + is right), rise (m).
   view: where the bike stands on the home
   screen, and the camera angle (+ looks left). Traffic mix is weighted. No autos on Marine Drive, South Mumbai or the Sea Link,
   because they are not allowed there in real life either. */

export const BIKES = [
  { id: 'chai', name: 'Cutting 110', kind: 'commuter', price: 0, top: 37.5, acc: 8.2, grip: 0.86,
    blurb: 'Office commuter. Light, honest, a bit slow.' },
  { id: 'tapori', name: 'Tapori 160', kind: 'street', price: 2500, top: 42, acc: 9.6, grip: 0.95,
    blurb: 'Street bike that slips through any gap.' },
  { id: 'sahyadri', name: 'Sahyadri 350', kind: 'classic', price: 6000, top: 45.5, acc: 10.4, grip: 0.9,
    blurb: 'Heavy thumper. Shrugs off bumps and potholes.', tough: true },
  { id: 'toofan', name: 'Toofan 650', kind: 'sport', price: 12000, top: 53, acc: 13, grip: 1.05,
    blurb: 'Full fairing, full speed. Not for the highway at 9 am.' },
];

export const PAINTS = ['#d9252a', '#f6b90f', '#1666c5', '#12924f', '#f2f0ea', '#24262b'];

export const RIVALS = [
  { name: 'Bunty', paint: '#1666c5', jacket: '#e9e6dc', helmet: '#1666c5', kind: 'street' },
  { name: 'Pinky', paint: '#e0408a', jacket: '#3a2a52', helmet: '#f7f3ea', kind: 'sport' },
  { name: 'Munna', paint: '#12924f', jacket: '#c9581c', helmet: '#24262b', kind: 'commuter' },
  { name: 'Jenny', paint: '#f28a1a', jacket: '#205a66', helmet: '#f6b90f', kind: 'classic' },
  { name: 'Vicky', paint: '#7a3fc0', jacket: '#24262b', helmet: '#d9252a', kind: 'sport' },
];

export const ROUTES = [
  {
    id: 'marine', view: [1040, 0.45], name: 'Marine Drive', local: 'मरीन ड्राइव्ह', area: 'Mumbai', plate: 'MH 01',
    from: 'Nariman Point', to: 'Girgaon Chowpatty', mood: 'Night, lights on',
    pace: 34.0, prize: 1000, lanes: 3, oncoming: true, gap: 46,
    mix: { taxi: 4, hatch: 3, sedan: 3, suv: 2, bus: 1, ddbus: 1 },
    potholes: 0.35, barricades: 0.2,
    sections: [
      { len: 260 }, { len: 420, turn: -22 }, { len: 320, turn: 6 }, { len: 520, turn: -34 },
      { len: 240 }, { len: 460, turn: -30 }, { len: 260, turn: 8 }, { len: 420, turn: -32 }, { len: 200 },
    ],
    places: [[60, 'Nariman Point', 'नरिमन पॉइंट'], [900, 'Churchgate', 'चर्चगेट'], [1650, 'Marine Lines', 'मरीन लाइन्स'],
      [2250, 'Charni Road', 'चर्नी रोड'], [2900, 'Girgaon Chowpatty', 'गिरगाव चौपाटी']],
  },
  {
    id: 'palm', view: [760, 0.45], name: 'Palm Beach Road', local: 'पाम बीच मार्ग', area: 'Navi Mumbai', plate: 'MH 43',
    from: 'Belapur', to: 'Vashi', mood: 'Sunrise, flamingos',
    pace: 36.2, prize: 1400, lanes: 3, oncoming: true, gap: 50,
    mix: { hatch: 4, sedan: 3, suv: 3, auto: 2, nmmt: 2, tempo: 1 },
    potholes: 0.4, barricades: 0.4,
    sections: [
      { len: 420 }, { len: 360, turn: 24 }, { len: 420, turn: -30 }, { len: 500 }, { len: 420, turn: 34 },
      { len: 380, turn: -26 }, { len: 460 }, { len: 300, turn: -22 }, { len: 340, turn: 28 },
    ],
    places: [[60, 'Belapur', 'बेलापूर'], [950, 'Seawoods', 'सीवूड्स'], [1750, 'Nerul', 'नेरुळ'],
      [2650, 'Sanpada', 'सानपाडा'], [3400, 'Vashi', 'वाशी']],
  },
  {
    id: 'sobo', view: [18, -0.5], name: 'South Mumbai', local: 'दक्षिण मुंबई', area: 'Mumbai', plate: 'MH 01',
    from: 'Gateway of India', to: 'CSMT', mood: 'Golden hour',
    pace: 36.4, prize: 1800, lanes: 3, oncoming: false, gap: 40,
    mix: { taxi: 7, hatch: 2, sedan: 2, bus: 2, ddbus: 3, tempo: 1 },
    potholes: 0.7, barricades: 0.7,
    sections: [
      { len: 240 }, { len: 200, turn: 48 }, { len: 260 }, { len: 220, turn: -56 }, { len: 280 }, { len: 180, turn: -34 },
      { len: 240, turn: 40 }, { len: 260 }, { len: 220, turn: 58 }, { len: 260 }, { len: 200, turn: -46 }, { len: 420 },
    ],
    places: [[60, 'Gateway of India', 'गेटवे ऑफ इंडिया'], [760, 'Kala Ghoda', 'काळा घोडा'], [1500, 'Hutatma Chowk', 'हुतात्मा चौक'],
      [2150, 'Fort', 'फोर्ट'], [2820, 'CSMT', 'छ. शि. म. ट.']],
  },
  {
    id: 'sealink', view: [1700, 0.14], name: 'Bandra-Worli Sea Link', local: 'वांद्रे-वरळी सागरी सेतू', area: 'Mumbai', plate: 'MH 02',
    from: 'Worli', to: 'Bandra', mood: 'Clear day, open sea',
    pace: 41.2, prize: 2400, lanes: 4, oncoming: true, gap: 44,
    mix: { hatch: 4, sedan: 4, suv: 4, taxi: 2, bus: 1 },
    potholes: 0.1, barricades: 0.35,
    sections: [
      { len: 300 }, { len: 460, turn: -26, rise: 9 }, { len: 400 }, { len: 560, turn: 40, rise: 4 }, { len: 700 },
      { len: 520, turn: 30, rise: -5 }, { len: 420, turn: -34 }, { len: 640, rise: -8 },
    ],
    places: [[60, 'Worli', 'वरळी'], [1100, 'Worli Bay', 'वरळी'], [2050, 'Bandra Channel', 'वांद्रे'], [3850, 'Bandra', 'वांद्रे']],
  },
  {
    id: 'ghodbunder', view: [1230, 0.4], name: 'Ghodbunder Road', local: 'घोडबंदर रोड', area: 'Thane', plate: 'MH 04',
    from: 'Majiwada', to: 'Gaimukh', mood: 'Green hills, low cloud',
    pace: 40.8, prize: 3000, lanes: 3, oncoming: true, gap: 40, follow: true,
    mix: { truck: 5, tanker: 3, auto: 3, tmt: 2, hatch: 3, suv: 2, tempo: 2 },
    potholes: 1.2, barricades: 0.8,
    sections: [
      { len: 300 }, { len: 320, turn: -30, rise: 6 }, { len: 300, turn: 36, rise: -4 }, { len: 380, rise: 8 },
      { len: 340, turn: -48, rise: 4 }, { len: 300, turn: 30, rise: -9 }, { len: 360, turn: -36, rise: 7 },
      { len: 300, turn: 50, rise: 5 }, { len: 420, rise: -10 }, { len: 360, turn: -44, rise: 4 },
      { len: 320, turn: 38, rise: -6 }, { len: 300 },
    ],
    places: [[60, 'Majiwada', 'माजिवडा'], [900, 'Manpada', 'मानपाडा'], [1900, 'Kasarvadavali', 'कासारवडवली'],
      [2900, 'Owala', 'ओवळा'], [3850, 'Gaimukh', 'गायमुख']],
  },
  {
    id: 'weh', view: [1990, 0.3], name: 'Western Express Highway', local: 'पश्चिम द्रुतगती महामार्ग', area: 'Mumbai', plate: 'MH 02',
    from: 'Bandra', to: 'Borivali', mood: 'Monsoon, office rush',
    pace: 41.8, prize: 4000, lanes: 4, oncoming: true, gap: 27, wet: true,
    mix: { auto: 6, hatch: 4, sedan: 3, suv: 3, taxi: 2, bus: 2, truck: 2, tempo: 2 },
    potholes: 1.5, barricades: 0.9,
    sections: [
      { len: 320 }, { len: 300, turn: 22 }, { len: 160, rise: 7 }, { len: 260 }, { len: 160, rise: -7 }, { len: 360, turn: -30 },
      { len: 300 }, { len: 170, rise: 7 }, { len: 280, turn: 12 }, { len: 170, rise: -7 }, { len: 400, turn: 32 }, { len: 360, turn: -36 },
      { len: 320 }, { len: 170, rise: 7 }, { len: 260 }, { len: 170, rise: -7 }, { len: 380, turn: -24 }, { len: 260 },
    ],
    places: [[60, 'Bandra', 'वांद्रे'], [950, 'Vile Parle', 'विलेपार्ले'], [1700, 'Andheri', 'अंधेरी'],
      [2750, 'Goregaon', 'गोरेगाव'], [3500, 'Malad', 'मालाड'], [4650, 'Borivali', 'बोरीवली']],
  },
];

export const routeLength = r => r.sections.reduce((a, s) => a + s.len, 0);
