// Generates original chibi SVG avatars -> public/assets/avatars/*.svg + manifest.json
// Run: npm run avatars     (you can also just overwrite any SVG by hand; keep the same filename)
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'public', 'assets', 'avatars');
fs.mkdirSync(OUT, { recursive: true });

const INK = '#2b1d1a';
const wrap = (inner, extraCss = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
<style>.o{stroke:${INK};stroke-width:3.5;stroke-linejoin:round;stroke-linecap:round}.n{stroke:none}${extraCss}</style>
<ellipse cx="100" cy="188" rx="58" ry="8" fill="#000" opacity=".18"/>
${inner}
</svg>`;

const eyes = (x1 = 78, x2 = 122, y = 98, r = 8) =>
  `<g><circle cx="${x1}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${INK}"/>
<circle cx="${x1 + 2.5}" cy="${y - 3}" r="${r * 0.38}" fill="#fff"/><circle cx="${x2 + 2.5}" cy="${y - 3}" r="${r * 0.38}" fill="#fff"/></g>`;
const cheeks = (x1 = 64, x2 = 136, y = 114) =>
  `<ellipse cx="${x1}" cy="${y}" rx="9" ry="6" fill="#ff8fa3" opacity=".6"/><ellipse cx="${x2}" cy="${y}" rx="9" ry="6" fill="#ff8fa3" opacity=".6"/>`;
const smile = (cx = 100, y = 116, w = 9) =>
  `<path class="o" d="M${cx - w} ${y} Q${cx} ${y + 10} ${cx} ${y + 4} Q${cx} ${y + 10} ${cx + w} ${y}" fill="none"/>`;
const pom = (x, y, r = 9) => `<circle class="o" cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`;
const star = (x, y, r, fill = '#ffd34d') => {
  let p = '';
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
    p += `${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)} `;
  }
  return `<polygon points="${p}" fill="${fill}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
};
const bell = (x, y) => `<circle class="o" cx="${x}" cy="${y}" r="6" fill="#ffd34d"/><path d="M${x} ${y + 1} v4" stroke="${INK}" stroke-width="2"/>`;

// ---------- ANIMALS ----------
const animals = {};

animals.reindeer = () => wrap(`
<ellipse class="o" cx="100" cy="162" rx="42" ry="30" fill="#a8693d"/>
<ellipse class="n" cx="100" cy="170" rx="24" ry="18" fill="#f3d9b1"/>
<path class="o" d="M62 40 Q50 18 38 14 M52 28 Q40 26 30 30 M60 34 Q56 14 62 6 M138 40 Q150 18 162 14 M148 28 Q160 26 170 30 M140 34 Q144 14 138 6" fill="none" stroke="#7a4a28" stroke-width="7"/>
<path d="M62 40 Q50 18 38 14 M52 28 Q40 26 30 30 M60 34 Q56 14 62 6 M138 40 Q150 18 162 14 M148 28 Q160 26 170 30 M140 34 Q144 14 138 6" fill="none" stroke="#c88a55" stroke-width="3.5" stroke-linecap="round"/>
<circle cx="38" cy="14" r="5" fill="#e63950" stroke="${INK}" stroke-width="2"/><circle cx="162" cy="14" r="5" fill="#ffd34d" stroke="${INK}" stroke-width="2"/>
<ellipse class="o" cx="46" cy="76" rx="14" ry="20" transform="rotate(-30 46 76)" fill="#a8693d"/><ellipse class="o" cx="154" cy="76" rx="14" ry="20" transform="rotate(30 154 76)" fill="#a8693d"/>
<ellipse class="o" cx="100" cy="98" rx="60" ry="54" fill="#b9794a"/>
<ellipse class="n" cx="100" cy="118" rx="32" ry="24" fill="#f3d9b1"/>
${eyes(76, 124, 94)}${cheeks(60, 140, 112)}
<circle cx="100" cy="112" r="13" fill="#ff6a6a" opacity=".35"/><circle class="o" cx="100" cy="112" r="9" fill="#e63950"/><circle cx="97" cy="109" r="3" fill="#fff" opacity=".8"/>
${smile(100, 126, 8)}
<path class="o" d="M66 150 Q100 166 134 150" fill="none" stroke="#c0283d" stroke-width="7"/>${bell(100, 162)}`);

animals.penguin = () => wrap(`
<ellipse class="o" cx="100" cy="150" rx="52" ry="40" fill="#2c3e66"/>
<ellipse class="n" cx="100" cy="158" rx="32" ry="30" fill="#fff"/>
<ellipse class="o" cx="52" cy="150" rx="12" ry="26" transform="rotate(14 52 150)" fill="#2c3e66"/><ellipse class="o" cx="148" cy="150" rx="12" ry="26" transform="rotate(-14 148 150)" fill="#2c3e66"/>
<ellipse class="o" cx="80" cy="182" rx="16" ry="7" fill="#ff9d2e"/><ellipse class="o" cx="120" cy="182" rx="16" ry="7" fill="#ff9d2e"/>
<ellipse class="o" cx="100" cy="92" rx="56" ry="52" fill="#2c3e66"/>
<path class="n" d="M54 100 Q60 66 100 74 Q140 66 146 100 Q140 130 100 128 Q60 130 54 100Z" fill="#fff"/>
${eyes(80, 120, 96)}${cheeks(66, 134, 112)}
<path class="o" d="M90 108 Q100 102 110 108 Q100 124 90 108Z" fill="#ff9d2e"/>
<path class="o" d="M52 132 Q100 156 148 132 L146 146 Q100 170 54 146Z" fill="#c0283d"/>
<path d="M70 142 l8 14 M90 148 l8 14 M110 148 l8 14 M130 142 l8 14" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
<path class="o" d="M126 148 l8 24 l-12 2 l-4 -22z" fill="#c0283d"/>`);

