// 홈 구역(사이즈 찾기, 제품군, 추천 제품). 모두 products.json에서 만든다.
import { esc, won, link, listLink, prices, nameLine } from './views.js';

const $ = (s) => document.querySelector(s);
const byId = (data, id) => data.products.find((p) => p.id === id);

export function renderHome(data) {
  finder(data);
  categories(data);
  highlight(byId(data, data.home?.highlight));
}

// 싱크볼을 실제 폭 비율로 보여 준다. 투명 배경 이미지(cutout)가 있는 제품만 나온다.
// 사진은 제품 좌우 여백이 3%로 같아야 비율이 맞는다.
function finder(data) {
  const box = $('#finder');
  const sinks = data.products.filter((p) => p.width && p.cutout);
  if (!sinks.length) { box.hidden = true; return; }
  const widths = [...new Set(sinks.map((p) => p.width))].sort((a, b) => a - b);
  const max = widths.at(-1);

  box.innerHTML = `<div class="wrap finder-in">
    <div class="finder-text">
      <h1>폭 ${widths[0]}부터 ${max}까지,<br>자리에 맞는 싱크볼</h1>
      <p>폭을 고르면 실제 비율로 비교됩니다.</p>
      <div class="models" role="group" aria-label="같은 폭의 모델"></div>
      <a class="link" href="${esc(listLink({ category: sinks[0].category, view: 'table' }))}">전 모델 규격표</a>
    </div>
    <div class="stage"><div class="stage-item"><p class="dim"><span></span></p><img alt=""></div></div>
    <div class="widths" role="group" aria-label="싱크볼 폭(mm)">${widths.map((w) =>
      `<button type="button" value="${w}">${w}</button>`).join('')}</div>
    <div class="picked" aria-live="polite"></div>
  </div>`;

  const show = (p) => {
    const same = sinks.filter((s) => s.width === p.width);
    box.querySelector('.stage-item').style.width = `${(p.width / max) * 100}%`;
    box.querySelector('.dim span').textContent = `${p.width}mm`;
    const img = box.querySelector('.stage img');
    img.src = p.cutout; img.alt = p.model;
    box.querySelectorAll('.widths button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.value) === p.width)));
    box.querySelector('.models').innerHTML = same.length < 2 ? '' : same.map((s) =>
      `<button type="button" value="${esc(s.id)}" aria-pressed="${s === p}">${esc(s.model)}</button>`).join('');
    box.querySelector('.picked').innerHTML = `<div class="picked-name"><strong>${esc(p.model)}</strong>${nameLine(p)}</div>
      <div class="picked-buy">${prices(p)}<a class="btn-main" href="${link(p)}">상세 규격</a></div>`;
  };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.closest('.widths')) { show(sinks.find((s) => s.width === Number(b.value))); return; }
    const id = b.value;
    show(byId(data, id));
    box.querySelector(`.models [value="${CSS.escape(id)}"]`)?.focus();
  });
  show(sinks.find((p) => p.id === data.home?.hero) || sinks[0]);
  // 폭이 많아 가로로 넘칠 때 선택한 폭이 보이게 한다.
  const strip = box.querySelector('.widths');
  strip.scrollLeft = strip.querySelector('[aria-pressed="true"]').offsetLeft - strip.offsetLeft - strip.clientWidth / 2;
}

function categories(data) {
  const tiles = data.categories.map((c) => {
    const list = data.products.filter((p) => p.category === c.id);
    if (!list.length) return '';
    const amounts = list.flatMap((p) => p.prices.map((x) => x.amount)).filter((n) => typeof n === 'number');
    return `<a class="tile" href="${esc(listLink({ category: c.id }))}">
      <span class="tile-photo"><img src="${esc(list[0].photo)}" alt="" loading="lazy"></span>
      <strong>${esc(c.name)}<small>${list.length}종</small></strong>
      <span class="tile-info">${amounts.length ? `${won(Math.min(...amounts))}부터` : ''}</span></a>`;
  }).join('');
  $('#categories').innerHTML = `<div class="home-head"><h2>제품군</h2><a class="link" href="${listLink()}">전체 제품 ${data.products.length}</a></div><div class="tiles">${tiles}</div>`;
}

function highlight(p) {
  const box = $('#highlight');
  if (!p) { box.hidden = true; return; }
  box.innerHTML = `<div class="wrap feature">
    <div class="feature-text">${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}
      <h2>${esc(p.name)}</h2><p class="model">${esc(p.model)}</p>${prices(p)}
      <a class="btn-main" href="${link(p)}">상세 규격</a></div>
    <div class="feature-photo"><img src="${esc(p.photo)}" alt="${esc(p.model)}" loading="lazy"></div>
  </div>`;
}
