/* =========================================
   사랑이 성장지도 - 분석 로직
   ========================================= */

if (typeof PERSONALITY_TYPES === 'undefined') {
  window.PERSONALITY_TYPES = [
    { key: 'story',   label: '이야기형',    color: '#FF8FAB', emoji: '📖', desc: '말하기·상상·역할놀이·스토리' },
    { key: 'creative',label: '창작형',      color: '#FFD93D', emoji: '🎨', desc: '그림·만들기·음악·디자인' },
    { key: 'curious', label: '탐구형',      color: '#4CC9F0', emoji: '🔬', desc: '왜?질문·과학·자연·관찰' },
    { key: 'social',  label: '관계형',      color: '#95D5B2', emoji: '🤝', desc: '공감·돌봄·리더십·발표' },
    { key: 'physical',label: '신체형',      color: '#FF8066', emoji: '🏃', desc: '운동·춤·활동성' },
    { key: 'logical', label: '논리형',      color: '#C9B8FF', emoji: '🔢', desc: '숫자·규칙·퍼즐·문제해결' },
    { key: 'faith',   label: '신앙·가치형', color: '#FFB347', emoji: '🙏', desc: '기도·감사·사랑·의미질문' },
  ];
}

const Analytics = {

  calcPersonalityScores(records) {
    const scores = { story: 0, creative: 0, curious: 0, social: 0, physical: 0, logical: 0, faith: 0 };
    if (!records || records.length === 0) return scores;

    records.forEach(r => {
      const interests = safeArray(r.interest_fields);
      const expressions = safeArray(r.expression_types);
      const social = r.social_type || '';
      const faithNote = r.faith_note || '';
      const allText = [r.focus_activity, r.main_question, r.happiest_moment, r.self_tried, r.mom_memo].filter(Boolean).join(' ');

      const interestMap = {
        '이야기': { story: 3 }, '음악': { creative: 2, physical: 1 }, '미술': { creative: 3 },
        '만들기': { creative: 2, logical: 1 }, '자연': { curious: 3 }, '동물': { curious: 2, social: 1 },
        '사람': { social: 3 }, '숫자': { logical: 3 }, '글자': { story: 2, logical: 1 },
        '운동': { physical: 3 }, '과학': { curious: 3 }, '영상': { creative: 2, story: 1 },
        '요리': { logical: 2, creative: 1 }, '종교·신앙': { faith: 3 },
      };
      interests.forEach(i => {
        const map = interestMap[i];
        if (map) Object.entries(map).forEach(([k, v]) => { scores[k] += v; });
      });

      const exprMap = {
        '말': { story: 2 }, '그림': { creative: 2 }, '만들기': { creative: 2, logical: 1 },
        '노래': { creative: 2, physical: 1 }, '몸짓': { physical: 2 },
        '역할놀이': { story: 3, social: 1 }, '글쓰기': { story: 2, logical: 1 },
      };
      expressions.forEach(e => {
        const map = exprMap[e];
        if (map) Object.entries(map).forEach(([k, v]) => { scores[k] += v; });
      });

      if (social.includes('리더')) scores.social += 2;
      if (social.includes('돌봄') || social.includes('공감')) scores.social += 3;
      if (social.includes('함께')) scores.social += 1;
      if (faithNote.length > 0) scores.faith += 3;

      const patterns = [
        { regex: /왜|어떻게|궁금|원리|왜냐/, key: 'curious', weight: 2 },
        { regex: /만들|그리|색칠|그림|디자인|꾸미/, key: 'creative', weight: 2 },
        { regex: /친구|도와|같이|함께|사람|리더/, key: 'social', weight: 2 },
        { regex: /뛰|달리|점프|몸|운동|춤|율동/, key: 'physical', weight: 2 },
        { regex: /숫자|계산|퍼즐|규칙|순서|논리/, key: 'logical', weight: 2 },
        { regex: /하나님|기도|감사|사랑|좋아|의미/, key: 'faith', weight: 2 },
        { regex: /이야기|역할|상상|동화|스토리|캐릭터/, key: 'story', weight: 2 },
      ];
      patterns.forEach(({ regex, key, weight }) => {
        if (regex.test(allText)) scores[key] += weight;
      });

      if (r.focus_duration === '김' && r.focus_activity) {
        const actText = r.focus_activity.toLowerCase();
        if (/그림|그리|미술/.test(actText)) scores.creative += 1;
        if (/레고|블록|만들/.test(actText)) scores.creative += 1;
        if (/이야기|책|역할/.test(actText)) scores.story += 1;
        if (/수학|숫자|퍼즐/.test(actText)) scores.logical += 1;
        if (/자연|과학|관찰/.test(actText)) scores.curious += 1;
        if (/운동|뛰기|춤/.test(actText)) scores.physical += 1;
        if (/기도|예배/.test(actText)) scores.faith += 1;
      }
    });

    return scores;
  },

  getInterestFrequency(records, topN = 10) {
    const counts = {};
    records.forEach(r => {
      safeArray(r.interest_fields).forEach(f => { counts[f] = (counts[f] || 0) + 1; });
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, topN).map(([name, count]) => ({ name, count }));
  },

  getFocusFrequency(records, topN = 10) {
    const counts = {};
    records.forEach(r => {
      if (r.focus_activity && r.focus_activity.trim()) {
        const key = r.focus_activity.trim();
        counts[key] = (counts[key] || 0) + 1;
      }
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, topN).map(([activity, count]) => ({ activity, count }));
  },

  getEmotionFrequency(records) {
    const counts = {};
    records.forEach(r => {
      safeArray(r.emotion_keywords).forEach(e => { counts[e] = (counts[e] || 0) + 1; });
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([emotion, count]) => ({ emotion, count }));
  },

  getDailyEmotionData(records, days = 14) {
    const POSITIVE = ['기쁨', '자신감', '호기심', '평온함'];
    const result = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = formatDate(d);
      const rec = records.find(r => r.record_date === ds);
      const emotions = rec ? safeArray(rec.emotion_keywords) : [];
      result.push({
        date: ds, label: `${d.getMonth()+1}/${d.getDate()}`,
        positive: emotions.filter(e => POSITIVE.includes(e)).length,
        total: emotions.length, hasRecord: !!rec,
      });
    }
    return result;
  },

  calcStreak(records) {
    if (!records || records.length === 0) return 0;
    const dates = new Set(records.map(r => r.record_date));
    let streak = 0;
    const now = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      if (dates.has(formatDate(d))) streak++;
      else break;
    }
    return streak;
  },

  getWeeklyConsistency(records, weeks = 8) {
    const result = [];
    for (let i = weeks - 1; i >= 0; i--) {
      const now = new Date();
      const dayOfWeek = now.getDay();
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - dayOfWeek - i * 7);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      const weekRecords = records.filter(r => r.record_date >= formatDate(weekStart) && r.record_date <= formatDate(weekEnd));
      result.push({ weekStart: formatDate(weekStart), weekEnd: formatDate(weekEnd), count: weekRecords.length, rate: Math.round(weekRecords.length / 7 * 100) });
    }
    return result;
  },

  generateStrengthMessages(scores) {
    const sorted = Object.entries(scores).filter(([,v]) => v > 0).sort((a,b) => b[1]-a[1]);
    const msgs = {
      story:   { title: '이야기를 사랑하는 아이', desc: '사랑이는 이야기를 만들고 표현하는 것을 즐겨요. 상상력이 풍부하고 말로 세상을 표현하는 특별한 재능이 자라고 있어요.' },
      creative:{ title: '무엇이든 만들어내는 아이', desc: '사랑이는 자신만의 방식으로 세상을 표현하고 싶어해요. 그림, 만들기, 음악 속에서 사랑이만의 세계가 피어나고 있어요.' },
      curious: { title: '세상이 궁금한 아이', desc: '사랑이는 "왜?"라는 질문을 멈추지 않아요. 이 탐구심이 언젠가 세상의 비밀을 밝히는 힘이 될 거예요.' },
      social:  { title: '사람을 따뜻하게 하는 아이', desc: '사랑이는 사람들과 함께할 때 빛나요. 공감하고 연결하는 능력이 주변 사람들에게 큰 힘이 되고 있어요.' },
      physical:{ title: '몸으로 세상을 느끼는 아이', desc: '사랑이는 몸을 움직이며 세상과 대화해요. 이 활기찬 에너지가 사랑이의 삶을 생동감 있게 만들어주고 있어요.' },
      logical: { title: '질서 속에서 아름다움을 찾는 아이', desc: '사랑이는 규칙과 패턴을 발견할 때 기뻐해요. 이 논리적 사고가 문제를 해결하는 든든한 능력이 되고 있어요.' },
      faith:   { title: '삶의 의미를 묻는 아이', desc: '사랑이는 눈에 보이지 않는 것들에 대해 깊이 생각해요. 이 따뜻한 마음이 사랑이를 더 깊은 사람으로 자라게 해줄 거예요.' },
    };
    return sorted.slice(0, 3).map(([key]) => msgs[key]).filter(Boolean);
  },

  generateWeeklyReportData(records, weekOffset = 0) {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - dayOfWeek - weekOffset * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    const weekRecords = records.filter(r => r.record_date >= formatDate(weekStart) && r.record_date <= formatDate(weekEnd));
    const scores = this.calcPersonalityScores(weekRecords);
    return {
      period: { start: formatDate(weekStart), end: formatDate(weekEnd) },
      records: weekRecords, recordCount: weekRecords.length, scores,
      topInterests: this.getInterestFrequency(weekRecords, 3),
      topFocus: this.getFocusFrequency(weekRecords, 3),
      emotionFreq: this.getEmotionFrequency(weekRecords),
      strengths: this.generateStrengthMessages(scores),
    };
  },

  generateMonthlyReportData(records, yearMonth) {
    const [year, month] = yearMonth.split('-').map(Number);
    const monthRecords = records.filter(r => r.record_date && r.record_date.startsWith(yearMonth));
    const daysInMonth = new Date(year, month, 0).getDate();
    const scores = this.calcPersonalityScores(monthRecords);
    return {
      period: yearMonth, year, month,
      records: monthRecords, recordCount: monthRecords.length,
      consistency: Math.round(monthRecords.length / daysInMonth * 100),
      scores,
      topInterests: this.getInterestFrequency(monthRecords, 5),
      topFocus: this.getFocusFrequency(monthRecords, 5),
      emotionFreq: this.getEmotionFrequency(monthRecords),
      strengths: this.generateStrengthMessages(scores),
      momMemos: monthRecords.filter(r => r.mom_discovery || r.mom_memo).slice(0, 5),
      childQuotes: monthRecords.filter(r => r.child_quote).map(r => r.child_quote),
    };
  },

  getSixMonthTrend(records) {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const ym = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      const monthRecords = records.filter(r => r.record_date?.startsWith(ym));
      months.push({ yearMonth: ym, label: `${d.getMonth()+1}월`, scores: this.calcPersonalityScores(monthRecords), recordCount: monthRecords.length });
    }
    return months;
  },

  classifyQuestions(records) {
    const questions = records.filter(r => r.main_question).map(r => r.main_question);
    const types = { 탐구형: 0, 확인형: 0, 상상형: 0, 감정형: 0, 신앙형: 0 };
    questions.forEach(q => {
      if (/왜|어떻게|어째서|원리|이유/.test(q)) types.탐구형++;
      if (/뭐야|무엇|이게|저게|무슨/.test(q)) types.확인형++;
      if (/어떻게 돼|할 수 있어|~면|만약/.test(q)) types.상상형++;
      if (/슬퍼|좋아|무서워|화나|기뻐|싫어/.test(q)) types.감정형++;
      if (/하나님|기도|천국|예수|성경/.test(q)) types.신앙형++;
    });
    return { types, total: questions.length };
  },

  extractKeywords(records, topN = 20) {
    const stopWords = new Set(['오늘','사랑','이가','했어요','있어요','같아요','해요','이야','하고','그리고','아이','엄마','에서','이를','에게','보다','으로','이랑','하면','있는','이번','저번','것이','때가','이런','이때','했는데','겠어요','같았어요']);
    const wordCount = {};
    records.forEach(r => {
      const text = [r.mom_memo, r.mom_discovery, r.focus_activity, r.happiest_moment].filter(Boolean).join(' ');
      const words = text.replace(/[^\uAC00-\uD7A3\u3131-\u314E\w\s]/g, '').split(/\s+/);
      words.forEach(w => {
        const cleaned = w.trim();
        if (cleaned.length >= 2 && cleaned.length <= 8 && !stopWords.has(cleaned)) {
          wordCount[cleaned] = (wordCount[cleaned] || 0) + 1;
        }
      });
    });
    return Object.entries(wordCount).sort((a, b) => b[1] - a[1]).slice(0, topN).map(([word, count]) => ({ word, count }));
  },

  generateCareerHint(scores) {
    const sorted = Object.entries(scores).filter(([,v]) => v > 0).sort((a,b) => b[1]-a[1]);
    if (sorted.length === 0) return null;
    const mainType = sorted[0][0];
    const secondType = sorted[1]?.[0];
    const hints = {
      story:   { icon: '📖', possibility: '이야기를 만들고 나누는 삶', desc: '사람들에게 이야기로 연결되고 영향을 주는 삶과 잘 어울릴 수 있어요.', examples: '선생님, 작가, 스토리텔러, 상담사, 연출가' },
      creative:{ icon: '🎨', possibility: '아름다움을 창조하는 삶', desc: '자신만의 방식으로 세상을 표현하고 무언가를 만들어내는 삶을 사랑할 수 있어요.', examples: '예술가, 디자이너, 건축가, 크리에이터, 음악가' },
      curious: { icon: '🔬', possibility: '세상의 원리를 밝히는 삶', desc: '끊임없이 탐구하고 진실을 찾아가는 삶과 잘 어울릴 수 있어요.', examples: '과학자, 연구원, 의사, 탐험가, 공학자' },
      social:  { icon: '🤝', possibility: '사람들을 연결하고 돕는 삶', desc: '사람들과 함께하며 공감하고 성장을 이끄는 삶을 사랑할 수 있어요.', examples: '상담사, 교사, 의료인, 사회복지사, 리더' },
      physical:{ icon: '🏃', possibility: '몸으로 세상과 대화하는 삶', desc: '움직임과 활동 속에서 기쁨을 찾고 에너지를 나누는 삶과 잘 맞을 수 있어요.', examples: '운동선수, 무용가, 체육 교사, 물리치료사' },
      logical: { icon: '🔢', possibility: '질서와 패턴에서 아름다움을 찾는 삶', desc: '정밀한 사고와 문제 해결로 세상을 더 나은 곳으로 만드는 삶과 어울릴 수 있어요.', examples: '수학자, 프로그래머, 엔지니어, 분석가' },
      faith:   { icon: '🙏', possibility: '가치와 사랑으로 세상을 움직이는 삶', desc: '삶의 의미를 묻고 따뜻한 가치로 사람들에게 영향을 주는 삶이 잘 맞을 수 있어요.', examples: '목회자, 상담사, 교육자, 사회적 기업가' },
    };
    return { mainType, secondType, mainHint: hints[mainType], secondHint: secondType ? hints[secondType] : null, warning: '⚠️ 이것은 단정이 아니라 가능성의 씨앗이에요. 7살의 관심이 평생의 방향을 결정하지 않아요. 중요한 것은 오늘 사랑이가 즐겁게 탐험하고 있는가예요 💕' };
  },

  generateCareerRecommendations(scores) {
    const sorted = Object.entries(scores).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    if (sorted.length === 0) return [];
    const careerDB = {
      story:   [{ job: '작가 · 소설가', emoji: '✍️', desc: '상상 속 세계를 글로 펼쳐요', color: '#FF8FAB', tags: ['창의','언어','표현'] },{ job: '방송 진행자', emoji: '🎙️', desc: '이야기로 사람들과 연결해요', color: '#FF6B9D', tags: ['소통','언어','엔터'] },{ job: '초등 교사', emoji: '🏫', desc: '이야기로 아이들을 가르쳐요', color: '#FFB5C8', tags: ['교육','돌봄','소통'] },{ job: '영화 감독', emoji: '🎬', desc: '이야기를 영상으로 만들어요', color: '#C9B8FF', tags: ['예술','연출','창의'] },{ job: '상담사', emoji: '💝', desc: '이야기로 마음을 치료해요', color: '#FF8FAB', tags: ['공감','치유','소통'] }],
      creative:[{ job: '그래픽 디자이너', emoji: '🎨', desc: '아름다운 것을 만들어내요', color: '#FFD93D', tags: ['시각','창의','디자인'] },{ job: '일러스트레이터', emoji: '🖌️', desc: '그림으로 이야기를 전해요', color: '#FFB5A7', tags: ['그림','표현','예술'] },{ job: '건축가', emoji: '🏛️', desc: '공간을 아름답게 디자인해요', color: '#C9B8FF', tags: ['공간','설계','예술'] },{ job: '패션 디자이너', emoji: '👗', desc: '옷으로 아름다움을 표현해요', color: '#FF8FAB', tags: ['패션','창의','트렌드'] },{ job: 'UX 디자이너', emoji: '📱', desc: '사람을 위한 디자인을 해요', color: '#A8E6CF', tags: ['디자인','기술','공감'] }],
      curious: [{ job: '과학자 · 연구원', emoji: '🔬', desc: '세상의 비밀을 밝혀요', color: '#4CC9F0', tags: ['탐구','분석','발견'] },{ job: '의사 · 수의사', emoji: '🩺', desc: '생명의 신비를 탐구해요', color: '#95D5B2', tags: ['생명','탐구','돌봄'] },{ job: '우주 탐험가', emoji: '🚀', desc: '우주의 신비를 탐험해요', color: '#4CC9F0', tags: ['탐험','과학','미래'] },{ job: '자연 다큐 감독', emoji: '🌿', desc: '자연의 이야기를 기록해요', color: '#A8E6CF', tags: ['자연','탐구','예술'] },{ job: '발명가 · 엔지니어', emoji: '⚙️', desc: '문제를 해결하는 것을 만들어요', color: '#B8E4FF', tags: ['발명','기술','창의'] }],
      social:  [{ job: '상담 심리사', emoji: '🧠', desc: '마음의 언어를 이해해요', color: '#95D5B2', tags: ['심리','공감','치유'] },{ job: '사회복지사', emoji: '🤝', desc: '도움이 필요한 사람을 도와요', color: '#4CC9F0', tags: ['봉사','공감','사회'] },{ job: '이벤트 플래너', emoji: '🎉', desc: '특별한 순간을 만들어요', color: '#FFD93D', tags: ['기획','소통','창의'] },{ job: '외교관', emoji: '🌏', desc: '세계를 연결하는 다리가 돼요', color: '#B8E4FF', tags: ['소통','문화','리더십'] },{ job: '유튜버 · 크리에이터', emoji: '📹', desc: '사람들과 함께 성장해요', color: '#FF8FAB', tags: ['소통','창의','미디어'] }],
      physical:[{ job: '운동선수', emoji: '🏅', desc: '몸으로 최고를 향해 나아가요', color: '#FF8066', tags: ['운동','도전','인내'] },{ job: '무용가 · 댄서', emoji: '💃', desc: '몸으로 감정을 표현해요', color: '#FF8FAB', tags: ['예술','몸','표현'] },{ job: '체육 교사', emoji: '⚽', desc: '움직임의 기쁨을 나눠요', color: '#A8E6CF', tags: ['교육','운동','에너지'] },{ job: '물리 치료사', emoji: '💪', desc: '몸을 회복시키는 도움을 줘요', color: '#95D5B2', tags: ['의료','운동','돌봄'] },{ job: '모험 가이드', emoji: '🧗', desc: '자연 속 모험을 이끌어요', color: '#FFD93D', tags: ['자연','모험','리더십'] }],
      logical: [{ job: '프로그래머', emoji: '💻', desc: '코드로 세상을 바꿔요', color: '#C9B8FF', tags: ['기술','논리','창의'] },{ job: '수학자', emoji: '🔢', desc: '숫자 속 아름다움을 찾아요', color: '#9B7FFF', tags: ['수학','분석','논리'] },{ job: '게임 개발자', emoji: '🎮', desc: '재미있는 세계를 만들어요', color: '#FF8FAB', tags: ['기술','창의','게임'] },{ job: 'AI 연구원', emoji: '🤖', desc: '미래의 지능을 만들어요', color: '#4CC9F0', tags: ['AI','미래','기술'] },{ job: '건축 엔지니어', emoji: '🏗️', desc: '정밀하고 안전한 구조를 설계해요', color: '#B8E4FF', tags: ['설계','수학','건축'] }],
      faith:   [{ job: '목사 · 사역자', emoji: '✝️', desc: '사랑과 믿음으로 사람을 이끌어요', color: '#FFB347', tags: ['신앙','리더십','사랑'] },{ job: '선교사', emoji: '🌍', desc: '세계 곳곳에 사랑을 전해요', color: '#95D5B2', tags: ['신앙','봉사','문화'] },{ job: '사회적 기업가', emoji: '🌱', desc: '가치로 세상을 변화시켜요', color: '#A8E6CF', tags: ['가치','사업','변화'] },{ job: '음악 사역자', emoji: '🎵', desc: '음악으로 하나님을 찬양해요', color: '#FFD93D', tags: ['음악','신앙','예배'] },{ job: '윤리 교수', emoji: '📜', desc: '올바른 가치를 가르쳐요', color: '#FFB5A7', tags: ['교육','가치','철학'] }],
    };
    const recommendations = [];
    const usedJobs = new Set();
    sorted.slice(0, 3).forEach(([type], idx) => {
      const careers = careerDB[type] || [];
      careers.slice(0, idx === 0 ? 3 : 2).forEach(c => {
        if (!usedJobs.has(c.job)) { usedJobs.add(c.job); recommendations.push({ ...c, type, rank: idx + 1 }); }
      });
    });
    return recommendations.slice(0, 8);
  },

  predictMBTI(scores, records = []) {
    const eScore = (scores.social || 0) * 2 + (scores.story || 0) * 0.5;
    const iScore = (scores.logical || 0) * 1.5 + (scores.curious || 0) * 0.8 + (scores.creative || 0) * 0.5;
    let socialCount = 0, aloneCount = 0;
    records.forEach(r => {
      const s = r.social_type || '';
      if (s.includes('혼자') || s.includes('독립')) aloneCount++;
      else if (s.includes('함께') || s.includes('리더') || s.includes('돌봄')) socialCount++;
    });
    const eFinal = eScore + socialCount;
    const iFinal = iScore + aloneCount;
    const EI = eFinal >= iFinal ? 'E' : 'I';
    const nScore = (scores.curious || 0) * 2 + (scores.creative || 0) * 1.5 + (scores.story || 0) * 1;
    const sScore = (scores.physical || 0) * 2 + (scores.logical || 0) * 1;
    const NS = nScore >= sScore ? 'N' : 'S';
    const tScore = (scores.logical || 0) * 2 + (scores.curious || 0) * 1;
    const fScore = (scores.social || 0) * 2 + (scores.faith || 0) * 2 + (scores.story || 0) * 1;
    let feelCount = 0;
    records.forEach(r => {
      const emotions = typeof r.emotion_keywords === 'string' ? r.emotion_keywords : JSON.stringify(r.emotion_keywords || '');
      if (/공감|감동|슬퍼|기뻐|사랑/.test(emotions)) feelCount++;
    });
    const TF = tScore >= (fScore + feelCount * 0.5) ? 'T' : 'F';
    const jScore = (scores.logical || 0) * 1.5 + (scores.faith || 0) * 0.5;
    const pScore = (scores.creative || 0) * 2 + (scores.physical || 0) * 1 + (scores.curious || 0) * 0.5;
    const JP = jScore >= pScore ? 'J' : 'P';
    const mbtiType = `${EI}${NS}${TF}${JP}`;
    const mbtiInfo = {
      ENFJ: { nickname: '따뜻한 리더 토끼 🐰', desc: '사람들에게 에너지를 주고 이끄는 타고난 리더형이에요.', strengths: ['리더십','공감','소통','영감'], color: '#FF8FAB' },
      ENFP: { nickname: '반짝이는 아이디어 토끼 🐰', desc: '넘치는 상상력과 열정으로 주변을 밝게 만들어요.', strengths: ['창의','열정','유연성','공감'], color: '#FFB5A7' },
      ENTJ: { nickname: '당찬 도전가 토끼 🐰', desc: '목표를 향해 용감하게 나아가는 전략가예요.', strengths: ['전략','리더십','결단','분석'], color: '#9B7FFF' },
      ENTP: { nickname: '엉뚱한 발명가 토끼 🐰', desc: '독창적인 아이디어로 세상을 놀라게 해요.', strengths: ['창의','논리','혁신','호기심'], color: '#4CC9F0' },
      INFJ: { nickname: '깊은 생각의 토끼 🐰', desc: '조용하지만 깊은 통찰력을 가진 이상주의자예요.', strengths: ['통찰','공감','이상','헌신'], color: '#C9B8FF' },
      INFP: { nickname: '꿈꾸는 시인 토끼 🐰', desc: '풍부한 감성과 상상력을 가진 몽상가예요.', strengths: ['공감','창의','진정성','이상'], color: '#FFB5C8' },
      INTJ: { nickname: '조용한 천재 토끼 🐰', desc: '혼자만의 시간에 깊이 생각하고 계획하는 전략가예요.', strengths: ['전략','독립','논리','통찰'], color: '#9B7FFF' },
      INTP: { nickname: '탐구하는 철학자 토끼 🐰', desc: '끊임없이 "왜?"를 묻는 지적 탐구자예요.', strengths: ['분석','논리','탐구','독창성'], color: '#4CC9F0' },
      ESFJ: { nickname: '모두를 챙기는 토끼 🐰', desc: '주변 사람들을 세심하게 챙기는 따뜻한 친구예요.', strengths: ['배려','협력','친화','책임감'], color: '#95D5B2' },
      ESFP: { nickname: '신나는 파티 토끼 🐰', desc: '어디서든 에너지와 웃음을 전파해요.', strengths: ['활기','적응력','열정','친화'], color: '#FFD93D' },
      ESTJ: { nickname: '믿음직한 대장 토끼 🐰', desc: '규칙과 질서를 지키며 책임감 있게 행동해요.', strengths: ['책임감','조직력','신뢰','리더십'], color: '#FF8066' },
      ESTP: { nickname: '모험가 토끼 🐰', desc: '행동을 먼저 하고 나중에 생각하는 대담한 모험가예요.', strengths: ['행동력','적응력','현실감','용기'], color: '#FF8066' },
      ISFJ: { nickname: '조용한 수호자 토끼 🐰', desc: '조용히 주변을 돌보는 든든한 지킴이예요.', strengths: ['세심함','돌봄','신뢰','헌신'], color: '#A8E6CF' },
      ISFP: { nickname: '자유로운 예술가 토끼 🐰', desc: '자신만의 감성으로 아름다움을 표현하는 예술가예요.', strengths: ['감성','창의','적응력','온화함'], color: '#FFB5C8' },
      ISTJ: { nickname: '꼼꼼한 기록가 토끼 🐰', desc: '책임감이 강하고 세심하게 계획하는 신뢰의 아이콘이에요.', strengths: ['책임감','계획','신뢰','꼼꼼함'], color: '#B8E4FF' },
      ISTP: { nickname: '손재주 장인 토끼 🐰', desc: '조용히 관찰하다가 핵심을 꿰뚫는 장인이에요.', strengths: ['분석','독립','실용성','집중력'], color: '#C9B8FF' },
    };
    const info = mbtiInfo[mbtiType] || mbtiInfo['ENFP'];
    const confidence = Math.min(95, Math.max(30, 30 + records.length * 3));
    const confidenceLabel = confidence >= 70 ? '높음 🎯' : confidence >= 50 ? '보통 📊' : '참고용 💡';
    const dimensions = [
      { left: 'E 외향', right: 'I 내향', value: eFinal >= iFinal ? Math.round((eFinal/(eFinal+iFinal+0.001))*100) : 100-Math.round((iFinal/(eFinal+iFinal+0.001))*100), chosen: EI, leftColor: '#FF8FAB', rightColor: '#C9B8FF' },
      { left: 'N 직관', right: 'S 감각', value: nScore >= sScore ? Math.round((nScore/(nScore+sScore+0.001))*100) : 100-Math.round((sScore/(nScore+sScore+0.001))*100), chosen: NS, leftColor: '#4CC9F0', rightColor: '#FFD93D' },
      { left: 'T 사고', right: 'F 감정', value: tScore >= fScore ? Math.round((tScore/(tScore+fScore+0.001))*100) : 100-Math.round((fScore/(tScore+fScore+0.001))*100), chosen: TF, leftColor: '#9B7FFF', rightColor: '#FF8FAB' },
      { left: 'J 계획', right: 'P 탐색', value: jScore >= pScore ? Math.round((jScore/(jScore+pScore+0.001))*100) : 100-Math.round((pScore/(jScore+pScore+0.001))*100), chosen: JP, leftColor: '#A8E6CF', rightColor: '#FFB5A7' },
    ];
    return { type: mbtiType, info, dimensions, confidence, confidenceLabel, disclaimer: '🐰 MBTI는 공식 검사가 아닌 기록 패턴 기반 예상이에요! 아이의 성향은 매일 성장하고 변화해요. 참고용으로만 봐주세요 💕' };
  },
};

window.Analytics = Analytics;
