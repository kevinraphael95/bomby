const $=id=>document.getElementById(id), W=13, H=11, T=40, PREFIX='boumk95-';
const COLORS=['#ff5d5d','#4dc3ff','#6ee06e','#d58bff'], SPAWN=[[1,1],[11,9],[11,1],[1,9]], DIRS=[[0,0],[0,-1],[0,1],[-1,0],[1,0]];
let peer, host=false, hostConn, code='', myId=0, players=[], S=null;
const HEROS=['fox','frog','panda','octopus','cat','dog','koala','tiger'];
const NOMS=['Renard','Grenouille','Panda','Pieuvre','Chat','Chien','Koala','Tigre'];
const load=k=>{try{return localStorage.getItem('boum_'+k)}catch{return null}};
const save=(k,v)=>{try{localStorage.setItem('boum_'+k,v)}catch{}};
let hero=Number(load('hero'))||0;if(!HEROS[hero])hero=0;
const libre=()=>{const l=HEROS.map((_,i)=>i).filter(i=>!players.some(q=>q.hero===i));return l[Math.random()*l.length|0]};
const pris=n=>players.some(q=>q.name.toLowerCase()===n.toLowerCase());
let liste=[], vu=0;
const msg=t=>$('msg').textContent=t;
const name=()=>$('pseudo').value.trim().slice(0,12)||'Anonyme';

function enter(){
  save('pseudo',$('pseudo').value);document.body.classList.add('salon');$('code-salle').textContent=code;
  $('menu').hidden=true;$('room').hidden=false;$('game').hidden=false;$('pad').hidden=false;
  document.activeElement.blur();
}

