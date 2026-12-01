# Elysium · Phong cách Lyo

**Game chính dùng runtime Elysium gốc; chỉ đổi phong cách hiển thị theo Long Hoang và Việt hóa giao diện.**

Camera, điều khiển, vật lý, nhân vật, animation, nước, bơi, ánh sáng, bóng đổ, thời tiết/ngày đêm, sức mạnh và Nature Manager chạy bằng mã Elysium trong bản tham chiếu. Cỏ giữ hệ instancing/LOD/phân bố và tương tác Elysium, thay riêng hình học lá và màu theo yêu cầu mới nhất. Không dùng các hệ tự viết ở bản prototype để thay thế những phần này.

## Mở game

Nhấp đúp **`Mở game.command`**, hoặc chạy:

```sh
node serve.mjs
```

Mở địa chỉ được in trong Terminal (mặc định `http://localhost:5173`). Khi đang mở bản cũ, tải lại trang sau khi build. Không mở trực tiếp `dist/index.html` bằng `file://`.

## Phát triển và kiểm tra

```sh
npm ci
npm run dev
npm test
npm run build
```

- `npm run dev`: chạy bản đang phát triển.
- `npm run build`: xuất bản local hoàn chỉnh vào `dist/`, gồm tài nguyên game gốc.
- `npm test`: kiểm tra runtime/tài nguyên/DOM/shader, hình học cỏ/bảo toàn instance và preset màu; 3 kiểm tra prototype được lưu trữ riêng, không coi chúng là bằng chứng gameplay hiện hành.
- Runtime gốc dùng đường dẫn tài nguyên `/assets/` và `/lut/`; máy chủ phải phục vụ game tại root như launcher hiện có.

## Điều khiển

Các thao tác giữ như Elysium:

| Thao tác | Máy tính |
|---|---|
| Đi | W A S D hoặc phím mũi tên |
| Chạy | Giữ Shift |
| Nhảy | Phím Cách |
| Xoay camera | Giữ và kéo chuột trong chế độ Phiêu lưu |
| Zoom | Lăn chuột |
| Bảng Thiên Nhiên | Phím N sau khi mở khóa sức mạnh |
| Đổi mùa | Bấm logo |

Chế độ Trỏ và đi, camera thứ nhất/thứ ba, độ trễ camera, chất lượng hình ảnh, điều khiển cảm ứng, nhạc và âm thanh dùng cơ chế gốc. Thông số nước, trời, cỏ và ngày đêm do Nature Manager gốc điều khiển.

## Những gì thay đổi về phong cách

- Khung trắng, viền mực đen và bóng đổ lệch; nút/huy hiệu lục giác; màu xanh chanh, vàng và đỏ.
- Font Paytone One cho tiêu đề và Barlow cho thân chữ, có tiếng Việt.
- Thêm tô màu theo bậc và halftone nhẹ vào vật liệu bề mặt sau bước tính ánh sáng/bóng gốc.
- Cỏ lá rộng có nếp gấp, cong và cao hơn cỏ Elysium cũ; gốc xanh đậm, thân xanh non, ngọn xanh vàng theo Long Hoang. Thay mesh lá tại ba mức LOD gốc, giữ số/vị trí/ma trận instance, khoảng cách LOD và phản ứng với người chơi.
- Màu cây xanh tươi, nền đất/cát ấm và bảng màu trời/sương ban ngày sáng hơn. Giữ màu người dùng đã tùy chỉnh, màu đêm và cơ chế ngày đêm gốc. Reset áp dụng lại preset màu, giữ Color reference để spline/editor tiếp tục hoạt động.
- Lá cây xanh non/rêu cùng sắc vàng xanh với cỏ, thân nâu ấm. Mặt đất dùng đúng mask phân bố cỏ Elysium: nền xanh và khoảng trống vàng nâu có hạt/mảng loang nhẹ theo Long Hoang, thay lớp chấm phủ đều cũ. Bỏ viền/bóng của bảng Nature khi đóng để không còn hai vạch đen trên trời.
- Model Boy gốc có áo xanh ngọc và quần đùi xanh đậm dưới dạng hai lớp trang phục riêng, bám cùng skeleton. Mép cổ/tay/gấu áo và ống quần được cắt liên tục trong bind pose, có bề dày và viền; không dùng ranh giới xương để chia mảng áo/quần. Giữ mesh người, bind pose, skin weights, skeleton, animation và collider gốc. Vải có vân dệt nhẹ, lay ra ngoài theo gió/di chuyển; bỏ halftone chấm lớn trên nhân vật/trang phục.
- Thêm 20 cá cam/xanh thành 4 đàn dưới nước, có vây/đuôi chuyển động. Cá đi theo dòng trang trí suy ra từ hướng/tốc độ sóng Elysium và tránh bờ, không chạy theo quỹ đạo tròn. Chọn vùng bằng cao độ địa hình gốc; không thay nước hoặc hệ bơi. Performance hiển thị 3 cá/đàn thay vì 5.
- Giữ shader nước và bầu trời, sóng, thông số bơi, nắng/bóng và độ nhạy camera. Shader cỏ chỉ đổi tạo hình/màu/gió hiển thị, giữ bước shadow map, ánh sáng theo giờ và tương tác gốc.
- Việt hóa text node, giữ ID/class/data-option và các listener gốc.

