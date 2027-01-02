/* Shop and office boards for the remade roads, drawn fresh for every road. Every name is made up. */
import * as THREE from '../vendor/three.js';
import { rng } from './sim.js';

/* [Marathi or Hindi, English, board, letters, little picture] */
const SHOPS = [
  ['उधार बंद स्टोअर्स', 'Udhaar Band Stores', '#f2b90c', '#7a1512', 'bag'], ['उद्या या हार्डवेअर', 'Kal Aana Hardware', '#1d2b4f', '#ffd23e', 'bolt'], ['एक नंबर मिठाई', 'Ek Number Sweets', '#b3161b', '#fff2c4', 'star'], ['फुल चार्ज मोबाईल', 'Full Charge Mobiles', '#0e5fb0', '#ffffff', 'phone'],
  ['कटिंग चहा', 'Cutting & Cutting Chai', '#6d2c12', '#ffe3b0', 'cup'], ['बिनधास्त फॅशन', 'Bindaas Fashion', '#f4f1ea', '#b01860', 'shirt'], ['झकास केशकर्तनालय', 'Jhakaas Hair Salon', '#15171c', '#f0c24a', 'scissors'], ['दवा दुकान', 'Dava Dukaan', '#f6f7f3', '#0b7a3e', 'cross'],
  ['सब मिलेगा', 'Sab Milega General', '#0c6e4f', '#fff6d6', 'bag'], ['टाईमपास कॅफे', 'Timepass Cafe', '#3b2417', '#f6d9a6', 'cup'], ['गरमागरम वडा', 'Garma Garam Vada', '#e8541c', '#fff4cf', 'flame'], ['प्यास ज्यूस सेंटर', 'Pyaas Juice Centre', '#f58a12', '#ffffff', 'drop'],
  ['लग्नघर साड्या', 'Lagnaghar Sarees', '#7c0f3a', '#ffd98a', 'star'], ['चप्पल चौक', 'Chappal Chowk', '#f5f2ea', '#1b3f8a', 'bag'], ['फोटोकॉपी', 'Photo Copy Photo', '#ffffff', '#c3141b', 'bolt'], ['आजीचा मसाला', "Aaji's Masala", '#8c1a10', '#ffe08a', 'flame'],
  ['तवा पाव भाजी', 'Tawa Tawa Pav Bhaji', '#c9211e', '#ffffff', 'flame'], ['दोन मिनिट टेलर्स', 'Do Minute Tailors', '#234a3c', '#f5eeda', 'scissors'], ['पावसाळी छत्री', 'Monsoon Umbrellas', '#123c63', '#f6f0dd', 'drop'], ['गुलकंद पान', 'Gulkand Paan', '#0f5a2c', '#f9e58e', 'drop'],
  ['चकाचक लॉन्ड्री', 'Chakachak Laundry', '#e9f2f7', '#12539c', 'shirt'], ['बन मस्का कॅफे', 'Bun Maska Cafe', '#7a1715', '#ffe9c8', 'cup'], ['पक्का घर पेंट्स', 'Pakka Ghar Paints', '#f7f4ec', '#d2402a', 'drop'], ['सोने चांदी', 'Sona Chandi', '#4d0d2a', '#f7cf6a', 'star'],
  ['मास्तरजी क्लासेस', 'Masterji Classes', '#f3c614', '#1a2a66', 'bolt'], ['पंक्चर पॉइंट', 'Puncture Point', '#22262b', '#f4c20d', 'bolt'], ['इलेक्ट्रिक भाई', 'Electric Bhai', '#173b8f', '#ffe14a', 'bolt'], ['दूधवाला डेअरी', 'Doodhwala Dairy', '#eef4f4', '#1767a8', 'drop'],
  ['छोटा पॅकेट', 'Chota Packet Toys', '#d7287a', '#ffffff', 'star'], ['जुनी पुस्तके', 'Old & Older Books', '#e8dcc0', '#4a2413', 'bag'], ['आराम फर्निचर', 'Aaram Se Furniture', '#5a3517', '#ffe7bd', 'bag'], ['चष्मा घर', 'Chashma Ghar', '#f4f6f4', '#0d4f7c', 'phone'],
];
const LOCAL = {
  ghat: [['चिक्की घर', 'Chikki Ghar', '#7a1512', '#ffd86b', 'star'], ['धुके हॉटेल', 'Dhuka Hotel', '#1f4a3a', '#fff3d8', 'cup'], ['मिसळ पॉइंट', 'Misal Point', '#c9211e', '#ffe9b5', 'flame'], ['फज आणि चिक्की', 'Fudge Budge', '#4a2312', '#ffdba0', 'star']],
  konkan: [['कोकम सरबत', 'Kokum Sarbat', '#7c1238', '#ffe3ee', 'drop'], ['मालवणी तडका', 'Malvani Tadka', '#b3321a', '#fff0c8', 'flame'], ['आंबा घर', 'Amba Ghar', '#f3a712', '#5a2407', 'star'], ['सोलकढी', 'Solkadhi Corner', '#f7e3ea', '#9c1f4c', 'cup']],
  nh48: [['हायवे ढाबा', 'Highway Pe Dhaba', '#d2281e', '#ffe36b', 'flame'], ['फरसाण घर', 'Farsan Ghar', '#f2b90c', '#7a1512', 'bag'], ['ट्रक आर्ट', 'Horn OK Art Works', '#0b6a50', '#ffe14a', 'star'], ['थकेला मोटेल', 'Thakela Motel', '#22325f', '#f8f0d8', 'cup']],
  bandra: [['समुद्र कॅफे', 'Samudra Cafe', '#0e4a5c', '#ffeccb', 'cup'], ['केक वेक', 'Cake Wake', '#f6d3dc', '#8c1747', 'star'], ['सर्फ शॉप', 'No Surf Surf Shop', '#f4f1ea', '#0b6fa0', 'drop'], ['गिटार वाला', 'Guitar Wala', '#1a1613', '#f0c24a', 'bolt']],
  sobo: [['टाक टाक पेन', 'Tak Tak Pens', '#16233f', '#f3dfae', 'bolt'], ['जुने घड्याळ', 'Purani Ghadi Works', '#efe6d0', '#3a2012', 'star'], ['कापड बाजार', 'Kapda Bazaar & Sons', '#6a1326', '#f9e2b4', 'shirt'], ['किताब घर', 'Kitab Ghar', '#1f4a36', '#f6eccf', 'bag']],
};
const FIRMS = [['जुगाड', 'JUGAAD INFOTECH', '#0c1a30', '#eaf4ff', 'bolt'], ['पैसा वसूल', 'PAISA VASOOL BANK', '#f4f6f8', '#0a4a8f', 'star'], ['ठीक है', 'THEEK HAI INSURANCE', '#0f3d2e', '#f2fff6', 'cross'], ['कल परसो', 'KAL PARSO LOGISTICS', '#f4f2ec', '#c0321e', 'bag'], ['फुल टेन्शन', 'FULL TENSION POWER', '#1d1f26', '#ffcf3a', 'bolt'], ['बडा पॅकेज', 'BADA PACKAGE GROUP', '#f6f7f8', '#23262c', 'star']];

