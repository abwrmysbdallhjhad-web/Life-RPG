/* =========================================================
   MIRSAD — Avatar Studio v3
   Layered 2D cartoon characters
   ========================================================= */

function darkenHex(hex, factor = 0.82) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#334155';

  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));

  return `rgb(${r},${g},${b})`;
}

function avatarColor(value, fallback) {
  return /^#[0-9a-fA-F]{6}$/.test(String(value || '')) ? value : fallback;
}

const DEFAULT_AVATAR = {
  gender: 'boy',
  skinTone: '#E8B892',
  face: 'smile',
  eyes: 'round',
  eyebrows: 'natural',
  hairStyle: 'messy_brown',
  hairColor: '#563522',
  shirt: 'cardigan',
  shirtColor: '#89939A',
  pants: 'jeans',
  pantsColor: '#243B5A',
  shoes: 'sneakers',
  shoesColor: '#E8E8E5',
  accessory: 'none',
  background: 'slate_night',
  aura: 'none'
};

const SKIN_TONES = [
  '#F7D7BE', '#E8B892', '#D59D72',
  '#B97C52', '#8D5836', '#5C3824'
];

const HAIR_COLORS = [
  '#232024', '#4A3123', '#7A4E2D',
  '#C49A6C', '#9E3A32', '#D7A46D', '#94A3B8'
];

const CLOTH_COLORS = [
  '#2E4366', '#1E293B', '#B47B2B',
  '#1F6F69', '#6B3447', '#4B5563',
  '#E2E8F0', '#E9AFC2', '#89939A',
  '#111827', '#D9E2E8'
];

const FACE_OPTIONS = [
  { id: 'smile', name: 'ابتسامة هادئة' },
  { id: 'confident', name: 'ابتسامة واثقة' },
  { id: 'focused', name: 'تركيز' },
  { id: 'calm', name: 'هادئ' }
];

const EYE_OPTIONS = [
  { id: 'classic', name: 'كلاسيكي' },
  { id: 'sharp', name: 'حاد' },
  { id: 'soft', name: 'ناعم' },
  { id: 'round', name: 'واسع' }
];

const EYEBROW_OPTIONS = [
  { id: 'natural', name: 'طبيعي' },
  { id: 'bold', name: 'عريض' },
  { id: 'arched', name: 'مقوس' }
];

function getSkillLevel(user, skillId) {
  const s = user?.skills?.find(x => x.id === skillId);
  return s ? s.level : 1;
}

/* الملابس والعناصر القابلة للفتح */

