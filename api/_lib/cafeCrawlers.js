import { fetchText, decodeEntities, detectFoodCategory, detectFoodSubCategory, hashString, isFoodProduct } from './storeCrawlers.js';

function row(brand, key, name, image, url, description = '', category) {
  name = decodeEntities(name);
  category ||= detectFoodCategory(name);
  return {
    id: `${key}-${hashString(name)}`, name, brand, category,
    sub_category: detectFoodSubCategory(name, category) || null,
    item_type: 'restaurant', image: encodeURI(decodeURI(image)),
    release_date: null, price: 0, discount_rate: 0, stores: [brand],
    description: decodeEntities(description), source_name: `${brand} 공식 신메뉴`, source_url: url,
  };
}

export function parseStarbucksProducts(data, page) {
  if (!Array.isArray(data.list)) throw new Error('스타벅스 상품 응답 형식이 변경되었습니다.');
  return data.list.filter(p => p.newicon === 'Y' && p.product_NM && p.file_PATH && isFoodProduct(p.product_NM)).map(p => ({
    ...row('스타벅스', 'starbucks', p.product_NM, `https://image.istarbucks.co.kr${p.file_PATH}`,
      `https://www.starbucks.co.kr/menu/${page.replace('_list', '_view')}?product_cd=${p.product_CD}`, p.content,
      page.startsWith('drink') ? '음료' : undefined),
    id: `starbucks-${p.product_CD}`, calories: Number.isFinite(Number(p.kcal)) && p.kcal !== '' ? Math.round(Number(p.kcal)) : null,
  }));
}

export async function crawlStarbucksNew() {
  const pages = await Promise.all(['drink_list.do', 'food_list.do'].map(async page => {
    const html = await fetchText(`https://www.starbucks.co.kr/menu/${page}`);
    const codes = [...new Set([...html.matchAll(/result\s*=\s*"(W\d{7})"/g)].map(m => m[1]))];
    if (!codes.length) throw new Error('스타벅스 메뉴 분류를 찾지 못했습니다.');
    // /upload/json/menu/*.js 정적 파일은 2026-10-06 이후 갱신이 멈췄다. 메뉴 화면이 실제로 쓰는 Ajax API를 읽는다.
    return (await Promise.all(codes.map(async code => parseStarbucksProducts(
      JSON.parse(await fetchText('https://www.starbucks.co.kr/menu/productListAjax.do', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'X-Requested-With': 'XMLHttpRequest',
          Referer: `https://www.starbucks.co.kr/menu/${page}`,
        },
        body: `CATE_CD=${code}&SOLD_OUT=1`,
      })), page,
    )))).flat();
  }));
  return [...new Map(pages.flat().map(p => [p.id, p])).values()];
}

export function parseMegaProducts(html) {
  if (!html.includes('신메뉴')) throw new Error('메가커피 신메뉴 목록 형식이 변경되었습니다.');
  return html.split(/class="cont_gallery_list_box"/).slice(1).flatMap(block => {
    const name = block.match(/<b>([\s\S]*?)<\/b>/)?.[1];
    const image = block.match(/<img[^>]+src="([^"]+)"/)?.[1];
    if (!name || !image?.includes('/upload/menu/') || !isFoodProduct(name)) return [];
    return [row('메가MGC커피', 'mega', name, image, 'https://www.mega-mgccoffee.com/',
      block.match(/class="text text2">([\s\S]*?)<\/div>/)?.[1] || '')];
  });
}

export async function crawlMegaNew() {
  // 전체 메뉴가 아닌 홈페이지의 현재 시즌 신메뉴 카드만 수집합니다.
  return parseMegaProducts(await fetchText('https://www.mega-mgccoffee.com/'));
}

export function parsePaikProducts(html) {
  if (!html.includes('new_menu_slider')) throw new Error('빽다방 신메뉴 목록 형식이 변경되었습니다.');
  return html.split(/class="swiper-slide"/).slice(1).flatMap(block => {
    const name = block.match(/class="best_tit">([\s\S]*?)<\/p>/)?.[1];
    const image = block.match(/<img[^>]+src="([^"]+)"/)?.[1];
    if (!name || !image || !isFoodProduct(name)) return [];
    return [row('빽다방', 'paik', name, image, 'https://paikdabang.com/menu/menu_new/',
      block.match(/class="txt">([\s\S]*?)<\/p>/)?.[1] || '')];
  });
}

