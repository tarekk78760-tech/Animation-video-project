// Thumbnail / cover (1080x1920) built from the video's own drawing helpers in anim.js.
// Key content sits inside the central 3:4 area so it survives profile-grid crops and the Reels UI.
function renderCover() {
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); ctx.globalAlpha = 1;
  sky([[0, '#0c1428'], [0.5, '#1c2846'], [0.8, '#3a3452'], [0.9, '#d08a62'], [0.95, '#f2b77a'], [1, '#3a2430']]);
  rays(360, 560, 1100, 0.3, 'rgba(255,220,150,0.06)', 22);
  glow(360, 560, 520, '255,205,140', 0.28);
  sun(360, 1250, 45, '255,205,140', 0.9);
  // village silhouette
  land(1225, '#4a2c3c', 8, 2); palm(40, 1250, 0.75, '#24181f', 0); palm(690, 1245, 0.65, '#24181f', 2); hut(140, 1245, 0.45, '#24181f', 0.7); hut(590, 1248, 0.4, '#24181f', 0.6);
  land(1250, '#1b1218', 5, 7);
  for (let i = 0; i < 46; i++) { const x = (i * 17) % W, y = 1262 + (i % 2) * 10; line([[x, y], [x - 4, y - 16]], 2, 'rgba(255,200,150,.10)'); line([[x, y], [x + 5, y - 14]], 2, 'rgba(255,200,150,.10)'); }
  // top line
  txt('চাচার আদর্শ বুকে নিয়ে, মানুষের পাশে', 360, 205, 36, '#fff4dc', { weight: 600 });
  divider(360, 248, 300);
  // uncle (memorial, b/w) with a light link to the nephew
  photo(UNCLE, 125, 350, 160, 200, 'oval', { feather: 0.62 });
  txt('মরহুম', 125, 468, 22, '#d9cfc0', { weight: 600 }); txt('ফরিদ মেম্বার', 125, 498, 28, GOLD, { weight: 700 });
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) { const k = i / 15; glow(lerp(185, 250, k), lerp(390, 450, k) - Math.sin(k * Math.PI) * 20, 16, '255,210,140', 0.35); }
  ctx.restore();
  // nephew — hero
  photo(NEPHEW, 440, 590, 380, 440, 'round', { light: 0.12 });
  pill('ভাতিজা', 565, 385, 26, GOLD, '#1d1622', { lw: 0 });
  // name block
  txt('মোহাম্মদ', 360, 885, 44, CREAM, { weight: 600 });
  title('রবিউল হোসেন', 360, 955, 96);
  divider(360, 1022, 420);
  pill('মেম্বার পদপ্রার্থী', 360, 1092, 44, GOLD, '#1d1622', { lw: 0 });
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 12;
  txt('৭ নং ওয়ার্ড  ·  ৭ নং মোকাম ইউনিয়ন', 360, 1166, 38, '#fffaf0', { weight: 700 });
  ctx.restore();
  overlays(0, { grain: 0.05, vignette: 0.45 });
}
