/* Progressive enhancement: links, biographies, and native form work without JS. */
document.documentElement.classList.remove('no-js-nav');
const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
menu.hidden = false;
const closeMenu = () => {
  menu.setAttribute('aria-expanded', 'false');
  navigation.classList.remove('is-open');
};
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
});
navigation.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link) return;
  const wasOpen = menu.getAttribute('aria-expanded') === 'true';
  closeMenu();
  if (wasOpen) {
    const target = document.querySelector(link.getAttribute('href'));
    if (target) {
      target.setAttribute('tabindex', '-1');
      target.focus({preventScroll: true});
      target.addEventListener('blur', () => target.removeAttribute('tabindex'), {once: true});
    }
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu(); menu.focus();
  }
});
matchMedia('(min-width: 1101px)').addEventListener('change', closeMenu);
document.querySelector('[data-year]').textContent = new Date().getFullYear();
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      navigation.querySelectorAll('[aria-current]').forEach(a => a.removeAttribute('aria-current'));
      navigation.querySelector(`a[href="#${entry.target.id}"]`)?.setAttribute('aria-current', 'location');
    }
  }, {rootMargin: '-15% 0px -60% 0px'});
  for (const link of navigation.querySelectorAll('a')) {
    const target = document.querySelector(link.getAttribute('href'));
    if (target) observer.observe(target);
  }
}
const form = document.querySelector('#contact-form');
const status = document.querySelector('#form-status');
const submissionId = document.querySelector('[name="submission_id"]');
submissionId.value = crypto.randomUUID();
const confirmation = document.querySelector('#partnership-confirmation');
const sponsorship = document.querySelector('#cf-sponsorship');
const specificGrant = document.querySelector('#cf-specific-grant');
function setConditional(trigger, containerId, enabled) {
  const container = document.getElementById(containerId);
  container.hidden = !enabled;
  trigger.setAttribute('aria-expanded', String(enabled));
  container.querySelectorAll('input,textarea,select').forEach(input => input.disabled = !enabled);
}
function updateConditionals() {
  setConditional(sponsorship, 'sponsorship-details', sponsorship.checked);
  setConditional(specificGrant, 'grant-details', specificGrant.value === 'Yes');
}
sponsorship.addEventListener('change', updateConditionals);
specificGrant.addEventListener('change', updateConditionals);
updateConditionals();
const materials = document.querySelector('#cf-materials');
const fileError = document.querySelector('#file-error');
function validateFiles() {
  const files = Array.from(materials.files);
  const allowed = /\.(pdf|doc|docx|ppt|pptx|txt|jpe?g|png)$/i;
  const error = files.length > 3 ? 'Please choose up to 3 files, or share a link to your materials.'
    : files.reduce((total, file) => total + file.size, 0) > 3 * 1024 * 1024 ? 'Please keep the total attachment size under 3 MB. You can share a link for larger materials.'
    : files.some(file => !allowed.test(file.name)) ? 'Please use PDF, Word, PowerPoint, plain text, JPG, or PNG files.' : '';
  materials.setCustomValidity(error);
  materials.setAttribute('aria-invalid', String(Boolean(error)));
  fileError.textContent = error;
  return !error;
}
materials.addEventListener('change', validateFiles);
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (form.elements._gotcha.value) return;
  if (!validateFiles()) { materials.reportValidity(); return; }
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  status.dataset.state = 'pending';
  status.textContent = 'Sending your partnership inquiry…';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);
  try {
    const response = await fetch(form.action, {
      method: 'POST', body: new FormData(form), headers: {'Accept': 'application/json'}, signal: controller.signal
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.ok !== true) {
      const error = new Error('Submission not accepted');
      error.publicMessage = typeof result.error === 'string' ? result.error : null;
      throw error;
    }
    status.dataset.state = 'success';
    status.textContent = '';
    form.reset();
    updateConditionals();
    form.hidden = true;
    confirmation.hidden = false;
    confirmation.focus();
  } catch (error) {
    status.dataset.state = 'error';
    status.textContent = error.publicMessage || (error.name === 'AbortError'
      ? 'The connection timed out. We could not confirm receipt. Your inquiry is still here; please try again or email david@kiduna.ai.'
      : 'Your inquiry could not be submitted. Your details are still here; please try again or email david@kiduna.ai.');
  } finally {
    clearTimeout(timeout); submit.disabled = false;
    if (!form.hidden) status.focus({preventScroll: true});
  }
});
