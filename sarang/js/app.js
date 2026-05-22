/* =========================================
   사랑이 성장지도 - 메인 앱 로직
   ========================================= */

const PERSONALITY_TYPES = [
  { key: 'story',   label: '이야기형',  color: '#FF8FAB', emoji: '📖', desc: '말하기·상상·역할놀이·스토리' },
  { key: 'creative',label: '창작형',    color: '#FFD93D', emoji: '🎨', desc: '그림·만들기·음악·디자인' },
  { key: 'curious', label: '탐구형',    color: '#4CC9F0', emoji: '🔬', desc: '왜?질문·과학·자연·관찰' },
  { key: 'social',  label: '관계형',    color: '#95D5B2', emoji: '🤝', desc: '공감·돌봄·리더십·발표' },
  { key: 'physical',label: '신체형',    color: '#FF8066', emoji: '🏃', desc: '운동·춤·활동성' },
  { key: 'logical', label: '논리형',    color: '#C9B8FF', emoji: '🔢', desc: '숫자·규칙·퍼즐·문제해결' },
  { key: 'faith',   label: '신앙·가치형', color: '#FFB347', emoji: '🙏', desc: '기도·감사·사랑·의미질문' },
];

const EMOTION_EMOJI = {
  '기쁨':   { emoji: '😊', color: '#FFD93D', bg: '#FFF3B0' },
  '속상함': { emoji: '😢', color: '#4CC9F0', bg: '#D8F4FF' },
  '자신감': { emoji: '💪', color: '#95D5B2', bg: '#D8F3DC' },
  '부끄러움':{ emoji: '😳', color: '#FF8FAB', bg: '#FFD6E0' },
  '화남':   { emoji: '😤', color: '#FF8066', bg: '#FFE0D9' },
  '호기심': { emoji: '🤔', color: '#C9B8FF', bg: '#EDE9FF' },
  '평온함': { emoji: '😌', color: '#A8DADC', bg: '#D4F1F2' },
};

const INTEREST_EMOJI = {
  '이야기': '📖', '음악': '🎵', '미술': '🎨', '만들기': '🔧',
  '자연': '🌿', '동물': '🐾', '사람': '👥', '숫자': '🔢',
  '글자': '✏️', '운동': '⚽', '과학': '🔬', '영상': '🎬',
  '요리': '🍳', '종교·신앙': '🙏', '기타': '✨'
};

const INSIGHTS = [
  '사랑이가 특정 주제에 대해 "왜?"를 반복한다면, 탐구의 씨앗이 자라고 있는 신호예요 🌱',
  '놀이 중 친구를 이끌고 싶어하는 모습이 보인다면, 관계형 성향이 꽃피고 있는 거예요 🌸',
  '그림이나 만들기에 오래 집중한다면, 창작의 기쁨을 느끼고 있는 거예요 🎨',
  '역할놀이에서 이야기를 만들어간다면, 사랑이만의 세계관이 자라고 있어요 📖',
  '규칙 있는 게임을 좋아한다면, 논리적 사고가 발달하고 있는 신호예요 🔢',
  '운동이나 춤으로 감정을 표현한다면, 몸으로 소통하는 특별한 재능이 있어요 🏃',
  '기도하거나 "왜 착하게 살아야 해요?"라고 물으면, 깊은 가치관이 형성 중이에요 🙏',
  '친구를 위로하거나 챙기는 모습이 자주 보인다면, 따뜻한 공감 능력이 자라고 있어요 🤝',
];

function formatDate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateKR(dateStr) {
  const d = new Date(dateStr);
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  return `${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 (${days[d.getDay()]})`;
}

function getWeekDays(fromDate = new Date()) {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(fromDate);
    d.setDate(d.getDate() - i);
    days.push(d);
  }
  return days;
}

function showToast(msg, dur = 2000) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), dur);
}

function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
function openNotifModal() { openModal('notifModal'); }

document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});

