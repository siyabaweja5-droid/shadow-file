
let cases    = JSON.parse(localStorage.getItem('sf_v3_cases') || '[]');
let activity = JSON.parse(localStorage.getItem('sf_v3_acts')  || '[]');
let currentAgent = null;
let caseFilter   = 'All';
let caseView     = 'grid';
let selPri       = 'Low';
let editId       = null;
let noteId       = null;

const AGENTS = {
  SIYA:    { color:'var(--siya)',    pass:'siya123',    role:'Lead Investigator',   unit:'UNIT 01', skills:['INTERROGATION','FIELDWORK','TACTICS'] },
  PRANJAL: { color:'var(--pranjal)', pass:'pranjal123', role:'Cyber Analyst',       unit:'UNIT 02', skills:['CYBERSEC','DATA MINING','AI TOOLS'] },
  ANSHIKA: { color:'var(--anshika)', pass:'anshika123', role:'Forensic Specialist', unit:'UNIT 03', skills:['FORENSICS','EVIDENCE','PATHOLOGY'] },
};


setInterval(() => {
  const t = new Date().toTimeString().slice(0,8) + ' HRS';
  ['h-clock','h-clock2','h-clock3'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = t;
  });
}, 1000);


function selectAgent(el) {
  document.querySelectorAll('.agent-card').forEach(c => c.classList.remove('sel'));
  el.classList.add('sel');
  const name = el.dataset.name;
  document.getElementById('loginUser').value = name;
  document.getElementById('loginPass').value = AGENTS[name].pass;
  document.getElementById('agentHint').textContent = '✓ AGENT ' + name + ' SELECTED — CLICK AUTHENTICATE';
}

function doLogin() {
  const user = document.getElementById('loginUser').value.trim().toUpperCase();
  const pass = document.getElementById('loginPass').value.trim();
  const errEl = document.getElementById('loginErr');
  if (AGENTS[user] && AGENTS[user].pass === pass) {
    currentAgent = user;
    document.getElementById('page-login').classList.remove('active');
    goTo('dash');
    updateAgentUI();
    renderAll();
    toast('✓ ACCESS GRANTED — WELCOME, AGENT ' + user, 'g');
  } else {
    errEl.textContent = '✗ INVALID CREDENTIALS — ACCESS DENIED';
    setTimeout(() => errEl.textContent = '', 3000);
  }
}

document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && document.getElementById('page-login').classList.contains('active')) doLogin();
});

function doLogout() {
  currentAgent = null;
  document.querySelectorAll('.app-page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-login').classList.add('active');
  document.getElementById('loginUser').value = '';
  document.getElementById('loginPass').value = '';
  document.getElementById('agentHint').textContent = '← SELECT AN AGENT OR TYPE MANUALLY';
  document.querySelectorAll('.agent-card').forEach(c => c.classList.remove('sel'));
}

function updateAgentUI() {
  const ag = AGENTS[currentAgent];
  ['h-agent-name','h-agent-name2','h-agent-name3'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.textContent = 'AGENT: ' + currentAgent; el.style.color = ag.color; }
  });
  ['h-dot','h-dot2','h-dot3'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.style.background = ag.color; el.style.boxShadow = '0 0 8px ' + ag.color; }
  });
}


function goTo(page) {
  document.querySelectorAll('.app-page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  if (page === 'dash') renderDash();
  if (page === 'cases') renderCases();
  if (page === 'team') renderTeam();
}


function save() { localStorage.setItem('sf_v3_cases', JSON.stringify(cases)); }
function saveActs() { localStorage.setItem('sf_v3_acts', JSON.stringify(activity.slice(0,50))); }

function addActivity(text, type='r') {
  activity.unshift({ text, type, ts: new Date().toLocaleString('en-IN') });
  saveActs();
}


function setPri(btn) {
  document.querySelectorAll('.pr-btn').forEach(b => b.classList.remove('a'));
  btn.classList.add('a');
  selPri = btn.dataset.p;
}


function addCase() {
  const title = document.getElementById('f-title').value.trim();
  if (!title) { toast('⚠ CASE TITLE REQUIRED'); return; }
  const file = document.getElementById('f-photo').files[0];
  function create(img) {
    const id = Date.now();
    const c = {
      id, caseId:'SF-'+String(id).slice(-6),
      title,
      suspect:  document.getElementById('f-suspect').value.trim()  || 'Unknown',
      evidence: document.getElementById('f-evidence').value.trim() || 'None',
      location: document.getElementById('f-location').value.trim() || 'Unknown',
      status:   document.getElementById('f-status').value,
      priority: selPri,
      agent:    document.getElementById('f-agent').value,
      image:    img, notes:[],
      date: new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}),
      openedBy: currentAgent
    };
    cases.unshift(c);
    addActivity('Case opened: ' + title + ' by ' + currentAgent, 'g');
    save(); renderAll();
    toast('✓ CASE FILE OPENED — ' + c.caseId, 'g');
    ['f-title','f-suspect','f-evidence','f-location'].forEach(x => document.getElementById(x).value = '');
    document.getElementById('f-photo').value = '';
    document.getElementById('f-filename').textContent = '';
    playBeep();
  }
  if (file) { const r = new FileReader(); r.onload = () => create(r.result); r.readAsDataURL(file); }
  else create('');
}

