# Hướng dẫn làm việc với project

- Mỗi lần thay đổi file trong project, cập nhật `CHANGELOG.md` trong cùng đợt làm việc. Ghi file đã đổi, nội dung, lý do và kết quả kiểm tra; phân biệt audit với sửa chức năng.
- Yêu cầu đối chiếu của người dùng: phong cách và cỏ theo Long Hoang; chức năng theo Elysium. Hai bản chụp tham chiếu ngày 2026-11-07 nằm ở thư mục cha.
- Không dùng khẳng định trong `README.md` làm bằng chứng chức năng đã hoạt động; xác minh bằng code và chạy thử. Ghi rõ phần chưa kiểm chứng.
- Làm rõ mới nhất của người dùng: giữ nguyên runtime/hoạt động Elysium, chỉ đổi phong cách hiển thị Long Hoang. Không thay camera, vật lý, nước, bơi, cỏ hoặc animation bằng hệ tự viết. `src/prototype/` là bản thử cũ, không phải entry game chính.
- Bổ sung sau đó: được chỉnh riêng hình học/shader hiển thị của cỏ và bảng màu cảnh theo Long Hoang cho tươi hơn. Giữ instancing/LOD/phân bố gốc và các chức năng Elysium; không thay bằng hệ cỏ/game của prototype.
- Yêu cầu mới: bỏ hai vạch của Nature khi đóng; tô trang phục cho Boy gốc, đồng bộ màu đất/cây và thêm cá bơi dưới nước. Giữ mesh/skeleton/animation/collider nhân vật; cá là lớp sinh vật trang trí dùng engine gốc, không thay shader nước hay chức năng bơi.
- Điều chỉnh tiếp: đất xanh/ochre theo mask phân bố gốc, cây cùng tông cỏ; cá xuôi dòng/né bờ, không chạy vòng tròn; Boy mặc quần đùi, áo/quần có vân vải và lay ở shader theo gió/đi/chạy. Không đổi bind pose/skin weights/collider hoặc vật lý người/nước.
- Sửa trang phục sau ảnh phản hồi: áo/quần là các shell skinned riêng cùng skeleton Boy, mép cắt liên tục trong bind pose, thay cho sơn theo xương. Giữ mesh người/skin weights gốc, thêm trang phục; không thay nhân vật. Nhân vật/trang phục không có chấm halftone lớn.
