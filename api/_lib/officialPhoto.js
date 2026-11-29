/**
 * 상품 사진 출처 허용 목록 (저작권 보호)
 *
 * 개인이 직접 찍어 올린 사진(블로그·카페·SNS·커뮤니티·지도 리뷰)은 저작권 문제가 있어 가져오지 않습니다.
 * 차단 목록은 새 사이트가 계속 빠져나가므로, 브랜드 공식 홈페이지·쇼핑몰 상품 사진·보도자료 뉴스만 허용합니다.
 */

/** 하위 도메인까지 허용하는 도메인 */
const OFFICIAL_DOMAINS = [
  // 브랜드·제조사 공식 홈페이지와 이미지 서버
  '7-eleven.co.kr', '79plus.co.kr', 'baristapaulbassett.co.kr', 'baskinrobbins.co.kr', 'bgfretail.com',
  'burgerking.co.kr', 'cjthemarket.com', 'composecoffee.com', 'dominos.co.kr', 'dongsuh.co.kr', 'ediya.com',
  'emart24.co.kr', 'gsretail.com', 'hanjungsun.co.kr', 'istarbucks.co.kr', 'ldcc.co.kr', 'lotteeatz.com',
  'lottemart.com', 'mcdonalds.co.kr', 'mega-mgccoffee.com', 'megamart.com', 'momstouch.co.kr', 'nongshimmall.com',
  'nonghyupmall.com', 'orionworld.com', 'paikdabang.com', 'paris.co.kr', 'samyangfoods.com',
  'shinsegaegroupnewsroom.com', 'starbucks.co.kr', 'sungsimdang.co.kr', 'sungsimdangmall.co.kr', 'theventi.co.kr',
  'tlj.co.kr', 'yoajung.co.kr', 'dunkindonuts.co.kr', 'nenechicken.com', 'udon0410.com',
  // 쇼핑몰 상품 사진
  'coupangcdn.com', 'ssgcdn.com', '011st.com', 'gdimg.gmarket.co.kr', 'contents.lotteon.com',
  'img-cf.kurly.com', 'product-image.kurly.com',
  // 보도자료를 싣는 언론사
  'imgnews.naver.net', 'newsis.com', 'etnews.com', 'segye.com', 'thinkfood.co.kr', 'seoulfn.com', 'newsprime.co.kr',
];

/** 같은 상위 도메인에 블로그·리뷰 사진이 함께 있어 정확히 일치해야 하는 주소 */
const OFFICIAL_HOSTS = new Set([
  // 네이버 쇼핑·스마트스토어 상품 사진 (블로그 pup-post-phinf, 지도 ldb-phinf 는 제외)
  'shop-phinf.pstatic.net', 'shop1.phinf.naver.net', 'shopping.phinf.naver.net', 'shopping-phinf.pstatic.net',
  // CU, KFC 공식 이미지 서버와 식품 보도자료 매체
  'tqklhszfkvzk6518638.edge.naverncp.com', 'kfcapi.inicis.com', 'd2afncas1tel3t.cloudfront.net',
]);

/** 네이버 검색 프록시(search.pstatic.net ?src=원본)는 원본 주소의 호스트로 판단합니다. */
function sourceHost(url) {
  try {
    const u = new URL(url);
    if (u.hostname !== 'search.pstatic.net') return u.hostname.toLowerCase();
    const src = u.searchParams.get('src');
    return src ? new URL(src).hostname.toLowerCase() : '';
  } catch {
    return '';
  }
}

export function isOfficialPhotoUrl(url) {
  const host = sourceHost(url);
  return OFFICIAL_HOSTS.has(host) || OFFICIAL_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
}
