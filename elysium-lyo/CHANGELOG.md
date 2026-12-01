# Nhật ký thay đổi

Mọi lần chỉnh sửa project phải được ghi ở đây: ngày, file, nội dung, lý do và kết quả kiểm tra. Không ghi thao tác kiểm tra thành thay đổi chức năng.

## 2026-11-08 — Sửa trang phục bị chia mảng

- Ảnh người dùng cho thấy trang phục tô theo xương bị chia mảng khi chạy. Thay vùng sơn áo/quần bằng lớp trang phục skinned riêng bám cùng skeleton Boy, có mép cổ/tay/gấu và ống quần liền mạch. Giữ model người, animation và vật lý Elysium.
- `src/elysium/clothing-geometry.js`: cắt tam giác ở bind pose cho áo và quần đùi; nội suy normals/UV và skin influences, chuẩn hóa tối đa 4 trọng số. Thêm bề dày/viền ở cổ, tay, gấu, cạp và ống quần; giữ position và skin weights mesh Boy nguồn.
- `character-style.js`: tạo `lyo-shirt` (7.269 vertex) và `lyo-shorts` (9.762 vertex) bằng SkinnedMesh engine gốc, chung skeleton/bind matrix với Boy; da dưới áo/quần không còn chia mảng theo xương. Giữ màu xanh ngọc/navy, vân dệt nhỏ, viền tối nhẹ; giới hạn lay ra ngoài để giảm lộ thân khi vải co vào.
- `surface-style.js`: bỏ halftone chấm lớn trên người và trang phục; không đổi vật liệu cảnh khác. Trang phục có cast/receive shadow, theo cùng parent nên first person ẩn đồng thời; giữ collider, animation và các thông số vật lý gốc.
- Cập nhật `README.md`, `AGENTS.md`, báo cáo đợt trước; thêm `docs/clothing-fix-2026-11-08/CHANGES.md`, ảnh/JSON và `tests/clothing-geometry.test.js`. Sửa test phân vùng thân trong `tests/lyo-grass-color.test.js` theo lớp vải riêng.
- Node 14/14 pass (11 hiện hành, 3 prototype lưu trữ), build production pass. Browser production 10 kiểm tra đạt: skeleton 25 xương chung, bind matrix trùng, skin weight sai số tối đa khoảng 4.47e-8, thuộc tính hữu hạn, không nhân đôi shell, chạy đối diện/ngang, nhảy, bơi, first/third person và mobile emulation. Không console/page error hoặc HTTP lỗi trong luồng desktop đã thử.
- Physics, hash shader nước và thời lượng clip vẫn khớp baseline Elysium. Body cast/receive shadow giữ nguyên; trang phục thêm bóng riêng. Không sửa bundle, engine, asset gốc hoặc bridge.
- Ảnh chẩn đoán tạm ẩn cỏ/tutorial và zoom trong context thử để thấy mép vải; bản game không đổi cỏ/camera/UI. Build lại `dist/` để launcher dùng bộ trang phục mới. Vải vẫn là hiệu ứng shader nhẹ, chưa mô phỏng vải vật lý; chưa kiểm mọi tư thế/thiết bị thật.
- Đối chiếu trực tiếp `dist/`: 58 tài nguyên gốc và bridge vẫn khớp manifest; bundle chứa lớp trang phục v3. Ảnh cận cảnh lấy từ bản production, không có console error/request thất bại trong lần chụp cuối; tổng hợp tại `docs/clothing-fix-2026-11-08/verification-summary.json`.

## 2026-11-08 — Đất Long Hoang, cây đồng tông, cá theo dòng và vải