const ICON = {
  cross: (c, r) => { c.fillRect(-r * 0.3, -r, r * 0.6, r * 2); c.fillRect(-r, -r * 0.3, r * 2, r * 0.6); },
  star: (c, r) => { c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, k = i % 2 ? r * 0.55 : r; c.lineTo(Math.sin(a) * k, -Math.cos(a) * k); } c.fill(); },
  cup: (c, r) => { c.beginPath(); c.moveTo(-r * 0.7, -r * 0.5); c.lineTo(r * 0.7, -r * 0.5); c.lineTo(r * 0.45, r * 0.9); c.lineTo(-r * 0.45, r * 0.9); c.fill(); c.lineWidth = r * 0.14; for (const k of [-0.3, 0.1]) { c.beginPath(); c.moveTo(k * r, -r * 0.65); c.quadraticCurveTo((k + 0.25) * r, -r * 0.85, k * r, -r * 1.1); c.stroke(); } },
  phone: (c, r) => { c.beginPath(); c.roundRect(-r * 0.55, -r, r * 1.1, r * 2, r * 0.18); c.lineWidth = r * 0.2; c.stroke(); c.fillRect(-r * 0.15, r * 0.6, r * 0.3, r * 0.14); },
  drop: (c, r) => { c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * 0.3, -r * 0.4, r * 0.8, 0, r * 0.7, r * 0.45); c.arc(0, r * 0.35, r * 0.7, 0.1, 3.04); c.bezierCurveTo(-r * 0.8, 0, -r * 0.3, -r * 0.4, 0, -r); c.fill(); },
  flame: (c, r) => { c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * 0.9, -r * 0.1, r * 0.9, r * 0.9, 0, r); c.bezierCurveTo(-r * 0.9, r * 0.9, -r * 0.7, 0, -r * 0.25, -r * 0.1); c.bezierCurveTo(-r * 0.1, -r * 0.4, -r * 0.1, -r * 0.7, 0, -r); c.fill(); },
  shirt: (c, r) => { c.beginPath(); for (const [x, y] of [[-0.4, -0.9], [0.4, -0.9], [1, -0.4], [0.7, 0], [0.5, -0.15], [0.5, 0.95], [-0.5, 0.95], [-0.5, -0.15], [-0.7, 0], [-1, -0.4]]) c.lineTo(x * r, y * r); c.fill(); },
  scissors: (c, r) => { c.lineWidth = r * 0.2; for (const k of [-1, 1]) { c.beginPath(); c.arc(k * r * 0.45, r * 0.6, r * 0.28, 0, 6.3); c.stroke(); c.beginPath(); c.moveTo(k * r * 0.35, r * 0.35); c.lineTo(-k * r * 0.4, -r * 0.95); c.stroke(); } },
  bag: (c, r) => { c.beginPath(); c.roundRect(-r * 0.75, -r * 0.35, r * 1.5, r * 1.25, r * 0.12); c.fill(); c.lineWidth = r * 0.16; c.beginPath(); c.arc(0, -r * 0.35, r * 0.42, 3.14, 0); c.stroke(); },
  bolt: (c, r) => { c.beginPath(); for (const [x, y] of [[0.25, -1], [-0.6, 0.15], [-0.05, 0.15], [-0.25, 1], [0.6, -0.2], [0.05, -0.2]]) c.lineTo(x * r, y * r); c.fill(); },
};