animals.polarbear = () => wrap(`
<ellipse class="o" cx="100" cy="162" rx="44" ry="30" fill="#f4f8ff"/>
<circle class="o" cx="52" cy="62" r="17" fill="#f4f8ff"/><circle cx="52" cy="62" r="8" fill="#ffc9d4"/>
<circle class="o" cx="148" cy="62" r="17" fill="#f4f8ff"/><circle cx="148" cy="62" r="8" fill="#ffc9d4"/>
<ellipse class="o" cx="100" cy="100" rx="62" ry="54" fill="#f4f8ff"/>
<ellipse class="n" cx="100" cy="118" rx="26" ry="20" fill="#e3ecf8"/>
${eyes(76, 124, 98)}${cheeks(62, 138, 114)}
<ellipse class="o" cx="100" cy="110" rx="9" ry="6.5" fill="${INK}"/>${smile(100, 118, 8)}
<path class="o" d="M46 70 Q56 20 112 26 Q150 30 156 74 Q100 54 46 70Z" fill="#d32f45"/>
<path class="o" d="M46 70 Q100 54 156 74 L156 84 Q100 66 46 84Z" fill="#fff"/>
<path class="o" d="M112 26 Q150 18 152 48 Q140 34 126 38Z" fill="#d32f45"/>${pom(152, 50, 11)}`);

animals.fox = () => wrap(`
<path class="o" d="M130 150 Q190 150 178 108 Q166 130 140 130Z" fill="#f08a2c"/><path class="n" d="M178 108 Q186 130 170 142 Q176 124 178 108Z" fill="#fff"/>
<ellipse class="o" cx="100" cy="162" rx="40" ry="28" fill="#f08a2c"/><ellipse class="n" cx="100" cy="168" rx="20" ry="16" fill="#fff4e0"/>
<path class="o" d="M44 28 L76 62 L38 84Z" fill="#f08a2c"/><path class="n" d="M48 42 L66 62 L46 74Z" fill="#3a2a24"/>
<path class="o" d="M156 28 L124 62 L162 84Z" fill="#f08a2c"/><path class="n" d="M152 42 L134 62 L154 74Z" fill="#3a2a24"/>
<path class="o" d="M38 100 Q38 50 100 52 Q162 50 162 100 Q162 148 100 148 Q38 148 38 100Z" fill="#f08a2c"/>
<path class="n" d="M38 108 Q64 112 100 142 Q136 112 162 108 Q150 148 100 148 Q50 148 38 108Z" fill="#fff4e0"/>
${eyes(76, 124, 98)}${cheeks(60, 140, 118)}
<ellipse class="o" cx="100" cy="124" rx="7" ry="5" fill="${INK}"/>
<path class="o" d="M34 96 Q100 22 166 96" fill="none" stroke="#7a2036" stroke-width="7"/>
<circle class="o" cx="34" cy="100" r="19" fill="#c0283d"/><circle class="o" cx="166" cy="100" r="19" fill="#c0283d"/>
<circle cx="34" cy="100" r="9" fill="#e86a7e"/><circle cx="166" cy="100" r="9" fill="#e86a7e"/>`);

animals.owl = () => wrap(`
<ellipse class="o" cx="100" cy="112" rx="62" ry="68" fill="#9a6a45"/>
<path class="o" d="M52 56 L40 30 L74 46Z" fill="#9a6a45"/><path class="o" d="M148 56 L160 30 L126 46Z" fill="#9a6a45"/>
<ellipse class="n" cx="100" cy="146" rx="36" ry="30" fill="#f1d9b4"/>
<path d="M82 136 q6 6 12 0 M100 148 q6 6 12 0 M86 156 q6 6 12 0" fill="none" stroke="#b48a5e" stroke-width="3" stroke-linecap="round"/>
<circle class="o" cx="74" cy="92" r="24" fill="#fff"/><circle class="o" cx="126" cy="92" r="24" fill="#fff"/>
<circle cx="76" cy="94" r="12" fill="${INK}"/><circle cx="124" cy="94" r="12" fill="${INK}"/><circle cx="80" cy="89" r="4.5" fill="#fff"/><circle cx="128" cy="89" r="4.5" fill="#fff"/>
<path class="o" d="M92 106 L108 106 L100 122Z" fill="#ffb52e"/>${cheeks(54, 146, 118)}
<ellipse class="o" cx="78" cy="184" rx="14" ry="6" fill="#ffb52e"/><ellipse class="o" cx="122" cy="184" rx="14" ry="6" fill="#ffb52e"/>
<circle cx="100" cy="150" r="48" fill="none" stroke="#2e7d4f" stroke-width="12" stroke-dasharray="7 4" stroke-linecap="round" opacity="0"/>
<ellipse cx="100" cy="150" rx="56" ry="34" fill="none" stroke="${INK}" stroke-width="20" opacity="0"/>
<g><ellipse cx="100" cy="148" rx="58" ry="36" fill="none" stroke="#1f6a40" stroke-width="15"/>
<ellipse cx="100" cy="148" rx="58" ry="36" fill="none" stroke="#3aa468" stroke-width="9" stroke-dasharray="10 5"/>
<circle cx="52" cy="160" r="5" fill="#e63950" stroke="${INK}" stroke-width="2"/><circle cx="62" cy="170" r="5" fill="#e63950" stroke="${INK}" stroke-width="2"/><circle cx="148" cy="160" r="5" fill="#e63950" stroke="${INK}" stroke-width="2"/>
<path class="o" d="M92 178 L100 168 L108 178 L100 184Z" fill="#c0283d"/></g>`);

