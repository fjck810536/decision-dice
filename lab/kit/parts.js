// Small HTML primitives. Strings passed as content are trusted templates, never user input.
const symbols = {
  tune:'M3 7h5m4 0h9M3 17h9m4 0h5M8 4v6m8 4v6',
  compare:'M3 4h18v16H3zM12 4v16',
  muted:'M11 4 5 9H2v6h3l6 5zM16 9l6 6m-6 0 6-6',
  sound:'M11 4 5 9H2v6h3l6 5zM15 8q4 4 0 8m3-11q7 7 0 14',
  home:'M3 10l9-7 9 7v10h-6v-7H9v7H3z',
  next:'M5 5l10 7-10 7zM19 5v14',prev:'M19 5 9 12l10 7zM5 5v14',
  play:'M6 4l13 8-13 8z',pause:'M7 5v14M17 5v14',
  replay:'M3 10a9 9 0 1 1 2 8M3 4v6h6', down:'M6 9l6 6 6-6',
  link:'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  close:'M5 5l14 14M5 19 19 5', arrow:'M4 12h16m-7-7 7 7-7 7', back:'M20 12H4m7 7-7-7 7-7',
  save:'M4 3h13l3 3v15H4zM8 3v6h8V3M8 21v-8h8v8',
  die:'M2 7 12 2l10 5v10l-10 5-10-5zM2 7l10 5 10-5m-10 5v10M6 12v.5m12-1v.5m-2 3v.5',
};
export const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[name]}"/></svg>`;
export const key = (action, content, kind = '', attributes = '') =>
  `<button class="key ${kind}" data-action="${action}" ${attributes}>${content}</button>`;
export const lamp = (label, lit=true) => `<span class="lamp" data-lit="${lit}">${label}</span>`;
export const stage = (label, body) => `<section class="well" aria-label="${label}">${body}</section>`;
export const readout = (label, value) => `<div class="readout"><span>${label}</span><strong>${value}</strong></div>`;
export const keys = content => `<div class="keys">${content}</div>`;
export const selector = (label, action, pairs, value) =>
  `<select aria-label="${label}" data-field="${action}">${Object.entries(pairs).map(([k,text]) =>
    `<option value="${k}" ${k===String(value)?'selected':''}>${text}</option>`).join('')}</select>`;
export function stepper(field, label, value, min, max) {
  const button = (delta,text) => key('step',text,'step',
    `data-field="${field}" data-delta="${delta}" aria-label="${label}${delta>0?'增加':'減少'}"`);
  return `<div class="stepper">${button(-1,'−')}
    <input aria-label="${label}" data-field="${field}" type="number" inputmode="${min<0?'text':'numeric'}" min="${min}" max="${max}" value="${value}">
    ${button(1,'＋')}</div>`;
}
export const drawer = (label, body) => `<details class="drawer"><summary>${label}${icon('down')}</summary>${body}</details>`;
export const switchKey = (action, label, on) => key(action, label, 'switch', `role="switch" aria-checked="${on}"`);
export function bindActions(host, callback) {
  host.addEventListener('click', e => {
    const key = e.target.closest('[data-action]');
    if (key && !key.disabled) callback(key.dataset.action, key);
  });
  host.addEventListener('change', e => {
    if (e.target.matches('input[data-field],select[data-field]')) callback('input', e.target);
  });
}
