# Cỏ và nhân vật con người — 2026-11-08

Yêu cầu: cải thiện cỏ và nhân vật theo ngôn ngữ hình ảnh Long Hoang; người dùng xác nhận nhân vật phải là **con người**.

## Đã thay đổi

- Thay model robot bằng người thám hiểm có mặt, tai, mũi, mắt, tóc, áo khoác xanh, quần dài, giày và ba lô vải. Gộp hình học theo từng chi để giữ animation mà giảm số mesh so với ghép từng chi tiết riêng.
- Giữ điều khiển và logic đi/chạy/nhảy/bơi, lực nhảy, tốc độ, nhặt sức mạnh và schema save hiện có.
- Đổi avatar tutorial sang người, cập nhật chữ màn tải và mô tả camera.
- Cỏ dùng lá có thân giữa, nếp gấp và chóp nhọn; màu chuyển từ gốc tới ngọn, blend với màu nền, có màu tán cây và gió theo vị trí.
- Vẽ 49 ô cỏ quanh người chơi, mỗi ô 8×8; chỉ thay cột/hàng khi qua ranh giới ô. Tọa độ sinh ngẫu nhiên có seed nên trở lại cùng vị trí sẽ ra cùng thảm cỏ.
- Cỏ dùng frustum culling và thay mật độ theo preset: Extreme 100%, Optimal 80%, Performance 40%. Mỗi ô có tối đa 1.600 lá trước khi loại vùng không phù hợp.
- Vệt cỏ giữ 5 giây rồi phục hồi tuyến tính trong 1,5 giây tính theo đồng hồ game; không nối đường rạp xuyên bản đồ khi teleport và không đóng dấu khi nhân vật trên không/bơi.
- Cỏ ghi depth để che khuất đúng; alpha trong render target được dùng làm mask bỏ nét mực riêng trên cỏ. Pass hậu kỳ cuối luôn xuất alpha 1, không thay nền trang thành trong suốt.
- Góc camera mặc định hạ từ 0.92 xuống 0.6 rad, khoảng cách từ 14 xuống 11.5 để thấy rõ dáng người và chiều cao cỏ; vẫn kéo xoay, zoom và đổi góc thứ nhất/thứ ba được.
- Bảng màu cỏ/đất mặc định chuyển về xanh lá sâu hơn. Cấu hình màu đã được người dùng lưu vẫn được tôn trọng, không xóa hoặc di chuyển dữ liệu lưu.

Toàn bộ model và shader mới được dựng bằng code; không dùng lại model hoặc texture của trang tham chiếu. Cách tổ chức ô cỏ và vệt được viết mới từ mục tiêu thị giác đã audit.

## Ảnh kết quả

![Cỏ và người thám hiểm](02-grass-human.png)

![Khuôn mặt nhân vật](03-human-front.png)

Hai ảnh trên được chụp ở góc camera điều chỉnh trong browser debug để kiểm tra lá và khuôn mặt. Ảnh [01-default-camera.png](01-default-camera.png) thể hiện góc mặc định sau intro. [Bản trước khi sửa](../audit-2026-11-08/02-game-desktop.png) dùng robot và cỏ bụi tam giác.

## Kiểm tra

- `npm test`: 3 bài kiểm tra cho thời gian giữ/phục hồi vệt, không nối dấu khi teleport/không dập khi bay, tái dùng ô ổn định và đổi mật độ.
- Kiểm tra trình duyệt và thông số được ghi trong [verification.json](verification.json). Ảnh [05-final-game.png](05-final-game.png), [06-halloween.png](06-halloween.png), [07-mobile.png](07-mobile.png) phục vụ đối chiếu.
- Kiểm thử trình duyệt đã qua: đi/chạy/nhảy/bơi, 3 quality presets, first/third person, nhặt 5 sức mạnh qua debug và giữ sau reload, Halloween và khởi động ở mobile emulation 390×844. Không ghi nhận lỗi console ở các luồng đó. Median RAF của sample desktop Optimal là 16.7ms; không suy rộng sang thiết bị thật.
- Build production được cập nhật trong `dist/` để mở bằng `Mở game.command` thấy phiên bản mới.
- Đã chạy bản `dist/` qua chính `serve.mjs`: nhận model người, đủ 49 ô cỏ và không có lỗi console. [Ảnh production ở camera mặc định](08-production.png).

## Giới hạn

- Sắc độ dưới tán cây dùng mask gần đúng, không phải shadow map động của từng lá.
- Cỏ chi tiết được phủ trong vùng gần người chơi và hạ dần ở khoảng cách 19–26 đơn vị; không phủ mật độ cực đại toàn đảo.
- Vệt rạp là trạng thái tạm trong phiên chơi, không lưu qua reload.
- Mobile dùng emulation trong Chrome; chưa đo trên iPhone/Android thật. Các lỗi input blur/cancel, accessibility và UI 320px từ audit trước nằm ngoài đợt sửa cỏ/nhân vật này.
- Báo cáo audit cũ được giữ nguyên như bằng chứng trước khi sửa; chưa chấm lại điểm tổng thể hoặc khẳng định giống Long Hoang hoàn toàn.
