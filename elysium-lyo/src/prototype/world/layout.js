// Bản đồ hòn đảo: các địa điểm quan trọng nằm ở đâu.
// Trục x: Đông (+) / Tây (−). Trục z: Nam (+) / Bắc (−). Mặt trời lặn ở phía Tây.

export const WORLD = {
  size: 520,          // cạnh vùng địa hình (mét)
  islandRadius: 172,  // bán kính đảo chính
  waterLevel: 0,
  seaFloor: -8,
};

// Dòng sông chảy từ Bắc xuống Nam, chia đôi hòn đảo
export const RIVER = [
  [26, -200], [18, -120], [2, -70], [-12, -28], [-2, 18], [8, 60], [-6, 110], [6, 160], [14, 220],
];
export const RIVER_HALF_WIDTH = 5.5;

// Hai cây cầu bắc qua sông
// Chiều dài thật được tính tự động để hai đầu cầu chạm vừa bờ sông ở độ cao deckY
export const BRIDGES = [
  { x: -9, z: -38, angle: 0.28, deckY: 3.0, width: 4.2 },
  { x: 6, z: 64, angle: -0.12, deckY: 3.0, width: 4.2 },
];

export const PLACES = {
  start: { x: 34, z: 26, facing: Math.PI },          // nơi bắt đầu
  centerHill: { x: 22, z: -6 },                      // đồi giữa đảo
  pineGrove: { x: -112, z: -22, r: 46 },             // rừng thông phía Tây (nơi mặt trời lặn)
  meadow: { x: 78, z: -104, r: 42 },                 // đồng cỏ phía Đông Bắc
  beachRock: { x: 156, z: 19 },                      // tảng đá trên bãi cát phía Đông
  islet: { x: -158, z: 136, r: 24 },                 // đảo nhỏ không cây phía Tây Nam
  sandbar: [[-112, 104], [-146, 128]],               // dải cát nông nối ra đảo nhỏ
};

// 5 quả cầu sức mạnh (thứ tự giống bản gốc: thời gian, nước, đất, sương, trời)
export const POWER_SPOTS = [
  { key: 'timer', x: -124, z: -30, lift: 1.6 },          // giữa rừng thông phía Tây
  { key: 'water', x: 6.2, z: 64, fixedY: 0.95 },          // dưới gầm cầu phía Nam
  { key: 'terrain', x: 150, z: 25, lift: 1.4 },           // cạnh tảng đá trên bãi cát
  { key: 'fog', x: 60, z: -135, lift: 1.4 },              // rìa đồng cỏ
  { key: 'sky', x: -158, z: 136, lift: 1.5 },             // giữa đảo nhỏ không cây
];
