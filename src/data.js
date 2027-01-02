/* Routes, bikes and rivals. Pure data: nothing here touches the DOM or three.js.
   Section: len (m), turn (degrees, + is right), rise (m).
   view: where the bike stands on the home
   screen, and the camera angle (+ looks left). Traffic mix is weighted. No autos on Marine Drive, South Mumbai, the Sea Link, the Coastal Road, Atal Setu
   or Samruddhi Mahamarg, because they are not allowed there in real life either.
   star: the time to beat and the dare for the second and third star (see modes.js).
   New roads go at the end: the order is part of Endless Ride links that are already out there. */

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

/* The first six are free. The rest are won: need is [what, how much], counted in modes.js. */
export const PAINTS = ['#d9252a', '#f6b90f', '#1666c5', '#12924f', '#f2f0ea', '#24262b',
  { name: 'Kaali-peeli', c: '#17181b', accent: '#ffc21a', need: ['stars', 12] },
  { name: 'Flamingo', c: '#f0719a', accent: '#fff4ee', need: ['streak', 3] },
  { name: 'Deep sea', c: '#0c8f9c', accent: '#d9fff4', need: ['endless', 5000] },
  { name: 'Sona', c: '#dba11c', accent: '#fff6cf', need: ['stars', 30] },
];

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
    pace: 34.0, prize: 1000, star: { time: 60, dare: ['near', 25] }, lanes: 3, oncoming: true, gap: 46,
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
    pace: 35.3, prize: 1400, star: { time: 70, dare: ['vada', 7] }, lanes: 3, oncoming: true, gap: 50,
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
    pace: 36.4, prize: 1800, star: { time: 63, dare: ['combo', 8] }, lanes: 3, oncoming: false, gap: 40,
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
    pace: 40.3, prize: 2400, star: { time: 77, dare: ['shaken', 2] }, lanes: 4, oncoming: true, gap: 44,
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
    pace: 39.8, prize: 3000, star: { time: 82, dare: ['wall'] }, lanes: 3, oncoming: true, gap: 40, follow: true,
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
    pace: 41.8, prize: 4000, star: { time: 95, dare: ['crash'] }, lanes: 4, oncoming: true, gap: 27, wet: true,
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
  {
    id: 'bandra', view: [1330, 0.42], name: 'Bandra to Juhu', local: 'वांद्रे ते जुहू', area: 'Mumbai', plate: 'MH 02',
    from: 'Bandstand', to: 'Juhu Beach', mood: 'Pink sunset, seaside cafes',
    pace: 42.6, prize: 4600, star: { time: 82, dare: ['holes'] }, lanes: 3, oncoming: true, gap: 36,
    mix: { auto: 6, hatch: 4, sedan: 3, suv: 3, taxi: 2, bus: 2, ddbus: 1, tempo: 1 },
    potholes: 0.8, barricades: 0.8,
    sections: [
      { len: 260 }, { len: 260, turn: -40 }, { len: 220 }, { len: 260, turn: 46 }, { len: 320 }, { len: 280, turn: -34 }, { len: 360, turn: 24 },
      { len: 300 }, { len: 240, turn: 48 }, { len: 220, turn: -50 }, { len: 340 }, { len: 300, turn: -30 }, { len: 260, turn: 38 }, { len: 420 },
    ],
    places: [[60, 'Bandstand', 'बँडस्टँड'], [1000, 'Carter Road', 'कार्टर रोड'], [1950, 'Khar Danda', 'खार दांडा'],
      [2750, 'Santacruz', 'सांताक्रूझ'], [3700, 'Juhu Beach', 'जुहू चौपाटी']],
  },
  {
    id: 'coastal', view: [2050, 0.5], name: 'Coastal Road', local: 'सागरी किनारा मार्ग', area: 'Mumbai', plate: 'MH 01',
    from: 'Marine Lines', to: 'Worli', mood: 'Bright morning, sea tunnel',
    pace: 47, prize: 5400, star: { time: 86, dare: ['top', 230] }, lanes: 4, oncoming: true, gap: 36,
    mix: { hatch: 4, sedan: 5, suv: 5, taxi: 3, bus: 1 },
    potholes: 0.1, barricades: 0.5,
    sections: [
      { len: 320 }, { len: 300, turn: -26, rise: -3 }, { len: 420 }, { len: 420, turn: 36 }, { len: 420, turn: -22, rise: 3 }, { len: 420, turn: -30 },
      { len: 480, turn: 34 }, { len: 360 }, { len: 420, turn: -40, rise: 4 }, { len: 380, turn: 36, rise: -4 }, { len: 460 },
    ],
    places: [[60, 'Marine Lines', 'मरीन लाइन्स'], [1960, 'Breach Candy', 'ब्रीच कँडी'], [2850, 'Haji Ali', 'हाजी अली'], [4200, 'Worli', 'वरळी']],
  },
  {
    id: 'nh48', view: [1410, 0.3], name: 'NH 48', local: 'राष्ट्रीय महामार्ग ४८', area: 'Vasai-Virar', plate: 'MH 48',
    from: 'Vasai', to: 'Manor', mood: 'Hot afternoon, heavy lorries',
    pace: 46.4, prize: 6200, star: { time: 95, dare: ['big', 40] }, lanes: 4, oncoming: true, gap: 31,
    mix: { trailer: 6, truck: 5, tanker: 3, suv: 3, sedan: 2, hatch: 2, st: 2, tempo: 2 },
    potholes: 1.1, barricades: 0.8,
    sections: [
      { len: 420 }, { len: 380, turn: 24 }, { len: 420, turn: -20, rise: 6 }, { len: 500 }, { len: 380, turn: -32, rise: -5 }, { len: 400, turn: 30 },
      { len: 480 }, { len: 180, rise: 6 }, { len: 260 }, { len: 180, rise: -6 }, { len: 420, turn: -28 }, { len: 420, turn: 32, rise: 5 }, { len: 440 },
    ],
    places: [[60, 'Vasai', 'वसई'], [1250, 'Virar', 'विरार'], [2650, 'Khaniwade', 'खानिवडे'], [3700, 'Dhekale', 'ढेकाळे'], [4820, 'Manor', 'मनोर']],
  },
  {
    id: 'konkan', view: [700, 0.42], name: 'Mumbai-Konkan Highway', local: 'मुंबई-कोकण महामार्ग', area: 'Raigad', plate: 'MH 06',
    from: 'Panvel', to: 'Mahad', mood: 'Paddy green, after the rain',
    pace: 47.2, prize: 7000, star: { time: 100, dare: ['coins', 85] }, lanes: 3, oncoming: true, gap: 37,
    mix: { st: 5, truck: 4, tempo: 3, auto: 3, hatch: 3, suv: 3, sedan: 2, tanker: 1 },
    potholes: 1.5, barricades: 0.8,
    sections: [
      { len: 340 }, { len: 340, turn: -34, rise: 5 }, { len: 320, turn: 38 }, { len: 420, rise: -5 }, { len: 360, turn: 42, rise: 6 }, { len: 320, turn: -46, rise: 5 },
      { len: 420, rise: -7 }, { len: 360, turn: -30 }, { len: 380, turn: 44, rise: 7 }, { len: 340, turn: -40, rise: -8 }, { len: 420 }, { len: 360, turn: 34, rise: 3 }, { len: 420 },
    ],
    places: [[60, 'Panvel', 'पनवेल'], [1020, 'Pen', 'पेण'], [2050, 'Nagothane', 'नागोठणे'], [3200, 'Kolad', 'कोलाड'], [4580, 'Mahad', 'महाड']],
  },
  {
    id: 'ghat', view: [1180, 0.5], name: 'Lonavala Ghat', local: 'लोणावळा घाट', area: 'Raigad and Pune', plate: 'MH 14',
    from: 'Khopoli', to: 'Lonavala', mood: 'Mist, waterfalls, hairpins',
    pace: 47.4, prize: 8000, star: { time: 86, dare: ['near', 40] }, lanes: 3, oncoming: true, gap: 41, wet: true,
    mix: { st: 3, truck: 4, trailer: 2, tanker: 1, suv: 5, hatch: 4, sedan: 3 },
    potholes: 0.8, barricades: 0.9,
    sections: [
      { len: 280 }, { len: 280, turn: -44, rise: 9 }, { len: 260, turn: 50, rise: 9 }, { len: 280, turn: -52, rise: 10 }, { len: 200, rise: 7 }, { len: 260, turn: 48, rise: 8 },
      { len: 280, turn: -40, rise: 8 }, { len: 420, rise: 6 }, { len: 260, turn: 52, rise: 9 }, { len: 270, turn: -54, rise: 9 }, { len: 260, turn: 46, rise: 8 }, { len: 280, turn: -42, rise: 7 },
      { len: 240, turn: 40, rise: 4 }, { len: 420 },
    ],
    places: [[60, 'Khopoli', 'खोपोली'], [1080, 'Bhor Ghat', 'बोरघाट'], [2400, 'Khandala', 'खंडाळा'], [3600, 'Lonavala', 'लोणावळा']],
  },
  {
    id: 'atal', view: [2300, 0.3], name: 'Atal Setu', local: 'अटल सेतू', area: 'Mumbai to Navi Mumbai', plate: 'MH 03',
    from: 'Sewri', to: 'Ulwe', mood: 'Blue hour, sea on both sides',
    pace: 49.2, prize: 10000, star: { time: 112, dare: ['combo', 15] }, lanes: 4, oncoming: true, gap: 33,
    mix: { sedan: 5, suv: 5, hatch: 3, trailer: 3, bus: 1, taxi: 2, tanker: 1 },
    potholes: 0.1, barricades: 0.6,
    sections: [
      { len: 360 }, { len: 420, turn: 28, rise: 7 }, { len: 700 }, { len: 560, turn: -24 }, { len: 420, rise: 8 }, { len: 520 }, { len: 420, rise: -8 },
      { len: 640, turn: 32 }, { len: 800 }, { len: 520, turn: -30, rise: -5 }, { len: 460 },
    ],
    places: [[60, 'Sewri', 'शिवडी'], [1500, 'Thane Creek', 'ठाणे खाडी'], [3300, 'Elephanta View', 'घारापुरी'], [5760, 'Ulwe', 'उलवे']],
  },
  {
    id: 'samruddhi', view: [1180, 0.35], name: 'Samruddhi Mahamarg', local: 'समृद्धी महामार्ग', area: 'Thane to Nagpur', plate: 'MH 31',
    from: 'Amane', to: 'Nagpur', mood: 'Storm clearing, rainbow ahead',
    pace: 50.4, prize: 12000, star: { time: 126, dare: ['near', 70] }, lanes: 3, oncoming: true, gap: 41,
    mix: { suv: 5, sedan: 5, hatch: 3, trailer: 4, truck: 3, tanker: 1, st: 2 },
    potholes: 0.1, barricades: 0.6,
    sections: [
      { len: 420 }, { len: 480, turn: -20, rise: 10 }, { len: 460, turn: 24, rise: 8 }, { len: 520 }, { len: 440, turn: -18, rise: 3 }, { len: 520, turn: 22, rise: -9 },
      { len: 600, turn: -18, rise: -6 }, { len: 640 }, { len: 560, turn: 26 }, { len: 620, turn: -24, rise: 5 }, { len: 560, turn: 20, rise: -5 }, { len: 580 },
    ],
    places: [[60, 'Amane', 'आमणे'], [1800, 'Igatpuri', 'इगतपुरी'], [3050, 'Shirdi', 'शिर्डी'], [4150, 'Sambhajinagar', 'छ. संभाजीनगर'], [5150, 'Karanja', 'कारंजा'], [6340, 'Nagpur', 'नागपूर']],
  },
];

export const routeLength = r => r.sections.reduce((a, s) => a + s.len, 0);
