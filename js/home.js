// 홈 구역(사이즈 찾기, 분류, 추천 제품, 비교 제품). 모두 products.json에서 만든다.
import { esc, won, link, listLink, prices, nameLine, outer, inner, cutting } from './views.js';
import { brandsOf } from './filter.js';

const $ = (s) => document.querySelector(s);
const byId = (data, id) => data.products.find((p) => p.id === id);

export function renderHome(data) {
  finder(data);
  categories(data);
  highlight(byId(data, data.home?.highlight));
  comparison(byId(data, data.home?.compare));
  closing(data);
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
    const cell = (label, value) => `<div><dt>${label}</dt><dd>${esc(value || '문의')}</dd></div>`;
    box.querySelector('.picked').innerHTML = `<div class="picked-name"><strong>${esc(p.model)}</strong>${nameLine(p)}</div>
      <dl>${cell('외관', outer(p))}${cell('내부', inner(p))}${cell('커팅', cutting(p))}</dl>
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
      <strong>${esc(c.name)}</strong>
      <span class="tile-info"><span>${list.length}종</span>${amounts.length ? `<span>${won(Math.min(...amounts))}부터</span>` : ''}</span></a>`;
  }).join('');
  $('#categories').innerHTML = `<div class="home-head"><h2>제품군</h2><a class="link" href="${listLink()}">전체 제품 ${data.products.length}</a></div><div class="tiles">${tiles}</div>`;
}

function highlight(p) {
  const box = $('#highlight');
  if (!p) { box.hidden = true; return; }
  const d = p.drawings?.[0];
  box.innerHTML = `<div class="wrap feature">
    <div class="feature-text">${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}
      <h2>${esc(p.name)}</h2><p class="model">${esc(p.model)}</p>${prices(p)}
      <a class="btn-main" href="${link(p)}">상세 규격</a></div>
    <div class="feature-photo"><img src="${esc(p.photo)}" alt="${esc(p.model)}" loading="lazy"></div>
    ${d ? `<div class="feature-drawing"><img src="${esc(d.src)}" alt="${esc(d.caption)}" loading="lazy"></div>` : ''}
  </div>`;
}

function comparison(p) {
  const box = $('#compare');
  if (!p?.compare) { box.hidden = true; return; }
  // 모델끼리 값이 다른 항목만 뽑아 보여 준다.
  const diff = p.compare.rows.filter((r) => new Set(r.values).size > 1);
  const cells = (r) => r.values.map((v) => `<td>${esc(v)}</td>`).join('');
  box.innerHTML = `<div class="wrap versus">
    <div class="versus-photo"><img src="${esc(p.photo)}" alt="${esc(p.model)}" loading="lazy"></div>
    <div><h2>${esc(p.name)}</h2>${prices(p)}
      ${diff.length ? `<table><caption>모델별로 다른 점</caption><thead><tr><td></td>${p.compare.models.map((m) => `<th scope="col">${esc(m)}</th>`).join('')}</tr></thead>
      <tbody>${diff.map((r) => `<tr><th scope="row">${esc(r.label || r.group)}</th>${cells(r)}</tr>`).join('')}</tbody></table>` : ''}
      <a class="btn-main" href="${link(p)}">전체 비교표</a></div></div>`;
}

// 마지막 구역: 브랜드별로 들어가는 길. 브랜드가 하나면 전체 제품 버튼만 남는다.
function closing(data) {
  const brands = brandsOf(data.products);
  const item = (b) => {
    const list = data.products.filter((p) => p.brand === b);
    const names = data.categories.filter((c) => list.some((p) => p.category === c.id)).map((c) => c.name);
    return `<li><a href="${esc(listLink({ brand: b }))}"><strong>${esc(b)}</strong><span>${esc(names.join(', '))}</span><span>${list.length}종</span></a></li>`;
  };
  $('#closing').innerHTML = `${brands.length > 1 ? `<h2>브랜드</h2><ul class="brands">${brands.map(item).join('')}</ul>` : ''}
    <a class="btn-main" href="${listLink()}">전체 제품 보기</a>`;
}
