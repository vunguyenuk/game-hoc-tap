# Elysium gốc, phong cách Long Hoang — 2026-11-08

> Đây là báo cáo của lần chuyển runtime. Yêu cầu tiếp theo cho phép chỉnh riêng hình học/shader hiển thị cỏ và bảng màu cảnh; xem [bản cập nhật cỏ/màu](../lyo-grass-color-2026-11-08/CHANGES.md). Các so sánh shader cỏ giống hệt bên dưới là kết quả trước thay đổi đó.

## Yêu cầu được làm rõ

Giữ nguyên hoạt động Elysium, chỉ thay phong cách Long Hoang. Những vấn đề người dùng chỉ ra gồm camera quá nhạy, nước và bơi khác bản gốc, thiếu cảm giác nắng/gió, cỏ thưa/thấp và bóng nhân vật không đúng.

Nguyên nhân của bản trước: các hệ này được tự viết lại, nên việc thêm chi tiết vào từng hệ không bảo đảm giữ cảm giác Elysium. Đợt này đổi nền chạy game, không tiếp tục dùng prototype làm gameplay chính.

## Cấu trúc cuối cùng

- `index.html`: giữ DOM Elysium, toàn bộ ID/class/data-option của điều khiển. Loại các script capture-studio và analytics, dùng entry mới.
- `public/assets/2bfa3222.js`: mã game gốc giữ nguyên từng byte ở đầu file; chỉ nối một export lấy trạng thái ở cuối để trình bày và kiểm thử đọc được scene.
- `public/assets/c1547572.js`: engine/thư viện gốc giữ nguyên.
- Model, animation, địa hình, ảnh, âm thanh và LUT dùng tài nguyên gốc. Mười file thiếu được lấy bổ sung từ cùng website Elysium, có URL và hash trong manifest.
- `src/elysium/main.js`: nạp runtime, Việt hóa và áp dụng skin. Không có vòng lặp game mới, không gọi thay hàm update của camera/player/water/mixer.
- `vite.config.js`: chèn module Elysium gốc vào HTML theo cơ chế defer trước DOMContentLoaded như bản gốc. Điều này giữ đúng thời điểm đăng ký phím N, nút đóng và kéo Nature Manager; không phát lại DOMContentLoaded giả và không sửa listener gốc.
- `src/elysium/longhoang.css`: chỉ CSS trình bày, font local, khung trắng/viền mực, màu xanh chanh/vàng/đỏ, hình lục giác và bóng đổ cứng.
- `src/elysium/localize.js`: thay text node; không đổi khóa option, ID hoặc listener.
- `src/elysium/surface-style.js`: thêm band màu/halftone nhẹ sau bước tính light/shadow của vật liệu bề mặt. Chủ động loại vật liệu cỏ, nước và trời khỏi bước này.
- `src/prototype/`: lưu toàn bộ bản thử tự dựng trước đây. Entry hiện hành không import thư mục này. Tài nguyên model FBX đặt tên riêng của hướng thử cũng được chuyển vào phần lưu trữ.

## Các hệ giữ nguyên

| Hệ | Runtime hiện hành |
|---|---|
| Chuột/camera | OrbitControls Elysium; damping 0.02, rotateSpeed 1, zoomSpeed 0.05 theo cấu hình mặc định gốc |
| Đi/chạy/nhảy | Vật lý và collider BVH Elysium; walk 30, run 90, gravity -400, jumpVelocity 150 trong hệ đơn vị gốc |
| Người | Model Boy và skeleton/animation Elysium, không dùng người thám hiểm áo xanh tự dựng |
| Bơi | State machine và clip swim gốc, không dùng động tác sin tay/chân của prototype |
| Nước | Mesh và shader Elysium, dùng tDepth/tScreen, màu nông/sâu, bọt và sóng gốc |
| Cỏ | LOD/instancing/shader, số mẫu và phân bố của Elysium; không dùng GrassField 49 ô của prototype |
| Trời/gió/nắng | Sky, cloud movement, mặt trời, ngày đêm và directional light gốc |
| Bóng | Shadow map, castShadow/receiveShadow và ánh sáng trên model gốc |
| Thiên nhiên/sức mạnh | Nature Manager, thu thập orb, lưu/reset và khóa mở mục theo Elysium |
| Âm thanh/mùa | Nhạc, ambient, bước chân, toggle audio, Halloween theo runtime gốc |

Các số trên là thông số runtime gốc, không quy đổi trực tiếp sang đơn vị của prototype để so tốc độ.

## Nguồn tài nguyên

Bản gốc được người dùng cung cấp trong thư mục `elysium-thebenezer-com-2026-11-07T14-57-34-548Z`. Không chỉnh sửa thư mục tham chiếu đó.

Khôi phục từ `https://elysium.thebenezer.com/assets/`:

- `80c99f1b.svg`: icon tắt tiếng bị thiếu.
- `c431e940.glb`: model Halloween bị thiếu.
- `22dbaf05.mp3`, `3bd84bad.mp3`, `599a3742.mp3`, `9aef11b1.mp3`, `c3e8a96a.mp3`, `c5baea1a.mp3`, `e0c79c9c.mp3`: âm thanh bị thiếu.
- `lut/png/strong-amber.png`: LUT màu Halloween, được phát hiện thiếu khi kiểm tra đổi mùa trên bản production và khôi phục từ website gốc.

[source-manifest.json](source-manifest.json) ghi SHA-256/độ dài 58 tài nguyên có trong bản chụp, hash 10 file phục hồi, danh sách ID cần giữ và hash cầu đọc trạng thái. Credit Elysium và tác giả Halloween được giữ; badge giải thưởng của website gốc được ẩn trong bản reskin để không gán giải thưởng đó cho project này.

## Kiểm tra

- `npm test`: xác nhận prefix runtime và engine/tài nguyên giữ nguyên byte; CSS layout gốc chỉ bỏ import font từ xa; kiểm tra 10 file phục hồi và ID binding. Ba test grass cũ vẫn được giữ cho prototype, không dùng chúng để tuyên bố gameplay hiện hành đã pass.
- `npm run build`: đóng gói entry/skin và sao chép runtime/tài nguyên vào `dist/`.
- Playwright mở cả bản tham chiếu và bản reskin trong hai context riêng với cùng cấu hình. Bản tham chiếu chỉ được thêm export đọc trong phản hồi mạng của test, không sửa file gốc trên đĩa.
- [parity-results.json](parity-results.json) chứa thông số physics/camera, hash shader nước/cỏ/trời, thời lượng animation, shadow flags, góc xoay sau thao tác kéo chuột, zoom, di chuyển, nhảy, bơi và thay slider nước.
- Giá trị của input nước được kiểm tra ở cả state Nature và uniform shader; không chỉ kiểm tra nút/nhãn có xuất hiện.
- Các vị trí bơi trong test được bố trí bằng debug để xác minh state/animation; không gọi đó là kiểm chứng mọi đường đi trên đảo.

## Kết quả xác nhận

- 7/7 kiểm tra Node pass: 4 bảo toàn runtime/skin và 3 dành cho prototype lưu trữ.
- Bản gốc và bản reskin có signature physics/camera, shader nước/cỏ/trời, thời lượng animation và shadow flags giống nhau.
- Kéo chuột 120px trong cùng viewport: delta góc cả hai khoảng -0.83775784 rad; sai khác đo được khoảng 1e-14 rad. Zoom cùng thao tác cho cùng kết quả.
- Cả hai vào state 5 và animation `swim` tại tình huống nước được bố trí bằng debug.
- Đổi wave amplitude qua input thành 3.3: state Nature và uniform nước đều bằng 3.3 ở cả hai bản.
- Bản production qua kiểm tra: phím N, đóng Nature, input nước, first/third person, PointerNav/Adventurer, thời gian trời tiếp tục chạy, hướng nắng đổi theo giờ, logo đổi mùa và tải model/LUT Halloween.
- Không ghi nhận page/console error hoặc HTTP 404 trong luồng production desktop đã kiểm tra sau khi phục hồi LUT. Mobile emulation 390×844 khởi động với PointerNav và FOV 85 như gốc, không có page error.
- Xem [production-results.json](production-results.json) cho từng kiểm tra. Chưa nghe đánh giá chất lượng âm thanh hoặc thử mọi thiết bị thật.
- [final-smoke.json](final-smoke.json) xác nhận bản build cuối khởi động qua `serve.mjs` mà không có console error/request thất bại. Hash runtime trong chính `dist/` cũng đã được đối chiếu với manifest.

## Ảnh

![Bản chạy Elysium với skin Long Hoang](03-native-game.png)

Ảnh production: [bảng nước](05-production-water-controls.png), [cài đặt](06-production-settings.png), [nắng giữa trưa](07-production-noon.png), [game](08-production-game.png), [Halloween](09-production-halloween.png), [mobile](10-production-mobile.png).

## Phạm vi và giới hạn

- Giữ runtime Elysium đồng nghĩa giữ cả cách hoạt động và các giới hạn vốn có của runtime đó; không tự sửa cơ chế Save/Reset hoặc độ nhạy camera để “cải tiến” ngoài yêu cầu.
- Skin tác động hình ảnh nên screenshot không cần trùng pixel với bản gốc. Trạng thái, thông số và shader được bảo toàn/đối chiếu riêng.
- Dữ liệu prototype (`elysium-lyo.*`) không bị xóa, nhưng chưa tự động chuyển sang schema lưu của Elysium (`settings`, `abilities`, `elysiumSavedConfigs`, `visited`).
- Chưa xác nhận mọi vùng va chạm, toàn bộ vị trí sức mạnh hoặc mọi thiết bị/trình duyệt thật. Mobile được kiểm tra bằng emulation.
- Runtime sử dụng đường dẫn gốc `/assets/` và `/lut/`; bản local/launcher phục vụ tại root. Chưa xử lý triển khai dưới subpath.
- Các báo cáo audit cũ phản ánh prototype trước chuyển đổi, không phải điểm đánh giá của bản hiện hành.