function playBeep() {
  try {
    const ctx = new (window.AudioContext||window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.type='square'; o.frequency.value=660;
    g.gain.setValueAtTime(0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime+0.25);
    o.start(); o.stop(ctx.currentTime+0.25);
  } catch(e) {}
}


function setFilter(v) {
  caseFilter = v;
  ['all','open','solved','high'].forEach(f => {
    const el = document.getElementById('fb-'+f);
    if (el) el.className = 'f-btn' + (f === v.toLowerCase() ? ' a' : '');
  });
  renderCases();
}

function setView(v) {
  caseView = v;
  document.getElementById('vt-grid').className = 'vt-b' + (v==='grid'?' a':'');
  document.getElementById('vt-list').className = 'vt-b' + (v==='list'?' a':'');
  renderCases();
}


function renderAll() { renderDash(); renderCases(); updateCountBadges(); updateTicker(); }

function updateCountBadges() {
  ['nb-count','nb-count2','nb-count3'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = cases.length;
  });
}

function updateTicker() {
  const t = cases.length;
  const o = cases.filter(c=>c.status==='Open').length;
  const s = cases.filter(c=>c.status==='Solved').length;
  const h = cases.filter(c=>c.priority==='High').length;
  const latest = cases[0] ? cases[0].title.toUpperCase() : 'NONE';
  const txt = `TOTAL: ${t}  •  OPEN: ${o}  •  SOLVED: ${s}  •  HIGH PRIORITY: ${h}  •  LATEST: ${latest}  •  SHADOWFILE v2.0 ACTIVE  •  ALL DATA ENCRYPTED`;
  ['ticker-txt','ticker-txt2','ticker-txt3'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  });
}