## Cấu trúc hiện hành

```text
index.html                    DOM game gốc + entry mới
src/elysium/main.js            bootstrap runtime, lớp trình bày
src/elysium/longhoang.css       phong cách giao diện
src/elysium/localize.js         Việt hóa text node
src/elysium/surface-style.js    lớp shader bề mặt, không can thiệp gameplay
src/elysium/grass-style.js      lá cỏ gấp, giữ instancing/LOD Elysium
src/elysium/palette.js          bảng màu cảnh Long Hoang, giữ tùy chỉnh màu
src/elysium/terrain-style.js    mảng đất/cỏ từ mask gốc, hạt và loang nhẹ
src/elysium/character-style.js  lớp áo/quần riêng và vải lay trên Boy gốc
src/elysium/clothing-geometry.js cắt mép, bề dày và nội suy skinning trang phục
src/elysium/fish.js             đàn cá trang trí dưới mặt nước
public/assets/                bundle, model, animation, ảnh, âm thanh Elysium
public/lut/                   dữ liệu màu của runtime gốc
src/prototype/                bản tự dựng trước đây, không được game chính import
docs/elysium-runtime-2026-11-08/ nguồn, manifest hash, kiểm tra và ảnh
```

## Nguồn và lịch sử

Mã và tài nguyên Elysium lấy từ bản chụp `elysium-thebenezer-com-2026-11-07T14-57-34-548Z` người dùng cung cấp. Mười file thiếu được khôi phục từ [Elysium](https://elysium.thebenezer.com/). Các credit tác giả, bao gồm credit tài nguyên Halloween, được giữ lại. Đây là bản local chỉnh phong cách, không phải game gốc do project này tự sáng tác.

Xem [sửa trang phục mới nhất](docs/clothing-fix-2026-11-08/CHANGES.md), [đất/cây/cá theo dòng](docs/ground-flow-fabric-2026-11-08/CHANGES.md), [đợt cỏ/màu trước](docs/lyo-grass-color-2026-11-08/CHANGES.md), [ghi chú chuyển đổi runtime](docs/elysium-runtime-2026-11-08/IMPLEMENTATION.md), [manifest tài nguyên](docs/elysium-runtime-2026-11-08/source-manifest.json) và [CHANGELOG.md](CHANGELOG.md). Báo cáo chuyển runtime ghi kết quả trước khi sửa riêng cỏ/màu.

Các báo cáo/ảnh trước chuyển đổi trong `docs/audit-2026-11-08/` và `docs/grass-human-2026-11-08/` là lịch sử của prototype. Cấu hình prototype (`elysium-lyo.*`) không bị xóa; runtime hiện hành dùng schema lưu trữ gốc của Elysium và không tự động nhập cấu hình prototype.
