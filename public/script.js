// ============================================================
// FIREBASE CONFIG
// ============================================================

const firebaseConfig = {
  apiKey: "AIzaSyC4zoSziu7OKCho5BRIupGb3KnEW3hPo74",
  authDomain: "leverage-os.firebaseapp.com",
  projectId: "leverage-os",
  storageBucket: "leverage-os.firebasestorage.app",
  messagingSenderId: "228507734679",
  appId: "1:228507734679:web:0810b987a1e109b8158fd2"
};

// const firebaseConfig = {
//   apiKey: "YOUR_API_KEY",
//   authDomain: "YOUR_PROJECT.firebaseapp.com",
//   projectId: "YOUR_PROJECT_ID",
//   storageBucket: "YOUR_PROJECT.appspot.com",
//   messagingSenderId: "YOUR_SENDER_ID",
//   appId: "YOUR_APP_ID"
// };

// ============================================================
// FIREBASE INIT
// ============================================================

const IS_CONFIGURED =
  firebaseConfig.apiKey &&
  !firebaseConfig.apiKey.includes("YOUR");

let FAUTH;
let FDB;
let CUID = null;

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

FAUTH = firebase.auth();
FDB = firebase.firestore();

// Offline persistence
FDB.enablePersistence({ synchronizeTabs: true }).catch((err) => {
  console.log("Persistence error:", err);
});

// ============================================================
// AUTH
// ============================================================

function signIn() {
  if (!IS_CONFIGURED) {
    const note = document.getElementById("auth-note");

    if (note) {
      note.textContent =
        "⚠️ Firebase config missing. Add your Firebase credentials.";
    }

    return;
  }

  const provider = new firebase.auth.GoogleAuthProvider();

  FAUTH.signInWithPopup(provider)
    .then((result) => {
      console.log("Signed in:", result.user.displayName);
    })
    .catch((err) => {
      console.error(err);

      const note = document.getElementById("auth-note");

      if (note) {
        note.textContent = "Sign-in failed: " + err.message;
      }
    });
}

function signOutUser() {
  FAUTH.signOut()
    .then(() => {
      console.log("Signed out");
    })
    .catch((err) => {
      console.error(err);
    });
}

// ============================================================
// FIRESTORE HELPERS
// ============================================================

function userCollection(name) {
  return FDB.collection("users")
    .doc(CUID)
    .collection(name);
}

async function getDocData(store, key) {
  try {
    const doc = await userCollection(store)
      .doc(String(key))
      .get();

    if (doc.exists) {
      return {
        ...doc.data(),
        _fid: doc.id
      };
    }

    return null;
  } catch (err) {
    console.error(err);
    return null;
  }
}

async function getAllDocs(store) {
  try {
    const snapshot = await userCollection(store).get();

    return snapshot.docs.map((d) => ({
      ...d.data(),
      _fid: d.id
    }));
  } catch (err) {
    console.error(err);
    return [];
  }
}

async function saveDoc(store, data) {
  const key = data.date || data.weekStart || data.key;

  try {
    if (key) {
      await userCollection(store)
        .doc(String(key))
        .set(data, { merge: true });

      return key;
    }

    if (data._fid) {
      await userCollection(store)
        .doc(data._fid)
        .set(data, { merge: true });

      return data._fid;
    }

    const ref = await userCollection(store).add({
      ...data,
      _ts: Date.now()
    });

    return ref.id;
  } catch (err) {
    console.error(err);
  }
}

async function deleteDocData(store, key) {
  try {
    await userCollection(store)
      .doc(String(key))
      .delete();
  } catch (err) {
    console.error(err);
  }
}

// ============================================================
// UTILITIES
// ============================================================

function today() {
  return new Date().toISOString().slice(0, 10);
}

function toast(message) {
  const t = document.getElementById("toast");

  if (!t) return;

  t.textContent = message;
  t.classList.add("show");

  setTimeout(() => {
    t.classList.remove("show");
  }, 2500);
}

function openOverlay(id) {
  document.getElementById(id)?.classList.add("open");
}

function closeOverlay(id) {
  document.getElementById(id)?.classList.remove("open");
}

// ============================================================
// PAGE NAVIGATION
// ============================================================

const pageTitles = {
  dash: "Dashboard",
  daily: "Daily Log",
  journal: "Mind Dump",
  projects: "Projects",
  analytics: "Analytics"
};

function showPage(name) {
  document.querySelectorAll(".pg").forEach((p) => {
    p.classList.remove("on");
  });

  const page = document.getElementById("pg-" + name);

  if (page) {
    page.classList.add("on");
  }

  document.querySelectorAll(".nb").forEach((b) => {
    b.classList.remove("on");
  });

  const nav = document.getElementById("nb-" + name);

  if (nav) {
    nav.classList.add("on");
  }

  const title = document.getElementById("pgttl");

  if (title) {
    title.textContent = pageTitles[name];
  }
}

// ============================================================
// AUTH STATE
// ============================================================

FAUTH.onAuthStateChanged(async (user) => {
  if (user) {
    CUID = user.uid;

    console.log("Logged in:", user.email);

    document
      .getElementById("auth-screen")
      ?.classList.add("hide");

    showPage("dash");
  } else {
    CUID = null;

    console.log("Not logged in");

    document
      .getElementById("auth-screen")
      ?.classList.remove("hide");
  }
});

// ============================================================
// INIT
// ============================================================

window.addEventListener("DOMContentLoaded", () => {
  console.log("App initialized");
});