const COSMETICS = {
  hairStyle: [
    { id: 'messy_brown', name: 'مبعثر شبابي', req: () => true },
    { id: 'short_wave', name: 'متموج قصير', req: () => true },
    { id: 'neat_side', name: 'مرتب جانبي', req: () => true },
    { id: 'curly_crown', name: 'مجعد كثيف', req: u => u.totalSessions >= 3, label: '3 جلسات' },
    { id: 'long_flow', name: 'طويل منسدل', req: () => true },
    { id: 'shoulder_bob', name: 'قصة متوسطة', req: () => true },
    { id: 'ponytail', name: 'ذيل حصان', req: u => u.totalSessions >= 2, label: 'جلستان' },
    { id: 'hijab', name: 'حجاب أنيق', req: () => true },
    { id: 'scholar_bun', name: 'كعكة مرتبة', req: u => u.overallLevel >= 3, label: 'المستوى الكلي 3' }
  ],

  shirt: [
    { id: 'tshirt', name: 'قميص أساسي', req: () => true },
    { id: 'hoodie', name: 'هودي', req: () => true },
    { id: 'cardigan', name: 'كارديغان', req: () => true },
    { id: 'sweatshirt', name: 'كنزة واسعة', req: () => true },
    { id: 'varsity', name: 'جاكيت جامعي', req: u => u.totalSessions >= 2, label: 'جلستان' },
    { id: 'tracksuit', name: 'سترة رياضية', req: u => u.totalSessions >= 1, label: 'أول جلسة' },
    { id: 'blouse', name: 'بلوزة', req: () => true },
    { id: 'blazer', name: 'سترة رسمية', req: u => u.skills.some(s => s.level >= 2), label: 'أي مهارة م2' },
    { id: 'coder_jacket', name: 'معطف المبرمج', req: u => getSkillLevel(u, 'programming') >= 3, label: 'البرمجة م3' },
    { id: 'master_cloak', name: 'عباءة المرصد', req: u => u.overallLevel >= 6, label: 'المستوى الكلي 6' }
  ],

  pants: [
    { id: 'jeans', name: 'جينز مستقيم', req: () => true },
    { id: 'joggers', name: 'بنطال رياضي', req: () => true },
    { id: 'cargo', name: 'كارغو بجيوب', req: u => u.skills.filter(s => s.count > 0).length >= 3, label: '3 مهارات مختلفة' },
    { id: 'wide_leg', name: 'واسع الساقين', req: () => true },
    { id: 'tailored', name: 'بنطال أنيق', req: () => true }
  ],

  shoes: [
    { id: 'sneakers', name: 'سنيكرز', req: () => true },
    { id: 'high_top', name: 'حذاء مرتفع', req: () => true },
    { id: 'boots', name: 'حذاء رحّالة', req: u => u.totalSessions >= 1, label: 'أول جلسة' }
  ],

  accessory: [
    { id: 'none', name: 'بدون', req: () => true },
    { id: 'glasses', name: 'نظارة', req: () => true },
    { id: 'scarf', name: 'وشاح', req: u => u.totalSessions >= 1, label: 'أول جلسة' },
    { id: 'headphones', name: 'سماعات رأس', req: u => getSkillLevel(u, 'programming') >= 5, label: 'البرمجة م5' },
    { id: 'backpack', name: 'حقيبة ظهر', req: () => true },
    { id: 'shoulder_bag', name: 'حقيبة كتف', req: () => true },
    { id: 'cap', name: 'قبعة', req: () => true },
    { id: 'book', name: 'كتب دراسية', req: u => getSkillLevel(u, 'math') >= 2, label: 'الرياضيات م2' },
    { id: 'laurel', name: 'إكليل الإتقان', req: u => u.overallLevel >= 5, label: 'المستوى الكلي 5' }
  ],

  background: [
    { id: 'slate_night', name: 'سماء الليل', req: () => true },
    { id: 'amber_dusk', name: 'غسق نحاسي', req: () => true },
    { id: 'observatory', name: 'المرصد الفلكي', req: u => u.overallLevel >= 4, label: 'المستوى الكلي 4' }
  ],

  aura: [
    { id: 'none', name: 'بدون هالة', req: () => true },
    { id: 'brass', name: 'هالة النحاس', req: u => u.totalSessions >= 5, label: '5 جلسات' },
    { id: 'jade', name: 'هالة التركيز', req: u => u.overallLevel >= 5, label: 'المستوى الكلي 5' },
    { id: 'constellation', name: 'مدار النجوم', req: u => u.skills.filter(s => s.count > 0).length >= 5, label: '5 مهارات مختلفة' }
  ]
};

/* الخلفيات */

function getAvatarBackgroundCss(key) {
  if (key === 'amber_dusk')
    return 'radial-gradient(circle at 50% 28%,#68503f 0%,#29283b 58%,#111827 100%)';

  if (key === 'observatory')
    return 'radial-gradient(circle at 50% 28%,#34336b 0%,#171d3c 60%,#090d18 100%)';

  return 'radial-gradient(circle at 50% 28%,#455a70 0%,#24354b 58%,#111827 100%)';
}

function renderAvatarAuraHtml(aura) {
  const colors = {
    brass: 'rgba(238,184,83,.28)',
    jade: 'rgba(75,220,190,.25)',
    constellation: 'rgba(174,151,255,.28)'
  };

  return colors[aura]
    ? `<div style="position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 48%,${colors[aura]},transparent 68%)"></div>`
    : '';
}

function renderOrbitSvg(aura) {
  if (aura !== 'constellation') return '';

  return `<g fill="none" stroke="#f4d58a" opacity=".65">
    <ellipse cx="120" cy="155" rx="91" ry="27" stroke-dasharray="4 6" transform="rotate(-13 120 155)"/>
    <circle cx="35" cy="135" r="3" fill="#f4d58a"/>
    <circle cx="204" cy="164" r="3" fill="#8de4d1"/>
  </g>`;
}

