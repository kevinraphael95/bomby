/* Choix de la carte (hôte). À charger après game.js et maps.js. */
(()=>{
  const liste=$('mode');
  const cartes=MAPS.filter(m=>{
    const ok=m.plan.length===H&&m.plan.every(l=>l.length===W);
    if(!ok)console.warn('Carte ignorée, mauvaise taille : '+m.nom);
    return ok;
  });
  liste.replaceChildren(...cartes.map((m,i)=>new Option(m.nom,i)),new Option('Au hasard','hasard'));
  liste.onchange=()=>liste.blur(); // les flèches redéplacent le perso

  const salon=newMap;
  newMap=play=>{
    salon(play);
    if(!play)return;
    const m=cartes[liste.value==='hasard'?Math.random()*cartes.length|0:liste.value];
    S.grid=[...m.plan.join('')].map((c,i)=>{
      if(c==='#')return 1;
      const x=i%W,y=i/W|0;
      if(SPAWN.some(([a,b])=>Math.abs(a-x)+Math.abs(b-y)<3))return 0;
      return c==='o'||(c==='?'&&Math.random()<.7)?2:0;
    });
  };
})();
