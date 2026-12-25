/* =========================================================
   avatar.js — نظام الشخصية الكامل في ملف واحد:
   1. دالة تظليل الألوان
   2. الإعدادات الافتراضية والألوان والعناصر القابلة للفتح
   3. الخلفيات والهالات ومدار النجوم
   4. الشعر (خلفية وأمامية)
   5. السراويل والأحذية
   6. الملابس والأزياء والعباءة والأذرع
   7. الوجه والبشرة والعيون والحاجبان والتعبير
   8. الإكسسوارات (العنق والرأس)
   9. دالة التجميع النهائية renderAvatar2D()
   ========================================================= */

// 1) دالة تظليل الألوان
function darkenHex(hex, factor = 0.82) {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor));
  return `rgb(${r},${g},${b})`;
}

// 2) الإعدادات الافتراضية ولوحات الألوان والعناصر
const DEFAULT_AVATAR = {
  skinTone: '#E8B892',
  face: 'smile',
  eyes: 'classic',
  eyebrows: 'natural',
  hairStyle: 'short_wave',
  hairColor: '#232024',
  shirt: 'tshirt',
  shirtColor: '#2E4366',
  pants: 'jeans',
  pantsColor: '#1E293B',
  shoes: 'sneakers',
  shoesColor: '#334155',
  accessory: 'none',
  background: 'slate_night',
  aura: 'none',
};

const SKIN_TONES = ['#F7D7BE', '#E8B892', '#D59D72', '#B97C52', '#8D5836', '#5C3824'];
const HAIR_COLORS = ['#232024', '#4A3123', '#7A4E2D', '#C49A6C', '#9E3A32', '#94A3B8'];
const CLOTH_COLORS = ['#2E4366', '#1E293B', '#B47B2B', '#1F6F69', '#6B3447', '#4B5563', '#E2E8F0'];

const FACE_OPTIONS = [
  { id: 'smile', name: 'ابتسامة هادئة' },
  { id: 'confident', name: 'ثقة وتفاؤل' },
  { id: 'focused', name: 'تركيز عميق' },
  { id: 'calm', name: 'سكينة' },
];
const EYE_OPTIONS = [
  { id: 'classic', name: 'كلاسيكي' },
  { id: 'sharp', name: 'حاد' },
  { id: 'soft', name: 'دافئ' },
  { id: 'round', name: 'واسع' },
];
const EYEBROW_OPTIONS = [
  { id: 'natural', name: 'طبيعي' },
  { id: 'bold', name: 'عريض' },
  { id: 'arched', name: 'مقوس' },
];

function getSkillLevel(user, skillId) {
  const s = user?.skills?.find((x) => x.id === skillId);
  return s ? s.level : 1;
}

