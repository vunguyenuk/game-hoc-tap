# Sửa trang phục — 2026-11-08

Ảnh người dùng cho thấy áo/quần bị chia mảng ở vai, thân và ống quần khi chạy. Cách tô vertex color theo xương có ảnh hưởng lớn nhất không tạo được đường cắt trang phục liền mạch; vải còn có thể co vào thân và lớp chấm màn hình làm khó đọc chất liệu.

## Thay đổi

- `clothing-geometry.js`: tạo hai lớp trang phục từ bề mặt Boy ở bind pose. Cắt tam giác tại cổ, tay, gấu áo, cạp và ống quần, nội suy normals/UV và hợp nhất tối đa bốn skin influence rồi chuẩn hóa. Có dải mép với bề dày. Không sửa position/skin weights của mesh Boy nguồn.
- `character-style.js`: thân người dùng màu da dưới áo/quần; tạo `lyo-shirt` và `lyo-shorts` là SkinnedMesh của chính engine Elysium, dùng chung skeleton và bind matrix với Boy. Hai lớp theo parent nên chế độ first person ẩn cả người và trang phục. Giữ animation, collider và vật lý gốc; thêm cast/receive shadow cho trang phục.
- Áo xanh ngọc, quần đùi xanh đậm; vân dệt nhỏ và viền tối nhẹ. Flutter tập trung ở mép, chỉ đẩy ra ngoài lớp da để giảm hiện tượng lộ thân. Giữ callback fog gốc và đồng hồ nước cho thời gian vải.
- `surface-style.js`: loại nhân vật/trang phục khỏi halftone chấm lớn; các vật liệu cảnh giữ như trước.
- Cập nhật test, README, AGENTS, CHANGELOG và build `dist/`. Không đổi bundle/engine/asset gốc hoặc bridge.

## Kiểm tra

- Node: 14/14 pass, gồm 11 kiểm tra hiện hành và 3 prototype lưu trữ. Test shell kiểm nguồn không đổi, thuộc tính hữu hạn, trọng số chuẩn hóa và mép cắt có bề dày.
- Browser production: kiểm hai lớp trang phục cùng skeleton 25 xương/bind matrix, bone index và skin weights hợp lệ; không nhân đôi sau các lần cập nhật trình bày.
- Tổng 10 kiểm tra production đạt, không console/page error hoặc HTTP lỗi ở luồng desktop đã thử. Mobile emulation 390×844 render đủ hai lớp, không lỗi shader/page. Shell áo có 7.269 vertex, quần 9.762; sai số tổng skin weights tối đa khoảng 4.47e-8.
- Đối chiếu physics, hash shader nước và thời lượng clip với baseline Elysium. Body cast/receive shadow giữ nguyên; trang phục bổ sung bóng riêng.
- Chạy đối diện/ngang, nhảy, bơi và first/third person; kiểm shader vải và lỗi console/network. Kết quả chi tiết tại [production-results.json](production-results.json).
- [verification-summary.json](verification-summary.json) xác nhận build và hash trực tiếp trong `dist/`: 58 tài nguyên gốc cùng bridge khớp manifest, bundle có trang phục v3. Lần chụp cận cảnh production cuối không có console error/request thất bại.
- Ảnh chẩn đoán 04–06 và 08–12 tạm ẩn cỏ/tutorial hoặc zoom camera trong context kiểm thử để nhìn rõ quần áo. Đây không phải thay đổi mật độ cỏ, camera hoặc UI trong game. Ảnh 03/07 và mobile giữ cảnh game.

## Ảnh

[Cận cảnh](14-clothes-detail.png) · [Game thực tế](07-production-game.png) · [Đứng](08-idle-inspection.png) · [Chạy đối diện](09-run-front.png) · [Chạy ngang](10-run-side.png) · [Nhảy](11-jump-inspection.png) · [Bơi](12-swim-inspection.png) · [Mobile](13-mobile.png).

## Giới hạn

Trang phục dùng cùng skinning của model gốc và hiệu ứng lay shader nhẹ, chưa phải hệ vải vật lý với va chạm riêng. Kiểm tra một số pha chuyển động đại diện, không khẳng định mọi tư thế không có giao nhau; chưa thử thiết bị di động thật.
