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
.hc-log{display:grid;gap:8px}.hc-log:empty{display:none}.hc-u{justify-self:end;max-width:88%;background:#45574C;color:#fff;border-radius:14px 14px 4px 14px;padding:9px 12px;font-size:15px;line-height:1.45;white-space:pre-wrap}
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
    el.innerHTML = `<div class="hc">${ex.length ? `<div class="hc-ex">${ex.map((q) => `<button type="button">${esc(q)}</button>`).join('')}</div>` : ''}<div class="hc-log" aria-live="polite"></div><div class="hc-extra"></div>
<form class="hc-row"><label class="sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Tu duda</label><textarea maxlength="600" placeholder="Escribe tu duda…" enterkeyhint="send"></textarea><button type="submit">Enviar</button></form>
<div class="hc-tail"></div><p class="hc-err" hidden></p><p class="hc-ft">Respuesta automática a partir de las guías de Hera: no es un diagnóstico. Si es urgente, llama al 112. No guardamos tu pregunta.</p></div>`;
    const log = el.querySelector('.hc-log'), extra = el.querySelector('.hc-extra'), form = el.querySelector('.hc-row'), ta = form.querySelector('textarea'), btn = form.querySelector('button'), errEl = el.querySelector('.hc-err'), exEl = el.querySelector('.hc-ex'), tail = el.querySelector('.hc-tail');
    const bubble = (x) => {
      const u = `<div class="hc-u">${esc(x.q)}</div>`;
      if (!x.a) return u;
      if (x.kind === 'alarm') return `${u}<div class="hc-a hc-al"><p>${esc(x.a)}</p></div>`;
      const tag = x.kind === 'offtopic' ? 'SOLO PREGUNTAS DE SALUD' : x.kind === 'outside' ? 'NO LO TENEMOS EN LAS GUÍAS' : x.beta ? 'BETA · TEXTO DE LA GUÍA' : 'SEGÚN LAS GUÍAS DE HERA';
      return `${u}<div class="hc-a"><span class="hc-tag">${tag}</span>${x.beta ? '<p class="hc-beta">El asistente está en pruebas: esta vez te mostramos lo que dice la guía.</p>' : ''}<p>${esc(x.a)}</p>${x.src ? `<p class="hc-src">Fuente: <a href="${esc(x.src.url)}">${esc(x.src.title)}</a></p>` : ''}</div>`;
    };
    const handBtn = () => { const p = st.pro || 'gineco'; return `<button type="button" class="hc-hand"><img src="/portada/equipo/${IMG[p]}.jpg?v=3" alt="" width="38" height="38"><span><b>Que me lo responda ${NAME[p]}</b>Le pasamos esta conversación. Si es algo rápido, gratis; la respuesta completa, 5 €.</span></button>`; };
    const mailCard = (gate) => `<div class="hc-card ${gate ? 'hc-gate' : 'hc-mail'}"><b>${gate ? 'Para seguir, déjanos tu correo' : '¿Te lo mandamos al correo?'}</b><span>${gate ? 'Te mandamos la conversación y puedes seguir preguntando.' : 'Para tenerlo a mano. En 2 días te preguntamos una sola vez qué tal.'}</span><input type="email" inputmode="email" autocomplete="email" placeholder="Tu correo" value="${esc(ls.get('hera-ask-email'))}"><label class="hc-ok"><input type="checkbox"><span>Acepto que Hera me envíe esta conversación y un correo de seguimiento. <a href="/privacy.html#chat">Privacidad</a></span></label><button type="button" class="hc-go">${gate ? 'Seguir' : 'Enviármelo'}</button>${gate ? '' : '<button type="button" class="hc-x">Ahora no</button>'}</div>`;
    // Correo, versión compacta (1 dic, Noza): una línea bajo la caja de escribir; el correo y la casilla solo al pulsarla
    const mailLine = () => (st.mailOpen
      ? `<div class="hc-mc hc-card"><div class="hc-mrow"><input type="email" inputmode="email" autocomplete="email" placeholder="Tu correo" value="${esc(ls.get('hera-ask-email'))}"><button type="button" class="hc-go">Mandar</button></div><label class="hc-ok"><input type="checkbox"><span>Acepto que Hera me envíe esta conversación y un correo de seguimiento. <a href="/privacy.html#chat">Privacidad</a></span></label></div>`
      : '<p class="hc-ml">¿Te lo mandamos al correo? <button type="button" class="hc-ml-b">Enviármelo</button></p>');
    const render = () => {
      log.innerHTML = st.convo.map(bubble).join('');
      if (exEl) exEl.hidden = st.convo.length > 0;
      const asked = st.convo.filter((x) => x.a).length;
      const gate = !hasMail() && asked >= FREE;
      form.hidden = gate;
      let h = '';
      if (asked && st.mailed) h += '<p class="hc-done">Te hemos mandado la conversación al correo.</p>';
      if (gate) h += mailCard(true);
      if (asked && st.convo.some((x) => x.a && x.kind !== 'offtopic')) h += handBtn();
      extra.innerHTML = h;
      tail.innerHTML = asked && !gate && !hasMail() ? mailLine() : '';
      wire();
    };
    function wire() {
      extra.querySelector('.hc-hand')?.addEventListener('click', () => {
        const p = st.pro || 'gineco';
        hit('clic:chat_profesional');
        const txt = `Le he preguntado al chat de Hera:\n${st.convo.map((x) => `- ${x.q}`).join('\n')}\n\nMi caso: `;
        ls.set('hera-ask-prefill', JSON.stringify({ text: txt.slice(0, 1800), at: Date.now() }));
        location.href = `/?web=1&desde=chat#preguntar-${p}`;
      });
      tail.querySelector('.hc-ml-b')?.addEventListener('click', () => { st.mailOpen = true; save(); render(); hit('clic:chat_correo'); tail.querySelector('input[type=email]')?.focus(); });
      const card = extra.querySelector('.hc-card') || tail.querySelector('.hc-card');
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
