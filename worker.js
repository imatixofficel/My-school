// Cloudflare Worker: licenses + users. Bindings: KV "DB". Secrets: ADMIN_PASSWORD, TOKEN_SECRET
const H={'content-type':'application/json','cache-control':'no-store','access-control-allow-origin':'*','access-control-allow-headers':'content-type,authorization'};
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:H});
const enc=new TextEncoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const sha=async t=>hex(await crypto.subtle.digest('SHA-256',enc.encode(t)));
const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function rid(n){let o='';while(o.length<n){for(const x of crypto.getRandomValues(new Uint8Array(n*2))){if(x<248&&o.length<n)o+=A[x%31]}}return o}
const fmt=k=>k.match(/.{1,4}/g).join('-');
const norm=k=>String(k||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
async function sign(env,p){const k=await crypto.subtle.importKey('raw',enc.encode(env.TOKEN_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);const b=btoa(JSON.stringify(p));return b+'.'+hex(await crypto.subtle.sign('HMAC',k,enc.encode(b)))}
async function verify(env,t){try{const[b,s]=(t||'').split('.');const p=JSON.parse(atob(b));if((await sign(env,p)).split('.')[1]!==s)return null;return p.exp>Date.now()?p:null}catch{return null}}
async function limited(env,ip,tag,max){return +(await env.DB.get('RL:'+tag+':'+ip)||0)>=max}
async function bump(env,ip,tag){const k='RL:'+tag+':'+ip;await env.DB.put(k,String(+(await env.DB.get(k)||0)+1),{expirationTtl:900})}
const PAGE=`<!doctype html><html lang=fa dir=rtl><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name=robots content=noindex><title>Matixo | لایسنس</title>
<link href="https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css" rel=stylesheet>
<style>*{box-sizing:border-box;margin:0}body{--bg:#15171c;--cd:#1f222a;--bd:#2c303b;--tx:#eef2fb;--mu:#8e98ad;--ac:#2f7bff;font-family:Vazirmatn,Tahoma,sans-serif;background:radial-gradient(900px 500px at 50% -10%,#0a4fb8 0,#15171c 60%) fixed #15171c;color:var(--tx);min-height:100dvh;padding:14px}
body.light{--bg:#eef3fb;--cd:#fff;--bd:#d8e4f7;--tx:#14213d;--mu:#52658a;background:#eef3fb}
main{max-width:560px;margin:auto;display:grid;gap:12px}.top{display:flex;justify-content:space-between;align-items:center}h1{font-size:1.5rem;color:#5b9bff}
.card{background:var(--cd);border:1px solid var(--bd);border-radius:24px;padding:16px;display:grid;gap:8px;box-shadow:0 10px 30px #0004}
input,button{font:inherit;border-radius:16px;border:1px solid var(--bd);padding:11px 14px;background:transparent;color:var(--tx);width:100%}input:focus{outline:none;border-color:var(--ac);box-shadow:0 0 0 4px #2f7bff40}
button{cursor:pointer;width:auto}button.p{background:linear-gradient(135deg,#2f7bff,#1559d6);border-color:transparent;color:#fff;font-weight:700;width:100%}button:hover{border-color:var(--ac)}
.row{display:grid;grid-template-columns:1fr 1fr;gap:8px}.key{direction:ltr;font-family:ui-monospace,monospace;font-size:1.05rem;letter-spacing:1px;background:#2f7bff1a;border:1px dashed var(--ac);border-radius:14px;padding:10px;text-align:center;user-select:all;word-break:break-all}
.qr{width:180px;margin:auto;background:#fff;padding:8px;border-radius:14px}.qr svg{width:100%;height:auto;display:block}.row3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.st{background:var(--cd);border:1px solid var(--bd);border-radius:20px;padding:12px;text-align:center}.st b{display:block;font-size:1.6rem;color:#5b9bff}.mu{color:var(--mu);font-size:.85rem}.bar{display:flex;gap:6px;flex-wrap:wrap}.bad{color:#ff6b6b}</style>
<script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js"></script>
<main><div class=top><h1>Matixo</h1><button onclick="document.body.classList.toggle('light')">🌓</button></div>
<div class=card id=lg><input id=pw type=password placeholder="رمز مدیر" autocomplete=current-password><button class=p onclick=go()>ورود</button></div>
<div id=app hidden style="display:grid;gap:12px"><div class=card><input id=o placeholder="نام صاحب لایسنس" maxlength=60><div class=row><input id=d type=number min=1 placeholder="مدت (روز)"><input id=u type=number min=1 placeholder="حداکثر کاربر"></div><input id=r type=number min=1 placeholder="حداکثر کلاس هم‌زمان"><button class=p onclick=mk()>ساخت لایسنس</button><div id=nw hidden></div></div><div class=row3 id=st></div><div id=ls></div></div></main>
<script>let T='';const $=i=>document.getElementById(i);
const api=(p,b)=>fetch(p,{method:'POST',headers:{authorization:T},body:JSON.stringify(b||{})}).then(r=>r.json());
function cp(t,b){navigator.clipboard.writeText(t).then(()=>{const o=b.textContent;b.textContent='کپی شد ✓';setTimeout(()=>b.textContent=o,1200)})}
function QR(t){const d=E('div','qr');try{const q=qrcode(0,'M');q.addData(t);q.make();d.innerHTML=q.createSvgTag(4,0)}catch(e){d.textContent=t}return d}
function E(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
async function go(){const r=await api('/api/admin/login',{password:$('pw').value});if(!r.token)return alert(r.error==='limit'?'تلاش زیاد؛ ۱۵ دقیقه صبر کنید':'رمز اشتباه');T=r.token;$('lg').hidden=true;$('app').hidden=false;ld()}
async function mk(){const r=await api('/api/admin/create',{owner:$('o').value,days:+$('d').value||30,maxUsers:+$('u').value||30,maxRooms:+$('r').value||1});if(!r.key)return;const n=$('nw');n.hidden=false;n.replaceChildren(E('div','mu','لایسنس جدید (کپی کن و بده):'),E('div','key',r.key),QR(r.key));const b=E('button','p','کپی لایسنس');b.onclick=()=>cp(r.key,b);n.append(b);ld()}
async function ld(){const r=await api('/api/admin/list');const L=$('ls');L.replaceChildren();const ok=r.items.filter(x=>!x.revoked&&x.exp>Date.now()).length;$('st').replaceChildren(...[['کل لایسنس‌ها',r.items.length],['فعال',ok],['تمام‌شده/غیرفعال',r.items.length-ok]].map(([t,n])=>{const d=E('div','st');d.append(E('b','',String(n)),E('span','mu',t));return d}));for(const x of r.items){const c=E('div','card'),d=Math.max(0,Math.ceil((x.exp-Date.now())/864e5));c.append(E('b','',x.owner||'—'),E('div','key',x.key),QR(x.key));c.append(E('div','mu',d+' روز مانده | سقف کاربر '+x.maxUsers+' | کلاس '+x.maxRooms));if(x.revoked)c.append(E('div','bad','غیرفعال'));const bar=E('div','bar');for(const[t,f]of[['کپی',b=>cp(x.key,b)],[x.revoked?'فعال‌سازی':'غیرفعال',()=>ac(x.key,'revoke')],['تمدید ۳۰ روز',()=>ac(x.key,'extend')]]){const b=E('button','',t);b.onclick=()=>f(b);bar.append(b)}c.append(bar);L.append(c)}}
async function ac(k,a){await api('/api/admin/'+a,{key:k});ld()}</script>`;
export default{async fetch(req,env){
 if(req.method==='OPTIONS')return J({});
 const u=new URL(req.url),p=u.pathname,ip=req.headers.get('cf-connecting-ip')||'x';
 if(p==='/matixo')return new Response(PAGE,{headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store','x-frame-options':'DENY','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none';style-src 'unsafe-inline' https://cdn.jsdelivr.net;font-src https://cdn.jsdelivr.net;script-src 'unsafe-inline' https://cdn.jsdelivr.net;connect-src 'self';frame-ancestors 'none'"}});
 if(req.method!=='POST')return J({error:'not found'},404);
 const b=await req.json().catch(()=>({}));
 if(p==='/api/admin/login'){
  if(await limited(env,ip,'a',5))return J({error:'limit'},429);
  if(!env.ADMIN_PASSWORD||await sha(String(b.password||''))!==await sha(env.ADMIN_PASSWORD)){await bump(env,ip,'a');return J({error:'bad'},401)}
  return J({token:await sign(env,{r:'admin',exp:Date.now()+36e5*3})})}
 if(p.startsWith('/api/admin/')){const a=await verify(env,req.headers.get('authorization'));if(!a||a.r!=='admin')return J({error:'auth'},401);
  if(p.endsWith('/create')){const k=rid(16);const L={key:k,owner:String(b.owner||'').slice(0,60),exp:Date.now()+Math.min(b.days||30,3650)*864e5,maxUsers:Math.min(b.maxUsers||30,5000),maxRooms:Math.min(b.maxRooms||1,100),revoked:false,users:{}};await env.DB.put('L:'+k,JSON.stringify(L));return J({key:fmt(k)})}
  if(p.endsWith('/list')){const l=await env.DB.list({prefix:'L:'});const items=[];for(const x of l.keys){const L=JSON.parse(await env.DB.get(x.name));items.push({...L,key:fmt(L.key),users:Object.keys(L.users).length})}items.sort((a,b)=>b.exp-a.exp);return J({items})}
  const raw=await env.DB.get('L:'+norm(b.key));if(!raw)return J({error:'nf'},404);const L=JSON.parse(raw);
  if(p.endsWith('/revoke'))L.revoked=!L.revoked;
  if(p.endsWith('/extend'))L.exp=Math.max(L.exp,Date.now())+30*864e5;
  await env.DB.put('L:'+L.key,JSON.stringify(L));return J({ok:1})}
 const act=L=>!L.revoked&&L.exp>Date.now();
 const getC=async id=>{const r=await env.DB.get('C:'+String(id||'').slice(0,80));return r?JSON.parse(r):null};
 const getL=async k=>{const r=await env.DB.get('L:'+k);return r?JSON.parse(r):null};
 if(p==='/api/class/register'){
  if(await limited(env,ip,'u',40))return J({error:'limit'},429);
  const L=await getL(norm(b.key));if(!L){await bump(env,ip,'u');return J({error:'bad'},401)}
  if(!act(L))return J({error:'expired'},403);
  const cid=String(b.classId||'').slice(0,80);if(!cid)return J({error:'bad'},400);
  const old=await getC(cid);if(old&&old.key!==L.key)return J({error:'taken'},409);
  const list=(b.users||[]).slice(0,L.maxUsers),salt=old?.salt||rid(8),users={};
  for(const x of list)users[await sha(salt+String(x.pass))]=String(x.name||'').slice(0,60);
  let sh=old?.short;if(!sh){sh=rid(5);await env.DB.put('S:'+sh,cid)}
  await env.DB.put('C:'+cid,JSON.stringify({key:L.key,salt,open:!list.length,users,short:sh,title:String(b.title||'').slice(0,40)}));return J({ok:1,count:list.length,short:sh})}
 if(p==='/api/class/resolve'){if(await limited(env,ip,'j',60))return J({error:'limit'},429);const cid=await env.DB.get('S:'+String(b.s||'').toUpperCase().slice(0,8));const C=cid&&await getC(cid);if(!C)return J({error:'bad'},404);return J({classId:cid,title:C.title||''})}
 if(p==='/api/class/info'){const C=await getC(b.classId);if(!C)return J({ok:1,open:false});const L=await getL(C.key);return J({ok:1,open:C.open,expired:!L||!act(L)})}
 if(p==='/api/class/join'){
  if(await limited(env,ip,'j',60))return J({error:'limit'},429);
  const C=await getC(b.classId);if(!C)return J({error:'notstarted'},404);
  const L=await getL(C.key);if(!L||!act(L))return J({error:'expired'},403);
  let name='';if(!C.open){const h=await sha(C.salt+String(b.pass||''));if(!(h in C.users)){await bump(env,ip,'j');return J({error:'bad'},401)}name=C.users[h]}
  return J({token:await sign(env,{r:'user',c:String(b.classId).slice(0,80),exp:Math.min(L.exp,Date.now()+864e5)}),name,open:C.open})}
 if(p==='/api/verify'){const t=await verify(env,b.token);if(!t||t.r!=='user'||t.c!==String(b.classId||'').slice(0,80))return J({ok:0});const C=await getC(t.c),L=C&&await getL(C.key);return J({ok:!!L&&act(L)})}
 return J({error:'not found'},404)}}
