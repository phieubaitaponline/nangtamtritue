# Soạn phần Nâng cao (4 câu/phiếu, giữ 40 phút)
- Mỗi phiếu 1 tệp `soan/<bộ>/<thư mục>.json`, ví dụ `soan/toan5/toan5-bai36.json` (không kèm đuôi ngẫu nhiên), là danh sách đúng 4 câu.
- Khoá mỗi câu: `type, skill, stem` (number-fill dùng `prompt` + `template`), `instruction, hint, feedback_full` + trường riêng của dạng. Xem cau_mau.py. `skill` phải là skill đã có trong phiếu.
- Dạng được dùng: number-fill (`template` có ___, `boxes`, `answer` chuỗi, số thập phân dấu phẩy, `inputmode:"decimal"`), mcq (`options:[{id:"A",text}]`, `answer:["B"]`), multi-select, truefalse-grid (`rows:[{text,answer}]`), dropdown (`lines`, `line_options`, `flow`, `dung`: chỉ số đúng), drag-fill (`sentences`, `cards`, `thutu`: chỉ số thẻ), odd-one-out (`sets:[{cards,reasons,odd,reason}]`).
- Đúng kiến thức bài đó (KNTT), không vượt lớp; khó hơn phần Vận dụng: nhiều bước, suy luận ngược, xếp hình, so sánh cách làm. Không chép nguyên câu BTHN, đổi số liệu và lời văn. Không trùng 18 câu cũ.
- Đáp án duy nhất; vị trí đáp án đúng rải đều; thẻ kéo thả không xếp sẵn. Gợi ý không lộ đáp án. feedback_full có phép tính từng bước, đơn vị.
- Tính lại đáp án Toán bằng chương trình riêng. Không ghi "Nhận biết/Vận dụng", không ghi nguồn BTHN.
