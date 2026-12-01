# Cỏ và màu cảnh theo Long Hoang — 2026-11-08

> Báo cáo đợt trước. Yêu cầu tiếp theo đổi đất/cây, cá sang xuôi dòng và trang phục thành quần đùi/vải lay: xem [bản cập nhật mới](../ground-flow-fabric-2026-11-08/CHANGES.md). Ảnh khởi đầu 01–03 được dùng lại trong kiểm tra tiếp theo; các JSON và ảnh production 05–12 ghi kết quả đợt trước.

Người dùng muốn cỏ giống Long Hoang hơn và màu cảnh tươi hơn, giữ nhân vật con người cùng các chức năng Elysium. Yêu cầu bổ sung: bỏ hai vạch đen, thêm màu quần áo, đồng bộ đất/cây và thả cá bơi dưới nước. Đây là phần bổ sung sau lần chuyển sang runtime Elysium; không dùng lại hệ cỏ hoặc gameplay của prototype.

## Thay đổi

- `src/elysium/grass-style.js`: thay lá tại ba mức LOD bằng lá rộng có sống gấp, ngọn cong và chiều cao biến thiên. Mỗi cụm gần/vừa/xa có 40/20/10 lá, mỗi lá 7 đỉnh/6 tam giác. Chia sẻ geometry giữa các instance để tránh tạo mesh riêng cho từng lá. Giữ số instance, ma trận, màu vị trí, phân bố trên đảo, khoảng cách LOD và thay đổi mật độ theo quality của Elysium.
- Shader cỏ giữ shadow map, ánh sáng theo giờ, sương mù và tương tác người chơi. Chỉ thay alpha của texture bụi cỏ cũ bằng hình học lá thật, gradient xanh/lime, hai mặt sáng/tối của nếp gấp và gió hiển thị nhẹ hơn. Vật liệu opaque để không sắp xếp lớp alpha như các mặt cắt cũ.
- `src/elysium/palette.js`: mặc định gốc/thân/ngọn `#1b6e1e` / `#75d424` / `#d1f542`, lấy hướng màu từ bản Long Hoang tham chiếu. Đất ô-liu `#4e7d32`, cát `#bda65e`, đá xám rêu; lá xanh non `#6da840`, xanh rêu `#367e3d` và thông `#34743c`, thân nâu/be ấm. Trời/sương ban ngày dịu, tươi hơn. Không đổi bảng màu đêm, mật độ sương, cường độ nắng, thời gian hoặc tốc độ ngày đêm.
- Preset chỉ chuyển những màu còn đúng mặc định Elysium; giữ màu người dùng đã tùy chỉnh và schema lưu gốc. Nature Save vẫn lưu bằng runtime Elysium. Sau Reset, áp lại preset và nối lại các Color reference của phần màu skin vì Reset gốc tạo object mới trong khi spline/editor giữ object cũ; không thay update ngày đêm hay các tham số nước.
- `src/elysium/main.js`: kết nối hai lớp trình bày trên; `surface-style.js` tiếp tục loại cỏ/nước/trời khỏi halftone bề mặt.
- `src/elysium/longhoang.css`: bảng Nature gốc đóng bằng max-height 0 nhưng border và box-shadow skin vẫn hiện thành hai vạch. Ẩn riêng phần trang trí của bảng khi đóng, giữ thao tác N/đóng/kéo bảng gốc.
- `src/elysium/character-style.js`: tô vertex color theo vùng xương và vị trí bind pose trên chính mesh Boy: da ấm, áo xanh ngọc, quần xanh đậm, mũ cam, giày nâu/đế kem. Không đổi vertex position, skin weights, skeleton, clip hoặc bóng đổ.
- `src/elysium/fish.js`: 20 cá trong 4 đàn gần vùng nước quanh vị trí bắt đầu. Dùng tam giác địa hình gốc để chọn vùng đủ sâu và tránh đất, bơi theo quỹ đạo vòng/ellipse nhỏ, đuôi ve và thân nhấp nhô. Màu cam/xanh ngọc, vây vàng nhạt, mắt đen. Mesh/geometry/material dùng engine gốc; được render vào prepass nước Elysium nên nhìn qua mặt nước theo shader gốc. Không sửa shader nước hoặc thêm collider. Cá xa camera được ẩn, Performance giảm còn 3 cá/đàn. Không có hệ đói/sinh sản/bắt cá; yêu cầu cá sống được thể hiện bằng cá bơi hoạt động trong cảnh.
- `public/assets/2bfa3222.js`: cầu đọc được bổ sung tham chiếu `trees`, constructor engine và geometry/mesh nước cho lớp cá; toàn bộ prefix game gốc vẫn giữ byte. Cập nhật hash cầu đọc trong manifest, không thay engine hoặc asset gốc.
- Cập nhật `AGENTS.md`, `README.md`, `CHANGELOG.md` và ghi chú báo cáo runtime cũ để phân biệt kết quả trước/sau khi sửa cỏ. Build lại `dist/` cho launcher.

