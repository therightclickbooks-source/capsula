/* ═══════════════════════════════════════════════════════════════
   IL GESTIONALE SUL TOTEM DA 49 POLLICI (v184)
   Il totem e' Android, in verticale, 60 × 107 cm. Con la modalita' totem
   accesa la pagina si disegna larga 820 punti e Chrome la ingrandisce
   fino a riempire lo schermo: prima stava in una colonna stretta, coi
   testi del telefono e due terzi dello schermo vuoti. Sul telefono, e sul
   totem con la modalita' spenta, non cambia niente.
   ═══════════════════════════════════════════════════════════════ */
const { GESTIONALE, VETRINA, Taccuino } = require('./aiuto');

function archivio(totem){
  const anamnesi = {certificatoOk:false};
  ['a1','a2','a3','a4','a5','a6','b1','b2','b3','b4','b5','b6','b7','b8','b9'].forEach(k=> anamnesi[k] = false);
  return {codeHash:'x', codeLen:4, totemMode:totem,
    clients:[{id:'c1', nome:'Eliana', cognome:'Prova', telefono:'3330000000', anamnesi, cal:0}],
    sessions:[{id:'s0', clientId:'c1', date:'2026-01-01T10:00:00.000Z', prog:'P04', settings:{fourD:2, airbag:2, timer:20}}],
    operators:[], checkins:[]};
}
async function apri(browser, misura, totem){
  const ctx = await browser.newContext({viewport:misura, screen:misura, isMobile:true, hasTouch:true, deviceScaleFactor:1});
  const p = await ctx.newPage();
  await p.addInitScript(d => { try{ localStorage.setItem('zfl_app_v1', JSON.stringify(d)); }catch(e){} }, archivio(totem));
  await p.goto(GESTIONALE); await p.waitForTimeout(700);
  return {ctx, p};
}
const misura = p => p.evaluate(() => ({largo: innerWidth, classe: document.documentElement.classList.contains('totem-grande'),
  fuori: document.documentElement.scrollWidth > innerWidth + 1}));