export async function crawlPaikNew() {
  return parsePaikProducts(await fetchText('https://paikdabang.com/menu/menu_new/'));
}

export function parseEdiyaProducts(html) {
  if (!html.includes('show_slide_detail')) throw new Error('이디야 신메뉴 목록을 찾지 못했습니다.');
  const rows = html.split(/<li\b[^>]*>/i).flatMap(block => {
    if (!block.includes('new_icon')) return [];
    const id = block.match(/show_slide_detail\('([0-9]+)'\)/)?.[1];
    // NEW 아이콘 이미지를 상품 사진으로 잘못 가져오지 않습니다.
    const match = block.match(/<img[^>]+src="(\/files\/menu\/[^"\s]+)"[^>]+alt="([^"]+)"/);
    if (!id || !match || !isFoodProduct(match[2])) return [];
    return [{ ...row('이디야커피', 'ediya', match[2], `https://www.ediya.com${match[1]}`,
      'https://www.ediya.com/contents/drink.html', '', /아이스크림/.test(match[2]) ? '아이스크림' : '음료'), id: `ediya-${id}` }];
  });
  return [...new Map(rows.map(r => [r.id, r])).values()];
}

export async function crawlEdiyaNew() {
  return parseEdiyaProducts(await fetchText('https://www.ediya.com/contents/drink.html'));
}

const TWOSOME = 'https://mo.twosome.co.kr';

// 대분류: 1 커피/음료, 2 디저트, 3 푸드, 4 홀케이크, 5 상품(굿즈 — 제외)
const TWOSOME_CATEGORIES = { 1: '음료', 2: '빵·디저트', 4: '빵·디저트' };

// "크림탑 스초생(크초생)"처럼 괄호 안이 제품명의 줄임말이면 떼어, 기존 등록 상품과 같은 이름이 되게 합니다.
// "바스크 치즈 케이크(고르곤졸라)"처럼 맛을 구분하는 괄호는 남깁니다.
function twosomeName(raw) {
  const name = decodeEntities(raw).replace(/®/g, '').trim();
  const match = name.match(/^(.+?)\s*\(([^()]+)\)$/);
  return match && [...match[2]].every(ch => match[1].includes(ch)) ? match[1] : name;
}

export function parseTwosomeProducts(data) {
  if (!Array.isArray(data?.fetchResultListSet)) throw new Error('투썸플레이스 메뉴 응답 형식이 변경되었습니다.');
  return data.fetchResultListSet.flatMap(p => {
    const group = Number(p.GRT_CD);
    // 상품명에 '케이크'가 없는 홀케이크가 많아 분류는 공식 대분류를 따릅니다.
    if (p.BADG_NM !== 'New' || group === 5 || !p.MENU_CD || !p.MENU_NM || !p.MENU_IMG_02 || !isFoodProduct(p.MENU_NM)) return [];
    const name = twosomeName(p.MENU_NM);
    const base = row('투썸플레이스', 'twosome', name, `${TWOSOME}${p.MENU_IMG_02.split('?')[0]}`,
      `${TWOSOME}/mn/menuInfoDetail.do?menuCd=${p.MENU_CD}`, '', TWOSOME_CATEGORIES[group]);
    return [{ ...base, id: `twosome-${p.MENU_CD}`, sub_category: group === 4 ? '케이크' : base.sub_category }];
  });
}

export async function crawlTwosomeNew() {
  const rows = new Map();
  const seen = new Set();
  // 공식 메뉴의 NEW 탭. 다음 페이지 번호가 없을 때까지 읽습니다.
  for (let page = 1; page && !seen.has(page) && seen.size < 10;) {
    seen.add(page);
    const text = await fetchText(`${TWOSOME}/mn/menuInfoListAjax.json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest' },
      body: new URLSearchParams({ pageNum: String(page), grtCd: 'NEW', midCd: '' }).toString(),
    });
    let data;
    try { data = JSON.parse(text); } catch { throw new Error('투썸플레이스 접속 대기열 또는 점검 화면이 응답했습니다. 잠시 후 다시 수집해주세요.'); }
    for (const item of parseTwosomeProducts(data)) rows.set(item.id, item);
    page = Number(data.fetchResultListSet[0]?.NEXT_PAGE) || 0;
  }
  return [...rows.values()];
}
