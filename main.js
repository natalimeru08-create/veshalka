(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const body = document.body;
  const intro = $('.intro');
  $('.hero').prepend(intro);
  const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));
  const warmedImages = [];
  function warmImagesNear(selector, sources, {rootMargin = '600px 0px', priority = 'low', decode = false} = {}) {
    const element = $(selector);
    const preload = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      element.classList.add('is-near');
      sources.forEach(source => {
        const image = new Image();
        image.decoding = 'async';
        image.fetchPriority = priority;
        image.src = '' + source;
        warmedImages.push(image);
        if (decode) image.decode().catch(() => {});
      });
      preload.disconnect();
    }, {rootMargin});
    preload.observe(element);
  }
  let introRunning = false;
  let entranceFinished = false;
  const heroCards = $$('.hero-card');
  const driftNodes = $$('.card-drift');
  const cardPositions = heroCards.map(() => ({x: 0, y: 0, turn: 0, drag: null}));
  const interactiveSections = ['.hero', '.situation', '.collections'].map(selector => {
    const element = $(selector);
    const state = {element, x: 0, y: 0, targetX: 0, targetY: 0, visible: false};
    element.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      const rect = element.getBoundingClientRect();
      state.targetX = (event.clientX - rect.left) / rect.width * 2 - 1;
      state.targetY = (event.clientY - rect.top) / rect.height * 2 - 1;
    });
    element.addEventListener('pointerleave', () => {state.targetX = 0; state.targetY = 0;});
    new IntersectionObserver(entries => {state.visible = entries[0].isIntersecting;}).observe(element);
    return state;
  });
  const movingClips = $$('.situation-arrow, .collection-arrow');
  const clipMotion = movingClips.map((_, index) => ({
    phase: index * 2.17,
    speed: .85 + index % 4 * .13,
    x: 12 + index % 3 * 3,
    y: 14 + index % 4 * 2,
    turn: 11 + index % 3 * 3
  }));
  heroCards.forEach((card, index) => {
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', $('img', card).alt + '. Перетащить; Shift — повернуть. Стрелки — переместить.');
    card.addEventListener('pointerdown', event => {
      if (!entranceFinished || event.button !== 0) return;
      const position = cardPositions[index];
      const rect = card.getBoundingClientRect();
      const area = $('.hero').getBoundingClientRect();
      position.drag = {pointer: event.pointerId, px: event.clientX, py: event.clientY, x: position.x, y: position.y, turn: position.turn, rotate: event.shiftKey,
        minX: position.x + area.left - rect.left + 24, maxX: position.x + area.right - rect.right - 24,
        minY: position.y + area.top - rect.top + 24, maxY: position.y + area.bottom - rect.bottom - 24};
      card.setPointerCapture(event.pointerId);
      card.classList.add('is-dragging');
    });
    card.addEventListener('pointermove', event => {
      const position = cardPositions[index];
      const drag = position.drag;
      if (!drag || drag.pointer !== event.pointerId) return;
      const dx = event.clientX - drag.px, dy = event.clientY - drag.py;
      if (!drag.rotate) {
        position.x = Math.max(drag.minX, Math.min(drag.maxX, drag.x + dx));
        position.y = Math.max(drag.minY, Math.min(drag.maxY, drag.y + dy));
      }
      position.turn = Math.max(-35, Math.min(35, drag.turn + dx * (drag.rotate ? .45 : .1)));
    });
    function release() {cardPositions[index].drag = null; card.classList.remove('is-dragging');}
    card.addEventListener('pointerup', release);
    card.addEventListener('pointercancel', release);
    card.addEventListener('lostpointercapture', release);
    card.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      const position = cardPositions[index];
      const direction = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
      if (event.shiftKey) position.turn = Math.max(-35, Math.min(35, position.turn + direction * 5));
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') position.x = Math.max(-60, Math.min(60, position.x + direction * 8));
      else position.y = Math.max(-60, Math.min(60, position.y + direction * 8));
    });
    card.addEventListener('dragstart', event => event.preventDefault());
  });
  let driftStartedAt = 0;
  let heroVisible = true;
  const driftSeeds = driftNodes.map((_, index) => ({
    phase: index * 1.71 + Math.random(),
    speed: .72 + Math.random() * .6,
    x: 16 + Math.random() * 13,
    y: 22 + Math.random() * 18
  }));
  new IntersectionObserver(entries => {
    heroVisible = entries[0].isIntersecting;
  }).observe($('.hero'));
  function animateDrift(now) {
    interactiveSections.forEach(state => {
      state.x += (state.targetX - state.x) * .085;
      state.y += (state.targetY - state.y) * .085;
    });
    if (!document.hidden && !reducedMotion.matches) movingClips.forEach((clip, index) => {
      const state = interactiveSections[clip.classList.contains('situation-arrow') ? 1 : 2];
      if (!state.visible) return;
      const sign = index % 2 ? -1 : 1;
      const motion = clipMotion[index];
      const t = now / 1000 * motion.speed;
      const scale = innerWidth < 701 ? .55 : 1;
      const x = Math.sin(t * .83 + motion.phase) * motion.x + Math.sin(t * 1.37 + motion.phase * .7) * 5;
      const y = Math.cos(t * .71 + motion.phase) * motion.y + Math.sin(t * 1.19 + motion.phase * 1.3) * 5;
      const turn = Math.sin(t * .64 + motion.phase) * motion.turn + Math.cos(t * 1.11 + motion.phase) * 3;
      clip.style.setProperty('--clip-x', ((state.x * (18 + index % 3 * 7) * sign + x) * scale) + 'px');
      clip.style.setProperty('--clip-y', ((state.y * (16 + index % 4 * 5) + y) * scale) + 'px');
      clip.style.setProperty('--clip-turn', (state.x * 9 * sign + turn) + 'deg');
    });
    if (entranceFinished && heroVisible && !document.hidden) {
      const t = (now - driftStartedAt) / 1000;
      const ramp = Math.min(1, t / 1.3);
      driftNodes.forEach((node, index) => {
        const seed = driftSeeds[index];
        const s = t * seed.speed;
        const x = (Math.sin(s * .39 + seed.phase) * seed.x + Math.sin(s * .73 + seed.phase * 2) * 9) * ramp;
        const y = (Math.cos(s * .31 + seed.phase) * seed.y + Math.sin(s * .63 + seed.phase) * 12) * ramp;
        const rotate = Math.sin(s * .27 + seed.phase) * 3.4 * ramp;
        const position = cardPositions[index];
        const pointer = interactiveSections[0];
        const freeMotion = reducedMotion.matches || position.drag ? 0 : innerWidth < 701 ? .32 : 1;
        node.style.transform = `translate3d(${position.x + (x + pointer.x * (index % 2 ? -14 : 14)) * freeMotion}px,${position.y + (y + pointer.y * 12) * freeMotion}px,0) rotate(${position.turn + (rotate + pointer.x * 3) * freeMotion}deg)`;
      });
    }
    requestAnimationFrame(animateDrift);
  }
  requestAnimationFrame(animateDrift);

  async function playIntro() {
    if (introRunning) return;
    introRunning = true;
    entranceFinished = false;
    window.scrollTo({top: 0, behavior: 'instant'});
    body.classList.remove('is-ready', 'collect', 'menu-open');
    body.classList.add('is-loading');
    intro.className = 'intro';
    heroCards.forEach((card, index) => {
      card.classList.remove('is-stacked');
      Object.assign(cardPositions[index], {x: 0, y: 0, turn: 0, drag: null});
    });
    driftNodes.forEach(node => {node.style.transform = 'none';});
    if (!reducedMotion.matches) {
      intro.classList.add('show-words');
      await Promise.all([
        wait(900),
        Promise.race([
          Promise.all($$('.hero-card img').map(img => img.decode().catch(() => {}))),
          wait(450)
        ])
      ]);
      intro.classList.add('open-gap');
      await wait(450);
      body.classList.add('collect');
      for (const card of heroCards) {
        card.classList.add('is-stacked');
        await wait(110);
      }
      await wait(650);
      intro.classList.add('depart');
      body.classList.remove('is-loading', 'collect');
      await wait(600);
    } else {
      intro.classList.add('depart');
      body.classList.remove('is-loading', 'collect');
    }
    body.classList.add('is-ready');
    introRunning = false;
    entranceFinished = true;
    driftStartedAt = performance.now();
    requestRender();
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add(entry.target.classList.contains('scroll-highlight') ? 'is-highlighted' : 'in-view');
        observer.unobserve(entry.target);
      }
    });
  }, {threshold: .2, rootMargin: '0px 0px -5% 0px'});
  $$('.reveal:not(.process-step), .scroll-highlight').forEach(el => observer.observe(el));

  const menuToggle = $('.menu-toggle');
  const mobileNav = $('.mobile-nav');
  function closeMenu() {
    body.classList.remove('menu-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Открыть меню');
    mobileNav.inert = true;
  }
  menuToggle.addEventListener('click', () => {
    const open = body.classList.toggle('menu-open');
    mobileNav.inert = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  });
  $$('.mobile-nav a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {if (event.key === 'Escape') closeMenu();});

  const about = $('.about');
  const cursorGallery = $('.cursor-gallery');
  const wordImages = [
    '532abc88de40efa9.webp', 'f06ab786e43d8f2e.webp', '468da59a60085179.webp',
    'cursor-style-15.webp', 'cursor-style-16.webp', 'cursor-style-17.webp', 'cursor-style-18.webp'
  ];
  warmImagesNear('.about', wordImages);
  const cursorPhotos = Array.from({length: 3}, () => {
    const photo = document.createElement('img');
    photo.className = 'cursor-photo';
    photo.alt = '';
    photo.loading = 'lazy';
    photo.decoding = 'async';
    photo.src = '' + wordImages[0];
    cursorGallery.append(photo);
    return photo;
  });
  let cursorIndex = 0;
  let lastPointer = null;
  let lastPhotoTime = -Infinity;
  const cursorStrip = $('.marquee', about);
  function clearCursorPhotos() {
    cursorPhotos.forEach(photo => {
      delete photo.dataset.frame;
      photo.getAnimations().forEach(animation => animation.cancel());
    });
    lastPointer = null;
  }
  cursorStrip.addEventListener('pointerenter', clearCursorPhotos);
  cursorStrip.addEventListener('pointerdown', clearCursorPhotos);
  function showCursorPhoto(clientX, clientY) {
    if (reducedMotion.matches || performance.now() - lastPhotoTime < 450) return false;
    // Keep the entire cursor trail above the moving strip, including fading photos.
    cursorGallery.style.height = cursorStrip.offsetTop + 'px';
    const rect = cursorGallery.getBoundingClientRect();
    if (clientY < rect.top || clientY >= rect.bottom) return false;
    const photo = cursorPhotos[cursorIndex % cursorPhotos.length];
    const source = '' + wordImages[cursorIndex % wordImages.length];
    photo.getAnimations().forEach(animation => animation.cancel());
    photo.loading = 'eager';
    photo.src = source;
    const halfWidth = photo.offsetWidth / 2;
    const halfHeight = halfWidth * (photo.naturalWidth ? photo.naturalHeight / photo.naturalWidth : 1.34);
    const x = Math.max(halfWidth + 12, Math.min(rect.width - halfWidth - 12, clientX - rect.left));
    const y = Math.max(halfHeight + 12, Math.min(rect.height - halfHeight - 12, clientY - rect.top));
    photo.style.left = x + 'px';
    photo.style.top = y + 'px';
    photo.style.zIndex = String(++cursorIndex);
    const frame = String(cursorIndex);
    photo.dataset.frame = frame;
    photo.style.setProperty('--cursor-angle', (Math.random() * 24 - 12) + 'deg');
    function revealPhoto() {
      // A late download must not replay a pooled photo after it has been reused.
      if (photo.dataset.frame !== frame) return;
      photo.animate([
        {opacity: 0},
        {opacity: 1, offset: .08},
        {opacity: 1, offset: .48},
        {opacity: 0}
      ], {duration: 1350, easing: 'linear'});
    }
    if (photo.complete && photo.naturalWidth) revealPhoto();
    else photo.decode().then(revealPhoto).catch(() => {});
    lastPhotoTime = performance.now();
    return true;
  }
  about.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || event.target.closest('.marquee') || reducedMotion.matches) return;
    const distance = lastPointer ? Math.hypot(event.clientX - lastPointer.x, event.clientY - lastPointer.y) : Infinity;
    if (distance < 180) return;
    if (showCursorPhoto(event.clientX, event.clientY)) {
      lastPointer = {x: event.clientX, y: event.clientY};
    }
  });
  about.addEventListener('pointerleave', () => {lastPointer = null;});
  $$('.hover-word').forEach(word => {
    function show() {
      const rect = word.getBoundingClientRect();
      showCursorPhoto(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }
    word.addEventListener('focus', () => {if (word.matches(':focus-visible')) show();});
    word.addEventListener('click', show);
  });

  const outfit = $('.outfit');
  const outfitParts = $$('.outfit-part');
  const outfitSources = ['7e907e30a0df2837.webp', 'outfit-jacket.webp', 'outfit-layered.webp'];
  warmImagesNear('.situation', outfitSources);
  const baseAngles = [0, -8.75, .08, .47];
  let lookIndex = 0;
  let outfitVisible = false;
  let lastLookTime = -Infinity;
  let lastLookPoint = null;
  new IntersectionObserver(entries => {outfitVisible = entries[0].isIntersecting;}, {threshold: .1}).observe(outfit);
  function changeLook() {
    if (document.hidden || reducedMotion.matches || !outfitVisible) return;
    if (performance.now() - lastLookTime < 280) return;
    lastLookTime = performance.now();
    lookIndex++;
    outfit.dataset.look = String(lookIndex);
    outfitParts.forEach((part, index) => {
      part.style.setProperty('--part-tilt', (baseAngles[index] + Math.random() * 5 - 2.5) + 'deg');
      if (index === 0) return;
      const sourceIndex = Math.floor(lookIndex / (index === 1 ? 1 : index === 2 ? 2 : 3)) % outfitSources.length;
      $('img', part).src = '' + outfitSources[sourceIndex];
    });
  }
  setInterval(changeLook, 1200);
  $('.situation').addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' && event.pointerType !== 'touch') return;
    if (lastLookPoint && Math.hypot(event.clientX - lastLookPoint.x, event.clientY - lastLookPoint.y) < 105) return;
    if (performance.now() - lastLookTime < 280) return;
    changeLook();
    lastLookPoint = {x: event.clientX, y: event.clientY};
  });
  outfit.addEventListener('click', changeLook);
  const marquee = $('.marquee');
  const marqueeTrack = $('.marquee-track');
  const marqueePattern = $('.marquee-group', marqueeTrack).cloneNode(true);
  let runwayImages = [];
  const runwaySources = ['1747e04bff24451f.webp','65ca54553437b610.webp','8beb00d85b1a35db.webp'];
  let runwayFrame = 0;
  let runwayVisible = false;
  let marqueeWidth = 0;
  function updateRunwayImages() {
    runwayImages.forEach((img, index) => {
      img.src = '' + runwaySources[(index + runwayFrame) % runwaySources.length];
    });
  }
  function fillMarquee(force = false) {
    const width = marquee.clientWidth;
    if (!width || (!force && width === marqueeWidth)) return;
    marqueeWidth = width;
    const group = marqueePattern.cloneNode(true);
    marqueeTrack.replaceChildren(group);
    // One complete period must cover the viewport before its identical twin follows.
    while (group.getBoundingClientRect().width < width + 80) {
      [...marqueePattern.children].forEach(child => group.append(child.cloneNode(true)));
    }
    const distance = group.getBoundingClientRect().width;
    const twin = group.cloneNode(true);
    twin.setAttribute('aria-hidden', 'true');
    marqueeTrack.append(twin);
    marqueeTrack.style.setProperty('--marquee-distance', distance + 'px');
    marqueeTrack.style.setProperty('--marquee-duration', (distance / 42) + 's');
    runwayImages = $$('.marquee-group img', marqueeTrack);
    updateRunwayImages();
  }
  fillMarquee();
  new ResizeObserver(() => fillMarquee()).observe(marquee);
  document.fonts.ready.then(() => fillMarquee(true));
  new IntersectionObserver(entries => {runwayVisible = entries[0].isIntersecting;}).observe(marquee);
  setInterval(() => {
    if (document.hidden || reducedMotion.matches || !runwayVisible) return;
    runwayFrame++;
    updateRunwayImages();
  }, 520);

  const faqPreview = $('.faq-preview');
  const faqItems = $$('.faq-item');
  const faqImages = Array.from({length: 6}, (_, index) => `faq-style-0${index + 1}.webp`);
  warmImagesNear('.faq', faqImages);
  warmImagesNear('.care', $$('.care-photo img').map(image => image.getAttribute('src').split('/').pop()));
  function showFaqImage(item, index) {
    $('img', faqPreview).src = '' + faqImages[index];
    faqPreview.style.top = (item.getBoundingClientRect().top - $('.faq').getBoundingClientRect().top - 8) + 'px';
    faqPreview.classList.add('is-visible');
  }
  function openFaq(item, shouldOpen) {
    faqItems.forEach(other => {
      const open = other === item && shouldOpen;
      other.classList.toggle('is-open', open);
      $('.faq-question', other).setAttribute('aria-expanded', String(open));
      $('.faq-answer', other).inert = !open;
      delete other.dataset.hoverOpened;
    });
  }
  faqItems.forEach((item, index) => {
    const button = $('.faq-question', item);
    let hoverTimer;
    button.addEventListener('click', () => {
      const shouldOpen = item.dataset.hoverOpened === 'true' || !item.classList.contains('is-open');
      openFaq(item, shouldOpen);
      if (shouldOpen) {
        showFaqImage(item, index);
      }
    });
    button.addEventListener('pointerenter', () => showFaqImage(item, index));
    button.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || item.classList.contains('is-open')) return;
      clearTimeout(hoverTimer);
      // Only deliberate pointer movement opens a row. An answer changing height
      // must not open the next question underneath a stationary cursor.
      hoverTimer = setTimeout(() => {
        if (!button.matches(':hover') || item.classList.contains('is-open')) return;
        openFaq(item, true);
        item.dataset.hoverOpened = 'true';
        showFaqImage(item, index);
      }, 100);
    });
    button.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
    button.addEventListener('focus', () => showFaqImage(item, index));
    button.addEventListener('blur', () => faqPreview.classList.remove('is-visible'));
  });
  $('.faq-list').addEventListener('pointerleave', () => faqPreview.classList.remove('is-visible'));

  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const process = $('.process');
  const care = $('.care');
  const careRows = $$('.care-row');
  const collections = $('.collections');
  warmImagesNear('.collections', ['collection-phone-87.webp', 'collection-phone-86.webp'], {
    rootMargin: '1800px 0px', priority: 'auto', decode: true
  });
  const processSteps = $$('.process-step');
  const stepParallaxAmounts = [-18, 14, -16];
  const darkSections = $$('.stage[data-theme="dark"]:not(.signup)');
  const smoothstep = value => {const v = clamp(value);return v * v * (3 - 2 * v);};
  let pendingFrame = false;
  function requestRender() {
    if (pendingFrame) return;
    pendingFrame = true;
    requestAnimationFrame(renderScroll);
  }
  function renderScroll() {
    pendingFrame = false;
    const vh = innerHeight;
    if (reducedMotion.matches) movingClips.forEach(clip => {
      clip.style.setProperty('--clip-x', '0px');
      clip.style.setProperty('--clip-y', '0px');
      clip.style.setProperty('--clip-turn', '0deg');
    });
    const processRect = process.getBoundingClientRect();
    const processProgress = clamp((vh * .8 - processRect.top) / (processRect.height * .88));
    if (innerWidth <= 700) process.style.setProperty('--mobile-thread-progress', reducedMotion.matches ? 1 : clamp((vh * .78 - processRect.top) / processRect.height));
    const firstLine = $('.line-one');
    const secondLine = $('.line-two');
    const lineOne = clamp((vh * .9 - processRect.top - firstLine.offsetTop - firstLine.offsetHeight * .25) / (vh * .65));
    const lineTwo = clamp((vh * .9 - processRect.top - secondLine.offsetTop - secondLine.offsetHeight * .25) / (vh * .65));
    process.style.setProperty('--line-one', reducedMotion.matches ? 1 : lineOne);
    process.style.setProperty('--line-two', reducedMotion.matches ? 1 : lineTwo);
    process.style.setProperty('--rock-angle', (reducedMotion.matches ? -8 : -8 + Math.sin(processProgress * 24) * 3) + 'deg');
    processSteps.forEach((step, index) => {
      const top = step.getBoundingClientRect().top;
      const photo = $('.step-photo', step);
      const heading = $('h3', step);
      const copy = $('p', step);
      if (innerWidth > 700 && index < stepParallaxAmounts.length) {
        const depth = clamp((vh * .5 - top - photo.offsetTop - photo.offsetHeight * .5) / vh, -1, 1);
        step.style.setProperty('--step-parallax', (reducedMotion.matches ? 0 : depth * stepParallaxAmounts[index]) + 'px');
      }
      const photoProgress = clamp((vh * .91 - top - photo.offsetTop) / (vh * .3));
      const labelProgress = clamp((vh * .85 - top - heading.offsetTop) / (vh * .25));
      const copyProgress = clamp((vh * .88 - top - copy.offsetTop) / (vh * .22));
      step.style.setProperty('--image-progress', reducedMotion.matches ? 1 : smoothstep(photoProgress));
      step.style.setProperty('--label-progress', reducedMotion.matches ? 1 : labelProgress);
      step.style.setProperty('--label-opacity', reducedMotion.matches ? 1 : clamp(labelProgress * 4));
      step.style.setProperty('--copy-progress', reducedMotion.matches ? 1 : smoothstep(copyProgress));
    });
    const careRect = care.getBoundingClientRect();
    const careProgress = clamp(-careRect.top / Math.max(1, careRect.height - vh));
    care.style.setProperty('--care-progress', reducedMotion.matches ? 1 : careProgress);
    const sequence = clamp((careProgress - .08) / .84) * careRows.length;
    const topic = Math.min(careRows.length - 1, Math.floor(sequence));
    const topicProgress = sequence - topic;
    // Each topic pauses for reading, then the next photo lands on the stack.
    const travel = topic + (topic < careRows.length - 1 ? smoothstep((topicProgress - .6) / .4) : 0);
    care.style.setProperty('--tail-progress', clamp((careProgress - .88) / .12));
    const activeTopic = Math.round(travel);
    care.dataset.activeTopic = String(activeTopic);
    careRows.forEach((row, index) => {
      const placed = index === 0 ? 1 : clamp(travel - index + 1);
      const landing = smoothstep(placed);
      row.style.setProperty('--card-opacity', reducedMotion.matches ? 1 : clamp(placed * 4));
      row.style.setProperty('--card-visibility', reducedMotion.matches || placed > 0 ? 'visible' : 'hidden');
      row.style.setProperty('--card-offset', reducedMotion.matches ? '0px' : ((1 - landing) * vh * .65) + 'px');
      row.style.setProperty('--card-turn', reducedMotion.matches ? '0deg' : ((1 - landing) * 5) + 'deg');
      const distance = Math.abs(index - travel);
      row.style.setProperty('--text-opacity', reducedMotion.matches ? 1 : clamp(1 - distance * 2.15));
      row.style.setProperty('--text-offset', reducedMotion.matches ? '0px' : ((index - travel) * 18) + 'px');
      row.classList.toggle('is-active', index === activeTopic);
      $('.care-text', row).setAttribute('aria-hidden', String(!reducedMotion.matches && index !== activeTopic));
    });
    const collectionsRect = collections.getBoundingClientRect();
    const arrival = smoothstep((vh * .75 - collectionsRect.top) / (vh * .6));
    // Continue the entrance direction: the left phone comes down from above,
    // the right phone comes up from below. Keep the reference layout at top 0.
    const parallax = clamp(-collectionsRect.top / vh, -1, 1);
    const amount = innerWidth < 701 ? 56 : clamp(innerWidth * .1, 80, 150);
    collections.style.setProperty('--left-shift', reducedMotion.matches ? '0px' : (-(1 - arrival) * vh * .65 + parallax * amount) + 'px');
    collections.style.setProperty('--right-shift', reducedMotion.matches ? '0px' : ((1 - arrival) * vh * .65 - parallax * amount * .8) + 'px');
    collections.style.setProperty('--collection-copy-shift', reducedMotion.matches ? '0px' : (-parallax * amount * .14) + 'px');
    collections.style.setProperty('--phone-opacity', reducedMotion.matches ? 1 : clamp(arrival * 3));
    // The page itself changes tone between sections; no flash between backgrounds.
    if (entranceFinished) {
      let darkAmount = 0;
      darkSections.forEach(section => {
        const rect = section.getBoundingClientRect();
        const enter = smoothstep((vh * .8 - rect.top) / (vh * .3));
        const exitStart = Math.min(vh * .85, rect.height * .72);
        const exitEnd = Math.min(vh * .4, rect.height * .15);
        const leave = smoothstep((rect.bottom - exitEnd) / (exitStart - exitEnd));
        darkAmount = Math.max(darkAmount, Math.min(enter, leave));
      });
      const shade = Math.round(255 + (30 - 255) * darkAmount);
      body.style.backgroundColor = `rgb(${shade},${shade},${shade})`;
      body.style.color = darkAmount > .58 ? '#ffffff' : '#1e1e1e';
    }
    document.documentElement.style.setProperty('--hanger-scale', Math.max(.3, Math.min(1.3, innerWidth / 1440)));
    document.documentElement.style.setProperty('--design-scale', innerWidth / 1440);
  }
  addEventListener('scroll', requestRender, {passive:true});
  addEventListener('resize', requestRender, {passive:true});
  addEventListener('resize', () => cardPositions.forEach(position => Object.assign(position, {x: 0, y: 0, turn: 0, drag: null})), {passive:true});
  reducedMotion.addEventListener('change', requestRender);
  requestRender();

  $('#signup-form button[type="submit"]').disabled = false;
  $('#signup-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    $('.form-status').textContent = 'Спасибо за интерес к «Вешалке»! Форма пока работает в режиме макета. Отправка заявки появится к релизу.';
  });
  playIntro();
})();