/* الشعر الخلفي */

function renderHairBackSvg(c) {
  const h = avatarColor(c.hairColor, '#563522');

  if (['long_flow', 'shoulder_bob', 'ponytail'].includes(c.hairStyle)) {
    return `<path d="M76 87 Q65 105 70 151 L76 190 Q85 201 94 184 L92 116
      M164 87 Q175 105 170 151 L164 190 Q155 201 146 184 L148 116"
      fill="${h}" stroke="${darkenHex(h,.72)}" stroke-width="2"/>`;
  }

  if (c.hairStyle === 'hijab') {
    return `<path d="M72 91 Q67 49 120 39 Q173 49 168 91 L176 176 Q151 198 120 194 Q89 198 64 176Z"
      fill="#7895a7" stroke="#526d80" stroke-width="2.5"/>
      <path d="M75 95 Q120 126 165 95 Q160 149 145 176 Q120 192 95 176 Q80 149 75 95Z"
      fill="#91aabd" opacity=".8"/>`;
  }

  if (c.hairStyle === 'scholar_bun')
    return `<circle cx="120" cy="43" r="19" fill="${h}"/>`;

  return '';
}

/* الشعر الأمامي */

function renderHairFrontSvg(c) {
  const h = avatarColor(c.hairColor, '#563522');
  const hi = darkenHex(h, 1.28);
  let d = '';

  switch (c.hairStyle) {
    case 'messy_brown':
      d = `<path d="M81 91 Q68 62 91 49 L88 38 L105 45 Q119 26 132 43 L145 35 L144 53 Q171 65 159 96 Q151 75 137 72 Q126 80 111 68 Q99 83 81 91Z" fill="${h}"/>
      <path d="M92 56 Q107 39 123 49 M132 53 L145 49" stroke="${hi}" stroke-width="5" stroke-linecap="round" opacity=".55" fill="none"/>`;
      break;

    case 'short_wave':
      d = `<path d="M79 94 Q69 58 95 43 Q125 25 151 49 Q169 67 159 94 Q148 74 132 73 Q111 82 99 70 Q88 77 79 94Z" fill="${h}"/>`;
      break;

    case 'neat_side':
      d = `<path d="M78 94 Q70 54 102 42 Q144 27 160 66 Q143 55 123 60 Q102 59 78 94Z" fill="${h}"/>
      <path d="M112 44 Q129 34 148 48" fill="none" stroke="${hi}" stroke-width="4" opacity=".55" stroke-linecap="round"/>`;
      break;

    case 'curly_crown':
      d = `<g fill="${h}">
        <circle cx="86" cy="66" r="17"/>
        <circle cx="105" cy="49" r="19"/>
        <circle cx="128" cy="45" r="19"/>
        <circle cx="148" cy="61" r="18"/>
        <circle cx="158" cy="78" r="13"/>
      </g>`;
      break;

    case 'long_flow':
    case 'shoulder_bob':
      d = `<path d="M76 94 Q68 49 103 39 Q143 27 161 62 Q169 77 160 105 Q151 78 139 68 Q115 84 96 68 Q87 80 76 94Z" fill="${h}"/>
      <path d="M85 80 Q91 54 109 50" stroke="${hi}" stroke-width="4" fill="none" opacity=".45" stroke-linecap="round"/>`;
      break;

    case 'ponytail':
      d = `<path d="M77 93 Q68 51 104 39 Q145 26 162 66 Q168 81 158 96 Q146 69 130 67 Q105 82 77 93Z" fill="${h}"/>
      <path d="M158 77 Q185 92 177 133 Q170 153 159 158 Q169 121 148 102Z" fill="${h}"/>`;
      break;

    case 'hijab':
      d = `<path d="M75 99 Q73 47 120 42 Q167 47 165 99 Q148 80 138 74 Q119 88 101 74 Q86 82 75 99Z" fill="#607f93"/>`;
      break;

    case 'scholar_bun':
      d = `<path d="M77 94 Q70 51 105 40 Q145 28 162 69 Q167 82 158 96 Q143 69 126 69 Q102 80 77 94Z" fill="${h}"/>`;
      break;
  }

  return d;
}

/* الوجه */