module.exports = async function(browser){
  const tac = new Taccuino('il gestionale sul totem');
  const errori = [];

  /* 1 · il totem, modalita' totem accesa */
  { const {ctx, p} = await apri(browser, {width:1080, height:1920}, true);
    p.on('pageerror', e => errori.push(e.message));
    const m = await misura(p);
    tac.t('sul totem la pagina si disegna larga 820 punti e si ingrandisce fino a riempire lo schermo', m.largo === 820 && m.classe && !m.fuori, JSON.stringify(m));
    /* le domande del check-in scendono verso il centro, all'altezza della mano */
    const q = await p.evaluate(() => { quizState = {clientId:'c1', step:0, zones:[], seq:0}; VIEW = {name:'quiz'}; render();
      const r = document.querySelector('.qbox').getBoundingClientRect(); return {cima: r.top, alto: innerHeight}; });
    tac.t('sul totem le domande non stanno in cima: partono più in basso, verso il centro', q.cima > q.alto * 0.15, JSON.stringify(q));
    /* spegnendo la modalita' totem si torna alla misura normale */
    const spento = await p.evaluate(() => { DB.totemMode = false; render(); return document.querySelector('meta[name=viewport]').content; });
    tac.t('spenta la modalità totem, la pagina torna alla misura normale', /width=device-width/.test(spento), spento);
    await ctx.close(); }

  /* 2 · il telefono, anche con la modalita' totem accesa per sbaglio */
  { const {ctx, p} = await apri(browser, {width:390, height:844}, true);
    p.on('pageerror', e => errori.push(e.message));
    const m = await misura(p);
    tac.t('sul telefono non cambia niente, nemmeno con la modalità totem accesa', m.largo === 390 && !m.classe && !m.fuori, JSON.stringify(m));
    await ctx.close(); }

  /* 3 · un tablet in verticale con la modalita' totem: resta com'era */
  { const {ctx, p} = await apri(browser, {width:1024, height:1366}, true);
    const m = await misura(p);
    tac.t('su un tablet in verticale resta com\'era', m.largo === 1024 && !m.classe, JSON.stringify(m));
    await ctx.close(); }

  /* 4 · v191 · il totem vero: la ToolBox ruota lo schermo di 90° e Android
     dichiara le misure coricate (screen piu' largo che alto) anche se la
     pagina e' in verticale. Prima l'ingrandimento non scattava. */
  { const ctx = await browser.newContext({viewport:{width:1215, height:2160}, screen:{width:2160, height:1215}, isMobile:true, hasTouch:true, deviceScaleFactor:1});
    const p = await ctx.newPage();
    p.on('pageerror', e => errori.push(e.message));
    await p.addInitScript(d => { try{ localStorage.setItem('zfl_app_v1', JSON.stringify(d)); }catch(e){} }, archivio(true));
    await p.goto(GESTIONALE); await p.waitForTimeout(700);
    const m = await misura(p);
    tac.t('sul totem con lo schermo dichiarato coricato la pagina si ingrandisce lo stesso (820 punti)', m.largo === 820 && m.classe && !m.fuori, JSON.stringify(m));
    await ctx.close(); }

  /* 5 · v191 · se l'ingrandimento non c'e' (schermo largo), le Impostazioni
     non si schiacciano in una striscia accanto alla barra di lato */
  { const {ctx, p} = await apri(browser, {width:1440, height:1600}, true);
    p.on('pageerror', e => errori.push(e.message));
    const w = await p.evaluate(() => { VIEW = {name:'settings'}; render();
      const a = document.getElementById('app'), cs = getComputedStyle(a);
      return Math.round(a.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)); });
    tac.t('le Impostazioni restano larghe anche sullo schermo grande non ingrandito', w >= 600, 'larghezza utile ' + w);
    await ctx.close(); }

  /* 6 · v193 · se Chrome non ingrandisce la pagina (resta larga 1600), la
     rete di sicurezza la ingrandisce da se': il protocollo prende tutto lo
     schermo invece di restare una colonna stretta in mezzo */
  { const ctx = await browser.newContext({viewport:{width:1600, height:2844}, isMobile:false, hasTouch:true, deviceScaleFactor:1});
    const p = await ctx.newPage();
    p.on('pageerror', e => errori.push(e.message));
    await p.addInitScript(d => { try{ localStorage.setItem('zfl_app_v1', JSON.stringify(d)); }catch(e){} }, archivio(true));
    await p.goto(GESTIONALE); await p.waitForTimeout(700);
    const r = await p.evaluate(async () => {
      quizState = {clientId:'c1', activity:'riposo', giornata:'scrivania', goal:'relax', zones:['lombare'], mood:'stressato', pressione:'media', prefSoloAria:false};
      NAV = [{name:'home'}]; VIEW = {name:'proposal'}; render();
      await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));
      const q = document.querySelector('.qd, .quadrante, #app .card') || document.getElementById('app');
      const b = q.getBoundingClientRect();   /* gia' in punti dello schermo, zoom compreso */
      return {riserva: document.documentElement.classList.contains('totem-largo'), largo: Math.round(b.width), schermo: innerWidth};
    });
    tac.t('sul totem che non ingrandisce, il protocollo prende comunque tutta la larghezza', r.riserva && r.largo > r.schermo * 0.85 && r.largo <= r.schermo + 2, JSON.stringify(r));
    await ctx.close(); }

  /* 7 · v194 · a SCHERMO INTERO Chrome smette di ingrandire la pagina: il
     tocco che toglie la barra dell'indirizzo faceva rimpicciolire tutto,
     orologio compreso. La pagina si ingrandisce allora dalla radice. */
  { const ctx = await browser.newContext({viewport:{width:1215, height:2160}, screen:{width:2160, height:1215}, isMobile:true, hasTouch:true, deviceScaleFactor:1});
    const p = await ctx.newPage();
    p.on('pageerror', e => errori.push(e.message));
    await p.addInitScript(d => { try{ localStorage.setItem('zfl_app_v1', JSON.stringify(d)); }catch(e){} }, archivio(true));
    await p.goto(GESTIONALE); await p.waitForTimeout(700);
    await p.evaluate(() => { quizState = {clientId:'c1', activity:'riposo', giornata:'scrivania', goal:'relax', zones:['lombare'], mood:'stressato', pressione:'media', prefSoloAria:false};
      NAV = [{name:'home'}]; VIEW = {name:'proposal'}; render(); });
    await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector('.tmgo-b').click());   /* il tocco porta anche allo schermo intero */
    await p.waitForTimeout(1200);
    await p.evaluate(() => { if(!TM.full) timerSchermo(); });
    await p.waitForTimeout(900);
    const r = await p.evaluate(() => { const a = document.querySelector('.tm-ringbox').getBoundingClientRect();
      return {schermoIntero: !!document.fullscreenElement, largo: innerWidth, anello: Math.round(a.width), riserva: document.documentElement.classList.contains('totem-largo'),
        tasti: [...document.querySelectorAll('#tmr .tm-top .tm-b')].map(b => b.textContent.trim()), fuori: document.getElementById('tmr').scrollWidth > document.getElementById('tmr').clientWidth + 1}; });
    tac.t('a schermo intero l\'orologio resta grande (anello largo quanto sul totem ingrandito) e «Riduci» e\' un tasto a parte',
      (r.largo === 820 || r.riserva) && r.anello >= 760 && r.tasti.includes('Riduci') && !r.fuori, JSON.stringify(r));
    await ctx.close(); }

  /* 8 · v197 · il totem resta leggero: niente slitta, ghirlanda e corona come
     immagine sola (prima erano migliaia di aghi), sfondi fermi, poche
     animazioni. Senza questa prova un addobbo nuovo rifarebbe tutto lento. */
  { const p = await browser.newPage({viewport:{width:1080, height:1920}});
    p.on('pageerror', e => errori.push(e.message));
    await p.goto(VETRINA); await p.waitForTimeout(1500);
    const v = await p.evaluate(() => ({natale: document.documentElement.classList.contains('natale'),
      slitta: !!document.querySelector('.zn-volo'), aghi: document.querySelectorAll('.zn-top line').length,
      immagine: !!document.querySelector('.zn-top img'), animazioni: document.getAnimations().filter(a => a.playState === 'running').length,
      sfondoFermo: document.querySelector('.aurora i') ? getComputedStyle(document.querySelector('.aurora i')).animationName === 'none' : true}));
    tac.t('vetrina leggera: niente slitta, ghirlanda come immagine, sfondo fermo, meno di 60 animazioni',
      (!v.natale || (!v.slitta && v.aghi === 0 && v.immagine)) && v.sfondoFermo && v.animazioni < 60, JSON.stringify(v));
    await p.close(); }
  { const ctx = await browser.newContext({viewport:{width:1215, height:2160}, screen:{width:2160, height:1215}, isMobile:true, hasTouch:true, deviceScaleFactor:1});
    const p = await ctx.newPage();
    p.on('pageerror', e => errori.push(e.message));
    await p.addInitScript(d => { try{ localStorage.setItem('zfl_app_v1', JSON.stringify(d)); }catch(e){} }, archivio(true));
    await p.goto(GESTIONALE); await p.waitForTimeout(800);
    const g = await p.evaluate(() => { quizState = {clientId:'c1', activity:'riposo', giornata:'scrivania', goal:'relax', zones:['lombare'], mood:'stressato', pressione:'media', prefSoloAria:false};
      NAV = [{name:'home'}]; VIEW = {name:'proposal'}; render();
      return {natale: document.documentElement.classList.contains('natale'), neve: document.querySelectorAll('#natale .zn-neve i').length, slitta: !!document.querySelector('.zn-volo'),
        aghi: document.querySelectorAll('.zn-top line, .zn-corona line').length, bolle: [...document.querySelectorAll('.fx-bolle')].some(b => getComputedStyle(b).display !== 'none')}; });
    tac.t('gestionale sul totem leggero: niente neve che cade, niente slitta, niente bolle, ghirlanda come immagine',
      !g.natale || (g.neve === 0 && !g.slitta && g.aghi === 0 && !g.bolle), JSON.stringify(g));
    await ctx.close(); }

  /* 9 · v198 · la proposta a schede, il timer dal «Tempo», l'orologio che
     dice cosa gira, la schermata finale della vetrina in uno schermo */
  { const {ctx, p} = await apri(browser, {width:1080, height:1920}, true);
    p.on('pageerror', e => errori.push(e.message));
    const s = await p.evaluate(() => { quizState = {clientId:'c1', activity:'riposo', giornata:'scrivania', goal:'relax', zones:['lombare'], mood:'stressato', pressione:'media', prefSoloAria:false};
      NAV = [{name:'home'}]; VIEW = {name:'proposal'}; render();
      const vis = sel => { const e = document.querySelector(sel); return !!e && e.offsetHeight > 0; };
      const r = {schede: [...document.querySelectorAll('.ptab')].map(b => b.textContent.trim()), riga: (document.querySelector('.pprog') || {}).textContent || '',
        setupChiuso: !vis('.gstep'), regolaChiusa: !vis('#regola'), tempo: vis('#qd-tempo'), taratura: !!document.querySelector('.ppane.on .caltag, .ppane.on .quad'),
        scorre: document.documentElement.scrollHeight > innerHeight + 2};
      pTab('setup'); r.setup = vis('.gstep'); pTab('regola'); r.regola = vis('#regola');
      r.fuori = document.documentElement.scrollWidth > innerWidth + 1; pTab('proto');
      return r; });
    tac.t('la proposta ha tre schede (Protocollo · Setup · Regola), apre su Protocollo e sta in uno schermo',
      s.schede.length === 3 && /Protocollo/.test(s.schede[0]) && /Setup/.test(s.schede[1]) && /Regola/.test(s.schede[2])
        && s.setupChiuso && s.regolaChiusa && s.setup && s.regola && s.tempo && !s.scorre && !s.fuori, JSON.stringify(s));
    tac.t('lo schema in cima: il P (una volta sola), la categoria e la schermata del tablet', /P\d\d/.test(s.riga) && /schermata|Home Page/.test(s.riga) && (s.riga.match(/P\d\d/g) || []).length === 1, s.riga);
    await p.evaluate(() => document.getElementById('qd-tempo').click());
    await p.waitForTimeout(1300);
    const t = await p.evaluate(() => ({vivo: !!TM && !TM.fine, mm: (document.getElementById('qd-tm') || {}).textContent || '',
      full: !!(TM && TM.full), scheda: (document.querySelector('#tmr .tm-scheda') || {}).textContent || ''}));
    tac.t('toccando il «Tempo» parte il timer e dentro il riquadro si leggono minuti e secondi', t.vivo && /^\d{1,2}:\d\d$/.test(t.mm.trim()), JSON.stringify(t));
    await p.evaluate(() => { if(!TM.full) timerSchermo(); }); await p.waitForTimeout(500);
    const o = await p.evaluate(() => (document.querySelector('#tmr .tm-scheda') || {}).textContent || '');
    tac.t('l\'orologio grande dice la famiglia Z, il P con la categoria e il tipo di seduta', /Z/.test(o) && /P\d\d/.test(o) && /aria|Massaggio/i.test(o), o.replace(/\s+/g, ' '));
    /* v199 · dalla Home, col timer che gira, «Apri il protocollo» riporta alla seduta */
    await p.evaluate(() => { if(TM.full) timerSchermo();
      quizState = {clientId:'c1', activity:'riposo', giornata:'tranquilla', goal:'energia', zones:[], mood:'stanco', pressione:'media', prefSoloAria:false};
      VIEW = {name:'proposal'}; render(); document.getElementById('qd-tempo').click(); });
    await p.waitForTimeout(600);
    await p.evaluate(() => { if(TM.full) timerSchermo(); NAV = []; go('home'); }); await p.waitForTimeout(600);
    const ap = await p.evaluate(() => { const b = document.querySelector('#tmr .tm-apri'); const r = {vista: VIEW.name, tasto: !!b && b.offsetHeight > 0};
      if(b) b.click(); return r; });
    await p.waitForTimeout(400);
    const ap2 = await p.evaluate(() => ({vista: VIEW.name, tab: PTAB, nascosto: !(document.querySelector('#tmr .tm-apri') || {}).offsetHeight}));
    tac.t('fuori dal protocollo, nel riquadro del timer c\'è «Apri il protocollo» e riporta alla seduta (sul protocollo non si vede)',
      ap.vista === 'home' && ap.tasto && ap2.vista === 'proposal' && ap2.tab === 'proto' && ap2.nascosto, JSON.stringify({ap, ap2}));
    /* il tocco: un piccolo effetto sul tasto premuto; il clic si spegne da Impostazioni */
    const tocco = await p.evaluate(async () => {
      const b = document.querySelector('.ptab:not(.on)') || document.querySelector('button');
      b.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true, pointerType:'touch'}));
      const r = {effetto: b.classList.contains('tocco')}; await new Promise(ok => setTimeout(ok, 250)); r.finito = !b.classList.contains('tocco');
      VIEW = {name:'settings'}; render();
      const riga = [...document.querySelectorAll('.paramrow')].find(x => /Suono al tocco/.test(x.textContent));
      r.riga = !!riga; if(riga){ r.primaOn = riga.querySelector('.sw').classList.contains('on'); riga.querySelector('.sw').click();
        r.dopo = localStorage.getItem('zfl_tocco'); localStorage.removeItem('zfl_tocco'); }
      return r; });
    tac.t('il tocco dà un piccolo effetto sul tasto, e il clic si spegne da Impostazioni («Suono al tocco»)',
      tocco.effetto && tocco.finito && tocco.riga && tocco.primaOn && tocco.dopo === '0', JSON.stringify(tocco));
    await ctx.close(); }
  { const p = await browser.newPage({viewport:{width:1080, height:1920}});
    p.on('pageerror', e => errori.push(e.message));
    await p.goto(VETRINA); await p.waitForTimeout(1200);
    await p.evaluate(() => { startCheck(); D.nome = 'Chiara'; D.cogn = 'Prova'; disegnaPasso(); });
    for(let i = 0; i < 8; i++){
      const fine = await p.evaluate(() => { if(SCENE !== 'form') return true; const P = passi()[PASSO];
        if(P.k !== 'nome'){ const os = [...document.querySelectorAll('#fcorpo [onclick]')]; const o = os[Math.min(2, os.length - 1)]; if(o) o.dispatchEvent(new MouseEvent('click', {bubbles:true})); }
        passoAvanti(); return false; });
      await p.waitForTimeout(600); if(fine) break; }
    await p.waitForTimeout(1500);
    const f = await p.evaluate(() => { const w = document.getElementById('donewrap'), box = document.querySelector('.tuo');
      const r = {scena: SCENE, scorre: w.scrollHeight > w.clientHeight + 1, gestDentro: !!(box && box.querySelector('.dgest')),
        operatoreNascosto: !document.getElementById('opdett').classList.contains('on'), puntino: !!document.querySelector('.dpunto')};
      dettagliOp(true); r.dettagli = document.getElementById('opdett').classList.contains('on'); dettagliOp(false); return r; });
    tac.t('vetrina: la schermata finale sta in uno schermo, «Apri il gestionale» è nel riquadro del protocollo, i dettagli dietro •••',
      f.scena === 'done' && !f.scorre && f.gestDentro && f.operatoreNascosto && f.puntino && f.dettagli, JSON.stringify(f));
    await p.close(); }

  /* 10 · v200 · «Apri» sul check-in del totem porta dritto al protocollo.
     Il totem non chiede la pressione a chi non riconosce (nome non
     confermato): prima il gestionale si fermava alle domande, alla 0. */
  { const {ctx, p} = await apri(browser, {width:1080, height:1920}, true);
    p.on('pageerror', e => errori.push(e.message));
    const r = await p.evaluate(() => {
      const ck = (id, quiz) => ({id, quando: new Date().toISOString(), clienteId: null, nome:'Eliana', cognome:'Prova', cell:'', op:null, quiz});
      DB.operators = [{id:'o1', nome:'Raffaele'}];
      DB.checkins = [ck('k1', {activity:'riposo', giornata:'tranquilla', zones:[], zmode:'nessuna', goal:'energia', mood:'stanco', aria:'', seq:1}),
                     ck('k2', {activity:'riposo', giornata:'tranquilla', zones:[], zmode:'nessuna', mood:'stanco', aria:'', seq:1})];
      DB.checkins[1].op = 'o1';
      apriCheckin('k1');
      const a = {vista: VIEW.name, pressione: quizState.pressione};
      NAV = []; go('home'); apriCheckin('k2');
      const S = activeQuizSteps();
      return {a, b: {vista: VIEW.name, domanda: (S[quizState.step] || {}).k}};
    });
    tac.t('«Apri» sul check-in del totem va dritto al protocollo anche senza la pressione (usa quella abituale)',
      r.a.vista === 'proposal' && r.a.pressione === 'abituale', JSON.stringify(r.a));
    tac.t('se manca davvero una risposta si apre quella domanda, non la domanda 0 dell\'operatore',
      r.b.vista === 'quiz' && r.b.domanda === 'goal', JSON.stringify(r.b));
    await ctx.close(); }

  /* 11 · v201 · sul totem vero il primo tocco dopo la vetrina chiede lo
     schermo intero: la barra sparisce e la pagina si sposta. Se succede
     prima del click il tocco va perso (si resta sulla Home). E il tasto
     non deve stringersi sotto il dito: «Apri ›» sta sul bordo della riga. */
  for(const dove of ['apri', 'bordo']){
    const ctx = await browser.newContext({viewport:{width:1080, height:1920}, isMobile:true, hasTouch:true, deviceScaleFactor:1});
    const p = await ctx.newPage();
    p.on('pageerror', e => errori.push(e.message));
    const d = archivio(true);
    d.operators = [{id:'o1', nome:'Raffaele'}];
    d.checkins = [{id:'k1', quando:new Date().toISOString(), clienteId:'c1', nome:'Eliana', cognome:'Prova', cell:'', op:'o1',
      quiz:{activity:'riposo', giornata:'tranquilla', zones:['glutei','gambe','piedi'], zmode:null, goal:'drenaggio', mood:'stanco', pressione:'media', aria:'completo', seq:1}}];
    await p.addInitScript(dd => { try{ localStorage.setItem('zfl_app_v1', JSON.stringify(dd)); }catch(e){}
      /* lo schermo intero finto: la pagina sale come quando sparisce la barra */
      Element.prototype.requestFullscreen = function(){ document.body.style.paddingTop = '170px'; return Promise.resolve(); }; }, d);
    await p.goto(GESTIONALE); await p.waitForTimeout(800);
    if(dove === 'apri') await p.locator('.cwrow .cw-t i').first().tap();
    else { const r = await p.locator('.cwrow').first().boundingBox(); await p.touchscreen.tap(r.x + r.width - 5, r.y + r.height / 2); }
    await p.waitForTimeout(500);
    const v = await p.evaluate(() => typeof VIEW !== 'undefined' ? VIEW.name : 'altra pagina: ' + location.pathname.split('/').slice(-2).join('/'));
    tac.t(dove === 'apri' ? 'sul totem, col primo tocco che porta lo schermo intero, «Apri» del check-in apre il protocollo (non resta sulla Home)'
      : 'un tocco sul bordo destro della riga del check-in (dove sta «Apri ›») non va perso', v === 'proposal', v);
    await ctx.close();
  }

  /* 12 · v201 · alta e bassa a qualsiasi minuto, anche a seduta in corso.
     Il caso vero: seduta da 15 minuti, alta accesa all'11° e confermata,
     poi la bassa a 4-5 minuti dalla fine: il timer non la chiedeva mai */
  { const {ctx, p} = await apri(browser, {width:1080, height:1920}, true);
    p.on('pageerror', e => errori.push(e.message));
    const r = await p.evaluate(() => {
      DB.clients[0].nome = 'Eliana'; DB.sessions = [];
      quizState = {clientId:'c1', activity:'riposo', giornata:'tranquilla', goal:'relax', zones:['cervicale','lombare'], mood:'stanco', prefSoloAria:false};
      NAV = [{name:'home'}]; VIEW = {name:'proposal'}; render();
      const o = {durata: currentProt.S.timer};
      document.getElementById('qd-tempo').click();
      TM.acc = 11*60 + 10; TM.t0 = TM_NOW(); tmTick(); pTab('regola');
      rtRif('up', 'on'); o.alta = tmStato(tmEl()).fase + ' ' + (tmStato(tmEl()).e || {}).id;
      TM.ack['refa'] = 1; TM.acc = 11*60 + 50; TM.t0 = TM_NOW(); tmTick();
      rtRif('dn', 'on'); const s = tmStato(tmEl()); o.bassa = s.fase + ' ' + (s.e || {}).id;
      TM.acc = 12*60 + 30; TM.t0 = TM_NOW(); tmTick(); o.dopo40 = tmStato(tmEl()).fase;
      /* v207 · un minuto gia' passato e' quello in cui e' stata accesa: resta quello, e il timer non la richiede */
      TM.ack['basa'] = 1;
      rtRif('dn', 'da', 10); o.passato = currentProt.manualBasso.da; o.faseDopo = tmStato(tmEl()).fase;
      o.minuti = [...document.querySelectorAll('#regola [data-anc^="dn-da-"]')].map(x => x.textContent.trim());
      o.scelto = (document.querySelector('#regola [data-anc^="dn-da-"].on') || {}).textContent || '';
      o.tastoAdesso = !!document.querySelector('#regola [data-anc="dn-ora"]');
      return o; });
    tac.t('seduta da 15\': con l\'alta già accesa e confermata, la bassa aggiunta dopo chiede subito «Accendi» e l\'avviso resta',
      r.durata === 15 && r.alta === 'attiva ref' && r.bassa === 'attiva bas' && r.dopo40 === 'attiva', JSON.stringify(r));
    tac.t('v207 · a seduta in corso il minuto scelto resta quello (anche passato), la lista dei minuti resta intera e il timer non la richiede',
      r.passato === 10 && r.faseDopo !== 'attiva' && r.minuti.length === r.durata - 1 && r.scelto === (r.durata - 10) + ':00'
      && r.minuti.filter(m => /^⚡/.test(m)).length === 1 && !r.tastoAdesso, JSON.stringify(r));
    await ctx.close(); }

  /* 13 · v201 · alta e bassa allineate riga per riga; il Foot Roller a parte */
  { const {ctx, p} = await apri(browser, {width:1080, height:1920}, true);
    p.on('pageerror', e => errori.push(e.message));
    const r = await p.evaluate(() => {
      quizState = {clientId:'c1', activity:'riposo', giornata:'scrivania', goal:'sollievo', zones:['cervicale','lombare'], mood:'stanco', pressione:'media', prefSoloAria:false};
      NAV = [{name:'home'}]; VIEW = {name:'proposal', ptab:'regola'}; render();
      if(!currentProt.manualRef) rtRif('up', 'on'); if(!currentProt.manualBasso) rtRif('dn', 'on');
      const top = s => [...document.querySelectorAll('#regola .rcrif.' + s + ' .rp-t')].map(x => Math.round(x.getBoundingClientRect().top)).join(',');
      const righe = {up: top('up'), dn: top('dn')};
      const piedi = document.querySelector('#regola .rcfoot');
      piedi.querySelector('[data-anc="piedi-3"]').click();
      const conRif = {fuoriDallaBassa: !piedi.closest('.rcrif'), livello: currentProt.piedi};
      /* v202 · e senza nessuna rifiniture: si regola lo stesso */
      rtRif('up', 'on'); rtRif('dn', 'on');
      const senza = {alta: !!currentProt.manualRef, bassa: !!currentProt.manualBasso};
      const nomePrima = nomeProt(currentProt);
      document.querySelector('#regola .rcfoot [data-anc="piedi-2"]').click();
      /* v202 · il livello cambia il nome, e la modifica si vede (giallo) */
      senza.nomeCambiato = nomeProt(currentProt) !== nomePrima;
      senza.giallo = document.querySelector('#regola .rcfoot').classList.contains('cambiato') && !!document.querySelector('#regola .rcfoot .opt.on.mod');
      senza.nelleModifiche = differenze(currentProt).some(d => /Foot Roller .*livello 2/.test(d));
      senza.livello = currentProt.piedi; senza.acceso = currentProt.S.plantari > 0;
      senza.quadrante = [...document.querySelectorAll('.quad .qd-s')].map(x => x.textContent).find(x => /Foot Roller/.test(x)) || '';
      return {up: righe.up, dn: righe.dn, fuoriDallaBassa: conRif.fuoriDallaBassa, livello: conRif.livello, senza}; });
    tac.t('rifinitura alta e bassa con zona, tecnica, larghezza, intervallo e minuti alla stessa altezza', r.up === r.dn && r.up.split(',').length === 5, JSON.stringify(r));
    tac.t('l\'intensità del Foot Roller sta in una sezione a parte e si regola da lì', r.fuoriDallaBassa && r.livello === 3, JSON.stringify(r));
    tac.t('v202 · senza nessuna rifinitura l\'intensità del Foot Roller si regola lo stesso, e il quadrante la mostra',
      !r.senza.alta && !r.senza.bassa && r.senza.livello === 2 && r.senza.acceso && /LIVELLO 2/.test(r.senza.quadrante), JSON.stringify(r.senza));
    tac.t('v202 · cambiando il livello del Foot Roller cambia il nome, e la modifica si vede in giallo tratteggiato e tra i ritocchi',
      r.senza.nomeCambiato && r.senza.giallo && r.senza.nelleModifiche, JSON.stringify(r.senza));
    await ctx.close(); }

  /* 14 · v202 · la firma sul totem: a schermo intero la pagina e' ingrandita
     (zoom ~1,5) e il tratto finiva lontano dal dito */
  { const {ctx, p} = await apri(browser, {width:1080, height:1920}, true);
    p.on('pageerror', e => errori.push(e.message));
    await p.evaluate(() => editClient('c1')); await p.waitForTimeout(400);
    await p.evaluate(() => { document.documentElement.style.zoom = '1.5'; document.getElementById('sigpad').scrollIntoView({block:'center'}); });
    await p.waitForTimeout(200);
    const b = await p.evaluate(() => { const r = document.getElementById('sigpad').getBoundingClientRect(); return {x:r.left, y:r.top, w:r.width, h:r.height}; });
    await p.mouse.move(b.x + b.w * 0.40, b.y + b.h * 0.5); await p.mouse.down();
    await p.mouse.move(b.x + b.w * 0.60, b.y + b.h * 0.5, {steps:8}); await p.mouse.up();
    const ink = await p.evaluate(() => { const cv = document.getElementById('sigpad'), c = cv.getContext('2d');
      const area = (fx, fy) => { const x = Math.round(cv.width * fx), y = Math.round(cv.height * fy), d = c.getImageData(x - 4, y - 4, 9, 9).data; let m = 0; for(let i = 3; i < d.length; i += 4) m = Math.max(m, d[i]); return m; };
      return {sottoIlDito: area(0.5, 0.5), lontano: area(0.75, 0.75)}; });
    tac.t('sul totem a schermo intero (pagina ingrandita) la firma resta sotto il dito', ink.sottoIlDito > 0 && ink.lontano === 0, JSON.stringify(ink));
    await ctx.close(); }

  /* 15 · v204 · il doppio tocco al check-in: due tocchi su «Più dolce» e il
     secondo finiva su «Solo aria», che sta nello stesso punto della domanda
     dopo; essendo l'ultima, il check-in si chiudeva da solo in solo aria */
  { const misura = {width:1080, height:1920};
    const ctx = await browser.newContext({viewport:misura, screen:misura, isMobile:true, hasTouch:true, deviceScaleFactor:1});
    const p = await ctx.newPage();
    p.on('pageerror', e => errori.push(e.message));
    /* l'archivio si scrive una volta sola, non a ogni pagina: passando al
       gestionale uno script di partenza poteva non vedere ancora il
       biglietto appena scritto, e rimettere l'archivio vuoto */
    await p.goto(VETRINA);
    await p.evaluate(d => localStorage.setItem('zfl_app_v1', JSON.stringify(d)), archivio(true));
    await p.reload(); await p.waitForTimeout(900);
    await p.evaluate(() => { startCheck(); D.nome = 'Eliana'; D.cogn = 'Prova'; D.clienteId = 'c1'; passoAvanti();
      Object.assign(D, {activity:'riposo', giornata:'tranquilla', zones:['gambe','piedi'], goal:'drenaggio', mood:'stanco'});
      PASSO = passi().findIndex(x => x.k === 'pressione'); disegnaPasso(); });
    await p.waitForTimeout(1200);
    const centro = async sel => { const b = await p.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const [x, y] = await centro('#fcorpo .opt[data-v="dolce"]');
    await p.touchscreen.tap(x, y); await p.waitForTimeout(1000); await p.touchscreen.tap(x, y);
    await p.waitForTimeout(1300);
    const doppio = await p.evaluate(() => ({scena:SCENE, passo: SCENE === 'form' ? passi()[PASSO].k : '', pressione:D.pressione, aria:D.aria}));
    tac.t('v204 · due tocchi su «Più dolce»: il secondo non sceglie «Solo aria» e il check-in non si chiude da solo',
      doppio.scena === 'form' && doppio.passo === 'aria' && doppio.pressione === 'dolce' && doppio.aria === 'completo', JSON.stringify(doppio));
    /* toccata davvero, «Solo aria» si vede scelta, e si chiude solo con «✓ Ho finito» */
    await p.waitForTimeout(600);
    const [ax, ay] = await centro('#fcorpo .opt[data-v="soloaria"]');
    await p.touchscreen.tap(ax, ay); await p.waitForTimeout(1300);
    const scelta = await p.evaluate(() => ({scena:SCENE, aria:D.aria, sel: !!document.querySelector('#fcorpo .opt.sel[data-v="soloaria"]'), tasto: document.getElementById('fnext').textContent}));
    const [fx, fy] = await centro('#fnext');
    await p.touchscreen.tap(fx, fy); await p.waitForTimeout(1200);
    const fine = await p.evaluate(() => { const db = JSON.parse(localStorage.getItem('zfl_app_v1')); return {scena:SCENE, aria: (db.checkins[0] || {quiz:{}}).quiz.aria, n: db.checkins.length}; });
    tac.t('v204 · all\'ultima domanda la scelta si vede e il check-in si chiude solo con «✓ Ho finito»',
      scelta.scena === 'form' && scelta.aria === 'soloaria' && scelta.sel && /Ho finito/.test(scelta.tasto) && fine.scena === 'done' && fine.aria === 'soloaria' && fine.n === 1,
      JSON.stringify({scelta, fine}));
    /* nel gestionale il biglietto lo dice prima di aprirlo */
    await p.goto(GESTIONALE);
    await p.waitForSelector('.cwrow .cw-d', {timeout:8000}).catch(() => {});
    const riga = await p.evaluate(() => (document.querySelector('.cwrow .cw-d') || {}).textContent || '');
    tac.t('v204 · nel gestionale il check-in in attesa dice «💨 Solo aria» prima di aprirlo', /💨 Solo aria/.test(riga), riga);
    await ctx.close(); }

  /* 16 · v204 · nel pannello Regola la famiglia Z segue il programma P */
  { const {ctx, p} = await apri(browser, {width:1080, height:1920}, true);
    p.on('pageerror', e => errori.push(e.message));
    const r = await p.evaluate(() => {
      quizState = {clientId:'c1', activity:'riposo', giornata:'tranquilla', goal:'drenaggio', zones:['gambe','piedi'], mood:'stanco', pressione:'media', prefSoloAria:false};
      NAV = [{name:'home'}]; VIEW = {name:'proposal', ptab:'regola'}; render();
      const prima = {prog:currentProt.prog, fam:currentProt.fam};
      const altro = FAM_DI[prima.prog] === 'Z2' ? 'P17' : 'P07';
      rtSet('prog', altro);
      const dopo = {prog:currentProt.prog, fam:currentProt.fam, atteso:FAM_DI[altro],
        zAcceso: (document.querySelector('#regola .rcfam .rcch.on b') || {}).textContent || ''};
      rtSet('prog', prima.prog);
      const ritorno = {prog:currentProt.prog, fam:currentProt.fam, modifiche: differenze(currentProt)};
      return {prima, dopo, ritorno}; });
    tac.t('v204 · toccando un altro programma la famiglia Z cambia con lui (e si accende nel pannello)',
      r.dopo.fam === r.dopo.atteso && r.dopo.fam !== r.prima.fam && r.dopo.zAcceso === r.dopo.atteso, JSON.stringify(r));
    tac.t('v204 · tornando al programma della proposta torna anche la sua Z, senza modifiche segnate',
      r.ritorno.prog === r.prima.prog && r.ritorno.fam === r.prima.fam && !r.ritorno.modifiche.length, JSON.stringify(r.ritorno));
    /* e al contrario: toccando una Z il programma diventa uno suo */
    const z = await p.evaluate(() => {
      const prima = {prog:currentProt.prog, fam:currentProt.fam};
      const altra = prima.fam === 'Z6' ? 'Z5' : 'Z6';
      rtSet('fam', altra);
      const dopo = {prog:currentProt.prog, fam:currentProt.fam, atteso:PROG_DI_FAM[altra], pAcceso: ((document.querySelector('#regola .rcprog .rcch.on b') || {}).textContent || '')};
      rtSet('fam', prima.fam);
      return {prima, dopo, ritorno:{prog:currentProt.prog, fam:currentProt.fam}}; });
    tac.t('v204 · toccando una famiglia Z il programma diventa quello della famiglia, e ritoccando la Z della proposta torna il suo P',
      z.dopo.prog === z.dopo.atteso && z.dopo.pAcceso === z.dopo.atteso
      && z.ritorno.prog === z.prima.prog && z.ritorno.fam === z.prima.fam, JSON.stringify(z));
    /* massaggio completo o solo airbag: il solo airbag si sceglie col suo
       tasto; v205 · la 4D a 0 non cambia il programma */
    const t = await p.evaluate(() => {
      const st = () => ({prog:currentProt.prog, D:currentProt.S.fourD, leg:currentProt.S.polpacci | 0, foot:currentProt.S.plantari | 0, aria:!!currentProt.soloAria,
        on:((document.querySelector('#regola .rp-tp.on b') || {}).textContent || ''), era:((document.querySelector('#regola .rp-tp.era b') || {}).textContent || ''),
        testa:((document.querySelector('.ps-tipo .ps-v') || {}).textContent || ''),
        dFermo: !!document.querySelector('#regola .rp-dial.fermo[data-anc="D"]'), nome: nomeProt(currentProt)});
      const o = {prima: st()};
      rtSet('D', 0); o.d0 = st();
      /* il nome cambia con la 4D a 0, e rileggendolo torna lo stesso programma con la 4D a 0 */
      const r = MOTORE.daNome(o.d0.nome); o.riletto = r ? {prog:r.prog, D:r.S.fourD} : null;
      rtSet('D', o.prima.D); o.dTorna = st();
      document.querySelector('#regola .rp-tp.aria').click(); o.tastoAria = st();
      rtSet('leg'); o.leg = st();
      rtSet('D', 3); o.d3 = st();
      document.querySelector('#regola .rp-tp.completo').click(); o.tastoCompleto = st();
      rtSet('prog', 'P23'); o.p23 = st(); rtSet('prog', o.prima.prog); o.torna = st();
      o.modifiche = differenze(currentProt);
      return o; });
    tac.t('v205 · a seduta iniziata la 4D a 0 resta nel programma (massaggio completo), e il nome cambia con la 4D a 0',
      t.prima.on === 'Massaggio completo' && t.d0.prog === t.prima.prog && t.d0.D === 0 && t.d0.leg === t.prima.leg && !t.d0.aria
      && t.d0.on === 'Massaggio completo' && !t.d0.era && /Completo/.test(t.d0.testa) && t.dTorna.prog === t.prima.prog && t.dTorna.D === t.prima.D
      && t.d0.nome !== t.prima.nome && t.riletto && t.riletto.prog === t.prima.prog && t.riletto.D === 0, JSON.stringify(t));
    tac.t('v204 · il tasto «Solo airbag» porta alla P23 coi rulli e la 4D fermi; il completo resta segnato «era»',
      t.tastoAria.prog === 'P23' && t.tastoAria.D === 0 && !t.tastoAria.leg && !t.tastoAria.foot && t.tastoAria.aria && t.tastoAria.on === 'Solo airbag'
      && t.tastoAria.era === 'Massaggio completo' && /Solo aria/.test(t.tastoAria.testa) && t.tastoAria.dFermo
      && t.leg.leg === 0 && t.d3.prog === 'P23' && t.d3.D === 0, JSON.stringify(t));
    tac.t('v204 · col tasto «Massaggio completo», o con un altro programma, torna il programma della proposta coi rulli',
      t.tastoCompleto.prog === t.prima.prog && t.tastoCompleto.D === t.prima.D && t.tastoCompleto.leg === t.prima.leg && t.tastoCompleto.on === 'Massaggio completo'
      && t.p23.prog === 'P23' && t.torna.prog === t.prima.prog && !t.modifiche.length, JSON.stringify(t));
    await ctx.close(); }

  /* 17 · v204 · la vetrina conosce tutti e 24 i programmi: senza P06 e P20
     il check-in andava in errore e restava fermo sull'ultima domanda */
  { const misura = {width:1080, height:1920};
    const g = await (async () => { const {ctx, p} = await apri(browser, misura, true);
      const o = await p.evaluate(() => ({prog: Object.fromEntries(Object.keys(PROGRAMS).map(k => [k, PROGRAMS[k].o])), fam: Object.keys(ZFAM)}));
      await ctx.close(); return o; })();
    const ctx = await browser.newContext({viewport:misura, screen:misura, isMobile:true, hasTouch:true, deviceScaleFactor:1});
    const p = await ctx.newPage();
    p.on('pageerror', e => errori.push(e.message));
    await p.addInitScript(d => { try{ if(!localStorage.getItem('zfl_app_v1')) localStorage.setItem('zfl_app_v1', JSON.stringify(d)); }catch(e){} }, archivio(true));
    await p.goto(VETRINA); await p.waitForTimeout(900);
    const v = await p.evaluate(() => ({prog: Object.fromEntries(Object.keys(PROGRAMMI).map(k => [k, PROGRAMMI[k].o])), fam: Object.keys(FAMIGLIE)}));
    const diversi = Object.keys(g.prog).filter(k => v.prog[k] !== g.prog[k]);
    tac.t('v204 · la vetrina ha tutti e 24 i programmi, con gli stessi nomi del gestionale, e tutte le famiglie',
      Object.keys(g.prog).length === 24 && !diversi.length && g.fam.every(z => v.fam.indexOf(z) >= 0), 'diversi: ' + diversi.join(', ') + ' · famiglie: ' + v.fam.join(','));
    const casi = await p.evaluate(() => [['fisico', 'recupero'], ['guida', 'sollievo']].map(([gi, goal]) => {
      startCheck(); D.nome = 'Eliana'; D.cogn = 'Prova'; D.clienteId = 'c1'; passoAvanti();
      Object.assign(D, {activity:'riposo', giornata:gi, zones:['gambe','piedi'], goal, mood:'stanco', pressione:'abituale', aria:'completo'});
      PASSO = passi().length - 1; disegnaPasso();
      let errore = '';
      try{ passoAvanti(); }catch(e){ errore = e.message; }
      return {gi, scena:SCENE, cat:(document.getElementById('dcat') || {}).textContent || '', errore}; }));
    tac.t('v204 · «lavoro fisico» (P06) e «ore alla guida» (P20) col massaggio completo: il check-in si chiude e mostra il protocollo',
      casi.every(c => c.scena === 'done' && !c.errore) && /Muscle Relax Mode|Exercise recovery/.test(casi[0].cat), JSON.stringify(casi));
    await ctx.close(); }

  /* 18 · v206 · la seduta ripresa dopo un riavvio (la spina staccata): i
     tocchi del pannello Regola non cambiavano niente */
  { const misura = {width:1080, height:1920};
    const ctx = await browser.newContext({viewport:misura, screen:misura, isMobile:true, hasTouch:true, deviceScaleFactor:1});
    const p = await ctx.newPage();
    p.on('pageerror', e => errori.push(e.message));
    await p.goto(GESTIONALE);
    await p.evaluate(d => localStorage.setItem('zfl_app_v1', JSON.stringify(d)), archivio(true));
    await p.reload(); await p.waitForTimeout(800);
    await p.evaluate(() => { quizState = {clientId:'c1', activity:'riposo', giornata:'scrivania', goal:'relax', zones:['cervicale'], mood:'stressato', pressione:'media', prefSoloAria:false};
      NAV = [{name:'home'}]; VIEW = {name:'proposal'}; render(); });
    await p.waitForTimeout(400);
    /* il totem si spegne e si riaccende: la seduta si riprende dalla home */
    await p.reload(); await p.waitForTimeout(800);
    const r = await p.evaluate(() => {
      riapriSeduta('c1', 'registra'); pTab('regola');
      const prima = {ripresa: !!VIEW.ripresa, D: currentProt.S.fourD, nome: nomeProt(currentProt)};
      document.querySelector('#regola [data-anc="D-piu"]').click();
      const dopo = {D: currentProt.S.fourD, nome: nomeProt(currentProt), quadrante: (document.querySelector('#regola .rp-dial[data-anc="D"] b') || {}).textContent,
        salvata: ((aperte()[0] || {}).prot || {S:{}}).S.fourD};
      return {prima, dopo}; });
    await p.reload(); await p.waitForTimeout(800);
    const dopoRiavvio = await p.evaluate(() => { riapriSeduta('c1', 'registra'); return currentProt.S.fourD; });
    tac.t('v206 · nella seduta ripresa dopo un riavvio il pannello Regola cambia davvero la seduta (4D, nome) e la modifica resta',
      r.prima.ripresa && r.dopo.D === r.prima.D + 1 && r.dopo.nome !== r.prima.nome && r.dopo.quadrante === String(r.prima.D + 1)
      && r.dopo.salvata === r.prima.D + 1 && dopoRiavvio === r.prima.D + 1, JSON.stringify({r, dopoRiavvio}));
    await ctx.close(); }

  /* 19 · v207 · alta e bassa su due binari separati; i minuti restano tutti
     e si registra il minuto esatto; il Foot Roller parte dal livello 1 */
  { const {ctx, p} = await apri(browser, {width:1080, height:1920}, true);
    p.on('pageerror', e => errori.push(e.message));
    const r = await p.evaluate(() => {
      window.__t = 1e7; TM_NOW = () => window.__t;
      quizState = {clientId:'c1', activity:'riposo', giornata:'scrivania', goal:'sollievo', zones:['cervicale','lombare'], mood:'stanco', pressione:'media', prefSoloAria:false};
      NAV = [{name:'home'}]; VIEW = {name:'proposal'}; render();
      if(!currentProt.manualRef) rtRif('up', 'on'); if(!currentProt.manualBasso) rtRif('dn', 'on');
      const T = currentProt.S.timer, o = {T};
      /* la bassa da sola parte al suo minuto, non a quello dell'alta */
      rtRif('up', 'on'); o.bassaDaSola = currentProt.manualBasso.da; rtRif('up', 'on');
      const lista = lato => [...document.querySelectorAll('#regola [data-anc^="' + lato + '-da-"]')];
      document.getElementById('qd-tempo').click(); pTab('regola');
      TM.acc = 5*60 + 5; TM.t0 = TM_NOW(); tmTick();
      rtRif('up', 'ora'); o.alta = currentProt.manualRef.da; TM.ack['refa'] = 1;
      TM.acc = 7*60 + 5; TM.t0 = TM_NOW(); tmTick(); render();
      rtRif('dn', 'ora'); o.bassa = currentProt.manualBasso.da; o.faseBassa = tmStato(tmEl()).fase + ' ' + (tmStato(tmEl()).e || {}).id; TM.ack['basa'] = 1;
      o.altaDopoBassa = currentProt.manualRef.da;
      TM.acc = 9*60 + 5; TM.t0 = TM_NOW(); tmTick(); render();
      o.listaAlta = lista('up').length; o.sceltaAlta = (lista('up').find(x => x.classList.contains('on')) || {}).textContent;
      o.tastiAdesso = [...document.querySelectorAll('#regola .rcora')].length;
      o.accesa = [...document.querySelectorAll('#regola .rcora-ok')].map(x => x.textContent).join(' | ');
      /* il minuto esatto in cui l'alta e' stata accesa: 4, e il timer non la richiede */
      rtRif('up', 'da', 4); o.altaEsatta = currentProt.manualRef.da; o.faseDopo = tmStato(tmEl()).fase;
      return o; });
    tac.t('v207 · la bassa ha il suo minuto anche senza l\'alta (non dipende dall\'altra)', r.bassaDaSola === r.T - 5, JSON.stringify(r));
    tac.t('v207 · «adesso» sull\'alta e poi sulla bassa: ognuna tiene il suo minuto, senza contrasti',
      r.alta === 5 && r.bassa === 7 && r.altaDopoBassa === 5 && r.faseBassa === 'attiva bas', JSON.stringify(r));
    tac.t('v207 · a seduta in corso la lista dei minuti resta intera col minuto scelto acceso, e sulle rifiniture partite non c\'è «Accendila adesso»',
      r.listaAlta === r.T - 1 && r.sceltaAlta === (r.T - 5) + ':00' && r.tastiAdesso === 0 && /mancavano 15:00/.test(r.accesa), JSON.stringify(r));
    tac.t('v207 · si registra il minuto esatto (anche passato) e il timer non chiede di riaccenderla',
      r.altaEsatta === 4 && r.faseDopo !== 'attiva', JSON.stringify(r));
    const f = await p.evaluate(() => {
      TM = null; tmSalva && tmSalva();
      quizState = {clientId:'c1', activity:'riposo', giornata:'tranquilla', goal:'drenaggio', zones:['gambe','piedi'], mood:'stanco', pressione:'media', prefSoloAria:false};
      RT = null; NAV = [{name:'home'}]; VIEW = {name:'proposal', ptab:'regola'}; render();
      const st = () => ({acceso: currentProt.S.plantari | 0, livello: piediDi(currentProt), pannello: ((document.querySelector('#regola .rcfoot .opt.on') || {}).textContent || '')});
      const o = {proposta: st()};
      rtSet('piedi', 0); o.spento = st();
      rtSet('foot'); o.riacceso = st();
      return o; });
    tac.t('v207 · il Foot Roller acceso parte dal livello 1; «spento» lo spegne e riacceso torna a livello 1',
      f.proposta.acceso === 1 && f.proposta.livello === 1 && f.proposta.pannello === 'livello 1'
      && f.spento.acceso === 0 && f.spento.livello === 0 && f.riacceso.acceso === 1 && f.riacceso.livello === 1, JSON.stringify(f));
    await ctx.close(); }

  tac.t('nessun errore di pagina', !errori.length, errori.join(' | '));
  return tac;
};