animals.bunny = () => wrap(`
<ellipse class="o" cx="100" cy="160" rx="46" ry="32" fill="#c0283d"/>
<path d="M62 150 h76 M56 164 h88 M62 178 h76" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85"/>
<g transform="translate(100 164)">${star(0, 0, 11, '#fff')}</g>
<path class="o" d="M64 70 Q54 10 76 8 Q96 8 90 66Z" fill="#fff7fb"/><path class="n" d="M70 62 Q64 22 76 18 Q86 20 82 60Z" fill="#ffc2d4"/>
<path class="o" d="M136 70 Q146 10 124 8 Q104 8 110 66Z" fill="#fff7fb"/><path class="n" d="M130 62 Q136 22 124 18 Q114 20 118 60Z" fill="#ffc2d4"/>
<ellipse class="o" cx="100" cy="100" rx="58" ry="50" fill="#fff7fb"/>
${eyes(76, 124, 98)}${cheeks(60, 140, 114)}
<path class="o" d="M94 106 Q100 102 106 106 Q100 114 94 106Z" fill="#ff7a95"/>${smile(100, 112, 8)}
<path d="M80 118 l-14 2 M80 122 l-14 8 M120 118 l14 2 M120 122 l14 8" stroke="${INK}" stroke-width="2" opacity=".5" stroke-linecap="round"/>
<path class="o" d="M70 140 Q100 152 130 140 L130 150 Q100 162 70 150Z" fill="#fff"/>`);

animals.cat = () => wrap(`
<ellipse class="o" cx="100" cy="162" rx="40" ry="28" fill="#8e9bb0"/><path d="M146 160 Q184 150 176 118" fill="none" class="o" stroke="#8e9bb0" stroke-width="12"/><path d="M146 160 Q184 150 176 118" fill="none" stroke="#8e9bb0" stroke-width="8" stroke-linecap="round"/>
<path class="o" d="M46 42 L74 66 L36 88Z" fill="#8e9bb0"/><path class="o" d="M154 42 L126 66 L164 88Z" fill="#8e9bb0"/>
<path class="o" d="M40 100 Q40 54 100 56 Q160 54 160 100 Q160 146 100 146 Q40 146 40 100Z" fill="#8e9bb0"/>
<path d="M92 58 v14 M100 58 v18 M108 58 v14" stroke="#6c7a92" stroke-width="5" stroke-linecap="round"/>
<ellipse class="n" cx="100" cy="124" rx="24" ry="18" fill="#e8edf5"/>
${eyes(76, 124, 98)}${cheeks(60, 140, 116)}
<path class="o" d="M94 112 L106 112 L100 119Z" fill="#ff7a95"/><path class="o" d="M100 119 Q100 128 90 128 M100 119 Q100 128 110 128" fill="none"/>
<path d="M70 118 l-26 -4 M70 124 l-26 6 M130 118 l26 -4 M130 124 l26 6" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
<path class="o" d="M42 88 L8 70 L36 108Z" fill="#8e9bb0"/><path class="o" d="M158 88 L192 70 L164 108Z" fill="#8e9bb0"/>
<path class="n" d="M38 90 L18 78 L34 102Z" fill="#ffc2d4"/><path class="n" d="M162 90 L182 78 L166 102Z" fill="#ffc2d4"/>
<path class="o" d="M56 62 Q100 14 144 62 Q100 48 56 62Z" fill="#2e8b57"/><circle class="o" cx="100" cy="24" r="6" fill="#ffd34d"/>
<path class="o" d="M124 38 L142 22 L150 52Z" fill="#c0283d" opacity="0"/>`);

animals.corgi = () => wrap(`
<ellipse class="o" cx="100" cy="162" rx="42" ry="28" fill="#e9a04c"/><ellipse class="n" cx="100" cy="170" rx="22" ry="16" fill="#fff"/>
<path d="M60 36 Q44 12 30 10 M52 24 Q40 22 30 28 M140 36 Q156 12 170 10 M148 24 Q160 22 170 28" fill="none" stroke="#7a4a28" stroke-width="7" stroke-linecap="round"/>
<path d="M60 36 Q44 12 30 10 M52 24 Q40 22 30 28 M140 36 Q156 12 170 10 M148 24 Q160 22 170 28" fill="none" stroke="#d09a5c" stroke-width="3" stroke-linecap="round"/>
<path class="o" d="M44 94 L40 36 L88 62Z" fill="#e9a04c"/><path class="o" d="M156 94 L160 36 L112 62Z" fill="#e9a04c"/>
<path class="n" d="M48 82 L47 48 L76 64Z" fill="#ffc9a0"/><path class="n" d="M152 82 L153 48 L124 64Z" fill="#ffc9a0"/>
<path class="o" d="M38 102 Q38 58 100 58 Q162 58 162 102 Q162 148 100 148 Q38 148 38 102Z" fill="#e9a04c"/>
<path class="n" d="M88 60 Q100 56 112 60 L116 112 Q100 150 84 112Z" fill="#fff"/>
<path class="n" d="M38 116 Q60 150 100 148 Q140 150 162 116 Q150 132 130 132 L70 132 Q50 132 38 116Z" fill="#fff"/>
${eyes(74, 126, 98)}${cheeks(58, 142, 116)}
<ellipse class="o" cx="100" cy="116" rx="9" ry="6.5" fill="${INK}"/>
<path class="o" d="M90 126 Q100 138 110 126 Q100 132 90 126Z" fill="#ff6a8a"/><path class="o" d="M100 122 v6" fill="none"/>`);