- Yêu cầu mới: đất có mảng xanh/đất vàng nâu như Long Hoang, cây hòa với cỏ; cá bơi theo dòng thay vòng tròn; cậu bé mặc quần đùi, áo/quần có vân vải và lay theo gió/chuyển động.
- Phạm vi chỉ trình bày và sinh vật trang trí. Giữ địa hình/collider, nhân vật/skeleton/animation, camera, nước/bơi và chu kỳ ngày đêm Elysium.
- Thêm `src/elysium/terrain-style.js`: dùng mask phân bố cỏ gốc để phối nền xanh với khoảng đất vàng nâu, thêm hạt nhỏ/loang mềm theo tọa độ thế giới; giữ geometry/LOD/lighting/shadow. `main.js` kết nối; `surface-style.js` loại đất khỏi halftone phủ đều.
- `palette.js`: đất xanh `#3d8f25`, ochre `#b98545`; lá xanh non `#67b62e`, xanh rêu `#419629`, thông `#378328`. Chỉnh albedo lá cho hòa với sắc cỏ, giữ shader gió/alpha và ánh sáng gốc. Chuyển các preset đất cũ của skin, giữ màu người dùng tự chọn.
- `fish.js`: bỏ quỹ đạo vòng tròn/ellipse quanh tâm; tích phân chuyển động theo trường dòng trang trí suy ra từ phase/tần số/tốc độ sóng Elysium. Có né bờ/đá và quay theo tiếp tuyến, không buộc quay về tâm. Vị trí/đuôi dùng đồng hồ nước gốc, culling theo vị trí cá hiện tại.
- `character-style.js`: quần đùi xanh đậm, bắp chân màu da. Thêm mask vải, vân dệt giảm alias và biến dạng nhỏ trước skinning; mép áo/tay áo/ống quần lay theo gió và mạnh hơn khi đi/chạy. Không thay bind pose, skin weights, skeleton 25 xương, clip hoặc collider; đây là shader vải, chưa phải mô phỏng vải vật lý.
- Cầu đọc cuối `public/assets/2bfa3222.js` thêm mask `_e`; cập nhật hash bridge trong manifest. Prefix runtime, engine và tài nguyên gốc không đổi.
- Cập nhật `tests/lyo-grass-color.test.js`: quần đùi/da chân, cá trôi xa trong nước trống và né địa hình thay vòng tròn, đất giữ geometry/lighting/shadow. Tổng Node 13/13 pass (10 hiện hành, 3 prototype lưu trữ); build production pass.
- Browser production 16 kiểm tra đạt, gồm shader đất dùng mask gốc/không halftone đều, mask vải đúng 57.594 vertex, đồng hồ vải tăng khi đứng yên và hệ số đi/chạy/dừng 0.5/1/0. Nature Save/reload/Reset, quality, camera modes/controls, nắng/ngày đêm, Halloween và mobile emulation tiếp tục qua kiểm tra; desktop không console/page error hoặc HTTP lỗi trong luồng đã thử.
- Cập nhật `README.md`, `AGENTS.md`, báo cáo đợt trước và `docs/ground-flow-fabric-2026-11-08/`: mô tả phạm vi, ảnh, JSON và giới hạn. Build lại `dist/` cho launcher; smoke cuối kiểm shader sau khi cân biên độ vải.
- Smoke cuối trên build sau cân biên độ vải không có console error/request thất bại. Hash trực tiếp trong `dist/` xác nhận 58 tài nguyên gốc, 10 file khôi phục và bridge khớp manifest; shader cỏ giữ phần lighting/shadow/fog và tương tác người chơi như trước.
- Giới hạn: style không sao chép pixel Long Hoang; dòng cá là trường vận tốc trang trí, không thay nước bằng fluid simulation. Chưa thử điện thoại thật, mọi vị trí bản đồ hoặc mọi giá trị slider. Bóng hình học vẫn dùng cơ chế Elysium.

## 2026-11-08 — Cỏ, màu cảnh, trang phục và cá

