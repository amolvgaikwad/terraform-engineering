/* Terraform Engineering Academy: UI, standalone build for static hosting (GitHub Pages).
   Progress is kept only in this browser's localStorage. Course content lives in content/ (curriculum, lessons, assessments, glossary). */
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LV = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

let C = null, A = null, G = [], MD = {}, byId = {}, PUB = [], stageById = {};
let P = { checks: {}, read: {}, assign: {}, marks: {}, placement: null, last: null, drafts: {} };

/* ---------------- persistence ---------------- */
try { const s = localStorage.getItem('tea-progress'); if (s) P = Object.assign(P, JSON.parse(s)); } catch (e) {}
function save() {
  try { localStorage.setItem('tea-progress', JSON.stringify(P)); } catch (e) {}
}

/* ---------------- model helpers ---------------- */
const levelOf = l => stageById[l.stage].lvl;
const passed = id => !!(P.checks[id] && P.checks[id].passed);
const placed = id => P.placement && LV.indexOf(levelOf(byId[id])) < LV.indexOf(P.placement.level);
const satisfied = id => passed(id) || placed(id);
const unlocked = l => l.pre.every(satisfied);
const assignOk = id => P.assign[id] && P.assign[id].score / P.assign[id].max >= 0.7;
function levelStats(k) {
  const ls = PUB.filter(l => levelOf(l) === k), planned = C.lessons.filter(l => l.status === 'planned' && stageById[l.stage].lvl === k);
  const c = ls.filter(l => passed(l.id)).length, a = ls.filter(l => assignOk(l.id)).length;
  return { ls, planned, c, a, done: ls.length > 0 && c === ls.length && a === ls.length && planned.length === 0 };
}
function nextLesson() {
  if (P.last && byId[P.last] && byId[P.last].status === 'published' && !passed(P.last) && unlocked(byId[P.last])) return byId[P.last];
  return PUB.find(l => !passed(l.id) && unlocked(l)) || PUB.find(l => !assignOk(l.id)) || null;
}

