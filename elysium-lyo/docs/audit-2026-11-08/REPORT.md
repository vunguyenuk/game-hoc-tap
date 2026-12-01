# Audit Elysium · Đảo Bí Ẩn — 2026-11-08

## Kết luận

**UI đã nhận ra chất Long Hoang; tổng thể 3D mới giống một phần. Cỏ chưa giống. Chức năng chính chạy được, nhưng chưa đủ bằng chứng để gọi là tương đương hoàn toàn Elysium.**

Đối chiếu bản chụp local ngày 2026-11-07 của `longhoang-lyo.com` và `elysium.thebenezer.com` trong thư mục cha. Không coi đây là xác nhận hai website đang chạy trên Internet hôm nay. Chỉ thêm tài liệu và bằng chứng; chưa sửa source, CSS, shader, dependencies hoặc `dist/`.

### Nhận định về dấu hiệu thiết kế đại trà

**Đạt ở phần UI**: có ngôn ngữ riêng, khung méo, viền mực, sticker, nút lục giác và bảng màu nhất quán với tham chiếu. Không có hero thống kê, lưới card lặp hoặc chữ gradient. Phần thế giới còn mang dáng demo low-poly phổ biến; hình cây, robot và mật độ cỏ làm mức độ giống Long Hoang giảm đáng kể. Đây là đánh giá thị giác, không phải phép đo phần trăm tương đồng.

### Điểm sức khỏe kỹ thuật

| Hạng mục | Điểm /4 | Nhận định chính |
|---|---:|---|
| Accessibility | 1 | Tab vào bảng đóng, range thiếu tên truy cập, khóa zoom |
| Performance | 2 | Có instancing và quality presets; cỏ cả đảo không được cull/chia vùng |
| Responsive | 2 | 390px dùng được; 320px cắt thanh sức mạnh, bảng kéo được ra khỏi màn hình |
| Theming | 3 | Token UI khá nhất quán; màu thế giới vẫn khai báo rải rác |
| Anti-patterns | 3 | UI có chủ đích; cảnh 3D và motion còn cần tinh chỉnh |
| **Tổng** | **11/20** | **Chấp nhận được cho prototype; cần xử lý trước khi phát hành** |

Điểm này phản ánh phạm vi audit, không phải chứng nhận WCAG hoặc benchmark thiết bị. Không trừ điểm vì thiếu dark mode: brief yêu cầu phong cách Long Hoang, chưa yêu cầu hệ theme sáng/tối.

**13 phát hiện: 0 P0, 5 P1, 8 P2, 0 P3.** Trong đó P1 về cỏ là sai khác lớn so với mục tiêu hình ảnh; không phải lỗi làm game ngừng chạy.

## 1. Style đã giống Long Hoang chưa?

| Thành phần | Đánh giá | Bằng chứng / khác biệt |
|---|---|---|
| Khung popup, tutorial, settings | Khá gần | Nền trắng, viền đen lệch, mép nghiêng, nhãn sticker; cùng ngôn ngữ với tutorial tham chiếu |
| Màu nhấn | Khá gần | Xanh chanh, vàng, đỏ và mực đen xuất hiện đúng vai trò |
| Typography | Gần về hướng, khác hình chữ | Paytone One có độ đậm nhưng khác nét Crocante; Barlow cho thân chữ. Không xác minh tuyên bố giấy phép font trong README |
| Robot và vật thể | Khác rõ | Robot dạng hộp, cây nón/khối đa diện; tham chiếu dùng robot cơ khí và môi trường nhiều chi tiết hơn |
| Camera | Khác ở góc mặc định đã chụp | Project: pitch 0.92 rad, khoảng cách 14; cảnh gần như nhìn từ trên. Ảnh Long Hoang có góc thấp hơn, đường chân trời rõ hơn |
| Cel shading / halftone | Có cùng họ kỹ thuật | Project đã có toon material, halftone, outline và hậu kỳ. Có kỹ thuật tương tự chưa đồng nghĩa kết quả giống |
| Hậu kỳ | Hơi mạnh | Ảnh project thấy viền RGB, hạt và chấm khá rõ; vật thể và nền có cảm giác nhiều nhiễu hơn tham chiếu |