let curJid = null, curPid = null, curMood = '💪';
let jCache = [], pCache = [];
let charts = {};

// ── Seed data ──
const HSEEDS=[
{date:'2026-03-02',w:1,sl:0,sm:1,sn:0,rd:0,pm:150,sc:3,cp:50},
{date:'2026-03-03',w:0,sl:0,sm:1,sn:0,rd:0,pm:0,sc:1,cp:16.67},
{date:'2026-03-04',w:1,sl:0,sm:1,sn:0,rd:0,pm:0,sc:2,cp:33.33},
{date:'2026-03-05',w:1,sl:1,sm:0,sn:0,rd:0,pm:0,sc:2,cp:33.33},
{date:'2026-03-06',w:0,sl:0,sm:0,sn:0,rd:0,pm:0,sc:0,cp:0},
{date:'2026-03-07',w:0,sl:0,sm:0,sn:0,rd:0,pm:0,sc:0,cp:0},
{date:'2026-03-08',w:1,sl:1,sm:0,sn:0,rd:0,pm:0,sc:2,cp:33.33},
{date:'2026-03-09',w:1,sl:0,sm:1,sn:0,rd:0,pm:20,sc:3,cp:50},
{date:'2026-03-10',w:1,sl:0,sm:1,sn:0,rd:0,pm:30,sc:3,cp:50},
{date:'2026-03-11',w:0,sl:0,sm:0,sn:0,rd:0,pm:30,sc:1,cp:16.67},
{date:'2026-03-12',w:0,sl:0,sm:0,sn:0,rd:20,pm:0,sc:1,cp:16.67},
{date:'2026-03-13',w:1,sl:0,sm:0,sn:1,rd:0,pm:0,sc:2,cp:33.33},
{date:'2026-03-14',w:0,sl:0,sm:0,sn:0,rd:0,pm:0,sc:0,cp:0},
{date:'2026-03-15',w:0,sl:0,sm:0,sn:0,rd:0,pm:0,sc:0,cp:0},
{date:'2026-03-18',w:0,sl:1,sm:1,sn:0,rd:5,pm:10,sc:4,cp:66.67},
{date:'2026-03-19',w:1,sl:1,sm:1,sn:0,rd:30,pm:0,sc:4,cp:66.67},
{date:'2026-03-20',w:1,sl:0,sm:1,sn:0,rd:0,pm:120,sc:3,cp:50},
{date:'2026-03-21',w:1,sl:0,sm:1,sn:0,rd:20,pm:180,sc:4,cp:66.67},
{date:'2026-03-22',w:0,sl:1,sm:1,sn:0,rd:0,pm:120,sc:3,cp:50},
{date:'2026-03-23',w:1,sl:0,sm:1,sn:0,rd:0,pm:0,sc:2,cp:33.33},
{date:'2026-04-05',w:0,sl:0,sm:0,sn:0,rd:0,pm:180,sc:1,cp:16.67},
{date:'2026-04-06',w:1,sl:0,sm:0,sn:0,rd:120,pm:360,sc:3,cp:50},
{date:'2026-04-07',w:1,sl:0,sm:0,sn:0,rd:0,pm:120,sc:2,cp:33.33},
{date:'2026-04-08',w:0,sl:0,sm:0,sn:0,rd:20,pm:0,sc:1,cp:16.67},
{date:'2026-04-10',w:1,sl:0,sm:0,sn:0,rd:0,pm:0,sc:1,cp:16.67},
{date:'2026-04-11',w:1,sl:0,sm:0,sn:0,rd:0,pm:180,sc:2,cp:33.33},
{date:'2026-04-12',w:0,sl:0,sm:0,sn:0,rd:0,pm:120,sc:1,cp:16.67},
{date:'2026-04-13',w:1,sl:1,sm:0,sn:0,rd:0,pm:240,sc:3,cp:50},
{date:'2026-04-14',w:1,sl:0,sm:0,sn:0,rd:0,pm:30,sc:2,cp:33.33},
{date:'2026-04-17',w:0,sl:1,sm:0,sn:0,rd:40,pm:0,sc:2,cp:33.33},
{date:'2026-04-18',w:1,sl:1,sm:0,sn:0,rd:0,pm:0,sc:2,cp:33.33},
{date:'2026-04-19',w:1,sl:1,sm:0,sn:0,rd:30,pm:0,sc:3,cp:50},
];
const ESEEDS=[
{date:'2026-04-09',dw:2,di:3,en:5,ml:0,sh:0,nt:'Feeling good after a long time. Enthusiastic.',sc:4},
{date:'2026-04-10',dw:0,di:5,en:3,ml:0,sh:0,nt:'Not in the mood. Stomach affected.',sc:0},
{date:'2026-04-12',dw:1.5,di:4,en:5,ml:1,sh:0,nt:'Managed a lot. Tamil Ugadi. Hackathon.',sc:6},
{date:'2026-04-13',dw:3,di:1,en:5,ml:1,sh:0,nt:'KLA hack. A lot to learn.',sc:9},
{date:'2026-04-14',dw:0.5,di:1,en:3,ml:0,sh:0,nt:'',sc:1},
{date:'2026-04-29',dw:2,di:4,en:4,ml:0,sh:0,nt:'Lots of ticks today.',sc:4},
{date:'2026-04-30',dw:3,di:1,en:5,ml:0,sh:0,nt:'Deep work day. High energy. All economics.',sc:6},
{date:'2026-05-03',dw:1.5,di:1,en:3,ml:0,sh:0,nt:'LT meeting. Important discussion.',sc:3},
{date:'2026-05-05',dw:1,di:3,en:3,ml:0,sh:0,nt:'Things moving. Keep going.',sc:2},
];
const JSEEDS=[
{_sid:'j1',date:'2026-04-10',mood:'💪',content:'Research on blood, iron, B12 brought back the slow dopamine. Night sleep more deep. Finding my way back.'},
{_sid:'j2',date:'2026-04-11',mood:'🔥',content:'Woke up with energy and ticked all the boxes. Using AI to change identity from consumer to builder. That is the shift.'},
{_sid:'j3',date:'2026-04-13',mood:'💪',content:'Tamil Ugadi — peaceful, happy evening. Meaningful conversations, understanding each other. Good manifestation of what is possible.'},
{_sid:'j4',date:'2026-04-20',mood:'🔥',content:"It's enough now. Time to change the ground truths. When I sleep, when I wake, what I eat, how I manage time and energy — to maximize my effectiveness. Back to basics. No negotiation."},
{_sid:'j5',date:'2026-04-21',mood:'😐',content:'Not really great. Not feeling well. Health is something you need on top of the game all the time. Physiology is what dictates emotional states. Fix the body, fix the mind.'},
{_sid:'j6',date:'2026-04-27',mood:'⚡',content:'Back to form? The anger at night was the highest I have ever felt — accumulation of multiple things. Found peace at the swimming pool though. Work still not there. Need to hit it tomorrow.'},
{_sid:'j7',date:'2026-04-30',mood:'😐',content:"Logging what I feel right now is more important than guessing how I felt yesterday. It's all economics — all life is economics. Money handled correctly = anything is possible."},
{_sid:'j8',date:'2026-05-03',mood:'💪',content:'Not really well but got things done. LT meeting happened. Important discussion. Things moving slowly but they are moving. That is enough for today.'},
];
const PJSEEDS=[
{_sid:'p1',name:'Kaliga Empire Game',description:'3D FPV game on Kalinga empire, Ashoka and others. Based on "The Bloody Origins of Zero" — a sailor/navigator becoming the richest person, trading from India to the Roman empire, China, Indonesia, Cambodia, Sri Lanka. Tackle pirates, British, Portuguese, Dutch.',status:'Idea',link:'https://www.youtube.com/watch?v=RSIsGomGZcc'},
{_sid:'p2',name:'3D CAD with Hand Gestures',description:'Machine vision models for hand movement detection. Track the hand as a pen/pointer, hold memory in bounding box, create CAD models by converting movements into relevant geometry.',status:'Idea',link:''},
{_sid:'p3',name:'RAG Assist — JARVIS',description:'One AI model. No custom prompts. Just talk to it like a 300 IQ person who is your slave to get things done at 100X speed. Always on, always context-aware.',status:'Building',link:''},
{_sid:'p4',name:'Patent — Visco Vibrations',description:'Compile the visco vibration research and do something with it. Let that 6 CGPA have some meaning. Document, patent, find the industrial application.',status:'Idea',link:''},
];

