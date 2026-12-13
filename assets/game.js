(function () {
  'use strict';

  const STORAGE_KEY = 'math6a_quest_progress_v1';
  const DATA = window.MATH_QUEST_DATA;
  const STAGE_META = [
    { key: 'mc', title: 'Stage 1：暖身偵查站', sub: '選擇題（6 題・12 分）', icon: '🎯' },
    { key: 'fill', title: 'Stage 2：密碼破解室', sub: '填充題（15 題・30 分）', icon: '🔐' },
    { key: 'calc', title: 'Stage 3：運算修練場', sub: '計算題（10 題・30 分）', icon: '🧮' },
    { key: 'app', title: 'Stage 4：大魔王實戰', sub: '應用題（7 題・28 分）', icon: '🐉' },
  ];
  const MC_LABELS = { A: '➀', B: '➁', C: '➂', D: '➃' };

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { chapters: {}, combo: 0, ghBaseUrl: '' };
  }

  function saveProgress(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderMathHtml(text) {
    if (!text) return '';
    const pre = String(text)
      .replace(/\{=\}/g, '=')
      .replace(/\{<=\}/g, '≤')
      .replace(/\{>=\}/g, '≥')
      .replace(/\{!=\}/g, '≠')
      .replace(/\{\*\}/g, '×')
      .replace(/\{x\}|\{y\}/g, '□');
    let html = escapeHtml(pre);
    html = html.replace(/\{frac\(([^,]+),([^)]+)\)\}/g, (_, n, d) => {
      return `<span class="frac"><span class="frac-num">${n}</span><span class="frac-den">${d}</span></span>`;
    });
    return html;
  }

  function getChapterResult(progress, chapter) {
    const chProg = progress.chapters[chapter.id] || { answers: {} };
    let score = 0;
    let answered = 0;
    let correctCount = 0;
    let totalItems = 0;
    const wrongIds = [];

    for (const st of STAGE_META) {
      for (const q of chapter.stages[st.key]) {
        totalItems += 1;
        const rec = chProg.answers[q.id];
        if (rec) {
          answered += 1;
          score += rec.earned || 0;
          if (rec.isCorrect) correctCount += 1;
          else wrongIds.push({ stage: st.key, q });
        }
      }
    }
    const passed = score >= chapter.passThreshold;
    let stars = 0;
    if (score >= 95) stars = 3;
    else if (score >= 85) stars = 2;
    else if (score >= 76) stars = 1;
    return { score, answered, correctCount, totalItems, passed, stars, wrongIds };
  }

  function qrImgUrl(targetUrl, size = 150) {
    return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(targetUrl)}`;
  }

  function isHttpHosted() {
    return window.location.protocol === 'http:' || window.location.protocol === 'https:';
  }

  // =========================================================
  // HUB PAGE (index.html)
  // =========================================================
  function initHub() {
    const progress = loadProgress();
    const container = document.getElementById('hub-root');
    if (!container) return;

    let totalAnswered = 0;
    let totalCleared = 0;
    let totalStars = 0;
    const allWrongs = [];

    const cardsHtml = DATA.chapters.map((ch) => {
      const res = getChapterResult(progress, ch);
      totalAnswered += res.answered;
      if (res.passed) totalCleared += 1;
      totalStars += res.stars;
      for (const w of res.wrongIds) {
        allWrongs.push({ chapter: ch, stage: w.stage, q: w.q });
      }
      const starStr = res.stars > 0 ? '⭐'.repeat(res.stars) : '未獲星等';
      const badgeCls = res.passed ? 'badge-chip unlocked' : 'badge-chip';
      const badgeText = res.passed ? `🏅 已獲得：${ch.badge}` : `🔒 ${ch.badge}（需 ≥ 76 分）`;
      const btnText = res.answered > 0 ? '繼續挑戰 / 複習' : '開始闖關';

      return `
        <article class="island-card ${res.passed ? 'cleared' : ''}">
          <div>
            <div class="island-head">
              <div style="display:flex;gap:12px;align-items:center;">
                <div class="island-icon" style="background:${ch.themeColor}">${ch.icon}</div>
                <div>
                  <h2 class="island-title">${escapeHtml(ch.shortTitle)}</h2>
                  <p class="island-sub">${escapeHtml(ch.islandName)} ・ ${escapeHtml(ch.subtitle)}</p>
                </div>
              </div>
            </div>
            <div style="margin-top:12px;">
              <span class="${badgeCls}">${badgeText}</span>
            </div>
            <div style="margin-top:16px;">
              <div class="progress-wrap">
                <div class="progress-fill" style="width:${Math.min(100, res.score)}%"></div>
                <div class="pass-marker" title="過關門檻 76 分"></div>
                <div class="pass-marker-lbl">76分過關</div>
              </div>
              <div class="island-stats" style="margin-top:20px;">
                <span>得分：<strong>${res.score} / 100</strong> 分（${starStr}）</span>
                <span style="color:var(--muted);">已答 ${res.answered} / ${res.totalItems} 題</span>
              </div>
            </div>
          </div>
          <div class="action-row" style="margin-top:6px;">
            <a class="btn btn-primary" style="width:100%;background:${ch.themeColor}" href="${ch.page}">${btnText} →</a>
          </div>
        </article>
      `;
    }).join('');

    container.innerHTML = `
      <section class="hero-card">
        <div class="hero-top">
          <div>
            <h1>🗺️ 115 學年度六上數學・期末闖關大冒險</h1>
            <p>涵蓋第 5～8 單元平時練習與期末總複習共 <strong>190 題</strong>（每章皆為 4 關自由挑戰，總分 <strong>&gt; 75 分（≥ 76 分）</strong> 即可過關拿徽章！）</p>
          </div>
        </div>
        <div class="hero-metrics">
          <div class="metric-box"><div class="val">${totalCleared} / 5</div><div class="lbl">已通關章節徽章</div></div>
          <div class="metric-box"><div class="val">${totalStars} / 15 ★</div><div class="lbl">累積收集星等</div></div>
          <div class="metric-box"><div class="val">${totalAnswered} / ${DATA.totalQuestions}</div><div class="lbl">已完成作答題數</div></div>
          <div class="metric-box"><div class="val">${allWrongs.length} 題</div><div class="lbl">待複習錯題數</div></div>
        </div>
        <div class="hero-actions">
          <button class="btn btn-warn" id="btn-open-wrong">🩺 錯題急救箱（${allWrongs.length} 題）</button>
          <button class="btn btn-ghost" id="btn-toggle-qr">📱 分享連結與 QR Code</button>
          <button class="btn btn-ghost" id="btn-reset-all">🔄 重置所有進度</button>
        </div>
      </section>

      <section id="qr-panel" class="panel-card hidden">
        <h2 style="margin-top:0;">📱 班級分享與 GitHub Pages QR Code 中心</h2>
        <p style="margin:4px 0 12px;color:var(--muted);">
          發佈至 GitHub Pages 後，系統會自動依目前網址產生 QR Code 供學生掃描。若現在為本機離線開啟，您也可以輸入預計發佈的 GitHub Pages 網址來預覽或列印 QR Code。
        </p>
        <div class="input-row">
          <label for="gh-base-input" style="font-weight:700;">網站根網址：</label>
          <input id="gh-base-input" class="math-input" style="width:min(420px,100%);text-align:left;font-size:0.95rem;" placeholder="例如 https://帳號.github.io/math-quest/">
          <button class="btn btn-primary" id="btn-gen-qr">更新 QR Code</button>
        </div>
        <div id="qr-grid" class="qr-grid"></div>
      </section>

      <section class="island-grid">${cardsHtml}</section>

      <div id="wrong-modal" class="modal-backdrop">
        <div class="modal-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
            <h2 style="margin:0;">🩺 跨章錯題急救箱（共 ${allWrongs.length} 題）</h2>
            <button class="btn btn-secondary" id="btn-close-wrong">關閉 ✕</button>
          </div>
          <div id="wrong-list"></div>
        </div>
      </div>
    `;

    // Wrong-box modal handlers
    const wrongModal = document.getElementById('wrong-modal');
    document.getElementById('btn-open-wrong').addEventListener('click', () => {
      const listEl = document.getElementById('wrong-list');
      if (allWrongs.length === 0) {
        listEl.innerHTML = '<p style="color:var(--success);font-weight:700;">🎉 目前沒有錯題！繼續保持或挑戰下一座島嶼吧！</p>';
      } else {
        listEl.innerHTML = allWrongs.map((item, idx) => {
          const stem = item.q.question || item.q.context || '';
          const ansText = item.q.answerDisplay || (item.q.options ? `${MC_LABELS[item.q.answer]} ${item.q.options[item.q.answer]}` : (item.q.subQuestions ? item.q.subQuestions.map(s => `${s.label} ${s.answerDisplay}`).join('、') : ''));
          const solText = item.q.solution || (item.q.subQuestions ? item.q.subQuestions.map(s => `${s.label} ${s.solution}`).join('<br>') : '');
          return `
            <div style="border:1px solid var(--border);border-radius:14px;padding:14px;margin-bottom:12px;background:#FAFAFA;">
              <div style="font-size:0.85rem;font-weight:700;color:${item.chapter.themeColor};margin-bottom:4px;">
                ${item.chapter.shortTitle} ・ 第 ${item.q.number} 題
              </div>
              <div style="font-weight:600;margin-bottom:8px;">${idx + 1}. ${renderMathHtml(stem)}</div>
              <div style="color:var(--success);font-weight:700;margin-bottom:4px;">正確答案：${renderMathHtml(ansText)}</div>
              <div style="font-size:0.95rem;color:#334155;">解析：${renderMathHtml(solText)}</div>
              <div style="margin-top:8px;">
                <a class="btn btn-secondary" style="min-height:36px;padding:6px 12px;font-size:0.9rem;" href="${item.chapter.page}#${item.stage}-${item.q.number}">前往該題重練 →</a>
              </div>
            </div>
          `;
        }).join('');
      }
      wrongModal.classList.add('open');
    });
    document.getElementById('btn-close-wrong').addEventListener('click', () => wrongModal.classList.remove('open'));
    wrongModal.addEventListener('click', (e) => { if (e.target === wrongModal) wrongModal.classList.remove('open'); });

    // QR panel
    const qrPanel = document.getElementById('qr-panel');
    const ghInput = document.getElementById('gh-base-input');
    const defaultBase = isHttpHosted()
      ? window.location.href.replace(/index\.html.*$/, '').replace(/\?.*$/, '')
      : (progress.ghBaseUrl || '');
    ghInput.value = defaultBase;

    function renderQrGrid() {
      const base = ghInput.value.trim();
      const qrGrid = document.getElementById('qr-grid');
      if (!base || !/^https?:\/\//i.test(base)) {
        qrGrid.innerHTML = '<p style="color:var(--warn);font-weight:700;grid-column:1/-1;">目前為本機離線開啟（<code>file://</code>）。發佈至 GitHub Pages 後會自動生成 QR Code，或請於上方輸入 <code>https://...</code> 網址預覽。</p>';
        return;
      }
      const norm = base.endsWith('/') ? base : base + '/';
      progress.ghBaseUrl = norm;
      saveProgress(progress);
      const pages = [
        { name: '🗺️ 冒險總大廳', file: 'index.html' },
        ...DATA.chapters.map((c) => ({ name: `${c.icon} ${c.shortTitle}`, file: c.page })),
      ];
      qrGrid.innerHTML = pages.map((p) => {
        const url = norm + p.file;
        return `
          <div class="qr-item">
            <img src="${qrImgUrl(url, 150)}" alt="QR Code">
            <div style="font-weight:700;font-size:0.92rem;">${escapeHtml(p.name)}</div>
            <div style="font-size:0.75rem;color:var(--muted);word-break:break-all;margin-top:4px;">${escapeHtml(url)}</div>
          </div>
        `;
      }).join('');
    }

    document.getElementById('btn-toggle-qr').addEventListener('click', () => {
      qrPanel.classList.toggle('hidden');
      if (!qrPanel.classList.contains('hidden')) renderQrGrid();
    });
    document.getElementById('btn-gen-qr').addEventListener('click', renderQrGrid);

    document.getElementById('btn-reset-all').addEventListener('click', () => {
      if (window.confirm('確定要清除全部 5 個單元的闖關分數與紀錄嗎？')) {
        localStorage.removeItem(STORAGE_KEY);
        window.location.reload();
      }
    });
  }

  // =========================================================
  // GRADING HELPERS
  // =========================================================
  function approxEqual(a, b) {
    return Math.abs(Number(a) - Number(b)) < 1e-4;
  }

  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { const t = b; b = a % b; a = t; }
    return a || 1;
  }

  function gradeSpec(spec, values) {
    if (spec.kind === 'number') {
      const raw = (values.val || '').trim().replace(/^約/, '').trim();
      if (!raw || isNaN(Number(raw))) return { valid: false, msg: '請輸入數字' };
      const ok = approxEqual(Number(raw), spec.expected);
      return { valid: true, ok };
    }
    if (spec.kind === 'fraction') {
      const n = parseInt((values.num || '').trim(), 10);
      const d = parseInt((values.den || '').trim(), 10);
      if (isNaN(n) || isNaN(d) || d === 0) return { valid: false, msg: '請填寫完整的分子與分母' };
      if (n === spec.expectedNum && d === spec.expectedDen) return { valid: true, ok: true };
      if (n * spec.expectedDen === d * spec.expectedNum) {
        return { valid: true, ok: false, extraNote: '數值相等，但題目要求化為「最簡分數」喔！' };
      }
      return { valid: true, ok: false };
    }
    if (spec.kind === 'ratio') {
      const a = parseInt((values.a || '').trim(), 10);
      const b = parseInt((values.b || '').trim(), 10);
      if (isNaN(a) || isNaN(b) || b === 0) return { valid: false, msg: '請填寫比的前項與後項' };
      if (a === spec.expectedA && b === spec.expectedB) return { valid: true, ok: true };
      if (a * spec.expectedB === b * spec.expectedA) {
        const g = gcd(spec.expectedA, spec.expectedB);
        if (g === 1) return { valid: true, ok: false, extraNote: '比值相同，但題目要求化為「最簡單整數比」喔！' };
      }
      return { valid: true, ok: false };
    }
    if (spec.kind === 'chips_single') {
      if (!values.choice) return { valid: false, msg: '請先點選一個答案' };
      return { valid: true, ok: values.choice === spec.expected };
    }
    if (spec.kind === 'chips_multi') {
      const picked = (values.choices || []).slice().sort();
      if (picked.length === 0) return { valid: false, msg: '請至少點選一個代號' };
      const exp = spec.expected.slice().sort();
      const ok = picked.length === exp.length && picked.every((v, i) => v === exp[i]);
      return { valid: true, ok };
    }
    if (spec.kind === 'expr') {
      const raw = (values.val || '').trim().replace(/\s+/g, '');
      if (!raw) return { valid: false, msg: '請輸入算式答案' };
      const ok = spec.expected.some((e) => e.toLowerCase() === raw.toLowerCase());
      return { valid: true, ok };
    }
    if (spec.kind === 'multi_num') {
      for (let i = 0; i < spec.fields.length; i++) {
        const raw = (values['f_' + i] || '').trim();
        if (!raw || isNaN(Number(raw))) return { valid: false, msg: '請填寫所有空格的數字' };
      }
      const ok = spec.fields.every((f, i) => approxEqual(Number(values['f_' + i]), f.expected));
      return { valid: true, ok };
    }
    if (spec.kind === 'multi_mixed') {
      for (let i = 0; i < spec.fields.length; i++) {
        const f = spec.fields[i];
        const v = (values['f_' + i] || '').trim();
        if (f.type === 'num' && (!v || isNaN(Number(v)))) return { valid: false, msg: '請填寫所有數字欄位' };
        if (f.type === 'choice' && !v) return { valid: false, msg: '請完成所有選項點選' };
      }
      const ok = spec.fields.every((f, i) => {
        const v = (values['f_' + i] || '').trim();
        return f.type === 'num' ? approxEqual(Number(v), f.expected) : v === f.expected;
      });
      return { valid: true, ok };
    }
    return { valid: false, msg: '未知題型' };
  }

  function renderSpecInputHtml(spec, prefixId, savedValues) {
    const sv = savedValues || {};
    if (spec.kind === 'number') {
      return `
        <div class="input-row">
          <input type="text" inputmode="decimal" class="math-input" id="${prefixId}_val" value="${escapeHtml(sv.val || '')}" placeholder="${escapeHtml(spec.placeholder || '輸入數字')}">
          ${spec.unit ? `<span class="unit-lbl">${escapeHtml(spec.unit)}</span>` : ''}
        </div>
      `;
    }
    if (spec.kind === 'fraction') {
      return `
        <div class="input-row">
          <div class="frac-input-box">
            <input type="text" inputmode="numeric" class="math-input" style="width:96px;" id="${prefixId}_num" value="${escapeHtml(sv.num || '')}" placeholder="分子">
            <div class="frac-bar"></div>
            <input type="text" inputmode="numeric" class="math-input" style="width:96px;" id="${prefixId}_den" value="${escapeHtml(sv.den || '')}" placeholder="分母">
          </div>
          <span style="color:var(--muted);font-size:0.92rem;">（請填最簡分數）</span>
        </div>
      `;
    }
    if (spec.kind === 'ratio') {
      return `
        <div class="input-row">
          <input type="text" inputmode="numeric" class="math-input" style="width:96px;" id="${prefixId}_a" value="${escapeHtml(sv.a || '')}" placeholder="前項">
          <span style="font-size:1.4rem;font-weight:800;">：</span>
          <input type="text" inputmode="numeric" class="math-input" style="width:96px;" id="${prefixId}_b" value="${escapeHtml(sv.b || '')}" placeholder="後項">
        </div>
      `;
    }
    if (spec.kind === 'chips_single') {
      return `
        <div class="chip-group" data-single="${prefixId}">
          ${spec.choices.map((c) => `<button type="button" class="chip-btn ${sv.choice === c ? 'active' : ''}" data-val="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
        </div>
      `;
    }
    if (spec.kind === 'chips_multi') {
      const picked = sv.choices || [];
      return `
        <div style="font-size:0.9rem;color:var(--muted);margin-bottom:8px;">（可複選，點選所有符合的代號）</div>
        <div class="chip-group" data-multi="${prefixId}">
          ${spec.choices.map((c) => `<button type="button" class="chip-btn ${picked.includes(c) ? 'active' : ''}" data-val="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
        </div>
      `;
    }
    if (spec.kind === 'expr') {
      return `
        <div class="input-row">
          <input type="text" class="math-input" style="width:170px;" id="${prefixId}_val" value="${escapeHtml(sv.val || '')}" placeholder="${escapeHtml(spec.placeholder || '輸入算式')}">
          ${spec.unit ? `<span class="unit-lbl">${escapeHtml(spec.unit)}</span>` : ''}
        </div>
      `;
    }
    if (spec.kind === 'multi_num') {
      return `
        <div class="input-row" style="gap:14px;">
          ${spec.fields.map((f, i) => `
            <div class="input-row" style="gap:6px;">
              <span class="unit-lbl">${escapeHtml(f.label)}</span>
              <input type="text" inputmode="decimal" class="math-input" style="width:110px;" id="${prefixId}_f_${i}" value="${escapeHtml(sv['f_' + i] || '')}" placeholder="數字">
              <span class="unit-lbl">${escapeHtml(f.unit)}</span>
            </div>
          `).join('')}
        </div>
      `;
    }
    if (spec.kind === 'multi_mixed') {
      return `
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${spec.fields.map((f, i) => {
            if (f.type === 'num') {
              return `
                <div class="input-row" style="gap:6px;">
                  <span class="unit-lbl">${escapeHtml(f.label)}</span>
                  <input type="text" inputmode="decimal" class="math-input" style="width:105px;" id="${prefixId}_f_${i}" value="${escapeHtml(sv['f_' + i] || '')}" placeholder="數字">
                  <span class="unit-lbl">${escapeHtml(f.unit)}</span>
                </div>
              `;
            }
            return `
              <div class="input-row" style="gap:8px;">
                <span class="unit-lbl">${escapeHtml(f.label)}：</span>
                <div class="chip-group" data-field-choice="${prefixId}_f_${i}">
                  ${f.choices.map((c) => `<button type="button" class="chip-btn ${sv['f_' + i] === c ? 'active' : ''}" data-val="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }
    return '';
  }

  function readSpecValues(spec, prefixId, rootEl) {
    if (spec.kind === 'number' || spec.kind === 'expr') {
      return { val: (rootEl.querySelector(`#${prefixId}_val`) || {}).value || '' };
    }
    if (spec.kind === 'fraction') {
      return {
        num: (rootEl.querySelector(`#${prefixId}_num`) || {}).value || '',
        den: (rootEl.querySelector(`#${prefixId}_den`) || {}).value || '',
      };
    }
    if (spec.kind === 'ratio') {
      return {
        a: (rootEl.querySelector(`#${prefixId}_a`) || {}).value || '',
        b: (rootEl.querySelector(`#${prefixId}_b`) || {}).value || '',
      };
    }
    if (spec.kind === 'chips_single') {
      const act = rootEl.querySelector(`[data-single="${prefixId}"] .chip-btn.active`);
      return { choice: act ? act.dataset.val : '' };
    }
    if (spec.kind === 'chips_multi') {
      const acts = [...rootEl.querySelectorAll(`[data-multi="${prefixId}"] .chip-btn.active`)];
      return { choices: acts.map((b) => b.dataset.val) };
    }
    if (spec.kind === 'multi_num') {
      const out = {};
      spec.fields.forEach((_, i) => {
        out['f_' + i] = (rootEl.querySelector(`#${prefixId}_f_${i}`) || {}).value || '';
      });
      return out;
    }
    if (spec.kind === 'multi_mixed') {
      const out = {};
      spec.fields.forEach((f, i) => {
        if (f.type === 'num') {
          out['f_' + i] = (rootEl.querySelector(`#${prefixId}_f_${i}`) || {}).value || '';
        } else {
          const act = rootEl.querySelector(`[data-field-choice="${prefixId}_f_${i}"] .chip-btn.active`);
          out['f_' + i] = act ? act.dataset.val : '';
        }
      });
      return out;
    }
    return {};
  }

  // =========================================================
  // CHAPTER GAME PAGE (ch05.html ~ final.html)
  // =========================================================
  function initChapter(chapterId) {
    const chapter = DATA.chapters.find((c) => c.id === chapterId);
    if (!chapter) return;

    const progress = loadProgress();
    if (!progress.chapters[chapterId]) progress.chapters[chapterId] = { answers: {} };
    const chProg = progress.chapters[chapterId];

    let curStage = 'mc';
    let curIdx = 0;
    let wrongOnly = false;
    let showPad = true;

    // Parse hash like #fill-6
    if (window.location.hash) {
      const m = window.location.hash.slice(1).match(/^(mc|fill|calc|app)-(\d+)$/);
      if (m) {
        curStage = m[1];
        const qNum = parseInt(m[2], 10);
        const foundIdx = chapter.stages[curStage].findIndex((q) => q.number === qNum);
        if (foundIdx >= 0) curIdx = foundIdx;
      }
    }

    const root = document.getElementById('chapter-root');
    let penColor = '#1E293B';
    let penSize = 3;

    function getVisibleList() {
      const all = chapter.stages[curStage];
      if (!wrongOnly) return all;
      return all.filter((q) => chProg.answers[q.id] && !chProg.answers[q.id].isCorrect);
    }

    function renderAll() {
      const res = getChapterResult(progress, chapter);
      const list = getVisibleList();
      if (curIdx >= list.length) curIdx = Math.max(0, list.length - 1);
      const q = list[curIdx] || null;
      const stageMeta = STAGE_META.find((s) => s.key === curStage);
      const isPadStage = curStage !== 'mc';

      const passBannerHtml = res.passed
        ? `
          <div class="pass-banner">
            <div>
              <div style="font-size:1.15rem;font-weight:800;">🎉 恭喜過關！已獲得【${escapeHtml(chapter.badge)}】（${'⭐'.repeat(res.stars)}）</div>
              <div style="font-size:0.95rem;opacity:0.95;">目前總分 ${res.score} 分（已達 &gt; 75 分標準），可以繼續刷高分或前往下一座島嶼！</div>
            </div>
            <a class="btn btn-secondary" href="index.html">回冒險地圖 →</a>
          </div>
        `
        : '';

      const stageTabsHtml = STAGE_META.map((st) => {
        const qs = chapter.stages[st.key];
        let stPts = 0, stMax = 0, stDone = 0;
        for (const item of qs) {
          stMax += item.points;
          const r = chProg.answers[item.id];
          if (r) { stDone += 1; stPts += r.earned || 0; }
        }
        return `
          <button type="button" class="stage-tab ${curStage === st.key ? 'active' : ''}" data-stage="${st.key}">
            <span class="st-name">${st.icon} ${st.title}</span>
            <span class="st-meta">${st.sub} ・ 目前 ${stPts}/${stMax} 分（${stDone}/${qs.length} 題）</span>
          </button>
        `;
      }).join('');

      const pillsHtml = chapter.stages[curStage].map((item, idx) => {
        const r = chProg.answers[item.id];
        const cls = [
          'q-pill',
          q && q.id === item.id ? 'current' : '',
          r ? (r.isCorrect ? 'correct' : 'wrong') : '',
        ].filter(Boolean).join(' ');
        return `<button type="button" class="${cls}" data-goto="${idx}">${item.number}</button>`;
      }).join('');

      let questionCardHtml = '';
      if (!q) {
        questionCardHtml = `
          <div class="q-card">
            <h3 style="margin-top:0;">🎉 本關沒有錯題！</h3>
            <p>您在本關目前沒有答錯的題目，可以關閉「只看錯題」或切換其他關卡挑戰！</p>
            <button type="button" class="btn btn-primary" id="btn-clear-filter">顯示本關全部題目</button>
          </div>
        `;
      } else {
        const savedRec = chProg.answers[q.id] || null;
        let bodyHtml = '';

        if (curStage === 'mc') {
          const picked = savedRec ? savedRec.userVal : '';
          bodyHtml = `
            <p class="q-stem">${q.number}. ${renderMathHtml(q.question)}</p>
            ${q.figure ? `<div class="q-figure"><img src="assets/figures/${q.figure}" alt="題目配圖"></div>` : ''}
            <div class="mc-options">
              ${['A', 'B', 'C', 'D'].map((k) => {
                let cls = 'mc-btn';
                if (savedRec) {
                  if (k === q.answer) cls += ' is-correct';
                  else if (k === picked && picked !== q.answer) cls += ' is-wrong';
                }
                return `<button type="button" class="${cls}" data-mc="${k}"><strong>${MC_LABELS[k]}</strong> <span>${renderMathHtml(q.options[k])}</span></button>`;
              }).join('')}
            </div>
          `;
        } else if (curStage === 'fill' || curStage === 'calc') {
          const savedVals = savedRec ? savedRec.userVal : null;
          bodyHtml = `
            <p class="q-stem">${q.number}. ${renderMathHtml(q.question)}</p>
            ${q.figure ? `<div class="q-figure"><img src="assets/figures/${q.figure}" alt="題目配圖"></div>` : ''}
            <div class="input-zone" id="zone-main">
              ${renderSpecInputHtml(q.spec, 'inp_main', savedVals)}
            </div>
            <div class="action-row">
              <button type="button" class="btn btn-primary" id="btn-submit-q">送出檢查 ✓</button>
              <button type="button" class="btn btn-secondary" id="btn-hint-q">💡 錦囊提示</button>
            </div>
          `;
        } else if (curStage === 'app') {
          const savedSubs = savedRec ? savedRec.subValues : {};
          bodyHtml = `
            <p class="q-stem">${q.number}. ${renderMathHtml(q.context)}</p>
            ${q.figure ? `<div class="q-figure"><img src="assets/figures/${q.figure}" alt="題目配圖"></div>` : ''}
            <div class="input-zone" id="zone-app">
              ${q.subQuestions.map((sq, sIdx) => `
                <div class="subq-block">
                  ${sq.question ? `<div style="font-weight:700;margin-bottom:8px;">${escapeHtml(sq.label)} ${renderMathHtml(sq.question)}</div>` : ''}
                  ${renderSpecInputHtml(sq.spec, `inp_sub_${sIdx}`, savedSubs[sIdx])}
                </div>
              `).join('')}
            </div>
            <div class="action-row">
              <button type="button" class="btn btn-primary" id="btn-submit-q">送出檢查 ✓</button>
              <button type="button" class="btn btn-secondary" id="btn-hint-q">💡 錦囊提示</button>
            </div>
          `;
        }

        let feedbackHtml = '';
        if (savedRec) {
          const boxCls = savedRec.isCorrect ? 'feedback-box ok' : 'feedback-box no';
          const statusTitle = savedRec.isCorrect
            ? `✅ 答對了！獲得 ${savedRec.earned} 分`
            : `❌ 再加油！目前得 ${savedRec.earned} / ${q.points} 分${savedRec.extraNote ? `（${escapeHtml(savedRec.extraNote)}）` : ''}`;
          let ansLine = '';
          let solLine = '';
          if (curStage === 'mc') {
            ansLine = `正確答案：${MC_LABELS[q.answer]} ${renderMathHtml(q.options[q.answer])}`;
            solLine = renderMathHtml(q.solution);
          } else if (curStage === 'fill' || curStage === 'calc') {
            ansLine = `參考答案：${renderMathHtml(q.answerDisplay)}`;
            solLine = renderMathHtml(q.solution);
          } else {
            ansLine = q.subQuestions.map((sq) => `${sq.label ? sq.label + ' ' : ''}${renderMathHtml(sq.answerDisplay)}`).join('　｜　');
            solLine = q.subQuestions.map((sq) => `${sq.label ? '<strong>' + escapeHtml(sq.label) + '</strong> ' : ''}${renderMathHtml(sq.solution)}`).join('<br>');
          }
          feedbackHtml = `
            <div class="${boxCls}">
              <div class="sol-title">${statusTitle}</div>
              <div style="font-weight:700;margin-bottom:6px;">${ansLine}</div>
              <div><strong>詳解：</strong>${solLine}</div>
              ${q.solFigure ? `<div class="q-figure" style="margin-top:10px;"><img src="assets/figures/${q.solFigure}" alt="教師拆解示意圖"><div style="font-size:0.85rem;color:var(--muted);margin-top:4px;">▲ 拆解示意圖</div></div>` : ''}
            </div>
          `;
        }

        questionCardHtml = `
          <div class="q-card">
            <div class="q-tags">
              <span class="q-tag">${escapeHtml(q.section)}</span>
              <span class="q-tag bloom">${escapeHtml(q.bloom)}</span>
              <span class="q-tag pts">配分 ${q.points} 分</span>
            </div>
            ${bodyHtml}
            <div id="hint-area" class="hint-box hidden"></div>
            ${feedbackHtml}
            <div class="action-row" style="justify-content:space-between;border-top:1px solid var(--border);padding-top:14px;margin-top:18px;">
              <button type="button" class="btn btn-secondary" id="btn-prev" ${curIdx === 0 ? 'disabled' : ''}>← 上一題</button>
              <span style="color:var(--muted);font-weight:700;">第 ${curIdx + 1} / ${list.length} 題</span>
              <button type="button" class="btn btn-primary" id="btn-next" ${curIdx >= list.length - 1 ? 'disabled' : ''}>下一題 →</button>
            </div>
          </div>
        `;
      }

      const padHtml = isPadStage && showPad
        ? `
          <aside class="pad-card">
            <div class="pad-head">
              <strong>✏️ 數位計算草稿白板</strong>
              <div class="pad-tools">
                <button type="button" class="tool-btn ${penColor === '#1E293B' ? 'active' : ''}" data-pen="#1E293B">黑筆</button>
                <button type="button" class="tool-btn ${penColor === '#2563EB' ? 'active' : ''}" data-pen="#2563EB">藍筆</button>
                <button type="button" class="tool-btn ${penColor === '#DC2626' ? 'active' : ''}" data-pen="#DC2626">紅筆</button>
                <button type="button" class="tool-btn ${penColor === '#FFFDF7' ? 'active' : ''}" data-pen="#FFFDF7">橡皮擦</button>
                <button type="button" class="tool-btn" id="btn-clear-pad">清空</button>
              </div>
            </div>
            <canvas id="scratch-canvas"></canvas>
            <div style="font-size:0.82rem;color:var(--muted);margin-top:6px;">可用滑鼠或手指直接在此列式計算，不會影響得分。</div>
          </aside>
        `
        : '';

      root.innerHTML = `
        <header class="hud-bar">
          <div class="hud-inner">
            <div class="hud-left">
              <a class="btn-back" href="index.html">← 冒險大廳</a>
              <span class="hud-title">${chapter.icon} ${escapeHtml(chapter.shortTitle)}</span>
            </div>
            <div class="hud-stats">
              <span class="stat-pill ${res.passed ? 'pass' : ''}">得分 ${res.score} / 100（${res.passed ? '已過關 ✓' : '目標 ≥76 分'}）</span>
              <span class="stat-pill combo">🔥 連擊 x${progress.combo || 0}</span>
              <button type="button" class="btn btn-secondary" style="min-height:38px;padding:6px 12px;font-size:0.9rem;" id="btn-page-qr">QR</button>
            </div>
          </div>
        </header>

        <main class="container">
          ${passBannerHtml}
          <div class="stage-tabs">${stageTabsHtml}</div>
          <div class="q-nav-bar">
            <div class="q-pills">${pillsHtml}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="tool-btn ${wrongOnly ? 'active' : ''}" id="btn-wrong-only">只看錯題</button>
              ${isPadStage ? `<button type="button" class="tool-btn ${showPad ? 'active' : ''}" id="btn-toggle-pad">${showPad ? '隱藏草稿板' : '開啟草稿板'}</button>` : ''}
              <button type="button" class="tool-btn" id="btn-reset-ch">重玩本章</button>
            </div>
          </div>

          <div class="play-layout ${isPadStage && showPad ? 'with-pad' : ''}">
            ${questionCardHtml}
            ${padHtml}
          </div>
        </main>

        <div id="page-qr-modal" class="modal-backdrop">
          <div class="modal-box" style="max-width:420px;text-align:center;">
            <h3 style="margin-top:0;">📱 本關分享 QR Code</h3>
            <div id="page-qr-body"></div>
            <button type="button" class="btn btn-secondary" style="margin-top:12px;" id="btn-close-pqr">關閉</button>
          </div>
        </div>
      `;

      // Bind stage switching
      root.querySelectorAll('.stage-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          curStage = btn.dataset.stage;
          curIdx = 0;
          wrongOnly = false;
          renderAll();
        });
      });

      // Bind question pills
      root.querySelectorAll('.q-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
          wrongOnly = false;
          curIdx = parseInt(btn.dataset.goto, 10);
          renderAll();
        });
      });

      // Bind top utility controls
      document.getElementById('btn-wrong-only').addEventListener('click', () => {
        wrongOnly = !wrongOnly;
        curIdx = 0;
        renderAll();
      });
      const togglePadBtn = document.getElementById('btn-toggle-pad');
      if (togglePadBtn) {
        togglePadBtn.addEventListener('click', () => {
          showPad = !showPad;
          renderAll();
        });
      }
      document.getElementById('btn-reset-ch').addEventListener('click', () => {
        if (window.confirm(`確定要清除「${chapter.shortTitle}」的作答紀錄並重玩嗎？`)) {
          progress.chapters[chapterId] = { answers: {} };
          saveProgress(progress);
          curIdx = 0;
          wrongOnly = false;
          renderAll();
        }
      });
      const clearFilterBtn = document.getElementById('btn-clear-filter');
      if (clearFilterBtn) {
        clearFilterBtn.addEventListener('click', () => { wrongOnly = false; renderAll(); });
      }

      // Page QR Modal
      const pqrModal = document.getElementById('page-qr-modal');
      document.getElementById('btn-page-qr').addEventListener('click', () => {
        const body = document.getElementById('page-qr-body');
        if (isHttpHosted()) {
          const url = window.location.href.split('#')[0];
          body.innerHTML = `<img src="${qrImgUrl(url, 180)}" style="width:180px;height:180px;border:1px solid var(--border);border-radius:10px;"><p style="font-size:0.85rem;color:var(--muted);word-break:break-all;">${escapeHtml(url)}</p>`;
        } else if (progress.ghBaseUrl) {
          const url = progress.ghBaseUrl + chapter.page;
          body.innerHTML = `<img src="${qrImgUrl(url, 180)}" style="width:180px;height:180px;border:1px solid var(--border);border-radius:10px;"><p style="font-size:0.85rem;color:var(--muted);word-break:break-all;">${escapeHtml(url)}</p>`;
        } else {
          body.innerHTML = '<p style="color:var(--warn);font-weight:700;">目前為本機離線模式（file://），請發佈至 GitHub Pages 或於冒險大廳設定網址後即可顯示 QR Code。</p>';
        }
        pqrModal.classList.add('open');
      });
      document.getElementById('btn-close-pqr').addEventListener('click', () => pqrModal.classList.remove('open'));
      pqrModal.addEventListener('click', (e) => { if (e.target === pqrModal) pqrModal.classList.remove('open'); });

      // Bind question interactions
      if (q) {
        if (curStage === 'mc') {
          root.querySelectorAll('[data-mc]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const choice = btn.dataset.mc;
              const ok = choice === q.answer;
              progress.combo = ok ? (progress.combo || 0) + 1 : 0;
              chProg.answers[q.id] = {
                isCorrect: ok,
                earned: ok ? q.points : 0,
                userVal: choice,
              };
              saveProgress(progress);
              renderAll();
            });
          });
        } else {
          // Chip toggles
          root.querySelectorAll('[data-single] .chip-btn, [data-field-choice] .chip-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
              btn.parentElement.querySelectorAll('.chip-btn').forEach((b) => b.classList.remove('active'));
              btn.classList.add('active');
            });
          });
          root.querySelectorAll('[data-multi] .chip-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
              btn.classList.toggle('active');
            });
          });

          const hintBtn = document.getElementById('btn-hint-q');
          const hintArea = document.getElementById('hint-area');
          if (hintBtn) {
            hintBtn.addEventListener('click', () => {
              const hintText = curStage === 'app'
                ? q.subQuestions.map((s) => `${s.label ? s.label + ' ' : ''}${s.hint}`).join('<br>')
                : q.hint;
              hintArea.innerHTML = `<strong>💡 解題錦囊：</strong>${renderMathHtml(hintText)}`;
              hintArea.classList.remove('hidden');
            });
          }

          const submitBtn = document.getElementById('btn-submit-q');
          if (submitBtn) {
            submitBtn.addEventListener('click', () => {
              if (curStage === 'fill' || curStage === 'calc') {
                const zone = document.getElementById('zone-main');
                const vals = readSpecValues(q.spec, 'inp_main', zone);
                const g = gradeSpec(q.spec, vals);
                if (!g.valid) { alert(g.msg); return; }
                progress.combo = g.ok ? (progress.combo || 0) + 1 : 0;
                chProg.answers[q.id] = {
                  isCorrect: g.ok,
                  earned: g.ok ? q.points : 0,
                  userVal: vals,
                  extraNote: g.extraNote || '',
                };
              } else {
                const zone = document.getElementById('zone-app');
                const subValues = {};
                let earned = 0;
                let allOk = true;
                const notes = [];
                for (let i = 0; i < q.subQuestions.length; i++) {
                  const sq = q.subQuestions[i];
                  const vals = readSpecValues(sq.spec, `inp_sub_${i}`, zone);
                  const g = gradeSpec(sq.spec, vals);
                  if (!g.valid) { alert(`${sq.label || ''} ${g.msg}`); return; }
                  subValues[i] = vals;
                  if (g.ok) earned += sq.points;
                  else {
                    allOk = false;
                    if (g.extraNote) notes.push(g.extraNote);
                  }
                }
                progress.combo = allOk ? (progress.combo || 0) + 1 : 0;
                chProg.answers[q.id] = {
                  isCorrect: allOk,
                  earned,
                  subValues,
                  extraNote: notes.join('；'),
                };
              }
              saveProgress(progress);
              renderAll();
            });
          }
        }

        const prevBtn = document.getElementById('btn-prev');
        const nextBtn = document.getElementById('btn-next');
        if (prevBtn) prevBtn.addEventListener('click', () => { if (curIdx > 0) { curIdx--; renderAll(); } });
        if (nextBtn) nextBtn.addEventListener('click', () => { if (curIdx < list.length - 1) { curIdx++; renderAll(); } });
      }

      // Scratchpad Canvas init
      const canvas = document.getElementById('scratch-canvas');
      if (canvas) {
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        canvas.width = Math.max(260, rect.width * dpr);
        canvas.height = Math.max(240, rect.height * dpr);
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        let drawing = false;
        let lastX = 0, lastY = 0;

        function pos(e) {
          const r = canvas.getBoundingClientRect();
          return [e.clientX - r.left, e.clientY - r.top];
        }
        canvas.addEventListener('pointerdown', (e) => {
          drawing = true;
          canvas.setPointerCapture(e.pointerId);
          [lastX, lastY] = pos(e);
        });
        canvas.addEventListener('pointermove', (e) => {
          if (!drawing) return;
          const [x, y] = pos(e);
          ctx.strokeStyle = penColor;
          ctx.lineWidth = penColor === '#FFFDF7' ? 18 : penSize;
          ctx.beginPath();
          ctx.moveTo(lastX, lastY);
          ctx.lineTo(x, y);
          ctx.stroke();
          [lastX, lastY] = [x, y];
        });
        canvas.addEventListener('pointerup', () => { drawing = false; });
        canvas.addEventListener('pointercancel', () => { drawing = false; });

        root.querySelectorAll('[data-pen]').forEach((btn) => {
          btn.addEventListener('click', () => {
            penColor = btn.dataset.pen;
            root.querySelectorAll('[data-pen]').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
          });
        });
        document.getElementById('btn-clear-pad').addEventListener('click', () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        });
      }
    }

    renderAll();
  }

  window.MathQuestApp = { initHub, initChapter };
})();