Ảnh project ở camera mặc định:

![Project, camera mặc định](02-game-desktop.png)

Ảnh Long Hoang sau khi vào game:

![Long Hoang](reference-longhoang-game.png)

## 2. Cỏ đã giống chưa?

**Chưa. Đây là khoảng cách hình ảnh lớn nhất.**

| Thuộc tính | Project | Long Hoang trong bản chụp |
|---|---|---|
| Hình lá | 3 tam giác phẳng mỗi bụi; cao cơ sở 0.62 | Lá có thân/chóp, tham số fold; cao cơ sở 0.8 trong hệ đơn vị riêng |
| Độ phủ | 70.000 bụi tối đa rải trên đảo; mặc định vẽ 55% | Vùng cỏ dày di chuyển theo view, dùng grass mask để chừa đường và vật thể |
| Màu | Gốc/ngọn chuyển bằng `step(0.45, uv.y)`, ngọn chanh sáng | Có root/mid/tip riêng cho nắng và bóng, blend xuống nền |
| Gió | Hai hàm sin và một hướng dịch cố định | Có wind direction, speed, strength, gust và noise texture |
| Rạp khi đi qua | Dựa vào vị trí nhân vật hiện tại, không có bộ nhớ đường đi | Trail texture 128, giữ dấu 5 giây, phục hồi 1.5 giây theo tham số code |
| Hoa/cánh nhỏ | Không có trong hệ cỏ | Có petal instances với bảng màu vàng/tím |
| Chiều sâu | `main.js:78` tắt `depthWrite` cho cỏ | Grass material tham chiếu bật depth write |

Không so trực tiếp số lượng hoặc chiều cao giữa hai hệ tọa độ để kết luận độ dày. Ảnh thực tế và cấu trúc phân bố là bằng chứng chính. `bladeKeepRatio` của Long Hoang là tỷ lệ giữ mẫu trong một lưới rất dày, không tương đương tỷ lệ quality của project.

Để loại bớt ảnh hưởng của góc nhìn, đã hạ camera project xuống pitch 0.35 **chỉ trong phiên debug**, không lưu vào source. Bụi tam giác và khoảng đất trống vẫn khác rõ:

![Cỏ project ở góc nhìn thấp](05-grass-lower-camera.png)

Nguồn kỹ thuật: `src/world/vegetation.js:159`, `:196`, `:221`, `:240`; `src/main.js:78`; class cỏ có `initMetrics`, `initBladeGeometry`, `initNearPosition`, `trailHoldDuration` trong `../longhoang-lyo-com-2026-11-07T14-57-00-863Z/assets/B1Nq4Kq6.js`.

## 3. Chức năng đã đúng với Elysium chưa?