function initHeader() {
  const now = new Date();
  const days = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  const el = document.getElementById('headerDate');
  if (el) el.textContent = `${now.getFullYear()}년 ${now.getMonth()+1}월 ${now.getDate()}일 ${days[now.getDay()]}`;
  const badge = document.getElementById('todayBadgeDate');
  if (badge) badge.textContent = `오늘 · ${now.getMonth()+1}월 ${now.getDate()}일`;
}

// ── API 설정 ──────────────────────────────────────────
const GAS_URL = window.GAS_API_URL ||
  (typeof GAS_API_URL !== 'undefined' ? GAS_API_URL : null);

const API = {
  async get(table, params = {}) {
    if (GAS_URL) {
      const qs = new URLSearchParams({ table, ...params }).toString();
      const res = await fetch(`${GAS_URL}?${qs}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } else {
      const { id, page = 1, limit = 100, search, sort } = params;
      let url = id ? `tables/${table}/${id}` : `tables/${table}?page=${page}&limit=${limit}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      if (sort)   url += `&sort=${sort}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    }
  },
  async post(table, body) {
    if (GAS_URL) {
      const res = await fetch(`${GAS_URL}?table=${table}&action=create`, {
        method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } else {
      const res = await fetch(`tables/${table}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    }
  },
  async put(table, id, body) {
    if (GAS_URL) {
      const res = await fetch(`${GAS_URL}?table=${table}&action=update&id=${id}`, {
        method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } else {
      const res = await fetch(`tables/${table}/${id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    }
  },
  async patch(table, id, body) {
    if (GAS_URL) {
      const res = await fetch(`${GAS_URL}?table=${table}&action=patch&id=${id}`, {
        method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } else {
      const res = await fetch(`tables/${table}/${id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    }
  },
  async delete(table, id) {
    if (GAS_URL) {
      const res = await fetch(`${GAS_URL}?table=${table}&action=delete&id=${id}`, {
        method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } else {
      const res = await fetch(`tables/${table}/${id}`, { method: 'DELETE' });
      if (res.status === 204) return { success: true };
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { success: true };
    }
  },
};

async function fetchRecords(page = 1, limit = 100) {
  try { return await API.get('daily_records', { page, limit, sort: 'record_date' }); }
  catch { return { data: [], total: 0 }; }
}

async function fetchQuotes(limit = 100) {
  try { return await API.get('special_quotes', { page: 1, limit }); }
  catch { return { data: [], total: 0 }; }
}

async function loadDashboard() {
  const { data: records } = await fetchRecords(1, 200);
  const { data: quotes } = await fetchQuotes(200);
  renderTodaySummary(records);
  renderStreakBar(records);
  renderQuickStats(records, quotes);
  renderPersonalityRadar(records);
  renderInterestTop3(records);
  renderFocusTop5(records);
  renderEmotionChart(records);
  renderStrengths(records);
  renderKeywordCloud(records);
  renderRecommendedActivities(records);
  renderMonthCalendar(records);
  renderInsight(records);
  renderMBTICard(records);
  renderCareerCard(records);
}

function renderMBTICard(records) {
  if (typeof Analytics === 'undefined') return;
  const scores = calculatePersonalityScores(records);
  const result = Analytics.predictMBTI(scores, records);
  const headerEl = document.getElementById('mbtiHeader');
  const badgeEl  = document.getElementById('mbtiTypeBadge');
  const nickEl   = document.getElementById('mbtiNickname');
  const confEl   = document.getElementById('mbtiConfidence');
  const descEl   = document.getElementById('mbtiDesc');
  const strEl    = document.getElementById('mbtiStrengths');
  const dimEl    = document.getElementById('mbtiDimensions');
  const disclEl  = document.getElementById('mbtiDisclaimer');
  if (!headerEl) return;
  const col = result.info.color || '#FF8FAB';
  const col2 = result.info.bgColor ? result.info.color : '#C9B8FF';
  headerEl.style.background = `linear-gradient(135deg, ${col}, ${col2})`;
  if (badgeEl) badgeEl.textContent = result.type;
  if (nickEl)  nickEl.textContent  = result.info.nickname;
  if (confEl)  confEl.innerHTML    = `📊 분석 신뢰도: <strong>${result.confidenceLabel}</strong> (기록 ${records.length}개 기반)`;
  if (descEl)  descEl.textContent  = result.info.desc;
  if (disclEl) disclEl.textContent = result.disclaimer;
  if (strEl) {
    strEl.innerHTML = (result.info.strengths || []).map(s => `<span class="mbti-strength-tag">✦ ${s}</span>`).join('');
  }
  if (dimEl) {
    dimEl.innerHTML = result.dimensions.map((dim) => {
      const chosenLeft = (dim.chosen === dim.left.split(' ')[0]);
      const pct = chosenLeft ? dim.value : (100 - dim.value);
      const fillColor = chosenLeft ? dim.leftColor : dim.rightColor;
      return `
        <div class="mbti-dim-row">
          <span class="mbti-dim-label" style="color:${dim.leftColor};">${dim.left}</span>
          <div class="mbti-dim-track">
            <div class="mbti-dim-fill" style="width:${pct}%;background:linear-gradient(90deg,${fillColor},${fillColor}cc);"></div>
          </div>
          <span class="mbti-dim-label right" style="color:${dim.rightColor};">${dim.right}</span>
          <span class="mbti-dim-pct">${pct}%</span>
        </div>`;
    }).join('');
  }
}

function renderCareerCard(records) {
  if (typeof Analytics === 'undefined') return;
  const scores = calculatePersonalityScores(records);
  const careers = Analytics.generateCareerRecommendations(scores);
  const el = document.getElementById('careerGrid');
  if (!el) return;
  if (careers.length === 0) {
    el.innerHTML = `<div class="career-empty">🐰 기록이 쌓이면 사랑이에게 맞는 직업 가능성을 보여드려요!</div>`;
    return;
  }
  el.innerHTML = careers.map((c) => `
    <div class="career-item career-rank-${Math.min(c.rank, 2)}" style="--career-color:${c.color};">
      <span class="career-emoji">${c.emoji}</span>
      <div class="career-job">${c.job}</div>
      <div class="career-desc">${c.desc}</div>
      <div class="career-tags">${(c.tags || []).map(t => `<span class="career-tag">${t}</span>`).join('')}</div>
    </div>`).join('');
}

function renderTodaySummary(records) {
  const today = formatDate();
  const todayRecord = records.find(r => r.record_date === today);
  const el = document.getElementById('todaySummaryContent');
  if (!el) return;
  if (!todayRecord) {
    el.innerHTML = `
      <div class="today-empty-state">
        <span class="empty-icon">🌸</span>
        <p>오늘 사랑이의 하루를 아직 기록하지 않았어요</p>
        <small>1~3분이면 충분해요 ✨</small>
        <div style="margin-top:16px;">
          <a href="record.html" style="display:inline-flex;align-items:center;gap:8px;padding:12px 24px;background:linear-gradient(135deg,var(--primary),var(--primary-dark));color:white;border-radius:var(--radius);font-weight:800;text-decoration:none;font-size:14px;">
            ✏️ 지금 기록하기
          </a>
        </div>
      </div>`;
    return;
  }
  const emotions = safeArray(todayRecord.emotion_keywords).map(e => {
    const info = EMOTION_EMOJI[e] || { emoji: '💭', color: '#aaa', bg: '#f5f5f5' };
    return `<span class="emotion-chip" style="background:${info.bg};color:${info.color};">${info.emoji} ${e}</span>`;
  }).join('');
  el.innerHTML = `
    <div class="today-recorded-state">
      ${todayRecord.focus_activity ? `<div class="today-highlight"><div class="highlight-label">🎯 가장 몰입한 활동</div><div class="highlight-text">${todayRecord.focus_activity}</div></div>` : ''}
      ${todayRecord.happiest_moment ? `<div class="today-highlight" style="border-left-color:var(--accent);"><div class="highlight-label">😊 가장 즐거웠던 순간</div><div class="highlight-text">${todayRecord.happiest_moment}</div></div>` : ''}
      ${todayRecord.child_quote ? `<div style="background:var(--accent-light);padding:12px 14px;border-radius:var(--radius-xs);border-left:3px solid var(--accent);font-size:13px;color:#7A6000;font-style:italic;margin-bottom:8px;">💬 "${todayRecord.child_quote}"</div>` : ''}
      <div class="emotion-row">${emotions}</div>
    </div>`;
}

function renderStreakBar(records) {
  const el = document.getElementById('streakBar');
  if (!el) return;
  const recordDates = new Set(records.map(r => r.record_date));
  const days = getWeekDays();
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
  const today = formatDate();
  el.innerHTML = days.map(d => {
    const ds = formatDate(d);
    const isDone = recordDates.has(ds);
    const isToday = ds === today;
    const cls = isToday ? 'today' : (isDone ? 'done' : 'empty');
    const emoji = isToday ? '📍' : (isDone ? '✓' : d.getDate());
    return `<div class="streak-item"><div class="streak-dot ${cls}">${emoji}</div><div class="streak-label">${dayNames[d.getDay()]}</div></div>`;
  }).join('');
  let streak = 0;
  const now = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    if (recordDates.has(formatDate(d))) streak++;
    else break;
  }
  const sc = document.getElementById('streakCount');
  if (sc) sc.textContent = streak;
}

function renderQuickStats(records, quotes) {
  const today = formatDate();
  const thisMonth = today.slice(0, 7);
  setInner('totalRecords', records.length);
  setInner('starredCount', records.filter(r => r.is_starred).length);
  setInner('quotesCount', quotes.length);
  setInner('thisMonthCount', records.filter(r => r.record_date && r.record_date.startsWith(thisMonth)).length);
}

function setInner(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function renderPersonalityRadar(records) {
  const scores = calculatePersonalityScores(records);
  const labels = PERSONALITY_TYPES.map(t => t.label);
  const data = PERSONALITY_TYPES.map(t => scores[t.key] || 0);
  const maxScore = Math.max(...data, 1);
  const normalized = data.map(v => Math.round((v / maxScore) * 100));
  const ctx = document.getElementById('personalityRadar');
  if (!ctx) return;
  if (window._radarChart) window._radarChart.destroy();
  window._radarChart = new Chart(ctx, {
    type: 'radar',
    data: {
      labels,
      datasets: [{
        data: normalized,
        backgroundColor: 'rgba(255,143,171,0.18)',
        borderColor: '#FF8FAB',
        borderWidth: 2.5,
        pointBackgroundColor: PERSONALITY_TYPES.map(t => t.color),
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 7,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: true,
      plugins: { legend: { display: false } },
      scales: { r: { min: 0, max: 100, ticks: { display: false }, grid: { color: 'rgba(0,0,0,0.06)' }, pointLabels: { font: { size: 11, family: 'Noto Sans KR', weight: '700' }, color: '#7B6570' } } }
    }
  });
  const legend = document.getElementById('personalityLegend');
  if (legend) {
    legend.innerHTML = PERSONALITY_TYPES.map((t) => `
      <div class="legend-item">
        <span class="legend-dot" style="background:${t.color}"></span>
        <span>${t.emoji} ${t.label}</span>
        <span class="legend-score">${scores[t.key] || 0}</span>
      </div>`).join('');
  }
}

function renderInterestTop3(records) {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const recent = records.filter(r => r.record_date && new Date(r.record_date) >= sevenDaysAgo);
  const counts = {};
  recent.forEach(r => { safeArray(r.interest_fields).forEach(f => { counts[f] = (counts[f] || 0) + 1; }); });
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const el = document.getElementById('interestTop3');
  if (!el) return;
  if (sorted.length === 0) { el.innerHTML = `<div class="empty-state" style="padding:20px 0;"><p style="font-size:13px;color:var(--text-light);">기록을 쌓으면 관심 분야가 보여요 🌱</p></div>`; return; }
  const maxVal = sorted[0][1];
  el.innerHTML = sorted.map(([name, count], i) => `
    <div class="top-item">
      <div class="top-rank rank-${i+1}">${i+1}</div>
      <div class="top-item-content">
        <div class="top-item-label">${INTEREST_EMOJI[name] || '✨'} ${name}</div>
        <div class="top-item-bar-wrap"><div class="top-item-bar" style="width:${Math.round(count/maxVal*100)}%"></div></div>
      </div>
      <div class="top-item-count">${count}일</div>
    </div>`).join('');
}

function renderFocusTop5(records) {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recent = records.filter(r => r.record_date && new Date(r.record_date) >= thirtyDaysAgo);
  const counts = {};
  recent.forEach(r => { if (r.focus_activity) { const key = r.focus_activity.trim(); counts[key] = (counts[key] || 0) + 1; } });
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const el = document.getElementById('focusTop5');
  if (!el) return;
  if (sorted.length === 0) { el.innerHTML = `<div style="padding:16px 0;text-align:center;"><p style="font-size:13px;color:var(--text-light);">기록을 쌓으면 몰입 활동이 보여요 🎯</p></div>`; return; }
  const maxVal = sorted[0][1];
  el.innerHTML = sorted.map(([name, count], i) => `
    <div class="top-item">
      <div class="top-rank rank-${Math.min(i+1,3)}" style="${i>2?'background:var(--bg);color:var(--text-sub);':''}">${i+1}</div>
      <div class="top-item-content">
        <div class="top-item-label">${name}</div>
        <div class="top-item-bar-wrap"><div class="top-item-bar" style="width:${Math.round(count/maxVal*100)}%;background:linear-gradient(90deg,var(--secondary),#3A9A9C);"></div></div>
      </div>
      <div class="top-item-count">${count}회</div>
    </div>`).join('');
}

function renderEmotionChart(records) {
  const days = 14;
  const labels = [];
  const emotionData = {};
  Object.keys(EMOTION_EMOJI).forEach(e => { emotionData[e] = []; });
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = formatDate(d);
    labels.push(`${d.getMonth()+1}/${d.getDate()}`);
    const rec = records.find(r => r.record_date === ds);
    Object.keys(EMOTION_EMOJI).forEach(e => { emotionData[e].push(rec && safeArray(rec.emotion_keywords).includes(e) ? 1 : 0); });
  }
  const allEmotions = {};
  records.forEach(r => { safeArray(r.emotion_keywords).forEach(e => { allEmotions[e] = (allEmotions[e] || 0) + 1; }); });
  const sorted = Object.entries(allEmotions).sort((a,b) => b[1]-a[1]);
  const summaryEl = document.getElementById('emotionSummary');
  if (summaryEl) {
    summaryEl.innerHTML = sorted.map(([e, cnt]) => {
      const info = EMOTION_EMOJI[e] || { emoji: '💭', color: '#aaa', bg: '#f5f5f5' };
      return `<span class="emotion-chip" style="background:${info.bg};color:${info.color};">${info.emoji} ${e} <strong>${cnt}</strong></span>`;
    }).join('');
  }
  const ctx = document.getElementById('emotionChart');
  if (!ctx) return;
  if (window._emotionChart) window._emotionChart.destroy();
  const positiveEmotions = ['기쁨', '자신감', '호기심', '평온함'];
  const allData = positiveEmotions.map(e => labels.map((_, i) => emotionData[e][i]));
  const combined = labels.map((_, i) => allData.reduce((s, d) => s + d[i], 0));
  window._emotionChart = new Chart(ctx, {
    type: 'bar',
    data: { labels, datasets: [{ label: '긍정 감정', data: combined, backgroundColor: labels.map((_, i) => { const v = combined[i]; return v > 2 ? 'rgba(255,143,171,0.8)' : v > 0 ? 'rgba(255,143,171,0.4)' : 'rgba(220,220,220,0.4)'; }), borderRadius: 6, borderSkipped: false }] },
    options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { display: false } }, scales: { y: { display: false, max: 5 }, x: { grid: { display: false }, ticks: { font: { size: 10 } } } } }
  });
}

function renderStrengths(records) {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const recent = records.filter(r => r.record_date && new Date(r.record_date) >= sevenDaysAgo);
  const scores = calculatePersonalityScores(recent);
  const sorted = Object.entries(scores).sort((a,b)=>b[1]-a[1]).slice(0,4);
  const el = document.getElementById('strengthGrid');
  if (!el) return;
  if (sorted.length === 0 || sorted[0][1] === 0) { el.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:20px 0;"><p style="font-size:13px;color:var(--text-light);">기록이 쌓이면 강점이 보여요 💪</p></div>`; return; }
  el.innerHTML = sorted.map(([key]) => {
    const type = PERSONALITY_TYPES.find(t => t.key === key);
    if (!type) return '';
    return `<div class="strength-item" style="background:linear-gradient(135deg,rgba(${hexToRgb(type.color)},0.1),white);"><span class="strength-icon">${type.emoji}</span><div class="strength-label">${type.label}</div><div class="strength-desc">${type.desc}</div></div>`;
  }).join('');
}

function renderKeywordCloud(records) {
  const wordCount = {};
  records.forEach(r => {
    const text = [r.mom_memo, r.mom_discovery, r.focus_activity].filter(Boolean).join(' ');
    const words = text.replace(/[^\uAC00-\uD7A3\w\s]/g, '').split(/\s+/).filter(w => w.length >= 2);
    words.forEach(w => {
      const stopWords = ['오늘', '아이', '사랑', '이가', '했어요', '있어요', '같아요', '같았어요', '이에요', '해요', '이야', '하고', '그리고'];
      if (!stopWords.includes(w)) wordCount[w] = (wordCount[w] || 0) + 1;
    });
  });
  const sorted = Object.entries(wordCount).sort((a,b)=>b[1]-a[1]).slice(0, 20);
  const el = document.getElementById('keywordCloud');
  if (!el) return;
  if (sorted.length === 0) { el.innerHTML = `<p style="font-size:13px;color:var(--text-light);">메모를 기록하면 키워드가 모여요 🔍</p>`; return; }
  const maxCount = sorted[0][1];
  const colors = [{ bg: 'var(--primary-light)', color: 'var(--primary-dark)' },{ bg: 'var(--secondary-light)', color: '#2A6A6C' },{ bg: 'var(--accent-light)', color: '#7A5C00' },{ bg: 'var(--purple-light)', color: '#5A44A7' },{ bg: 'var(--green-light)', color: '#2D8A5A' }];
  el.innerHTML = sorted.map(([word, count], i) => {
    const size = count >= maxCount * 0.7 ? 3 : count >= maxCount * 0.4 ? 2 : 1;
    const c = colors[i % colors.length];
    return `<span class="keyword-chip kw-size-${size}" style="background:${c.bg};color:${c.color};">${word}</span>`;
  }).join('');
}

function renderRecommendedActivities(records) {
  const scores = calculatePersonalityScores(records);
  const topType = Object.entries(scores).sort((a,b)=>b[1]-a[1])[0]?.[0] || 'creative';
  const activityDB = {
    story:   [{ title: '그림책 함께 읽고 이어 쓰기', desc: '책을 읽은 뒤 "다음엔 어떻게 될까?" 질문으로 이야기 만들기' },{ title: '역할극 놀이', desc: '좋아하는 캐릭터가 되어 이야기를 직접 연기해보기' },{ title: '나만의 동화책 만들기', desc: '그림 그리고 이야기 써서 세상에 하나뿐인 책 완성하기' }],
    creative:[{ title: '자유 미술 놀이', desc: '규칙 없이 원하는 재료로 마음껏 표현하기' },{ title: '점토로 이야기 만들기', desc: '좋아하는 것을 점토로 만들며 상상력 키우기' },{ title: '사진 찍고 꾸미기', desc: '오늘 본 것을 사진으로 담고 이야기 붙이기' }],
    curious: [{ title: '자연 관찰 일지 쓰기', desc: '산책하며 식물, 벌레, 하늘을 관찰하고 기록하기' },{ title: '간단한 과학 실험', desc: '집에서 할 수 있는 색깔 혼합, 물 실험 해보기' },{ title: '도서관에서 궁금한 책 찾기', desc: '"왜?"가 생겼을 때 답을 찾아보는 습관 키우기' }],
    social:  [{ title: '친구와 협동 놀이', desc: '함께 규칙을 만들고 즐기는 보드게임 놀이' },{ title: '가족 신문 만들기', desc: '가족 각자의 한 주를 담은 신문 만들기' },{ title: '도움 나누기 활동', desc: '작은 것 하나를 나누는 경험 해보기' }],
    physical:[{ title: '율동 배우기', desc: '좋아하는 노래에 맞춰 나만의 율동 만들기' },{ title: '자연 속 탐험 놀이', desc: '공원이나 산에서 몸을 움직이며 탐험하기' },{ title: '요가·스트레칭', desc: '동물 동작 따라 하는 키즈 요가로 몸 친해지기' }],
    logical: [{ title: '블록·레고 자유 제작', desc: '설명서 없이 원하는 것을 스스로 만들기' },{ title: '수 놀이·수수께끼', desc: '숫자와 규칙을 활용한 퍼즐 게임 즐기기' },{ title: '요리사가 되어보기', desc: '레시피를 따라 계량하고 순서 지키며 요리하기' }],
    faith:   [{ title: '감사 일기 함께 쓰기', desc: '오늘 감사한 일 3가지를 찾아 이야기 나누기' },{ title: '선행 미션 놀이', desc: '누군가를 위해 작은 선행 한 가지 실천하기' },{ title: '성경 이야기 그림책 읽기', desc: '쉬운 말로 된 성경 이야기로 대화 나누기' }],
  };
  const activities = activityDB[topType] || activityDB['creative'];
  const el = document.getElementById('recommendedActivities');
  if (!el) return;
  el.innerHTML = activities.map((act, i) => `
    <div class="activity-item">
      <div class="activity-num">${i+1}</div>
      <div class="activity-content">
        <div class="activity-title">${act.title}</div>
        <div class="activity-desc">${act.desc}</div>
      </div>
    </div>`).join('');
}

function renderMonthCalendar(records) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const lastDate = new Date(year, month + 1, 0).getDate();
  const today = formatDate(now);
  const recordMap = {};
  records.forEach(r => { if (r.record_date) recordMap[r.record_date] = r; });
  const el = document.getElementById('monthCalendar');
  if (!el) return;
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
  let html = `<div class="month-calendar">`;
  dayNames.forEach(d => { html += `<div class="cal-day-label">${d}</div>`; });
  for (let i = 0; i < firstDay; i++) { html += `<div class="cal-day empty"></div>`; }
  for (let d = 1; d <= lastDate; d++) {
    const ds = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const rec = recordMap[ds];
    const cls = ds === today ? 'today' : (rec?.is_starred ? 'starred' : (rec ? 'recorded' : ''));
    html += `<div class="cal-day ${cls}" onclick="window.location.href='history.html?date=${ds}'">${d}</div>`;
  }
  html += `</div>`;
  el.innerHTML = html;
}

function renderInsight(records) {
  const el = document.getElementById('insightText');
  if (!el || records.length === 0) return;
  el.textContent = INSIGHTS[new Date().getDate() % INSIGHTS.length];
}

function calculatePersonalityScores(records) {
  const scores = { story: 0, creative: 0, curious: 0, social: 0, physical: 0, logical: 0, faith: 0 };
  records.forEach(r => {
    const interests = safeArray(r.interest_fields);
    const expressions = safeArray(r.expression_types);
    const focus = r.focus_activity || '';
    const question = r.main_question || '';
    const social = r.social_type || '';
    const faithNote = r.faith_note || '';
    const interestMap = { '이야기':'story','음악':'creative','미술':'creative','만들기':'creative','자연':'curious','동물':'curious','사람':'social','숫자':'logical','글자':'story','운동':'physical','과학':'curious','영상':'creative','요리':'logical','종교·신앙':'faith' };
    interests.forEach(i => { if (interestMap[i]) scores[interestMap[i]] += 2; });
    const exprMap = { '말':'story','그림':'creative','만들기':'creative','노래':'creative','몸짓':'physical','역할놀이':'story','글쓰기':'story' };
    expressions.forEach(e => { if (exprMap[e]) scores[exprMap[e]] += 1; });
    if (social.includes('리더') || social.includes('함께')) scores.social += 1;
    if (social.includes('돌봄') || social.includes('공감')) scores.social += 2;
    if (faithNote && faithNote.trim().length > 0) scores.faith += 2;
    const allText = [focus, question, r.happiest_moment, r.self_tried].filter(Boolean).join(' ');
    if (/왜|어떻게|궁금|왜냐/.test(allText)) scores.curious += 1;
    if (/만들|그리|색칠|그림|노래|춤/.test(allText)) scores.creative += 1;
    if (/친구|도와|같이|함께/.test(allText)) scores.social += 1;
    if (/뛰|달리|점프|몸|운동/.test(allText)) scores.physical += 1;
    if (/숫자|계산|퍼즐|규칙/.test(allText)) scores.logical += 1;
    if (/하나님|기도|감사|사랑/.test(allText)) scores.faith += 1;
    if (/이야기|역할|상상|동화/.test(allText)) scores.story += 1;
  });
  return scores;
}

function checkNotificationStatus() {
  const saved = localStorage.getItem('sarangi_notification');
  const toggle = document.getElementById('notifToggle');
  if (toggle && saved === 'on') toggle.checked = true;
}

function toggleNotification(enabled) {
  if (enabled) {
    if ('Notification' in window) {
      Notification.requestPermission().then(perm => {
        if (perm === 'granted') {
          localStorage.setItem('sarangi_notification', 'on');
          showToast('🔔 매일 밤 9시에 기록 알림을 드릴게요!');
          scheduleNotification();
        } else {
          localStorage.setItem('sarangi_notification', 'off');
          document.getElementById('notifToggle').checked = false;
          showToast('⚠️ 브라우저 알림 권한이 필요해요');
        }
      });
    }
  } else {
    localStorage.setItem('sarangi_notification', 'off');
    showToast('알림이 꺼졌어요');
  }
}

function scheduleNotification() {
  const now = new Date();
  const target = new Date();
  target.setHours(21, 0, 0, 0);
  if (target <= now) target.setDate(target.getDate() + 1);
  const delay = target - now;
  setTimeout(() => {
    if (Notification.permission === 'granted' && localStorage.getItem('sarangi_notification') === 'on') {
      new Notification('🌸 사랑이 성장지도', { body: '오늘 사랑이의 하루를 기록해보세요 💕', icon: 'icons/icon-192.png' });
      scheduleNotification();
    }
  }, delay);
}

function safeArray(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try { const p = JSON.parse(val); return Array.isArray(p) ? p : []; }
    catch { return val.split(',').map(s => s.trim()).filter(Boolean); }
  }
  return [];
}

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? `${parseInt(result[1],16)},${parseInt(result[2],16)},${parseInt(result[3],16)}` : '255,143,171';
}
