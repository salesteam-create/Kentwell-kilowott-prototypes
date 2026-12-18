/* Kentwell Hall · scroll-film prototype */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmall = matchMedia('(max-width: 820px)').matches;
  if (reduced) document.documentElement.classList.add('reduced');

  const video = $('.stage__video');
  const veil = $('.stage__veil');
  const loader = $('.loader');
  const bar = $('.loader__bar span');

  /* ---------------------------------------------------------------
     1. Load the film fully into memory so scrubbing is instant
  --------------------------------------------------------------- */
  const src = isSmall ? video.dataset.srcMobile : video.dataset.srcDesktop;
  let loaderDone = false;
  const finishLoader = () => {
    if (loaderDone) return;
    loaderDone = true;
    loader.classList.add('is-done');
    document.body.classList.add('is-ready');
    introAnimation();
  };

  async function loadFilm() {
    try {
      const res = await fetch(src);
      if (!res.ok || !res.body) throw new Error('fetch failed');
      const total = +res.headers.get('content-length') || 0;
      const reader = res.body.getReader();
      const chunks = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        got += value.length;
        if (total) bar.style.width = Math.min(100, (got / total) * 100) + '%';
      }
      video.src = URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' }));
    } catch (e) {
      video.src = src; // stream as a fallback
    }
    video.load();
    video.addEventListener('loadeddata', () => { video.currentTime = 3.2; finishLoader(); }, { once: true });
  }
  loadFilm();
  setTimeout(finishLoader, 9000); // never hold visitors at the gate for long

  /* ---------------------------------------------------------------
     2. Smooth scroll + ScrollTrigger
  --------------------------------------------------------------- */
  gsap.registerPlugin(ScrollTrigger);
  let lenis = null;
  if (!reduced) {
    lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.9, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const scrollToTarget = (target) => {
    const el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    // Inside the sideways slide, go to the matching point of the slide
    if (hpanST && (el.id === 'visit' || el.id === 'membership')) {
      const y = el.id === 'visit' ? hpanST.start : hpanST.end;
      if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
      return;
    }
    if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.6 });
    else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  };
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    e.preventDefault();
    closeMenu();
    scrollToTarget(id);
    history.replaceState(null, '', id);
  }));

  /* ---------------------------------------------------------------
     3. Scroll drives the film. Each section owns a slice of it.
  --------------------------------------------------------------- */
  let target = 3.2, current = 3.2;
  const sections = $$('[data-v]');
  sections.forEach((sec, i) => {
    const [a, b] = sec.dataset.v.split(',').map(Number);
    const isLast = sec.id === 'finale';
    ScrollTrigger.create({
      trigger: sec,
      start: 'top top',
      // The hero (gates, then the Hall front) plays while it is pinned, then holds on the facade
      end: isLast ? 'bottom bottom' : 'bottom top',
      onUpdate: (self) => { target = a + (b - a) * self.progress; },
      onEnter: () => { target = a; },
      onEnterBack: () => { target = b; },
    });
    if (i === 0) ScrollTrigger.create({ trigger: sec, start: 'top top', onLeaveBack: () => { target = a; } });
  });

  /* Shot changes dissolve through a quick blur instead of hard-cutting.
     The film's cuts (found by scene detection) sit on the section boundaries. When the
     scroll asks for a different shot, the film is held on its current shot while it blurs
     and hazes over, the jump happens fully blurred, then the new shot sharpens in. */
  let aimT = ''; // desktop centring transform, set by aimGates below
  const CUTS = [6.48, 10.88, 15.56, 18.52, 21.8, 24.6];
  const shotOf = (t) => CUTS.filter((c) => t >= c).length;
  const shotRange = (n) => [n ? CUTS[n - 1] + 0.005 : 0, n < CUTS.length ? CUTS[n] - 0.06 : 99];
  const mist = $('.stage__mist');
  const fx = { k: 0 };
  const applyFx = () => {
    const k = fx.k;
    video.style.filter = k > 0.001 ? `contrast(1.1) blur(${(k * 22).toFixed(2)}px) brightness(${(1 + k * 0.08).toFixed(3)})` : '';
    video.style.transform = k > 0.001 ? `${aimT} scale(${(1 + k * 0.05).toFixed(4)})` : aimT;
    if (mist) mist.style.opacity = (k * 0.42).toFixed(3);
  };
  let shown = shotOf(target);
  let cutting = false;

  gsap.ticker.add(() => {
    if (!video.duration) return;
    let next = current + (target - current) * (reduced ? 1 : 0.14);
    const want = shotOf(next);
    if (want !== shown && !reduced) {
      if (!cutting) {
        cutting = true;
        gsap.killTweensOf(fx);
        gsap.to(fx, { k: 1, duration: 0.2, ease: 'power2.in', onUpdate: applyFx, onComplete: () => {
          shown = shotOf(target);
          current = target;
          gsap.to(fx, { k: 0, duration: 0.55, ease: 'power2.out', onUpdate: applyFx, onComplete: () => { cutting = false; } });
          cutting = false;
        } });
      }
      // Hold on the current shot until the blur has covered it
      const [lo, hi] = shotRange(shown);
      next = Math.min(Math.max(next, lo), hi);
    } else if (reduced) {
      shown = want;
    }
    current = next;
    if (Math.abs(video.currentTime - current) > 0.012 && !video.seeking) {
      video.currentTime = Math.min(current, video.duration - 0.05);
    }
  });

  /* Portrait screens crop the sides of the film (the Hall front is held on its door, below). During the opening shot the gates drift from
     49.3% to 46.7% across the frame (measured), so the crop follows them to keep the gates centred. */
  let gatePos = '';
  function aimGates(t) {
    const vw = video.clientWidth, vh = video.clientHeight;
    const ar = (video.videoWidth && video.videoHeight) ? video.videoWidth / video.videoHeight : 16 / 9;
    const W = vh * ar;
    let pos = '50% 50%';
    // Only portrait and near-square screens crop enough to need aiming. On desktop the frame
    // stays centred and still, so the Hall never slides sideways as you scroll.
    if (vw / vh >= 1.2) {
      // Desktop: the gate opening (49.3% drifting to 46.7% across the frame) and the Hall's door
      // (47%) sit a little left of centre. Shift the film to centre them, scaling up only as much
      // as that shift needs so no edge ever shows. The door's value is fixed for the whole shot.
      let c = 0.5;
      if (t < CUTS[0]) {
        const k = (Math.min(Math.max(t, 1), 5.3) - 1) / 4.3;
        c = 0.493 + (0.467 - 0.493) * k;
      } else if (t < CUTS[1]) c = 0.47;
      const hall = t >= CUTS[0] && t < CUTS[1];
      const Wc = Math.max(vw, W);             // film size inside the element (object-fit: cover)
      // Use the crop first (object-position), then shift what is left with a transform
      const px = Wc > vw + 1 ? Math.min(Math.max((c * Wc - vw / 2) / (Wc - vw), 0), 1) : 0.5;
      const d = c * Wc - px * (Wc - vw) - vw / 2; // subject's remaining offset from the centre
      const sc = Math.abs(d) < 0.5 ? 1 : vw / (vw - 2 * Math.abs(d));
      // Hall front: show the top of the frame, and use the extra height from the scale to drop it
      // further, so the gable tops clear the navigation bar
      const ty = hall ? (sc - 1) * vh / 2 : 0;
      pos = (px * 100).toFixed(2) + '% ' + (hall ? '0%' : '50%');
      const tf = (Math.abs(d) < 0.5 && ty < 0.5) ? '' : `translate3d(${(-sc * d).toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
      if (gatePos !== pos) { gatePos = pos; video.style.objectPosition = pos; }
      if (tf !== aimT) { aimT = tf; if (!(fx.k > 0.001)) video.style.transform = tf; }
      return;
    }
    if (aimT) { aimT = ''; if (!(fx.k > 0.001)) video.style.transform = ''; }
    if (W > vw + 1 && t < CUTS[0]) {
      const k = (Math.min(Math.max(t, 1), 5.3) - 1) / 4.3;
      const c = 0.493 + (0.467 - 0.493) * k;
      const x = Math.min(Math.max((c * W - vw / 2) / (W - vw), 0), 1);
      pos = (x * 100).toFixed(2) + '% 50%';
    } else if (W > vw + 1 && t >= CUTS[0] && t < CUTS[1]) {
      // The Hall front: the crop holds still on the front door and the path (47% across the frame,
      // measured), so the view runs straight at the house with no sideways drift
      const x = Math.min(Math.max((0.47 * W - vw / 2) / (W - vw), 0), 1);
      pos = (x * 100).toFixed(2) + '% 50%';
    }
    if (pos !== gatePos) { video.style.objectPosition = pos; gatePos = pos; }
  }
  // Aim from the frame actually on screen, not the scroll target, so the crop never runs ahead of a seek
  if ('requestVideoFrameCallback' in HTMLVideoElement.prototype) {
    const onFrame = (_, meta) => { aimGates(meta.mediaTime); video.requestVideoFrameCallback(onFrame); };
    video.requestVideoFrameCallback(onFrame);
  } else {
    video.addEventListener('seeked', () => aimGates(video.currentTime));
  }
  addEventListener('resize', () => { gatePos = ''; aimGates(video.currentTime); });

  /* Veil: clear for film chapters, soft frosted cream for content */
  let veilState = -1;
  const setVeil = (v) => {
    if (v === veilState) return;
    veilState = v;
    gsap.to(veil, { opacity: v, duration: reduced ? 0 : 0.9, ease: 'power2.out' });
    document.body.classList.toggle('is-content', v > 0.5);
  };
  // Each section boundary sets the veil explicitly: crossing it downwards applies this section's
  // value, crossing it back up restores the previous section's. Content sections darken early
  // (as soon as they enter view) so their light headings never sit on bright film.
  const veilSecs = $$('[data-veil]');
  veilSecs.forEach((sec, i) => {
    const v = parseFloat(sec.dataset.veil);
    const prev = i ? parseFloat(veilSecs[i - 1].dataset.veil) : 0;
    ScrollTrigger.create({
      trigger: sec, start: sec.id === 'explore' ? 'top 15%' : v > 0.9 ? 'top 92%' : v > 0 ? 'top 70%' : 'top 55%',
      onEnter: () => setVeil(v),
      onLeaveBack: () => setVeil(prev),
      onRefresh: (self) => { if (self.progress > 0 || self.scroll() > self.start) setVeil(v); },
    });
  });

  /* ---------------------------------------------------------------
     4. Choreography
  --------------------------------------------------------------- */
  function introAnimation() {
    if (reduced) return;
    // GPU-only intro: transforms and opacity, no layout or text-shadow repaints per frame.
    // The letters glide in from wider tracking, which reads as the spacing settling.
    const letters = $$('.hero__word i');
    const mid = (letters.length - 1) / 2;
    const fs = parseFloat(getComputedStyle($('.hero__word')).fontSize);
    gsap.set([...letters, '.hero__eyebrow', '.hero__lede', '.hero__cta', '.hero__strip a', '.nav__inner'], { opacity: 0 });
    document.documentElement.classList.add('is-intro');
    // Start two frames after the loader begins fading so layout work is out of the way
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const tl = gsap.timeline({ defaults: { force3D: true }, onComplete: () => {
        document.documentElement.classList.remove('is-intro');
        gsap.set(letters, { clearProps: 'transform' });
      } });
      tl.fromTo(letters, { x: (i) => (i - mid) * fs * 0.2, opacity: 0 },
          { x: 0, opacity: 1, duration: 2.2, ease: 'expo.out', stagger: { each: 0.03, from: 'center' } }, 0.1)
        .fromTo('.nav__inner', { y: -30 }, { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out' }, 0.2)
        .fromTo(['.hero__eyebrow', '.hero__lede', '.hero__cta'], { y: 18 }, { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out', stagger: 0.1 }, 0.6)
        .fromTo('.hero__strip a', { y: 14 }, { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out', stagger: 0.07 }, 0.9)
    }));
  }

  if (!reduced) {
    // Hero copy lifts away as we walk through the gates
    // Chrome can drop a backdrop blur after it has been faded out over the film;
    // re-mounting the layer when we scroll back into the hero forces a fresh paint.
    // The hero copy fades while the film walks up to the gates. The Hall front cuts in while the copy
    // is still clearly there (about 40%), and the last of it fades over the front, all within the hero
        // Hero copy: crisp to the gates -> Hall cut, then gone a little before the drone shot
    const [hvA, hvB] = $('#top').dataset.v.split(',').map(Number);
    const hfr = (x) => (x - hvA) / (hvB - hvA);
    const hFadeEnd = hfr(CUTS[1]) - 0.1;
    const hStep = Math.min(0.8, Math.max(0.2, hfr(CUTS[0]) / hFadeEnd));
    const heroGateEnd = () => 'top+=' + Math.round($('#top').offsetHeight * hFadeEnd) + ' top';
    const haze = $('.hero__haze');
    const hazeOff = () => { haze.style.visibility = (+getComputedStyle(haze).opacity < 0.02) ? 'hidden' : ''; };
    const repaintHaze = () => { haze.style.display = 'none'; void haze.offsetHeight; haze.style.display = ''; };
    // Two steps: the copy stays crisp and readable (about 75%) until the Hall front
    // has cut in, then softens and lifts away over the facade.
    gsap.timeline({ scrollTrigger: {
      trigger: '#top', start: '4% top', end: heroGateEnd, scrub: true, invalidateOnRefresh: true,
      onEnterBack: repaintHaze, onLeaveBack: repaintHaze, onUpdate: hazeOff,
    } })
      .fromTo(haze, { opacity: 1 }, { opacity: 0.7, ease: 'none', duration: hStep })
      .to(haze, { opacity: 0, ease: 'none', duration: 1 - hStep });
    gsap.timeline({ scrollTrigger: { trigger: '#top', start: 'top top', end: heroGateEnd, scrub: true, invalidateOnRefresh: true } })
      // Opacity and movement only: an animated blur over the moving film made the Hall shot stutter
      .fromTo('.hero, .hero__strip', { y: 0, autoAlpha: 1 }, { y: -24, autoAlpha: 0.78, ease: 'none', duration: hStep })
      .to('.hero, .hero__strip', { y: -80, autoAlpha: 0, ease: 'power1.in', duration: 1 - hStep });

    // Film chapters: glass panel glides in, holds, then steps aside for the film
    $$('.chapter [data-ch]').forEach((ch) => {
      const sec = ch.closest('.chapter');
      const title = $('.stitle', ch);
      // Fade the leaf elements, never a container of glass: a parent with opacity < 1
      // stops Chrome blurring the film behind the glass, so the blur would vanish early.
      const leaves = [...ch.children].filter((c) => c !== title).flatMap((c) => [...c.children]);
      const cards = leaves.filter((el) => el.classList.contains('glass'));
      // The reasons panel waits until the drone shot has had the screen to itself
      gsap.timeline({ scrollTrigger: { trigger: sec, start: sec.id === 'explore' ? 'top 15%' : 'top 75%', end: 'bottom bottom', scrub: 0.6 } })
        .fromTo(title, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.14, ease: 'power2.out' }, 0)
        .fromTo(leaves, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, ease: 'power2.out' }, 0.04)
        .fromTo(ch, { y: 50 }, { y: 0, duration: 0.2, ease: 'power2.out' }, 0.04)
        .fromTo(cards, { y: 40 }, { y: 0, duration: 0.24, ease: 'power2.out' }, 0.06)
        .to(ch, { duration: 0.56 })
        .addLabel('out')
        .to([title, ...leaves], { autoAlpha: 0, duration: 0.2, ease: 'power1.in' }, 'out')
        .to(ch, { y: -40, duration: 0.2, ease: 'power1.in' }, 'out');
    });

    // Dark chapter haze fades with its chapter. It fades by its own opacity (never a parent's),
    // and is re-mounted on the way back in, since Chrome can skip repainting a re-shown backdrop blur.
    $$('.chaze').forEach((hz) => {
      const sec = hz.closest('.chapter');
      const repaint = () => { hz.style.display = 'none'; void hz.offsetHeight; hz.style.display = ''; };
      gsap.timeline({ scrollTrigger: { trigger: sec, start: sec.id === 'explore' ? 'top 15%' : 'top 75%', end: 'bottom bottom', scrub: 0.6,
        onEnterBack: repaint, onLeaveBack: repaint } })
        .fromTo(hz, { opacity: 0.001 }, { opacity: 1, duration: 0.2, ease: 'power2.out' }, 0.02)
        .to(hz, { duration: 0.64 })
        .to(hz, { opacity: 0.001, duration: 0.2, ease: 'power1.in' });
    });

    // Living history: horizontal walk through the re-creations
    const track = $('[data-track]');
    const living = $('#living-history');
    const head = $('.living__head');
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    gsap.timeline({ scrollTrigger: { trigger: living, start: 'top top', end: 'bottom bottom', scrub: 0.8, invalidateOnRefresh: true } })
      .to(track, { x: () => -dist(), ease: 'none' }, 0);
    gsap.fromTo([...head.children], { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, ease: 'power2.out', scrollTrigger: { trigger: living, start: 'top 70%', end: 'top 10%', scrub: true } });
    gsap.fromTo([...track.children], { autoAlpha: 0 }, { autoAlpha: 1, scrollTrigger: { trigger: living, start: 'top 60%', end: 'top 10%', scrub: true } });
    $$('.tcard img', track).forEach((img) => {
      gsap.to(img, { xPercent: -6, ease: 'none', scrollTrigger: { trigger: living, start: 'top top', end: 'bottom bottom', scrub: true } });
    });

    // Finale
    gsap.fromTo(['.finale__title', '.finale__form > *'], { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, stagger: 0.06, ease: 'power2.out', scrollTrigger: { trigger: '#finale', start: 'top 60%', end: 'top top', scrub: 0.6 } });

    // Cinematic footer: the Hall settles from a slight zoom with gentle depth; the crest and columns rise in
    const fImg = $('.fscene__img');
    if (fImg) {
      gsap.fromTo(fImg, { scale: 1.12, yPercent: -3 }, { scale: 1, yPercent: 0, ease: 'none',
        scrollTrigger: { trigger: '.footer--scene', start: 'top bottom', end: 'bottom bottom', scrub: 0.8 } });
      // Liquid glass sheet: starts inset with round shoulders, opens to full bleed as it reaches the top
      if (/Chrome\//.test(navigator.userAgent)) document.documentElement.classList.add('has-lens');
      const fs = $('.footer--scene'); const mob = matchMedia('(max-width: 820px)').matches;
      gsap.fromTo(fs, { '--gi': mob ? '3.5vw' : '5vw', '--gr': mob ? '28px' : '46px', '--gg': 1 }, { '--gi': '0vw', '--gr': '0px', '--gg': 0.35, ease: 'power1.inOut',
        scrollTrigger: { trigger: fs, start: 'top bottom', end: 'top top', scrub: 0.8 } });
      gsap.fromTo('.fscene__quote > *', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.12, ease: 'power2.out',
        scrollTrigger: { trigger: '.footer--scene', start: 'top 70%', end: 'top 15%', scrub: 0.6 } });
      gsap.fromTo(['.footer__row > *', '.footer--scene .footer__base'], { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, stagger: 0.07, ease: 'power2.out',
        scrollTrigger: { trigger: '.footer--scene', start: 'top 40%', end: 'bottom bottom', scrub: 0.6 } });
    }

    // Content reveals
    $$('.section .reveal').forEach((el) => {
      gsap.to(el, { opacity: 1, y: 0, scale: 1, duration: 1.7, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
  } else {
    $$('.reveal').forEach((el) => { el.style.opacity = 1; el.style.transform = 'none'; });
  }

  // Five reasons: scroll steps through each reason; the photo stack follows
  const reasons = $$('[data-reasons] li');
  const stackCards = $$('[data-stack] .scard');
  const rNum = $('[data-reason-num]');
  const rBar = $('[data-reason-bar]');
  let rIdx = -1;
  const setReason = (idx) => {
    if (idx === rIdx) return;
    rIdx = idx;
    reasons.forEach((li, i) => li.classList.toggle('is-active', i === idx));
    stackCards.forEach((c, i) => { const o = i - idx; c.dataset.o = o < 0 ? 'p' : o > 2 ? 'h' : String(o); });
    rNum.textContent = String(idx + 1).padStart(2, '0');
    if (rBar) rBar.style.width = ((idx + 1) / reasons.length) * 100 + '%';
  };
  setReason(0);
  ScrollTrigger.create({
    trigger: '#explore', start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => setReason(Math.min(reasons.length - 1, Math.max(0, Math.floor(((self.progress - 0.04) / 0.78) * reasons.length)))),
  });
  reasons.forEach((li, i) => li.addEventListener('mouseenter', () => setReason(i)));

  // The House: vertical scroll walks a horizontal gallery of rooms
  const hgTrack = $('[data-hg-track]');
  const hgPanels = $$('.hp', hgTrack);
  const hgNum = $('[data-hg-num]');
  const hgLabel = $('[data-hg-label]');
  const hgPrev = $('[data-hg-prev]');
  const hgNext = $('[data-hg-next]');
  const houseSec = $('#house');
  const hgDist = () => Math.max(0, hgTrack.scrollWidth - innerWidth);
  let hgIdx = -1;
  const hgSet = (idx) => {
    if (idx === hgIdx) return;
    hgIdx = idx;
    hgNum.textContent = String(idx + 1).padStart(2, '0');
    hgLabel.textContent = hgPanels[idx].dataset.label;
    hgPrev.disabled = idx === 0;
    hgNext.disabled = idx === hgPanels.length - 1;
  };
  // which panel sits nearest the middle of the screen for a given track offset
  const hgActive = (x) => {
    const mid = innerWidth / 2 - x;
    let best = 0, bd = Infinity;
    hgPanels.forEach((p, i) => { const d = Math.abs(p.offsetLeft + p.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
    return best;
  };
  hgSet(0);
  if (!reduced) {
    // Desktop: the track glides continuously. Phones: each card settles centred and holds for a
    // stretch of scroll, then glides to the next, so the screen never rests between two cards.
    const hgPhone = () => matchMedia('(max-width: 820px)').matches;
    const hgCentre = (i) => { const p = hgPanels[i]; return Math.min(hgDist(), Math.max(0, p.offsetLeft + p.offsetWidth / 2 - innerWidth / 2)); };
    const hgX = (pr) => {
      if (!hgPhone()) return hgDist() * pr;
      const n = hgPanels.length - 1, u = Math.min(Math.max(pr, 0), 1) * n;
      const i = Math.min(Math.floor(u), n - 1), f = u - i;
      const a = 0.28, t = Math.min(Math.max((f - a) / (1 - 2 * a), 0), 1);
      const e = t * t * (3 - 2 * t);
      return hgCentre(i) + (hgCentre(i + 1) - hgCentre(i)) * e;
    };
    const hgProx = { p: 0 };
    const hgApply = () => { const x = hgX(hgProx.p); gsap.set(hgTrack, { x: -x }); hgSet(hgActive(-x)); };
    gsap.to(hgProx, {
      p: 1, ease: 'none', onUpdate: hgApply,
      scrollTrigger: { trigger: houseSec, start: 'top top', end: 'bottom bottom', scrub: 0.8, invalidateOnRefresh: true, onRefresh: hgApply },
    });
    gsap.fromTo('[data-hg]', { x: () => innerWidth * 0.12 }, { x: 0, ease: 'power2.out', immediateRender: false, scrollTrigger: { trigger: houseSec, start: 'top 85%', end: 'top top', scrub: 0.6 } });
    gsap.fromTo(['.hg__counter', ...hgPanels], { autoAlpha: 0 }, { autoAlpha: 1, ease: 'power2.out', immediateRender: false, scrollTrigger: { trigger: houseSec, start: 'top 85%', end: 'top top', scrub: 0.6 } });
    $$('.hp img', hgTrack).forEach((img) => gsap.fromTo(img, { xPercent: 3 }, { xPercent: -3, ease: 'none', scrollTrigger: { trigger: houseSec, start: 'top top', end: 'bottom bottom', scrub: true } }));
  }
  const hgGo = (i) => {
    i = Math.max(0, Math.min(hgPanels.length - 1, i));
    const p = hgPanels[i];
    const want = Math.min(hgDist(), Math.max(0, p.offsetLeft + p.offsetWidth / 2 - innerWidth / 2));
    const prog = matchMedia('(max-width: 820px)').matches ? i / (hgPanels.length - 1) : (hgDist() ? want / hgDist() : 0);
    const y = houseSec.offsetTop + prog * (houseSec.offsetHeight - innerHeight);
    if (lenis) lenis.scrollTo(y, { duration: 1.2 }); else scrollTo({ top: y, behavior: 'smooth' });
  };
  hgPrev.addEventListener('click', () => hgGo(hgIdx - 1));
  hgNext.addEventListener('click', () => hgGo(hgIdx + 1));

  // Finale grade
  // The finale shade stays on from the form all the way to the footer; it only lifts when scrolling back up
  ScrollTrigger.create({ trigger: '#finale', start: 'top 40%', onEnter: () => document.body.classList.add('is-finale'), onLeaveBack: () => document.body.classList.remove('is-finale'), onRefresh: (st) => document.body.classList.toggle('is-finale', st.scroll() > st.start) });

  /* ---------------------------------------------------------------
     5. Nav, menu and dock
  --------------------------------------------------------------- */
  const menuBtn = $('[data-menu]');
  const menu = $('#mobile-menu');
  function closeMenu() { menuBtn.setAttribute('aria-expanded', 'false'); menu.hidden = true; }
  menuBtn.addEventListener('click', () => {
    const open = menuBtn.getAttribute('aria-expanded') === 'true';
    menuBtn.setAttribute('aria-expanded', String(!open));
    menu.hidden = open;
  });

  const navMap = { visit: '#visit', 'whats-on': '#whats-on', explore: '#explore', house: '#explore', gardens: '#explore', 'living-history': '#explore', groups: '#groups', membership: '#membership' };
  Object.keys(navMap).forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    // Plan your visit and Membership share one sideways slide; it sets their links itself
    if ((id === 'visit' || id === 'membership') && el.closest('[data-hpan]') && !reduced && matchMedia('(min-width: 1024px) and (min-height: 680px)').matches) return;
    ScrollTrigger.create({
      trigger: el, start: 'top 50%', end: 'bottom 50%',
      onToggle: (self) => {
        $$('.nav__links a').forEach((a) => a.toggleAttribute('aria-current', false));
        if (self.isActive) $(`.nav__links a[href="${navMap[id]}"]`)?.setAttribute('aria-current', 'true');
      },
    });
  });

  // Nav turns to glass once we leave the gates
  const nav = $('[data-nav]');
  ScrollTrigger.create({ trigger: '#top', start: '30% top', end: 'max', onToggle: (st) => nav.classList.toggle('is-solid', st.isActive) });


  const dock = $('[data-dock]');
  ScrollTrigger.create({ trigger: '#top', start: '35% top', end: 'max', onToggle: (s) => dock.classList.toggle('is-on', s.isActive) });

  /* ---------------------------------------------------------------
     6. What's On: filterable calendar
  --------------------------------------------------------------- */
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const K = 'https://www.kentwell.co.uk';
  const EVENTS = [
    { t: 'House, Gardens & Farm', m: -1, allYear: true, type: 'seasonal', img: 'aerial', d: 'On non-event days the House, gardens and rare breed farm open for calm, unhurried visits.', status: 'open', date: 'non-event days', url: K + '/generaladmisson' },
    { t: 'Snowdrops', m: 1, type: 'seasonal', img: 'garden-door', d: 'Winter walks as carpets of snowdrops and the last yellow aconites light up the woods.', status: 'soon' },
    { t: 'Lambs & Spring Bulbs', m: 2, type: 'family', img: 'lambs', d: 'Newborn lambs in the paddocks and massed daffodils. You might even see a lamb being born.', status: 'soon' },
    { t: 'Easter', m: 3, type: 'family', img: 'easter', d: 'Egg hunts, egg-themed challenges and the lambing pens, with Tudors in the House and grounds.', status: 'soon', url: K + '/easter' },
    { t: 'Tudor May Day', m: 4, type: 'living', img: 'may-day', d: 'Music, plays and costumed characters celebrating the most joyous festival of the Tudor year.', status: 'soon' },
    { t: 'Magic Weekend', m: 4, type: 'family', img: 'tudor-garden-walk', d: 'Fairies, wizards, mermaids and gnomes. Bring your little witches and wizards to meet ours.', status: 'soon' },
    { t: 'History Festival · Schools & Home Ed', m: 4, type: 'schools', img: 'home-ed', d: 'Over 2,000 years of history in one day, reserved for schools and home educators.', status: 'soon', url: K + '/home-ed' },
    { t: 'WW1 · Bringing the Boys Home', m: 5, type: 'living', img: 'house-bridge', d: 'Follow British soldiers from the trenches of France back home to Blighty.', status: 'soon', url: K + '/warevent' },
    { t: 'Hands-On History Days', m: 5, type: 'living', img: 'tudor-hands-on', d: 'The whole manor back in the 16th century, with activities visitors can try for themselves.', status: 'soon', url: K + '/handsonhistory' },
    { t: 'Tudor Midsummer · Kentwell 1553', m: 5, type: 'living', img: 'midsummer', d: 'Everyday life on the manor in the year of three sovereigns, re-created in remarkable depth.', status: 'soon', url: K + '/midsummer' },
    { t: "Schools' Tudor Days · Midsummer", m: 5, type: 'schools', img: 'schools-moat', d: 'A cross-curricular day meeting a Tudor community of up to 200 interpreters.', status: 'open', date: '29 Jun to 2 Jul 2027', url: K + '/midsummer-schools' },
    { t: 'Through the Ages', m: 7, type: 'living', img: 'through-the-ages', d: 'The ultimate day of time travel, with pockets of history from many eras across the estate.', status: 'soon', url: K + '/thrutheages' },
    { t: 'Through the Ages II', m: 7, type: 'living', img: 'roman-soldier', d: 'A second chance to travel through time in the gardens, farm and woodlands.', status: 'soon', url: K + '/thrutheages2' },
    { t: 'Tudor Michaelmas', m: 8, type: 'living', img: 'tudor-pair', d: 'An autumn day in Tudor Suffolk, from the Clopton family in the Hall to the craftspeople.', status: 'soon', url: K + '/michaelmas' },
    { t: "Schools' Tudor Days · Michaelmas", m: 8, type: 'schools', img: 'tudor-children', d: 'Autumn on the Tudor manor for school groups, hands-on throughout.', status: 'open', date: '27 & 28 Sep 2027', url: K + '/michaelmasschools' },
    { t: 'ScaresVille', m: 9, type: 'seasonal', img: 'moat-reflection', d: 'A haunted village appears in darkest Suffolk. Ghosts, ghouls and intrepid adventurers only.', status: 'soon', dark: true },
    { t: 'Dickensian Christmas', m: 11, type: 'family', img: 'dickensian', d: 'Back to 1869: Father Christmas, carols, readings of A Christmas Carol and mulled wine in the Tavern.', status: 'soon', url: K + '/dickensian' },
  ];

  const eventsEl = $('[data-events]');
  const monthsEl = $('[data-month-filter]');
  let fType = 'all', fMonth = -1, evExpanded = false;
  monthsEl.innerHTML = `<button type="button" role="radio" aria-checked="true" data-value="-1">Any</button>` +
    MONTHS.map((m, i) => `<button type="button" role="radio" aria-checked="false" data-value="${i}" ${EVENTS.some((e) => e.m === i) ? '' : 'data-empty'} aria-label="${m}">${m}</button>`).join('');

  // Photos unveil through a mask the first time they come into view
  const unveilIO = (!reduced && 'IntersectionObserver' in window) ? new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const el = en.target;
    const idx = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
    setTimeout(() => el.classList.add('is-unveiled'), Math.max(0, idx % 4) * 110);
    unveilIO.unobserve(el);
  }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }) : null;
  function unveil(els) {
    els.forEach((el) => {
      if (!unveilIO) return;
      el.classList.add('unv');
      unveilIO.observe(el);
    });
  }
  unveil($$('.aud figure, .story, .visit__photo'));

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function renderEvents() {
    const list = EVENTS.filter((e) => (fType === 'all' || e.type === fType) && (fMonth < 0 || e.m === fMonth || e.allYear));
    if (!list.length) {
      eventsEl.innerHTML = `<p class="empty">Nothing in ${esc(MONTHS[fMonth])} yet for this filter. Sign up below and we'll tell you when dates are announced.</p>`;
      return;
    }
    // Large two-column tiles: image, title, one short line and the month. Four show at first;
    // "View all events" reveals the rest.
    const LIMIT = 4;
    const shown = evExpanded ? list : list.slice(0, LIMIT);
    const label = { living: 'Living history', family: 'Family', seasonal: 'Gardens & seasons', schools: 'Schools' };
    eventsEl.innerHTML = shown.map((e) => `
      <article class="etile">
        <img src="assets/img/${e.img}-sm.webp" srcset="assets/img/${e.img}-sm.webp 900w, assets/img/${e.img}.webp 1600w"
          sizes="(max-width: 820px) 92vw, 560px" alt="" loading="lazy" ${e.dark ? 'style="filter:brightness(.55) saturate(.6) hue-rotate(-10deg)"' : ''}>
        <div class="etile__text">
          <h3>${esc(e.t)}</h3>
          <p>${e.status === 'open' ? `Booking open · ${esc(e.date)}` : label[e.type]}</p>
        </div>
        <span class="etile__go"><span class="arw arw--sm" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4.5 12h15M13.5 6l6 6-6 6"/></svg><svg viewBox="0 0 24 24"><path d="M4.5 12h15M13.5 6l6 6-6 6"/></svg></span></span>
        <span class="etile__date">${e.allYear ? 'All year' : MONTHS[e.m] + ' 2027'}</span>
        ${e.status === 'open'
          ? `<a class="etile__hit" href="${e.url}" target="_blank" rel="noopener" aria-label="${esc(e.t)}: book now"></a>`
          : `<button class="etile__hit" type="button" data-notify="${esc(e.t)}" aria-label="${esc(e.t)}: tell me when dates are out"></button>`}
      </article>`).join('');
    const more = $('[data-events-more]');
    if (more) {
      more.hidden = list.length <= LIMIT;
      more.textContent = evExpanded ? 'Show fewer events' : `View all events (${list.length})`;
      more.setAttribute('aria-expanded', String(evExpanded));
    }
    unveil($$('.etile', eventsEl));
  }
  const bindRadio = (group, cb) => group.addEventListener('click', (e) => {
    const btn = e.target.closest('button[role="radio"]');
    if (!btn) return;
    $$('button[role="radio"]', group).forEach((b) => b.setAttribute('aria-checked', String(b === btn)));
    cb(btn.dataset.value);
  });
  $('[data-events-more]')?.addEventListener('click', () => {
    evExpanded = !evExpanded;
    renderEvents();
    if (!evExpanded) scrollToTarget('#whats-on');
  });
  bindRadio($('[data-type-filter]'), (v) => { fType = v; renderEvents(); });
  bindRadio(monthsEl, (v) => { fMonth = +v; renderEvents(); });
  eventsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-notify]');
    if (!b) return;
    scrollToTarget('#finale');
    setTimeout(() => $('#nl-email').focus({ preventScroll: true }), 1400);
  });
  renderEvents();

  /* ---------------------------------------------------------------
     7. Visit tabs (WAI-ARIA tabs pattern)
  --------------------------------------------------------------- */
  const tabs = $$('[role="tab"]');
  const selectTab = (tab) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', (e) => {
      const n = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0;
      if (n) { e.preventDefault(); selectTab(tabs[(i + n + tabs.length) % tabs.length]); }
    });
  });

  /* ---------------------------------------------------------------
     8. Membership toggle
  --------------------------------------------------------------- */
  bindRadio($('[data-seg]'), (k) => {
    $$('[data-price]').forEach((p) => {
      const val = JSON.parse(p.dataset.price)[k];
      p.classList.toggle('is-na', !val);
      p.innerHTML = val ? `<span>${val}</span><small>per year</small>` : '<span>Child memberships are Gold only</span>';
    });
  });

  /* ---------------------------------------------------------------
     9. Sheets (book + enquire) with focus management
  --------------------------------------------------------------- */
  let lastFocus = null, openSheet = null;
  const focusables = (el) => $$('a[href], button:not([disabled]), input, select, textarea', el).filter((x) => !x.closest('[hidden]'));
  function open(id, topic) {
    const sheet = document.getElementById(id);
    if (!sheet) return;
    lastFocus = document.activeElement;
    sheet.hidden = false;
    openSheet = sheet;
    lenis?.stop();
    document.body.style.overflow = 'hidden';
    if (topic) { const sel = $('#f-topic'); [...sel.options].forEach((o) => { if (o.text === topic) sel.value = o.value; }); }
    setTimeout(() => focusables(sheet)[0]?.focus(), 30);
  }
  function close() {
    if (!openSheet) return;
    openSheet.hidden = true;
    openSheet = null;
    lenis?.start();
    document.body.style.overflow = '';
    lastFocus?.focus({ preventScroll: true });
  }
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-open]');
    if (o) { e.preventDefault(); open(o.dataset.open, o.dataset.topic); return; }
    if (e.target.closest('[data-close]') && openSheet) close();
  });
  document.addEventListener('keydown', (e) => {
    if (!openSheet) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      const f = focusables(openSheet);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ---------------------------------------------------------------
     9a. Plan your visit -> Membership: the page slides sideways
  --------------------------------------------------------------- */
  let hpanST = null;
  const hpan = $('[data-hpan]');
  const hpanTrack = $('[data-hpan-track]');
  const hpanMQ = matchMedia('(min-width: 1024px) and (min-height: 680px)');
  let hpanTL = null, hpanFit = null, hpanFitHooked = false;
  // The slide is for large screens only. It is set up and taken down as the window changes
  // size (a rotated tablet, a resized window), so a phone-sized screen never keeps the
  // sideways layout with its panels hidden under the bottom buttons.
  const hpanOff = () => {
    if (!hpanTL) return;
    hpanTL.scrollTrigger && hpanTL.scrollTrigger.kill(true);
    hpanTL.kill(); hpanTL = null; hpanST = null;
    document.documentElement.classList.remove('has-hpan');
    gsap.set(hpanTrack, { clearProps: 'transform' });
    $$(':scope > .section', hpanTrack).forEach((sec) => { gsap.set(sec.firstElementChild, { clearProps: 'transform,opacity,scale' }); sec.firstElementChild.style.zoom = ''; });
    $$('.nav__links a').forEach((a) => a.toggleAttribute('aria-current', false));
    ScrollTrigger.refresh();
  };
  const hpanOn = () => {
    if (hpanTL || !hpan || reduced || !hpanMQ.matches) return;
    document.documentElement.classList.add('has-hpan');
    const [panA, panB] = $$(':scope > .section', hpanTrack);
    let panNav = '';
    const setPanNav = (self) => {
      const want = self.isActive ? (self.progress < 0.5 ? '#visit' : '#membership') : '';
      if (want === panNav) return;
      panNav = want;
      $$('.nav__links a').forEach((a) => a.toggleAttribute('aria-current', false));
      if (want) $('.nav__links a[href="' + want + '"]')?.setAttribute('aria-current', 'true');
    };
    // Short screens: shrink each panel's content so the whole panel fits in the window
    const fitPan = () => {
      const avail = innerHeight - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 76) - 72;
      [panA, panB].forEach((sec) => {
        const w = sec.firstElementChild;
        w.style.zoom = 1;
        w.style.zoom = Math.max(0.72, Math.min(1, avail / w.offsetHeight)).toFixed(3);
      });
    };
    fitPan();
    hpanFit = fitPan;
    if (!hpanFitHooked) { ScrollTrigger.addEventListener('refreshInit', () => { if (hpanTL && hpanFit) hpanFit(); }); hpanFitHooked = true; }
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: hpan,
        start: () => (hpan.offsetHeight > innerHeight + 2 ? 'bottom bottom' : 'top top'),
        end: () => '+=' + innerWidth * 1.1,
        pin: true, scrub: 0.9, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: (self) => setPanNav(self),
        onToggle: (self) => setPanNav(self),
      },
    });
    tl.to(hpanTrack, { x: () => -innerWidth, ease: 'power2.inOut', duration: 1 }, 0)
      .fromTo(panA.firstElementChild, { scale: 1, opacity: 1 }, { scale: 0.94, opacity: 0.35, ease: 'power1.in', duration: 1 }, 0)
      .fromTo(panB.firstElementChild, { xPercent: 12 }, { xPercent: 0, ease: 'power2.out', duration: 1 }, 0);
    hpanST = tl.scrollTrigger;
    hpanTL = tl;
    ScrollTrigger.sort();
  };
  hpanOn();
  hpanMQ.addEventListener('change', () => { if (hpanMQ.matches) { hpanOn(); ScrollTrigger.refresh(); } else hpanOff(); });

  /* ---------------------------------------------------------------
     9b. Stories carousel
  --------------------------------------------------------------- */
  const car = $('[data-carousel]');
  const ctrack = $('[data-ctrack]', car);
  const slides = $$('.story', ctrack);
  const dotsEl = $('[data-dots]', car);
  let cIdx = 0;
  dotsEl.innerHTML = slides.map((_, i) => `<button type="button" aria-label="Show story ${i + 1}"></button>`).join('');
  const dots = $$('button', dotsEl);
  const goTo = (i) => {
    cIdx = (i + slides.length) % slides.length;
    const sl = slides[cIdx];
    ctrack.style.transform = `translateX(${car.clientWidth / 2 - (sl.offsetLeft + sl.offsetWidth / 2)}px)`;
    slides.forEach((x, j) => { x.classList.toggle('is-active', j === cIdx); x.setAttribute('aria-hidden', String(j !== cIdx)); });
    dots.forEach((d, j) => { if (j === cIdx) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
  };
  $('[data-prev]', car).addEventListener('click', () => goTo(cIdx - 1));
  $('[data-next]', car).addEventListener('click', () => goTo(cIdx + 1));
  dots.forEach((d, i) => d.addEventListener('click', () => goTo(i)));
  slides.forEach((sl, i) => sl.addEventListener('click', () => { if (i !== cIdx) goTo(i); }));
  car.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') goTo(cIdx + 1); if (e.key === 'ArrowLeft') goTo(cIdx - 1); });
  let sx = null;
  car.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  car.addEventListener('touchend', (e) => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) goTo(cIdx + (dx < 0 ? 1 : -1)); sx = null; });
  addEventListener('resize', () => goTo(cIdx));
  goTo(0);

  /* ---------------------------------------------------------------
     10. Forms (front-end only in this prototype)
  --------------------------------------------------------------- */
  const validate = (form) => {
    let ok = true;
    $$('[required]', form).forEach((f) => {
      const bad = f.type === 'checkbox' ? !f.checked : !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute('aria-invalid', String(bad));
      if (bad && ok) { f.focus(); ok = false; }
    });
    return ok;
  };
  $('[data-newsletter]').addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = $('.form-msg', e.target);
    if (!validate(e.target)) { msg.className = 'form-msg is-err'; msg.textContent = 'Please enter a valid email address.'; return; }
    msg.className = 'form-msg is-ok'; msg.textContent = "You're on the list. We'll be in touch when new dates are announced.";
    e.target.reset();
  });
  $('[data-enquiry]').addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = $('.form-msg', e.target);
    if (!validate(e.target)) { msg.className = 'form-msg is-err'; msg.textContent = 'Please complete the highlighted fields.'; return; }
    msg.className = 'form-msg is-ok'; msg.textContent = 'Thank you. The Kentwell team will reply by email.';
    e.target.reset();
  });


  /* ---------------------------------------------------------------
     Micro interactions
  --------------------------------------------------------------- */
  // Button labels roll up on hover (a second, hidden copy slides in from below)
  $$('.btn').forEach((b) => {
    if (b.matches('[data-events-more]') || b.children.length || !b.textContent.trim()) return;
    const label = esc(b.textContent.trim());
    b.innerHTML = `<span class="btn__roll"><span>${label}</span><span aria-hidden="true">${label}</span></span>`;
  });

  // Soft light that follows the pointer across glass panels (mouse only)
  if (!reduced && matchMedia('(pointer: fine)').matches) {
    $$('.spot').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  // Section titles rise word by word; subtitles sharpen in
  if (!reduced) {
    $$('.section .stitle').forEach((h) => {
      const words = h.textContent.trim().split(/\s+/);
      h.innerHTML = `<span class="wr-line">${words.map((w, i) => `<span class="wr"><span style="--w:${i}">${esc(w)}</span></span>`).join(' ')}</span>`;
    });
    $$('.section .section__sub').forEach((el) => el.classList.add('wr-fade'));
  }
  const inView = $$('.section__head, .why__card, .acc, .vstats, .bloom');
  if (reduced || !('IntersectionObserver' in window)) {
    inView.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { threshold: 0.3 });
    inView.forEach((el) => io.observe(el));
  }

  // Visit accordion: one open at a time, smooth height, closed panels are inert
  $$('[data-acc]').forEach((acc) => {
    const items = $$('.acc__item', acc);
    let refreshT;
    const set = (it, open) => {
      it.classList.toggle('is-open', open);
      $('.acc__btn', it).setAttribute('aria-expanded', String(open));
      $('.acc__panel', it).inert = !open;
    };
    items.forEach((it) => {
      set(it, $('.acc__btn', it).getAttribute('aria-expanded') === 'true');
      $('.acc__btn', it).addEventListener('click', () => {
        const open = !it.classList.contains('is-open');
        items.forEach((o) => set(o, false));
        set(it, open);
        clearTimeout(refreshT);
        refreshT = setTimeout(() => ScrollTrigger.refresh(), 700);
      });
    });
  });


  // Visit photo follows the hovered (or open) topic with a soft cinematic crossfade
  const vPhotos = $('[data-photos]');
  const vAcc = $('[data-acc]');
  if (vPhotos && vAcc) {
    const pics = $$('[data-photo]', vPhotos), caps = $$('[data-cap]', vPhotos);
    const btns = $$('.acc__btn', vAcc);
    let shown = 0;
    let lastHoverOpen = -1e9;
    const show = (n) => {
      if (n === shown || n < 0) return;
      shown = n;
      pics.forEach((im, i) => im.classList.toggle('is-on', i === n));
      caps.forEach((c, i) => c.classList.toggle('is-on', i === n));
    };
    const openIdx = () => btns.findIndex((b) => b.getAttribute('aria-expanded') === 'true');
    btns.forEach((b, i) => {
      // Hover opens the topic. After an open, the rows shift while the panel animates,
      // so hover-opens pause briefly to stop the shift from opening the next row.
      let hoverT = 0;
      const tryOpen = () => {
        if (hoverT || b.getAttribute('aria-expanded') === 'true' || performance.now() - lastHoverOpen < 800) return;
        hoverT = setTimeout(() => {
          hoverT = 0;
          if (b.matches(':hover') && b.getAttribute('aria-expanded') !== 'true' && performance.now() - lastHoverOpen >= 800) {
            lastHoverOpen = performance.now();
            b.click();
          }
        }, 160);
      };
      b.addEventListener('mouseenter', () => { show(i); tryOpen(); });
      b.addEventListener('pointermove', tryOpen);
      b.addEventListener('mouseleave', () => { clearTimeout(hoverT); hoverT = 0; });
      b.addEventListener('focus', () => show(i));
      b.addEventListener('click', () => requestAnimationFrame(() => show(openIdx() < 0 ? i : openIdx())));
    });
    vAcc.addEventListener('mouseleave', () => { const o = openIdx(); if (o >= 0) show(o); });
    // Warm the other photos once the section is near, so swaps are instant
    const warm = () => pics.forEach((im) => { im.loading = 'eager'; });
    if ('IntersectionObserver' in window) {
      const wo = new IntersectionObserver((en) => { if (en.some((e) => e.isIntersecting)) { warm(); wo.disconnect(); } }, { rootMargin: '600px' });
      wo.observe(vPhotos);
    } else warm();
  }

  addEventListener('load', () => ScrollTrigger.refresh());
})();
