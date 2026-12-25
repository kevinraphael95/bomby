/* ---------- BRUITAGES ---------- */
// Sons générés par le navigateur. À charger après game.js.
(()=>{
  let ac, muet=false;
  try{muet=localStorage.getItem('boum_muet')==='1'}catch{}
  const reveil=()=>{ac??=new AudioContext();if(ac.state==='suspended')ac.resume()};
  addEventListener('pointerdown',reveil);addEventListener('keydown',reveil);

  // note qui glisse de f à fin, après un délai t (en secondes)
  function note(f,t,duree,type='square',vol=.08,fin=f){
    const o=ac.createOscillator(),v=ac.createGain(),d=ac.currentTime+t;
    o.type=type;o.frequency.setValueAtTime(f,d);o.frequency.exponentialRampToValueAtTime(fin,d+duree);
    v.gain.setValueAtTime(vol,d);v.gain.exponentialRampToValueAtTime(.001,d+duree);
    o.connect(v).connect(ac.destination);o.start(d);o.stop(d+duree);
  }
  function souffle(duree,vol){
    const b=ac.createBuffer(1,ac.sampleRate*duree,ac.sampleRate),x=b.getChannelData(0);
    for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;
    const s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain(),d=ac.currentTime;
    s.buffer=b;f.type='lowpass';f.frequency.setValueAtTime(2200,d);f.frequency.exponentialRampToValueAtTime(90,d+duree);
    v.gain.setValueAtTime(vol,d);v.gain.exponentialRampToValueAtTime(.001,d+duree);
    s.connect(f).connect(v).connect(ac.destination);s.start();
  }
  const suite=(notes,pas,duree,type,vol)=>notes.forEach((f,i)=>note(f,i*pas,duree,type,vol));
  const SONS={
    pose:()=>{note(220,0,.12,'square',.07,110);note(660,.05,.06)},
    boum:()=>{souffle(.6,.35);note(140,0,.5,'sawtooth',.15,35)},
    bonus:()=>suite([523,659,784,988,1175],.055,.14,'square',.06),        // esprit aventure
    mort:()=>{suite([440,370,311,262],.1,.16,'square',.08);note(200,.4,.5,'sawtooth',.1,40)},
    depart:()=>{note(55,0,1.1,'sawtooth',.12,110);suite([294,349,440,587],.18,.5,'triangle',.12)}, // esprit caverne spatiale
    victoire:()=>{suite([392,494,587,740],.12,.18,'square',.07);[523,659,784].forEach(f=>note(f,.52,.8,'triangle',.1))}
  };
  const jouer=n=>{if(!muet&&ac&&ac.state==='running')SONS[n]()};

  // on compare chaque image à la précédente : marche pour l'hôte et les invités
  let avant;
  const dessiner=draw;
  draw=s=>{
    const image={play:s.play,text:s.text,grille:s.grid.slice(),
      bombes:s.bombs.map(b=>b.x+','+b.y),vivants:s.p.filter(p=>p.alive).map(p=>p.id)};
    if(avant){
      if(image.play&&!avant.play)jouer('depart');
      if(image.bombes.some(b=>!avant.bombes.includes(b)))jouer('pose');
      if(avant.bombes.some(b=>!image.bombes.includes(b))&&s.flames.length)jouer('boum');
      const feu=i=>s.flames.some(f=>f.y*W+f.x===i);
      if(image.play&&avant.play&&image.grille.some((c,i)=>!c&&(avant.grille[i]===3||avant.grille[i]===4)&&!feu(i)))jouer('bonus');
      if(avant.play&&avant.vivants.some(id=>!image.vivants.includes(id)))jouer('mort');
      if(image.text&&!avant.text)jouer('victoire');
    }
    avant=image;
    dessiner(s);
  };

  // bouton pour couper le son
  const bouton=document.createElement('button');
  const afficher=()=>{bouton.textContent=muet?'🔇':'🔊';bouton.title=muet?'Activer le son':'Couper le son'};
  bouton.style.cssText='position:fixed;right:.6rem;bottom:.6rem;z-index:5;padding:.4rem .6rem';
  bouton.onclick=()=>{muet=!muet;try{localStorage.setItem('boum_muet',muet?'1':'0')}catch{}afficher();bouton.blur()};
  afficher();document.body.append(bouton);
})();