| Luồng | Kết quả | Mức bằng chứng |
|---|---|---|
| Build production | PASS | Vite build thành công; JS build thử trùng SHA-256 với JS trong `dist/` hiện có |
| Màn tải → Khám phá không âm thanh → chọn mùa | PASS | Click trình duyệt, không có console error trong luồng khởi động project |
| Di chuyển / sprint | PASS cơ bản | W giữ 700ms đi khoảng 3.49 đơn vị; Shift+W khoảng 7.28, không coi đây là đo vận tốc tuyệt đối |
| Nhảy | PASS | Giữ Space 150ms: `grounded=false`, vận tốc Y khoảng +6.46; lần nhấn thả tức thì ban đầu không có frame để xử lý nên đã kiểm tra lại đúng cách |
| 5 sức mạnh → HUD → mục Nature | PASS luồng nhặt | Đưa nhân vật tới từng orb bằng debug; lần lượt 1/5 đến 5/5 và mở đúng bảng |
| Giữ sức mạnh sau reload | PASS | 5 trạng thái true, HUD 5/5, không tạo lại orb đã nhặt |
| Phím N mở Nature | PASS | Bảng có class `open` sau thao tác bàn phím |
| Màu fog / sky / grass / water | PASS dữ liệu UI | Điền màu `#123456` qua color input; state đổi đúng; Save → reload vẫn giữ. Chưa xác nhận từng pixel của mọi tổ hợp màu |
| Thông số nước | PASS mẫu đại diện | Depth softness qua slider thành 7; uniform đổi 7 và giữ sau Save → reload |
| Các slider còn lại | Đã đọc binding, chưa thử hết miền giá trị | Không gọi tất cả là đã test end-to-end |
| First/third person | PASS mẫu đại diện | Click đổi sang mode 2 thì robot được ẩn; đổi lại hoạt động |
| Quality | PASS cập nhật | Extreme tăng cỏ tới 70.000; Performance đổi được. Không phải chứng nhận FPS trên điện thoại |
| Halloween | PASS trạng thái/ảnh | Click logo, trạng thái true, blend đạt khoảng 0.98, cảnh chuyển màu; chưa nghe đánh giá âm thanh |
| Reset vị trí khi rơi | PASS hàm physics | Đặt Y=-40 rồi update; về điểm bắt đầu `[34, 13.0878, 26]` |
| PointerNav khi blur / touchcancel | FAIL | Hướng di chuyển không được reset — F02 |
| Nature Reset | Khác Elysium | Giờ vẫn 0.75 sau reset; bản Elysium `resetSettings()` đặt lại 0.47 — F07 |
| Fog density theo giờ | Lỗi UX tái hiện | Slider có thể chỉnh một bảng không đóng góp vào cảnh hiện tại — F06 |
| Lưu giờ / day speed / fog height | Không giữ, tương tự giới hạn bản gốc | Project serialize bỏ `properties`; code Save của Elysium cũng không đưa nhóm này vào payload. Không tính thành regression |
| Đi bộ tới đủ 5 vị trí, va chạm mọi cây/cầu, bơi toàn tuyến | CHƯA xác nhận toàn tuyến | Debug teleport chỉ xác minh pipeline nhặt, không chứng minh đường đi và mọi va chạm |
| Âm thanh thực tế, Safari/iPhone/Android thật | CHƯA xác nhận | Chỉ xem logic/audio state và mobile emulation |

Elysium tham chiếu được mở trên local và đọc bundle/DOM. Đã vào được cảnh 3D sau khi chờ màn tải; ảnh `reference-elysium-game.png` còn popup mùa. Lần thử bấm sớm gặp loading overlay chặn thao tác; chưa có kiểm thử gameplay đầy đủ trên bản tham chiếu. Vì vậy bảng trên phân biệt kiểm thử project với đối chiếu code gốc. Không quy lỗi bản chụp sang project và không khẳng định parity tuyệt đối.

## 4. Phát hiện theo độ ưu tiên

### F01 — [P1] Thảm cỏ chưa đạt mục tiêu Long Hoang

- **Vị trí:** `src/world/vegetation.js:159`, `:196`, `:221`, `:240`; `src/main.js:78`.
- **Nhóm:** Visual fidelity / Rendering.
- **Tác động:** Một yếu tố chiếm phần lớn khung hình đang khác tham chiếu; sửa UI thêm sẽ không giải quyết được cảm giác tổng thể.
- **Bằng chứng:** Hai ảnh và bảng cỏ ở trên; shader chỉ dùng player position hiện tại, không có trail buffer. Màu cỏ không có ánh sáng/bóng theo từng vị trí, chỉ có `uLight` dùng chung.
- **Đề xuất:** Thiết kế lại lá có thân/chóp và độ cong; phủ vùng gần camera bằng mask/chunks; thêm root/mid/tip, blend nền, gió theo vùng, trail giữ/phục hồi; xem lại depth write và hậu kỳ cỏ. Tăng số lượng cả đảo đơn thuần sẽ tăng chi phí mà không tái tạo đúng phân bố.
- **Lệnh gợi ý:** `/shape`, `/optimize`, sau đó `/polish`.

### F02 — [P1] Nhân vật có thể tiếp tục chạy sau khi mất thao tác