/* ---------------- markdown ---------------- */
let mm = 0;
function render(el, md) {
  const html = (window.marked && window.DOMPurify)
    ? DOMPurify.sanitize(marked.parse(md), { FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'iframe'], FORBID_ATTR: ['style'] })
    : '<pre>' + esc(md) + '</pre>';
  el.innerHTML = html;
  el.querySelectorAll('table').forEach(t => { const w = document.createElement('div'); w.className = 'tw'; t.replaceWith(w); w.appendChild(t); });
  el.querySelectorAll('a').forEach(a => { const h = a.getAttribute('href') || ''; if (/^https:\/\//.test(h)) { a.target = '_blank'; a.rel = 'noopener'; } else if (!h.startsWith('#')) a.removeAttribute('href'); });
  const nodes = [];
  el.querySelectorAll('pre>code').forEach(code => {
    const pre = code.parentElement, cls = code.className || '';
    if (cls.includes('language-mermaid')) {
      const d = document.createElement('div'); d.className = 'mermaid'; d.id = 'mm' + (++mm); d.textContent = code.textContent; pre.replaceWith(d); nodes.push(d); return;
    }
    if (cls.includes('language-visual')) {
      const f = document.createElement('figure'); pre.replaceWith(f); window.TLA_VISUALS && TLA_VISUALS.mount(f, code.textContent.trim()); return;
    }
    if (window.Prism) {
      const lang = (cls.match(/language-(\w+)/) || [])[1];
      const map = { hcl: 'hcl', bash: 'bash', json: 'json', yaml: 'yaml', sh: 'bash' };
      if (lang && map[lang] && Prism.languages[map[lang]]) code.innerHTML = Prism.highlight(code.textContent, Prism.languages[map[lang]], map[lang]);
    }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cp'; b.textContent = 'Copy';
    b.setAttribute('aria-label', 'Copy code');
    b.addEventListener('click', () => {
      navigator.clipboard.writeText(code.textContent).then(() => { b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 1500); }).catch(() => { b.textContent = 'Select to copy'; });
    });
    pre.appendChild(b);
  });
  if (nodes.length && window.mermaid) mermaid.run({ nodes }).catch(() => nodes.forEach(n => { if (!n.querySelector('svg')) { n.style.textAlign = 'left'; n.innerHTML = '<pre>' + esc(n.textContent) + '</pre>'; } }));
}

/* ---------------- dashboard ---------------- */
function drawPath() {
  const svg = $('path'); const W = 640, H = 420;
  const cols = { Beginner: '#ffd2b0', Intermediate: '#cbbcff', Advanced: '#9be3c2', Expert: '#ffffff' };
  const pts = C.stages.map((s, i) => { const row = Math.floor(i / 4), col = row % 2 ? 3 - i % 4 : i % 4; return { s, x: 80 + col * 160, y: 70 + row * 92 }; });
  let d = 'M' + pts[0].x + ' ' + pts[0].y;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    d += a.y === b.y ? ` L${b.x} ${b.y}` : ` C${a.x + (a.x > 320 ? 60 : -60)} ${a.y} ${b.x + (b.x > 320 ? 60 : -60)} ${b.y} ${b.x} ${b.y}`;
  }
  let g = `<path d="${d}" stroke="#2a1d63" stroke-width="16" fill="none" stroke-linecap="round" opacity=".55"/><path d="${d}" stroke="#fff" stroke-width="2" stroke-dasharray="6 8" fill="none" opacity=".7"/>`;
  pts.forEach(p => {
    const ls = PUB.filter(l => l.stage === p.s.n), tot = C.lessons.filter(l => l.stage === p.s.n).length;
    const ok = ls.filter(l => passed(l.id)).length;
    const frac = tot ? ok / tot : 0;
    const r = 24, circ = 2 * Math.PI * r;
    g += `<g><circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${cols[p.s.lvl]}" stroke="#2a1d63" stroke-width="3"/>` +
      `<circle cx="${p.x}" cy="${p.y}" r="${r}" fill="none" stroke="#ff7a1a" stroke-width="5" stroke-dasharray="${circ * frac} ${circ}" transform="rotate(-90 ${p.x} ${p.y})"/>` +
      `<text x="${p.x}" y="${p.y + 6}" text-anchor="middle" font-family="Outfit,sans-serif" font-weight="700" font-size="17" fill="#17132b">${p.s.n}</text>` +
      `<text x="${p.x}" y="${p.y + 44}" text-anchor="middle" font-size="12" fill="#fff">${esc(p.s.t.length > 22 ? p.s.t.slice(0, 21) + '…' : p.s.t)}</text></g>`;
  });
  g += Object.entries(cols).map(([k, c], i) => `<g transform="translate(${30 + i * 150} 402)"><circle r="7" fill="${c}" stroke="#2a1d63" stroke-width="2"/><text x="14" y="5" font-size="13" fill="#fff">${k}</text></g>`).join('');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = g;
}
function paintDash() {
  const n = nextLesson();
  const totalPub = PUB.length, cPass = PUB.filter(l => passed(l.id)).length, aPass = PUB.filter(l => assignOk(l.id)).length;
  $('nextBox').innerHTML = n
    ? `<div class="k">${passed(n.id) ? 'Next: get your assignment reviewed' : P.last === n.id ? 'Continue where you left off' : 'Your next lesson'}</div><h3>${esc(n.t)}</h3><div class="k">Stage ${n.stage} · ${esc(levelOf(n))} · about ${n.min} min</div><div class="actions"><a class="btn acc" href="#lesson-${n.id}">${passed(n.id) ? 'Open assignment' : 'Start lesson'}</a>${P.placement ? '' : '<a class="btn ghost" style="color:#17132b" href="#placement">Take the placement check</a>'}</div>`
    : `<h3>All published lessons mastered</h3><p class="k">New lessons appear in the curriculum as they are authored and reviewed.</p>`;
  $('sumLine').textContent = `${cPass} of ${totalPub} knowledge checks passed · ${aPass} of ${totalPub} assignments scored 70% or more` + (P.placement ? ` · placed at ${P.placement.level}` : '');
  $('lvls').innerHTML = C.levels.map(L => {
    const s = levelStats(L.k), n2 = s.ls.length;
    return `<div class="lvl${s.done ? ' done' : ''}"><h3>${L.k}<span class="st">${s.done ? 'Achieved' : s.ls.length ? 'In progress' : 'Being authored'}</span></h3><p class="small mut" style="margin:0 0 6px">${esc(L.d)}</p>` +
      `<div class="row2"><span>Knowledge checks</span><b>${s.c} / ${n2}</b></div><div class="meter"><i style="width:${n2 ? s.c / n2 * 100 : 0}%"></i></div>` +
      `<div class="row2"><span>Assignments ≥ 70%</span><b>${s.a} / ${n2}</b></div><div class="meter a"><i style="width:${n2 ? s.a / n2 * 100 : 0}%"></i></div>` +
      `<p class="small mut" style="margin:8px 0 0">${s.planned.length} more lesson${s.planned.length === 1 ? '' : 's'} planned at this level.</p></div>`;
  }).join('');
  const bm = Object.keys(P.marks).filter(id => byId[id]);
  $('bms').innerHTML = bm.length ? bm.map(id => `<li><a href="#lesson-${id}">${esc(byId[id].t)}</a><span class="tag">Stage ${byId[id].stage}</span></li>`).join('') : '<li class="mut">No bookmarks yet. Use Bookmark on any lesson.</li>';
  const recent = Object.entries(P.assign).filter(([id]) => byId[id]).sort((a, b) => (b[1].at || '').localeCompare(a[1].at || '')).slice(0, 5);
  $('reviews').innerHTML = recent.length ? recent.map(([id, r]) => `<li><a href="#lesson-${id}">${esc(byId[id].t)}</a><span class="tag">${r.score}/${r.max} · self-assessed</span></li>`).join('') : '<li class="mut">No assignments reviewed yet.</li>';
  $('cov').innerHTML = '<thead><tr><th>Stage</th><th>Level</th><th>Published</th><th>Planned</th><th>Your checks</th></tr></thead><tbody>' + C.stages.map(s => {
    const all = C.lessons.filter(l => l.stage === s.n), p = all.filter(l => l.status === 'published');
    return `<tr><td><a href="#curriculum">${s.n}. ${esc(s.t)}</a></td><td>${s.lvl}</td><td>${p.length}</td><td>${all.length - p.length}</td><td>${p.length ? p.filter(l => passed(l.id)).length + ' / ' + p.length : '–'}</td></tr>`;
  }).join('') + '</tbody>';
  drawPath();
}

