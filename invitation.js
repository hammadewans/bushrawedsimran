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
      // Keep at least one event visible when no valid event flag is supplied.
      view: nikah && walima ? 'both' : walima ? 'walima' : 'nikah',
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
  const description = 'With love and blessings, we invite you to celebrate with Bushra Ansari and Imran Ansari. Open your invitation for event details.';
  let scheduled = false;
  const observer = new MutationObserver(() => {
    if (!scheduled) {
      scheduled = true;
      queueMicrotask(() => { scheduled = false; apply(); });
    }
  });
  function observe() {
    observer.observe(root, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ['content', 'name', 'media']
    });
  }
  function browserTheme() {
    if (!document.head) return;
    // Remote template hydration can remove or replace our browser theme metadata.
    const tags = [...document.querySelectorAll('meta[name="theme-color" i]')];
    const theme = tags.shift() || document.createElement('meta');
    attribute(theme, 'name', 'theme-color');
    attribute(theme, 'content', '#173f35');
    theme.removeAttribute('media');
    if (theme.parentElement !== document.head) document.head.append(theme);
    tags.forEach(tag => tag.remove());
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
  let checkingAssets = false;
  let revealTimer = null;
  let assetsReady = false;
  const imageTasks = new WeakMap();
  let recipientFontTask;
  function prepareRecipientFont() {
    if (!document.fonts) return Promise.resolve();
    // Force the cover font to load even while its text is hidden by the loader.
    if (!recipientFontTask) {
      recipientFontTask = document.fonts.load('400 32px "Great Vibes"', 'To,')
        .catch(() => []);
    }
    return recipientFontTask;
  }
  function prepareImage(image) {
    // Hidden and offscreen images must load before the invitation is revealed.
    image.loading = 'eager';
    const source = image.currentSrc || image.src;
    const previous = imageTasks.get(image);
    if (previous?.source === source) return previous.promise;
    const promise = new Promise(resolve => {
      const finish = () => {
        image.removeEventListener('load', finish);
        image.removeEventListener('error', finish);
        // A failed decorative image must not leave the loader stuck forever.
        if (image.naturalWidth && image.decode) image.decode().catch(() => {}).then(resolve);
        else resolve();
      };
      image.addEventListener('load', finish, { once: true });
      image.addEventListener('error', finish, { once: true });
      if (image.complete) finish();
    });
    imageTasks.set(image, { source, promise });
    return promise;
  }
  function openingScreen() {
    if (root.dataset.invitationReady) return;
    const bootElements = [...document.querySelectorAll('#invitation-boot')];
    bootElement = bootElements[0] || bootElement;
    bootElements.slice(1).forEach(element => element.remove());
    if (!bootElement) {
      bootElement = document.createElement('div');
      bootElement.id = 'invitation-boot';
      bootElement.setAttribute('role', 'status');
      bootElement.setAttribute('aria-label', 'Loading invitation');
      bootElement.setAttribute('aria-busy', 'true');
      bootElement.innerHTML = '<span class="invitation-boot-spinner" aria-hidden="true"></span>';
    }
    if (!bootElement.isConnected || (document.body && bootElement.parentElement !== document.body)) {
      if (document.body) document.body.prepend(bootElement);
      else root.append(bootElement);
    }
    clearTimeout(revealTimer);
    // load includes the page's stylesheets and scripts; the remote runtime can
    // still replace content afterwards, so also wait for its images and fonts.
    if (document.readyState !== 'complete' || !document.querySelector('.zy-intro__open')) return;
    if (!assetsReady) {
      if (checkingAssets) return;
      checkingAssets = true;
      const images = [...document.querySelectorAll('.wedding-render img')];
      Promise.all([
        ...images.map(prepareImage),
        prepareRecipientFont(),
        document.fonts?.ready || Promise.resolve()
      ]).then(() => {
        checkingAssets = false;
        const current = [...document.querySelectorAll('.wedding-render img')];
        assetsReady = current.every(image => imageTasks.get(image)?.source === (image.currentSrc || image.src) && image.complete);
        apply();
      });
      return;
    }
    const images = [...document.querySelectorAll('.wedding-render img')];
    if (images.some(image => imageTasks.get(image)?.source !== (image.currentSrc || image.src) || !image.complete)) {
      assetsReady = false;
      openingScreen();
      return;
    }
    // Allow late hydration changes to settle before showing the finished page.
    revealTimer = setTimeout(() => {
      root.dataset.invitationReady = 'true';
      bootElement.remove();
    }, 250);
  }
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
      const value = invite.name ? 'To, ' + invite.name : '';
      if (name.textContent !== value) {
        const prefix = document.createElement('span');
        prefix.className = 'invitation-recipient__to';
        prefix.textContent = 'To,';
        name.replaceChildren(...(invite.name ? [prefix, document.createTextNode(' ' + invite.name)] : []));
      }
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
      browserTheme();
      // The remote template can recreate its default venue during hydration.
      document.querySelectorAll('.zy-venue, .zaytoon a[href*="zy-venue"]').forEach(el => el.remove());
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
      document.querySelectorAll('.zy-blessing__families').forEach(families => {
        const daughter = [...families.querySelectorAll('.zy-family')].find(el =>
          el.querySelector('.zy-family__lead')?.textContent.trim() === 'Daughter of');
        if (daughter && families.firstElementChild !== daughter) families.prepend(daughter);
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
    target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, true);
  setInterval(() => {
    observer.disconnect();
    countdown(chosen());
    observe();
  }, 1000);
})();
