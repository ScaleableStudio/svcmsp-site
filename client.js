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

// The concept has no submission route; a live build sends to data-endpoint (#19). Register prevention before enabling any fields.
const form = document.getElementById('enquiry');
if (form) {
  const error = document.getElementById('f-error');
  const status = document.getElementById('f-status');
  const validate = control => {
    if (!control.willValidate) return;
    const invalid = !control.checkValidity();
    control.setAttribute('aria-invalid', String(invalid));
    const ids = (control.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== 'f-error');
    if (invalid) ids.push('f-error');
    if (ids.length) control.setAttribute('aria-describedby', ids.join(' '));
    else control.removeAttribute('aria-describedby');
  };
  form.addEventListener('submit', event => {
    event.preventDefault();
    status.hidden = true;
    const controls = Array.from(form.elements).filter(control => control.willValidate);
    controls.forEach(validate);
    const invalid = controls.filter(control => !control.checkValidity());
    error.hidden = invalid.length === 0;
    if (invalid.length) {
      error.textContent = 'Please complete the highlighted fields and use a valid email address.';
      invalid[0].focus();
      return;
    }
    const show = text => {
      if (text) status.textContent = text;
      status.hidden = false;
      status.setAttribute('tabindex', '-1');
      status.focus();
    };
    const endpoint = form.dataset.endpoint;
    if (!endpoint) { show(); return; } // concept preview: nothing is sent
    // Live build (#19): send the fields to the enquiry route as JSON. Nothing is stored in the browser.
    const button = form.querySelector('button[type="submit"]');
    const data = Object.fromEntries(new FormData(form));
    data.consent = form.elements.consent.checked ? 'on' : '';
    button.disabled = true;
    show(form.dataset.sending);
    fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data), credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(response => response.json().catch(() => ({})).then(body => ({ ok: response.ok && body.ok, body })))
      .then(({ ok, body }) => {
        if (ok) { form.reset(); show(form.dataset.sent); return; }
        status.hidden = true;
        error.textContent = body.error || form.dataset.failed;
        error.hidden = false;
        const field = body.field && form.elements[body.field];
        if (field && field.focus) { field.setAttribute('aria-invalid', 'true'); field.focus(); }
      })
      .catch(() => { status.hidden = true; error.textContent = form.dataset.failed; error.hidden = false; })
      .finally(() => { button.disabled = false; });
  });
  form.addEventListener('input', event => {
    status.hidden = true;
    if (event.target.hasAttribute('aria-invalid')) validate(event.target);
    error.hidden = !form.querySelector('[aria-invalid="true"]');
  });
  form.querySelector('fieldset').disabled = false;
}