- Người dùng cho phép sửa riêng hình ảnh cỏ theo Long Hoang và muốn màu sắc tươi hơn vì cảnh đang hơi buồn.
- Phạm vi: lá cong/gấp, bảng màu xanh gốc/ngọn, gió hiển thị và màu cảnh. Giữ runtime Elysium, phân bố/LOD của cỏ, camera, vật lý, nước, bơi, animation và cơ chế ngày đêm.
- Mọi thay đổi nằm trong lớp trình bày; không sửa prefix mã game gốc.
- Yêu cầu bổ sung trong lúc kiểm tra: bỏ hai vạch đen khi bảng Nature đóng; thêm màu quần áo cho model Boy gốc; chỉnh đất hòa với cỏ và thêm cá sống/bơi dưới nước. Chỉ thay hiển thị nhân vật và thêm sinh vật trang trí, giữ skeleton/animation/vật lý/cơ chế nước Elysium.
- `src/elysium/grass-style.js`: lá có sống gấp và ngọn cong, 40/20/10 lá theo ba mức LOD; xanh gốc/thân và lime ở ngọn, điều chỉnh gió hiển thị. Geometry chia sẻ; số instance, ma trận, màu vị trí, phân bố, khoảng cách LOD và quality vẫn do runtime quản lý. Giữ nguyên phần shader xử lý tương tác người chơi, shadow map, ánh sáng/sương.
- `src/elysium/palette.js`: đồng bộ cỏ xanh/lime, đất ô-liu `#4e7d32`, cát dịu, đá rêu, lá xanh non/rêu và thân cây nâu ấm; bảng màu trời/sương ban ngày tươi hơn. Giữ màu đêm và màu tùy chỉnh, không đổi cường độ nắng/mật độ sương/thời gian/ngày đêm. Preset đất cũ của skin được chuyển sang màu mới.
- Reset dùng thao tác gốc, sau đó áp preset và nối lại Color reference của các màu thuộc skin vì spline/editor gốc giữ object cũ khi resetSettings tạo Color mới. Không thay update, shader nước hoặc schema Save.
- `src/elysium/character-style.js`: tô vertex color theo vùng xương của chính mesh Boy: áo xanh ngọc, quần xanh đậm, mũ cam, giày nâu/đế kem và da ấm. Giữ position, skin weights, skeleton 25 xương, animation và cast/receive shadow.
- `src/elysium/fish.js`: 20 cá cam/xanh thành 4 đàn, bơi vòng và ve đuôi. Chọn vùng nước bằng kiểm tra tam giác địa hình, giữ thân dưới mặt nước/trên đáy, dùng renderer/prepass nước và constructor engine gốc. Không thêm collider hoặc thay vật lý/nước/bơi. Culling theo camera, Performance còn 3 cá/đàn.
- `src/elysium/longhoang.css`: ẩn viền/bóng của bảng Nature khi đóng, loại hai vạch đen trên trời; giữ thao tác N/đóng/kéo gốc. `main.js` kết nối các lớp trình bày; `surface-style.js` chỉ cập nhật chú thích loại cỏ khỏi halftone.
- `public/assets/2bfa3222.js`: chỉ thêm cây, constructor hiển thị và geometry địa hình/mesh nước vào cầu đọc; cập nhật `bridgeSha256` trong manifest. Kiểm tra hash xác nhận prefix game, engine và asset gốc không đổi.
- Cập nhật `AGENTS.md`, `README.md`, ghi chú lịch sử trong báo cáo chuyển runtime; thêm `docs/lyo-grass-color-2026-11-08/CHANGES.md`, ảnh và JSON bằng chứng. Build lại `dist/` để launcher dùng bản mới.
- `tests/lyo-grass-color.test.js`: 5 kiểm tra hình học/LOD, bảo toàn instance/ma trận, màu tùy chỉnh, vùng trang phục và môi trường/đường bơi cá. Tổng `npm test` pass 12/12 (9 hiện hành, 3 prototype lưu trữ); build production pass.
- Browser production pass 14 kiểm tra: boot, Nature không còn vạch khi đóng, controls/camera modes, cỏ/palette, trang phục/cá, Save/reload, Reset, quality, thời gian/hướng nắng, Halloween, console/network, chuyển động cá và mobile emulation 390×844. Không có page/console error hoặc HTTP lỗi trong luồng desktop đã thử.
- So với baseline Elysium: physics/camera, hash shader nước/trời, thời lượng animation và shadow flags khớp; sai khác góc kéo chuột khoảng 2.13e-8 rad; đi/chạy/nhảy/bơi và slider nước 3.3 hoạt động. Hình ảnh/shader cỏ cố ý khác theo yêu cầu, không tuyên bố chúng giống hệt.
- Smoke cuối trên chính `dist/` qua `serve.mjs` không lỗi console/request; xác nhận shader cỏ giữ nguyên phần shadow/lighting/fog và displacement người chơi. Hash 58 tài nguyên gốc, 10 file khôi phục và cầu đọc trong `dist/` khớp manifest. Tổng hợp tại `verification-summary.json`, ảnh mới gồm toàn thân cậu bé và đàn cá nhìn qua mặt nước.
- Giới hạn: cá là sinh vật trang trí có chuyển động, chưa có đói/sinh sản/bắt cá. Chưa thử thiết bị mobile thật, mọi tuyến đường/va chạm hoặc mọi giá trị slider. Không khẳng định sao chép 100% hình ảnh Long Hoang.