animals.hedgehog = () => wrap(`
<path class="o" d="M26 120 Q18 60 66 46 Q100 18 134 46 Q182 60 174 120 Q170 156 100 160 Q30 156 26 120Z" fill="#6b4a3a"/>
<g stroke="#4a3126" stroke-width="3.5" stroke-linecap="round"><path d="M36 100 l-12 -6 M40 76 l-12 -10 M58 56 l-8 -12 M84 40 l-4 -14 M112 38 l4 -14 M140 50 l10 -12 M160 72 l14 -8 M166 98 l14 -4"/></g>
<ellipse class="o" cx="100" cy="164" rx="40" ry="22" fill="#d9a77a"/>
<path class="o" d="M52 138 Q56 74 100 76 Q144 74 148 138 Q148 160 100 160 Q52 160 52 138Z" fill="#e8bd92"/>
<circle class="o" cx="62" cy="86" r="11" fill="#e8bd92"/><circle class="o" cx="138" cy="86" r="11" fill="#e8bd92"/>
${eyes(80, 120, 108, 7)}${cheeks(68, 132, 124)}
<ellipse class="o" cx="100" cy="124" rx="7" ry="5.5" fill="${INK}"/>${smile(100, 130, 7)}
<g transform="rotate(18 150 150)"><path d="M150 176 V126 Q150 106 130 108" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M150 176 V126 Q150 106 130 108" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
<path d="M150 170 l0 -8 M150 150 l0 -8 M150 132 l0 -6 M144 112 l-6 -2" stroke="#d32f45" stroke-width="9" stroke-linecap="butt" stroke-dasharray="6 9" fill="none"/></g>`);

animals.redpanda = () => wrap(`
<path class="o" d="M130 156 Q196 150 186 98 Q170 130 134 138Z" fill="#c8512a"/><path d="M168 128 l14 -14 M160 140 l22 -4" stroke="#7a2e18" stroke-width="5" stroke-linecap="round"/>
<ellipse class="o" cx="100" cy="162" rx="42" ry="28" fill="#8a3820"/>
<circle class="o" cx="50" cy="58" r="17" fill="#c8512a"/><circle cx="50" cy="58" r="8" fill="#fff"/><circle class="o" cx="150" cy="58" r="17" fill="#c8512a"/><circle cx="150" cy="58" r="8" fill="#fff"/>
<path class="o" d="M36 100 Q36 54 100 56 Q164 54 164 100 Q164 146 100 146 Q36 146 36 100Z" fill="#c8512a"/>
<path class="n" d="M44 100 Q56 74 84 80 Q100 120 100 130 Q70 140 52 126Z" fill="#fff"/><path class="n" d="M156 100 Q144 74 116 80 Q100 120 100 130 Q130 140 148 126Z" fill="#fff"/>
<path d="M76 108 Q70 122 66 132 M124 108 Q130 122 134 132" fill="none" stroke="#7a2e18" stroke-width="5" stroke-linecap="round"/>
${eyes(78, 122, 98, 7)}<ellipse class="o" cx="100" cy="114" rx="7" ry="5.5" fill="${INK}"/>${smile(100, 120, 8)}
<g transform="translate(100 168)"><rect class="o" x="-22" y="-14" width="44" height="34" rx="4" fill="#2e8b57"/><rect x="-5" y="-14" width="10" height="34" fill="#ffd34d" stroke="${INK}" stroke-width="2.5"/><rect x="-22" y="-2" width="44" height="9" fill="#ffd34d" stroke="${INK}" stroke-width="2.5"/>
<path class="o" d="M0 -14 Q-16 -34 -22 -20 Q-10 -12 0 -14 Q10 -12 22 -20 Q16 -34 0 -14Z" fill="#ffd34d"/></g>`);

// ---------- PIRATES (chibi humans) ----------
const skin = '#ffd9b8';
const humanBase = (bodyFill, extra = '') => `
<path class="o" d="M64 188 L66 140 Q100 128 134 140 L136 188Z" fill="${bodyFill}"/>${extra}`;
const face = (cheekY = 118) => `${eyes(80, 120, 106, 7.5)}${cheeks(66, 134, cheekY)}`;
const pirates = {};

pirates.captain = () => wrap(`
<path class="o" d="M60 188 L62 142 Q100 128 138 142 L140 188Z" fill="#d32f45"/><path d="M100 134 V188" stroke="${INK}" stroke-width="3"/>
<path class="o" d="M62 168 H138 V188 H62Z" fill="#2f5fa8"/>
<path class="o" d="M62 146 Q34 150 28 128" fill="none" stroke="${skin}" stroke-width="14"/><path class="o" d="M62 146 Q34 150 28 128" fill="none" stroke="${skin}" stroke-width="9"/>
<path class="o" d="M138 146 Q168 148 176 168" fill="none" stroke="${skin}" stroke-width="14"/><path class="o" d="M138 146 Q168 148 176 168" fill="none" stroke="${skin}" stroke-width="9"/>
<circle class="o" cx="28" cy="126" r="9" fill="${skin}"/><circle class="o" cx="177" cy="170" r="9" fill="${skin}"/>
<circle class="o" cx="100" cy="98" r="52" fill="${skin}"/>
<path class="o" d="M48 92 Q48 46 100 44 Q152 46 152 92 Q140 66 100 66 Q60 66 48 92Z" fill="#1d1a1f"/>
<path d="M82 128 Q100 146 118 128 Q100 136 82 128Z" class="o" fill="#fff"/>
<path class="n" d="M86 126 Q100 142 114 126Z" fill="#fff"/><path class="o" d="M82 126 Q100 148 118 126" fill="#9c2236" stroke-linejoin="round"/>
${face(120)}<path class="o" d="M54 100 l-2 0" />
<path class="o" d="M82 108 q-2 -3 0 0" fill="none"/>
<path d="M62 104 Q70 112 62 120" fill="none" stroke="#d94a4a" stroke-width="2.5" stroke-linecap="round" opacity="0"/>
<path class="o" d="M44 62 Q60 16 124 22 Q158 28 156 74 Q100 50 44 62Z" fill="#d32f45"/>
<path class="o" d="M44 62 Q100 48 156 74 L154 86 Q100 62 42 74Z" fill="#fff"/>
<path class="o" d="M124 22 Q158 14 168 52 Q152 34 138 38Z" fill="#d32f45"/>${pom(168, 54, 11)}`,
  '');

