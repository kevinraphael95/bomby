/* ---------- MANETTE ---------- */
// À charger après game.js. La manette simule les touches du clavier.
(()=>{
  const FLECHES=[null,'ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  let dirAvant=0, avant={};
  let actif=load('manette')!=='0'; // activée par défaut, choix mémorisé
  const touche=(type,code)=>(document.activeElement||document.body).dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
  const visible=id=>!$(id).hidden;

  // cadre bien visible sur l'élément sélectionné tant qu'on joue à la manette
  const style=document.createElement('style');
  style.textContent='.manette input:focus,.manette button:focus{outline:.3rem solid #4dc3ff;outline-offset:3px}'
    +'#manette{position:fixed;left:.5rem;bottom:.5rem;z-index:10;font-size:.8rem;padding:.3rem .6rem}';
  document.head.append(style);
  addEventListener('pointerdown',()=>document.body.classList.remove('manette'));

  // bouton activer / désactiver
  const bouton=document.createElement('button');
  bouton.id='manette';bouton.type='button';
  const afficher=()=>{bouton.textContent='🎮 Manette : '+(actif?'oui':'non');bouton.setAttribute('aria-pressed',actif)};
  bouton.onclick=()=>{
    actif=!actif;save('manette',actif?'1':'0');afficher();bouton.blur();
    if(!actif){
      if(dirAvant)touche('keyup',FLECHES[dirAvant]); // évite un perso qui continue d'avancer
      dirAvant=0;avant={};
      document.body.classList.remove('manette');
    }
  };
  afficher();
  document.body.append(bouton);

  function valider(){
    if(visible('fin'))return $('retour').click();
    if(!visible('vestiaire')&&!visible('menu'))return touche('keydown','Space'); // bombe
    const el=document.activeElement;
    if(el.tagName==='BUTTON')el.click();
    else if(el.tagName==='INPUT')$(el.id==='code'?'join':'create').click();
    else touche('keydown','ArrowDown'); // rien de sélectionné : on prend le premier élément
  }

  function lire(){
    requestAnimationFrame(lire);
    if(!actif)return;
    const pads=[...(navigator.getGamepads?.()||[])].filter(Boolean);
    const appui=i=>pads.some(p=>p.buttons[i]?.pressed);

    // croix directionnelle, sinon stick gauche
    let dir=appui(12)?1:appui(13)?2:appui(14)?3:appui(15)?4:0;
    if(!dir)for(const p of pads){
      const [x=0,y=0]=p.axes;
      if(Math.max(Math.abs(x),Math.abs(y))>.5){dir=Math.abs(x)>Math.abs(y)?(x<0?3:4):(y<0?1:2);break}
    }
    if(dir||pads.some(p=>p.buttons.some(b=>b.pressed)))document.body.classList.add('manette');
    if(dir!==dirAvant){
      if(dirAvant)touche('keyup',FLECHES[dirAvant]);
      if(dir)touche('keydown',FLECHES[dir]);
      dirAvant=dir;
    }

    // boutons : une seule action par appui
    const clic=i=>{const a=appui(i),neuf=a&&!avant[i];avant[i]=a;return neuf};
    if(clic(0))valider();                                   // A : bombe / valider
    if(clic(1)&&visible('vestiaire'))$('fermer').click();   // B : fermer le vestiaire
    if(clic(3)&&visible('room')&&visible('habits'))$('habits').click(); // Y : vestiaire
    if(clic(9)&&host&&visible('start'))$('start').click();  // Start : lancer la partie
  }
  lire();
})();