## 2026-11-08 — Giữ runtime Elysium, chỉ thay phong cách Long Hoang

- Người dùng làm rõ: phải giữ nguyên hoạt động Elysium, gồm camera, vật lý, nước, bơi, nhân vật, cỏ và ánh sáng; không tiếp tục tự viết lại các hệ này.
- Chuyển hướng từ prototype sang runtime Elysium có sẵn trong bản tham chiếu. Các chỉnh sửa thử model FBX riêng ở mục dưới được thay thế bởi hướng này, không dùng làm game chính.
- Lưu prototype trong `src/prototype/` và bản HTML trước chuyển đổi để có thể truy lại. Giữ mã runtime gốc; chỉ bổ sung cầu đọc trạng thái phục vụ giao diện/kiểm thử, không sửa thuật toán game.
- File bị thiếu trong bản chụp được khôi phục từ `https://elysium.thebenezer.com/assets/`: icon tắt tiếng, model Halloween và 7 file âm thanh. Không sửa bản tham chiếu gốc.
- Thay đổi giao diện dùng khung trắng/mực đen, hình lục giác, chữ đậm và màu Long Hoang; các binding ID/class, thông số và luồng game gốc được giữ.
- Thêm `public/lut/png/strong-amber.png` từ website gốc sau khi kiểm thử phát hiện LUT Halloween bị thiếu. Tổng cộng phục hồi 10 file; không thay bằng âm thanh/model/LUT tự chế.
- `src/elysium/{main.js,longhoang.css,localize.js,surface-style.js}`: bootstrap nguyên runtime, Việt hóa text node, skin UI và band màu/halftone bề mặt. Vật liệu nước/cỏ/trời được loại trừ; callback shader và cache key riêng của từng vật liệu gốc được bảo toàn.
- `vite.config.js`: chèn module game vào HTML theo defer trước DOMContentLoaded, giữ thời điểm binding N/đóng/kéo Nature gốc. Không sửa thuật toán hoặc phát sự kiện DOMContentLoaded giả.
- `public/assets/2bfa3222.js`: giữ nguyên prefix byte mã game và chỉ thêm export lấy trạng thái; engine `c1547572.js` và các tài nguyên có sẵn giữ nguyên. CSS layout gốc chỉ bỏ import font từ xa, dùng font local của skin.
- Di chuyển code cũ cùng model thử vào `src/prototype/`; cập nhật đường dẫn test archive. Entry chính không import prototype. Không xóa dữ liệu lưu cũ của người dùng.
- `README.md`, `AGENTS.md`, mô tả `package.json` và `docs/elysium-runtime-2026-11-08/`: ghi hướng triển khai hiện hành, nguồn, manifest hash, ảnh, giới hạn và kết quả so sánh.
- `tests/elysium-runtime.test.js`: bảo toàn byte runtime, tài nguyên phục hồi, DOM/entry và cache key/callback shader. `npm test` pass 7/7, trong đó 4 test cho runtime/skin hiện hành và 3 test archive.
- So sánh browser với bản gốc: physics/camera, hash shader nước/cỏ/trời, thời lượng animation và shadow flags trùng; delta góc kéo chuột sai khác khoảng 1e-14 rad; trạng thái/animation bơi cùng `swim`; input waveAmp=3.3 cập nhật đúng uniform ở cả hai.
- Bản production pass: boot, N/đóng Nature/slider nước, camera 1–3, hai mode điều khiển, thời gian trời, hướng nắng theo giờ, logo đổi mùa và model/LUT Halloween. Không ghi nhận console/page error hoặc HTTP lỗi trong luồng desktop đã thử. Mobile emulation 390×844 boot với PointerNav/FOV 85, không có page error.
- Build lại `dist/` bằng runtime mới để `Mở game.command` chạy đúng bản hiện hành. Các báo cáo audit/prototype cũ giữ lại làm lịch sử, chưa chấm điểm audit mới hoặc khẳng định đã thử mọi tuyến đường/thiết bị.
- Sau lần build cuối với cache key shader được bảo toàn, mở lại production qua `serve.mjs`: scene/render/nhân vật/nước/cỏ tải được, không có console error hoặc request thất bại; ghi `final-smoke.json`. Kiểm tra hash các file trong chính `dist/` xác nhận vẫn khớp manifest runtime gốc.