pirates.swordsman = () => wrap(`
<g transform="rotate(-24 100 150)"><rect class="o" x="146" y="40" width="9" height="110" rx="3" fill="#dfe8f5"/><rect class="o" x="140" y="148" width="21" height="7" rx="2" fill="#ffd34d"/><rect class="o" x="146" y="155" width="9" height="20" rx="2" fill="#2e8b57"/>
<path d="M142 50 q-8 6 0 12 q8 6 0 12 q-8 6 0 12 q8 6 0 12" fill="none" stroke="#2fbf71" stroke-width="3" stroke-dasharray="3 3"/></g>
<g transform="rotate(24 100 150)"><rect class="o" x="45" y="40" width="9" height="110" rx="3" fill="#dfe8f5"/><rect class="o" x="39" y="148" width="21" height="7" rx="2" fill="#ffd34d"/><rect class="o" x="45" y="155" width="9" height="20" rx="2" fill="#2e8b57"/>
<path d="M58 50 q8 6 0 12 q-8 6 0 12 q8 6 0 12 q-8 6 0 12" fill="none" stroke="#e63950" stroke-width="3" stroke-dasharray="3 3"/></g>
<path class="o" d="M62 188 L64 142 Q100 130 136 142 L138 188Z" fill="#f4f0e4"/>
<path class="o" d="M62 166 H138 V188 H62Z" fill="#2e8b57"/>
<path class="o" d="M66 150 Q42 160 40 178" fill="none" stroke="${skin}" stroke-width="13"/><path class="o" d="M134 150 Q158 160 160 178" fill="none" stroke="${skin}" stroke-width="13"/>
<circle class="o" cx="100" cy="100" r="50" fill="${skin}"/>
<path class="o" d="M50 98 Q46 44 100 46 Q154 44 150 98 Q140 70 112 72 Q100 60 88 72 Q60 70 50 98Z" fill="#2fa65b"/>
<path d="M104 62 l4 -14 M116 66 l8 -10 M90 64 l-4 -12" stroke="#2fa65b" stroke-width="7" stroke-linecap="round"/>
<path class="o" d="M120 86 l8 6" stroke="${INK}" fill="none" opacity="0"/>
${eyes(80, 120, 106, 7)}<path d="M72 92 l16 4 M128 92 l-16 4" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>${cheeks(66, 134, 120)}
<path class="o" d="M88 124 Q100 130 112 124" fill="none"/>
<path class="o" d="M54 78 Q100 30 146 78" fill="none" stroke="#c0283d" stroke-width="9" opacity="0"/>
<path class="o" d="M52 76 Q100 50 148 76 L148 88 Q100 64 52 88Z" fill="#c0283d"/><circle cx="76" cy="76" r="3" fill="#fff"/><circle cx="100" cy="72" r="3" fill="#fff"/><circle cx="124" cy="76" r="3" fill="#fff"/>`);

pirates.navigator = () => wrap(`
<g transform="rotate(14 168 120)"><path d="M168 186 V54" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M168 186 V54" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M168 180 V160 M168 150 V130 M168 120 V100 M168 90 V70" stroke="#d32f45" stroke-width="8" stroke-dasharray="9 11" fill="none"/>
<path d="M168 54 Q168 34 148 38" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M168 54 Q168 34 148 38" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/></g>
<path class="o" d="M62 188 L64 142 Q100 130 136 142 L138 188Z" fill="#2e8b57"/>
<path d="M78 160 l8 8 l-8 8 M118 160 l-8 8 l8 8" stroke="#fff" stroke-width="4" fill="none" opacity=".7" stroke-linecap="round"/>
<path class="o" d="M66 150 Q44 156 40 176" fill="none" stroke="${skin}" stroke-width="13"/><path class="o" d="M134 150 Q150 156 156 172" fill="none" stroke="${skin}" stroke-width="13"/>
<circle class="o" cx="100" cy="100" r="50" fill="${skin}"/>
<path class="o" d="M46 104 Q36 44 100 40 Q164 44 154 104 L148 140 Q138 150 132 120 Q130 80 100 74 Q70 80 68 120 Q62 150 52 140Z" fill="#ff8a1f"/>
<path class="n" d="M70 82 Q100 66 130 82 Q116 70 100 70 Q84 70 70 82Z" fill="#ffb25c"/>
${eyes(80, 120, 106, 7)}<path d="M70 94 q8 -6 16 -2 M130 94 q-8 -6 -16 -2" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>${cheeks(66, 134, 120)}
<path class="o" d="M90 124 Q100 134 110 124" fill="#c0283d"/>
<g transform="translate(100 150)"><path class="o" d="M-30 0 Q0 14 30 0 L26 14 Q0 28 -26 14Z" fill="#fff"/><path d="M-12 8 l4 10 M0 10 l4 10 M12 8 l4 10" stroke="#d32f45" stroke-width="4"/></g>`);

pirates.sniper = () => wrap(`
<path class="o" d="M62 188 L64 142 Q100 130 136 142 L138 188Z" fill="#e6b84a"/><path class="o" d="M62 166 H138 V188 H62Z" fill="#7a5a3a"/>
<path d="M66 150 Q46 160 44 176" class="o" fill="none" stroke="${skin}" stroke-width="13"/>
<path d="M134 148 Q156 136 168 112" class="o" fill="none" stroke="${skin}" stroke-width="13"/>
<g transform="translate(172 96)"><path class="o" d="M0 20 V-6 M0 -6 L-14 -24 M0 -6 L14 -24" fill="none" stroke="#7a4a28" stroke-width="7"/><path d="M-14 -24 Q0 -2 14 -24" fill="none" stroke="#c0283d" stroke-width="4"/>
<circle class="o" cx="-4" cy="-8" r="6" fill="#e63950"/><circle class="o" cx="6" cy="-6" r="5" fill="#ffd34d"/><circle class="o" cx="0" cy="-14" r="5" fill="#2f9bd8"/></g>
<circle class="o" cx="100" cy="100" r="48" fill="#e8c29b"/>
<path class="o" d="M50 98 Q40 44 60 40 Q70 22 90 36 Q110 18 128 36 Q150 26 156 52 Q166 70 150 98 Q146 66 100 66 Q56 66 50 98Z" fill="#241b1e"/>
<path class="o" d="M56 66 Q100 50 144 66 L144 76 Q100 62 56 76Z" fill="#d9a21b"/><circle class="o" cx="80" cy="66" r="9" fill="#9fd8f0"/><circle class="o" cx="120" cy="66" r="9" fill="#9fd8f0"/>
${eyes(82, 118, 98, 7)}${cheeks(66, 134, 116)}
<path class="o" d="M100 100 Q100 140 128 140 Q132 130 112 124 Q106 112 100 100Z" fill="#e8c29b"/>
<path class="o" d="M82 128 Q94 136 106 128" fill="none"/>`);

