const $=s=>document.querySelector(s),TODAY=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const P0=[['inflow','In Flow','c','Vehicles'],['outflow','Out Flow','c','Vehicles'],['free','Free','c','Vehicles'],['paid','Paid','c','Vehicles'],['quick','Quick','c','Vehicles'],['accident','Accident','c','Vehicles'],['scooters','Scooters','c','Vehicles'],['bikes','Motor Cycles','c','Vehicles'],['repeat','Repeated job','c','Vehicles'],['ready','Ready for delivery','c','Vehicles'],['pending','Total Pending vehicle','c','Vehicles'],['labour','Labour','a','Revenue'],['parts','Parts','a','Revenue'],['counter','Counter Sale','a','Revenue'],['chainclean','Chain cleaner','c','Add-ons'],['chainlube','Chain Lube','c','Add-ons'],['injector','Injector Clean','c','Add-ons'],['carbon','Carbon Cleaner','c','Add-ons'],['battery','Battery','c','Add-ons'],['tyre','Tyre','c','Add-ons'],['racing','Racing oil','c','Add-ons'],['amc','AMC','c','Programs'],['rsa','RSA','c','Programs'],['review','Google Review','c','Programs']];
const sb=supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
let S={params:[],entries:[],audit:[],users:[],mech:[],slabs:{},inc:{}};
// Neutralise characters that could inject HTML, since data is now shared between users
const clean=x=>typeof x==='string'?x.replace(/</g,'‹').replace(/>/g,'›').replace(/"/g,'”'):Array.isArray(x)?x.map(clean):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,clean(v)])):x;
async function load(){
  const R=await Promise.all([sb.from('params').select('*').order('sort'),sb.from('entries').select('*').order('date',{ascending:false}),sb.from('audit').select('*').order('id',{ascending:false}).limit(500),sb.from('profiles').select('*'),sb.from('mechanics').select('*').order('name'),sb.from('settings').select('*'),sb.from('incentives').select('*')]);
  const bad=R.find(r=>r.error); if(bad){toast('Could not load data: '+bad.error.message);return}
  const[p,e,au,us,me,se,ic]=R.map(r=>clean(r.data));
  S={params:p,entries:e,audit:au.map(a=>({...a,t:new Date(a.t).toLocaleString('en-IN')})),users:us,mech:me,slabs:(se.find(x=>x.key==='slabs')||{}).val||incDef(),inc:Object.fromEntries(ic.map(x=>[x.month,x.data]))};
}
// Run a write. A write blocked by row level security returns no rows.
async function db(q){
  const{data,error}=await q.select();
  if(error||!data.length){toast('Not saved: '+(error?error.message:'no permission'));await load();render();return false}
  return true;
}
let U=null,tab='dash',per='month',anchor=TODAY,flt='all';
const RN={md:'MD',mgr:'Manager',rec:'Reception'},ST={submitted:'Waiting for manager',mgr:'Manager approved',final:'MD approved'};
const inr=n=>'₹'+Math.round(n).toLocaleString('en-IN'),sum=(l,k)=>l.reduce((a,e)=>a+(+e.v[k]||0),0);
const allowed=k=>({dash:1,entries:1,reports:U.role!=='rec',new:U.role!=='mgr',inc:U.role!=='rec',setup:U.role==='md',params:U.role==='md',users:U.role==='md',audit:U.role==='md'})[k];
function range(){const d=new Date(anchor+'T00:00:00Z');if(per==='day')return[anchor,anchor];if(per==='week'){const w=(d.getUTCDay()+6)%7;return[addDays(anchor,-w),addDays(anchor,6-w)]}if(per==='month')return[anchor.slice(0,8)+'01',anchor.slice(0,8)+'31'];return[anchor.slice(0,4)+'-01-01',anchor.slice(0,4)+'-12-31']}
const list=()=>{const[a,b]=range();return S.entries.filter(e=>e.date>=a&&e.date<=b&&(flt==='all'||e.status==='final')).sort((x,y)=>x.date<y.date?-1:1)};
const log=async(a,d)=>{const{error}=await sb.from('audit').insert({a,d});if(error)toast('Audit log failed: '+error.message);else S.audit.unshift({t:new Date().toLocaleString('en-IN'),u:U.name,a,d})};
const toast=m=>{const t=$('#toast');t.textContent=m;t.style.display='block';setTimeout(()=>t.style.display='none',2600)};
const go=k=>{tab=k;render()},setP=(k,v)=>{if(k==='per')per=v;if(k==='an')anchor=v||TODAY;if(k==='flt')flt=v;render()};
const closeM=()=>$('#modal').classList.remove('on'),openM=h=>{$('#modal').innerHTML='<div class="mb">'+h+'</div>';$('#modal').classList.add('on')},err=m=>{const e=$('#err');if(e)e.textContent=m};
function ctrl(){return`<div class="ctl"><select onchange="setP('per',this.value)">${[['day','Daily'],['week','Weekly'],['month','Monthly'],['year','Yearly']].map(([k,n])=>`<option value="${k}" ${per===k?'selected':''}>${n}</option>`).join('')}</select><input type="date" value="${anchor}" onchange="setP('an',this.value)"><select onchange="setP('flt',this.value)"><option value="all" ${flt==='all'?'selected':''}>All entries</option><option value="final" ${flt==='final'?'selected':''}>MD approved only</option></select></div>`}
async function login(){
  const id=$('#lu').value.trim(),email=id.includes('@')?id:id+'@bestymotors.example.com';
  const{error}=await sb.auth.signInWithPassword({email,password:$('#lp').value});
  if(error){err('Wrong ID or password.');return}
  await start();
}
async function start(){
  const{data:{session}}=await sb.auth.getSession(); if(!session){render();return}
  await load(); U=S.users.find(u=>u.id===session.user.id)||null; tab='dash'; render();
  if(!U){err('This login has no role yet. Ask the MD.');await sb.auth.signOut()}
}
async function logout(){await sb.auth.signOut();U=null;render()}
function loginHtml(){return`<div class="login card"><div class="logo">Besty <b>Motors</b></div><h3 style="margin-top:10px">Sign in</h3><label>User ID<input id="lu"></label><br><label>Password<input id="lp" type="password" onkeydown="if(event.key==='Enter')login()"></label><div class="err" id="err"></div><button class="btn or" onclick="login()">Sign in</button></div>`}
function render(){const A=$('#app');if(!U){A.innerHTML=loginHtml();return}
const T=[['dash','Dashboard'],['new','New Entry'],['entries','Entries'],['reports','Reports'],['inc','Incentive'],['setup','Incentive Setup'],['params','Parameters'],['users','Users'],['audit','Audit Log']].filter(([k])=>allowed(k));
A.innerHTML=`<div class="wrap"><div class="top"><div class="logo">Besty <b>Motors</b></div><div class="tabs">${T.map(([k,n])=>`<button class="tab ${tab===k?'on':''}" onclick="go('${k}')">${n}</button>`).join('')}</div><div class="usr"><span class="mut">${U.name}</span><button class="btn sm" onclick="logout()">Log out</button></div></div>${({dash,new:newV,entries:entV,reports:repV,params:parV,users:usrV,audit:audV,inc:incV,setup:setV})[tab]()}</div>`}
function line(l){const m={};l.forEach(e=>{const k=per==='year'?e.date.slice(0,7):e.date;m[k]=m[k]||[0,0];m[k][0]+=+e.v.inflow||0;m[k][1]+=+e.v.outflow||0});const ks=Object.keys(m).sort();if(ks.length<2)return'<p class="mut">Not enough data for a trend in this period.</p>';
const mx=Math.max(...ks.map(k=>Math.max(...m[k])))||1,W=600,H=180,x=i=>20+i*(W-40)/(ks.length-1),y=v=>H-15-v/mx*(H-35),pl=j=>ks.map((k,i)=>x(i)+','+y(m[k][j])).join(' ');
return`<svg viewBox="0 0 ${W} ${H+16}" width="100%"><polyline points="${pl(1)}" fill="none" style="stroke:var(--tx);opacity:.45" stroke-width="2"/><polyline points="${pl(0)}" fill="none" style="stroke:var(--or)" stroke-width="3" stroke-linecap="round"/><text x="20" y="${H+12}" font-size="11" style="fill:var(--mut)">${ks[0]}</text><text x="${W-20}" y="${H+12}" font-size="11" text-anchor="end" style="fill:var(--mut)">${ks[ks.length-1]}</text></svg><p class="mut"><span style="color:var(--or)">●</span> In flow &nbsp; <span>●</span> Out flow</p>`}
const seg=p=>'<div class="seg">'+Array.from({length:10},(_,i)=>`<i class="${i<Math.round(p/10)?'f':''}"></i>`).join('')+'</div>';
function dash(){const l=list(),[a,b]=range(),n=l.length,last=l[n-1],rev=sum(l,'labour')+sum(l,'parts')+sum(l,'counter'),paid=sum(l,'paid'),fr=sum(l,'free'),sc=sum(l,'scooters'),bk=sum(l,'bikes'),pc=(x,y)=>x+y?Math.round(x/(x+y)*100):0,cnt=s=>S.entries.filter(e=>e.status===s).length;
const ad=S.params.filter(p=>p.g==='Add-ons'&&p.on).map(p=>`<div class="row"><span>${p.n}</span><b>${sum(l,p.k)}</b></div>`).join('');
return`<h1>Workshop Overview</h1><div class="mut">${a} to ${b} · ${n} day(s) of data</div>${ctrl()}
<div class="grid k4"><div class="card"><div class="mut">Vehicles in</div><div class="big">${sum(l,'inflow')}</div></div><div class="card"><div class="mut">Vehicles delivered</div><div class="big">${sum(l,'outflow')}</div></div><div class="card"><div class="mut">Revenue (labour, parts, counter)</div><div class="big">${inr(rev)}</div></div><div class="card"><div class="mut">Pending vehicles (latest day)</div><div class="big">${last?last.v.pending:0}</div></div></div>
<div class="grid g2" style="margin-top:16px"><div class="card"><h3>Vehicle flow</h3>${line(l)}</div>
<div class="card"><h3>Free vs paid</h3><div class="mut">Paid ${pc(paid,fr)}%</div>${seg(pc(paid,fr))}<div class="mut">Scooters ${pc(sc,bk)}% · Motorcycles ${pc(bk,sc)}%</div>${seg(pc(sc,bk))}<div class="row"><span>Quick jobs</span><b>${sum(l,'quick')}</b></div><div class="row"><span>Accident jobs</span><b>${sum(l,'accident')}</b></div><div class="row"><span>Repeated jobs</span><b>${sum(l,'repeat')}</b></div></div>
<div class="card"><h3>Add-on services and products</h3>${ad}</div>
<div class="card"><h3>Programs and approvals</h3><div class="row"><span>AMC</span><b>${sum(l,'amc')}</b></div><div class="row"><span>RSA</span><b>${sum(l,'rsa')}</b></div><div class="row"><span>Google reviews</span><b>${sum(l,'review')}</b></div><div class="row"><span>Waiting for manager</span><b>${cnt('submitted')}</b></div><div class="row"><span>Waiting for MD</span><b>${cnt('mgr')}</b></div><div class="row"><span>MD approved</span><b>${cnt('final')}</b></div></div></div>`}
function fields(v={},all){const F=S.params.filter(p=>p.on&&(all||p.by!=='mgr')),gs=[...new Set(F.map(p=>p.g))];return gs.map(g=>`<h4>${g}</h4><div class="fl">${F.filter(p=>p.g===g).map(p=>`<label>${p.n}${p.by==='mgr'?' (manager)':''}${p.t==='a'?' (₹)':''}<input type="number" min="0" id="f_${p.k}" value="${v[p.k]??''}"></label>`).join('')}</div>`).join('')}
const readF=()=>{const o={};S.params.filter(p=>p.on&&$('#f_'+p.k)).forEach(p=>o[p.k]=Math.max(0,+$('#f_'+p.k).value||0));return o};
function newV(){return`<h1>New daily entry</h1><div class="card" style="margin-top:14px"><label style="max-width:220px">Date<input type="date" id="ed" value="${TODAY}"></label>${fields()}<div class="err" id="err"></div><p class="mut">Saved entries go to the Workshop Manager for approval. Reception cannot edit or delete after saving.</p><button class="btn or" onclick="addE()">Save entry</button></div>`}
async function addE(){
  const d=$('#ed').value; if(!d){err('Choose a date.');return}
  if(S.entries.some(e=>e.date===d)){err('An entry for this date already exists.');return}
  const row={id:'e'+Date.now(),date:d,v:readF(),status:'submitted',by:U.id};
  if(!await db(sb.from('entries').insert(row)))return;
  S.entries.push(row);await log('Created '+d,'Entry saved and sent for manager approval');toast('Entry saved');tab='entries';render();
}
function entV(){const L=[...S.entries].sort((x,y)=>x.date<y.date?1:-1);return`<h1>Entries</h1><p class="mut">Status shows the approval stage. “Vehicles pending” is the number of vehicles still in the workshop at the end of that day, not yet delivered.</p><div class="card tw" style="margin-top:14px"><table><tr><th>Date</th><th>Status</th><th>In</th><th>Out</th><th title="Vehicles still in the workshop at the end of that day">Vehicles pending</th><th>Revenue</th><th></th></tr>${L.map(e=>{let b='';
if(U.role==='mgr'&&e.status==='submitted')b=`<button class="btn sm gh" onclick="editM('${e.id}')">Edit</button> <button class="btn sm or" onclick="appr('${e.id}')">Approve</button>`;
if(U.role==='md')b=`<button class="btn sm gh" onclick="editM('${e.id}')">Edit</button> `+(e.status==='mgr'?`<button class="btn sm or" onclick="appr('${e.id}')">MD approve</button> `:'')+`<button class="btn sm rd" onclick="delM('${e.id}')">Delete</button>`;
return`<tr><td>${e.date}</td><td><span class="chip s-${e.status}">${ST[e.status]}</span></td><td>${e.v.inflow}</td><td>${e.v.outflow}</td><td>${e.v.pending}</td><td>${inr(sum([e],'labour')+sum([e],'parts')+sum([e],'counter'))}</td><td>${b}</td></tr>`}).join('')}</table></div>`}
async function appr(id){const e=S.entries.find(x=>x.id===id),status=U.role==='mgr'?'mgr':'final';
  if(!await db(sb.from('entries').update({status}).eq('id',id)))return;
  e.status=status;await log((status==='mgr'?'Manager approved ':'MD approved ')+e.date,'');toast('Approved');render()}
function editM(id){const e=S.entries.find(x=>x.id===id);openM(`<h3>Edit entry ${e.date}</h3>${fields(e.v,1)}<label style="margin-top:12px">Remarks ${U.role==='mgr'?'(compulsory): why are you editing this entry?':'(optional)'}<textarea id="rem" rows="2"></textarea></label><div class="err" id="err"></div><button class="btn or" onclick="saveE('${id}')">Save changes</button> <button class="btn gh" onclick="closeM()">Cancel</button>`)}
async function saveE(id){const e=S.entries.find(x=>x.id===id),rm=$('#rem').value.trim();if(U.role==='mgr'&&!rm){err('Remarks are compulsory. The edit was not saved.');return}
const nv=readF(),ch=[];S.params.filter(p=>p.k in nv).forEach(p=>{const o=+e.v[p.k]||0;if(o!==nv[p.k])ch.push(p.n+': '+o+' → '+nv[p.k])});if(!ch.length){err('No changes made.');return}
const v={...e.v,...nv};if(!await db(sb.from('entries').update({v}).eq('id',id)))return;e.v=v;log('Edited '+e.date,ch.join('; ')+(rm?' | Remark: '+rm:''));closeM();toast('Entry updated');render()}
function delM(id){const e=S.entries.find(x=>x.id===id);openM(`<h3>Delete entry ${e.date}?</h3><p>This cannot be undone.</p><button class="btn rd" onclick="del('${id}')">Delete entry</button> <button class="btn gh" onclick="closeM()">Cancel</button>`)}
async function del(id){const e=S.entries.find(x=>x.id===id);closeM();
  if(!await db(sb.from('entries').delete().eq('id',id)))return;
  S.entries=S.entries.filter(x=>x.id!==id);await log('Deleted '+e.date,'');toast('Entry deleted');render()}
function repV(){const l=list(),[a,b]=range(),gs=[...new Set(S.params.filter(p=>p.on).map(p=>p.g))];return`<h1>Reports</h1><div class="mut">${a} to ${b}</div>${ctrl()}<div class="card tw"><button class="btn or" style="margin-bottom:12px" onclick="xl()">Download Excel</button><table><tr><th>Parameter</th><th>Total</th><th>Daily average</th></tr>${gs.map(g=>`<tr><th colspan="3" style="color:var(--or)">${g}</th></tr>`+S.params.filter(p=>p.on&&p.g===g).map(p=>{const t=sum(l,p.k),f=p.t==='a'?inr:x=>Math.round(x*10)/10;return`<tr><td>${p.n}</td><td>${p.t==='a'?inr(t):t}</td><td>${l.length?f(t/l.length):0}</td></tr>`}).join('')).join('')}</table></div>`}
function parV(){const gs=[...new Set(S.params.map(p=>p.g))];return`<h1>Parameters</h1><div class="grid g2" style="margin-top:14px"><div class="card tw"><table><tr><th>Name</th><th>Group</th><th>Type</th><th>Entered by</th><th></th></tr>${S.params.map((p,i)=>`<tr><td>${p.n}</td><td>${p.g}</td><td>${p.t==='a'?'Amount (₹)':'Count'}</td><td>${p.by==='mgr'?'Manager':'Reception'}</td><td><button class="btn sm ${p.on?'gh':'or'}" onclick="togP(${i})">${p.on?'Disable':'Enable'}</button></td></tr>`).join('')}</table></div><div class="card"><h3>Add new parameter</h3><label>Name<input id="pn"></label><br><label>Group<select id="pg">${gs.map(g=>`<option>${g}</option>`).join('')}</select></label><br><label>Type<select id="pt"><option value="c">Count</option><option value="a">Amount (₹)</option></select></label><br><label>Who enters it?<select id="pb"><option value="rec">Reception (daily entry)</option><option value="mgr">Manager (during review)</option></select></label><div class="err" id="err"></div><button class="btn or" onclick="addP()">Add parameter</button><p class="mut">It appears on the entry form, dashboard and reports from the next entry.</p></div></div>`}
async function addP(){const n=clean($('#pn').value.trim());if(!n){err('Enter a name.');return}
  const row={k:'p'+Date.now(),n,g:$('#pg').value,t:$('#pt').value,by:$('#pb').value,on:true};
  if(!await db(sb.from('params').insert(row)))return;
  S.params.push(row);await log('Added parameter',n);toast('Parameter added');render()}
async function togP(i){const p=S.params[i],on=!p.on;if(!await db(sb.from('params').update({on}).eq('k',p.k)))return;
  p.on=on;await log((on?'Enabled ':'Disabled ')+'parameter',p.n);render()}
function usrV(){return`<h1>Users</h1><div class="card tw" style="margin-top:14px"><table><tr><th>Role</th><th>Name</th></tr>${S.users.map((u,i)=>`<tr><td>${RN[u.role]}</td><td><input id="un${i}" value="${u.name}"></td></tr>`).join('')}</table><div class="err" id="err"></div><button class="btn or" onclick="saveU()">Save users</button><p class="mut">Logins and passwords are managed in the Supabase dashboard.</p></div>`}
async function saveU(){const names=S.users.map((u,i)=>clean($('#un'+i).value.trim()));
  if(names.some(n=>!n)){err('Every user needs a name.');return}
  for(const[i,u]of S.users.entries()){if(!await db(sb.from('profiles').update({name:names[i]}).eq('id',u.id)))return;u.name=names[i]}
  await log('Updated users','Names changed');toast('Users saved');render()}
function audV(){return`<h1>Audit log</h1><div class="card tw" style="margin-top:14px">${S.audit.length?`<table><tr><th>Time</th><th>User</th><th>Action</th><th>Details</th></tr>${S.audit.map(a=>`<tr><td>${a.t}</td><td>${a.u}</td><td>${a.a}</td><td style="white-space:normal">${a.d}</td></tr>`).join('')}</table>`:'<p class="mut">No changes yet. Every entry, edit, approval and deletion appears here.</p>'}</div>`}
function incDef(){const sl=(b,l)=>[[0,b+l],[20000,b+l+1],[40000,b+l+2]].map(([from,pct])=>({from,pct})),o={};[1,2,3].forEach(l=>o[l]={labour:sl(4,l),parts:sl(1,l),free:sl(2,l)});return o}
let incMonth=TODAY.slice(0,7),sel={l:1,c:'labour'};const CAT={labour:'Labour',parts:'Parts',free:'Free service'};
const rate=(l,c,a)=>{const s=((S.slabs[l]||{})[c]||[]).filter(x=>a>=x.from).sort((x,y)=>y.from-x.from)[0];return s?s.pct:0};
const incOf=(m,v)=>['labour','parts','free'].map(c=>Math.round((+v[c]||0)*rate(m.level,c,+v[c]||0)/100));
function incRows(){const I=S.inc[incMonth]||{};return[['Mechanic','Level','Labour (₹)','Parts (₹)','Free service (₹)','Incentive (₹)'],...S.mech.map(m=>{const v=I[m.id]||{};return[m.name,'Level '+m.level,+v.labour||0,+v.parts||0,+v.free||0,incOf(m,v).reduce((a,b)=>a+b,0)]})]}
function incV(){const I=S.inc[incMonth]||{};let tot=0;const rows=S.mech.map(m=>{const v=I[m.id]||{},c=incOf(m,v),t=c[0]+c[1]+c[2];tot+=t;return`<tr><td>${m.name}</td><td>Level ${m.level}</td>${['labour','parts','free'].map((k,i)=>`<td><input type="number" min="0" id="i${k[0]}_${m.id}" value="${v[k]||''}" style="width:120px"><div class="mut">${rate(m.level,k,+v[k]||0)}% = ${inr(c[i])}</div></td>`).join('')}<td><b>${inr(t)}</b></td></tr>`}).join('');
return`<h1>Mechanic incentive</h1><div class="mut">Visible to Manager and MD only.</div><div class="ctl"><input type="month" value="${incMonth}" onchange="incMonth=this.value||incMonth;render()"></div><div class="card tw"><table><tr><th>Mechanic</th><th>Level</th><th>Labour (₹)</th><th>Parts (₹)</th><th>Free service (₹)</th><th>Incentive</th></tr>${rows||'<tr><td colspan="6">No mechanics yet. The MD adds them in Incentive Setup.</td></tr>'}<tr><th colspan="5">Total incentive</th><th>${inr(tot)}</th></tr></table><button class="btn or" style="margin-top:12px" onclick="saveInc()">Save and calculate</button></div>`}
async function saveInc(){const data={};S.mech.forEach(m=>{data[m.id]={labour:+$('#il_'+m.id).value||0,parts:+$('#ip_'+m.id).value||0,free:+$('#if_'+m.id).value||0}});
  if(!await db(sb.from('incentives').upsert({month:incMonth,data})))return;
  S.inc[incMonth]=data;await log('Incentive saved',incMonth);toast('Incentive calculated');render()}
function setV(){const sl=(S.slabs[sel.l]||{})[sel.c]||[];
return`<h1>Incentive setup</h1><div class="grid g2" style="margin-top:14px"><div class="card tw"><h3>Mechanics and levels</h3><table><tr><th>Name</th><th>Level</th><th></th></tr>${S.mech.map((m,i)=>`<tr><td><input value="${m.name}" onchange="mSet(${i},'name',this.value)"></td><td><select onchange="mSet(${i},'level',+this.value)">${[1,2,3].map(l=>`<option ${m.level===l?'selected':''}>${l}</option>`).join('')}</select></td><td><button class="btn sm rd" onclick="mDel(${i})">Remove</button></td></tr>`).join('')}</table><h4>Add mechanic</h4><div class="ctl"><input id="mn" placeholder="Mechanic name"><select id="ml"><option>1</option><option>2</option><option>3</option></select><button class="btn or" onclick="mAdd()">Add</button></div></div>
<div class="card tw"><h3>Incentive slabs</h3><div class="ctl"><select onchange="sel.l=+this.value;render()">${[1,2,3].map(l=>`<option value="${l}" ${sel.l===l?'selected':''}>Level ${l}</option>`).join('')}</select><select onchange="sel.c=this.value;render()">${Object.entries(CAT).map(([k,n])=>`<option value="${k}" ${sel.c===k?'selected':''}>${n}</option>`).join('')}</select></div><p class="mut">When a mechanic’s monthly ${CAT[sel.c]} amount reaches “From”, that percentage applies to the whole amount.</p><table><tr><th>From (₹)</th><th>Incentive %</th><th></th></tr>${sl.map((s,i)=>`<tr><td><input type="number" id="sf${i}" value="${s.from}"></td><td><input type="number" step="0.1" id="sp${i}" value="${s.pct}"></td><td><button class="btn sm rd" onclick="sDel(${i})">Remove</button></td></tr>`).join('')}</table><div class="ctl"><button class="btn gh" onclick="sAdd()">Add slab</button><button class="btn or" onclick="sSave()">Save slabs</button></div></div></div>`}
async function mSet(i,f,v){const m=S.mech[i],n={...m,[f]:clean(v)};if(!await db(sb.from('mechanics').update(n).eq('id',m.id)))return;S.mech[i]=n;log('Mechanic updated',n.name+', Level '+n.level)}
async function mDel(i){const m=S.mech[i];if(!await db(sb.from('mechanics').delete().eq('id',m.id)))return;S.mech.splice(i,1);await log('Mechanic removed',m.name);render()}
async function mAdd(){const n=clean($('#mn').value.trim());if(!n){toast('Enter a mechanic name.');return}
  const row={id:'m'+Date.now(),name:n,level:+$('#ml').value};if(!await db(sb.from('mechanics').insert(row)))return;
  S.mech.push(row);await log('Mechanic added',n);render()}
function sRead(){S.slabs[sel.l][sel.c].forEach((s,i)=>{s.from=+$('#sf'+i).value||0;s.pct=+$('#sp'+i).value||0})}
function sAdd(){sRead();const a=S.slabs[sel.l][sel.c],t=a[a.length-1]||{from:0,pct:0};a.push({from:t.from+20000,pct:t.pct+1});render()}
const sDel=i=>{sRead();S.slabs[sel.l][sel.c].splice(i,1);render()};
async function sSave(){sRead();S.slabs[sel.l][sel.c].sort((a,b)=>a.from-b.from);
  if(!await db(sb.from('settings').upsert({key:'slabs',val:S.slabs})))return;
  await log('Slabs changed','Level '+sel.l+', '+CAT[sel.c]);toast('Slabs saved');render()}
async function xl(){try{const l=list(),[a,b]=range(),P=S.params.filter(p=>p.on),s1=[['Besty Motors report',a+' to '+b],['Parameter','Total','Daily average']];
P.forEach(p=>{const t=sum(l,p.k);s1.push([p.n,t,l.length?Math.round(t/l.length*10)/10:0])});
const s2=[['Date','Status',...P.map(p=>p.n)],...l.map(e=>[e.date,ST[e.status],...P.map(p=>+e.v[p.k]||0)])],wb=XLSX.utils.book_new(),A=XLSX.utils.aoa_to_sheet;
XLSX.utils.book_append_sheet(wb,A(s1),'Summary');XLSX.utils.book_append_sheet(wb,A(s2),'Daily data');XLSX.utils.book_append_sheet(wb,A(incRows()),'Incentive '+incMonth);
XLSX.writeFile(wb,'besty-report-'+a+'.xlsx');toast('Report saved')}catch(e){toast('Could not create the Excel file.')}}
start();
