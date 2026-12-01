# Đất, cây, dòng nước và vải — 2026-11-08

> Phần trang phục được thay tiếp bằng hai lớp áo/quần skinned riêng sau ảnh phản hồi; xem [sửa trang phục](../clothing-fix-2026-11-08/CHANGES.md). Kết quả dưới đây ghi đợt trước.

## Yêu cầu

Mặt đất gần phong cách Long Hoang hơn, cây hòa với cỏ; cá xuôi dòng thay cho vòng tròn; cậu bé mặc quần đùi, áo/quần có chất liệu và lay khi có gió hoặc di chuyển. Giữ nền hoạt động Elysium đã thống nhất.

## Thay đổi

- `terrain-style.js`: giữ geometry/collider/LOD và ánh sáng/shadow gốc. Dùng texture mask mà Elysium dùng để phân bố cỏ: vùng có cỏ nền xanh, vùng trống chuyển vàng nâu. Bổ sung hạt nhỏ/mảng loang nhẹ theo tọa độ thế giới để đất bớt phẳng; không dùng chấm halftone phủ đều trên đất. Màu và chuyển mảng tham chiếu ảnh Long Hoang trong `docs/audit-2026-11-08/reference-longhoang-game.png`; không sao chép shader/asset Long Hoang.
- `palette.js`: nền xanh `#3d8f25`, đất/cát `#b98545`; lá xanh non `#67b62e`, xanh rêu `#419629`, thông `#378328`. Đồng bộ sắc xanh vàng với cỏ, giảm vẻ xanh lạnh của cây; điều chỉnh albedo lá trước lighting để hạn chế bạc màu. Giữ shader gió cây, alpha, ánh sáng, sương và bóng. Các preset đất cũ của skin được chuyển sang màu mới; giữ màu tự chọn của người dùng.
- `surface-style.js`, `main.js`: kết nối riêng lớp đất và loại nó khỏi halftone bề mặt. Nước/trời/cỏ vẫn được loại khỏi lớp halftone này như trước.
- Cầu đọc cuối `public/assets/2bfa3222.js`: thêm tham chiếu texture mask `_e`, không sửa prefix mã Elysium. Cập nhật `bridgeSha256` trong manifest.
- `fish.js`: bỏ công thức ellipse/vòng tròn quanh tâm đàn. Tích phân vị trí theo trường dòng trang trí suy từ phase/tốc độ/tần số sóng Elysium; ưu tiên hướng -X/-Z khi waveSpeed dương. Dòng uốn nhẹ; cá đổi hướng tiếp tuyến khi sắp gặp bờ/đá, không quay về một tâm cố định. Tốc độ đi theo waveSpeed, vị trí/nhịp đuôi cập nhật bằng thời gian nước gốc. Đây là chuyển động trang trí, không thêm mô phỏng chất lỏng hoặc thay shader nước.
- `character-style.js`: đổi quần dài thành quần đùi xanh đậm, để lộ bắp chân. Bổ sung mask vải riêng trên vertex áo/quần; da/mũ/giày không lay. Mép áo/tay áo/ống quần lay nhiều hơn vai/cạp, theo gió và trạng thái đi/chạy gốc. Vân dệt có lọc theo khoảng cách pixel để giảm nhấp nháy. Vị trí bind pose, skin weights, 25 xương, clip animation và collider giữ nguyên; biến dạng nhỏ nằm trong shader hiển thị trước skinning.
- Cập nhật test hiện hành, README, AGENTS và CHANGELOG. Build `dist/` cho launcher.

## Kiểm chứng

Luồng local: mở game → xem mặt đất/cây/trang phục → đi/chạy/dừng → Nature đổi màu/nước → Save/reload/Reset → quan sát cá → mobile emulation. Không có backend/API; runtime lưu localStorage bằng schema Elysium.

| Kiểm tra | Kết quả |
|---|---|
| Node | 13/13: 10 kiểm tra hiện hành, 3 prototype lưu trữ |
| Bảo toàn runtime | Prefix game, engine và tài nguyên gốc khớp manifest |
| Mặt đất | Có mask gốc, chuyển clearing/grain, giữ lighting/shadow; không còn halftone phủ đều |
| Quần đùi | 8.496 vertex thuộc vùng quần đùi; bắp chân là da, skeleton còn 25 xương |
| Vải | Mask 57.594 vertex khớp geometry; thời gian shader tăng khi đứng yên; hệ số chuyển động 0 → 0.5 đi → 1 chạy → 0 dừng |
| Cá | Test 60 giây trong nước trống trôi xa theo dòng thay vì bị giữ trong bán kính; test địa hình tránh đất và giữ thân dưới nước/trên đáy |
| Cá production | Đủ 20 cá; vị trí/đuôi thay đổi sau 1.2 giây, các vị trí mẫu trên đáy và dưới nước |
| Nature | Save/reload giữ màu tự chọn và waveAmp 3.3; Reset về preset mới và waveAmp 2.5 |
| Chức năng gốc | Camera modes/controls, quality, nắng theo giờ, thời gian trời, Halloween vẫn qua kiểm tra |
| Browser | 16 kiểm tra production đạt; không console/page error hoặc HTTP lỗi ở desktop đã thử |
| Mobile | Emulation 390×844 khởi động với PointerNav/FOV 85, không page error |

Xem [production-results.json](production-results.json), [final-smoke.json](final-smoke.json), [shader-preservation.json](shader-preservation.json) và [verification-summary.json](verification-summary.json). Lần smoke cuối dùng build sau khi cân biên độ vải, kiểm tra shader biên dịch và không phát sinh lỗi.

## Ảnh

![Mặt đất, màu cây và quần đùi](11-production-grass-color.png)

[Góc giữa trưa](07-production-noon.png) · [Cá xuôi dòng bên bờ](12-production-fish.png) · [Mobile](10-production-mobile.png).

## Giới hạn

Đây là diễn giải style Long Hoang trên bản đồ Elysium, không trùng pixel bản tham chiếu. Vải là hiệu ứng shader nhẹ, chưa phải mô phỏng vải vật lý với va chạm riêng; bóng hình học vẫn dùng cơ chế Elysium. Dòng cho cá được suy ra để khớp hướng sóng hiển thị vì Elysium không cung cấp hệ dòng chảy vật lý. Chưa kiểm thiết bị di động thật hoặc mọi vùng địa hình/giá trị slider; dữ liệu prototype không được coi là bằng chứng game chính.