- **Vị trí:** `src/core/input.js:27`, `:132`, `:139`, `:144`.
- **Nhóm:** Functionality / Input reliability.
- **Tái hiện:** PointerNav mousedown rồi `blur`: pad còn `{x:1,y:0.6303}` và `getMove()` còn khác 0. Mobile floating joystick nhận `touchcancel`: pad trước/sau đều `{x:0.7071,y:0.7071}`.
- **Tác động:** Khi đổi cửa sổ, mất tương tác hoặc hệ điều hành hủy chạm, nhân vật có thể tự di chuyển ngoài ý muốn.
- **Nguyên nhân:** Blur chỉ xóa keyboard keys; pointer layer không lắng nghe `touchcancel`; đổi chế độ cũng không reset pad/pointer.
- **Đề xuất:** Một hàm reset toàn bộ keys/pad/pointer/jump/joystick; gọi trên blur, mất visibility, cancel và đổi mode. Theo dõi pointer/touch ID nhất quán.
- **Lệnh gợi ý:** `/harden`.

### F03 — [P1] Bảng đã đóng vẫn nhận focus và được đọc như đang mở

- **Vị trí:** `src/ui/ui.css:415` (`.panel`); `src/ui/settingsPanel.js:53`; `src/ui/natureManager.js:196`.
- **Nhóm:** Accessibility.
- **Bằng chứng:** Sau khi đóng Nature, Tab lần lượt vào THỜI GIAN, slider, các tiêu đề và LƯU/ĐẶT LẠI thuộc `.panel.nature` không có class `open`.
- **Tác động:** Người dùng bàn phím mất dấu focus, có thể chỉnh thông số trong bảng vô hình; screen reader gặp điều khiển không đúng trạng thái hiển thị.
- **Tiêu chí:** WCAG 2.4.3, 2.4.7; cần đánh giá thủ công đầy đủ trước khi chứng nhận.
- **Đề xuất:** Quản lý `inert`/hidden theo trạng thái đóng, đưa focus vào vị trí hợp lý khi mở, trả focus về nút mở khi đóng; đồng bộ accessible state. Áp dụng cả toolbar/tooltip đang thu gọn.
- **Lệnh gợi ý:** `/harden`.

### F04 — [P1] Slider thiếu tên truy cập; trạng thái nút chưa thể hiện đủ

- **Vị trí:** `src/ui/natureManager.js:69`, `:107`; `index.html:164` (`#camera-drag`); `src/ui/settingsPanel.js:39`.
- **Nhóm:** Accessibility.
- **Bằng chứng:** axe phát hiện `label` trên `#camera-drag` và hai range Time đang bị lộ. Helper slider tạo span đứng cạnh input, không có label/aria-labelledby; các slider khác dùng cùng helper. axe còn báo accessible name nút sức mạnh không chứa phần chữ nhìn thấy 5/5.
- **Tác động:** Screen reader không biết slider chỉnh gì; toggle và lựa chọn quality/control chỉ biểu thị active bằng CSS.
- **Tiêu chí:** WCAG 1.3.1, 3.3.2, 4.1.2; nút sức mạnh cần xem thêm 2.5.3.
- **Đề xuất:** Gắn label thật hoặc aria-labelledby; thêm aria-pressed/checked và expanded phù hợp, đồng bộ tên nút sức mạnh với số đếm.
- **Lệnh gợi ý:** `/harden`, `/clarify`.

### F05 — [P1] Màn 320px có nội dung đè nút vào game và cắt thanh sức mạnh

- **Vị trí:** `src/ui/ui.css:146` (`.loader__riddle`), `:271`, `:620`; `index.html:5`.
- **Nhóm:** Responsive / Accessibility.
- **Bằng chứng:** Viewport 320×568: riddle phủ y=397.30 đến 528.25; nút Khám phá không âm thanh ở y=441.77 đến 463.77. `elementFromPoint()` tại tâm nút trả `#riddle`; Playwright click bị chặn. Trong game: toolbar x=14, rộng 324, mép phải 338; nút cuối có mép phải 326. `overflow:hidden` chặn xem phần bị cắt. Meta đặt `maximum-scale=1.0,user-scalable=no`; axe xác nhận khóa zoom.
- **Tác động:** Không bấm được lựa chọn vào game không âm thanh ở kích thước này; nút sức mạnh cuối bị cắt. Người có thị lực kém không thể phóng to theo cách thông thường trên trình duyệt tuân thủ meta này.
- **Tiêu chí:** Cần xem WCAG 1.4.4 và reflow của UI bao quanh cảnh 3D. Không áp dụng máy móc yêu cầu reflow cho chính canvas game.
- **Đề xuất:** Đưa riddle vào luồng bố cục có khoảng cách thật với actions ở màn thấp/hẹp; chuyển toolbar thành hai hàng hoặc danh sách mở lên trên; cho phép zoom. Mục tiêu chạm 44px là khuyến nghị cải thiện; nút 42px không tự động là lỗi WCAG 2.2 AA 24px. Xem ảnh `mobile-320-loader.png` và `mobile-320x568.png`.
- **Lệnh gợi ý:** `/adapt`.