// ── Firebase helpers ──
function uCol(name){ return FDB.collection('users').doc(CUID).collection(name); }

async function dg(store, key){
  try{ const d=await uCol(store).doc(String(key)).get(); return d.exists?{...d.data(),_fid:d.id}:null; }catch(e){return null;}
}
async function dga(store){
  try{ const s=await uCol(store).get(); return s.docs.map(d=>({...d.data(),_fid:d.id})); }catch(e){return [];}
}
async function dp(store, data){
  const key=data.date||data.weekStart||data.key;
  if(key){ await uCol(store).doc(String(key)).set(data,{merge:true}); return key; }
  else if(data._fid){ await uCol(store).doc(data._fid).set(data,{merge:true}); return data._fid; }
  else{ const r=await uCol(store).add({...data,_ts:Date.now()}); return r.id; }
}
async function dd(store, key){ await uCol(store).doc(String(key)).delete(); }

// ── Seed ──
async function seed(){
  const m=await dg('meta','seeded'); if(m) return;
  const b=FDB.batch();
  HSEEDS.forEach(h=>b.set(uCol('habits').doc(h.date),h));
  ESEEDS.forEach(e=>b.set(uCol('execs').doc(e.date),e));
  JSEEDS.forEach(j=>b.set(uCol('journals').doc(j._sid),j));
  PJSEEDS.forEach(p=>b.set(uCol('projects').doc(p._sid),p));
  b.set(uCol('meta').doc('seeded'),{v:1,ts:Date.now()});
  await b.commit();
}

