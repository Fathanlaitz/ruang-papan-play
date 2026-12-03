const $ = (selector, root = document) => root.querySelector(selector);
const games = {
  chess: { title: 'Chess', type: 'Strategy', people: '2', pitch: 'Plan your moves, protect your king, and checkmate your opponent.', paper: '#e7ddce', ink: '#63483e' },
  monopoli: { title: 'Monopoly', type: 'Trading', people: '2–4', pitch: 'Buy property, collect rent, and build your fortune.', paper: '#dce6d9', ink: '#416153' },
  scrabble: { title: 'Scrabble', type: 'Word game', people: '2–4', pitch: 'Build words from letter tiles and rack up points.', paper: '#efdfc2', ink: '#8b612e' },
  ular: { title: 'Snakes and Ladders', type: 'Racing', people: '2–4', pitch: 'Climb ladders and dodge snakes on the way to the finish.', paper: '#e7d8df', ink: '#67465d' },
  ludo: { title: 'Ludo', type: 'Racing', people: '2–4', pitch: 'Bring all your pieces home before your opponents.', paper: '#ecdbce', ink: '#8d5344' }
};

// The illustrations share the same oblique projection, like pieces from a single printed set.
const svg = (box, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;
const poly = (points, color, stroke = 'none') => `<polygon points="${points.map(p => p.join(',')).join(' ')}" fill="${color}" stroke="${stroke}" stroke-linejoin="round"/>`;
const group = (x, y, scale, body) => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
const shadow = (x,y,rx,ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#312331" opacity=".16"/>`;
function board(x,y,n,w,h,colors,depth = 8) {
  const p = (a,b,z = 0) => [x+(a-b)*w,y+(a+b)*h+z];
  let s = poly([p(n,0),p(n,n),p(n,n,depth),p(n,0,depth)], '#816652') + poly([p(0,n),p(n,n),p(n,n,depth),p(0,n,depth)], '#b88d6c');
  for (let a=0; a<n; a++) for (let b=0; b<n; b++) {
    const fill = typeof colors === 'function' ? colors(a,b) : colors[(a+b)%2];
    s += `<g stroke="${fill}" stroke-width=".5">${poly([p(a,b),p(a+1,b),p(a+1,b+1),p(a,b+1)], fill, fill)}</g>`;
  }
  return s;
}
function pawn(x,y,k,c) {
  const [light,mid,dark] = c;
  return group(x,y,k,`${shadow(5,0,23,7)}<ellipse cy="-4" rx="21" ry="7.5" fill="${dark}"/><path d="M-21-5v-4q0-4 4-6c6-3 7-5 8-9l3-14H6l3 14c1 4 2 6 8 9q4 2 4 6v4c-7 7-34 7-42 0" fill="${mid}"/><path d="M-8-18q5-6 5-19h3l-1 16q0 6-7 8l-5 1z" fill="${light}" opacity=".65"/><ellipse cy="-37" rx="11" ry="4.5" fill="${dark}"/><ellipse cy="-39.5" rx="10.5" ry="4" fill="${mid}"/><circle cy="-51.5" r="13" fill="${mid}"/><path d="M6-63a13 13 0 0 1-8 24q11-5 8-24" fill="${dark}" opacity=".65"/><ellipse cx="-4.5" cy="-57" rx="4" ry="2.7" fill="${light}" opacity=".8"/><path d="M-18-10c9 5 26 5 36 0" fill="none" stroke="${light}" stroke-width="1.5" opacity=".7"/>`);
}
const ivory=['#fff9de','#ead6ab','#b79b79'], berry=['#cb92a5','#875473','#56394f'], green=['#d6e5bc','#86a58a','#526d5b'], red=['#ffc0a0','#d88468','#9c584d'];
function knight(x,y,k) {
  const silhouette='M-25-15q0-18 15-31l14-15-7-1-11 5-12-5-2-9 13-19 1-6 11-7 4-11 6 8 7-8 1 11q18 9 20 33l1 53z';
  return group(x,y,k,`${shadow(8,2,36,10)}<ellipse cy="-4" rx="34" ry="10" fill="#ad8b6f"/><path d="M-34-6v-6q3-8 34-9 31 1 34 9v6q-4 8-34 9-29-1-34-9" fill="#dac49f"/><ellipse cy="-12" rx="34" ry="9" fill="#f2dfba"/><path transform="translate(5 1)" d="${silhouette}" fill="#b29877"/><path d="${silhouette}" fill="#f1dbb1"/><path d="M16-99q12 20 9 64l-17 13 19-1V-69q-1-17-11-30" fill="#d4b894"/><path d="m-21-68 9 2 5-4m7-19-5 1" stroke="#856c58" fill="none" stroke-width="2" stroke-linecap="round"/><path d="m-3-80 6-6-8 2z" fill="#604c43"/><path d="M-18-25q6-16 19-27" fill="none" stroke="#fff4d6" stroke-width="2.5" stroke-linecap="round"/><ellipse cy="-17" rx="27" ry="6" fill="#e7cfa9"/>`);
}
function die(x,y,k) {
  const dots = (arr, angle, color) => arr.map(([a,b])=>`<ellipse cx="${a}" cy="${b}" rx="3" ry="2" transform="rotate(${angle} ${a} ${b})" fill="${color}"/>`).join('');
  return group(x,y,k,poly([[0,-43],[26,-32],[0,-20],[-26,-32]],'#f1b095')+poly([[-26,-32],[0,-20],[0,8],[-26,-4]],'#d28a72')+poly([[0,-20],[26,-32],[26,-4],[0,8]],'#a15f57')+dots([[-10,-32],[9,-32],[0,-37],[0,-27]],0,'#694449')+dots([[-19,-23],[-7,-6]],28,'#664144')+dots([[7,-17],[19,-11],[13,-14],[7,-5],[19,-24]],-26,'#f8ceb0'));
}
function tile(x,y,k,letter,value) {
  return group(x,y,k,`<g transform="matrix(.96 .23 -.34 .81 0 0)"><rect x="-24" y="-19" width="49" height="49" rx="5" fill="#ae8259"/><rect x="-24" y="-24" width="49" height="49" rx="5" fill="#f7e6bf" stroke="#c59e72"/><rect x="-20" y="-20" width="41" height="41" rx="3" fill="none" stroke="#e3cba2"/><text x="-2" y="11" fill="#6d503c" font-family="Georgia,serif" font-size="34" text-anchor="middle">${letter}</text><text x="16" y="19" fill="#6d503c" font-family="sans-serif" font-size="8" text-anchor="middle">${value}</text></g>`);
}
function house(x,y,k) {
  return group(x,y,k,`${shadow(4,0,27,7)}${poly([[-24,-10],[0,1],[23,-10],[23,-32],[0,-21],[-24,-31]],'#849e85')}${poly([[0,1],[23,-10],[23,-32],[0,-21]],'#516f60')}${poly([[-27,-31],[-13,-55],[13,-44],[0,-19]],'#eed2a5')}${poly([[-13,-55],[10,-66],[36,-54],[13,-44]],'#cc8164')}${poly([[13,-44],[36,-54],[24,-31],[0,-19]],'#ad6657')}<path d="m-16-11 8 4v-12l-8-4z" fill="#f8dfb7"/><path d="m10-13 6-3v-7l-6 3z" fill="#ddb48a"/>`);
}
function sparkle(x,y,r,color) { return group(x,y,r/10,`<path d="M0-10Q1-1 10 0 1 1 0 10-1 1-10 0-1-1 0-10Z" fill="${color}"/>`); }
function heroArt() {
  const orbits = `<g fill="none" stroke="#debfca" opacity=".15" stroke-width=".75"><ellipse cx="290" cy="210" rx="240" ry="102" transform="rotate(-9 290 210)"/><ellipse cx="290" cy="210" rx="249" ry="109" transform="rotate(-9 290 210)" stroke-dasharray="1 8"/></g>`;
  return svg('0 0 545 360', orbits+sparkle(95,102,7,'#c6aaba')+sparkle(463,80,10,'#dcbc8e')+sparkle(486,235,5,'#b99bab')+sparkle(110,271,4,'#dcbc8e')+shadow(291,234,175,57)+board(277,103,6,33,14.6,['#dbc8a9','#a58b84'],10)+house(294,137,.71)+knight(223,188,1.07)+tile(309,190,.82,'R',1)+pawn(336,229,.98,berry)+die(245,243,.83)+pawn(282,274,.66,red)+`<g stroke="#dac1c7" opacity=".55" stroke-width="1"><path d="M50 169v9m-4.5-4.5h9m386 105v9m-4.5-4.5h9"/></g>`);
}
function cover(id, g, i) {
  let art;
  if (id==='chess') art=board(119,93,4,15,6.2,['#c0a58b','#e3cdb0'],4)+pawn(152,117,.69,berry)+knight(102,122,.79);
  if (id==='monopoli') art=`<g transform="translate(126 107) rotate(-18)"><rect x="-62" y="-20" width="125" height="40" rx="4" fill="#809f8b"/><rect x="-58" y="-17" width="117" height="34" rx="2" fill="#abc2a8" stroke="#648472"/><ellipse rx="16" ry="11" fill="none" stroke="#6c8b77"/></g>`+house(138,111,1.02)+house(93,119,.65)+die(163,128,.46);
  if (id==='scrabble') art=tile(91,78,.98,'P',3)+tile(139,90,.98,'L',1)+tile(109,117,.98,'A',1)+tile(157,128,.65,'Y',4);
  if (id==='ular') art=board(120,72,4,18,8,(a,b)=>['#c7aabb','#ead4c4','#dfc3c1','#d1b4c3'][(a*2+b)%4],4)+`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M142 119q26-16 5-25-18-11 2-22 13-8-2-16" stroke="#775570" stroke-width="9"/><path d="m126 93-28-44m14 50L84 55m9 3 10-4m-4 13 11-4m-5 14 12-5m-5 14 11-5" stroke="#956a4f" stroke-width="3.4"/></g><ellipse cx="146" cy="57" rx="7" ry="5.5" fill="#775570"/><circle cx="144" cy="55.5" r="1.2" fill="#f9efd9"/>`+die(85,123,.46);
  if (id==='ludo') art=board(120,78,4,17,7,(a,b)=>['#c1cbaa','#e8c39e','#d8adc0','#e6d9bc'][(a<2?0:1)+(b<2?0:2)],4)+pawn(113,97,.75,green)+pawn(146,113,.85,red)+pawn(99,125,.66,berry)+die(141,129,.41);
  return svg('0 0 240 160',`<g fill="none" stroke="${g.ink}" opacity=".16"><ellipse cx="122" cy="115" rx="87" ry="24" transform="rotate(-8 122 115)"/><ellipse cx="122" cy="115" rx="96" ry="31" transform="rotate(-8 122 115)" stroke-dasharray="1 5"/></g>`+sparkle(52,77,4,g.ink)+sparkle(187,54,i%2?4:6,g.ink)+art);
}
const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
const peopleIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3 19v-2a6 6 0 0 1 12 0v2m1-14a3 3 0 0 1 0 6m2 2c2 1 3 3 3 6"/></svg>';
$('#hero-art').innerHTML = heroArt();
Object.entries(games).forEach(([id,g],i) => {
  const card=document.createElement('button'); card.className='game-card'; card.type='button'; card.setAttribute('aria-label',`Play ${g.title}`);
  card.innerHTML=`<span class="cover" style="--paper:${g.paper};--cover-ink:${g.ink}"><span class="index">Nº 0${i+1}</span>${cover(id,g,i)}</span><span class="card-copy"><span class="category">${g.type}</span><strong>${g.title}</strong><span class="card-base"><span class="people">${peopleIcon} ${g.people} players</span><span class="card-go">${arrow}</span></span></span>`;
  card.addEventListener('click',()=>chooseGame(id)); $('#shelf').append(card);
});

const room = $('#room'), home = $('#home'), dialog = $('#dialog'), dialogInner = $('#dialog-inner');
const activeKey = 'ruang-papan.session', nameKey = 'ruang-papan.name', themeKey = 'ruang-papan.board-theme';
function stored(area, key) {
  try { return JSON.parse(window[area].getItem(key)); } catch { return null; }
}
function store(area, key, value) {
  try {
    if (value === null) window[area].removeItem(key);
    else window[area].setItem(key,JSON.stringify(value));
  } catch { /* A restricted browser can still play in memory. */ }
}
let boardTheme = stored('localStorage',themeKey)==='light'?'light':'dark';
function saved(area) {
  const s=stored(area,activeKey);
  return s && typeof s.token==='string' && typeof s.code==='string' ? s : null;
}
function el(tag,cls,text) {
  const node=document.createElement(tag);
  if(cls) node.className=cls;
  if(text!==undefined) node.textContent=text;
  return node;
}
function button(text,cls,click) {
  const b=el('button',cls,text); b.type='button'; b.onclick=click; return b;
}
let noticeTimer;
function notice(message) {
  const n=$('#notice'); clearTimeout(noticeTimer); n.textContent=message; n.hidden=false;
  noticeTimer=setTimeout(()=>{n.hidden=true;},5000);
}
function openDialog(kicker,title,description) {
  dialogInner.replaceChildren();
  const close=button('×','dialog-close',()=>dialog.close()); close.setAttribute('aria-label','Close');
  const h=el('h2','',title); h.id='dialog-title';
  dialogInner.append(close,el('p','eyebrow overline',kicker),h);
  if(description) dialogInner.append(el('p','dialog-desc',description));
  if(!dialog.open) dialog.showModal();
}
let entryBusy=false;
dialog.addEventListener('cancel',e=>{if(entryBusy) e.preventDefault();});
dialog.addEventListener('click',e=>{
  if(e.target!==dialog || entryBusy) return;
  const box=dialog.getBoundingClientRect();
  if(e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) dialog.close();
});
function help() {
  openDialog('Quick guide','How to play','Pick a game from the shelf, then choose how to play.');
  const list=el('ol','help-steps');
  for(const [title,desc] of [
    ['Same device','Play around one screen. Take turns using the same device; Scrabble hides the rack between turns.'],
    ['Vs. bot','Play solo against a bot on Easy, Medium, or Hard. Snakes and Ladders is entirely decided by the dice.'],
    ['Online room','Create a private room and share its six-character code. Everyone marks themselves ready before the host starts.']
  ]) {const item=el('li'); item.append(el('strong','',title),el('p','',desc)); list.append(item);}
  dialogInner.append(list,button('Got it','btn btn-plum wide',()=>dialog.close()));
}
document.querySelectorAll('[data-help]').forEach(b=>b.onclick=help);
function field(form,title,id,options) {
  const label=el('label','form-label',title); label.htmlFor=id;
  const input=el('input','field'); input.id=id; input.name=id; Object.assign(input,options);
  form.append(label,input); return input;
}
function options(values) {
  const select=el('select','field');
  for(const [value,label] of values) {
    const option=el('option','',label); option.value=value; select.append(option);
  }
  return select;
}
function selectField(form,title,id,values) {
  const label=el('label','form-label',title), select=options(values);
  label.htmlFor=select.id=id; form.append(label,select);
  return select;
}
function chooseGame(id) {
  const g=games[id];
  openDialog('Choose a play mode',g.title,g.pitch);
  const modes=el('div','play-modes');
  for(const [title,description,click] of [
    ['Same device','Take turns on this screen. No room code needed.',()=>localEntry(id,'local')],
    ['Vs. bot','Play solo and choose the bot’s difficulty.',()=>localEntry(id,'bot')],
    ['Online room','Host a private table and invite friends by code.',()=>entry('create',id)]
  ]) {
    const control=button('','mode-choice',click);
    control.append(el('strong','',title),el('span','',description)); modes.append(control);
  }
  dialogInner.append(modes); modes.firstChild.focus();
}
async function loadEngine(module) {
  let timer;
  try {
    return await Promise.race([
      module,
      new Promise((_, reject)=>{timer=setTimeout(()=>reject(new Error('Game loader timed out.')),12000);})
    ]);
  } catch(error) {
    throw new Error('Could not load the game. Check your connection, then reload the page and try again.', {cause:error});
  } finally {clearTimeout(timer);}
}
function localEntry(id,mode) {
  const bot=mode==='bot';
  openDialog(bot?'Vs. bot':'Same device',games[id].title,bot && id==='ular'?'Everyone has the same odds. The dice decide every move.':'Choose who will play.');
  const form=el('form','entry-form');
  const max=id==='chess'?2:4;
  const count=!bot && max>2 ? selectField(form,'Players','local-count',[[2,'2 players'],[3,'3 players'],[4,'4 players']]) : null;
  const difficulty=bot ? selectField(form,'Bot difficulty','bot-level',[['easy','Easy'],['medium','Medium'],['hard','Hard']]) : null;
  if(difficulty) difficulty.value='medium';
  const names=el('div','entry-form'), fields=[];
  for(let i=0;i<(bot?1:max);i++) {
    const group=el('div','entry-form');
    const input=field(group,bot?'Your name':`Player ${i+1} name`,`local-name-${i}`,{
      value:(i===0 && stored('localStorage',nameKey)) || `Player ${i+1}`,required:true,maxLength:32
    });
    fields.push({group,input});
  }
  const activeCount=()=>bot?1:Number(count?.value ?? 2);
  const showNames=()=>names.replaceChildren(...fields.slice(0,activeCount()).map(x=>x.group));
  if(count) count.onchange=showNames;
  showNames();
  const error=el('p','form-error'); error.setAttribute('role','alert'); error.hidden=true;
  const start=el('button','btn btn-plum wide','Start game'); start.type='submit';
  form.append(names,error,start,button('Back to play modes','text-button',()=>chooseGame(id)));
  dialogInner.append(form); (difficulty ?? count ?? fields[0].input).focus();
  form.onsubmit=async e=>{
    e.preventDefault(); if(entryBusy) return;
    const players=fields.slice(0,activeCount()).map(x=>x.input.value.trim());
    const close=$('.dialog-close',dialogInner);
    entryBusy=true; close.disabled=true; error.hidden=true;
    for(const control of form.elements) control.disabled=true;
    start.textContent='Starting game…';
    try {
      const {createMatch}=await loadEngine(import('./runtime/local.js?v=4db565a307d8'));
      const local=createMatch(id,mode,players,difficulty?.value);
      store('localStorage',nameKey,players[0]); dialog.close(); connect({local});
    } catch(err) {
      error.textContent=err.message; error.hidden=false;
    } finally {
      entryBusy=false; close.disabled=false;
      for(const control of form.elements) control.disabled=false;
      start.textContent='Start game';
    }
  };
}
function entry(mode,id) {
  const creating=mode==='create', g=games[id];
  openDialog(creating?'Private room':'Game invitation',creating?`Create a ${g.title} room`:'Join room',creating?g.pitch:'Enter the code from your friend to take a seat at the table.');
  const f=el('form','entry-form');
  const name=field(f,'Player name','nama',{value:stored('localStorage',nameKey)||'',required:true,maxLength:32,placeholder:'Your nickname',autocomplete:'nickname'});
  let code;
  if(!creating) {
    code=field(f,'Room code','kode',{placeholder:'Example: ABC234',required:true,minLength:6,maxLength:6,autocomplete:'off',spellcheck:false,pattern:'[A-Za-z0-9]{6}'});
    code.addEventListener('input',()=>{code.value=code.value.toUpperCase();});
  }
  const error=el('p','form-error'); error.setAttribute('role','alert'); error.hidden=true;
  const submit=el('button','btn btn-plum wide',creating?'Create room':'Join room'); submit.type='submit';
  const local=button(creating?'Play on this device':'Choose a local game','btn btn-outline wide',()=>{
    if(creating) localEntry(id,'local');
    else {dialog.close(); $('#koleksi').scrollIntoView();}
  });
  local.hidden=true;
  f.append(error,submit,local); dialogInner.append(f); (name.value && code?code:name).focus();
  f.onsubmit=async e=>{
    e.preventDefault(); if(entryBusy) return;
    const clean=name.value.trim();
    if(!clean) {error.textContent='Enter your player name first.'; error.hidden=false; name.focus(); return;}
    entryBusy=true; const close=$('.dialog-close',dialogInner); close.disabled=submit.disabled=true;
    submit.textContent=creating?'Creating room…':'Connecting…'; error.hidden=true;
    local.hidden=true;
    try {
      const s=await api(mode,creating?{game:id,name:clean}:{code:code.value.trim().toUpperCase(),name:clean});
      store('localStorage',nameKey,clean); dialog.close(); connect(s);
    } catch(err) {
      error.textContent=err.message; error.hidden=false;
      local.hidden=false;
    }
    finally {entryBusy=false; close.disabled=submit.disabled=false; submit.textContent=creating?'Create room':'Join room';}
  };
}
$('#header-join').onclick=()=>entry('join');

const pagesMode = document.documentElement.hasAttribute('data-pages');
async function api(op,data,session) {
  if(session?.local) {
    if(session.local.loadWords && (op==='bot' || (op==='act' && data.action?.type==='play'))) {
      await session.local.loadWords();
    }
    return session.local.request(op,data);
  }
  if(pagesMode) return (await loadEngine(import('./runtime/online.js?v=04e14a14a260'))).api(op,data,session);
  const headers={}; if(session) headers.Authorization=`Bearer ${session.token}`;
  const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),10000);
  try {
    let path=`/api/${op}`; const opts={headers,signal:controller.signal,cache:'no-store'};
    if(op==='state') path+=`?code=${encodeURIComponent(session.code)}`;
    else {headers['Content-Type']='application/json'; opts.method='POST'; opts.body=JSON.stringify(data);}
    const res=await fetch(path,opts), json=await res.json();
    if(!res.ok) {const err=new Error(json.error || 'The request failed.'); err.status=res.status; throw err;}
    return json;
  } catch(err) {
    if(err.status) throw err;
    throw Object.assign(new Error('Could not connect. Check your connection and try again.', {cause:err}),{status:503});
  } finally {clearTimeout(timer);}
}
let session=null, snapshot=null, signature='', pollTimer, readId=0, actionBusy=false, offline=false;
let styleLink=null, styleGame=null;
let renderKey, passedSeat, animationUntil=0;
function resumeBanner() {
  const banner=$('#resume'), s=saved('localStorage'); banner.replaceChildren(); banner.hidden=!s;
  if(!s) return;
  banner.append(el('span','',`You have a saved session in room ${s.code}.`),button('Resume session →','text-button',()=>connect(s)));
}
function roomMode(on) {
  home.hidden=on; room.hidden=!on; $('#header-join').hidden=on; $('#room-badge').hidden=!on; $('#nav-collection').hidden=on;
}
$('#brand').onclick=e=>{e.preventDefault(); window.scrollTo({top:0,behavior:'instant'});};
function disconnect(forget = true) {
  const old=session; session=null; readId++; actionBusy=false; clearTimeout(pollTimer);
  if(dialog.open) dialog.close();
  if(!old.local) {
    if(forget && saved('localStorage')?.token===old.token) store('localStorage',activeKey,null);
    store('sessionStorage',activeKey,null);
  }
  signature=''; snapshot=null; offline=false;
  room.replaceChildren(); home.classList.add('page-return'); roomMode(false); resumeBanner(); document.title='Ruang Papan — Board Game Club';
  styleLink?.remove(); styleLink=null; styleGame=null; window.scrollTo(0,0);
}
function connect(s) {
  session=s;
  if(!s.local) {
    store('sessionStorage',activeKey,s); store('localStorage',activeKey,s);
  }
  renderKey={}; passedSeat=null; animationUntil=0;
  $('#room-badge').textContent=s.local?'Table active':'Room active';
  offline=false; signature=''; snapshot=null; actionBusy=false; roomMode(true); window.scrollTo(0,0);
  const loading=el('div','recover room-loading');
  const status=el('p','',s.local?'Setting up the board…':'Opening room…'); status.setAttribute('role','status');
  loading.append(status);
  if(!s.local) loading.append(button('Back to games','text-button',()=>disconnect(false)));
  room.replaceChildren(loading); poll();
}
async function poll() {
  clearTimeout(pollTimer);
  const s=session; if(!s || actionBusy) return;
  const hold=animationUntil-performance.now();
  if(hold>0) {pollTimer=setTimeout(poll,hold); return;}
  const ticket=++readId;
  try {
    const next=await api('state',null,s);
    if(ticket!==readId || s!==session) return;
    if(offline) {offline=false; $('#connection-note')?.remove(); notice('Reconnected.');}
    const sig=JSON.stringify(next);
    if(sig!==signature) {
      const changed=next.phase!==snapshot?.phase;
      const turnChanged=!changed && next.state?.turn!==snapshot?.state?.turn;
      if(changed && next.phase==='playing') renderKey={};
      if(changed || turnChanged) passedSeat=null;
      if(changed && next.phase==='waiting' && snapshot?.phase==='playing') notice('The match ended. Set up a new game in the lobby.');
      snapshot=next; signature=sig;
      try {await renderRoom(next,changed,turnChanged);} catch {signature=''; throw new Error('Could not display the board. Try reloading the page.');}
    }
  } catch(err) {
    if(ticket!==readId || s!==session) return;
    if(err.status===401 || err.status===404) {disconnect(); notice(err.message); return;}
    offline=true;
    if(!$('#connection-note')) {
      const panel=el('div','connection-note'); panel.id='connection-note';
      const message=el('span','',s.local?err.message:`${err.message} Your session is still saved.`); message.setAttribute('role','status');
      panel.append(message,button('Try again','text-button',poll));
      if(!s.local && !snapshot) panel.append(button('Back to games','text-button',()=>disconnect(false)));
      if(snapshot) room.prepend(panel); else room.replaceChildren(panel);
    }
  } finally {
    if(ticket===readId && session===s) {
      if(offline || !s.local) pollTimer=setTimeout(poll,offline?3000:1100);
      else if(snapshot?.botTurn) pollTimer=setTimeout(()=>command('bot'),Math.max(420,animationUntil-performance.now()+150));
    }
  }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden && session && !actionBusy) poll();});
