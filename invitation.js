(() => {
  const root = document.documentElement;
  const data = window.weddingInvitation;
  const couple = 'Bushra Ansari & Imran Ansari';
  function selection(search, hash) {
    const params = new URLSearchParams(search);
    const cover = new URLSearchParams((hash || '').replace(/^#/, ''));
    // Each bare flag controls exactly one feature; no combination keys.
    const enabled = (group, key) => group.has(key) && group.getAll(key).every(value => value === '');
    const nikah = enabled(params, 'nikah');
    const walima = enabled(params, 'walima');
    const name = (cover.get('name') || '').trim().replace(/\s+/g, ' ').slice(0, 120).toLocaleUpperCase('en');
    return {
      view: nikah && walima ? 'both' : nikah ? 'nikah' : walima ? 'walima' : 'none',
      family: enabled(cover, 'withfamily'),
      name
    };
  }
  let invite = selection(location.search, location.hash);
  let view = invite.view;
  root.dataset.invitationView = view;
  const chosen = () => data.events.filter(event => view === 'both' || view === event.id);
  const text = (selector, value) => document.querySelectorAll(selector).forEach(el => {
    if (el.textContent !== value) el.textContent = value;
  });
  const attribute = (el, key, value) => {
    if (el && el.getAttribute(key) !== value) el.setAttribute(key, value);
  };
  const description = 'With love and blessings, we invite you to celebrate with Bushra Ansari and Imran Ansari. Open your invitation for event details, venues and directions.';
  let scheduled = false;
  const observer = new MutationObserver(() => {
    if (!scheduled) {
      scheduled = true;
      queueMicrotask(() => { scheduled = false; apply(); });
    }
  });
  function observe() {
    observer.observe(root, {childList: true, subtree: true, characterData: true});
  }
  function countdown(events) {
    if (!events.length) return;
    const next = events.find(e => Date.parse(e.date + 'T19:00:00+05:30') > Date.now()) || events[events.length - 1];
    const total = Math.max(0, Math.floor((Date.parse(next.date + 'T19:00:00+05:30') - Date.now()) / 1000));
    const values = [Math.floor(total / 86400), Math.floor(total % 86400 / 3600), Math.floor(total % 3600 / 60), total % 60];
    document.querySelectorAll('.zy-count__value').forEach((el, i) => {
      const value = String(values[i] ?? 0).padStart(2, '0');
      if (el.textContent !== value) el.textContent = value;
    });
    text('.zy-countdown__caption', 'Until our ' + next.name);
    text('.zy-countdown__when', next.label + ' · 7:00 PM');
  }
  let bootElement = null;
  let openingRequested = false;
  let openingTimer = null;
  const watchedPosters = new WeakSet();
  const bootMarkup = "<div class=\"invitation-boot-scene\"><img class=\"invitation-boot-poster\" src=\"https://assets.digitalinvite.in/templates/zaytoon/v3/envelope.webp\" alt=\"\" fetchpriority=\"high\"><div class=\"invitation-boot-controls\"><img src=\"https://assets.digitalinvite.in/templates/zaytoon/v3/divider.webp\" alt=\"\"><button type=\"button\" data-invitation-open>Tap to open</button><img src=\"https://assets.digitalinvite.in/templates/zaytoon/v3/divider.webp\" alt=\"\"></div><div class=\"invitation-boot-recipient\"><span class=\"invitation-boot-name\"></span><span class=\"invitation-boot-family\"></span></div></div>";
  function openAfterMount(attempt = 0) {
    if (!openingRequested) return;
    const button = document.querySelector('.zy-intro__open');
    if (!button || document.querySelector('.zy-hero.is-open')) {
      openingRequested = false;
      return;
    }
    button.click();
    if (button.getAttribute('aria-busy') === 'true') {
      openingRequested = false;
      return;
    }
    if (attempt < 60) openingTimer = setTimeout(() => openAfterMount(attempt + 1), 100);
  }
  function openingScreen() {
    if (root.dataset.invitationReady) return;
    const bootElements = [...document.querySelectorAll('#invitation-boot')];
    bootElement = bootElements[0] || bootElement;
    bootElements.slice(1).forEach(element => element.remove());
    if (!bootElement) {
      bootElement = document.createElement('div');
      bootElement.id = 'invitation-boot';
      bootElement.setAttribute('role', 'region');
      bootElement.setAttribute('aria-label', 'Open your invitation');
      bootElement.innerHTML = bootMarkup;
    }
    if (!bootElement.isConnected || (document.body && bootElement.parentElement !== document.body)) {
      if (document.body) document.body.prepend(bootElement);
      else root.append(bootElement);
    }
    const name = bootElement.querySelector('.invitation-boot-name');
    name.textContent = invite.name ? 'TO ' + invite.name : '';
    name.hidden = !invite.name;
    const family = bootElement.querySelector('.invitation-boot-family');
    family.textContent = invite.family ? 'WITH FAMILY' : '';
    family.hidden = !invite.family;
    const poster = document.querySelector('.zy-intro__poster');
    const open = document.querySelector('.zy-intro__open');
    if (open && poster?.complete && poster.naturalWidth > 0) {
      root.dataset.invitationReady = 'true';
      bootElement.remove();
      if (openingRequested && !openingTimer) {
        // Wait until the remote component has attached its click handlers.
        openingTimer = setTimeout(() => openAfterMount(), 100);
      }
    } else if (poster && !watchedPosters.has(poster)) {
      watchedPosters.add(poster);
      poster.addEventListener('load', apply, {once:true});
    }
  }
  document.addEventListener('click', event => {
    const button = event.target.closest?.('#invitation-boot [data-invitation-open]');
    if (!button) return;
    openingRequested = true;
    button.textContent = 'Opening…';
    button.setAttribute('aria-busy', 'true');
    apply();
  });
  function recipient() {
    document.querySelectorAll('.zy-intro__flap').forEach(flap => {
      const scene = flap.closest('.zy-intro__scene') || flap.parentElement;
      let label = scene.querySelector('.invitation-recipient');
      if (!label) {
        label = document.createElement('span');
        label.className = 'invitation-recipient';
        const name = document.createElement('span');
        name.className = 'invitation-recipient__name';
        const family = document.createElement('span');
        family.className = 'invitation-recipient__family';
        label.append(name, family);
        scene.append(label);
      }
      if (label.parentElement !== scene) scene.append(label);
      const rule = flap.querySelector('.zy-intro__rule');
      const sceneBox = scene.getBoundingClientRect();
      const ruleBox = rule?.getBoundingClientRect();
      if (sceneBox.width && ruleBox?.width) {
        label.style.left = ((ruleBox.left - sceneBox.left) / sceneBox.width * 100) + '%';
        label.style.width = (ruleBox.width / sceneBox.width * 100) + '%';
        const visibleTop = Math.max(0, sceneBox.top);
        const visibleBottom = Math.min(window.innerHeight, sceneBox.bottom);
        const targetTop = visibleTop + (visibleBottom - visibleTop) * .74;
        label.style.top = ((targetTop - sceneBox.top) / sceneBox.height * 100) + '%';
      }
      label.hidden = !invite.name && !invite.family;
      const name = label.querySelector('.invitation-recipient__name');
      const value = invite.name ? 'TO ' + invite.name : '';
      if (name.textContent !== value) name.textContent = value;
      name.hidden = !invite.name;
      const family = label.querySelector('.invitation-recipient__family');
      const familyText = invite.family ? 'WITH FAMILY' : '';
      if (family.textContent !== familyText) family.textContent = familyText;
      family.hidden = !invite.family;
    });
  }
  function apply() {
    observer.disconnect();
    try {
      root.dataset.invitationView = view;
      recipient();
      const events = chosen();
      const occasion = events.length ? events.map(e => e.name).join(' & ') : 'Wedding Invitation';
      const dates = events.length === 2 ? '2–3 January 2027' : events[0]?.label || '';
      document.title = couple + ' | Wedding Invitation';
      document.querySelectorAll('meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]').forEach(el => attribute(el, 'content', description));
      document.querySelectorAll('meta[property="og:title"],meta[name="twitter:title"]').forEach(el => attribute(el, 'content', couple + ' | Wedding Invitation'));
      document.querySelectorAll('.zy-hero__names, .zy-closing__names').forEach(el => {
        const names = el.querySelectorAll('.zy-hero__name');
        if (names[0] && names[0].textContent !== 'Bushra Ansari') names[0].textContent = 'Bushra Ansari';
        if (names[1] && names[1].textContent !== 'Imran Ansari') names[1].textContent = 'Imran Ansari';
      });
      attribute(document.querySelector('.zy-hero'), 'aria-label', couple);
      text('.zy-hero__occasion', occasion);
      text('.zy-hero__date', dates);
      text('.zy-hero__city', 'Uttar Pradesh');
      text('.zy-scratch__date', dates);
      text('.zy-scratch__names, .zy-invite__sign', couple);
      text('.zy-closing__tag', '#BushraWedsImran');
      text('.zy-closing__foot', dates ? dates + ' · Uttar Pradesh' : '');
      text('.zy-invite__note > span', 'Together with our families, we warmly invite you to celebrate ' + (events.length ? 'our ' + occasion : 'our wedding') + '. Your presence and duas will make our celebration complete.');
      document.querySelectorAll('.zy-family').forEach(el => {
        const daughter = el.querySelector('.zy-family__lead')?.textContent.trim() === 'Daughter of';
        const parents = daughter ? ['Haroon Rasheed', 'Salma'] : ['Hashmuddin Ansari', 'Momina'];
        const people = el.querySelectorAll('.zy-family__person');
        people.forEach((person, i) => {
          const value = (parents[i] || '') + (i === 0 ? ' & ' : '');
          if (person.textContent !== value) person.textContent = value;
        });
      });
      document.querySelectorAll('.zy-medallion__letter').forEach((el, i) => {
        const value = i % 2 ? 'I' : 'B';
        if (el.textContent !== value) el.textContent = value;
      });
      const list = document.querySelector('.zy-events__list');
      if (list && (list.dataset.invitationCards !== view || list.querySelectorAll('[data-invitation-event]').length !== events.length)) {
        list.innerHTML = events.map((event, i) => event.html.replace(/(<span[^>]*class="zy-event__num"[^>]*>)[^<]*/, '$1' + String(i + 1).padStart(2, '0'))).join('');
        list.dataset.invitationCards = view;
      }
      const contacts = document.querySelector('.zy-hosts__cards');
      if (contacts && contacts.dataset.invitationContacts !== 'true') {
        contacts.innerHTML = data.contactsHTML;
        contacts.dataset.invitationContacts = 'true';
      }
      text('.zy-venue__name', data.events[0].venue);
      text('.zy-venue__place', data.events[0].address);
      document.querySelectorAll('.zy-venue__go > a').forEach(el => {
        attribute(el, 'href', data.events[0].map);
        attribute(el, 'target', '_self');
      });
      // The demo's QR points to its sample venue, and parking was not specified.
      document.querySelectorAll('.zy-venue__scan,.zy-venue__note').forEach(el => el.remove());
      countdown(events);
      openingScreen();
    } finally { observe(); }
  }
  observe();
  apply();
  document.addEventListener('DOMContentLoaded', apply);
  window.addEventListener('load', apply);
  window.addEventListener('resize', apply);
  function updateFromURL() {
    invite = selection(location.search, location.hash);
    view = invite.view;
    root.dataset.invitationView = view;
    apply();
  }
  window.addEventListener('popstate', updateFromURL);
  window.addEventListener('hashchange', updateFromURL);
  // Keep section navigation from replacing the envelope parameters in the hash.
  document.addEventListener('click', event => {
    const link = event.target.closest?.('.zaytoon a[href^="#"]');
    const href = link?.getAttribute('href');
    const target = href?.length > 1 ? document.getElementById(href.slice(1)) : null;
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    target.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  }, true);
  setInterval(() => {
    observer.disconnect();
    countdown(chosen());
    observe();
  }, 1000);
})();