### F06 — [P2] Slider độ dày sương chỉnh nhầm bảng so với cảnh hiện tại

- **Vị trí:** `src/world/nature.js:114`, `:126`; `src/ui/natureManager.js:129`, `:214`.
- **Nhóm:** Functionality / Nature editor.
- **Bằng chứng:** t=0.1: `periodOf()` chọn dawn nhưng render dùng noon/noon; đặt dawn density=0.02, current density vẫn 0.0045. t=0.6 tương tự: sửa dusk=0.02 nhưng cảnh dùng night=0.0095.
- **Tác động:** Kéo slider mà màn hình không đổi; số trên UI khác thông số thực đang dùng. Hệ spline và cách chọn bảng của Elysium gốc cũng có ranh giới dễ gây bất ngờ; không tính đây là lỗi chỉ có ở bản viết lại.
- **Đề xuất:** Hiển thị rõ bảng đang chỉnh hoặc chọn buổi tường minh; khi chọn buổi, đưa thời gian về mốc buổi đó; thống nhất hiển thị density hiện tại và density nguồn.
- **Lệnh gợi ý:** `/clarify`, `/harden`.

### F07 — [P2] Reset không đưa thời gian về mặc định như Elysium

- **Vị trí:** `src/world/nature.js:98`; `src/ui/natureManager.js:31`.
- **Nhóm:** Functionality / Reference parity.
- **Bằng chứng:** Đặt timeOfDay=0.75, dynamicDay=false; click ĐẶT LẠI: vẫn 0.75. Elysium `resetSettings()` đặt timeOfDay=0.47; project constructor mặc định 0.4 nhưng reset không gán lại.
- **Tác động:** Nút báo XONG nhưng cảnh vẫn ở thời điểm cũ; hành vi không khớp reset của tham chiếu.
- **Đề xuất:** Định nghĩa một default thời gian thống nhất và khôi phục đúng phạm vi; xác định rõ quy tắc dynamicDay sau khi mở khóa timer, refresh toàn bộ UI.
- **Lệnh gợi ý:** `/harden`.

### F08 — [P2] Dữ liệu settings đúng JSON nhưng sai cấu trúc làm kẹt màn tải

- **Vị trí:** `src/core/settings.js:15`; `src/core/store.js:7`; `src/main.js:251`.
- **Nhóm:** Reliability.
- **Bằng chứng:** Seed `elysium-lyo.settings={}` rồi reload: `Cannot set properties of undefined (setting 'mode')`; không có `window.__game`; nhãn còn ĐANG CHUẨN BỊ. Lỗi xảy ra trong import nên catch của `boot()` không xử lý được.
- **Tác động:** Một cấu hình cũ/sai schema có thể làm người quay lại không mở được game, phải tự xóa storage. Không phải lỗi gặp trên dữ liệu mặc định hợp lệ.
- **Đề xuất:** Merge default và validate nested schema/enums/ranges trước khi dùng; fallback từng field; báo lỗi khởi động đúng nguyên nhân.
- **Lệnh gợi ý:** `/harden`.

### F09 — [P2] Giới hạn kéo bảng không giữ toàn bộ bảng trong màn hình

- **Vị trí:** `src/ui/natureManager.js:225`.
- **Nhóm:** Responsive / Interaction.
- **Bằng chứng:** Kéo bảng trong viewport 1440×900 tới mép phải dưới: bounding box x=1360, y=840, width=380, height=502; right=1740, bottom=1342. Clamp left theo `innerWidth-80`, top theo `innerHeight-60`, không trừ kích thước bảng.
- **Tác động:** Nút đóng/Lưu/Đặt lại có thể bị đưa khỏi vùng nhìn; resize không đưa bảng trở lại.
- **Đề xuất:** Clamp theo bounding box thực sau layout và resize; chừa khoảng đệm; giữ header và các thao tác cần thiết trong viewport.
- **Lệnh gợi ý:** `/adapt`, `/harden`.