const COSMETICS = {
  hairStyle: [
    { id: 'short_wave', name: 'متموج قصير', req: () => true },
    { id: 'neat_side', name: 'مرتب جانبي', req: () => true },
    { id: 'hijab', name: 'حجاب أنيق', req: () => true },
    { id: 'long_flow', name: 'طويل منسدل', req: () => true },
    { id: 'curly_crown', name: 'مجعد كثيف', req: (u) => u.totalSessions >= 3, label: '3 جلسات' },
    { id: 'scholar_bun', name: 'تسريحة الباحث', req: (u) => u.overallLevel >= 3, label: 'المستوى الكلي 3' },
  ],
  shirt: [
    { id: 'tshirt', name: 'قميص أساسي', req: () => true },
    { id: 'hoodie', name: 'سترة مريحة', req: () => true },
    { id: 'blazer', name: 'سترة رسمية', req: (u) => u.skills.some((s) => s.level >= 2), label: 'أي مهارة م2' },
    { id: 'coder_jacket', name: 'معطف المبرمج', req: (u) => getSkillLevel(u, 'programming') >= 3, label: 'البرمجة م3' },
    { id: 'math_robe', name: 'رداء الرياضيات', req: (u) => getSkillLevel(u, 'math') >= 10, label: 'الرياضيات م10' },
    { id: 'master_cloak', name: 'عباءة المرصد', req: (u) => u.overallLevel >= 6, label: 'المستوى الكلي 6' },
  ],
  pants: [
    { id: 'jeans', name: 'بنطال كلاسيكي', req: () => true },
    { id: 'tailored', name: 'بنطال أنيق', req: () => true },
    { id: 'cargo', name: 'بنطال استكشاف', req: (u) => u.skills.filter((s) => s.count > 0).length >= 3, label: '3 مهارات مختلفة' },
  ],
  shoes: [
    { id: 'sneakers', name: 'حذاء رياضي', req: () => true },
    { id: 'boots', name: 'حذاء رحّالة', req: (u) => u.totalSessions >= 1, label: 'أول جلسة' },
  ],
  accessory: [
    { id: 'none', name: 'بدون', req: () => true },
    { id: 'glasses', name: 'نظارة دائرية', req: () => true },
    { id: 'scarf', name: 'وشاح دافئ', req: (u) => u.totalSessions >= 1, label: 'أول جلسة' },
    { id: 'headphones', name: 'سماعة المبرمج', req: (u) => getSkillLevel(u, 'programming') >= 5, label: 'البرمجة م5' },
    { id: 'monocle', name: 'عدسة الفلكي', req: (u) => getSkillLevel(u, 'math') >= 5 || getSkillLevel(u, 'physics') >= 5, label: 'رياضيات/فيزياء م5' },
    { id: 'laurel', name: 'إكليل الإتقان', req: (u) => u.overallLevel >= 5, label: 'المستوى الكلي 5' },
  ],
  background: [
    { id: 'slate_night', name: 'سماء الليل', req: () => true },
    { id: 'amber_dusk', name: 'غسق نحاسي', req: () => true },
    { id: 'observatory', name: 'المرصد الفلكي', req: (u) => u.overallLevel >= 4, label: 'المستوى الكلي 4' },
  ],
  aura: [
    { id: 'none', name: 'بدون هالة', req: () => true },
    { id: 'brass', name: 'هالة النحاس', req: (u) => u.totalSessions >= 5, label: '5 جلسات' },
    { id: 'jade', name: 'هالة التركيز', req: (u) => u.overallLevel >= 5, label: 'المستوى الكلي 5' },
    { id: 'constellation', name: 'مدار النجوم', req: (u) => u.skills.filter((s) => s.count > 0).length >= 5, label: '5 مهارات مختلفة' },
  ],
};

// 3) الخلفيات والهالات ومدار النجوم
function getAvatarBackgroundCss(bgKey) {
  if (bgKey === 'amber_dusk') {
    return 'radial-gradient(circle at 50% 20%, #4A3728 0%, #242338 55%, #0F1524 100%)';
  }
  if (bgKey === 'observatory') {
    return 'radial-gradient(circle at 50% 25%, #2B2957 0%, #11182C 65%, #090D18 100%)';
  }
  return 'radial-gradient(circle at 50% 25%, #233354 0%, #121B2E 58%, #0B101B 100%)';
}

function renderAvatarAuraHtml(aura) {
  if (!aura || aura === 'none') return '';
  const map = {
    brass: 'radial-gradient(circle at 50% 42%, rgba(229,169,59,0.28) 0%, transparent 62%)',
    jade: 'radial-gradient(circle at 50% 42%, rgba(45,212,191,0.26) 0%, transparent 62%)',
    constellation: 'radial-gradient(circle at 50% 42%, rgba(167,139,250,0.24) 0%, rgba(229,169,59,0.12) 40%, transparent 68%)',
  };
  return map[aura]
    ? `<div style="position:absolute;inset:0;pointer-events:none;background:${map[aura]}"></div>`
    : '';
}

function renderOrbitSvg(aura) {
  if (aura !== 'constellation') return '';
  return `
    <g opacity="0.72">
      <ellipse cx="110" cy="92" rx="66" ry="19" fill="none" stroke="#E5A93B" stroke-width="1.2" stroke-dasharray="4 4" transform="rotate(-12 110 92)" />
      <circle cx="52" cy="100" r="3" fill="#F3C76E" />
      <circle cx="170" cy="84" r="2.5" fill="#2DD4BF" />
      <circle cx="145" cy="40" r="2" fill="#EDF1F7" />
    </g>`;
}

