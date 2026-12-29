# Tiến độ thu lời đọc tiền tiểu học (nhánh tth-am)
Cập nhật 28/12/2026. ĐÃ THU ĐỦ 1137/1137; các tiếng nên nghe thử ghi bên dưới.

## Đã xong
- Có 1137/1137 tệp trong `am/` (gồm đủ 65 lời chào và 75 câu mẫu `loi_doc_1.json`).
- `loi_doc_2.json`: đã thu HẾT, cụm cuối `bk_v02`.

## Cắt lại 28/12
Khoảng 540 tệp tiếng, từ rời đã đẩy trước 10:50 ngày 28/12 được cắt lại vì có tệp mất chữ đầu hoặc mất phần đầu âm s, x, h (ví dụ "cái nón", "cơn mưa", "thùng rác", "cái xẻng"). Ai đã lấy tệp cũ thì phải chép lại toàn bộ thư mục `am/`.

## Nên nghe thử (chỉ kiểm bằng máy đo, chưa có người nghe)
- Máy đo còn nghi: rổ, un, ắt, ất, ắp, oách.
- Rất ngắn (dưới 0,25 giây trước khi làm chậm): á, í, cúc, uất, oác, oắt.
- Từng sai rồi thu lại, máy đo đã đạt: ưi, ơi, bả, ợ, bi, ị, gấu, ự, ẻ, rủ, ỵ, gu, ki, ươi, oang, oanh, oong.

## Cách chạy lại (trên máy của thầy)
Công cụ: `D:\QuanLy_BaiTap_Scorm\QuanLy_BaiTap_TienTieuHoc\07_Cong_cu_thu_giong\`. Tạo thư mục làm việc có `tth/` (bản sao nhánh này) và `tth_am/` (chép công cụ vào) nằm cạnh nhau, đặt `PYTHONUTF8=1`.
1. Trong `tth_am`: `python nhan.py goc` (máy nhận, cổng 8796, để chạy nền).
2. Mở trang Text to Speech của Vimix đã đăng nhập, chạy nội dung `ham_vimix.js`. Lệnh tự lấy `jobs_tiep.json` và thu lần lượt. Dừng sau cụm đang chạy: `__tb.dung=true`. Chạy lại lần sau thì bỏ các cụm đã có khỏi `jobs_tiep.json`.
3. Khoảng 200 câu một lần: `python cat.py jobs_tiep.json`, `python ktra.py`, `python xuat.py`; chuyển mã báo SAI ra `giu/` rồi mới commit, đẩy.
- Giọng Chi, tốc độ 0,8, mp3 mono 48 kbps. Không xoá Lịch sử Vimix, không mua thêm credit.

## Bộ "Bé tập đọc" (loi_doc_3.json) – 29/12/2026
- ĐÃ THU ĐỦ 585/585, cùng giọng và cách cắt. 11 tiếng nghi sai thanh đã thu lại; máy đo còn nghi 2 tiếng, nên nghe thử: ghê, vỉa.