/* ---------------- curriculum ---------------- */
function lessonRow(l) {
  if (l.status === 'planned') {
    return `<div class="ls planned"><span class="ic">○</span><span><span class="lt">${esc(l.t)}</span><span class="sub">In authoring${l.covers.length ? ' · covers ' + esc(l.covers.join(', ')) : ''}${l.builds.length ? ' · builds on ' + l.builds.map(b => esc(byId[b] ? byId[b].t : b)).join(', ') : ''}</span></span><span class="tag">Planned</span></div>`;
  }
  const st = passed(l.id) ? 'passed' : unlocked(l) ? '' : 'locked';
  return `<a class="ls ${st}" href="#lesson-${l.id}"><span class="ic" aria-hidden="true">${passed(l.id) ? '✓' : ''}</span><span><span class="lt">${esc(l.t)}</span><span class="sub">${l.id.toUpperCase()} · ${l.min} min · ${passed(l.id) ? 'Check passed' : unlocked(l) ? 'Available' : 'Locked: needs ' + l.pre.filter(p => !satisfied(p)).map(p => esc(byId[p].t)).join(', ')}${assignOk(l.id) ? ' · assignment ' + P.assign[l.id].score + '/' + P.assign[l.id].max : ''}</span></span><span class="tag">${passed(l.id) ? 'Passed' : unlocked(l) ? 'Open' : 'Locked'}</span></a>`;
}
function paintCurr() {
  const showPlanned = $('fPlanned').checked, lvl = $('fLevel').value;
  $('stages').innerHTML = C.stages.filter(s => !lvl || s.lvl === lvl).map(s => {
    const ls = C.lessons.filter(l => l.stage === s.n && (showPlanned || l.status === 'published'));
    const pub = C.lessons.filter(l => l.stage === s.n && l.status === 'published');
    const open = pub.some(l => !passed(l.id) && unlocked(l));
    return `<details class="stage" ${open ? 'open' : ''}><summary><span class="sn">${s.n}</span><span><h3>${esc(s.t)}</h3><span class="why">${esc(s.why)}</span></span><span class="tag">${s.lvl} · ${pub.length} published</span></summary><div class="lessons">${ls.length ? ls.map(lessonRow).join('') : '<p class="small mut" style="margin:0;padding:10px 0">No published lessons yet in this stage. Tick "Show planned lessons" to see what is coming.</p>'}</div></details>`;
  }).join('');
}
function depMap() {
  const lines = ['flowchart TB'];
  PUB.forEach(l => lines.push(`  ${l.id.replace('-', '_')}["${l.id.toUpperCase()}: ${l.t.replace(/"/g, "'").replace(/:.*/, '')}"]`));
  PUB.forEach(l => l.pre.forEach(p => lines.push(`  ${p.replace('-', '_')} --> ${l.id.replace('-', '_')}`)));
  render($('depmap'), '```mermaid\n' + lines.join('\n') + '\n```');
}