function renderDash() {
  const total  = cases.length;
  const solved = cases.filter(c=>c.status==='Solved').length;
  const open   = total-solved;
  const high   = cases.filter(c=>c.priority==='High').length;
  const rate   = total ? Math.round(solved/total*100) : 0;

  document.getElementById('stats-row').innerHTML = `
    <div class="stat-box c"><div class="stat-label">TOTAL CASES</div><div class="stat-val c">${total}</div><div class="stat-bar"><div class="stat-fill" style="width:100%;background:var(--cyan)"></div></div></div>
    <div class="stat-box r"><div class="stat-label">OPEN CASES</div><div class="stat-val r">${open}</div><div class="stat-bar"><div class="stat-fill" style="width:${total?open/total*100:0}%;background:var(--red)"></div></div></div>
    <div class="stat-box g"><div class="stat-label">SOLVED CASES</div><div class="stat-val g">${solved}</div><div class="stat-bar"><div class="stat-fill" style="width:${total?solved/total*100:0}%;background:var(--green)"></div></div></div>
    <div class="stat-box r"><div class="stat-label">HIGH PRIORITY</div><div class="stat-val r">${high}</div><div class="stat-bar"><div class="stat-fill" style="width:${total?high/total*100:0}%;background:var(--red)"></div></div></div>
    <div class="stat-box gold"><div class="stat-label">SOLVE RATE</div><div class="stat-val gold">${rate}%</div><div class="stat-bar"><div class="stat-fill" style="width:${rate}%;background:var(--gold)"></div></div></div>
  `;

 
  const recent = [...cases].sort((a,b)=>b.id-a.id).slice(0,6);
  document.getElementById('recent-rows').innerHTML = recent.length ? recent.map(c=>`
    <div class="ct-row">
      <span class="ct-id">${c.caseId}</span>
      <div><div class="ct-title">${c.title}</div><div class="ct-sub">📍 ${c.location||'—'}</div></div>
      <span class="ct-cell" style="font-size:12px;">${c.suspect}</span>
      <span><div class="ct-pri pri-${c.priority.charAt(0)}">${c.priority.toUpperCase()}</div></span>
      <span><div class="st-badge st-${c.status.toLowerCase()}">${c.status.toUpperCase()}</div></span>
    </div>
  `).join('') : '<div style="padding:24px;text-align:center;font-family:Share Tech Mono,monospace;font-size:10px;color:var(--dim);letter-spacing:3px;">NO CASES YET</div>';


  document.getElementById('agent-status-list').innerHTML = Object.entries(AGENTS).map(([name, ag])=>{
    const myCases = cases.filter(c=>c.agent===name);
    const myOpen  = myCases.filter(c=>c.status==='Open').length;
    const isMe    = name === currentAgent;
    return `
    <div class="as-item">
      <div class="as-avatar" style="background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);color:${ag.color};">${name.slice(0,2)}</div>
      <div class="as-info">
        <h4 style="color:${ag.color};">${name}</h4>
        <p>${ag.role} · ${myCases.length} cases (${myOpen} open)</p>
      </div>
      <div class="as-online" style="color:${ag.color};">
        <span class="tc-dot" style="background:${ag.color};"></span>
        ${isMe ? 'ONLINE NOW' : 'ACTIVE'}
      </div>
    </div>`;
  }).join('');


  const acts = activity.slice(0,10);
  document.getElementById('activity-list').innerHTML = acts.length ? acts.map(a=>`
    <div class="act-item">
      <div class="act-icon ${a.type}">${a.type==='g'?'✓':a.type==='gold'?'📝':'⚠'}</div>
      <div class="act-info">
        <h5>${a.text}</h5>
        <p>${a.ts}</p>
      </div>
    </div>
  `).join('') : '<div class="n-empty">NO ACTIVITY YET</div>';
}


function renderCases() {
  let list = caseFilter==='All' ? cases
           : caseFilter==='High' ? cases.filter(c=>c.priority==='High')
           : cases.filter(c=>c.status===caseFilter);

  const q = (document.getElementById('searchInput')||{}).value?.toLowerCase()||'';
  if (q) list = list.filter(c=>
    c.title.toLowerCase().includes(q)||c.suspect.toLowerCase().includes(q)||
    (c.caseId||'').toLowerCase().includes(q)||(c.location||'').toLowerCase().includes(q)
  );

  const sort = (document.getElementById('sortSel')||{}).value||'new';
  list = [...list].sort((a,b)=>sort==='new'?b.id-a.id:sort==='old'?a.id-b.id:a.title.localeCompare(b.title));

  const grid = document.getElementById('caseGrid');
  if (!grid) return;
  grid.className = caseView==='list'?'lv':'';

  if (!list.length) {
    grid.innerHTML = '<div class="c-empty">📂 NO CASE FILES FOUND</div>';
  } else {
    grid.innerHTML = list.map((c,i)=>{
      const nc = (c.notes||[]).length;
      const ag = AGENTS[c.agent]||{color:'var(--dim)'};
      const latestNote = c.notes&&c.notes.length?`<div class="c-note-prev">📝 ${c.notes[c.notes.length-1].text.slice(0,80)}${c.notes[c.notes.length-1].text.length>80?'...':''}</div>`:'';
      return `
      <div class="c-card" style="animation-delay:${i*.04}s">
        ${c.image?`<img src="${c.image}" alt="Evidence">`:`<div class="c-no-img">NO EVIDENCE PHOTO</div>`}
        <div class="c-head">
          <div>
            <small>${c.caseId} · ${c.date} · 📍 ${c.location||'Unknown'}</small>
            <h4>${c.title}</h4>
            <div style="font-family:Share Tech Mono,monospace;font-size:8px;margin-top:3px;color:${ag.color};">◈ ${c.agent||'—'}</div>
          </div>
          <div class="c-badges">
            <div class="st-badge st-${c.status.toLowerCase()}">${c.status.toUpperCase()}</div>
            <div class="ct-pri pri-${c.priority.charAt(0)}">${c.priority.toUpperCase()}</div>
          </div>
        </div>
        <div class="c-body">
          <p><b>SUSPECT</b>${c.suspect}</p>
          <p><b>EVIDENCE</b>${c.evidence}</p>
          ${latestNote}
        </div>
        <div class="c-foot">
          <button class="c-btn nt" onclick="openNote(${c.id})">📝 ${nc}</button>
          <button class="c-btn ed" onclick="openEdit(${c.id})">✎ EDIT</button>
          <button class="c-btn dl" onclick="delCase(${c.id})">✕ DEL</button>
        </div>
      </div>`;
    }).join('');
  }

  const aiSel = document.getElementById('aiSel');
  if (aiSel) {
    const prev = aiSel.value;
    aiSel.innerHTML = '<option value="">-- Select a case --</option>' +
      cases.map(c=>`<option value="${c.id}">${c.caseId} — ${c.title}</option>`).join('');
    if (prev) aiSel.value = prev;
  }
  updateCountBadges(); updateTicker();
}


