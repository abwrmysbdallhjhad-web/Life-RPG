const STORAGE_KEY = 'mirsad_static_v2';
const MAX_CUSTOM_SKILLS = 20;

const CORE_ABILITIES = [
  { id: 'knowledge', name: 'المعرفة', color: '#60A5FA', type: 'core' },
  { id: 'skills', name: 'المهارات', color: '#E5A93B', type: 'core' },
  { id: 'entertainment', name: 'الترفيه', color: '#F472B6', type: 'core' },
  { id: 'creativity', name: 'الإبداع', color: '#A78BFA', type: 'core' },
  { id: 'focus', name: 'التركيز', color: '#2DD4BF', type: 'core' },
];

const STARTER_SKILLS = [
  { id: 'math', name: 'الرياضيات', parentAbilityId: 'knowledge' },
  { id: 'physics', name: 'الفيزياء', parentAbilityId: 'knowledge' },
  { id: 'english', name: 'اللغة الإنجليزية', parentAbilityId: 'knowledge' },
  { id: 'chemistry', name: 'الكيمياء', parentAbilityId: 'knowledge' },
  { id: 'programming', name: 'البرمجة', parentAbilityId: 'skills' },
  { id: 'drawing', name: 'الرسم', parentAbilityId: 'skills' },
  { id: 'writing', name: 'الكتابة', parentAbilityId: 'skills' },
  { id: 'freefire', name: 'فري فاير', parentAbilityId: 'entertainment' },
  { id: 'chess', name: 'الشطرنج', parentAbilityId: 'entertainment' },
  { id: 'design', name: 'التصميم الجرافيكي', parentAbilityId: 'creativity' },
  { id: 'content', name: 'صناعة المحتوى', parentAbilityId: 'creativity' },
  { id: 'deep_focus', name: 'التركيز العميق', parentAbilityId: 'focus' },
];

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function uidGen() {
  return 'USR-' + Math.random().toString(36).slice(2, 10).toUpperCase();
}

function xpNeeded(level, kind) {
  if (kind === 'skill') return Math.round(75 * Math.pow(level, 1.45));
  if (kind === 'ability') return Math.round(140 * Math.pow(level, 1.4));
  return Math.round(160 * Math.pow(level, 1.5));
}

function gainXp(level, xp, added, kind) {
  let lv = level, cur = xp + added, up = false;
  while (cur >= xpNeeded(lv, kind)) {
    cur -= xpNeeded(lv, kind);
    lv += 1;
    up = true;
  }
  return { level: lv, xp: cur, up };
}

function calcRewards(duration) {
  return {
    skillXP: 20 + duration * 4,
    abilityXP: Math.round((20 + duration * 4) * 0.75),
    overallXP: 15 + duration * 3,
    points: 5 + duration,
  };
}

function loadStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return { users: raw.users || {}, currentUid: raw.currentUid || null };
  } catch {
    return { users: {}, currentUid: null };
  }
}

function saveStore(s) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

let store = loadStore();

let state = {
  nav: 'home',
  selectedSkillId: 'programming',
  mode: 'timer',
  duration: 3,
  radarMode: 'radar',
  avatarTab: 'face',
  filterAbility: 'all',
  filterSkill: 'all',
  compareResult: null,
  compareError: '',
};

let timerInterval = null;

function currentUser() {
  return store.currentUid ? store.users[store.currentUid] : null;
}

function applyDecayIfNeeded(u) {
  if (!u || !u.decayEnabled) return;

  const days = Math.floor((Date.now() - u.lastActiveAt) / 86400000);

  if (days > (u.graceDays || 3)) {
    const charge = days - (u.graceDays || 3);
    const loss = Math.min(
      u.developmentPoints,
      Math.round(u.developmentPoints * Math.min(0.3, charge * 0.03))
    );

    u.developmentPoints = Math.max(0, u.developmentPoints - loss);
    u.lastActiveAt = Date.now() - (u.graceDays || 3) * 86400000;
    saveStore(store);
  }
}

