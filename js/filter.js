// 검색·필터·정렬 규칙. 화면과 무관한 순수 함수만 둔다.
export const EMPTY = { q: '', category: '', brand: '', width: '', install: '', sort: '' };

const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9가-힣]/g, '');
const band = (width) => Math.floor(width / 100) * 100;
const lowest = (p) => Math.min(...p.prices.map((x) => x.amount ?? Infinity));

// 제품 데이터에 있는 폭만 100mm 단위로 묶어 돌려준다. 예: [500, 600, 800, 900]
export const widthBands = (products) =>
  [...new Set(products.filter((p) => p.width).map((p) => band(p.width)))].sort((a, b) => a - b);

export const brandsOf = (products) => [...new Set(products.map((p) => p.brand).filter(Boolean))];

export function applyFilter(products, { q, category, brand, width, install, sort }) {
  const key = norm(q);
  const found = products.filter((p) =>
    (!category || p.category === category) &&
    (!brand || p.brand === brand) &&
    (!key || [p.model, p.name, p.brand].some((s) => norm(s).includes(key))) &&
    (!width || (p.width && band(p.width) === Number(width))) &&
    (!install || (p.install || []).includes(install)));
  if (!sort) return found;
  // 가격 문의 제품은 어느 정렬에서나 맨 뒤에 둔다.
  return found.sort((a, b) => {
    const [x, y] = [lowest(a), lowest(b)];
    if (x === y) return 0;
    if (x === Infinity || y === Infinity) return x === Infinity ? 1 : -1;
    return sort === 'low' ? x - y : y - x;
  });
}