// 4) تسريحات الشعر (خلفية وأمامية)
function renderHairBackSvg({ hairStyle, hairColor, shirtColor }) {
  const hair = hairColor || '#232024';
  const safeShirt = shirtColor || '#2E4366';
  const shirtDark = darkenHex(safeShirt, 0.78);

  if (hairStyle === 'long_flow') {
    return `<path d="M66 78 C60 112 58 148 64 166 C80 156 140 156 156 166 C162 148 160 112 154 78 Z" fill="${hair}" />`;
  }
  if (hairStyle === 'hijab') {
    return `<path d="M64 78 C62 110 56 148 72 158 C92 168 128 168 148 158 C164 148 158 110 156 78 C156 44 136 30 110 30 C84 30 64 44 64 78 Z" fill="${safeShirt}" stroke="${shirtDark}" stroke-width="2" />`;
  }
  if (hairStyle === 'scholar_bun') {
    return `<circle cx="110" cy="30" r="15" fill="${hair}" />`;
  }
  return '';
}

function renderHairFrontSvg({ hairStyle, hairColor, shirtColor }) {
  const hair = hairColor || '#232024';
  const hairHighlight = darkenHex(hair, 1.25);
  const shirtDark = darkenHex(shirtColor || '#2E4366', 0.78);

  switch (hairStyle) {
    case 'short_wave':
      return `<path d="M70 76 C68 48 84 32 110 32 C136 32 152 48 150 76 C146 62 136 52 122 54 C112 56 102 48 92 52 C82 56 74 64 70 76 Z" fill="${hair}" />`;
    case 'neat_side':
      return `<path d="M70 76 C68 46 86 30 112 31 C138 32 152 48 150 76 C145 58 130 47 104 49 C86 50 76 60 70 76 Z" fill="${hair}" />`;
    case 'curly_crown':
      return `<g fill="${hair}">
        <circle cx="84" cy="48" r="14"/><circle cx="102" cy="40" r="15"/><circle cx="122" cy="40" r="15"/>
        <circle cx="138" cy="50" r="14"/><circle cx="74" cy="64" r="11"/><circle cx="146" cy="64" r="11"/>
        <circle cx="110" cy="48" r="14" fill="${hairHighlight}" opacity="0.2"/>
      </g>`;
    case 'scholar_bun':
      return `<path d="M70 75 C70 46 86 34 110 34 C134 34 150 46 150 75 C144 58 128 50 110 52 C92 50 76 58 70 75 Z" fill="${hair}" />`;
    case 'long_flow':
      return `<path d="M68 78 C68 46 84 32 110 32 C136 32 152 46 152 78 C144 58 132 50 110 50 C88 50 76 58 68 78 Z" fill="${hair}" />`;
    case 'hijab':
      return `<path d="M68 78 C68 46 84 34 110 34 C136 34 152 46 152 78 C148 56 132 45 110 45 C88 45 72 56 68 78 Z" fill="${shirtDark}" />`;
    default:
      return '';
  }
}

// 5) السراويل والأحذية
function renderPantsShoesSvg({ pants = 'jeans', pantsColor = '#1E293B', shoes = 'sneakers', shoesColor = '#334155' }) {
  const pocket = darkenHex(pantsColor, 0.8);
  const cargo = pants === 'cargo'
    ? `<rect x="83" y="204" width="8" height="14" rx="2" fill="${pocket}"/><rect x="129" y="204" width="8" height="14" rx="2" fill="${pocket}"/>`
    : '';
  const tailored = pants === 'tailored'
    ? `<line x1="96.5" y1="190" x2="96.5" y2="232" stroke="rgba(255,255,255,0.08)" stroke-width="1.5"/><line x1="123.5" y1="190" x2="123.5" y2="232" stroke="rgba(255,255,255,0.08)" stroke-width="1.5"/>`
    : '';
  const shoesSvg = shoes === 'boots'
    ? `<path d="M83 230h25v15a3 3 0 01-4 3H80c-3 0-3-4 0-7z" fill="#5C3B28"/><path d="M112 230h25l3 11c3 3 3 7 0 7h-24a3 3 0 01-4-3z" fill="#5C3B28"/><rect x="83" y="232" width="25" height="3" fill="#E5A93B" opacity="0.65"/><rect x="112" y="232" width="25" height="3" fill="#E5A93B" opacity="0.65"/>`
    : `<path d="M84 234h24v12a2 2 0 01-5 2H79c-3 0-3-5 2-7z" fill="${shoesColor}"/><path d="M112 234h24l3 7c5 2 5 7 2 7h-24a2 2 0 01-5-2z" fill="${shoesColor}"/><line x1="78" y1="246" x2="107" y2="246" stroke="#E2E8F0" stroke-width="2.5" stroke-linecap="round"/><line x1="113" y1="246" x2="142" y2="246" stroke="#E2E8F0" stroke-width="2.5" stroke-linecap="round"/>`;

  return `
    <g>
      <rect x="86" y="188" width="21" height="48" rx="6" fill="${pantsColor}" />
      <rect x="113" y="188" width="21" height="48" rx="6" fill="${pantsColor}" />
      ${cargo}${tailored}${shoesSvg}
    </g>`;
}