function renderTeam() {
  document.getElementById('team-grid').innerHTML = Object.entries(AGENTS).map(([name,ag])=>{
    const myCases  = cases.filter(c=>c.agent===name);
    const mySolved = myCases.filter(c=>c.status==='Solved').length;
    const myOpen   = myCases.filter(c=>c.status==='Open').length;
    const isMe     = name === currentAgent;
    return `
    <div class="team-card" style="border-top:3px solid ${ag.color};">
      <div class="tc-banner" style="background:rgba(255,255,255,.02);">
        <div class="tc-initials">${name.slice(0,2)}</div>
      </div>
      <div class="tc-body">
        <div class="tc-name" style="color:${ag.color};">${name}</div>
        <div class="tc-role">${ag.role} · ${ag.unit}</div>
        <div class="tc-stats">
          <div class="tc-stat"><p>TOTAL</p><h5>${myCases.length}</h5></div>
          <div class="tc-stat"><p>SOLVED</p><h5 style="color:var(--green);">${mySolved}</h5></div>
          <div class="tc-stat"><p>OPEN</p><h5 style="color:var(--red);">${myOpen}</h5></div>
          <div class="tc-stat"><p>RATE</p><h5 style="color:var(--gold);">${myCases.length?Math.round(mySolved/myCases.length*100):0}%</h5></div>
        </div>
        <div class="tc-skills">${ag.skills.map(s=>`<div class="tc-skill">${s}</div>`).join('')}</div>
      </div>
      <div class="tc-status-bar">
        <span style="color:${ag.color};">
          <span class="tc-dot" style="background:${ag.color};box-shadow:0 0 6px ${ag.color};"></span>
          ${isMe?'ONLINE NOW':'ACTIVE DUTY'}
        </span>
        ${isMe?`<span style="font-family:Share Tech Mono,monospace;font-size:8px;letter-spacing:2px;color:var(--dim);">YOU ARE HERE</span>`:''}
      </div>
    </div>`;
  }).join('');
}


function delCase(id) {
  if (!confirm('Permanently delete this case file?')) return;
  const c = cases.find(x=>x.id===id);
  cases = cases.filter(x=>x.id!==id);
  addActivity('Case deleted: '+(c?c.title:'Unknown')+' by '+currentAgent, 'r');
  save(); renderAll(); toast('✕ CASE FILE DELETED');
}


function openEdit(id) {
  editId = id;
  const c = cases.find(x=>x.id===id);
  document.getElementById('e-title').value    = c.title;
  document.getElementById('e-suspect').value  = c.suspect;
  document.getElementById('e-evidence').value = c.evidence;
  document.getElementById('e-location').value = c.location||'';
  document.getElementById('e-priority').value = c.priority||'Low';
  document.getElementById('e-agent').value    = c.agent||'SIYA';
  document.getElementById('e-status').value   = c.status;
  document.getElementById('edit-modal').classList.add('open');
}

function closeEdit() { document.getElementById('edit-modal').classList.remove('open'); }

function saveEdit() {
  const c = cases.find(x=>x.id===editId);
  c.title    = document.getElementById('e-title').value;
  c.suspect  = document.getElementById('e-suspect').value;
  c.evidence = document.getElementById('e-evidence').value;
  c.location = document.getElementById('e-location').value;
  c.priority = document.getElementById('e-priority').value;
  c.agent    = document.getElementById('e-agent').value;
  c.status   = document.getElementById('e-status').value;
  addActivity('Case updated: '+c.title+' by '+currentAgent, 'g');
  closeEdit(); save(); renderAll(); toast('✓ CASE UPDATED', 'g');
}

