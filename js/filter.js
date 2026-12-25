// 검색·필터·정렬 규칙. 화면과 무관한 순수 함수만 둔다.
export const EMPTY = { q: '', category: '', brand: '', width: '', install: '', sort: '', view: '' };

const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9가-힣]/g, '');
const band = (width) => Math.floor(width / 100) * 100;
const lowest = (p) => Math.min(...p.prices.map((x) => x.amount ?? Infinity));

// 제품 데이터에 있는 폭만 100mm 단위로 묶어 돌려준다. 예: [500, 600, 800, 900]
export const widthBands = (products) =>
  [...new Set(products.filter((p) => p.width).map((p) => band(p.width)))].sort((a, b) => a - b);

export const brandsOf = (products) => [...new Set(products.map((p) => p.brand).filter(Boolean))];

// 상세 아래에 보여 줄 같은 분류 제품. 폭이 있으면 폭이 가까운 순서.
export const relatedTo = (products, p, count = 4) => products
  .filter((x) => x.category === p.category && x.id !== p.id)
  .sort((a, b) => (p.width ? Math.abs((a.width || 0) - p.width) - Math.abs((b.width || 0) - p.width) : 0))
  .slice(0, count);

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