// 6) العباءة والملابس والأذرع
function renderCloakBackSvg(shirt) {
  if (shirt !== 'master_cloak') return '';
  return `<path d="M66 130 C54 175 48 212 46 232 L174 232 C172 212 166 175 154 130 Z" fill="#19243B" stroke="#E5A93B" stroke-width="2" />`;
}

function renderOutfitSvg({ shirt = 'tshirt', shirtColor = '#2E4366', skinTone = '#E8B892' }) {
  const dark = darkenHex(shirtColor, 0.78);
  const armFill = shirt === 'tshirt' ? skinTone : shirtColor;
  const sleeves = shirt === 'tshirt'
    ? `<path d="M74 134 C66 138 62 146 61 154 L78 156 L82 142 Z" fill="${shirtColor}"/><path d="M146 134 C154 138 158 146 159 154 L142 156 L138 142 Z" fill="${shirtColor}"/>`
    : `<circle cx="68" cy="184" r="6.5" fill="${skinTone}"/><circle cx="152" cy="184" r="6.5" fill="${skinTone}"/>`;

  let details = `<path d="M94 124 C98 134 122 134 126 124" fill="none" stroke="${dark}" stroke-width="3" stroke-linecap="round"/>`;
  if (shirt === 'hoodie') {
    details = `<path d="M88 124 C95 138 125 138 132 124" fill="none" stroke="${dark}" stroke-width="6" stroke-linecap="round"/><line x1="102" y1="134" x2="102" y2="156" stroke="#EDF1F7" stroke-width="2" opacity="0.8"/><line x1="118" y1="134" x2="118" y2="156" stroke="#EDF1F7" stroke-width="2" opacity="0.8"/><path d="M88 168 L132 168 L134 185 L86 185 Z" fill="${dark}" opacity="0.55"/>`;
  } else if (shirt === 'blazer') {
    details = `<polygon points="94,124 126,124 110,164" fill="#EDF1F7"/><polygon points="94,124 110,164 88,150" fill="${dark}"/><polygon points="126,124 110,164 132,150" fill="${dark}"/><circle cx="110" cy="172" r="2.2" fill="#E5A93B"/><circle cx="110" cy="182" r="2.2" fill="#E5A93B"/>`;
  } else if (shirt === 'coder_jacket') {
    details = `<rect x="78" y="124" width="64" height="68" rx="4" fill="#172133"/><line x1="110" y1="126" x2="110" y2="192" stroke="#2DD4BF" stroke-width="2.5"/><path d="M86 144 L94 148 L86 152" fill="none" stroke="#2DD4BF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><line x1="120" y1="150" x2="132" y2="150" stroke="#E5A93B" stroke-width="2" stroke-linecap="round"/>`;
  } else if (shirt === 'math_robe') {
    details = `<rect x="76" y="124" width="68" height="68" rx="6" fill="#1E293B"/><path d="M90 124 L110 158 L130 124" fill="#E5A93B"/><path d="M94 124 L110 150 L126 124" fill="#0F172A"/><text x="110" y="178" text-anchor="middle" fill="#F3C76E" font-size="14" font-family="serif">π</text>`;
  } else if (shirt === 'master_cloak') {
    details = `<path d="M74 128 L110 144 L146 128 L142 192 L78 192 Z" fill="#1A2438"/><path d="M74 128 L110 144 L146 128" fill="none" stroke="#E5A93B" stroke-width="3.5" stroke-linecap="round"/><circle cx="110" cy="144" r="5" fill="#E5A93B"/>`;
  }

  return `
    <g>
      <path d="M74 134 C60 144 58 168 62 184 C65 190 74 188 76 181 C78 168 80 152 84 144" fill="${armFill}" />
      <path d="M146 134 C160 144 162 168 158 184 C155 190 146 188 144 181 C142 168 140 152 136 144" fill="${armFill}" />
      ${sleeves}
      <path d="M74 134 C76 128 88 124 110 124 C132 124 144 128 146 134 L142 192 L78 192 Z" fill="${shirtColor}" />
      ${details}
    </g>`;
}