pirates.chef = () => wrap(`
<path class="o" d="M62 188 L64 142 Q100 130 136 142 L138 188Z" fill="#24304a"/>
<path class="o" d="M76 142 L124 142 L128 188 L72 188Z" fill="#d6a15e"/>
<circle cx="100" cy="158" r="4" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="100" cy="172" r="4" fill="#fff" stroke="${INK}" stroke-width="2"/>
<path d="M82 154 q6 6 12 0 M106 154 q6 6 12 0" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
<path class="o" d="M86 134 L100 142 L114 134" fill="#fff"/><path class="o" d="M96 142 L100 156 L104 142Z" fill="#d32f45"/>
<path class="o" d="M66 150 Q44 160 42 178" fill="none" stroke="${skin}" stroke-width="13"/><path class="o" d="M134 150 Q156 160 158 178" fill="none" stroke="${skin}" stroke-width="13"/>
<circle class="o" cx="100" cy="102" r="48" fill="${skin}"/>
<path class="o" d="M52 98 Q50 70 66 62 Q100 76 132 62 Q150 70 148 98 Q144 74 120 76 Q100 70 82 78 Q58 76 52 98Z" fill="#f6d35a"/>
<path class="o" d="M66 62 Q56 20 82 28 Q92 6 112 26 Q142 14 136 56 Q100 70 66 62Z" fill="#fff"/><rect class="o" x="66" y="56" width="68" height="12" rx="5" fill="#fff"/>
${eyes(82, 118, 106, 7)}<path d="M72 94 q8 -5 14 -1 M128 94 q-8 -5 -14 -1" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>${cheeks(66, 134, 120)}
<path class="o" d="M88 124 Q100 132 112 124" fill="none"/>`);

pirates.doctor = () => wrap(`
<path class="o" d="M126 184 L132 110 Q128 90 150 96" fill="none" stroke="#8a5a3a" stroke-width="9" opacity="0"/>
<ellipse class="o" cx="100" cy="164" rx="40" ry="26" fill="#a8693d"/><ellipse class="n" cx="100" cy="172" rx="20" ry="14" fill="#f3d9b1"/>
<g transform="translate(150 160)"><rect class="o" x="-20" y="-14" width="40" height="30" rx="6" fill="#7a4a28"/><path d="M-8 -14 V-20 H8 V-14" fill="none" stroke="${INK}" stroke-width="3"/><path d="M-4 -4 h8 M0 -8 v8" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>
<path d="M66 50 Q50 28 36 26 M58 38 Q46 36 38 42 M134 50 Q150 28 164 26 M142 38 Q154 36 162 42" fill="none" stroke="#7a4a28" stroke-width="6" stroke-linecap="round"/>
<ellipse class="o" cx="44" cy="84" rx="13" ry="18" transform="rotate(-30 44 84)" fill="#a8693d"/><ellipse class="o" cx="156" cy="84" rx="13" ry="18" transform="rotate(30 156 84)" fill="#a8693d"/>
<ellipse class="o" cx="100" cy="102" rx="56" ry="50" fill="#b9794a"/><ellipse class="n" cx="100" cy="120" rx="28" ry="20" fill="#f3d9b1"/>
${eyes(78, 122, 98, 9)}${cheeks(62, 138, 114)}
<ellipse class="o" cx="100" cy="112" rx="8" ry="6" fill="#2f9bd8"/>${smile(100, 120, 8)}
<path class="o" d="M64 66 Q100 20 136 66Z" fill="#ff9ec4"/><rect class="o" x="62" y="62" width="76" height="12" rx="6" fill="#fff"/>
<path d="M96 38 h8 M100 34 v8" stroke="#c0283d" stroke-width="5" stroke-linecap="round" transform="translate(0 6)"/>
<path class="o" d="M52 138 Q100 164 148 138 L146 154 Q100 180 54 154Z" fill="#d32f45"/>
<path class="o" d="M124 158 l12 26 l-14 4 l-8 -26z" fill="#d32f45"/><path d="M68 148 l8 14 M88 156 l8 14 M108 156 l8 14" stroke="#ff7a8a" stroke-width="4" stroke-linecap="round" opacity=".7"/>`);

// ---------- RACERS (cars, facing right, big windshield eyes) ----------
const wheel = (cx, cy, r = 16, rim = '#e9eef7') =>
  `<g class="wheel" style="transform-origin:${cx}px ${cy}px"><circle class="o" cx="${cx}" cy="${cy}" r="${r}" fill="#2b2b33"/><circle cx="${cx}" cy="${cy}" r="${r * 0.55}" fill="${rim}" stroke="${INK}" stroke-width="2.5"/><path d="M${cx - r * 0.5} ${cy} h${r} M${cx} ${cy - r * 0.5} v${r}" stroke="${INK}" stroke-width="2.5"/></g>`;
