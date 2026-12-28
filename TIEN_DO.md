# Tiến độ thu lời đọc tiền tiểu học (nhánh tth-am)
Cập nhật 28/12/2026. ĐANG THU tiếp trên Vimix.

## Đã xong
- Có 1131/1137 tệp trong `am/` (gồm đủ 65 lời chào và 75 câu mẫu `loi_doc_1.json`).
- `loi_doc_2.json`: đang thu tiếp, đã xong đến cụm `bk_v02`.

## Chưa đẩy, phải thu lại (đọc sai thanh hoặc cắt hỏng)
bả a_4ad89d4554, ợ a_a8b9f11f58, bi a_aab9b7bd17, ị a_5612b46b00, gấu a_244c6be766, ự a_471bfabdea, ẻ a_cee5551686, rổ, rủ, ỵ, gu, ki, un, bạn bè, con tôm

## Đã đẩy nhưng nên nghe lại
ưi a_eca8a8ec3c, ơi a_6f1ee200d4 (máy đo nghi sai thanh); á a_2b9cc8d86a, í a_265a0ae38f (rất ngắn, 0,23 giây).
Việc kiểm chỉ đo bằng máy (thanh điệu, độ dài), chưa có người nghe.

## Làm tiếp
- Còn 67 cụm, bắt đầu từ `bk_013`, rồi `bd_b027`, `bk_014`, … đến `bk_050` (721 mã).
- Sau đó làm một cụm thu lại 7 tiếng trên cùng ưi, ơi, á, í; mỗi tiếng đọc 3 lần trong cụm, `cat.py` tự chọn bản tốt nhất.

## Cách chạy lại (trên máy của thầy)
Công cụ: `D:\QuanLy_BaiTap_Scorm\QuanLy_BaiTap_TienTieuHoc\07_Cong_cu_thu_giong\`. Tạo thư mục làm việc có `tth/` (bản sao nhánh này) và `tth_am/` (chép công cụ vào) nằm cạnh nhau, đặt `PYTHONUTF8=1`.
1. Trong `tth_am`: `python nhan.py goc` (máy nhận, cổng 8796, để chạy nền).
2. Mở trang Text to Speech của Vimix đã đăng nhập, chạy nội dung `ham_vimix.js`. Lệnh tự lấy `jobs_tiep.json` và thu lần lượt. Dừng sau cụm đang chạy: `__tb.dung=true`. Chạy lại lần sau thì bỏ các cụm đã có khỏi `jobs_tiep.json`.
3. Khoảng 200 câu một lần: `python cat.py jobs_tiep.json`, `python ktra.py`, `python xuat.py`; chuyển mã báo SAI ra `giu/` rồi mới commit, đẩy.
- Giọng Chi, tốc độ 0,8, mp3 mono 48 kbps. Không xoá Lịch sử Vimix, không mua thêm credit.