## 2026-11-08 — Thử model Elysium riêng (đã được thay bằng runtime nguyên bản)

- Người dùng yêu cầu giữ nhân vật giống Elysium, thay cho người thám hiểm tự dựng ở đợt trước. Giữ nguyên cỏ mới.
- Đối chiếu bundle Elysium local: model `dbdc14d7.fbx` (mesh Boy), màu `#e6be8a`, sáu animation idle/walk/run/jump/fall/swim.
- Dùng model và animation có sẵn trong bản tham chiếu người dùng cung cấp; cập nhật mô tả nguồn trong README để không còn khẳng định mọi model đều tự dựng.
- Hướng thử này không phải bản chạy cuối: người dùng sau đó yêu cầu giữ toàn bộ hoạt động Elysium. Code thử được lưu trong `src/prototype/`; xem mục chuyển runtime ở trên cho kết quả cuối.

## 2026-11-08 — Cỏ mới và nhân vật con người

- Yêu cầu: sửa cỏ và nhân vật; người dùng xác nhận nhân vật phải là con người, không phải robot.
- Hướng thực hiện: người thám hiểm có tóc, mặt, trang phục, ba lô và animation tay/chân; cỏ lá cong phủ dày quanh người chơi, có gió và dấu rạp giữ rồi phục hồi.
- `src/game/player.js`: thay model robot bằng người thám hiểm có tóc, mặt, tay/chân, áo khoác, ba lô và giày; gộp hình học tĩnh theo từng chi, giữ animation và toàn bộ thông số vật lý cũ.
- `src/world/grass.js` (mới): lá cong 5 đỉnh, instancing theo 49 ô 8×8 quanh người chơi, frustum culling, mask tránh cây/đá, màu nắng/tán cây, gió và texture vệt giữ 5s/phục hồi 1.5s. Không đóng dấu khi nhảy/bơi, không nối dấu xuyên bản đồ khi teleport.
- `src/world/vegetation.js`: nối GrassField vào thế giới; các cây, đá, collider và địa điểm sức mạnh được giữ nguyên.
- `src/main.js`: gọi cập nhật cỏ mỗi frame, mật độ 100%/80%/40% theo quality, cập nhật chữ màn tải; thêm vegetation vào đối tượng debug sẵn có để kiểm tra.
- `src/world/nature.js`: bảng màu mặc định xanh sâu hơn; vẫn tôn trọng màu đã được lưu. Không đổi schema save.
- `src/render/post.js`: dùng alpha của target làm mask nét mực để cỏ ghi depth đúng nhưng không bị kẻ viền đen từng lá; đầu ra cuối vẫn opaque.
- `src/game/camera.js`: hạ pitch mặc định 0.92 → 0.6 rad và khoảng cách 14 → 11.5 để đọc dáng người/cỏ; đồng bộ intro và đổi góc nhìn.
- `index.html`: thay avatar robot trong tutorial bằng người; không đổi bố cục hoặc điều khiển.
- `tests/grass.test.js` (mới), script `npm test` trong `package.json`: 3 bài kiểm tra thời gian vệt, teleport/trên không và tái dùng ô/mật độ. Không thêm dependency; lockfile không đổi.
- `README.md`, `docs/grass-human-2026-11-08/CHANGES.md`, ảnh và `verification.json`: mô tả thay đổi, ảnh trước/sau và giới hạn kiểm thử. Giữ nguyên báo cáo audit trước sửa.
- Build lại `dist/` cho launcher mở game dùng được ngay với model/cỏ mới.
- Kết quả: 3/3 test Node pass; build production pass. Chrome desktop và mobile emulation 390×844 không có lỗi console trong luồng đã thử. Đi/chạy/nhảy/bơi, ba quality presets, first/third person, nhặt 5 sức mạnh và giữ sau reload, Halloween đều pass.
- Mở trực tiếp bản production bằng `serve.mjs` và kiểm tra lại: có `human-head`, 49 ô cỏ, góc camera mới và không có console error. Ảnh `08-production.png`, kết quả ghi vào `verification.json`.
- Sample desktop quality Optimal: median RAF 16.7ms, p95 16.7ms trong mẫu 90 frame. Đây là kết quả trên máy kiểm thử, không phải cam kết FPS trên điện thoại thật.
- Giới hạn: chưa kiểm điện thoại thật, mọi tuyến đường/vật thể hoặc mọi miền giá trị slider; bóng tán cây trên cỏ là mask gần đúng. Các lỗi khác trong audit chưa nằm trong phạm vi sửa lần này.

