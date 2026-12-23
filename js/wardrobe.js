// 무대와 의상 목록. need: 몇 번째 단계(store.js의 STAGES)에서 열리는지
export const LOOKS = [
  { id: 'practice', n: '연습실', d: '연습복', need: 0 },
  { id: 'stage', n: '데뷔 쇼케이스', d: '첫 무대 의상', need: 0 },
  { id: 'show', n: '음악 방송 무대', d: '민트빛 방송 의상', need: 3 },
  { id: 'win', n: '1위 앙코르 무대', d: '왕관과 붉은 의상', need: 4 },
  { id: 'dome', n: '돔 콘서트', d: '밤하늘 의상', need: 5 },
  { id: 'world', n: '월드 투어', d: '흰 제복과 망토', need: 6 },
  { id: 'award', n: '명예의 전당', d: '드레스와 연미복', need: 7 },
];
// 의상 한 벌의 그림(2048 한 장)에서 부위마다의 자리: [x, y, 너비]. 1이 전체 너비
export const RECT = { top: [0, 0, .5, .5], body: [.5, 0, .5, .5], low: { f: [0, .5, .5, .25], m: [0, .5, .5, .5] }, shoes: [.5, .5, .25, .25], tie: [.75, .5, .125, .125] };