// ── Util ──
function td(){return new Date().toISOString().slice(0,10);}
function fdate(d){return new Date(d+'T12:00:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});}
function toast(m){const t=document.getElementById('toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2500);}
function openOv(id){document.getElementById(id).classList.add('open');}
function closeOv(id){document.getElementById(id).classList.remove('open');}
function kc(k){if(charts[k]){charts[k].destroy();delete charts[k];}}
function setSyncDot(on){document.getElementById('sync-dot').className='sync-dot'+(on?'':' off');}

const pgttls={dash:'Dashboard',daily:'Daily Log',journal:'Mind Dump',projects:'Build Log',analytics:'Data Lens',review:'Weekly Review'};

function showPg(name){
  document.querySelectorAll('.pg').forEach(p=>p.classList.remove('on'));
  document.getElementById('pg-'+name).classList.add('on');
  document.querySelectorAll('.nb').forEach(b=>b.classList.remove('on'));
  const nb=document.getElementById('nb-'+name);if(nb)nb.classList.add('on');
  document.getElementById('pgttl').textContent=pgttls[name];
  document.getElementById('pages').scrollTop=0;
  switch(name){case'dash':rdash();break;case'daily':rdaily();break;case'journal':rjournal();break;case'projects':rprojects();break;case'analytics':ranalytics();break;case'review':rreview();break;}
}

// ── DASHBOARD ──
async function rdash(){
  const el=document.getElementById('pg-dash');
  el.innerHTML='<div class="loadr">Syncing...</div>';
  const [habits,execs,projects]=await Promise.all([dga('habits'),dga('execs'),dga('projects')]);
  const today=td();
  const th=habits.find(h=>h.date===today)||{};
  const te=execs.find(e=>e.date===today)||{};
  const l7=[...habits].sort((a,b)=>a.date.localeCompare(b.date)).slice(-7);
  const avg=l7.length?(l7.reduce((s,h)=>s+(h.sc||0),0)/l7.length):0;
  const mpct=Math.min(100,(avg/6)*100);
  let streak=0;
  const srt=[...habits].sort((a,b)=>b.date.localeCompare(a.date));
  for(const h of srt){if((h.sc||0)>0)streak++;else break;}
  const pbh=habits.reduce((s,h)=>s+(h.pm||0),0)/60;
  const tcomp=th.cp||0;
  const tsc=th.sc||0;
  const exSort=[...execs].sort((a,b)=>a.date.localeCompare(b.date));
  const last21=[];for(let i=20;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);last21.push(d.toISOString().slice(0,10));}
  const eCells=last21.map(d=>{const ex=execs.find(e=>e.date===d);const v=ex?(ex.en||0):0;return`<div class="ecell ${v>0?'e'+v:''}" title="${d}"></div>`;}).join('');
  const activeP=projects.filter(p=>p.status==='Building'||p.status==='Idea').slice(0,4);

  el.innerHTML=`
<div class="mblock">
  <div class="mlbl">Momentum Score</div>
  <div class="mval">${avg.toFixed(1)}</div>
  <div class="msub">7-day rolling average · max 6.0</div>
  <div class="mbar"><div class="mfill" id="mfill" style="width:0%"></div></div>
</div>
<div class="srow">
  <div class="sc"><div class="sv cg">${streak}</div><div class="sk">🔥 STREAK</div></div>
  <div class="sc"><div class="sv cc">${Math.floor(pbh)}h</div><div class="sk">⚙️ BUILD TIME</div></div>
  <div class="sc"><div class="sv cgr">${te.dw||'—'}</div><div class="sk">🎯 DEEP HRS</div></div>
</div>
<div class="slbl">Today · ${fdate(today)}</div>
<div class="card card-g" style="padding-bottom:11px">
  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:11px">
    <div><div style="font-family:var(--fd);font-size:32px;font-weight:800;color:var(--gold)">${tcomp.toFixed(0)}%</div><div style="font-size:10px;color:var(--muted)">HABIT SCORE · ${tsc}/6</div></div>
    <div style="font-size:40px">${tcomp>=80?'🔥':tcomp>=50?'⚡':tcomp>0?'🌱':'😴'}</div>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:11px">
    ${hdot('🌅','Wake Early',th.w)}${hdot('🌙','Sleep 10:30',th.sl)}
    ${hdot('🧘','Silva AM',th.sm)}${hdot('🔮','Silva PM',th.sn)}
    ${hdot('📚','Reading',(th.rd||0)>0)}${hdot('⚙️','Build Work',(th.pm||0)>0)}
  </div>
  <button class="btn btn-g" onclick="showPg('daily')">LOG TODAY</button>
</div>
<div class="slbl">Energy Heatmap · Last 21 Days</div>
<div class="card">
  <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:3px;margin-bottom:5px">
    ${['M','T','W','T','F','S','S'].map(d=>`<div style="text-align:center;font-size:9px;color:var(--muted)">${d}</div>`).join('')}
  </div>
  <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:3px">${eCells}</div>
  <div style="display:flex;gap:10px;margin-top:9px;justify-content:flex-end;align-items:center">
    <span style="font-size:9px;color:var(--muted)">Low</span>
    ${[1,2,3,4,5].map(i=>`<div class="ecell e${i}" style="width:10px;height:10px;border-radius:2px"></div>`).join('')}
    <span style="font-size:9px;color:var(--muted)">High</span>
  </div>
</div>
<div class="slbl">Active Projects (${activeP.length})</div>
${activeP.map(p=>`<div class="card card-sm hd" style="margin-bottom:8px;padding:11px 13px"><div class="hdot" style="background:${p.status==='Building'?'var(--cyan)':'var(--gold)'}"></div><div style="flex:1"><div style="font-size:13px;font-weight:600">${p.name}</div><div style="font-size:10px;color:var(--muted);margin-top:2px">${p.status.toUpperCase()}</div></div><span class="pcs s-${p.status.toLowerCase()}">${p.status}</span></div>`).join('')}
<div style="display:flex;gap:8px;margin-bottom:4px">
  <button class="btn btn-o" style="flex:1" onclick="openOv('ov-review');document.getElementById('r-week').value='${today}'">🧠 Review</button>
  <button class="btn btn-o" style="flex:1" onclick="showPg('analytics')">📈 Analytics</button>
</div>`;
  setTimeout(()=>{const f=document.getElementById('mfill');if(f)f.style.width=mpct.toFixed(0)+'%';},80);
}

function hdot(ic,lbl,done){
  const c=done?'var(--gold-b)':'var(--border)';
  const bg=done?'var(--gold-l)':'transparent';
  return`<div style="display:flex;align-items:center;gap:6px;padding:6px 8px;background:${bg};border-radius:8px;border:1px solid ${c}"><span style="font-size:13px">${ic}</span><span style="font-size:11px;color:${done?'var(--text)':'var(--muted)'}">${lbl}</span><span style="margin-left:auto;font-size:11px;color:var(--gold)">${done?'✓':'·'}</span></div>`;
}

// ── DAILY LOG ──
async function rdaily(){
  const el=document.getElementById('pg-daily');
  const today=td();
  const [th,te]=await Promise.all([dg('habits',today),dg('execs',today)]);
  const h=th||{};const e=te||{};
  el.innerHTML=`
<div class="slbl">Habits · ${fdate(today)}</div>
<div class="card">
  <div class="trow"><div><div class="tlbl">🌅 Wake before 7:30am</div><div class="tsub">Morning is leverage time</div></div><button class="tog ${h.w?'on':''}" id="t-w" onclick="this.classList.toggle('on')"></button></div>
  <div class="trow"><div><div class="tlbl">🌙 Sleep by 10:30pm</div><div class="tsub">Recovery is compound interest</div></div><button class="tog ${h.sl?'on':''}" id="t-sl" onclick="this.classList.toggle('on')"></button></div>
  <div class="trow"><div><div class="tlbl">🧘 Silva — Morning session</div><div class="tsub">3-scene visualization</div></div><button class="tog ${h.sm?'on':''}" id="t-sm" onclick="this.classList.toggle('on')"></button></div>
  <div class="trow"><div><div class="tlbl">🔮 Silva — Night session</div><div class="tsub">3-scene visualization</div></div><button class="tog ${h.sn?'on':''}" id="t-sn" onclick="this.classList.toggle('on')"></button></div>
</div>
<div class="card">
  <div class="sgrp"><div class="shdr"><span class="snm">📚 READING</span><span class="svl" id="v-rd">${h.rd||0} min</span></div><input type="range" min="0" max="120" step="5" value="${h.rd||0}" oninput="document.getElementById('v-rd').textContent=this.value+' min'" id="sl-rd"></div>
  <div class="sgrp"><div class="shdr"><span class="snm">⚙️ BUILD WORK</span><span class="svl" id="v-pm">${h.pm||0} min</span></div><input type="range" min="0" max="480" step="15" value="${h.pm||0}" oninput="document.getElementById('v-pm').textContent=this.value+' min'" id="sl-pm"></div>
</div>
<div class="slbl">Execution</div>
<div class="card">
  <div class="sgrp"><div class="shdr"><span class="snm">🎯 DEEP WORK HOURS</span><span class="svl" id="v-dw">${e.dw||0}h</span></div><input type="range" min="0" max="8" step="0.5" value="${e.dw||0}" oninput="document.getElementById('v-dw').textContent=this.value+'h'" id="sl-dw"></div>
  <div class="sgrp"><div class="shdr"><span class="snm">📵 DISTRACTION</span><span class="svl" id="v-di">${e.di||3}/5</span></div><input type="range" min="1" max="5" step="1" value="${e.di||3}" oninput="document.getElementById('v-di').textContent=this.value+'/5'" id="sl-di"></div>
  <div class="sgrp"><div class="shdr"><span class="snm">⚡ ENERGY</span><span class="svl" id="v-en">${e.en||3}/5</span></div><input type="range" min="1" max="5" step="1" value="${e.en||3}" oninput="document.getElementById('v-en').textContent=this.value+'/5'" id="sl-en"></div>
  <div class="trow"><div><div class="tlbl">🤖 ML / AI Build done</div><div class="tsub">Worked on AI/ML project today?</div></div><button class="tog ${e.ml?'on':''}" id="t-ml" onclick="this.classList.toggle('on')"></button></div>
  <div class="trow"><div><div class="tlbl">🚀 Shipped something</div><div class="tsub">Something tangible out the door</div></div><button class="tog ${e.sh?'on':''}" id="t-sh" onclick="this.classList.toggle('on')"></button></div>
</div>
<div class="igrp"><label class="ilbl">NOTES / WINS / OBSTACLES</label><textarea id="daily-notes" placeholder="What happened? Any wins? What fought you?">${e.nt||''}</textarea></div>
<button class="btn btn-g" onclick="saveDaily()">LOCK IN TODAY</button><div style="height:6px"></div>`;
}

async function saveDaily(){
  const today=td();
  const w=document.getElementById('t-w')?.classList.contains('on')?1:0;
  const sl=document.getElementById('t-sl')?.classList.contains('on')?1:0;
  const sm=document.getElementById('t-sm')?.classList.contains('on')?1:0;
  const sn=document.getElementById('t-sn')?.classList.contains('on')?1:0;
  const ml=document.getElementById('t-ml')?.classList.contains('on')?1:0;
  const sh=document.getElementById('t-sh')?.classList.contains('on')?1:0;
  const rd=parseInt(document.getElementById('sl-rd')?.value||0);
  const pm=parseInt(document.getElementById('sl-pm')?.value||0);
  const dw=parseFloat(document.getElementById('sl-dw')?.value||0);
  const di=parseInt(document.getElementById('sl-di')?.value||3);
  const en=parseInt(document.getElementById('sl-en')?.value||3);
  const nt=document.getElementById('daily-notes')?.value||'';
  let sc=w+sl+sm+sn;if(rd>0)sc++;if(pm>0)sc++;
  const cp=(sc/6)*100;
  const esc=(dw*2)+(6-di)+en+(ml?2:0)+(sh?3:0);
  await Promise.all([
    dp('habits',{date:today,w,sl,sm,sn,rd,pm,sc,cp}),
    dp('execs',{date:today,dw,di,en,ml,sh,nt,sc:esc})
  ]);
  toast('Today locked in! ✓');showPg('dash');
}

// ── JOURNAL ──
async function rjournal(){
  const el=document.getElementById('pg-journal');
  el.innerHTML='<div class="loadr">Loading journal...</div>';
  const journals=await dga('journals');
  jCache=[...journals].sort((a,b)=>b.date.localeCompare(a.date));
  el.innerHTML=`
<button class="btn btn-g" onclick="openNewJ()">✍️ NEW ENTRY</button>
<div style="height:11px"></div>
<div class="slbl">${jCache.length} Entries</div>
${jCache.length?jCache.map((j,i)=>`
<div class="je" onclick="viewJ(${i})">
  <div class="jdt">${fdate(j.date)}</div>
  <div style="display:flex;align-items:baseline;gap:6px"><span style="font-size:17px">${j.mood||'📝'}</span><div class="jprv">${j.content}</div></div>
</div>`).join(''):'<div style="text-align:center;color:var(--muted);font-size:13px;padding:30px 0">No entries yet. Start writing.</div>'}`;
}

function openNewJ(){
  curJid=null;
  document.getElementById('jm-ttl').textContent='New Entry';
  document.getElementById('j-date').value=td();
  document.getElementById('j-content').value='';
  setMood('💪');
  openOv('ov-journal');
}

async function saveJournal(){
  const date=document.getElementById('j-date').value;
  const content=document.getElementById('j-content').value.trim();
  if(!content){toast('Write something first!');return;}
  const entry={date,mood:curMood,content};
  if(curJid)entry._fid=curJid;
  await dp('journals',entry);
  closeOv('ov-journal');
  toast('Entry saved! ✓');
  rjournal();
}

function viewJ(idx){
  const e=jCache[idx];if(!e)return;
  curJid=e._fid;
  document.getElementById('vj-date').textContent=fdate(e.date);
  document.getElementById('vj-mood').textContent=e.mood||'📝';
  document.getElementById('vj-content').textContent=e.content;
  openOv('ov-jview');
}

function editCurrentJ(){
  const e=jCache.find(j=>j._fid===curJid);if(!e)return;
  closeOv('ov-jview');
  document.getElementById('jm-ttl').textContent='Edit Entry';
  document.getElementById('j-date').value=e.date;
  document.getElementById('j-content').value=e.content;
  setMood(e.mood||'💪');
  openOv('ov-journal');
}

async function delCurrentJ(){
  if(!curJid)return;
  await dd('journals',curJid);
  closeOv('ov-jview');
  toast('Entry deleted');
  rjournal();
}

function setMood(m){
  curMood=m;
  document.querySelectorAll('.mdbtn').forEach(b=>b.classList.toggle('sel',b.dataset.m===m));
}

// ── PROJECTS ──
async function rprojects(){
  const el=document.getElementById('pg-projects');
  el.innerHTML='<div class="loadr">Loading projects...</div>';
  const projects=await dga('projects');
  pCache=[...projects];
  const grps={Building:[],Idea:[],Shipped:[],Archived:[]};
  projects.forEach(p=>{if(grps[p.status])grps[p.status].push(p);});
  const icons={Building:'⚙️',Idea:'💡',Shipped:'🚀',Archived:'📦'};
  let html=`<button class="btn btn-g" onclick="openNewP()">+ NEW PROJECT</button><div style="height:11px"></div>`;
  for(const [st,list] of Object.entries(grps)){
    if(!list.length)continue;
    html+=`<div class="slbl">${icons[st]} ${st} (${list.length})</div>`;
    html+=list.map(p=>{
      const idx=pCache.findIndex(x=>x._fid===p._fid);
      return`<div class="pcrd ${p.status.toLowerCase()}">
  <div class="pch"><div class="pcn">${p.name}</div><span class="pcs s-${p.status.toLowerCase()}">${p.status}</span></div>
  <div class="pcdesc">${p.description||'No description'}</div>
  <div class="pcact">
    <button class="btn btn-o btn-sm" onclick="editP(${idx})">Edit</button>
    ${p.link?`<button class="btn btn-o btn-sm" onclick="window.open('${p.link}','_blank')">🔗 Link</button>`:''}
    <button class="btn btn-o btn-sm" style="margin-left:auto;color:var(--cyan);border-color:rgba(0,212,255,.3)" onclick="advP(${idx})">Advance →</button>
  </div>
</div>`;}).join('');
  }
  if(!projects.length)html+='<div style="text-align:center;color:var(--muted);font-size:13px;padding:30px 0">No projects yet. Ideas are leverage waiting to happen.</div>';
  el.innerHTML=html;
}

function openNewP(){
  curPid=null;
  document.getElementById('pm-ttl').textContent='New Project';
  ['p-name','p-desc','p-link'].forEach(id=>{document.getElementById(id).value='';});
  document.getElementById('p-status').value='Idea';
  openOv('ov-proj');
}

function editP(idx){
  const p=pCache[idx];if(!p)return;
  curPid=p._fid;
  document.getElementById('pm-ttl').textContent='Edit Project';
  document.getElementById('p-name').value=p.name||'';
  document.getElementById('p-desc').value=p.description||'';
  document.getElementById('p-status').value=p.status||'Idea';
  document.getElementById('p-link').value=p.link||'';
  openOv('ov-proj');
}

async function saveProject(){
  const name=document.getElementById('p-name').value.trim();
  if(!name){toast('Name is required!');return;}
  const proj={name,description:document.getElementById('p-desc').value.trim(),status:document.getElementById('p-status').value,link:document.getElementById('p-link').value.trim(),ua:Date.now()};
  if(curPid)proj._fid=curPid;else proj.ca=Date.now();
  await dp('projects',proj);
  closeOv('ov-proj');toast('Project saved! ✓');rprojects();
}

const SORD=['Idea','Building','Shipped','Archived'];
async function advP(idx){
  const p=pCache[idx];if(!p)return;
  const i=SORD.indexOf(p.status);
  if(i<SORD.length-1){p.status=SORD[i+1];await dp('projects',p);toast(`→ ${p.status}!`);rprojects();}
}

// ── ANALYTICS ──
async function ranalytics(){
  const el=document.getElementById('pg-analytics');
  el.innerHTML=`
<div class="slbl">Momentum Trend · All Time</div>
<div class="card"><div class="cwrap" style="height:190px"><canvas id="ch-mom"></canvas></div></div>
<div class="slbl">Habit Completion % · Last 30 Days</div>
<div class="card"><div class="cwrap" style="height:170px"><canvas id="ch-hab"></canvas></div></div>
<div class="slbl">Deep Work vs Distraction</div>
<div class="card"><div class="cwrap" style="height:170px"><canvas id="ch-dw"></canvas></div></div>
<div class="slbl">Habit Consistency Radar</div>
<div class="card"><div class="cwrap" style="height:220px"><canvas id="ch-rad"></canvas></div></div>
<div class="slbl">Patterns & Insights</div>
<div id="ins-block"><div class="loadr">Generating insights...</div></div>`;
  setTimeout(renderCharts,80);
}

async function renderCharts(){
  const [habits,execs]=await Promise.all([dga('habits'),dga('execs')]);
  const sh=[...habits].sort((a,b)=>a.date.localeCompare(b.date));
  const se=[...execs].sort((a,b)=>a.date.localeCompare(b.date));
  Chart.defaults.color='#62628A';Chart.defaults.font.family="'DM Sans',sans-serif";
  const gO={responsive:true,maintainAspectRatio:false};
  const xG={color:'rgba(255,255,255,.04)'};const yG={color:'rgba(255,255,255,.04)'};

  kc('mom');
  const mc=document.getElementById('ch-mom');if(mc){
    const d40=sh.slice(-40);
    const raw=d40.map(h=>h.sc||0);
    const roll=raw.map((_,i)=>{const sl=raw.slice(Math.max(0,i-6),i+1);return+(sl.reduce((s,v)=>s+v,0)/sl.length).toFixed(2);});
    charts.mom=new Chart(mc,{type:'line',data:{labels:d40.map(h=>h.date.slice(5)),datasets:[{label:'Score',data:raw,borderColor:'rgba(245,184,0,.25)',pointRadius:0,borderWidth:1,tension:.4},{label:'7-Day Avg',data:roll,borderColor:'#F5B800',backgroundColor:'rgba(245,184,0,.08)',fill:true,pointRadius:0,borderWidth:2,tension:.4}]},options:{...gO,plugins:{legend:{position:'top',labels:{boxWidth:10,font:{size:10}}}},scales:{x:{grid:xG,ticks:{maxTicksLimit:6,font:{size:9}}},y:{grid:yG,min:0,max:6,ticks:{stepSize:1}}}}});
  }
  kc('hab');
  const hc=document.getElementById('ch-hab');if(hc){
    const l30=sh.slice(-30);
    charts.hab=new Chart(hc,{type:'bar',data:{labels:l30.map(h=>h.date.slice(5)),datasets:[{data:l30.map(h=>h.cp||0),backgroundColor:l30.map(h=>{const c=h.cp||0;return c>=80?'rgba(0,245,147,.7)':c>=50?'rgba(245,184,0,.7)':'rgba(255,64,96,.5)';}),borderRadius:3,borderWidth:0}]},options:{...gO,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},ticks:{maxTicksLimit:8,font:{size:9}}},y:{grid:yG,min:0,max:100,ticks:{callback:v=>v+'%'}}}}});
  }
  kc('dw');
  const dc=document.getElementById('ch-dw');if(dc){
    const l20=se.slice(-20);
    charts.dw=new Chart(dc,{type:'bar',data:{labels:l20.map(e=>e.date.slice(5)),datasets:[{label:'Deep Work h',data:l20.map(e=>e.dw||0),backgroundColor:'rgba(0,212,255,.65)',borderRadius:3,yAxisID:'y1'},{type:'line',label:'Distraction',data:l20.map(e=>e.di||0),borderColor:'#FF4060',pointRadius:3,borderWidth:2,tension:.4,yAxisID:'y2',fill:false}]},options:{...gO,plugins:{legend:{position:'top',labels:{boxWidth:10,font:{size:10}}}},scales:{x:{grid:{display:false},ticks:{maxTicksLimit:6,font:{size:9}}},y1:{position:'left',grid:yG,min:0,max:8},y2:{position:'right',grid:{display:false},min:0,max:5}}}});
  }
  kc('rad');
  const rc=document.getElementById('ch-rad');if(rc){
    const tot=sh.length||1;
    const pc=f=>Math.round((sh.filter(h=>f(h)).length/tot)*100);
    charts.rad=new Chart(rc,{type:'radar',data:{labels:['Wake Early','Sleep 10:30','Silva AM','Silva PM','Reading','Build Work'],datasets:[{data:[pc(h=>h.w),pc(h=>h.sl),pc(h=>h.sm),pc(h=>h.sn),pc(h=>(h.rd||0)>0),pc(h=>(h.pm||0)>0)],backgroundColor:'rgba(245,184,0,.12)',borderColor:'#F5B800',pointBackgroundColor:'#F5B800',borderWidth:2,pointRadius:4}]},options:{...gO,plugins:{legend:{display:false}},scales:{r:{grid:{color:'rgba(255,255,255,.07)'},pointLabels:{font:{size:10},color:'#62628A'},ticks:{display:false},min:0,max:100}}}});
  }
  genInsights(sh,se);
}