/* ---------------- lesson ---------------- */
let cur = null;
function verPanel(l) {
  return `<details class="ver"><summary>Source and verification record</summary><dl>
  <dt>Lesson ID</dt><dd>${l.id.toUpperCase()}</dd>
  <dt>Concept</dt><dd>${esc(l.t)}</dd>
  <dt>Terraform version</dt><dd>${esc(l.tf)}</dd>
  <dt>Provider versions</dt><dd>${esc(l.prov)}</dd>
  <dt>Last verified</dt><dd>${esc(l.verified)}</dd>
  <dt>Code verification</dt><dd>${esc(l.code)}</dd>
  <dt>Technical review</dt><dd>${esc(l.review)}</dd>
  <dt>Prerequisites</dt><dd>${l.pre.length ? l.pre.map(p => `<a href="#lesson-${p}">${esc(byId[p].t)}</a>`).join(', ') : 'None'}</dd></dl></details>`;
}
function showLesson(id) {
  const l = byId[id];
  if (!l || l.status !== 'published') { location.hash = '#curriculum'; return; }
  cur = l; P.last = id; P.read[id] = true; save();
  $('lCrumb').innerHTML = `<a href="#curriculum">Stage ${l.stage}: ${esc(stageById[l.stage].t)}</a> · ${esc(levelOf(l))}`;
  $('lTitle').textContent = l.t;
  $('lMeta').innerHTML = `<span class="tag">${l.id.toUpperCase()}</span><span class="tag">About ${l.min} min</span><span class="tag">Verified ${esc(l.verified)}</span>${passed(l.id) ? '<span class="tag" style="color:var(--ok);border-color:var(--ok)">Check passed</span>' : ''}`;
  paintMark();
  $('lObj').innerHTML = `<b>Learning objectives</b><ul>${l.obj.map(o => `<li>${esc(o)}</li>`).join('')}</ul>`;
  $('lVer').innerHTML = verPanel(l);
  const ok = unlocked(l);
  $('lLock').classList.toggle('hide', ok || passed(l.id));
  if (!ok && !passed(l.id)) {
    $('lLock').innerHTML = `<h3>Locked until you show the prerequisites</h3><p>Progress depends on demonstrated understanding. Pass the knowledge check of: ${l.pre.filter(p => !satisfied(p)).map(p => `<a href="#lesson-${p}">${esc(byId[p].t)}</a>`).join(', ')}. If you already know this lesson's material, you can pass its own check below to test out.</p>`;
    $('lBody').innerHTML = ''; $('lSrc').classList.add('hide'); $('lTask').classList.add('hide');
  } else {
    render($('lBody'), MD[id] || 'This lesson could not be loaded. Reload the page.');
    $('lSrc').classList.remove('hide');
    $('lSrc').innerHTML = `<h2>Sources</h2><ul class="src">${l.src.map(s => `<li><a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a></li>`).join('')}</ul><p class="small mut">Primary sources only. Verified ${esc(l.verified)} against Terraform ${esc(l.tf)}.</p>`;
    paintTask(l);
  }
  paintQuiz(l);
  const i = PUB.indexOf(l), pv = PUB[i - 1], nx = PUB[i + 1];
  $('prev').classList.toggle('hide', !pv); $('next').classList.toggle('hide', !nx);
  if (pv) { $('prev').href = '#lesson-' + pv.id; $('prev').textContent = '← ' + pv.t; }
  if (nx) { $('next').href = '#lesson-' + nx.id; $('next').textContent = nx.t + ' →'; }
}
function paintMark() { const m = cur && P.marks[cur.id]; $('lMark').textContent = m ? 'Bookmarked' : 'Bookmark'; $('lMark').setAttribute('aria-pressed', m ? 'true' : 'false'); }
$('lMark').addEventListener('click', () => { if (!cur) return; if (P.marks[cur.id]) delete P.marks[cur.id]; else P.marks[cur.id] = true; save(); paintMark(); });