function radarSvg(axes, compareAxes = null, size = 320) {
  const count = axes.length;

  const maxVal = Math.max(
    5,
    ...axes.map((a) => a.level),
    ...(compareAxes ? compareAxes.map((a) => a.level) : [0])
  );

  const rounded = Math.ceil(maxVal / 5) * 5;
  const cx = size / 2, cy = size / 2, r = size * 0.34;

  const pt = (i, val, scale = 1) => {
    const ang = (Math.PI * 2 * i) / count - Math.PI / 2;
    const rad = val === null
      ? r * scale
      : r * Math.max(0.08, Math.min(1, val / rounded));

    return [
      cx + rad * Math.cos(ang),
      cy + rad * Math.sin(ang)
    ];
  };

  if (state.radarMode === 'bars' || count > 10) {
    return `<div class="stack" style="gap:10px">${axes.map((a, i) => {
      const pct = Math.min(100, Math.round((a.level / rounded) * 100));
      const cp = compareAxes ? compareAxes[i]?.level || 0 : null;

      return `<div>
        <div class="between" style="font-size:12px;margin-bottom:4px">
          <span>${esc(a.name)}</span>
          <span class="mono muted">${a.level.toFixed(1)}${cp !== null ? ' / ' + cp.toFixed(1) : ''}</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${Math.max(4, pct)}%;background:#e5a93b"></div>
        </div>
        ${cp !== null ? `<div class="bar-track" style="margin-top:4px;height:6px">
          <div class="bar-fill" style="width:${Math.max(4, Math.round((cp / rounded) * 100))}%;background:#2dd4bf"></div>
        </div>` : ''}
      </div>`;
    }).join('')}</div>`;
  }

  const rings = [0.25, 0.5, 0.75, 1].map((s) =>
    `<polygon points="${axes.map((_, i) => pt(i, null, s).join(',')).join(' ')}"
      fill="none" stroke="rgba(226,232,240,0.12)"/>`
  ).join('');

  const spokes = axes.map((_, i) => {
    const [x, y] = pt(i, null, 1);
    return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"
      stroke="rgba(226,232,240,0.12)"/>`;
  }).join('');

  const mainPoly = `<polygon
    points="${axes.map((a, i) => pt(i, a.level).join(',')).join(' ')}"
    fill="rgba(229,169,59,0.22)"
    stroke="#e5a93b"
    stroke-width="2.4"
    stroke-linejoin="round"/>`;

  const cmpPoly = compareAxes
    ? `<polygon points="${compareAxes.map((a, i) => pt(i, a.level).join(',')).join(' ')}"
        fill="rgba(45,212,191,0.16)"
        stroke="#2dd4bf"
        stroke-width="2"
        stroke-linejoin="round"/>`
    : '';

  const labels = axes.map((a, i) => {
    const [x, y] = pt(i, null, 1.24);

    return `<text x="${x}" y="${y - 4}" text-anchor="middle"
      fill="#edf1f7" font-size="11.5" font-weight="600">${esc(a.name)}</text>
      <text x="${x}" y="${y + 11}" text-anchor="middle"
      fill="#94a3b8" font-size="10" class="mono">م ${a.level.toFixed(1)}</text>`;
  }).join('');

  return `<svg viewBox="0 0 ${size} ${size}"
    style="width:100%;max-width:350px;display:block;margin:0 auto;overflow:visible">
    ${rings}${spokes}${cmpPoly}${mainPoly}${labels}
  </svg>`;
}

function renderModal(html) {
  document.getElementById('modal-root').innerHTML = html;
}

function closeModal() {
  document.getElementById('modal-root').innerHTML = '';
}

function openAuthModal(type) {
  renderModal(`
  <div class="modal-backdrop" onclick="if(event.target===this)closeModal()">
    <div class="modal-card">
      <div class="between">
        <h3>${type === 'register' ? 'إنشاء حساب جديد' : 'تسجيل الدخول'}</h3>
        <button class="btn btn-ghost btn-sm" onclick="closeModal()">إغلاق</button>
      </div>

      <div id="auth-err"></div>

      <form class="stack" onsubmit="handleAuth(event,'${type}')">
        ${type === 'register' ? '<input class="input" id="auth-name" placeholder="اسم المستخدم" required />' : ''}
        <input class="input" id="auth-email" type="email" dir="ltr" placeholder="name@example.com" required />
        <input class="input" id="auth-pass" type="password" dir="ltr" placeholder="كلمة المرور (6 أحرف+)" minlength="6" required />
        <button class="btn btn-primary" type="submit">
          ${type === 'register' ? 'إنشاء الحساب' : 'دخول'}
        </button>
      </form>

      <button class="btn btn-ghost btn-sm"
        onclick="openAuthModal('${type === 'register' ? 'login' : 'register'}')">
        ${type === 'register' ? 'لديك حساب؟ سجّل الدخول' : 'مستخدم جديد؟ أنشئ حسابك'}
      </button>
    </div>
  </div>`);
}

function handleAuth(e, type) {
  e.preventDefault();

  const email = document.getElementById('auth-email').value.trim().toLowerCase();
  const pass = document.getElementById('auth-pass').value;
  const errBox = document.getElementById('auth-err');

  if (type === 'register') {
    const name = document.getElementById('auth-name').value.trim();

    if (Object.values(store.users).some((u) => u.email === email)) {
      errBox.innerHTML = '<div class="alert">هذا البريد مسجل بالفعل.</div>';
      return;
    }

    const uid = uidGen();

    store.users[uid] = {
      uid,
      email,
      password: btoa(unescape(encodeURIComponent(pass))),
      username: name || 'مغامر',

      overallLevel: 1,
      overallXP: 0,
      developmentPoints: 0,
      totalSessions: 0,
      totalMinutes: 0,

      lastActiveAt: Date.now(),
      graceDays: 3,
      decayEnabled: true,

      avatar: { ...DEFAULT_AVATAR },

      abilities: CORE_ABILITIES.map((a) => ({
        ...a,
        level: 1,
        xp: 0
      })),

      skills: STARTER_SKILLS.map((s) => ({
        ...s,
        level: 1,
        xp: 0,
        count: 0,
        nextDur: 3,
        totalMin: 0,
        custom: false
      })),

      sessions: [],
      activeSession: null,
    };

    store.currentUid = uid;
    saveStore(store);
    closeModal();
    render();

  } else {
    const found = Object.values(store.users).find((u) =>
      u.email === email &&
      u.password === btoa(unescape(encodeURIComponent(pass)))
    );

    if (!found) {
      errBox.innerHTML = '<div class="alert">البريد الإلكتروني أو كلمة المرور غير صحيحة.</div>';
      return;
    }

    store.currentUid = found.uid;
    applyDecayIfNeeded(found);
    saveStore(store);
    closeModal();
    render();
  }
}

function logout() {
  if (timerInterval) clearInterval(timerInterval);

  store.currentUid = null;
  saveStore(store);
  render();
}

function setNav(nav, skillId) {
  state.nav = nav;

  if (skillId) state.selectedSkillId = skillId;

  render();
}

function toggleRadarMode() {
  state.radarMode = state.radarMode === 'radar' ? 'bars' : 'radar';
  render();
}

function setAvatarField(key, val) {
  const u = currentUser();

  u.avatar[key] = val;

  saveStore(store);
  render();
}

function startSession() {
  const u = currentUser();

  const sk = u.skills.find((s) => s.id === state.selectedSkillId) || u.skills[0];

  u.activeSession = {
    skillId: sk.id,
    skillName: sk.name,
    duration: state.duration,
    mode: state.mode,
    startedAt: Date.now(),
    endsAt: Date.now() + state.duration * 60000,
  };

  saveStore(store);
  render();
}

function cancelSession() {
  const u = currentUser();

  u.activeSession = null;

  saveStore(store);
  render();
}

function completeSession() {
  const u = currentUser();
  const act = u.activeSession;

  if (!act) return;

  const sk = u.skills.find((s) => s.id === act.skillId);

  if (!sk) return;

  const ab = u.abilities.find((a) => a.id === sk.parentAbilityId) || u.abilities[0];
  const rew = calcRewards(act.duration);

  const sRes = gainXp(sk.level, sk.xp, rew.skillXP, 'skill');

  sk.level = sRes.level;
  sk.xp = sRes.xp;
  sk.count += 1;
  sk.totalMin += act.duration;
  sk.nextDur = Math.min(30, Math.max(sk.nextDur, act.duration) + 1);

  const aRes = gainXp(ab.level, ab.xp, rew.abilityXP, 'ability');

  ab.level = aRes.level;
  ab.xp = aRes.xp;

  const oRes = gainXp(u.overallLevel, u.overallXP, rew.overallXP, 'overall');

  u.overallLevel = oRes.level;
  u.overallXP = oRes.xp;

  u.developmentPoints += rew.points;
  u.totalSessions += 1;
  u.totalMinutes += act.duration;
  u.lastActiveAt = Date.now();

  u.sessions.unshift({
    id: 'ses_' + Date.now(),
    skillId: sk.id,
    skillName: sk.name,
    abilityId: ab.id,
    abilityName: ab.name,
    duration: act.duration,
    mode: act.mode,
    xp: rew.skillXP,
    points: rew.points,
    at: Date.now(),
  });

  u.activeSession = null;

  saveStore(store);

  renderModal(`
  <div class="modal-backdrop" onclick="if(event.target===this)closeModal()">
    <div class="modal-card" style="text-align:center">
      <h2 class="brass">اكتملت الجلسة!</h2>
      <p class="muted">${esc(sk.name)} · ${act.duration} دقيقة</p>

      <div class="grid-2">
        <div class="card">
          <div class="muted" style="font-size:12px">XP</div>
          <div class="mono brass" style="font-size:20px">+${rew.skillXP}</div>
        </div>

        <div class="card">
          <div class="muted" style="font-size:12px">نقاط</div>
          <div class="mono jade" style="font-size:20px">+${rew.points}</div>
        </div>
      </div>

      ${sRes.up ? `<div class="alert alert-ok">ارتفعت مهارة ${esc(sk.name)} للمستوى ${sk.level}</div>` : ''}
      ${oRes.up ? `<div class="alert alert-ok">ارتفع المستوى الكلي إلى ${u.overallLevel}</div>` : ''}

      <button class="btn btn-primary" onclick="closeModal()">متابعة</button>
    </div>
  </div>`);

  render();
}

function addCustomAbility(e) {
  e.preventDefault();

  const u = currentUser();

  const name = document.getElementById('new-ab-name').value.trim();
  const color = document.getElementById('new-ab-color').value;

  if (name.length < 2) return;

  u.abilities.push({
    id: 'ab_' + Date.now(),
    name,
    color,
    type: 'custom',
    level: 1,
    xp: 0
  });

  saveStore(store);
  render();
}

function addCustomSkill(e) {
  e.preventDefault();

  const u = currentUser();

  if (u.skills.filter((s) => s.custom).length >= MAX_CUSTOM_SKILLS) return;

  const name = document.getElementById('new-sk-name').value.trim();
  const parentAbilityId = document.getElementById('new-sk-parent').value;

  if (name.length < 2) return;

  u.skills.push({
    id: 'sk_' + Date.now(),
    name,
    parentAbilityId,
    level: 1,
    xp: 0,
    count: 0,
    nextDur: 3,
    totalMin: 0,
    custom: true
  });

  saveStore(store);
  render();
}

function deleteCustomSkill(id) {
  const u = currentUser();

  u.skills = u.skills.filter((s) => !(s.id === id && s.custom));

  saveStore(store);
  render();
}

function copyShareCode() {
  const u = currentUser();

  const payload = {
    uid: u.uid,
    username: u.username,
    overallLevel: u.overallLevel,
    developmentPoints: u.developmentPoints,
    avatar: u.avatar,
    abilities: u.abilities.map((a) => ({
      id: a.id,
      name: a.name,
      level: a.level
    })),
  };

  const code = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));

  navigator.clipboard?.writeText(code);

  renderModal(`
  <div class="modal-backdrop" onclick="if(event.target===this)closeModal()">
    <div class="modal-card">
      <h3>كود المشاركة جاهز</h3>
      <p class="muted" style="font-size:13px">تم نسخه للحافظة. شاركه مع أصدقائك للمقارنة.</p>
      <button class="btn btn-primary" onclick="closeModal()">حسناً</button>
    </div>
  </div>`);
}

function runCompare(e) {
  e.preventDefault();

  const raw = document.getElementById('cmp-input').value.trim();

  state.compareError = '';
  state.compareResult = null;

  if (store.users[raw]) {
    state.compareResult = store.users[raw];
  } else {
    try {
      const parsed = JSON.parse(decodeURIComponent(escape(atob(raw))));

      if (parsed && parsed.username && Array.isArray(parsed.abilities)) {
        state.compareResult = parsed;
      } else {
        throw new Error('invalid');
      }
    } catch {
      state.compareError = 'لم يُعثر على UID أو كود مقارنة صالح.';
    }
  }

  render();
}

function renderLanding() {
  const demoAxes = CORE_ABILITIES.map((a, i) => ({
    name: a.name,
    level: [4.2, 5.1, 2.7, 3.8, 4.5][i]
  }));

  return `
  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand">مِرْصَد</div>

      <nav class="nav-links">
        <a href="#preview">المعاينة</a>
        <a href="#features">المميزات</a>
      </nav>

      <button class="btn btn-primary btn-sm" onclick="openAuthModal('login')">
        تسجيل الدخول
      </button>
    </div>
  </header>

  <main class="container">
    <section class="hero">
      <div class="stack">
        <p class="brass" style="font-size:14px;font-weight:600">
          منصة تطوير شخصي بأسلوب RPG
        </p>

        <h1>شخصيتك تمثل رحلتك، ومهاراتك ترسم مستواك الحقيقي.</h1>

        <p class="muted" style="font-size:16px;max-width:540px">
          اختر مهاراتك، اقضِ وقتاً صادقاً في تطويرها، اكسب نقاط الخبرة،
          وافتح أزياء وملحقات لشخصيتك مع مخطط قدرات يتوسع مع نموك.
        </p>

        <div class="row" style="flex-wrap:wrap">
          <button class="btn btn-primary" onclick="openAuthModal('register')">
            إنشاء حساب جديد
          </button>

          <button class="btn btn-ghost" onclick="openAuthModal('login')">
            لدي حساب بالفعل
          </button>
        </div>
      </div>

      <div class="card stack" id="preview" style="align-items:center">
        ${renderAvatar2D({
          ...DEFAULT_AVATAR,
          shirt: 'coder_jacket',
          accessory: 'glasses',
          background: 'observatory',
          aura: 'brass'
        })}

        ${radarSvg(demoAxes, null, 280)}
      </div>
    </section>

    <section id="features" class="grid-3" style="padding:24px 0">
      <div class="card stack">
        <h3>تدرج زمني منطقي</h3>
        <p class="muted" style="font-size:14px">
          من 3 دقائق وتزداد دقيقة في كل جلسة حتى 30 ثم 60 دقيقة.
        </p>
      </div>

      <div class="card stack">
        <h3>مخطط قدرات ديناميكي</h3>
        <p class="muted" style="font-size:14px">
          يبدأ بخمس قدرات ويتوسع تلقائياً مع قدراتك المخصصة.
        </p>
      </div>

      <div class="card stack">
        <h3>شخصية قابلة للتخصيص</h3>
        <p class="muted" style="font-size:14px">
          افتح أزياء وإكسسوارات وخلفيات وهالات عند بلوغ مستويات محددة.
        </p>
      </div>
    </section>
  </main>`;
}

function renderDashboard(u) {
  const need = xpNeeded(u.overallLevel, 'overall');
  const pct = Math.min(100, Math.round((u.overallXP / need) * 100));

  const axes = u.abilities.map((a) => ({
    name: a.name,
    level: a.level - 1 + a.xp / xpNeeded(a.level, 'ability')
  }));

  return `
  <div class="stack" style="gap:22px">
    <div class="between">
      <div>
        <h1>أهلاً، ${esc(u.username)}</h1>
        <p class="muted" style="font-size:13px">
          UID: <span class="mono">${esc(u.uid)}</span>
        </p>
      </div>

      <button class="btn btn-primary" onclick="setNav('develop')">
        ابدأ جلسة تطوير
      </button>
    </div>

    <div class="grid-2">
      <div class="card stack" style="align-items:center;text-align:center">
        ${renderAvatar2D(u.avatar)}

        <div style="width:100%" class="stack">
          <div class="between" style="font-size:14px">
            <strong>المستوى الكلي ${u.overallLevel}</strong>
            <span class="mono brass">${u.overallXP} / ${need} XP</span>
          </div>

          <div class="bar-track">
            <div class="bar-fill" style="width:${Math.max(4, pct)}%;background:linear-gradient(90deg,#e5a93b,#f3c76e)"></div>
          </div>

          <button class="btn btn-ghost btn-sm" onclick="setNav('avatar')">
            تخصيص الشخصية
          </button>
        </div>
      </div>

      <div class="card stack">
        <div class="between">
          <h3>خريطة القدرات (${u.abilities.length} محاور)</h3>
          <button class="btn btn-ghost btn-sm" onclick="toggleRadarMode()">
            ${state.radarMode === 'radar' ? 'عرض قائمة' : 'عرض رادار'}
          </button>
        </div>

        ${radarSvg(axes)}
      </div>
    </div>

    <div class="grid-4">
      <div class="card">
        <div class="muted" style="font-size:12px">نقاط التطوير</div>
        <div class="mono brass" style="font-size:24px;font-weight:700">${u.developmentPoints}</div>
      </div>

      <div class="card">
        <div class="muted" style="font-size:12px">الجلسات</div>
        <div class="mono" style="font-size:24px;font-weight:700">${u.totalSessions}</div>
      </div>

      <div class="card">
        <div class="muted" style="font-size:12px">الدقائق</div>
        <div class="mono jade" style="font-size:24px;font-weight:700">${u.totalMinutes}</div>
      </div>

      <div class="card">
        <div class="muted" style="font-size:12px">المهارات</div>
        <div class="mono" style="font-size:24px;font-weight:700">${u.skills.length}</div>
      </div>
    </div>
  </div>`;
}

function renderDevelop(u) {
  const act = u.activeSession;

  if (act) {
    const rem = Math.max(0, act.endsAt - Date.now());
    const done = act.mode === 'manual' || rem === 0;
    const mins = Math.floor(Math.ceil(rem / 1000) / 60);
    const secs = Math.ceil(rem / 1000) % 60;

    return `
    <div class="card stack" style="max-width:560px;margin:0 auto;text-align:center;padding:32px">
      <p class="brass" style="font-size:12px">
        ${act.mode === 'timer' ? 'مؤقت تلقائي محفوظ' : 'جلسة يدوية صادقة'}
      </p>

      <h2>${esc(act.skillName)}</h2>
      <p class="muted">المدة المحددة: ${act.duration} دقيقة</p>

      ${act.mode === 'timer'
        ? `<div id="timer-display" class="mono" style="font-size:48px;font-weight:700;padding:16px 0">
            ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}
          </div>`
        : `<p class="muted" style="padding:18px 0">
            نفّذ نشاطك خارج الموقع ثم اضغط زر التأكيد بالأسفل.
          </p>`}

      <div class="row" style="justify-content:center;flex-wrap:wrap">
        <button id="complete-btn" class="btn btn-jade" ${done ? '' : 'disabled'}
          onclick="completeSession()">
          تأكيد إكمال الجلسة
        </button>

        <button class="btn btn-ghost" onclick="cancelSession()">إلغاء</button>
      </div>
    </div>`;
  }

  const sk = u.skills.find((s) => s.id === state.selectedSkillId) || u.skills[0];
  const durs = sk.nextDur >= 30 ? [30, 60] : [sk.nextDur];

  if (!durs.includes(state.duration)) state.duration = durs[0];

  const rew = calcRewards(state.duration);

  return `
  <div class="stack">
    <h1>جلسة التطوير</h1>

    <div class="grid-2">
      <div class="card stack">
        <h3>1. اختر المهارة</h3>

        <select class="select" onchange="state.selectedSkillId=this.value;render()">
          ${u.skills.map((s) => `
            <option value="${esc(s.id)}" ${s.id === sk.id ? 'selected' : ''}>
              ${esc(s.name)} — م ${s.level} (${s.nextDur} د)
            </option>
          `).join('')}
        </select>

        <div class="row" style="flex-wrap:wrap">
          ${durs.map((d) => `
            <button class="btn ${state.duration === d ? 'btn-primary' : 'btn-ghost'}"
              onclick="state.duration=${d};render()">
              ${d} دقيقة
            </button>
          `).join('')}
        </div>
      </div>

      <div class="card stack">
        <h3>2. الوضع والمكافأة</h3>

        <div class="tabs">
          <button class="tab ${state.mode === 'timer' ? 'active' : ''}"
            onclick="state.mode='timer';render()">مؤقت تلقائي</button>

          <button class="tab ${state.mode === 'manual' ? 'active' : ''}"
            onclick="state.mode='manual';render()">جلسة يدوية</button>
        </div>

        <p class="muted" style="font-size:13px">
          المكافأة:
          <span class="mono brass">+${rew.skillXP} XP</span>
          ·
          <span class="mono jade">+${rew.points} نقطة</span>
        </p>

        <button class="btn btn-primary" onclick="startSession()">بدء الجلسة</button>
      </div>
    </div>
  </div>`;
}

function renderAbilities(u) {
  return `
  <div class="stack">
    <h1>القدرات والمهارات</h1>

    <div class="grid-2">
      <form class="card stack" onsubmit="addCustomAbility(event)">
        <h3>إضافة قدرة للرادار</h3>
        <input class="input" id="new-ab-name" placeholder="مثال: الخطابة أو اللياقة" required />
        <input class="input" id="new-ab-color" type="color" value="#38bdf8" style="padding:4px" />
        <button class="btn btn-jade btn-sm" type="submit">إضافة محور جديد</button>
      </form>

      <form class="card stack" onsubmit="addCustomSkill(event)">
        <h3>إضافة مهارة (${u.skills.filter((s) => s.custom).length}/${MAX_CUSTOM_SKILLS})</h3>
        <input class="input" id="new-sk-name" placeholder="مثال: الأمن السيبراني" required />

        <select class="select" id="new-sk-parent">
          ${u.abilities.map((a) => `
            <option value="${esc(a.id)}">${esc(a.name)}</option>
          `).join('')}
        </select>

        <button class="btn btn-primary btn-sm" type="submit">إضافة مهارة</button>
      </form>
    </div>

    <div class="grid-3">
      ${u.skills.map((s) => {
        const ab = u.abilities.find((a) => a.id === s.parentAbilityId);
        const need = xpNeeded(s.level, 'skill');
        const pct = Math.min(100, Math.round((s.xp / need) * 100));

        return `
        <div class="card stack">
          <div class="between">
            <strong>${esc(s.name)}</strong>
            <span class="mono brass">م ${s.level}</span>
          </div>

          <p class="muted" style="font-size:12px">
            ${esc(ab?.name || '')} · ${s.xp}/${need} XP · ${s.totalMin} د
          </p>

          <div class="bar-track">
            <div class="bar-fill" style="width:${Math.max(4, pct)}%;background:${esc(ab?.color || '#e5a93b')}"></div>
          </div>

          <div class="between">
            <button class="btn btn-ghost btn-sm" onclick="setNav('develop','${esc(s.id)}')">
              تطوير (${s.nextDur} د)
            </button>

            ${s.custom
              ? `<button class="btn btn-danger btn-sm" onclick="deleteCustomSkill('${esc(s.id)}')">حذف</button>`
              : ''}
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

function renderAvatarStudio(u) {
  const renderItems = (cat) => COSMETICS[cat].map((item) => {
    const ok = item.req(u);
    const active = u.avatar[cat] === item.id;

    return `<button class="btn ${active ? 'btn-primary' : 'btn-ghost'} btn-sm"
      ${ok ? '' : 'disabled'}
      onclick="setAvatarField('${cat}','${item.id}')">
      ${esc(item.name)}${ok ? '' : ' (' + esc(item.label) + ')'}
    </button>`;
  }).join('');

  const tabs = [
    ['face', 'الوجه والبشرة'],
    ['hair', 'الشعر'],
    ['outfit', 'الملابس والأحذية'],
    ['acc', 'الإكسسوارات والخلفيات'],
  ];

  let body = '';

  if (state.avatarTab === 'face') {
    body = `
      <div>
        <p class="muted" style="font-size:12px;margin-bottom:6px">نوع الشخصية</p>

        <div class="row" style="flex-wrap:wrap">
          <button
            class="btn ${u.avatar.gender !== 'girl' ? 'btn-primary' : 'btn-ghost'} btn-sm"
            onclick="setAvatarField('gender','boy')">
            ولد
          </button>

          <button
            class="btn ${u.avatar.gender === 'girl' ? 'btn-primary' : 'btn-ghost'} btn-sm"
            onclick="setAvatarField('gender','girl')">
            فتاة
          </button>
        </div>
      </div>

      <div>
        <p class="muted" style="font-size:12px;margin-bottom:6px">لون البشرة</p>
        <div class="row" style="flex-wrap:wrap">
          ${SKIN_TONES.map((c) => `
            <button class="swatch ${u.avatar.skinTone === c ? 'active' : ''}"
              style="background:${c}"
              onclick="setAvatarField('skinTone','${c}')"></button>
          `).join('')}
        </div>
      </div>

      <div>
        <p class="muted" style="font-size:12px;margin-bottom:6px">التعبير</p>
        <div class="row" style="flex-wrap:wrap">
          ${FACE_OPTIONS.map((o) => `
            <button class="btn ${u.avatar.face === o.id ? 'btn-primary' : 'btn-ghost'} btn-sm"
              onclick="setAvatarField('face','${o.id}')">${o.name}</button>
          `).join('')}
        </div>
      </div>

      <div>
        <p class="muted" style="font-size:12px;margin-bottom:6px">شكل العيون</p>
        <div class="row" style="flex-wrap:wrap">
          ${EYE_OPTIONS.map((o) => `
            <button class="btn ${u.avatar.eyes === o.id ? 'btn-primary' : 'btn-ghost'} btn-sm"
              onclick="setAvatarField('eyes','${o.id}')">${o.name}</button>
          `).join('')}
        </div>
      </div>

      <div>
        <p class="muted" style="font-size:12px;margin-bottom:6px">الحاجبان</p>
        <div class="row" style="flex-wrap:wrap">
          ${EYEBROW_OPTIONS.map((o) => `
            <button class="btn ${u.avatar.eyebrows === o.id ? 'btn-primary' : 'btn-ghost'} btn-sm"
              onclick="setAvatarField('eyebrows','${o.id}')">${o.name}</button>
          `).join('')}
        </div>
      </div>`;
  }

  else if (state.avatarTab === 'hair') {
    body = `
      <div>
        <p class="muted" style="font-size:12px;margin-bottom:6px">تسريحة الشعر</p>
        <div class="row" style="flex-wrap:wrap">${renderItems('hairStyle')}</div>
      </div>

      <div>
        <p class="muted" style="font-size:12px;margin-bottom:6px">لون الشعر</p>
        <div class="row" style="flex-wrap:wrap">
          ${HAIR_COLORS.map((c) => `
            <button class="swatch ${u.avatar.hairColor === c ? 'active' : ''}"
              style="background:${c}"
              onclick="setAvatarField('hairColor','${c}')"></button>
          `).join('')}
        </div>
      </div>`;
  }

  else if (state.avatarTab === 'outfit') {
    body = `
      <div>
        <p class="muted" style="font-size:12px;margin-bottom:6px">الملابس العلوية</p>
        <div class="row" style="flex-wrap:wrap">${renderItems('shirt')}</div>
      </div>

      <div>
        <p class="muted" style="font-size:12px;margin-bottom:6px">لون الملابس</p>
        <div class="row" style="flex-wrap:wrap">
          ${CLOTH_COLORS.map((c) => `
            <button class="swatch ${u.avatar.shirtColor === c ? 'active' : ''}"
              style="background:${c}"
              onclick="setAvatarField('shirtColor','${c}')"></button>
          `).join('')}
        </div>
      </div>

      <div>
        <p class="muted" style="font-size:12px;margin-bottom:6px">السراويل</p>
        <div class="row" style="flex-wrap:wrap">${renderItems('pants')}</div>
      </div>

      <div>
        <p class="muted" style="font-size:12px;margin-bottom:6px">لون البنطال</p>
        <div class="row" style="flex-wrap:wrap">
          ${CLOTH_COLORS.slice(0, 6).map((c) => `
            <button class="swatch ${u.avatar.pantsColor === c ? 'active' : ''}"
              style="background:${c}"
              onclick="setAvatarField('pantsColor','${c}')"></button>
          `).join('')}
        </div>
      </div>

      <div>
        <p class="muted" style="font-size:12px;margin-bottom:6px">الأحذية</p>
        <div class="row" style="flex-wrap:wrap">${renderItems('shoes')}</div>
      </div>`;
  }

  else {
    body = `
      <div>
        <p class="muted" style="font-size:12px;margin-bottom:6px">الإكسسوارات</p>
        <div class="row" style="flex-wrap:wrap">${renderItems('accessory')}</div>
      </div>

      <div>
        <p class="muted" style="font-size:12px;margin-bottom:6px">الخلفية</p>
        <div class="row" style="flex-wrap:wrap">${renderItems('background')}</div>
      </div>

      <div>
        <p class="muted" style="font-size:12px;margin-bottom:6px">الهالة</p>
        <div class="row" style="flex-wrap:wrap">${renderItems('aura')}</div>
      </div>`;
  }

  return `
  <div class="stack">
    <h1>تخصيص الشخصية</h1>

    <div class="grid-2">
      <div class="card stack" style="align-items:center">
        ${renderAvatar2D(u.avatar)}
        <p class="muted" style="font-size:12px">تُحفظ التغييرات تلقائياً</p>
      </div>

      <div class="card stack">
        <div class="tabs">
          ${tabs.map(([id, label]) => `
            <button class="tab ${state.avatarTab === id ? 'active' : ''}"
              onclick="state.avatarTab='${id}';render()">${label}</button>
          `).join('')}
        </div>

        ${body}
      </div>
    </div>
  </div>`;
}

function renderCompare(u) {
  const other = state.compareResult;

  const axes = other
    ? u.abilities.map((a) => ({ name: a.name, level: a.level }))
    : [];

  const otherAxes = other
    ? u.abilities.map((a) => {
        const oa = other.abilities.find((x) => x.id === a.id);
        return { name: a.name, level: oa ? oa.level : 0 };
      })
    : null;

  return `
  <div class="stack">
    <div class="between">
      <h1>المقارنة عبر UID</h1>
      <button class="btn btn-ghost btn-sm" onclick="copyShareCode()">نسخ كود مشاركتي</button>
    </div>

    <form class="card row" onsubmit="runCompare(event)" style="flex-wrap:wrap">
      <input class="input" id="cmp-input" style="flex:1;min-width:220px"
        placeholder="أدخل UID مستخدم أو الصق كود المشاركة" />
      <button class="btn btn-primary" type="submit">مقارنة</button>
    </form>

    ${state.compareError ? `<div class="alert">${esc(state.compareError)}</div>` : ''}

    ${other ? `
      <div class="grid-2">
        <div class="card row">
          ${renderAvatar2D(u.avatar, true)}
          <div>
            <h3>${esc(u.username)}</h3>
            <p class="mono brass">م ${u.overallLevel} · ${u.developmentPoints} نقطة</p>
          </div>
        </div>

        <div class="card row">
          ${renderAvatar2D(other.avatar, true)}
          <div>
            <h3>${esc(other.username)}</h3>
            <p class="mono jade">م ${other.overallLevel} · ${other.developmentPoints} نقطة</p>
          </div>
        </div>
      </div>

      <div class="card">${radarSvg(axes, otherAxes)}</div>
    ` : ''}
  </div>`;
}

function renderHistory(u) {
  const list = u.sessions.filter((s) =>
    (state.filterAbility === 'all' || s.abilityId === state.filterAbility) &&
    (state.filterSkill === 'all' || s.skillId === state.filterSkill)
  );

  return `
  <div class="stack">
    <h1>سجل التطوير</h1>

    <div class="card grid-2">
      <select class="select" onchange="state.filterAbility=this.value;render()">
        <option value="all">كل القدرات</option>
        ${u.abilities.map((a) => `
          <option value="${esc(a.id)}" ${state.filterAbility === a.id ? 'selected' : ''}>
            ${esc(a.name)}
          </option>
        `).join('')}
      </select>

      <select class="select" onchange="state.filterSkill=this.value;render()">
        <option value="all">كل المهارات</option>
        ${u.skills.map((s) => `
          <option value="${esc(s.id)}" ${state.filterSkill === s.id ? 'selected' : ''}>
            ${esc(s.name)}
          </option>
        `).join('')}
      </select>
    </div>

    <div class="card divider-list">
      ${list.length === 0
        ? '<p class="muted" style="text-align:center;padding:24px">لا توجد جلسات مسجلة بعد.</p>'
        : list.map((s) => `
          <div class="between">
            <div>
              <strong>${esc(s.skillName)}</strong>
              <p class="muted" style="font-size:12px">
                ${esc(s.abilityName)} · ${s.duration} د · ${new Date(s.at).toLocaleString('ar')}
              </p>
            </div>

            <span class="mono">
              <span class="brass">+${s.xp} XP</span>
              ·
              <span class="jade">+${s.points} ن</span>
            </span>
          </div>
        `).join('')}
    </div>
  </div>`;
}

function render() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  const u = currentUser();
  const root = document.getElementById('app');

  if (!u) {
    root.innerHTML = renderLanding();
    return;
  }

  const navItems = [
    ['home', 'الرئيسية'],
    ['develop', 'التطوير'],
    ['abilities', 'المهارات'],
    ['avatar', 'الشخصية'],
    ['compare', 'المقارنة'],
    ['history', 'السجل'],
  ];

  let view = '';

  if (state.nav === 'home') view = renderDashboard(u);
  else if (state.nav === 'develop') view = renderDevelop(u);
  else if (state.nav === 'abilities') view = renderAbilities(u);
  else if (state.nav === 'avatar') view = renderAvatarStudio(u);
  else if (state.nav === 'compare') view = renderCompare(u);
  else if (state.nav === 'history') view = renderHistory(u);

  root.innerHTML = `
  <aside class="sidebar">
    <div class="brand" style="padding:8px 12px 24px">مِرْصَد</div>

    <div class="stack" style="flex:1;gap:4px">
      ${navItems.map(([id, label]) => `
        <button class="side-item ${state.nav === id ? 'active' : ''}"
          onclick="setNav('${id}')">${label}</button>
      `).join('')}
    </div>

    <button class="btn btn-danger btn-sm" onclick="logout()">تسجيل الخروج</button>
  </aside>

  <header class="mobile-header">
    <span class="brand">مِرْصَد</span>
    <span class="mono brass" style="font-size:12px">
      م ${u.overallLevel} · ${u.developmentPoints} ن
    </span>
  </header>

  <main class="main-area">${view}</main>

  <nav class="bottom-nav">
    ${navItems.map(([id, label]) => `
      <button class="${state.nav === id ? 'active' : ''}"
        onclick="setNav('${id}')">${label}</button>
    `).join('')}
  </nav>`;

  if (u.activeSession && u.activeSession.mode === 'timer' && state.nav === 'develop') {
    timerInterval = setInterval(() => {
      const disp = document.getElementById('timer-display');
      const btn = document.getElementById('complete-btn');

      if (!disp) return;

      const rem = Math.max(0, u.activeSession.endsAt - Date.now());
      const m = Math.floor(Math.ceil(rem / 1000) / 60);
      const s = Math.ceil(rem / 1000) % 60;

      disp.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

      if (rem === 0 && btn) btn.disabled = false;
    }, 500);
  }
}

render();