/* ---------- HÔTE ---------- */
function create(){
  code=Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random()*24|0]).join('');
  msg('Création de la salle…');
  peer=new Peer(PREFIX+code);
  peer.on('open',()=>{host=true;players=[newPlayer(0,name(),null,Math.random()*HEROS.length|0)];enter();$('start').hidden=false;msg('Salle '+code+' : envoie le code à tes potes.');newMap(false);lobby();setInterval(tick,1000/30)});
  peer.on('connection',c=>{
    let p;
    c.on('data',d=>{
      if(!p&&d.t==='hello'){
        const id=[1,2,3].find(i=>!players.some(q=>q.id===i));
        if(id===undefined){c.send({t:'bye',why:'Salle pleine.'});return}
        const pseudo=String(d.name).trim().slice(0,12)||'Anonyme';
        if(pris(pseudo)){c.send({t:'refus',why:'Le pseudo « '+pseudo+' » est déjà pris, choisis-en un autre.'});return}
        p=newPlayer(id,pseudo,c,libre());players.push(p);if(!S.play){const [x,y]=SPAWN[id];Object.assign(p,{x,y,tx:x,ty:y,alive:true})}c.send({t:'welcome',id});lobby();
      }else if(p&&d.t==='skin'){skin(p,d.hero);
      }else if(p&&d.t==='input'){
        if([0,1,2,3,4].includes(d.dir))p.dir=d.dir;
        if(d.bomb)p.wantBomb=true;
      }
    });
    c.on('close',()=>{if(p){if(players.includes(p))msg(p.name+' a quitté la partie.');players=players.filter(q=>q!==p);lobby()}});
  });
  peer.on('error',e=>msg('Erreur réseau : '+e.type+'. Recharge la page.'));
}
function skin(p,i){
  if(S.play||!Number.isInteger(i)||!HEROS[i]||players.some(q=>q.hero===i))return;
  p.hero=i;lobby();
}
function newPlayer(id,n,conn,hero){return{id,hero,name:n,conn,wins:0,alive:false,x:0,y:0,tx:0,ty:0,dir:0,max:1,range:1}}
const send=d=>players.forEach(p=>p.conn&&p.conn.open&&p.conn.send(d));
function lobby(){
  const list=players.map(({id,name,wins,hero})=>({id,name,wins,hero}));
  send({t:'lobby',list});showPlayers(list);
}
function newMap(play){
  const grid=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const wall=!x||!y||x===W-1||y===H-1||(x%2===0&&y%2===0);
    const safe=SPAWN.some(([a,b])=>Math.abs(a-x)+Math.abs(b-y)<3);
    if(play)grid.push(wall?1:!safe&&Math.random()<.7?2:0);
    else grid.push(!x||!y||x===W-1||y===H-1?1:x===6&&y===5?5:0);
  }
  S={grid,bombs:[],flames:[],play,text:'',n:players.length};
  players.forEach(p=>{const [x,y]=SPAWN[p.id];Object.assign(p,{x,y,tx:x,ty:y,alive:true,dir:p.dir,max:1,range:1,wantBomb:false})});
}
const cell=(x,y)=>S.grid[y*W+x];
const bombAt=(x,y)=>S.bombs.find(b=>b.x===x&&b.y===y);
function explode(b){
  S.bombs=S.bombs.filter(o=>o!==b);
  S.flames.push({x:b.x,y:b.y,t:.5});
  for(const [dx,dy] of DIRS.slice(1))for(let i=1;i<=b.range;i++){
    const x=b.x+dx*i,y=b.y+dy*i,c=cell(x,y);
    if(c===1)break;
    S.flames.push({x,y,t:.5});
    if(c===2){const r=Math.random();S.grid[y*W+x]=r<.15?3:r<.3?4:0;break}
    if(c>2)S.grid[y*W+x]=0;
    const other=bombAt(x,y);if(other)other.t=0;
  }
}
function tick(){
  const dt=1/30;
  {
    for(const p of players){
      if(!p.alive)continue;
      if(p.x===p.tx&&p.y===p.ty&&p.dir){
        const x=p.tx+DIRS[p.dir][0],y=p.ty+DIRS[p.dir][1],c=cell(x,y);
        if(c!==1&&c!==2&&!bombAt(x,y)){p.tx=x;p.ty=y}
      }
      const step=4*dt, move=(a,b)=>Math.abs(b-a)<=step?b:a+Math.sign(b-a)*step;
      p.x=move(p.x,p.tx);p.y=move(p.y,p.ty);
      const x=Math.round(p.x),y=Math.round(p.y),c=cell(x,y);
      if(c===3){p.max++;S.grid[y*W+x]=0}
      if(c===4){p.range++;S.grid[y*W+x]=0}
      if(S.play&&p.wantBomb&&!bombAt(x,y)&&S.bombs.filter(b=>b.owner===p.id).length<p.max)S.bombs.push({x,y,t:2.5,range:p.range,owner:p.id});
      p.wantBomb=false;
    }
  }
  if(S.play){
    S.bombs.forEach(b=>b.t-=dt);
    let b;while((b=S.bombs.find(o=>o.t<=0)))explode(b);
    S.flames=S.flames.filter(f=>(f.t-=dt)>0);
    players.forEach(p=>{if(p.alive&&S.flames.some(f=>f.x===Math.round(p.x)&&f.y===Math.round(p.y)))p.alive=false});
    const alive=players.filter(p=>p.alive);
    if(alive.length<=(S.n>1?1:0)){
      S.play=false;S.text=alive[0]?alive[0].name+' gagne !':'Égalité !';
      if(alive[0])alive[0].wins++;
      lobby();setTimeout(()=>{newMap(false);$('start').hidden=false},3000);
    }
  }
  const state={...S,p:players.map(({id,name,x,y,alive,hero})=>({id,name,x,y,alive,hero}))};
  send({t:'state',state});draw(state);
}

/* ---------- INVITÉ ---------- */
function join(){
  code=$('code').value.trim().toUpperCase();
  if(code.length!==5)return msg('Le code fait 5 lettres.');
  msg('Connexion…');
  if(peer)peer.destroy();
  peer=new Peer();
  peer.on('open',()=>{
    hostConn=peer.connect(PREFIX+code);
    hostConn.on('open',()=>hostConn.send({t:'hello',name:name(),hero}));
    hostConn.on('data',d=>{
      if(d.t==='welcome'){myId=d.id;enter();msg('Salle '+code+' : attends le lancement.')}
      if(d.t==='lobby')showPlayers(d.list);
      if(d.t==='state'){vu=Date.now();draw(d.state)}
      if(d.t==='bye')fin(d.why);
      if(d.t==='refus'){msg(d.why);hostConn.off('close');hostConn.close();$('pseudo').focus()}
    });
    hostConn.on('close',()=>fin('Le maître de jeu a quitté la partie.'));
  });
  peer.on('error',e=>msg(e.type==='peer-unavailable'?'Aucune salle avec ce code.':'Erreur réseau : '+e.type));
}

let fini=false, devant=false;
function fin(texte){
  if(fini)return;fini=true;
  $('fin-texte').textContent=texte;$('fin').hidden=false;
  for(const i of ['menu','room','vestiaire','habits','players','game','pad','msg'])$(i).hidden=true;
  peer.destroy();
}
setInterval(()=>{if(!host&&vu&&Date.now()-vu>6000)fin('Le maître de jeu a quitté la partie.')},1000);
addEventListener('pagehide',()=>{if(host)send({t:'bye',why:'Le maître de jeu a quitté la partie.'})});
$('retour').onclick=()=>location.href=location.pathname;

