// Chat de Hera (1 dic). Se monta en cualquier <div data-hera-chat data-from="portada|guia:slug">. Pregunta sin dar nada;
// el servicio responde (de momento sin IA, con el texto de las guías). Tras la primera respuesta ofrece mandarla al correo
// (con permiso) y pasar la conversación a la profesional, que la recibe ya escrita en la consulta de siempre.
// 3 preguntas sin correo; para seguir, el correo. La conversación vive solo en este navegador (sessionStorage).
// Modo equipo (hera-equipo = 1): funciona igual, pero el servicio no lo cuenta. Sin cookies.
(() => {
  const API = 'https://hera-consultas.tempcheck-app.workers.dev';
  const FREE = 3;
  const NAME = { gineco: 'Gonzalo', matrona: 'Marina', pediatra: 'Lucía' };
  const IMG = { gineco: 'gonzalo', matrona: 'marina', pediatra: 'lucia' };
  const ls = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } } };
  const ss = { get: (k) => { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } } };
  const team = ls.get('hera-equipo') === '1';
  // De qué enlace propio viene (?via=…, guardado 30 días por la web): para contar las preguntas del correo «Ya puedes preguntar a Hera»
  const via = (() => { try { const r = JSON.parse(ls.get('hera-via') || 'null'); return r && /^[a-z0-9_]{1,20}$/.test(r.v) && Date.now() - r.at < 30 * 86400000 ? r.v : ''; } catch { return ''; } })();
  const off = team || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const hit = (e) => { if (!off) fetch(`${API}/hit`, { method: 'POST', body: JSON.stringify({ e }), keepalive: true }).catch(() => {}); };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isEmail = (e) => /^[^\s@<>()",;]+@[^\s@<>()",;]+\.[a-z]{2,24}$/i.test(e.trim());
  const CSS = `.hc{background:#fff;border:1px solid #E5E1D8;border-radius:14px;padding:14px;text-align:left;font-family:Inter,system-ui,sans-serif;color:#2F3631}
.hc-ex{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.hc-ex button{font:13px Inter,sans-serif;border:1px solid #E5E1D8;border-radius:999px;padding:7px 11px;color:#45574C;background:#FAF9F4;cursor:pointer;text-align:left}
.hc-log{display:grid;gap:8px;align-content:start}.hc-log:empty{display:none}.hc-u{justify-self:end;max-width:88%;background:#45574C;color:#fff;border-radius:14px 14px 4px 14px;padding:9px 12px;font-size:15px;line-height:1.45;white-space:pre-wrap}
.hc-a{max-width:94%;background:#F3F1EA;border-radius:14px 14px 14px 4px;padding:10px 12px;font-size:15px;line-height:1.5}.hc-a p{margin:0}.hc-tag{display:inline-block;font-size:10.5px;font-weight:600;letter-spacing:.05em;color:#6E6C67;background:#E8E4DA;border-radius:5px;padding:2px 6px;margin-bottom:6px}
.hc-beta{font-size:12.5px;color:#8A7045;margin:0 0 6px!important}.hc-src{margin-top:6px!important;font-size:13px;color:#6E6C67}.hc-src a{color:#45574C;font-weight:600}.hc-al{background:#FCEAE6;color:#8C1D18;font-weight:600}.hc-wait{color:#6E6C67;font-size:14px}
.hc-row{display:flex;gap:8px;margin-top:10px}.hc-row textarea{flex:1;min-width:0;font:16px/1.4 Inter,sans-serif;border:1px solid #CFCAC0;border-radius:10px;padding:11px 12px;resize:none;height:48px;background:#fff;color:#2F3631}
.hc-row button,.hc-go{font:600 15px Inter,sans-serif;background:#45574C;color:#fff;border:0;border-radius:10px;padding:0 16px;min-height:48px;cursor:pointer}.hc-row button:disabled,.hc-go:disabled{opacity:.55}
.hc-card{border-radius:12px;padding:12px;display:grid;gap:8px;margin-top:10px}.hc-card b{font-size:15px}.hc-card span{font-size:13.5px;color:#4F4E49;line-height:1.4}.hc-mail{background:#DCEBE4}.hc-gate{background:#F6E0E2}
.hc-card input[type=email]{font:16px Inter,sans-serif;border:1px solid #CFCAC0;border-radius:10px;padding:11px 12px;width:100%;background:#fff;min-height:48px}.hc-card input.bad{border-color:#B3261E}
.hc-ok{display:grid;grid-template-columns:18px 1fr;gap:8px;font-size:12.5px;line-height:1.4;color:#4F4E49;cursor:pointer}.hc-ok input{width:17px;height:17px;margin:1px 0 0;accent-color:#45574C}.hc-ok a{color:#45574C}.hc-ok.bad span{color:#B3261E}
.hc-ml{margin:8px 0 0;font-size:13.5px;color:#6E6C67}.hc-ml-b{background:none;border:0;padding:0;font:600 13.5px Inter,sans-serif;color:#45574C;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.hc-mc{background:#F3F1EA!important;padding:10px!important;gap:6px!important;margin-top:8px!important}.hc-mrow{display:flex;gap:6px}.hc-mrow input{flex:1;min-width:0;font:16px Inter,sans-serif;border:1px solid #CFCAC0;border-radius:10px;padding:10px 12px;background:#fff;min-height:44px}.hc-mrow input.bad{border-color:#B3261E}.hc-mrow .hc-go{min-height:44px;padding:0 14px}
.hc-x{justify-self:start;background:none;border:0;padding:0;font:13px Inter,sans-serif;color:#6E6C67;text-decoration:underline;cursor:pointer}
.hc-hand{display:flex;align-items:center;gap:10px;width:100%;border:1px solid #E5E1D8;background:#fff;border-radius:12px;padding:10px 12px;margin-top:10px;cursor:pointer;text-align:left;font:inherit;color:inherit}.hc-hand img{width:38px;height:38px;border-radius:50%;flex:none;object-fit:cover}.hc-hand span{font-size:13px;line-height:1.35;color:#6E6C67}.hc-hand b{display:block;font-size:15px;color:#45574C}
.hc-hand em{margin-left:auto;font-style:normal;font-weight:600;color:#45574C}.hc-direct{display:block;margin:8px 0 0;font-size:13.5px;font-weight:600;color:#45574C;text-decoration:underline;text-underline-offset:3px}
.hc-pq{font-weight:600;font-size:14px;margin:10px 0 6px!important}.hc-pq:first-of-type{margin-top:6px!important}.hc-ch{display:flex;flex-wrap:wrap;gap:6px}.hc-ch button{font:13.5px Inter,sans-serif;border:1px solid #D9D3C3;background:#fff;color:#2F3631;border-radius:999px;padding:7px 11px;cursor:pointer}.hc-ch button[aria-pressed=true]{background:#45574C;border-color:#45574C;color:#fff}
.hc-a input[type=text],.hc-a input[type=email]{font:16px Inter,sans-serif;border:1px solid #CFCAC0;border-radius:10px;padding:10px 12px;width:100%;background:#fff;min-height:44px;color:#2F3631;box-sizing:border-box}.hc-a input.bad{border-color:#B3261E}
.hc-a .hc-go{width:100%;margin-top:12px;display:grid;justify-items:center;padding:10px 16px}.hc-a .hc-go small{font-weight:400;font-size:12.5px;opacity:.85}.hc-a .hc-x{display:block;margin:8px auto 0}.hc-a .hc-ok{margin-top:10px}
.hc-pa{max-width:100%!important}
.hc-hl{display:flex;align-items:center;gap:8px;width:calc(100% + 24px);margin:10px -12px -10px;padding:9px 12px;border:0;border-top:1px solid #E5E1D8;background:none;border-radius:0 0 14px 4px;font:600 14.5px Inter,sans-serif;color:#45574C;cursor:pointer;text-align:left}.hc-hl img{width:24px;height:24px;border-radius:50%;object-fit:cover;flex:none}.hc-hl em{margin-left:auto;font-style:normal}.hc-hl:hover{background:#ECE9E0}
.hc-row textarea{border-radius:24px!important;padding:11px 16px!important}.hc-row button{width:48px;padding:0!important;border-radius:50%!important;display:grid;place-items:center;flex:none}
.hc-ft{text-align:center;font-size:11.5px!important;margin-top:7px!important}.hc-tail .hc-ml{margin:0 0 8px}
.hc [hidden]{display:none!important}
.hc-ft{margin:10px 0 0;font-size:12px;color:#8A8A8E;line-height:1.45}.hc-done{background:#DCEBE4;border-radius:10px;padding:10px 12px;font-size:14px;margin-top:10px}.hc-err{color:#B3261E;font-size:13.5px;margin:6px 0 0}`;

  function mount(el) {
    if (el.dataset.ready) return; el.dataset.ready = '1';
    if (!document.getElementById('hc-css')) { const st = document.createElement('style'); st.id = 'hc-css'; st.textContent = CSS; document.head.append(st); }
    const from = el.dataset.from || 'portada';
    const ex = (() => { try { return JSON.parse(el.dataset.chatEx || '[]'); } catch { return []; } })();
    const KEY = `hera-chat:${from}`;
    let st = ss.get(KEY) || { convo: [], pro: el.dataset.pro || '', mailed: false, mailDismissed: false };
    const save = () => ss.set(KEY, st);
    const hasMail = () => st.mailed || !!ls.get('hera-chat-mail');
    el.innerHTML = `<div class="hc">${ex.length ? `<div class="hc-ex">${ex.map((q) => `<button type="button">${esc(q)}</button>`).join('')}</div>` : ''}<div class="hc-tail"></div><div class="hc-log" aria-live="polite"></div><div class="hc-extra"></div>
<form class="hc-row"><label class="sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Tu duda</label><textarea maxlength="600" placeholder="Escribe tu duda…" enterkeyhint="send"></textarea><button type="submit" aria-label="Enviar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>
<p class="hc-err" hidden></p><p class="hc-ft">No es un diagnóstico · Urgencias: 112</p></div>`;
    const log = el.querySelector('.hc-log'), extra = el.querySelector('.hc-extra'), form = el.querySelector('.hc-row'), ta = form.querySelector('textarea'), btn = form.querySelector('button'), errEl = el.querySelector('.hc-err'), exEl = el.querySelector('.hc-ex'), tail = el.querySelector('.hc-tail');
    const bubble = (x, hand) => {
      const u = `<div class="hc-u">${esc(x.q)}</div>`;
      if (!x.a) return u;
      if (x.kind === 'alarm') return `${u}<div class="hc-a hc-al"><p>${esc(x.a)}</p></div>`;
      const tag = x.kind === 'offtopic' ? 'SOLO PREGUNTAS DE SALUD' : x.kind === 'outside' ? 'NO LO TENEMOS EN LAS GUÍAS' : x.beta ? 'BETA · TEXTO DE LA GUÍA' : 'SEGÚN LAS GUÍAS DE HERA';
      return `${u}<div class="hc-a"><span class="hc-tag">${tag}</span>${x.beta ? '<p class="hc-beta">El asistente está en pruebas: esta vez te mostramos lo que dice la guía.</p>' : ''}<p>${esc(x.a)}</p>${x.src ? `<p class="hc-src">Fuente: <a href="${esc(x.src.url)}">${esc(x.src.title)}</a></p>` : ''}${hand ? handLine() : ''}</div>`;
    };
    const ROLE = { gineco: 'Ginecólogo', matrona: 'Matrona', pediatra: 'Pediatra' };
    // Chat más limpio (Noza, 2 dic): pasar a la profesional es una línea al pie de la última respuesta
    const handLine = () => { const p = st.pro || 'gineco'; return `<button type="button" class="hc-hl"><img src="/portada/equipo/${IMG[p]}.jpg?v=3" alt="" width="24" height="24"><span>¿Quieres que te lo mire ${NAME[p]}?</span><em aria-hidden="true">→</em></button>`; };
    // Pasar a la profesional dentro del chat (Noza, 2 dic): datos que faltan → correo → enviar con /ask, como el formulario
    const lastQA = () => [...st.convo].reverse().find((x) => x.a && x.kind !== 'offtopic' && x.kind !== 'alarm') || st.convo[st.convo.length - 1] || {};
    const handHtml = () => {
      const h = st.hand; const p = h.pro; const n = NAME[p];
      let out = `<div class="hc-u">Quiero que me lo mire ${n}</div>`;
      if (h.step === 'cargando') return `${out}<div class="hc-a hc-wait">Un momento…</div>`;
      const ansTxt = h.answers?.filter((x) => x.a).map((x) => x.a).join(' · ');
      if (h.step === 'datos') {
        return `${out}<div class="hc-a hc-pa hc-datos"><p>Para que ${n} te responda bien, cuéntanos ${h.preguntas.length === 1 ? 'una cosa' : h.preguntas.length === 2 ? 'dos cosas' : 'tres cosas'}:</p>${h.preguntas.map((pq, i) => `<p class="hc-pq" id="hc-pq-${i}">${esc(pq.q)}</p>${pq.opts.length ? `<div class="hc-ch" role="group" aria-labelledby="hc-pq-${i}">${pq.opts.map((o) => `<button type="button" data-i="${i}" aria-pressed="${h.answers[i]?.a === o}">${esc(o)}</button>`).join('')}</div>` : `<input type="text" data-i="${i}" maxlength="80" aria-labelledby="hc-pq-${i}" value="${esc(h.answers[i]?.a || '')}">`}`).join('')}<button type="button" class="hc-go hc-seguir">Seguir</button><button type="button" class="hc-x hc-saltar">Seguir sin añadir nada</button></div>`;
      }
      if (ansTxt) out += `<div class="hc-u">${esc(ansTxt)}</div>`;
      if (h.step === 'alarma') return `${out}<div class="hc-a hc-al"><p>${esc(h.alarm)}</p></div>`;
      if (h.step === 'correo') return `${out}<div class="hc-a hc-pa"><p>${ansTxt ? 'Gracias. ' : ''}¿A qué correo te contesta ${n}?</p><input type="email" inputmode="email" autocomplete="email" placeholder="Tu correo" value="${esc(ls.get('hera-ask-email'))}" style="margin-top:8px"><label class="hc-ok"><input type="checkbox"><span>Acepto que Hera guarde mi consulta para que ${n} la responda. <a href="/privacy.html">Privacidad</a></span></label><button type="button" class="hc-go hc-enviar">Enviar a ${n}<small>Enviarla es gratis · si hace falta más, 5 €</small></button></div>`;
      if (h.step === 'guardada') return `${out}<div class="hc-done"><b>Casi está.</b> Te hemos mandado un correo para terminar de enviársela a ${n}.</div>`;
      return `${out}<div class="hc-done"><b>Enviada a ${n}.</b> Te contesta por correo en menos de 24 h. Le hemos pasado tu duda${ansTxt ? ', los datos' : ''} y lo que te respondimos aquí, para que no tengas que repetir nada.</div><div class="hc-a"><p>Mientras tanto, puedes seguir preguntando aquí. Si empeora o es urgente, ve a urgencias o llama al 112.</p></div>`;
    };
    const askText = () => {
      const h = st.hand; const x = h.base || {};
      const others = st.convo.filter((c) => c.a && c.q !== x.q).map((c) => `- ${c.q}`);
      const datos = h.preguntas.length ? `\n\nDatos que le pedimos en el chat:\n${h.preguntas.map((pq, i) => `- ${pq.q} ${h.answers[i]?.a || '(no contestó)'}`).join('\n')}` : '';
      const head = `${x.q || ''}${datos}${others.length ? `\n\nAntes también preguntó al chat:\n${others.slice(-3).join('\n')}` : ''}`;
      const ans = x.a ? `\n\nLo que ya le respondió el chat de Hera (${x.beta ? 'texto de la guía' : 'según las guías'}):\n${x.a}` : '';
      return (head + ans).slice(0, 1990);
    };
    const mailCard = (gate) => `<div class="hc-card ${gate ? 'hc-gate' : 'hc-mail'}"><b>${gate ? 'Para seguir, déjanos tu correo' : 'Te mandamos la conversación'}</b><span>${gate ? 'Te mandamos la conversación y puedes seguir preguntando.' : 'Para tenerlo a mano. En 2 días te preguntamos una sola vez qué tal.'}</span><input type="email" inputmode="email" autocomplete="email" placeholder="Tu correo" value="${esc(ls.get('hera-ask-email'))}"><label class="hc-ok"><input type="checkbox"><span>Acepto que Hera me envíe esta conversación y un correo de seguimiento. <a href="/privacy.html#chat">Privacidad</a></span></label><button type="button" class="hc-go">${gate ? 'Seguir' : 'Enviármelo'}</button>${gate ? '' : '<button type="button" class="hc-x">Ahora no</button>'}</div>`;
    // Correo, versión compacta (1 dic, Noza): una línea bajo la caja de escribir; el correo y la casilla solo al pulsarla
    const mailLine = () => (st.mailOpen
      ? `<div class="hc-mc hc-card"><div class="hc-mrow"><input type="email" inputmode="email" autocomplete="email" placeholder="Tu correo" value="${esc(ls.get('hera-ask-email'))}"><button type="button" class="hc-go">Mandar</button></div><label class="hc-ok"><input type="checkbox"><span>Acepto que Hera me envíe esta conversación y un correo de seguimiento. <a href="/privacy.html#chat">Privacidad</a></span></label></div>`
      : '<p class="hc-ml">¿Te lo mandamos al correo? <button type="button" class="hc-ml-b">Enviármelo</button></p>');
    const mailBtns = () => document.querySelectorAll(`[data-hc-mail="${from}"]`);
    const render = () => {
      if (exEl) exEl.hidden = st.convo.length > 0;
      const asked = st.convo.filter((x) => x.a).length;
      const gate = !hasMail() && asked >= FREE;
      const handBusy = st.hand && ['cargando', 'datos', 'correo'].includes(st.hand.step);
      form.hidden = gate || !!handBusy;
      // Última respuesta donde ofrecer a la profesional (no en alarmas ni preguntas que no son de salud)
      let hi = -1; if (!st.hand) st.convo.forEach((x, i) => { if (x.a && x.kind !== 'alarm' && x.kind !== 'offtopic') hi = i; });
      let h = st.convo.map((x, i) => bubble(x, i === hi)).join('');
      if (asked && st.mailed) h += '<p class="hc-done">Te hemos mandado la conversación al correo.</p>';
      if (st.hand) h += handHtml();
      if (gate) h += mailCard(true);
      else if (st.mailOpen && !hasMail()) h += mailCard(false);
      log.innerHTML = h;
      // Sobre para mandarse la conversación: botón de fuera (cabecera de la hoja) o, si no hay, un enlace pequeño arriba
      const canMail = asked > 0 && !hasMail() && !gate;
      const ext = mailBtns(); ext.forEach((b) => { b.hidden = !canMail; b.setAttribute('aria-pressed', String(!!st.mailOpen)); });
      tail.innerHTML = !ext.length && canMail && !st.mailOpen ? '<p class="hc-ml"><button type="button" class="hc-ml-b">Mandarme la conversación por correo</button></p>' : '';
      wire();
    };
    const openMail = () => { if (!st.convo.some((x) => x.a) || hasMail()) return; st.mailOpen = !st.mailOpen; save(); render(); if (st.mailOpen) { hit('clic:chat_correo'); const c = log.querySelector('.hc-mail'); c?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); c?.querySelector('input[type=email]')?.focus({ preventScroll: true }); } };
    mailBtns().forEach((b) => b.addEventListener('click', openMail));
    function wire() {
      log.querySelector('.hc-hl')?.addEventListener('click', () => startHand());
      wireHand();
      tail.querySelector('.hc-ml-b')?.addEventListener('click', openMail);
      log.querySelector('.hc-mail .hc-x')?.addEventListener('click', () => { st.mailOpen = false; save(); render(); });
      const card = log.querySelector('.hc-card.hc-gate, .hc-card.hc-mail');
      if (!card) return;
      const mail = card.querySelector('input[type=email]'), ok = card.querySelector('.hc-ok input'), go = card.querySelector('.hc-go');
      ok.addEventListener('change', () => ok.closest('.hc-ok').classList.remove('bad'));
      go.addEventListener('click', async () => {
        const v = mail.value.trim();
        if (!isEmail(v)) { mail.classList.add('bad'); mail.focus(); return; }
        mail.classList.remove('bad');
        if (!ok.checked) { ok.closest('.hc-ok').classList.add('bad'); return; }
        go.disabled = true;
        try {
          const r = await fetch(`${API}/chat/correo`, { method: 'POST', body: JSON.stringify({ email: v, consent: true, pro: st.pro || 'gineco', convo: st.convo.filter((x) => x.a).map(({ q, a, src }) => ({ q, a, src })), ...(team ? { t: 1 } : {}) }) });
          if (!r.ok) throw new Error();
        } catch { go.disabled = false; errEl.hidden = false; errEl.textContent = 'No se ha podido enviar. Inténtalo en un momento.'; return; }
        errEl.hidden = true;
        ls.set('hera-ask-email', v); ls.set('hera-chat-mail', '1');
        st.mailed = true; save(); render();
      });
    }
    async function startHand() {
      const p = st.pro || 'gineco'; const base = lastQA();
      hit('clic:chat_profesional');
      st.hand = { pro: p, step: 'cargando', base: { q: base.q, a: base.a, beta: !!base.beta }, preguntas: [], answers: [] }; save(); render();
      try {
        const r = await fetch(`${API}/chat/datos`, { method: 'POST', body: JSON.stringify({ q: base.q, a: base.a || '', pro: p, ...(team ? { t: 1 } : {}) }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error();
        st.hand.preguntas = Array.isArray(j.preguntas) ? j.preguntas : [];
      } catch { st.hand.preguntas = []; }
      st.hand.answers = st.hand.preguntas.map((pq) => ({ q: pq.q, a: '' }));
      st.hand.step = st.hand.preguntas.length ? 'datos' : 'correo';
      save(); render(); log.querySelector('.hc-datos, .hc-pa')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    function wireHand() {
      const h = st.hand; if (!h) return;
      log.querySelectorAll('.hc-ch button').forEach((b) => b.addEventListener('click', () => {
        const i = Number(b.dataset.i); h.answers[i].a = h.answers[i].a === b.textContent ? '' : b.textContent; save();
        b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b && !!h.answers[i].a)));
      }));
      log.querySelectorAll('.hc-datos input[type=text]').forEach((inp) => inp.addEventListener('input', () => { h.answers[Number(inp.dataset.i)].a = inp.value.trim().slice(0, 80); save(); }));
      const next = async (skip) => {
        if (skip) h.answers.forEach((x) => { x.a = ''; });
        hit(skip ? 'clic:chat_pasa_sin_datos' : 'clic:chat_pasa_datos');
        if (!skip && h.answers.some((x) => x.a)) {
          try {
            const r = await fetch(`${API}/chat/datos`, { method: 'POST', body: JSON.stringify({ q: h.base.q, pro: h.pro, answers: h.answers, ...(team ? { t: 1 } : {}) }) });
            const j = await r.json().catch(() => ({}));
            if (j.alarm) { h.alarm = j.alarm; h.step = 'alarma'; save(); render(); return; }
          } catch { /* sin comprobación: sigue */ }
        }
        h.step = 'correo'; save(); render(); log.querySelector('.hc-pa input[type=email]')?.focus();
      };
      log.querySelector('.hc-seguir')?.addEventListener('click', () => next(false));
      log.querySelector('.hc-saltar')?.addEventListener('click', () => next(true));
      const go = log.querySelector('.hc-enviar'); if (!go) return;
      const mail = go.parentElement.querySelector('input[type=email]'), ok = go.parentElement.querySelector('.hc-ok input');
      ok.addEventListener('change', () => ok.closest('.hc-ok').classList.remove('bad'));
      go.addEventListener('click', async () => {
        const v = mail.value.trim();
        if (!isEmail(v)) { mail.classList.add('bad'); mail.focus(); return; }
        mail.classList.remove('bad');
        if (!ok.checked) { ok.closest('.hc-ok').classList.add('bad'); return; }
        go.disabled = true; errEl.hidden = true;
        const extraFields = (() => { try { return window.heraAskExtra?.() || null; } catch { return null; } })() || { val: true, ...(via ? { via } : {}) };
        try {
          const r = await fetch(`${API}/ask`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: v, to: h.pro, text: askText(), context: '', situation: '', website: '', desde: 'chat', follow: false, ...(/^[0-9A-F]{4}$/.test(window.heraP || '') ? { p: window.heraP } : {}), ...(team ? { team: true } : {}), ...extraFields, val: true }) });
          const j = await r.json().catch(() => ({}));
          if (r.status === 429) throw Object.assign(new Error(), { msg: 'Has enviado varias consultas seguidas. Espera unos minutos y vuelve a intentarlo.' });
          if (j.error === 'bad_email') { mail.classList.add('bad'); throw Object.assign(new Error(), { msg: 'Revisa tu correo: parece que no es válido.' }); }
          if (j.ok) { h.step = 'enviada'; h.id = j.id || ''; hit('enviada_chat'); }
          else if (j.limit && j.held) { h.step = 'guardada'; hit('enviada_chat'); }
          else throw new Error();
          ls.set('hera-ask-email', v);
        } catch (e) {
          go.disabled = false; errEl.hidden = false;
          errEl.textContent = e.msg || 'No se ha podido enviar. Inténtalo de nuevo en un rato.'; return;
        }
        save(); render();
      });
    }
    async function ask(q) {
      q = q.trim();
      if (q.length < 3) return;
      errEl.hidden = true;
      st.convo.push({ q }); save(); render();
      log.insertAdjacentHTML('beforeend', '<div class="hc-a hc-wait">Buscando en las guías…</div>');
      btn.disabled = true; ta.value = '';
      try {
        const prev = st.convo.slice(0, -1).filter((x) => x.a && x.kind === 'answer').slice(-2).map(({ q: pq, a }) => ({ q: pq, a }));
        const first = !st.convo.slice(0, -1).some((x) => x.a);
        const r = await fetch(`${API}/chat`, { method: 'POST', body: JSON.stringify({ q, from, prev, ...(via ? { via } : {}), ...(/^[0-9A-F]{4}$/.test(window.heraP || '') ? { p: window.heraP } : {}), ...(first ? { first: 1 } : {}), ...(team ? { t: 1 } : {}) }) });
        const j = await r.json().catch(() => ({}));
        if (r.status === 429) throw Object.assign(new Error(), { msg: 'Has llegado al límite de preguntas de hoy. Si quieres, pásaselo a la profesional.' });
        if (!r.ok || !j.kind) throw new Error();
        Object.assign(st.convo[st.convo.length - 1], { a: j.text, kind: j.kind, src: j.source || null, beta: !!j.beta });
        if (j.pro && j.kind !== 'alarm') st.pro = j.pro;
      } catch (e) {
        st.convo.pop(); ta.value = q;
        errEl.hidden = false; errEl.textContent = e.msg || 'No se ha podido responder. Inténtalo en un momento.';
      }
      btn.disabled = false; save(); render();
    }
    form.addEventListener('submit', (ev) => { ev.preventDefault(); ask(ta.value); });
    ta.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); ask(ta.value); } });
    exEl?.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { hit('clic:chat_ejemplo'); ask(b.textContent); }));
    render();
  }
  const run = () => document.querySelectorAll('[data-hera-chat]').forEach(mount);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