const windEyes = (x, y, w = 50, h = 34, pupilDx = 3) =>
  `<g><rect class="o" x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#bfe6ff"/>
<circle cx="${x + w * 0.3}" cy="${y + h * 0.55}" r="8.5" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="${x + w * 0.7}" cy="${y + h * 0.55}" r="8.5" fill="#fff" stroke="${INK}" stroke-width="2.5"/>
<circle cx="${x + w * 0.3 + pupilDx}" cy="${y + h * 0.58}" r="4.5" fill="${INK}"/><circle cx="${x + w * 0.7 + pupilDx}" cy="${y + h * 0.58}" r="4.5" fill="${INK}"/></g>`;
const WHEELCSS = '.wheel{animation:spin .5s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}';
const racers = {};
const carWrap = (inner) => wrap(inner, WHEELCSS);

racers.redracer = () => carWrap(`
<path d="M120 36 Q132 14 150 10 M126 34 Q144 28 158 32" fill="none" stroke="#7a4a28" stroke-width="6" stroke-linecap="round"/><path d="M80 40 Q70 18 52 12 M76 36 Q58 30 44 36" fill="none" stroke="#7a4a28" stroke-width="6" stroke-linecap="round"/>
<path d="M120 36 Q132 14 150 10 M126 34 Q144 28 158 32 M80 40 Q70 18 52 12 M76 36 Q58 30 44 36" fill="none" stroke="#c88a55" stroke-width="2.5" stroke-linecap="round"/>
<path class="o" d="M14 150 Q14 118 40 112 L70 106 Q80 62 118 62 Q146 62 152 104 L178 112 Q192 118 192 150 Q192 166 176 166 L28 166 Q14 166 14 150Z" fill="#e63950"/>
<path class="n" d="M26 140 Q100 128 184 140 L184 148 Q100 138 26 150Z" fill="#fff" opacity=".85"/>
${windEyes(82, 68, 62, 36)}
<circle class="o" cx="190" cy="136" r="9" fill="#ff3b3b"/><circle cx="190" cy="136" r="16" fill="#ff6a6a" opacity=".35"><animate attributeName="opacity" values=".15;.6;.15" dur="1s" repeatCount="indefinite"/></circle>
<path class="o" d="M150 152 Q172 160 190 152" fill="none"/><path class="o" d="M18 130 h18 v10 h-18z" fill="#ffd34d"/>
<text x="104" y="148" font-size="22" font-weight="900" text-anchor="middle" fill="#fff" stroke="${INK}" stroke-width="1.5" font-family="sans-serif">95</text>
${wheel(52, 166)}${wheel(152, 166)}`);

racers.towtruck = () => carWrap(`
<g><path class="o" d="M6 164 L6 138 L18 126 H70 L78 164Z" fill="#c0283d"/><path class="o" d="M16 126 L22 114 H62 L70 126Z" fill="#e8465a"/>
<path class="o" d="M6 130 L-0 120" fill="none" stroke="#7a4a28" stroke-width="5" opacity="0"/>
<path class="o" d="M10 124 Q-4 110 4 98 M10 124 Q-10 120 -2 108" fill="none" stroke="#7a4a28" stroke-width="5" opacity="0"/>
<path d="M30 120 Q24 100 10 94 M34 118 Q40 98 56 92" fill="none" stroke="#7a4a28" stroke-width="5" stroke-linecap="round"/>
<path d="M30 120 Q24 100 10 94 M34 118 Q40 98 56 92" fill="none" stroke="#c88a55" stroke-width="2" stroke-linecap="round"/></g>
<path class="o" d="M70 164 L70 100 Q70 78 100 76 L130 76 Q146 80 150 104 L156 164Z" fill="#b5703f"/>
<path class="n" d="M72 150 L152 150 L154 164 L72 164Z" fill="#8c4f2a"/><circle cx="92" cy="140" r="6" fill="#7a4a28"/><circle cx="130" cy="150" r="5" fill="#7a4a28"/>
${windEyes(80, 82, 62, 34)}
<path class="o" d="M104 164 Q150 164 184 164 L186 150 Q186 124 160 118 L152 104" fill="#b5703f" opacity="0"/>
<path class="o" d="M130 164 L186 164 L186 144 Q186 130 170 128 L152 128Z" fill="#b5703f"/>
<path class="o" d="M96 98 L40 70 L34 84" fill="none" stroke="#8a8f99" stroke-width="7" stroke-linecap="round"/><path class="o" d="M34 84 q-8 8 0 14" fill="none" stroke="#ffd34d" stroke-width="5"/>
<circle class="o" cx="186" cy="146" r="7" fill="#ffe27a"/>
${wheel(100, 166, 17, '#d7c9b8')}${wheel(162, 166, 17, '#d7c9b8')}`);

racers.bluesports = () => carWrap(`
<path class="o" d="M14 152 Q14 124 44 118 L74 112 Q86 66 124 68 Q150 68 158 104 L182 112 Q194 120 194 150 Q194 166 178 166 L30 166 Q14 166 14 152Z" fill="#2f6fe0"/>
<path class="n" d="M30 144 Q100 134 186 142 L186 150 Q100 144 30 152Z" fill="#cfe4ff" opacity=".8"/>
${windEyes(86, 74, 60, 34)}
<g><circle cx="186" cy="138" r="14" fill="none" stroke="#1f6a40" stroke-width="7"/><circle cx="186" cy="138" r="14" fill="none" stroke="#3aa468" stroke-width="4" stroke-dasharray="6 3"/><circle cx="196" cy="144" r="3.5" fill="#e63950" stroke="${INK}" stroke-width="1.5"/><circle cx="178" cy="150" r="3.5" fill="#e63950" stroke="${INK}" stroke-width="1.5"/>
<path class="o" d="M184 124 l6 -7 l6 7 l-6 5z" fill="#e63950"/></g>
<path class="o" d="M168 150 H190" fill="none" opacity="0"/><circle class="o" cx="170" cy="128" r="7" fill="#fff6c9"/>
<path class="o" d="M24 118 h22 v8 h-22z" fill="#1d4fb0"/>
${wheel(54, 166)}${wheel(152, 166)}`);