/* ---------- AFFICHAGE ---------- */
function showPlayers(list){
  liste=list;
  [...$('heros').children].forEach((b,i)=>{
    const q=list.find(p=>p.hero===i);
    b.setAttribute('aria-pressed',!!q&&q.id===myId);
    b.disabled=!!q&&q.id!==myId;
  });
  $('players').replaceChildren(...list.map(p=>{
    const li=document.createElement('li');
    li.style.borderColor=COLORS[p.id];
    const av=new Image();av.src='assets/'+HEROS[p.hero]+'.svg';av.alt=NOMS[p.hero];
    li.append(av,p.name+(p.id===myId?' (toi)':'')+' 🏆 '+p.wins);
    if(host&&p.id){
      const k=document.createElement('button');k.textContent='✕';k.title='Virer';
      k.onclick=()=>{const q=players.find(o=>o.id===p.id);if(!q)return;q.conn.send({t:'bye',why:'Le maître de session t’a viré.'});players=players.filter(o=>o!==q);lobby();setTimeout(()=>q.conn.close(),300)};
      li.append(k);
    }
    return li;
  }));
}
const g=$('game').getContext('2d');g.scale(2,2);
const IMG={};for(const n of [...HEROS,'bomb','fire','boom']){IMG[n]=new Image();IMG[n].src='assets/'+n+'.svg'}
const img=(n,x,y,s)=>{if(IMG[n].naturalWidth)g.drawImage(IMG[n],x-s/2,y-s/2,s,s)};
function box(x,y,w,h,fill,r=6){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();g.lineWidth=2.5;g.strokeStyle='#1b1230';g.stroke()}
function label(t,x,y,size){g.font=size+'px Titre,system-ui';g.lineJoin='round';g.lineWidth=4;g.strokeStyle='#1b1230';g.strokeText(t,x,y);g.fillStyle='#fff';g.fillText(t,x,y)}
function draw(s){
  if(fini)return;
  $('habits').hidden=s.play;
  if(s.play)$('vestiaire').hidden=true;
  const moi=s.p.find(p=>p.id===myId), ici=!s.play&&!!moi&&Math.round(moi.x)===6&&Math.round(moi.y)===5;
  if(ici&&!devant)$('vestiaire').hidden=false;
  devant=ici;
  const now=Date.now()/1000;
  g.textAlign='center';g.textBaseline='middle';
  s.grid.forEach((c,i)=>{
    const cx=i%W,cy=i/W|0,x=cx*T,y=cy*T;
    g.fillStyle=(cx+cy)%2?'#8fd45a':'#9ee065';g.fillRect(x,y,T,T);
    if(c===1){box(x+1,y+1,T-2,T-2,'#6c6f93');box(x+4,y+4,T-8,T-13,'#9a9ec4',4)}
    if(c===2){box(x+2,y+2,T-4,T-4,'#d9903f');g.beginPath();g.moveTo(x+7,y+7);g.lineTo(x+33,y+33);g.moveTo(x+33,y+7);g.lineTo(x+7,y+33);g.lineWidth=4;g.strokeStyle='#9a5a24';g.stroke()}
    if(c===5){box(x+2,y+2,T-4,T-4,'#4dc3ff',10);g.font='24px system-ui';g.fillText('👕',x+20,y+22)}
    if(c===3||c===4){box(x+5,y+5,T-10,T-10,'#ffd23f',10);img(c===3?'bomb':'fire',x+20,y+20,30)}
  });
  s.bombs.forEach(b=>img('bomb',b.x*T+20,b.y*T+20,38+Math.sin(now*12)*4));
  s.flames.forEach(f=>{box(f.x*T+4,f.y*T+4,T-8,T-8,'#ffb02e',14);img('boom',f.x*T+20,f.y*T+20,44)});
  for(const p of s.p){
    if(!p.alive)continue;
    const x=p.x*T+20,y=p.y*T+20;
    g.beginPath();g.ellipse(x,y+14,15,7,0,0,7);g.fillStyle=COLORS[p.id];g.fill();g.lineWidth=2;g.strokeStyle='#1b1230';g.stroke();
    img(HEROS[p.hero],x,y-3+Math.sin(now*8+p.id)*1.5,46);
    label(p.name,x,y<50?y+27:y-28,13);
  }
  if(s.text){box(20,185,480,70,'#5b3fa0',16);label(s.text,260,222,26)}
}