function renderFaceSvg(c) {
  const skin = avatarColor(c.skinTone, '#E8B892');
  const shadow = darkenHex(skin, .84);
  const eyeY = 88;

  const eyes = c.eyes === 'sharp'
    ? `<path d="M91 ${eyeY}q9 -8 18 0q-9 8 -18 0 M132 ${eyeY}q9 -8 18 0q-9 8 -18 0" fill="#fff"/>
       <circle cx="100" cy="${eyeY}" r="4" fill="#243044"/>
       <circle cx="141" cy="${eyeY}" r="4" fill="#243044"/>`
    : `<ellipse cx="101" cy="${eyeY}" rx="6" ry="${c.eyes === 'round' ? 8 : 6.5}" fill="#fff"/>
       <ellipse cx="141" cy="${eyeY}" rx="6" ry="${c.eyes === 'round' ? 8 : 6.5}" fill="#fff"/>
       <ellipse cx="102" cy="${eyeY}" rx="3.5" ry="4.5" fill="#243044"/>
       <ellipse cx="142" cy="${eyeY}" rx="3.5" ry="4.5" fill="#243044"/>
       <circle cx="103" cy="${eyeY-2}" r="1.5" fill="#fff"/>
       <circle cx="143" cy="${eyeY-2}" r="1.5" fill="#fff"/>`;

  const browStroke = c.eyebrows === 'bold' ? 4 : 2.8;

  const brows = `<path d="M91 76 Q101 ${c.eyebrows === 'arched' ? 68 : 73} 111 76
    M131 76 Q141 ${c.eyebrows === 'arched' ? 68 : 73} 151 76"
    stroke="${avatarColor(c.hairColor,'#563522')}" stroke-width="${browStroke}"
    stroke-linecap="round" fill="none"/>`;

  const mouth = c.face === 'focused'
    ? `<path d="M108 119 Q120 116 132 119" stroke="#8c4e43" stroke-width="2.5" fill="none" stroke-linecap="round"/>`
    : c.face === 'calm'
      ? `<path d="M108 117 Q120 123 132 117" stroke="#8c4e43" stroke-width="2.5" fill="none" stroke-linecap="round"/>`
      : `<path d="M105 114 Q120 ${c.face === 'confident' ? 135 : 132} 135 114 Q120 125 105 114Z" fill="#a84f50"/>
         <path d="M109 116 Q120 123 131 116" fill="none" stroke="#fff0e9" stroke-width="2"/>`;

  return `<g>
    <path d="M105 132 L104 154 Q120 165 136 154 L135 132Z" fill="${shadow}"/>
    <ellipse cx="78" cy="96" rx="9" ry="13" fill="${shadow}"/>
    <ellipse cx="162" cy="96" rx="9" ry="13" fill="${shadow}"/>
    <ellipse cx="120" cy="94" rx="37" ry="49" fill="${skin}" stroke="${shadow}" stroke-width="1.2"/>
    <ellipse cx="91" cy="111" rx="8" ry="4" fill="#e78c83" opacity=".25"/>
    <ellipse cx="149" cy="111" rx="8" ry="4" fill="#e78c83" opacity=".25"/>
    ${brows}
    ${eyes}
    <path d="M120 94 L116 106 Q120 110 124 106" stroke="${shadow}" stroke-width="2" fill="none" stroke-linecap="round"/>
    ${mouth}
  </g>`;
}

/* الأرجل والبناطيل */

function renderLegsSvg(c) {
  const pants = avatarColor(c.pantsColor, '#243B5A');
  const seam = darkenHex(pants, .78);

  let legs = '';

  if (c.pants === 'wide_leg') {
    legs = `<path d="M88 211 L119 211 L116 315 Q102 322 82 315 L79 239Z
      M121 211 L151 211 L161 239 L158 315 Q138 322 124 315Z"
      fill="${pants}" stroke="${seam}" stroke-width="2"/>`;
  } else if (c.pants === 'joggers') {
    legs = `<path d="M88 211 L119 211 L116 310 Q104 318 88 310 L84 238Z
      M121 211 L151 211 L156 238 L152 310 Q136 318 124 310Z"
      fill="${pants}" stroke="${seam}" stroke-width="2"/>
      <path d="M88 306 Q102 313 116 306 L116 316 Q101 323 87 315Z
      M124 306 Q138 313 153 306 L153 315 Q138 323 124 316Z"
      fill="${seam}"/>`;
  } else {
    legs = `<path d="M88 211 L119 211 L116 315 Q101 321 84 315 L82 239Z
      M121 211 L151 211 L158 239 L156 315 Q139 321 124 315Z"
      fill="${pants}" stroke="${seam}" stroke-width="2"/>`;
  }

  const pockets = c.pants === 'cargo'
    ? `<path d="M84 244 h22 v25 h-22z M137 244 h19 v25 h-19z"
       fill="${seam}" stroke="${pants}" stroke-width="1.5"/>`
    : '';

  return `${legs}${pockets}
    <path d="M101 218 L100 298 M139 218 L140 298"
      stroke="#ffffff" opacity=".12" stroke-width="1.5"/>`;
}