### F10 — [P2] Một URL mã hóa sai làm tắt máy chủ mở game

- **Vị trí:** `serve.mjs:19`.
- **Nhóm:** Reliability / Local server.
- **Bằng chứng:** Chạy server thử riêng tại 8891; GET `/%ZZ` gây `URIError: URI malformed`; process thoát mã 1.
- **Tác động:** Game ngừng phục vụ cho tới khi mở lại launcher. Đây là lỗi máy chủ local, không phải lỗ hổng backend tài khoản.
- **Đề xuất:** Bọc parse/decode URL, trả 400 cho request không hợp lệ; kiểm tra đường dẫn bằng `path.relative` hoặc ranh giới thư mục đầy đủ, không chỉ chuỗi prefix.
- **Lệnh gợi ý:** `/harden`.

### F11 — [P2] Dependency dev server có advisory chưa xử lý

- **Vị trí:** `package.json:19`, `package-lock.json`; `vite.config.js:6`.
- **Nhóm:** Toolchain security.
- **Bằng chứng:** `npm audit --json` trong phiên audit báo Vite high và esbuild moderate. `server.host=true` làm dev server mặc định có thể lắng nghe ngoài loopback khi chạy theo cấu hình này.
- **Tác động:** Phạm vi chính là máy chạy dev server; không đồng nghĩa bundle tĩnh 3D có lỗ hổng tương ứng. Server kiểm thử đợt này được bind rõ vào 127.0.0.1.
- **Đề xuất:** Chọn bản Vite được hỗ trợ, kiểm tra advisory và độ tương thích Node trước khi nâng, chạy lại build và audit; mặc định bind localhost nếu không cần LAN. Không mặc định tin rằng gợi ý 5.4.21 của npm xử lý mọi advisory đang liệt kê.
- **Lệnh gợi ý:** `/harden`.

### F12 — [P2] Reduced motion chưa áp dụng vào chuyển động chính

- **Vị trí:** `src/ui/ui.css:635`; `src/ui/hud.js:32`; `src/main.js:244`; `src/game/camera.js:63`.
- **Nhóm:** Accessibility / Motion.
- **Bằng chứng code:** Media query chỉ tắt một animation của CTA và làm gear quay chậm; intro camera 5 giây, GSAP bounce logo, popIn/pulse vẫn chạy, không kiểm tra preference.
- **Tác động:** Người bật giảm chuyển động vẫn nhận camera zoom dài và chuyển động lớn.
- **Tiêu chí:** Khuyến nghị theo preference người dùng; liên quan WCAG 2.3.3 cấp AAA, không gọi đây tự động là vi phạm AA.
- **Đề xuất:** Dùng matchMedia thống nhất cho CSS/GSAP/camera; giảm hoặc bỏ intro, scale lớn và bounce khi được yêu cầu.
- **Lệnh gợi ý:** `/animate`, `/harden`.

### F13 — [P2] Cỏ được vẽ toàn đảo, chưa tối ưu theo vùng nhìn

- **Vị trí:** `src/world/vegetation.js:240`, `:261`; `src/main.js:78`.
- **Nhóm:** Performance.
- **Bằng chứng:** Một InstancedMesh chứa tối đa 70.000 bụi, `frustumCulled=false`; quality chỉ giảm count. Bản Long Hoang có near-field/chunks đi theo camera. Sample scene của project ở quality mặc định: khoảng 55 draw calls, 344.956 triangles, 700 points; không dùng số 1 call/2 triangles của fullscreen postprocess để mô tả scene.
- **Tác động:** Công vẽ không giảm theo vùng cỏ thật nhìn thấy; tắt depth write làm mất lợi ích che khuất giữa các lá, tăng rủi ro overdraw khi nâng mật độ.
- **Giới hạn:** Sample Performance mode đo median RAF khoảng 16.7ms trên máy này. Chưa có bằng chứng FPS thấp trên máy thật; đây là khoảng trống tối ưu, không phải tuyên bố đang lag trên mọi thiết bị.
- **Đề xuất:** Chunk/cull hoặc vùng instancing đi theo camera, dùng density mask, profile GPU trên thiết bị mục tiêu trước khi tăng chi tiết.
- **Lệnh gợi ý:** `/optimize`.

