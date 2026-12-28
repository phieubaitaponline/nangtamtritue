# Tiến độ câu Nâng cao (nhánh nang-cao)
Cập nhật 28/12/2026. Đang làm tiếp. Mỗi phiếu 4 câu, giữ 40 phút.

| Bộ | Đã soạn |
|---|---|
| Toán 5 | 74/74 |
| Toán 4 | 73/73 |
| Tiếng Việt 4 | 62/62 |
| Tiếng Việt 3 | 62/62 |

Tiếng Việt 4 đã soạn đủ, giải độc lập khớp 248/248. Tiếng Việt 3 đã soạn đủ, giải độc lập khớp 248/248, đã sửa câu chữ. Còn lại: ghép vào phiếu và thử hiển thị.

## Lưu ý khi ghép Tiếng Việt 4
- Câu có "tho": true hỏi về ĐOẠN VĂN tư liệu (tu_lieu) của phiếu, nằm ở các câu thuộc skill doc-doan, KHÔNG nằm ở câu 1. Khi ghép phải lấy tu_lieu của câu đầu tiên có trường này.
- Mới kiểm bằng khuôn (đủ 4 câu, skill có trong phiếu, không trùng câu cũ, một chỗ trống mỗi dòng, gợi ý không chứa nguyên đáp án). Chưa giải độc lập, chưa thử hiển thị trong phiếu.

## Cách chạy lại (trên máy của thầy)
Công cụ: D:\QuanLy_BaiTap_Scorm\TrungTam_NangTamTriTue\NangCao_CongCu\
- cu4.json, cu3.json: câu cũ và đoạn tư liệu đã rút từ 62 + 62 phiếu. Xem: python -X utf8 xem.py 4 16 31
- Soạn theo mẫu v4_01.py bằng khuôn ktv.py (viết đáp án đúng trước, khuôn tự trộn vị trí). Sửa biến G trong ktv.py thành thư mục làm việc có tv/ (cu4.json, cu3.json) và nc/ (bản sao nhánh này) rồi chạy tệp soạn, kết quả vào soan/tiengviet4/.
- KHÔNG chạy lại t5_*.py: Toán 5 trên nhánh đã được sửa sau khi soạn.
