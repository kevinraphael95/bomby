/* ---------- DEBUG MANETTE (à retirer ensuite) ---------- */
(()=>{
  const boite=document.createElement('pre'), journal=[];
  boite.style.cssText='position:fixed;left:8px;bottom:8px;z-index:99;max-width:95vw;padding:10px;background:#000d;color:#7f7;font:12px/1.4 monospace;text-align:left;white-space:pre-wrap;border-radius:8px';
  document.body.append(boite);
  const noter=t=>{journal.push(new Date().toLocaleTimeString()+' '+t);if(journal.length>6)journal.shift()};
  addEventListener('gamepadconnected',e=>noter('CONNECTÉE : '+e.gamepad.id));
  addEventListener('gamepaddisconnected',e=>noter('DÉCONNECTÉE : '+e.gamepad.id));
  addEventListener('error',e=>noter('ERREUR : '+e.message));

  setInterval(()=>{
    const lignes=[
      'API manette : '+(navigator.getGamepads?'présente':'ABSENTE'),
      'Page sécurisée : '+isSecureContext+' | page active : '+document.hasFocus(),
      navigator.userAgent
    ];
    try{
      const pads=[...navigator.getGamepads()].filter(Boolean);
      lignes.push('Manettes vues : '+pads.length);
      for(const p of pads)lignes.push(
        p.id+' | mapping : '+(p.mapping||'aucun'),
        'boutons appuyés : '+(p.buttons.map((b,i)=>b.pressed?i:null).filter(i=>i!==null).join(', ')||'-'),
        'axes : '+p.axes.map(a=>a.toFixed(2)).join(' ')
      );
    }catch(e){lignes.push('getGamepads a échoué : '+e.message)}
    boite.textContent=lignes.concat(journal).join('\n');
  },200);
})();