## 5. Điểm đang làm tốt và vấn đề hệ thống

- Tách world/game/render/UI rõ, dễ thay thế hệ cỏ mà không viết lại toàn bộ game.
- Instancing, preset chất lượng, cache vật liệu/outline và shader uniforms là nền tảng tốt.
- Màu trong Nature được giữ cùng object với shader; thay input và Save → reload hoạt động trong các mẫu đã kiểm tra.
- Có font tiếng Việt, nhiều nút icon có aria-label, toast có live region, loader có progress semantics.
- Chưa phát hiện lỗi shader/console trong luồng game mặc định đã thử; build production khớp bản dist.
- Khoảng trống lặp lại: lifecycle input thiếu reset; trạng thái CSS chưa đồng bộ focus/ARIA; cấu hình lưu chưa validate schema; lời khẳng định “có đủ” trong README rộng hơn phạm vi test thực tế.

## 6. Thứ tự đề xuất

1. **[P1] `/harden`** — Reset input khi blur/cancel/đổi mode; đóng bảng đúng cả focus/ARIA; gắn nhãn slider.
2. **[P1] `/shape`** — Chốt mục tiêu lá/mật độ/trail/camera từ ảnh Long Hoang trước khi thay hệ cỏ. Nếu triển khai thiết kế mới, bổ sung bối cảnh người dùng và thiết bị mục tiêu.
3. **[P1/P2] `/optimize`** — Xây vùng cỏ gần camera và trail; profile trước/sau trên thiết bị mục tiêu.
4. **[P1/P2] `/adapt`** — Màn tải 320px, toolbar, bounds kéo bảng, zoom và landscape.
5. **[P2] `/harden`** — Reset Nature, schema settings, parse URL và dependency dev server.
6. **[P2] `/clarify`** — Làm rõ bảng density đang sửa và phạm vi của Save/Reset.
7. **[P2] `/animate`** — Áp dụng reduced motion đồng bộ.
8. **`/polish`** — Sau cùng mới cân camera, nét mực, chấm, nhiễu và sắc độ để gần tham chiếu.

Có thể thực hiện từng mục, toàn bộ hoặc theo thứ tự ưu tiên khác. Chạy lại `/audit` sau khi sửa để so điểm và kiểm tra hồi quy.

## 7. Phương pháp và giới hạn

- Chrome headless trên macOS, desktop 1440×900; mobile emulation 390×844, 320×568, 844×390. Chưa thử trình duyệt/điện thoại thật.
- Dùng Playwright cho thao tác và axe cho một snapshot settings; kiểm tra code để mở rộng các pattern lặp. Không gọi một lần axe là audit WCAG đầy đủ, không kết luận mọi màu đều đạt contrast.
- Dùng `?debug` sẵn có để quan sát state và bố trí tình huống; mọi mutation gameplay nằm trong browser context tạm. Không sửa save của trình duyệt cá nhân.
- `npm ci`; `npm run build -- --outDir /tmp/elysium-audit-build`; `npm audit --json`. Playwright/axe được cài ngoài repo tại `/tmp/elysium-audit-tools`, không thêm dependency vào project.
- Raw kết quả: [test-results.json](test-results.json). Lần nhấn Space tức thì ban đầu và thống kê fullscreen postprocess được ghi chú là đã thay bằng phép kiểm tra phù hợp.
- Ảnh 320px được chụp lại bằng context có viewport 320px ngay từ đầu để tránh ảnh resize chưa cập nhật.
- Không chấm tỷ lệ phần trăm giống Elysium/Long Hoang khi chưa có thước đo và bộ kịch bản chuẩn. Không khẳng định toàn tuyến khám phá, mọi tương tác vật lý hoặc chất lượng âm thanh đã pass.