function genInsights(sh,se){
  const el=document.getElementById('ins-block');if(!el)return;
  const ins=[];
  const dnms=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const ds={};dnms.forEach((_,i)=>ds[i]=[]);
  sh.forEach(h=>{const d=new Date(h.date+'T12:00:00').getDay();ds[d].push(h.sc||0);});
  const davg=Object.entries(ds).map(([d,s])=>({d:dnms[d],avg:s.length?s.reduce((a,v)=>a+v,0)/s.length:0}));
  const best=davg.reduce((a,b)=>a.avg>b.avg?a:b);
  const worst=davg.reduce((a,b)=>a.avg<b.avg?a:b);
  if(best.avg>0)ins.push({ic:'🔥',t:`Best day is <strong>${best.d}</strong> (avg ${best.avg.toFixed(1)}/6). Weakest is <strong>${worst.d}</strong> (${worst.avg.toFixed(1)}/6). Plan your hardest work on ${best.d}.`});
  const tbh=sh.reduce((s,h)=>s+(h.pm||0),0)/60;
  ins.push({ic:'⚙️',t:`<strong>${tbh.toFixed(0)} total build hours</strong> logged since March. Every hour is compounding into something.`});
  const adw=se.length?se.reduce((s,e)=>s+(e.dw||0),0)/se.length:0;
  ins.push({ic:'🎯',t:`Avg deep work: <strong>${adw.toFixed(1)}h/day</strong>. 4h+ per day is the leverage threshold. You are at ${adw>=4?'above':'below'} it.`});
  const smC=sh.filter(h=>h.sm).length;
  ins.push({ic:'🧘',t:`Silva morning: <strong>${smC}/${sh.length} days</strong> (${Math.round(smC/(sh.length||1)*100)}%). This is your mental reprogramming habit.`});
  const hiE=se.filter(e=>e.en>=4);
  if(hiE.length>1){const a=hiE.reduce((s,e)=>s+(e.dw||0),0)/hiE.length;ins.push({ic:'⚡',t:`On high-energy days you average <strong>${a.toFixed(1)}h</strong> deep work. Protect your energy like a resource.`});}
  const wkD=se.filter(e=>(e.di||0)>=4).length;
  ins.push({ic:'📵',t:`High distraction on <strong>${Math.round(wkD/(se.length||1)*100)}%</strong> of logged days. This is your #1 leverage killer.`});
  el.innerHTML=ins.map(i=>`<div class="ins"><span class="insic">${i.ic}</span><span class="instxt">${i.t}</span></div>`).join('');
}