## Kiểm chứng

Luồng: mở game → render cỏ/preset mới → chỉnh màu và thông số nước qua Nature → Save → tải lại → Reset. Không có API/backend; các cấu hình lưu ở localStorage bằng schema Elysium.

| Phần | Kết quả |
|---|---|
| Node | 12/12 pass: 4 runtime/skin, 5 cỏ/màu/trang phục/cá hiện hành, 3 prototype lưu trữ |
| Runtime/tài nguyên | Prefix mã game, engine, asset gốc và 10 tài nguyên phục hồi khớp manifest |
| Bảo toàn chức năng | Physics/camera, shader nước/trời, thời lượng animation, shadow flags khớp baseline bản gốc |
| Chuột | Cùng thao tác kéo 120px: sai khác delta góc với baseline khoảng 2.13e-8 rad |
| Di chuyển | Đi/chạy/nhảy/bơi vào đúng animation; bơi kiểm bằng vị trí debug đã bố trí |
| Màu/mật độ cỏ | Hình học mới ở cả 3 mức; quality vẫn đổi số instance gốc; sample browser mới có 99 LOD object (phân bố gốc được lấy mẫu ngẫu nhiên) |
| Save/reload | Màu tùy chỉnh `#42b856` và wave amplitude `3.3` giữ sau tải lại |
| Reset | Trở về preset Long Hoang và wave amplitude gốc `2.5`; giữ Color reference của spline/editor |
| Nắng/gió/mùa | Thời gian trời tăng; hướng mặt trời đổi theo giờ; logo bật/tắt Halloween tải đúng model/LUT |
| Production desktop | Không page/console error hoặc HTTP lỗi trong luồng đã thử |
| Mobile emulation | 390×844 boot, PointerNav, FOV 85; không page error |
| Vạch đen | Bảng Nature đóng: visibility hidden; mở: visible; phím N/đóng vẫn hoạt động |
| Trang phục | Mesh Boy có đủ vùng da/mũ/áo/quần/giày, giữ 25 xương và cast/receive shadow |
| Cá | Đủ 20 cá; vị trí bơi nằm dưới mặt nước/trên đáy, vị trí và góc đuôi thay đổi sau 1.2 giây; cá thấy qua mặt nước trong ảnh production |

Tổng 14 kiểm tra browser production đạt. Phần shader grass sau bước gradient giữ nguyên nguyên văn xử lý shadow/lighting/fog và phần vertex từ bước perlin/player displacement; xem JSON bên dưới.

Xem [tổng hợp kiểm tra](verification-summary.json), [parity-results.json](parity-results.json), [production-results.json](production-results.json), [shader-preservation.json](shader-preservation.json) và [final-smoke.json](final-smoke.json). Hash trong chính `dist/` xác nhận 58 tài nguyên gốc, 10 file phục hồi và cầu đọc khớp manifest. Shader cỏ nay cố ý khác baseline về hình ảnh; không dùng hash shader cỏ cũ để tuyên bố chúng giống nhau.

## Ảnh

![Cỏ gấp và màu cảnh mới trên runtime Elysium](11-production-grass-color.png)

Ảnh khác: [góc khởi đầu](03-native-game.png), [giữa trưa](07-production-noon.png), [bơi](04-styled-swim.png), [Halloween](09-production-halloween.png), [mobile](10-production-mobile.png), [đàn cá](12-production-fish.png). Thời gian giữa trưa trong ảnh được chọn bằng Nature state để quan sát màu; thời gian mặc định game vẫn là Elysium.

## Giới hạn

Đây là diễn giải hình ảnh Long Hoang trên địa hình, ánh sáng và nhân vật Elysium, không phải bản sao pixel của Long Hoang. Giữ nhân vật con người Elysium theo yêu cầu. Chưa thử thiết bị di động thật, mọi tuyến đường/va chạm hoặc mọi giá trị trong Nature. Các kiểm tra prototype không được dùng làm bằng chứng cho game chính; báo cáo parity trước lần sửa này là lịch sử.