/* الأحذية */

function renderShoesSvg(c) {
  const color = avatarColor(c.shoesColor, '#E8E8E5');
  const dark = darkenHex(color, .72);
  const high = c.shoes === 'high_top';
  const boot = c.shoes === 'boots';

  return `<g>
    <path d="${high
      ? 'M83 300 L111 300 L113 326 Q109 333 79 330 Q73 326 78 319Z'
      : boot
        ? 'M84 296 L111 296 L113 327 Q108 334 78 330 Q73 326 78 318Z'
        : 'M84 307 L111 307 L114 325 Q108 333 78 329 Q73 325 78 318Z'}"
      fill="${color}" stroke="${dark}" stroke-width="2"/>

    <path d="${high
      ? 'M125 300 L153 300 L159 319 Q165 325 157 330 L127 331 Q121 327 125 320Z'
      : boot
        ? 'M125 296 L153 296 L159 319 Q165 325 157 330 L127 331 Q121 327 125 320Z'
        : 'M125 307 L153 307 L159 319 Q165 325 157 330 L127 331 Q121 327 125 320Z'}"
      fill="${color}" stroke="${dark}" stroke-width="2"/>

    <path d="M78 324 Q95 329 112 324 M126 325 Q143 330 160 324"
      stroke="#fff" stroke-width="3" stroke-linecap="round"/>

    <path d="M91 311l13 8 M133 311l13 8"
      stroke="${dark}" stroke-width="1.8"/>
  </g>`;
}

/* الملابس العلوية */

