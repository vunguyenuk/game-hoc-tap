// Chỉ dịch text node. Giữ ID, class, data-option và listener của Elysium.
const translations = new Map(Object.entries({
  'Explore': 'KHÁM PHÁ',
  'Explore Without Audio': 'Khám phá không âm thanh',
  'Elysium just got a Halloween Update': 'Elysium có bản cập nhật Halloween',
  'Would you like to try it?': 'Bạn có muốn khám phá không?',
  'Spook Me Please!': 'THỬ HALLOWEEN', 'Remind Me Later': 'Để lúc khác',
  'Click the logo to switch seasons.': 'Bấm logo để đổi mùa.',
  'Incredible Halloween assets created by': 'Tài nguyên Halloween được tạo bởi',
  'How to Move?': 'DI CHUYỂN',
  'Alternatively you can use arrow keys.': 'Bạn cũng có thể dùng các phím mũi tên.',
  'Sprint': 'CHẠY NHANH', 'Press and hold the Shift key to run.': 'Giữ phím Shift để chạy.',
  'Jump': 'NHẢY', 'Press the Spacebar key to jump.': 'Nhấn phím Cách để nhảy.',
  'Spacebar': 'PHÍM CÁCH', 'Spacebar to jump': 'Phím Cách để nhảy',
  'Chrono Mastery': 'Bậc Thầy Thời Gian', 'Aquatic Alchemy': 'Giả Kim Dòng Nước',
  'Terra Chroma': 'Sắc Màu Đất Đai', "Mistweaver's Touch": 'Bàn Tay Dệt Sương', 'Aurora Artistry': 'Họa Sĩ Bầu Trời',
  "Amongst the pines where sun takes its rest, Time's secret lies, an enchanting quest.": 'Giữa rừng thông nơi mặt trời nghỉ, bí mật thời gian chờ người khám phá.',
  'Beneath the bridges and flowing streams, lies the might of aquatic dreams.': 'Dưới gầm cầu và dòng suối chảy, sức mạnh của nước đang chờ bạn.',
  "Seek by the rock on shores of sand, where Terra's power lies at hand.": 'Tìm bên tảng đá trên bãi cát, nơi sức mạnh đất đai ẩn mình.',
  "On the moonlit meadow's edge, fog's power you can pledge.": 'Nơi rìa đồng cỏ dưới ánh trăng, sức mạnh sương mù chờ đợi.',
  'Amidst the isle, where trees are none, Lies hidden might, under the sun.': 'Trên hòn đảo nhỏ không bóng cây, có sức mạnh ẩn dưới mặt trời.',
  'SETTINGS': 'CÀI ĐẶT', 'Graphics Quality': 'Chất lượng hình ảnh', 'Extreme': 'Cực đại',
  'The best visuals possible.': 'Hình ảnh đẹp nhất.', 'Optimal': 'Cân bằng',
  'Balance of performance and visuals.': 'Cân bằng hình ảnh và hiệu năng.', 'Performance': 'Hiệu năng',
  'Most performant, better frame rate and battery savings.': 'Ưu tiên độ mượt và tiết kiệm pin.',
  'Controls': 'Điều khiển', 'Adventurer': 'Phiêu lưu', 'Free Camera and typical game Controls.': 'Camera tự do và điều khiển bằng bàn phím.',
  'PointerNav': 'Trỏ và đi', 'Navigate by pointing and clicking where you want to go.': 'Nhấn giữ chuột về hướng muốn đi.',
  'Camera': 'Camera', 'Switch Camera Mode': 'Đổi góc nhìn', 'Third Person': 'Góc thứ ba',
  'First Person': 'Góc thứ nhất', 'Free Camera': 'Camera tự do', 'Camera Drag': 'Độ trễ camera',
  'Slider to set sensitivity.': 'Kéo để chỉnh độ trễ xoay camera.',
  'NATURE MANAGER': 'THIÊN NHIÊN', 'TIME': 'THỜI GIAN', 'Time of Day:': 'Giờ trong ngày:',
  'Speed:': 'Độ dài ngày:', 'Dynamic Day': 'Ngày đêm tự chạy', 'GRADIENT FOG': 'SƯƠNG MÙ',
  'STYLIZED SKY': 'BẦU TRỜI', 'TERRAIN': 'ĐẤT ĐAI', 'STYLIZED WATER': 'MẶT NƯỚC',
  'Dawn:': 'Bình minh:', 'Noon:': 'Giữa trưa:', 'Dusk:': 'Hoàng hôn:', 'Night:': 'Ban đêm:',
  'Density:': 'Độ dày:', 'Height:': 'Độ cao:', 'Edge 1:': 'Ranh giới 1:', 'Edge2:': 'Ranh giới 2:',
  'Softness1:': 'Độ mềm 1:', 'Softness2:': 'Độ mềm 2:', 'Grass:': 'Cỏ:', 'Terrain:': 'Đất:',
  'NoiseScale:': 'Độ loang:', 'Water Colors:': 'Màu nước:', 'Depth Softness:': 'Độ trong:',
  'Foam Width:': 'Độ rộng bọt:', 'Foam Scale:': 'Cỡ bọt:', 'Foam Speed:': 'Tốc độ bọt:',
  'Wave Frequency:': 'Tần số sóng:', 'Amplitude:': 'Độ cao sóng:', 'Wave Speed:': 'Tốc độ sóng:',
  'Save': 'LƯU', 'Reset': 'ĐẶT LẠI',
  'Click to open Nature Manager to change time.': 'Bấm để mở Bảng Thiên Nhiên và chỉnh giờ.',
  'Click to open Nature Manager to edit water parameters.': 'Bấm để mở Bảng Thiên Nhiên và chỉnh nước.',
}));

function translate(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    if (node.parentElement?.closest('script,style,code,pre')) return;
    const text = node.nodeValue.trim(), value = translations.get(text);
    if (value && value !== text) node.nodeValue = node.nodeValue.replace(text, value);
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  if (node.matches('script,style,code,pre')) return;
  for (const child of node.childNodes) translate(child);
}

export function localize() {
  translate(document.body);
  new MutationObserver(changes => {
    for (const change of changes) {
      if (change.type === 'characterData') translate(change.target);
      else for (const node of change.addedNodes) translate(node);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true });
}