racers.vintage = () => carWrap(`
<path class="o" d="M10 152 Q8 126 36 120 Q50 70 98 68 L136 70 Q156 74 164 108 Q192 112 194 140 Q196 166 172 166 L26 166 Q10 166 10 152Z" fill="#1d3a72"/>
<path class="o" d="M10 140 Q60 128 110 136 Q150 130 194 140" fill="none"/>
<path class="n" d="M34 122 Q60 110 90 116 L120 116" fill="none"/>
<path class="o" d="M30 128 Q20 150 30 166 L60 166 Q50 150 60 128Z" fill="#162c58"/><path class="o" d="M130 128 Q122 150 134 166 L176 166 Q168 150 176 130Z" fill="#162c58"/>
${windEyes(74, 74, 66, 36)}
<path class="o" d="M164 124 H188 V146 H164Z" fill="#cfd6e4"/><path d="M168 130 H184 M168 136 H184 M168 142 H184" stroke="${INK}" stroke-width="2"/>
<circle class="o" cx="176" cy="112" r="7" fill="#fff6c9"/>
<path class="o" d="M80 118 Q110 150 150 128 L148 142 Q110 170 78 138Z" fill="#c0283d"/><path d="M92 128 l6 12 M110 134 l6 12 M128 130 l6 10" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
<path class="o" d="M62 120 Q40 136 38 152 L52 156 Q56 140 72 128Z" fill="#c0283d"/>
${wheel(48, 166, 17, '#e9eef7')}${wheel(150, 166, 17, '#e9eef7')}`);

racers.forklift = () => carWrap(`
<path class="o" d="M152 168 V28 H168 V168" fill="#9aa3b2"/><path class="o" d="M152 150 H200 V158 H152Z" fill="#9aa3b2"/><path class="o" d="M152 168 H200 V176 H152Z" fill="#b7c0d0"/>
<g><rect class="o" x="10" y="92" width="130" height="74" rx="10" fill="#d32f45"/><rect x="62" y="92" width="26" height="74" fill="#ffd34d" stroke="${INK}" stroke-width="3"/><rect x="10" y="118" width="130" height="18" fill="#ffd34d" stroke="${INK}" stroke-width="3"/>
<path class="o" d="M75 92 Q54 56 44 76 Q60 94 75 92 Q92 94 108 76 Q96 56 75 92Z" fill="#ffd34d"/><circle class="o" cx="75" cy="88" r="7" fill="#ffd34d"/></g>
<g><rect class="o" x="104" y="104" width="44" height="40" rx="10" fill="#bfe6ff"/>
<circle cx="116" cy="124" r="7" fill="#fff" stroke="${INK}" stroke-width="2.2"/><circle cx="136" cy="124" r="7" fill="#fff" stroke="${INK}" stroke-width="2.2"/><circle cx="119" cy="126" r="3.6" fill="${INK}"/><circle cx="139" cy="126" r="3.6" fill="${INK}"/></g>
<path class="o" d="M108 104 V80 H146 V104" fill="none" stroke="${INK}" stroke-width="4"/><path d="M110 82 H144" stroke="#ff9d2e" stroke-width="6" stroke-linecap="round"/>
${wheel(40, 166, 17)}${wheel(120, 166, 14)}`);

const catalog = [
  ['reindeer', 'Reindeer', 'animals', '#b9794a', animals.reindeer],
  ['penguin', 'Scarf Penguin', 'animals', '#3d5a99', animals.penguin],
  ['polarbear', 'Santa Polar Bear', 'animals', '#8fb7e8', animals.polarbear],
  ['fox', 'Earmuff Fox', 'animals', '#f08a2c', animals.fox],
  ['owl', 'Wreath Owl', 'animals', '#9a6a45', animals.owl],
  ['bunny', 'Sweater Bunny', 'animals', '#ff8fb1', animals.bunny],
  ['cat', 'Elf Cat', 'animals', '#8e9bb0', animals.cat],
  ['corgi', 'Antler Corgi', 'animals', '#e9a04c', animals.corgi],
  ['hedgehog', 'Candy Cane Hedgehog', 'animals', '#8a6a55', animals.hedgehog],
  ['redpanda', 'Gift Red Panda', 'animals', '#c8512a', animals.redpanda],
  ['captain', 'Rubber Captain', 'pirates', '#d32f45', pirates.captain],
  ['swordsman', 'Tinsel Swordsman', 'pirates', '#2fa65b', pirates.swordsman],
  ['navigator', 'Candy Cane Navigator', 'pirates', '#ff8a1f', pirates.navigator],
  ['sniper', 'Ornament Sniper', 'pirates', '#e6b84a', pirates.sniper],
  ['chef', 'Gingerbread Chef', 'pirates', '#f6d35a', pirates.chef],
  ['doctor', 'Doctor Reindeer', 'pirates', '#ff9ec4', pirates.doctor],
  ['redracer', 'Antler Racer', 'racers', '#e63950', racers.redracer],
  ['towtruck', 'Sleigh Tow Truck', 'racers', '#b5703f', racers.towtruck],
  ['bluesports', 'Wreath Sports Car', 'racers', '#2f6fe0', racers.bluesports],
  ['vintage', 'Scarf Vintage Racer', 'racers', '#1d3a72', racers.vintage],
  ['forklift', 'Present Forklift', 'racers', '#d32f45', racers.forklift],
];

const manifest = [...require('./office-pack.json')];
for (const [id, name, tab, color, fn] of catalog) {
  fs.writeFileSync(path.join(OUT, id + '.svg'), fn());
  manifest.push({ id, name, tab, color, file: `/assets/avatars/${id}.svg` });
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(require('./portrait-pack')(manifest), null, 2));
console.log(`wrote ${manifest.length + 1} avatars to ${OUT}`);
