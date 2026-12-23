/* The page half of the globe: it tells globe-core.js where the visitor is, and places the city names.
   One canvas is shared: it moves between the .voyage stage and the #contact stage. */
const NAMES = ['Arezzo', 'London', 'Beijing', 'Jinan'];

export async function createGlobe({ voyage, stage, contact, contactStage }) {
  const mq = window.matchMedia('(max-width: 899px)');
  const canvas = document.createElement('canvas'); stage.appendChild(canvas);
  const tags = document.createElement('div'); tags.className = 'globe-tags'; stage.appendChild(tags);
  const tagEls = NAMES.map((n) => { const s = document.createElement('span'); s.textContent = n; tags.appendChild(s); return s; });
  let host = stage;

  const onTags = (list) => list.forEach((p, i) => { tagEls[i].classList.toggle('on', !!p); if (p) tagEls[i].style.transform = `translate3d(${p[0]}px, ${p[1]}px, 0)`; });
  const opts = { phone: mq.matches, dpr: window.devicePixelRatio || 1, W: stage.clientWidth, H: stage.clientHeight };
  let send, stop = () => {}, done = false;
  const onGiveUp = () => { done = true; send = () => {}; stop(); canvas.remove(); tags.remove(); voyage.classList.remove('globe-live'); contact.classList.remove('globe-live'); };
  await new Promise((ready, fail) => {
    if (canvas.transferControlToOffscreen && window.Worker) {
      const w = new Worker(new URL('globe-worker.js', import.meta.url), { type: 'module' }), off = canvas.transferControlToOffscreen();
      w.onerror = () => fail(new Error('globe worker'));
      w.onmessage = ({ data: m }) => { if (m.ready) ready(); else if (m.tags) onTags(m.tags); else if (m.giveUp) onGiveUp(); else if (m.error) fail(new Error(m.error)); };
      stop = () => w.terminate(); send = (m) => w.postMessage(m); w.postMessage({ canvas: off, opts }, [off]);
    } else { /* older browsers: same code, on the page's own thread */
      let core = null; const early = []; send = (m) => { if (core) core.set(m); else early.push(m); };
      import('./globe-core.js').then((c) => c.createCore(canvas, { ...opts, onTags, onReady: ready, onGiveUp })).then((c) => { core = c; early.forEach((m) => c.set(m)); }).catch(fail);
    }
    layout();
  }).catch((e) => { canvas.remove(); tags.remove(); throw e; });

  /* ---------- where each stop is; read only when the layout changes, never while scrolling ---------- */
  function layout() {
    const vh = stage.clientHeight, y = window.scrollY, stops = [{ y: 0, name: 'hero' }];
    voyage.querySelectorAll('[data-pose]').forEach((el) => {
      let top = 0; for (let n = el; n; n = n.offsetParent) top += n.offsetTop; /* ignores the cards' own movement */
      stops.push({ y: top + el.offsetHeight / 2 - vh / 2, name: el.dataset.pose });
    });
    send({ stops, phone: mq.matches, W: host.clientWidth, H: host.clientHeight, y });
  }
  let queued = 0; const relayout = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; layout(); }); };
  let seenW = window.innerWidth, seenH = window.innerHeight;
  window.addEventListener('resize', () => { /* a phone's address bar only changes the height: nothing to redo */
    if (window.innerWidth === seenW && (mq.matches || window.innerHeight === seenH)) return; seenW = window.innerWidth; seenH = window.innerHeight; relayout();
  });
  new ResizeObserver(relayout).observe(voyage);

  window.addEventListener('scroll', () => { if (inVoyage) send({ y: window.scrollY }); }, { passive: true });
  if (window.matchMedia('(pointer: fine)').matches) {
    let pm = 0, ev; window.addEventListener('pointermove', (e) => { ev = e; if (!pm && (inVoyage || inContact)) pm = requestAnimationFrame(() => { pm = 0; send({ mx: ev.clientX / window.innerWidth - 0.5, my: ev.clientY / window.innerHeight - 0.5 }); }); }, { passive: true });
  }

  /* ---------- on screen or not ---------- */
  let inVoyage = true, inContact = false;
  function place() {
    if (done) return;
    const want = inVoyage ? stage : inContact ? contactStage : host;
    if (want !== host) { host = want; host.append(canvas, tags); }
    send({ run: !document.hidden && (inVoyage || inContact), where: host === stage ? 'voyage' : 'contact', W: host.clientWidth, H: host.clientHeight, y: window.scrollY });
  }
  new IntersectionObserver((e) => { inVoyage = e[e.length - 1].isIntersecting; place(); }).observe(voyage);
  new IntersectionObserver((e) => { inContact = e[e.length - 1].isIntersecting; place(); }, { rootMargin: '300px' }).observe(contact);
  document.addEventListener('visibilitychange', place);
  voyage.classList.add('globe-live'); contact.classList.add('globe-live');
}