/* 4 boards across, 8 down: 26 shops, then 6 offices. */
export function signs(route, small) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), k = small ? 0.5 : 1, r = rng(route.id.split('').reduce((a, q) => a * 31 + q.charCodeAt(0), 11)); c.width = 2048 * k; c.height = 1024 * k; x.scale(k, k); x.textBaseline = 'middle';
  const pool = SHOPS.slice(); for (let i = pool.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; } const list = [...(LOCAL[route.id] || []), ...pool].slice(0, 26).concat(FIRMS);
  const say = (t, X, Y, w, size, f) => { x.font = `700 ${size}px ${f}, sans-serif`; x.fillText(t, X, Y, w); };
  list.forEach(([mr, en, bg, ink, icon], i) => {
    const X = i % 4 * 512, Y = (i >> 2) * 128, firm = i > 25, style = firm ? 3 : (r() * 3) | 0; x.save(); x.beginPath(); x.rect(X, Y, 512, 128); x.clip(); x.translate(X, Y); x.fillStyle = bg; x.fillRect(0, 0, 512, 128);
    if (style === 1) { x.fillStyle = ink; x.globalAlpha = 0.9; x.fillRect(0, 0, 512, 9); x.fillRect(0, 119, 512, 9); x.globalAlpha = 1; } else if (style === 2) { x.strokeStyle = ink; x.lineWidth = 5; x.strokeRect(9, 9, 494, 110); }
    x.fillStyle = x.strokeStyle = ink; x.save(); x.translate(64, 64); if (style === 0) { x.beginPath(); x.arc(0, 0, 46, 0, 6.3); x.fill(); x.fillStyle = x.strokeStyle = bg; } ICON[icon](x, style === 0 ? 28 : 36); x.restore(); x.textAlign = 'center'; const m = 308;
    if (firm) say(en, m, 72, 372, 84, 'Teko'); else if (style === 2) { say(en, m, 50, 360, 68, 'Teko'); say(mr, m, 97, 350, 34, 'Mukta'); } else { say(mr, m, 46, 366, 56, 'Mukta'); say(en, m, 100, 350, 40, 'Teko'); }
    /* sun-bleached and streaked by rain */
    for (let j = 0; j < 9; j++) { x.fillStyle = `rgba(${r() < 0.5 ? '20,16,12' : '255,250,240'},${0.02 + r() * 0.06})`; x.fillRect(r() * 512, 0, 6 + r() * 60, 128); } x.restore();
  });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}
