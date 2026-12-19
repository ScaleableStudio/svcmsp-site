'use strict';
// Progressively enhance ordinary navigation links. With no JS, the links stay visible.
const menu = document.querySelector('.menu-btn');
const nav = document.getElementById('site-nav');
const mobile = window.matchMedia('(max-width: 980px)');
const setMenu = open => {
  document.body.classList.toggle('nav-open', open);
  menu.setAttribute('aria-expanded', String(open));
};
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('click', event => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
});
document.querySelector('.site-head').addEventListener('focusout', event => {
  if (!event.currentTarget.contains(event.relatedTarget)) setMenu(false);
});
nav.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
mobile.addEventListener('change', () => setMenu(false));
document.documentElement.classList.add('js');

// Discovery form (Ken approved 2026-12-19). The questions come from site.json; this script only moves between steps,
// checks the required answers and, in a live build, sends to data-endpoint (#19). The fields /api/enquiry accepts are
// unchanged: name, email, organization, type, consent, website, and message, which carries every discovery answer.
// Nothing is stored in the browser. Register prevention before enabling any fields.
const form = document.getElementById('enquiry');
if (form) {
  const error = document.getElementById('f-error');
  const status = document.getElementById('f-status');
  const statusText = document.getElementById('f-status-text');
  const steps = Array.from(form.querySelectorAll('.step'));
  const total = steps.length - 1; // the last step is the review
  const rail = Array.from(form.querySelectorAll('.rail li'));
  const back = document.getElementById('d-back');
  const nextLabel = document.getElementById('d-next');
  const submit = form.querySelector('button[type="submit"]');
  const times = (form.dataset.times || '').split('|');
  const EMAIL = /^[^\s@<>()",;]+@[^\s@<>()",;]+\.[a-z]{2,}$/i;
  let at = 0;

  const questions = Array.from(form.querySelectorAll('.q[data-q]'));
  const shown = q => !q.hidden;
  const answer = q => {
    const name = q.dataset.q;
    if (q.matches('fieldset')) return Array.from(q.querySelectorAll(`input[name="${name}"]:checked`)).map(i => i.value);
    const input = q.querySelector('input, textarea');
    if (input.type === 'checkbox') return input.checked ? ['on'] : [];
    return input.value.trim() ? [input.value.trim()] : [];
  };
  const byName = name => questions.find(q => q.dataset.q === name);
  const value = name => { const q = byName(name); return q && shown(q) ? answer(q).join(', ') : ''; };

  // Follow-up questions appear only when an earlier answer calls for them (data-show-q / -in / -not-in).
  const applyConditions = () => {
    for (const q of questions.filter(x => x.dataset.showQ)) {
      const given = answer(byName(q.dataset.showQ));
      const list = attr => (q.dataset[attr] || '').split('|').filter(Boolean);
      q.hidden = q.dataset.showIn ? !given.some(v => list('showIn').includes(v)) : !(given.length && !given.some(v => list('showNotIn').includes(v)));
    }
  };

  // Every shown answer that has a short label, step by step: the brief, the review and the email all read this.
  const summary = () => steps.slice(0, total).map(step => Array.from(step.querySelectorAll('.q[data-short]')).filter(shown)
    .map(q => [q.dataset.short, answer(q).join(', ')]).filter(([, v]) => v));
  const compose = () => {
    const lines = ['DISCOVERY ANSWERS'];
    summary().forEach(rows => rows.forEach(([k, v]) => lines.push(`${k}: ${v}`)));
    lines.push('', 'IN THEIR WORDS', value('note') || '(nothing added)');
    return lines.join('\n').slice(0, 4000);
  };

  const renderBrief = () => {
    const all = summary();
    document.querySelectorAll('#d-brief li').forEach((li, i) => {
      const rows = i === 0 ? [['', value('type')]] : i === total - 1 ? [['', [value('name'), value('email'), value('channel')].filter(Boolean).join(' · ')]] : all[i];
      const text = rows.map(([, v]) => v).filter(Boolean).join(' · ');
      const slot = li.querySelector('span:last-child > span');
      li.classList.toggle('filled', Boolean(text));
      slot.className = text ? 'v' : 'e';
      slot.textContent = text || (i === 4 ? 'Optional' : 'Not yet chosen');
    });
  };

  const buildReview = () => {
    const list = document.getElementById('d-review');
    list.replaceChildren();
    document.querySelectorAll('#d-brief li').forEach((li, i) => {
      const text = li.classList.contains('filled') ? li.querySelector('.v').textContent : '';
      const extra = i === total - 1 ? [value('organization'), value('phone')].filter(Boolean).join(' · ') : '';
      if (!text && !extra) return;
      const row = document.createElement('div');
      const term = document.createElement('dt'); term.textContent = li.querySelector('b').textContent;
      const detail = document.createElement('dd'); detail.textContent = [text, extra].filter(Boolean).join(' · ');
      const edit = document.createElement('dd'); edit.className = 'edit';
      const button = document.createElement('button'); button.type = 'button'; button.textContent = 'Edit';
      button.setAttribute('aria-label', `Edit ${term.textContent.toLowerCase()}`);
      button.addEventListener('click', () => show(i));
      edit.append(button); row.append(term, detail, edit); list.append(row);
    });
    const note = value('note');
    if (note) {
      const row = document.createElement('div'), term = document.createElement('dt'), detail = document.createElement('dd');
      term.textContent = 'Your note'; detail.textContent = note; row.append(term, detail); list.append(row);
    }
  };

  const update = () => { applyConditions(); renderBrief(); };

  function show(i, focus = true) {
    at = i;
    error.hidden = true;
    steps.forEach((step, k) => { step.hidden = k !== i; });
    rail.forEach((r, k) => { r.className = k < i ? 'done' : k === i ? 'on' : ''; });
    const review = i === total;
    document.getElementById('d-progress').textContent = review ? 'Review' : `Step ${i + 1} of ${total}`;
    document.getElementById('d-name').textContent = review ? '' : steps[i].dataset.name;
    back.hidden = i === 0;
    nextLabel.textContent = review ? form.dataset.sendLabel : i === total - 1 ? form.dataset.review : form.dataset.continue;
    document.getElementById('d-time').textContent = times[Math.min(i, times.length - 1)] || '';
    if (review) buildReview();
    if (focus) { steps[i].querySelector('.step-title').focus({ preventScroll: true }); form.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }

  const describe = (control, invalid) => {
    const ids = (control.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== 'f-error');
    if (invalid) ids.push('f-error');
    if (ids.length) control.setAttribute('aria-describedby', ids.join(' ')); else control.removeAttribute('aria-describedby');
    control.setAttribute('aria-invalid', String(invalid));
  };
  const validate = i => {
    let first = null;
    for (const q of Array.from(steps[i].querySelectorAll('.q[data-required]')).filter(shown)) {
      const control = q.querySelector('input, textarea');
      const given = answer(q);
      const invalid = !given.length || (control.type === 'email' && !EMAIL.test(given[0]));
      const note = q.querySelector('.q-error');
      if (note) note.hidden = !invalid;
      if (q.matches('fieldset')) q.querySelectorAll('input').forEach(input => describe(input, invalid)); else describe(control, invalid);
      if (invalid && !first) first = control;
    }
    if (first) {
      error.textContent = i === total - 1 ? form.dataset.contactError : form.dataset.stepError;
      error.hidden = false;
      first.focus();
    }
    return !first;
  };

  const finish = text => {
    steps.forEach(step => { step.hidden = true; });
    document.getElementById('d-actions').hidden = true;
    form.querySelector('.dtop').hidden = true;
    if (text) statusText.textContent = text;
    status.hidden = false;
    status.focus();
  };

  form.addEventListener('submit', event => {
    event.preventDefault();
    status.hidden = true;
    if (at < total) { if (validate(at)) show(at + 1); return; }
    const endpoint = form.dataset.endpoint;
    if (!endpoint) { finish(); return; } // concept preview: nothing is sent
    // Live build (#19): the same fields as before, as JSON, with the discovery answers in message.
    const data = { name: value('name'), email: value('email'), organization: value('organization'), type: value('type'),
      message: compose(), consent: form.elements.consent.checked ? 'on' : '', website: form.elements.website ? form.elements.website.value : '' };
    submit.disabled = true;
    nextLabel.textContent = form.dataset.sending;
    fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data), credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(response => response.json().catch(() => ({})).then(body => ({ ok: response.ok && body.ok, body })))
      .then(({ ok, body }) => {
        nextLabel.textContent = form.dataset.sendLabel;
        if (ok) { finish(form.dataset.sent); form.reset(); return; }
        error.textContent = body.error || form.dataset.failed;
        error.hidden = false;
        const q = body.field && byName(body.field === 'message' ? 'note' : body.field);
        if (q) { const control = q.querySelector('input, textarea'); show(steps.indexOf(q.closest('.step')), false); error.textContent = body.error; error.hidden = false; describe(control, true); control.focus(); }
      })
      .catch(() => { nextLabel.textContent = form.dataset.sendLabel; error.textContent = form.dataset.failed; error.hidden = false; })
      .finally(() => { submit.disabled = false; });
  });

  // Optional single-choice pills can be cleared by choosing them again.
  form.addEventListener('pointerdown', event => { const pill = event.target.closest('.chips.seg .chip'); if (pill) { const input = pill.querySelector('input'); input.dataset.was = input.checked ? '1' : ''; } });
  form.addEventListener('click', event => {
    const input = event.target.closest('.chips.seg .chip input');
    if (input && input.dataset.was === '1') { input.checked = false; input.dataset.was = ''; update(); }
  });
  form.addEventListener('input', event => {
    status.hidden = true;
    const q = event.target.closest('.q');
    if (q && q.querySelector('[aria-invalid="true"]')) {
      const fine = answer(q).length && !(event.target.type === 'email' && !EMAIL.test(event.target.value.trim()));
      if (fine) { q.querySelectorAll('[aria-invalid]').forEach(c => describe(c, false)); const note = q.querySelector('.q-error'); if (note) note.hidden = true; }
    }
    if (!form.querySelector('[aria-invalid="true"]')) error.hidden = true;
    update();
  });
  form.addEventListener('change', update);
  back.addEventListener('click', () => show(at - 1));
  update();
  show(0, false);
  form.querySelector('fieldset').disabled = false;
}

// Animated images (build.js anim): play only while on screen, never on their own when reduced motion is asked for.
// The button pauses or plays; a visitor's choice holds until they change it.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('.anim').forEach(box => {
  const video = box.querySelector('video'), toggle = box.querySelector('.anim-toggle');
  if (!video || !toggle || typeof video.play !== 'function' || !video.canPlayType('video/mp4') && !video.canPlayType('video/webm')) return;
  let chosen = null, visible = false;
  const wanted = () => (chosen === null ? !calm.matches : chosen) && visible;
  const label = playing => { toggle.textContent = playing ? 'Pause animation' : 'Play animation'; toggle.setAttribute('aria-pressed', String(!playing)); };
  const sync = () => {
    if (wanted()) { const p = video.play(); if (p && p.catch) p.catch(() => label(false)); } else video.pause();
    label(chosen === null ? !calm.matches : chosen);
  };
  toggle.addEventListener('click', () => { chosen = !(chosen === null ? !calm.matches : chosen); sync(); });
  if (calm.addEventListener) calm.addEventListener('change', sync);
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => { visible = entries[entries.length - 1].isIntersecting; sync(); }, { rootMargin: '200px' }).observe(box);
  else visible = true;
  toggle.hidden = false;
  sync();
});