function openNote(id) {
  noteId = id;
  renderNoteList();
  document.getElementById('note-modal').classList.add('open');
}

function closeNote() { document.getElementById('note-modal').classList.remove('open'); noteId=null; }

function renderNoteList() {
  const c = cases.find(x=>x.id===noteId);
  if (!c) return;
  const nl = document.getElementById('note-list');
  if (!c.notes||!c.notes.length) {
    nl.innerHTML = '<div class="n-empty">NO NOTES YET</div>'; return;
  }
  nl.innerHTML = c.notes.map((n,i)=>`
    <div class="n-item">
      <span class="n-ts">${n.ts} · ${n.by||'—'}</span>
      ${n.text}
      <button class="n-del" onclick="delNote(${i})">✕</button>
    </div>
  `).join('');
}

function addNote() {
  const text = document.getElementById('note-input').value.trim();
  if (!text) { toast('⚠ NOTE CANNOT BE EMPTY'); return; }
  const c = cases.find(x=>x.id===noteId);
  if (!c.notes) c.notes=[];
  c.notes.push({ text, by:currentAgent, ts:new Date().toLocaleString('en-IN') });
  document.getElementById('note-input').value='';
  addActivity('Note added to '+c.title+' by '+currentAgent, 'gold');
  save(); renderAll(); renderNoteList(); toast('✓ NOTE ADDED', 'gold');
}

function delNote(i) {
  const c = cases.find(x=>x.id===noteId);
  c.notes.splice(i,1);
  save(); renderAll(); renderNoteList();
}


async function runAI() {
  const id = parseInt(document.getElementById('aiSel').value);
  if (!id) { toast('⚠ SELECT A CASE FIRST'); return; }
  const c = cases.find(x=>x.id===id);
  if (!c) return;
  const btn = document.getElementById('aiRunBtn');
  const out = document.getElementById('aiOut');
  btn.disabled=true;
  btn.innerHTML='<span class="spin"></span> ANALYZING...';
  out.style.display='block';
  out.innerHTML='<span class="spin"></span> Processing case intelligence...';
  const prompt=`You are SHADOWFILE, a classified crime investigation AI. Analyze this case and produce a sharp intelligence brief (under 150 words total).

CASE: ${c.caseId} | ${c.title}
SUSPECT: ${c.suspect}
EVIDENCE: ${c.evidence}
LOCATION: ${c.location||'Unknown'}
STATUS: ${c.status} | PRIORITY: ${c.priority}
ASSIGNED: ${c.agent||'—'}
NOTES: ${c.notes&&c.notes.length?c.notes.map(n=>n.text).join('; '):'None'}

Format exactly:
THREAT LEVEL: [one line]
KEY LEADS:
• [lead 1]
• [lead 2]
• [lead 3]
RECOMMENDED ACTION: [one tactical line]
CONFIDENCE: [percentage]%`;
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({model:'claude-sonnet-4-20250514',max_tokens:1000,messages:[{role:'user',content:prompt}]})
    });
    const data = await res.json();
    const text = data.content?.[0]?.text||'No analysis returned.';
    out.innerHTML=`<div style="color:var(--purple);font-size:8px;letter-spacing:3px;margin-bottom:8px;">⚡ ${c.caseId} · AI INTEL BRIEF</div>`+text.replace(/\n/g,'<br>');
    addActivity('AI analyzed: '+c.title, 'pur');
    saveActs();
    toast('✓ AI ANALYSIS COMPLETE', 'pur');
  } catch(e) {
    out.innerHTML='⚠ AI analysis failed. Check connection.';
    toast('⚠ AI CONNECTION ERROR');
  }
  btn.disabled=false; btn.innerHTML='ANALYZE WITH AI';
}


function exportData() {
  const blob = new Blob([JSON.stringify(cases,null,2)],{type:'application/json'});
  const a = document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='shadowfile_export_'+Date.now()+'.json';
  a.click();
  toast('✓ DATA EXPORTED', 'g');
}


function toast(msg,type='') {
  const el = document.getElementById('toast');
  el.textContent=msg; el.className='show '+type;
  clearTimeout(el._t);
  el._t=setTimeout(()=>el.className='',3000);
}