function renderOutfitSvg(c) {
  const shirt = avatarColor(c.shirtColor, '#89939A');
  const dark = darkenHex(shirt, .72);
  const light = darkenHex(shirt, 1.18);
  const skin = avatarColor(c.skinTone, '#E8B892');

  const arms = `<path d="M87 157 Q73 165 70 199 L65 239 Q66 250 75 249 Q82 247 83 237 L94 184Z
    M153 157 Q167 165 170 199 L175 239 Q174 250 165 249 Q158 247 157 237 L146 184Z"
    fill="${skin}" stroke="${darkenHex(skin,.82)}" stroke-width="1.5"/>`;

  let body = `<path d="M86 151 Q98 143 120 143 Q142 143 154 151 L160 218 Q120 231 80 218Z"
    fill="${shirt}" stroke="${dark}" stroke-width="2"/>`;

  let details = '';

  if (c.shirt === 'tshirt' || c.shirt === 'blouse') {
    details = `<path d="M91 151 Q120 170 149 151 L155 169 Q120 188 85 169Z"
      fill="${light}" opacity=".28"/>
      <path d="M105 147 Q120 161 135 147" fill="none" stroke="${dark}" stroke-width="3"/>`;
  }

  else if (c.shirt === 'hoodie') {
    details = `<path d="M99 146 Q120 177 141 146" fill="none" stroke="${dark}" stroke-width="8"/>
      <path d="M112 163v27 M128 163v27" stroke="#f0f1ed" stroke-width="2" opacity=".8"/>
      <path d="M97 194h46l3 13H94Z" fill="${dark}" opacity=".65"/>`;
  }

  else if (c.shirt === 'cardigan') {
    details = `<path d="M105 146 L108 220 M135 146 L132 220" stroke="${light}" stroke-width="4"/>
      <path d="M108 147 L120 165 L132 147" fill="#f2eee7" stroke="${dark}" stroke-width="1.5"/>
      <path d="M111 178v3 M129 178v3 M111 193v3 M129 193v3"
      stroke="${dark}" stroke-width="2.5" stroke-linecap="round"/>`;
  }

  else if (c.shirt === 'sweatshirt') {
    details = `<path d="M91 151 Q120 169 149 151" stroke="${light}" stroke-width="3" fill="none"/>
      <path d="M82 211 Q120 222 158 211" stroke="${dark}" stroke-width="7" fill="none"/>`;
  }

  else if (c.shirt === 'varsity' || c.shirt === 'tracksuit') {
    details = `<path d="M120 150v69" stroke="${dark}" stroke-width="3"/>
      <path d="M87 157 L104 151 L112 169 L94 180Z M153 157 L136 151 L128 169 L146 180Z"
      fill="${light}" opacity=".9"/>
      <path d="M82 209 Q120 221 158 209" stroke="${dark}" stroke-width="5" fill="none"/>
      <path d="M89 160h15 M136 160h15" stroke="#f4f4ef" stroke-width="3"/>`;
  }

  else if (c.shirt === 'blazer') {
    details = `<path d="M103 146 L120 173 L137 146 L149 157 L139 218 L101 218 L91 157Z" fill="${light}"/>
      <path d="M103 146 L120 173 L111 190 L94 158Z M137 146 L120 173 L129 190 L146 158Z" fill="${dark}"/>
      <path d="M120 173v42" stroke="${dark}" stroke-width="2"/>`;
  }

  else if (c.shirt === 'coder_jacket') {
    details = `<path d="M120 148v69" stroke="#2dd4bf" stroke-width="3"/>
      <path d="M91 180h15 M134 180h15" stroke="#2dd4bf" stroke-width="2"/>`;
  }

  else if (c.shirt === 'master_cloak') {
    details = `<path d="M86 153 Q120 175 154 153 L166 260 Q120 278 74 260Z"
      fill="#202d49" stroke="#d5a64b" stroke-width="2"/>
      <path d="M88 153L120 181L152 153" stroke="#e8bd68" stroke-width="3" fill="none"/>`;
  }

  const sleeves = `<path d="M88 153 Q78 155 75 171 L69 209 Q76 216 87 212 L101 167Z
    M152 153 Q162 155 165 171 L171 209 Q164 216 153 212 L139 167Z"
    fill="${shirt}" stroke="${dark}" stroke-width="2"/>`;

  const cuff = `<path d="M69 207q8 5 18 0 M153 207q10 5 18 0"
    stroke="${light}" stroke-width="5" fill="none"/>`;

  const hands = `<ellipse cx="72" cy="247" rx="8" ry="10" fill="${skin}"/>
    <ellipse cx="168" cy="247" rx="8" ry="10" fill="${skin}"/>`;

  return `${arms}${sleeves}${body}${details}${cuff}${hands}`;
}

/* الإكسسوارات */