function paintQuiz(l) {
  const qs = (A.lessons[l.id] || {}).q || [];
  const box = $('lQuiz'), rec = P.checks[l.id] || { attempts: 0 };
  if (!qs.length) { box.classList.add('hide'); return; }
  box.classList.remove('hide');
  const reveal = rec.passed || rec.attempts >= 3;
  box.innerHTML = `<h2>Knowledge validation</h2><p class="small mut">${esc(A.passRule)} ${rec.passed ? 'You passed this check.' : rec.attempts ? 'Attempts so far: ' + rec.attempts + '.' : ''}</p>` +
    qs.map((x, i) => `<fieldset class="q" style="border:0;padding:0;margin:0 0 20px"><legend style="font-weight:600;margin-bottom:8px">${i + 1}. ${esc(x.q)}</legend>${x.o.map((o, j) => `<label class="opt" id="qo${i}-${j}"><input type="radio" name="qq${i}" id="qq${i}-${j}" value="${j}"><span>${esc(o)}</span></label>`).join('')}<p class="fb" id="qf${i}" aria-live="polite"></p></fieldset>`).join('') +
    `<div class="actions"><button type="button" id="qGo">Check answers</button><span id="qRes" aria-live="polite"></span></div>`;
  if (reveal) showAnswers(qs);
  $('qGo').addEventListener('click', () => {
    let right = 0;
    qs.forEach((x, i) => {
      const v = document.querySelector(`input[name=qq${i}]:checked`), val = v ? +v.value : -1;
      x.o.forEach((_, j) => { const el = $('qo' + i + '-' + j); el.classList.remove('right', 'wrong'); if (j === val) el.classList.add(val === x.a ? 'right' : 'wrong'); });
      const f = $('qf' + i);
      if (val === x.a) { right++; f.className = 'fb good'; f.textContent = 'Correct. ' + x.why; }
      else { f.className = 'fb bad'; f.textContent = (val < 0 ? 'Not answered. ' : 'Not correct. ') + 'Hint: ' + x.hint; }
    });
    const r = P.checks[l.id] || { attempts: 0 };
    r.attempts = (r.attempts || 0) + 1; r.last = right + '/' + qs.length; r.at = new Date().toISOString();
    const wasLocked = !unlocked(l) && !passed(l.id);
    if (right === qs.length) r.passed = true;
    P.checks[l.id] = r; save();
    $('qRes').innerHTML = right === qs.length ? `<b style="color:var(--ok)">All ${qs.length} correct. Check passed.</b>` : `<b>${right} of ${qs.length} correct.</b> Review the hinted sections and try again.`;
    if (r.passed || r.attempts >= 3) showAnswers(qs);
    if (r.passed && wasLocked) showLesson(l.id);
  });
}
function showAnswers(qs) {
  qs.forEach((x, i) => { const el = $('qo' + i + '-' + x.a); if (el) el.classList.add('right'); const f = $('qf' + i); if (f && !f.textContent) { f.className = 'fb'; f.textContent = x.why; } });
}