// 7) الوجه والبشرة والعيون والحاجبان والتعبير
function renderFaceSvg({ skinTone = '#E8B892', hairStyle, hairColor = '#232024', eyebrows = 'natural', eyes = 'classic', face = 'smile' }) {
  const shadow = darkenHex(skinTone, 0.86);
  const ears = hairStyle === 'hijab'
    ? ''
    : `<ellipse cx="70" cy="84" rx="7" ry="10" fill="${shadow}"/><ellipse cx="150" cy="84" rx="7" ry="10" fill="${shadow}"/>`;

  const brows = eyebrows === 'bold'
    ? `<path d="M84 68 Q94 64 103 68M117 68 Q126 64 136 68" fill="none" stroke="${hairColor}" stroke-width="4.2" stroke-linecap="round"/>`
    : eyebrows === 'arched'
      ? `<path d="M85 69 Q94 61 103 67M117 67 Q126 61 135 69" fill="none" stroke="${hairColor}" stroke-width="2.8" stroke-linecap="round"/>`
      : `<path d="M85 68 Q94 65 103 68M117 68 Q126 65 135 68" fill="none" stroke="${hairColor}" stroke-width="2.8" stroke-linecap="round"/>`;

  let eyesSvg = `<ellipse cx="94" cy="79.5" rx="4.8" ry="5.2" fill="#1E293B"/><ellipse cx="126" cy="79.5" rx="4.8" ry="5.2" fill="#1E293B"/><circle cx="95.5" cy="77.6" r="1.5" fill="#fff"/><circle cx="127.5" cy="77.6" r="1.5" fill="#fff"/>`;
  if (eyes === 'round') {
    eyesSvg = `<circle cx="94" cy="79" r="6" fill="#fff"/><circle cx="126" cy="79" r="6" fill="#fff"/><circle cx="94" cy="79" r="3.4" fill="#1E293B"/><circle cx="126" cy="79" r="3.4" fill="#1E293B"/><circle cx="95.4" cy="77.5" r="1.3" fill="#fff"/><circle cx="127.4" cy="77.5" r="1.3" fill="#fff"/>`;
  } else if (eyes === 'sharp') {
    eyesSvg = `<path d="M87 79 Q94 74 101 79 Q94 83 87 79 Z" fill="#fff"/><path d="M119 79 Q126 74 133 79 Q126 83 119 79 Z" fill="#fff"/><circle cx="94" cy="79" r="2.8" fill="#1E293B"/><circle cx="126" cy="79" r="2.8" fill="#1E293B"/>`;
  } else if (eyes === 'soft') {
    eyesSvg = `<ellipse cx="94" cy="80" rx="5.2" ry="4.4" fill="#1E293B"/><ellipse cx="126" cy="80" rx="5.2" ry="4.4" fill="#1E293B"/><circle cx="95.5" cy="78.5" r="1.4" fill="#fff"/><circle cx="127.5" cy="78.5" r="1.4" fill="#fff"/>`;
  }

  const mouth = face === 'confident'
    ? `<path d="M97 99 Q110 107 124 96" fill="none" stroke="#6B3A2E" stroke-width="2.8" stroke-linecap="round"/>`
    : face === 'focused'
      ? `<line x1="100" y1="100" x2="120" y2="100" stroke="#6B3A2E" stroke-width="2.6" stroke-linecap="round"/>`
      : face === 'calm'
        ? `<path d="M100 99 Q110 104 120 99" fill="none" stroke="#6B3A2E" stroke-width="2.4" stroke-linecap="round"/>`
        : `<path d="M96 98 Q110 110 124 98" fill="none" stroke="#6B3A2E" stroke-width="2.8" stroke-linecap="round"/>`;

  return `
    <g>
      <rect x="99" y="106" width="22" height="22" rx="7" fill="${shadow}" />
      ${ears}
      <ellipse cx="110" cy="80" rx="38" ry="42" fill="${skinTone}" />
      <ellipse cx="86" cy="91" rx="7" ry="4" fill="#E07A70" opacity="0.22" />
      <ellipse cx="134" cy="91" rx="7" ry="4" fill="#E07A70" opacity="0.22" />
      ${brows}${eyesSvg}
      <path d="M110 83 L107.5 91 Q110 93 112.5 91" fill="none" stroke="${shadow}" stroke-width="2.2" stroke-linecap="round" />
      ${mouth}
    </g>`;
}