function renderAccessorySvg(c) {
  const a = c.accessory;

  if (a === 'glasses')
    return `<g fill="none" stroke="#384454" stroke-width="2.8">
      <rect x="88" y="81" width="25" height="19" rx="7"/>
      <rect x="127" y="81" width="25" height="19" rx="7"/>
      <path d="M113 88h14 M88 87l-7 -3 M152 87l7 -3"/>
    </g>`;

  if (a === 'headphones')
    return `<g fill="none" stroke="#34445a" stroke-width="7">
      <path d="M78 91 Q78 35 120 35 Q162 35 162 91"/>
      <rect x="72" y="82" width="12" height="28" rx="5" fill="#52677e"/>
      <rect x="156" y="82" width="12" height="28" rx="5" fill="#52677e"/>
    </g>`;

  if (a === 'scarf')
    return `<path d="M98 145 Q120 159 142 145 L139 160 Q120 172 101 160Z" fill="#b75b43"/>
      <path d="M130 157l13 2l-3 39l-13 -2Z" fill="#d77a5b"/>`;

  if (a === 'backpack')
    return `<g>
      <path d="M75 157 Q63 161 63 185 L65 222 Q70 232 88 224 L91 171Z
      M165 157 Q177 161 177 185 L175 222 Q170 232 152 224 L149 171Z"
      fill="#648c86" stroke="#3c655f" stroke-width="3"/>
      <path d="M67 194h17v24H67Z M153 194h17v24h-17Z" fill="#86aaa1"/>
    </g>`;

  if (a === 'shoulder_bag')
    return `<g fill="none" stroke="#6b927e" stroke-width="5">
      <path d="M83 151 Q58 185 76 236"/>
      <path d="M64 211 Q78 201 94 214 L91 248 Q75 255 62 244Z"
      fill="#86a995" stroke="#557c69" stroke-width="2"/>
    </g>`;

  if (a === 'cap')
    return `<path d="M79 72 Q84 34 121 35 Q155 37 162 74 Q122 63 79 72Z"
      fill="#d8a6bd" stroke="#a97d95" stroke-width="2"/>
      <path d="M120 68 Q151 61 171 75 Q149 85 121 77Z" fill="#c18fa8"/>`;

  if (a === 'book')
    return `<g transform="rotate(-7 164 196)">
      <rect x="148" y="169" width="23" height="53" rx="2" fill="#5d9a82" stroke="#315e52" stroke-width="2"/>
      <rect x="153" y="165" width="23" height="53" rx="2" fill="#e6c46f" stroke="#b28e42" stroke-width="2"/>
      <path d="M158 176h13 M158 182h13" stroke="#fff7df" stroke-width="2"/>
    </g>`;

  if (a === 'laurel')
    return `<g fill="none" stroke="#e6bd68" stroke-width="4">
      <path d="M82 74Q67 50 91 40 M158 74Q173 50 149 40"/>
      <path d="M81 60l-8 -8 M86 49l-2 -10 M159 60l8 -8 M154 49l2 -10"/>
    </g>`;

  return '';
}

function renderAvatar2D(cfg, portrait = false) {
  const c = { ...DEFAULT_AVATAR, ...(cfg || {}) };

  c.gender = c.gender === 'girl' ? 'girl' : 'boy';
  c.skinTone = avatarColor(c.skinTone, DEFAULT_AVATAR.skinTone);
  c.hairColor = avatarColor(c.hairColor, DEFAULT_AVATAR.hairColor);
  c.shirtColor = avatarColor(c.shirtColor, DEFAULT_AVATAR.shirtColor);
  c.pantsColor = avatarColor(c.pantsColor, DEFAULT_AVATAR.pantsColor);
  c.shoesColor = avatarColor(c.shoesColor, DEFAULT_AVATAR.shoesColor);

  const viewBox = portrait ? '34 20 172 190' : '0 0 240 350';

  const background = getAvatarBackgroundCss(c.background);
  const aura = renderAvatarAuraHtml(c.aura);

  const hairBack = renderHairBackSvg(c);
  const hairFront = renderHairFrontSvg(c);

  const bag = ['backpack', 'shoulder_bag'].includes(c.accessory)
    ? renderAccessorySvg(c)
    : '';

  const legs = renderLegsSvg(c);
  const shoes = renderShoesSvg(c);
  const outfit = renderOutfitSvg(c);
  const face = renderFaceSvg(c);

  const hairCap = c.hairStyle === 'hijab' ? '' : hairFront;

  const neckAccessory = c.accessory === 'scarf'
    ? renderAccessorySvg(c)
    : '';

  const book = c.accessory === 'book'
    ? renderAccessorySvg(c)
    : '';

  const headAccessory = ['glasses', 'headphones', 'cap', 'laurel'].includes(c.accessory)
    ? renderAccessorySvg(c)
    : '';

  return `<div class="avatar-box" style="background:${background};position:relative">
    ${aura}

    <svg viewBox="${viewBox}" width="100%" height="100%"
      style="position:relative;z-index:2;display:block"
      role="img"
      aria-label="${c.gender === 'girl' ? 'شخصية فتاة' : 'شخصية ولد'}">

      ${!portrait ? '<ellipse cx="120" cy="337" rx="56" ry="8" fill="rgba(0,0,0,.24)"/>' : ''}

      ${renderOrbitSvg(c.aura)}
      ${hairBack}
      ${bag}
      ${legs}
      ${shoes}
      ${outfit}
      ${neckAccessory}
      ${book}
      ${face}
      ${hairCap}
      ${headAccessory}

    </svg>
  </div>`;
}