window.addEventListener('online',()=>{if(session && !actionBusy) poll();});
async function command(op,extra={}) {
  if(actionBusy || !session || (op==='act' && animationUntil>performance.now())) return false;
  const s=session; actionBusy=true; readId++; clearTimeout(pollTimer);
  const busyArea=$('.room-content',room); if(busyArea) {busyArea.inert=true; busyArea.setAttribute('aria-busy','true');}
  try {
    if(op==='leave' && s.local) {disconnect(); notice('You quit the game.');}
    else {
      await api(op,{code:s.code,...extra},s);
      if(op==='leave' && session===s) {disconnect(); notice('You left the room.');}
    }
    return true;
  } catch(err) {
    if(op==='leave' && session===s && (offline || [401,404,503,504].includes(err.status))) {
      disconnect();
      notice('You’re back at the game collection. The online room could not be notified.');
      return true;
    }
    notice(err.message); return false;
  }
  finally {
    if(session===s) {actionBusy=false; await poll();}
    if(busyArea) {busyArea.inert=false; busyArea.removeAttribute('aria-busy');}
  }
}
function askLeave() {
  const playing=snapshot?.phase==='playing', local=Boolean(session.local);
  const title=playing?'Quit game?':'Leave the table?';
  const description=playing ? (local?'Your current match will be lost.':'Leaving will end the current match for everyone.') : 'You’ll return to the game collection.';
  openDialog('Confirmation · 1 of 2',title,description);
  const row=el('div','dialog-actions');
  const stay=button('Stay here','btn btn-outline',()=>dialog.close());
  row.append(stay,button('Continue','btn btn-outline',()=>{
    openDialog('Confirmation · 2 of 2','Are you sure?',description);
    const actions=el('div','dialog-actions'), cancel=button('Cancel','btn btn-outline',()=>dialog.close());
    actions.append(cancel,button(playing?'Quit game':'Leave table','btn btn-plum',()=>{
      dialog.close(); command('leave');
    })); dialogInner.append(actions); cancel.focus();
  })); dialogInner.append(row); stay.focus();
}
async function copyCode(code,target) {
  try {await navigator.clipboard.writeText(code); notice('Room code copied. Share it with your friends.');}
  catch {
    const r=document.createRange(); r.selectNodeContents(target); const s=window.getSelection(); s.removeAllRanges(); s.addRange(r);
    notice('Code selected. Use your device’s Copy command.');
  }
}
function renderWaiting(body,s,g) {
  const grid=el('div','lobby-grid'), invite=el('section','invite'), party=el('section','party');
  const picture=el('div','invite-art'); picture.innerHTML=cover(s.game,g,Object.keys(games).indexOf(s.game));
  invite.append(el('p','eyebrow','Game invitation'),picture,el('h2','','Room code'),el('p','muted','Share this code so your friends can join.'));
  if (pagesMode) invite.append(el('p','muted','The host keeps the room online. Keep the host’s tab open while playing.'));
  const codeRow=el('div','code-row'), code=el('strong','room-code',s.code);
  codeRow.append(code,button('Copy code','btn btn-outline',()=>copyCode(s.code,code))); invite.append(codeRow);
  const head=el('div','party-head'); head.append(el('h2','','Players at the table'),el('span','pill',`${s.players.length} / ${s.maxPlayers}`));
  const list=el('ul','players');
  s.players.forEach((p,i)=>{
    const row=el('li','player'), avatar=el('span',`avatar color-${i%4}`,Array.from(p.name)[0]?.toLocaleUpperCase('en'));
    const who=el('div','who'); who.append(el('strong','',p.name),el('small','',`${i===s.host?'Host':'Player'}${i===s.seat?' · You':''}`));
    row.append(avatar,who,el('span',`ready-chip ${p.ready?'is-ready':''}`,p.ready?'Ready':'Not ready')); list.append(row);
  });
  if(s.players.length<s.maxPlayers) list.append(el('li','empty-seat','+  Open seat for a friend'));
  const isHost=s.host===s.seat, enough=s.players.length>=s.minPlayers, all=s.players.every(p=>p.ready);
  const controls=el('div','lobby-controls');
  if(isHost) {
    controls.append(el('p','muted',!enough?`You need at least ${s.minPlayers} players to start.`:!all?'Wait until everyone is ready.':'Everyone is ready. You can start the game!'));
    const start=button('Start game','btn btn-plum',()=>command('start')); start.disabled=!enough||!all; controls.append(start);
  } else {
    const ready=s.players[s.seat].ready;
    controls.append(el('p','muted',ready?'You’re ready. Waiting for the host to start.':'Mark yourself ready before the game starts.'),button(ready?'Not ready':'I’m ready',`btn ${ready?'btn-outline':'btn-plum'}`,()=>command('ready',{ready:!ready})));
  }
  party.append(head,list,controls); grid.append(invite,party); body.append(grid);
}
const modules=new Map();
async function renderRoom(s,phaseChanged,turnChanged) {
  const g=games[s.game];
  if(!g) throw new Error('Unknown game.');
  const modeLabel=s.mode==='local'?'Same device':s.mode==='bot'?'Vs. bot':`Game room · ${s.code}`;
  document.title=`${g.title} · ${modeLabel} — Ruang Papan`;
  const body=el('div',phaseChanged?'room-content room-enter':'room-content'), topline=el('div','room-heading'), heading=el('div');
  const controls=el('div','room-tools');
  heading.append(el('p','eyebrow overline',s.phase==='waiting'?'Lobby':modeLabel),el('h1','',g.title));
  topline.append(heading,controls);
  if(s.phase!=='waiting') {
    const label=el('label','board-theme','Board theme');
    const theme=options([['dark','Dark'],['light','Light']]); theme.value=boardTheme;
    theme.onchange=()=>{
      boardTheme=theme.value; store('localStorage',themeKey,boardTheme);
      const mount=$('.game-mount',body); if(mount) mount.dataset.theme=boardTheme;
    };
    label.append(theme); controls.append(label);
  }
  controls.append(button(s.phase==='playing'?'Quit game':'Leave table','btn btn-outline',askLeave));
  body.append(topline);
  if(s.phase==='waiting') renderWaiting(body,s,g);
  else if(s.state.legacy) {
    const panel=el('div','recover');
    panel.append(el('p','','This room used the old Monopoly board. Start a new match to play on the classic board.'));
    if(s.host===s.seat) panel.append(button('Return to lobby','btn btn-plum',()=>command('rematch')));
    body.append(panel);
  } else {
    const done=s.phase==='finished', turn=s.state.turn, myTurn=turn===s.seat;
    const label=done
      ? s.state.winner===-1?'The game ends in a draw':`${s.players[s.state.winner].name} wins!`
      : s.mode==='local'?`${s.players[turn].name}’s turn`
        : myTurn?'Your turn':`${s.players[turn].name}${s.mode==='bot'?' is thinking…':' to play'}`;
    const banner=el('div',`turn-banner ${done?'finished':myTurn?'my-turn':''}`), text=el('div');
    if(turnChanged) banner.classList.add('turn-arrived');
    text.append(el('span','eyebrow',done?'Game result':'Current turn'),el('strong','',label)); banner.append(text);
    if(done) {
      if(s.mode || s.host===s.seat) banner.append(button('Play again','btn btn-plum',()=>command('rematch')));
      else banner.append(el('span','muted','Waiting for the host to reopen the lobby.'));
    } else if(!s.mode) banner.append(el('span','pill',`Your seat: ${s.players[s.seat].name}`));
    body.append(banner);
    const mount=el('div','game-mount'); mount.dataset.theme=boardTheme; body.append(mount);
    if(s.mode==='local' && s.game==='scrabble' && !done && passedSeat!==s.seat) {
      const pass=button(`Show rack for ${s.players[s.seat].name}`,'btn btn-plum',()=>{
        if(snapshot!==s) return;
        passedSeat=s.seat;
        renderRoom(s,false,false).catch(()=>{signature=''; poll();});
      });
      mount.classList.add('handoff');
      mount.append(el('strong','','Pass the device'),el('p','','Only open the rack when the next player is ready.'),pass);
      room.replaceChildren(body); pass.focus();
      return;
    }
    if(styleGame!==s.game) {
      styleLink?.remove(); styleLink=document.createElement('link'); styleLink.rel='stylesheet'; styleLink.href=`./games/${s.game}.css`; document.head.append(styleLink); styleGame=s.game;
    }
    if(!modules.has(s.game)) modules.set(s.game,import(`./games/${s.game}.js`).catch(err=>{modules.delete(s.game); throw err;}));
    const mod=await modules.get(s.game);
    if(snapshot!==s) return;
    let unlock;
    mod.render(mount,s.state,{
      renderKey, seat:s.seat, names:s.players.map(p=>p.name), mode:s.mode, canAct:!done && myTurn,
      send:action=>snapshot===s && !done && myTurn ? command('act',{action}) : Promise.resolve(false),
      animate:ms=>{
        animationUntil=Math.max(animationUntil,performance.now()+ms);
        mount.inert=true; mount.setAttribute('aria-busy','true');
        clearTimeout(unlock);
        unlock=setTimeout(()=>{mount.inert=false; mount.removeAttribute('aria-busy');},animationUntil-performance.now());
      },
    });
  }
  room.replaceChildren(body);
  if(phaseChanged) {window.scrollTo(0,0); $('#main').focus({preventScroll:true});}
}
const active=saved('sessionStorage');
if(active) connect(active); else resumeBanner();