function paintTask(l) {
  const t = A.lessons[l.id]; const box = $('lTask');
  if (!t) { box.classList.add('hide'); return; }
  box.classList.remove('hide');
  const max = t.rubric.reduce((s, r) => s + r[1], 0), r = P.assign[l.id];
  box.innerHTML = `<h2>Hands-on assignment</h2><p>${esc(t.task)} The full brief is in the lesson's <b>Hands-on challenge</b> section.</p>
  <table class="rub"><thead><tr><th>Scoring criterion</th><th>Points</th></tr></thead><tbody>${t.rubric.map(x => `<tr><td>${esc(x[0])}</td><td>${x[1]}</td></tr>`).join('')}<tr><td><b>Pass mark</b></td><td><b>${Math.ceil(max * 0.7)} / ${max}</b></td></tr></tbody></table>
  <label for="tWork"><b>Your work</b> <span class="small mut">(code, plan output, diagram description or written answer)</span></label>
  <textarea id="tWork" placeholder="Paste your configuration, plan output or answer here."></textarea>
  <div class="actions"><button type="button" id="tSelf">Score my work against the rubric</button></div>
  <div id="tSelfBox" class="hide"></div>
  <div id="tOut"></div>
  <p class="small mut">Your work and score are saved in this browser only.</p>`;
  $('tWork').value = P.drafts[l.id] || '';
  $('tWork').addEventListener('input', e => { P.drafts[l.id] = e.target.value; save(); });
  if (r) showReview(r, max);
  $('tSelf').addEventListener('click', () => {
    const sb = $('tSelfBox'); sb.classList.remove('hide');
    sb.innerHTML = `<p class="small">Tick each criterion your work fully meets. Be strict: this counts toward mastery and is labelled self-assessed.</p>` +
      t.rubric.map((x, i) => `<label class="chk" style="display:flex"><input type="checkbox" id="sc${i}"> ${esc(x[0])} (${x[1]})</label>`).join('') +
      `<div class="actions"><button type="button" id="scGo">Save self-assessment</button></div>`;
    $('scGo').addEventListener('click', () => {
      const score = t.rubric.reduce((s, x, i) => s + ($('sc' + i).checked ? x[1] : 0), 0);
      P.assign[l.id] = { score, max, by: 'self', at: new Date().toISOString(), items: t.rubric.map((x, i) => ({ c: x[0], p: $('sc' + i).checked ? x[1] : 0, m: x[1], n: '' })), summary: 'Self-assessed against the rubric.' };
      save(); sb.classList.add('hide'); showReview(P.assign[l.id], max);
    });
  });
}
function showReview(r, max) {
  $('tOut').innerHTML = `<div class="box" style="margin-top:14px"><div class="score">${r.score} / ${max} <span class="small mut" style="font-family:Inter">self-assessed · ${r.score / max >= 0.7 ? 'meets the pass mark' : 'below the pass mark'}</span></div>
  <table class="rub"><tbody>${(r.items || []).map(i => `<tr><td>${esc(i.c)}${i.n ? `<div class="small mut">${esc(i.n)}</div>` : ''}</td><td>${esc(i.p)} / ${esc(i.m)}</td></tr>`).join('')}</tbody></table>
  ${r.summary ? `<p>${esc(r.summary)}</p>` : ''}</div>`;
}
/* ---------------- placement ---------------- */
function paintPlacement() {
  const qs = A.placement;
  $('pForm').innerHTML = qs.map((x, i) => `<fieldset class="q" style="border:0;padding:0;margin:0 0 20px"><legend style="font-weight:600;margin-bottom:8px">${i + 1}. ${esc(x.q)} <span class="tag">${x.lv}</span></legend>${[...x.o, "I don't know"].map((o, j) => `<label class="opt" id="po${i}-${j}"><input type="radio" name="pq${i}" id="pq${i}-${j}" value="${j}"><span>${esc(o)}</span></label>`).join('')}</fieldset>`).join('');
  $('pRes').classList.add('hide');
}
$('pGo').addEventListener('click', () => {
  const qs = A.placement; const okBy = {}; const totBy = {};
  qs.forEach((x, i) => {
    const v = document.querySelector(`input[name=pq${i}]:checked`), val = v ? +v.value : -1;
    totBy[x.lv] = (totBy[x.lv] || 0) + 1; if (val === x.a) okBy[x.lv] = (okBy[x.lv] || 0) + 1;
    x.o.forEach((_, j) => { const el = $('po' + i + '-' + j); el.classList.toggle('right', j === x.a); el.classList.toggle('wrong', j === val && val !== x.a); });
  });
  let level = 'Beginner';
  for (const k of LV) { if ((okBy[k] || 0) === totBy[k]) level = LV[Math.min(LV.indexOf(k) + 1, 3)]; else break; }
  const score = Object.values(okBy).reduce((a, b) => a + b, 0);
  P.placement = { level, score, at: new Date().toISOString() }; save();
  const first = PUB.find(l => levelOf(l) === level) || PUB.find(l => !passed(l.id) && unlocked(l));
  $('pRes').innerHTML = `<div class="score">${score} / ${qs.length}</div><p>Recommended starting level: <b>${level}</b>. You answered every question below that level correctly, so lessons there no longer block you; their checks still count toward mastery. Correct answers are now marked.</p><div class="actions">${first ? `<a class="btn" href="#lesson-${first.id}">Go to ${esc(first.t)}</a>` : ''}<a class="btn ghost" href="#curriculum">Open the curriculum</a></div>`;
  $('pRes').classList.remove('hide'); $('pRes').scrollIntoView({ behavior: 'smooth' });
});
$('pReset').addEventListener('click', paintPlacement);