/* ---------- COMMANDES ---------- */
const KEYS={ArrowUp:1,KeyW:1,ArrowDown:2,KeyS:2,ArrowLeft:3,KeyA:3,ArrowRight:4,KeyD:4};
let held=[];
function input(bomb){
  const dir=held[held.length-1]||0;
  if(host){players[0].dir=dir;if(bomb)players[0].wantBomb=true}
  else if(hostConn&&hostConn.open)hostConn.send({t:'input',dir,bomb});
}
const press=d=>{held=held.filter(x=>x!==d).concat(d);input()}, release=d=>{held=held.filter(x=>x!==d);input()};
addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||(!KEYS[e.code]&&e.code!=='Space'))return;
  e.preventDefault();if(e.repeat)return;
  e.code==='Space'?input(true):press(KEYS[e.code]);
});
addEventListener('keyup',e=>{if(KEYS[e.code])release(KEYS[e.code])});
addEventListener('blur',()=>{held=[];input()});
document.querySelectorAll('#pad button').forEach(b=>{
  const d=+b.dataset.d;
  b.onpointerdown=()=>d?press(d):input(true);
  b.onpointerup=b.onpointerleave=b.onpointercancel=()=>{if(d)release(d)};
});
$('create').onclick=()=>{$('create').disabled=true;create()};
$('join').onclick=join;
$('start').onclick=()=>{$('start').hidden=true;$('start').blur();newMap(true);lobby()};
$('copy').onclick=()=>navigator.clipboard.writeText(code).then(()=>msg('Code copié : '+code),()=>msg('Code : '+code));
$('code').value=new URLSearchParams(location.search).get('salle')||'';

/* ---------- MENU ---------- */
$('heros').replaceChildren(...HEROS.map((h,i)=>{
  const b=document.createElement('button'),av=new Image();
  b.className='hero';b.title=NOMS[i];av.src='assets/'+h+'.svg';av.alt=NOMS[i];
  b.append(av);
  b.onclick=()=>{
    $('vestiaire').hidden=true;b.blur();hero=i;save('hero',i);
    if(host)skin(players[0],i);else if(hostConn&&hostConn.open)hostConn.send({t:'skin',hero:i});
  };
  return b;
}));
$('pseudo').value=load('pseudo')||'';
$('habits').onclick=()=>{$('vestiaire').hidden=!$('vestiaire').hidden;$('habits').blur()};
$('fermer').onclick=()=>$('vestiaire').hidden=true;

/* ---------- NAVIGATION AU CLAVIER ---------- */
addEventListener('keydown',e=>{
  const vest=!$('vestiaire').hidden, menu=!$('menu').hidden;
  if(!vest&&!menu)return;
  const el=document.activeElement, champ=el.tagName==='INPUT';
  if(e.code==='Escape'&&vest){$('vestiaire').hidden=true;el.blur();return}
  if(e.code==='Enter'&&champ){e.preventDefault();$(el.id==='code'?'join':'create').click();return}
  if(e.code==='Enter'||(e.code==='Space'&&!champ)){e.stopImmediatePropagation();return}
  // dans un champ de texte, seules les flèches haut et bas naviguent
  const d=champ?{ArrowUp:1,ArrowDown:2}[e.code]:KEYS[e.code];
  if(!d)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.repeat)return;
  const items=[...$(vest?'vestiaire':'menu').querySelectorAll('input,button')].filter(x=>!x.disabled);
  const i=items.indexOf(el);
  if(i<0)return items[0].focus();
  let cible;
  if(vest&&(d===1||d===2)){
    // on va vers le bouton le plus proche dans la rangée au-dessus ou en dessous
    const r=el.getBoundingClientRect(), sens=d===2?1:-1;
    const ecart=x=>{const q=x.getBoundingClientRect();return{x,dy:(q.top-r.top)*sens,dx:Math.abs(q.left+q.width/2-r.left-r.width/2)}};
    cible=items.map(ecart).filter(o=>o.dy>r.height/2).sort((a,b)=>a.dy-b.dy||a.dx-b.dx)[0]?.x;
  }else cible=items[(i+(d===2||d===4?1:-1)+items.length)%items.length];
  cible?.focus();
},true);
new MutationObserver(()=>{
  if($('vestiaire').hidden)return;
  held=[];input();
  ($('heros').querySelector('[aria-pressed=true]')||$('fermer')).focus();
}).observe($('vestiaire'),{attributes:true,attributeFilter:['hidden']});