// 8) الإكسسوارات (العنق والرأس)
function renderNeckAccessorySvg(accessory) {
  if (accessory !== 'scarf') return '';
  return `<g>
    <path d="M84 120 C94 134 126 134 136 120 L138 132 C124 142 96 142 82 132 Z" fill="#B45309"/>
    <path d="M118 131 L128 130 L132 162 L119 160 Z" fill="#D97706"/>
    <line x1="119" y1="158" x2="132" y2="160" stroke="#FDE68A" stroke-width="2"/>
  </g>`;
}

function renderHeadAccessorySvg(accessory) {
  if (accessory === 'glasses') {
    return `<g fill="none" stroke="#E5A93B" stroke-width="2.4">
      <circle cx="94" cy="79.5" r="11.5" fill="rgba(255,255,255,0.08)"/>
      <circle cx="126" cy="79.5" r="11.5" fill="rgba(255,255,255,0.08)"/>
      <line x1="105.5" y1="79.5" x2="114.5" y2="79.5"/>
      <line x1="72" y1="76" x2="82.5" y2="78"/>
      <line x1="137.5" y1="78" x2="148" y2="76"/>
    </g>`;
  }
  if (accessory === 'monocle') {
    return `<g>
      <circle cx="126" cy="79.5" r="12" fill="rgba(243,199,110,0.14)" stroke="#F3C76E" stroke-width="2.6"/>
      <path d="M138 82 Q146 98 140 118" fill="none" stroke="#F3C76E" stroke-width="1.5" stroke-dasharray="2 2"/>
    </g>`;
  }
  if (accessory === 'headphones') {
    return `<g>
      <path d="M68 78 C68 38 152 38 152 78" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>
      <rect x="61" y="70" width="12" height="24" rx="5" fill="#1E293B" stroke="#2DD4BF" stroke-width="2"/>
      <rect x="147" y="70" width="12" height="24" rx="5" fill="#1E293B" stroke="#2DD4BF" stroke-width="2"/>
      <path d="M150 92 Q140 104 122 103" fill="none" stroke="#2DD4BF" stroke-width="2" stroke-linecap="round"/>
    </g>`;
  }
  if (accessory === 'laurel') {
    return `<g fill="#E5A93B">
      <path d="M76 58 Q70 46 80 38 Q84 48 76 58 Z"/><path d="M86 44 Q82 32 94 28 Q94 38 86 44 Z"/>
      <path d="M144 58 Q150 46 140 38 Q136 48 144 58 Z"/><path d="M134 44 Q138 32 126 28 Q126 38 134 44 Z"/>
      <circle cx="110" cy="30" r="4" fill="#F3C76E"/>
    </g>`;
  }
  return '';
}

// 9) الدالة الرئيسية لتجميع وعرض الشخصية
function renderAvatar2D(cfg, portrait = false) {
  const c = { ...DEFAULT_AVATAR, ...(cfg || {}) };
  const vb = portrait ? '40 16 140 140' : '0 0 220 265';
  const bgCss = getAvatarBackgroundCss(c.background);
  const auraHtml = renderAvatarAuraHtml(c.aura);

  return `
  <div class="avatar-box" style="background:${bgCss}">
    ${auraHtml}
    <svg viewBox="${vb}" width="100%" height="100%" style="position:relative;z-index:2" role="img" aria-label="الشخصية الثنائية الأبعاد">
      ${!portrait ? '<ellipse cx="110" cy="248" rx="48" ry="8" fill="rgba(0,0,0,0.35)"/>' : ''}
      ${renderOrbitSvg(c.aura)}
      ${renderCloakBackSvg(c.shirt)}
      ${renderHairBackSvg(c)}
      ${!portrait ? renderPantsShoesSvg(c) : ''}
      ${renderOutfitSvg(c)}
      ${renderNeckAccessorySvg(c.accessory)}
      ${renderFaceSvg(c)}
      ${renderHairFrontSvg(c)}
      ${renderHeadAccessorySvg(c.accessory)}
    </svg>
  </div>`;
}