/* ---------------- glossary & search ---------------- */
function paintGloss() {
  const f = $('gFilter').value.trim().toLowerCase();
  const items = G.filter(g => !f || g.t.toLowerCase().includes(f) || g.d.toLowerCase().includes(f));
  $('gList').innerHTML = items.length ? items.map(g => `<dt id="g-${g.t.toLowerCase().replace(/[^a-z0-9]+/g, '-')}">${esc(g.t)}</dt><dd>${esc(g.d)}</dd>`).join('') : '<dd class="mut">No terms match.</dd>';
}
$('gFilter').addEventListener('input', paintGloss);
function hl(text, q) { const i = text.toLowerCase().indexOf(q); if (i < 0) return esc(text.slice(0, 180)); const s = Math.max(0, i - 70); return (s ? '…' : '') + esc(text.slice(s, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length, i + q.length + 110)) + '…'; }
function doSearch(q) {
  q = q.trim().toLowerCase(); $('sQ').textContent = q;
  if (!q) { $('sList').innerHTML = '<p class="mut">Type a word in the search box, for example “lock” or “for_each”.</p>'; return; }
  const out = [];
  PUB.forEach(l => {
    const plain = (MD[l.id] || '').replace(/```[\s\S]*?```/g, m => m.replace(/```\w*/g, '')).replace(/[#*|`>]/g, ' ').replace(/\s+/g, ' ');
    const hay = (l.t + ' ' + l.obj.join(' ')).toLowerCase();
    let score = hay.includes(q) ? 5 : 0; const n = plain.toLowerCase().split(q).length - 1; score += Math.min(n, 5);
    if (score) out.push({ s: score, h: `<div class="res"><a href="#lesson-${l.id}">${esc(l.t)}</a> <span class="tag">Lesson · Stage ${l.stage}</span><div class="small">${hl(plain, q)}</div></div>` });
  });
  G.forEach(g => { if ((g.t + ' ' + g.d).toLowerCase().includes(q)) out.push({ s: g.t.toLowerCase().includes(q) ? 4 : 2, h: `<div class="res"><a href="#glossary">${esc(g.t)}</a> <span class="tag">Glossary</span><div class="small">${esc(g.d)}</div></div>` }); });
  C.lessons.filter(l => l.status === 'planned').forEach(l => { if ((l.t + ' ' + l.covers.join(' ')).toLowerCase().includes(q)) out.push({ s: 1, h: `<div class="res"><b>${esc(l.t)}</b> <span class="tag">Planned · Stage ${l.stage}</span><div class="small mut">Not yet published.</div></div>` }); });
  out.sort((a, b) => b.s - a.s);
  $('sList').innerHTML = out.length ? out.map(o => o.h).join('') : '<p class="mut">No matches in published lessons, the glossary or planned topics.</p>';
}
$('sForm').addEventListener('submit', e => { e.preventDefault(); const q = $('sBox').value; lastQ = q; if (location.hash !== '#search') location.hash = '#search'; else doSearch(q); });
let lastQ = '';