## 2026-11-08 — Audit theo Long Hoang và Elysium

- Phạm vi: audit kỹ thuật, so sánh hình ảnh/cỏ với bản chụp Long Hoang và đối chiếu chức năng với bản chụp Elysium ngày 2026-11-07 có sẵn trong workspace.
- Thêm `CHANGELOG.md` để theo dõi thay đổi theo yêu cầu người dùng.
- Thêm `AGENTS.md` để giữ quy tắc cập nhật nhật ký cho những lần làm việc sau.
- Thêm `docs/audit-2026-11-08/REPORT.md`: điểm kỹ thuật, so sánh style/cỏ, ma trận chức năng, lỗi có vị trí code, cách tái hiện và thứ tự xử lý.
- Thêm bằng chứng ảnh trong `docs/audit-2026-11-08/` và `test-results.json` chứa kết quả kiểm thử; ảnh camera thấp được tạo bằng runtime debug, không sửa camera trong source.
- Cập nhật đầu `README.md` với liên kết báo cáo và phân biệt lời mô tả tính năng với kết quả đã kiểm thử.
- Cài dependencies bằng `npm ci` để kiểm tra; giữ nguyên `package.json`, lockfile, source game và bản `dist/` có sẵn. Build thử xuất ra `/tmp/elysium-audit-build`.
- Không sửa gameplay, shader, CSS hoặc nâng dependency trong đợt audit này.
- Kiểm tra ban đầu: build thành công; `npm audit` báo 2 package có cảnh báo (Vite: high; esbuild: moderate), cần đánh giá theo phạm vi dev server.
- Kiểm tra hoàn tất: Chrome desktop/mobile emulation, axe snapshot, input blur/touchcancel, 5 orb qua debug, reload giữ sức mạnh, màu Nature + thông số nước giữ sau Save/reload, camera và Halloween. JS build thử có SHA-256 trùng JS của `dist/` hiện có.
- Báo cáo kết thúc ở 11/20 điểm kỹ thuật, 13 phát hiện (5 P1, 8 P2). Kiểm tra cuối bổ sung ảnh màn tải 320×568 bị câu đố đè nút không âm thanh và phép kéo bảng ra ngoài viewport; kết quả raw được bổ sung cùng đợt.
- Giới hạn: chưa xác nhận đường đi tự nhiên tới đủ 5 orb, mọi va chạm/vùng bơi, mọi slider ở mọi giá trị, âm thanh nghe thực tế hoặc thiết bị di động thật. Không khẳng định tương đương 100% Elysium.
- Không commit hoặc thay đổi các file ngoài phạm vi project. Công cụ kiểm thử tạm và output build thử nằm trong `/tmp/`.