// ── REVIEW ──
async function rreview(){
  const el=document.getElementById('pg-review');
  const reviews=await dga('reviews');
  const srt=[...reviews].sort((a,b)=>b.weekStart.localeCompare(a.weekStart));
  el.innerHTML=`
<button class="btn btn-g" onclick="openOv('ov-review');document.getElementById('r-week').value='${td()}'">🧠 NEW WEEKLY REVIEW</button>
<div style="height:11px"></div>
<div class="slbl">Past Reviews (${reviews.length})</div>
${srt.length?srt.map(r=>`<div class="rph" onclick="viewReview('${r.weekStart}')"><div class="rpwk">Week of ${fdate(r.weekStart)}</div><div class="rppv">${r.shipped||'No notes'}</div></div>`).join(''):'<div style="text-align:center;color:var(--muted);font-size:13px;padding:30px 0">No reviews yet. Every Sunday is a reset.</div>'}`;
}

async function saveReview(){
  const ws=document.getElementById('r-week').value||td();
  await dp('reviews',{weekStart:ws,shipped:document.getElementById('r-shipped').value,value:document.getElementById('r-value').value,waste:document.getElementById('r-waste').value,next:document.getElementById('r-next').value,ts:Date.now()});
  closeOv('ov-review');toast('Weekly review locked! ✓');
  if(document.getElementById('pg-review').classList.contains('on'))rreview();
}

async function viewReview(ws){
  const r=await dg('reviews',ws);if(!r)return;
  document.getElementById('r-week').value=r.weekStart;
  document.getElementById('r-shipped').value=r.shipped||'';
  document.getElementById('r-value').value=r.value||'';
  document.getElementById('r-waste').value=r.waste||'';
  document.getElementById('r-next').value=r.next||'';
  openOv('ov-review');
}