/* ---------------- sources registry ---------------- */
function paintSources() {
  $('reg').innerHTML = '<thead><tr><th>ID</th><th>Concept</th><th>Versions</th><th>Verified</th><th>Code status</th><th>Sources</th></tr></thead><tbody>' +
    PUB.map(l => `<tr><td>${l.id.toUpperCase()}</td><td><a href="#lesson-${l.id}">${esc(l.t)}</a></td><td>Terraform ${esc(l.tf)}; ${esc(l.prov)}</td><td>${esc(l.verified)}</td><td>${esc(l.code)}</td><td>${l.src.map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>`).join('<br>')}</td></tr>`).join('') + '</tbody>';
}

/* ---------------- routing ---------------- */
const VIEWS = ['dashboard', 'curriculum', 'lesson', 'placement', 'glossary', 'search', 'sources'];
function route() {
  try { routeInner(); } catch (e) {
    let b = $('viewErr');
    if (!b) { b = document.createElement('p'); b.id = 'viewErr'; b.className = 'band'; b.style.color = 'var(--bad)'; document.body.insertBefore(b, document.querySelector('footer')); }
    b.textContent = 'This view hit an error: ' + (e && e.message || e) + '. Your progress is safe; try another page or reload.';
  }
}
function routeInner() {
  if (!C) return;
  const eb = $('viewErr'); if (eb) eb.remove();
  const h = location.hash.slice(1);
  const v = h.startsWith('lesson-') ? 'lesson' : VIEWS.includes(h) ? h : 'dashboard';
  VIEWS.forEach(x => $('v-' + x).classList.toggle('hide', x !== v));
  document.querySelectorAll('nav.top a.l').forEach(a => a.classList.toggle('on', a.dataset.v === v));
  if (v === 'dashboard') paintDash();
  if (v === 'curriculum') { paintCurr(); if (!$('depmap').children.length) depMap(); }
  if (v === 'lesson') showLesson(h.slice(7));
  if (v === 'placement' && !$('pForm').children.length) paintPlacement();
  if (v === 'glossary') paintGloss();
  if (v === 'search') doSearch(lastQ || $('sBox').value);
  if (v === 'sources') paintSources();
  document.title = (v === 'lesson' && cur ? cur.t + ' · ' : '') + 'Terraform Engineering Academy';
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route);
$('fPlanned').addEventListener('change', paintCurr);
$('fLevel').addEventListener('change', paintCurr);

/* ---------------- boot ---------------- */
async function load() {
  const st = $('loadMsg');
  try {
    let T = window.TEA_CONTENT;
    if (!T) { // fallback: fetch the separate files if content.js did not load
      const get = async (u, k) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return k === 'text' ? r.text() : r.json(); };
      const [c, a, g] = await Promise.all([get('content/curriculum.json'), get('content/assessments.json'), get('content/glossary.json')]);
      T = { curriculum: c, assessments: a, glossary: g, lessons: {} };
      await Promise.all(c.lessons.filter(l => l.status === 'published').map(async l => { T.lessons[l.id] = await get('content/lessons/' + l.id + '.md', 'text'); }));
    }
    C = T.curriculum; A = T.assessments; G = T.glossary; MD = T.lessons;
    C.lessons.forEach(l => byId[l.id] = l); C.stages.forEach(s => stageById[s.n] = s);
    PUB = C.lessons.filter(l => l.status === 'published').sort((a, b) => a.stage - b.stage || a.id.localeCompare(b.id, undefined, { numeric: true }));
    $('verLine').textContent = `Terraform ${C.versions.terraform} · AWS ${C.versions.aws} · AzureRM ${C.versions.azurerm} · Google ${C.versions.google} · checked ${C.versions.checked}`;
  } catch (e) { st.innerHTML = 'The course content could not be loaded (' + esc(e && e.message || 'unknown error') + '). <button type="button" id="retry">Try again</button>'; $('retry').addEventListener('click', () => location.reload()); return; }
  st.remove();
  route();
}
try { window.mermaid && mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'default', fontFamily: 'Arial, Helvetica, sans-serif', flowchart: { padding: 12 } }); } catch (e) {}
load();

}
