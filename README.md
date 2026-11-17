# DSC Tài Chính Số

Bản mẫu của **DSC Tài Chính Số** (taichinhso.dsc.com.vn): nền tảng đào tạo tài chính thực chiến của Chứng khoán DSC. Học theo mục tiêu (lộ trình), theo nghề (bản đồ nghề), qua khoá học miễn phí và trả phí, có Trainer live mỗi tuần. Bài học có quiz, bài thi cuối khoá, chứng nhận, thuật ngữ và phân quyền 3 tầng (Khách / Đã mở tài khoản / Đã eKYC).

Phân vai với www.dsc.com.vn: taichinhso dạy **khái niệm, kỹ năng, nghề**; dsc.com.vn giữ **kiến thức ứng dụng vào đầu tư** và báo cáo phân tích. Mỗi từ khoá chỉ thuộc một URL (xem `content/keyword-map.csv`).

Website tĩnh, tự build và deploy lên GitHub Pages mỗi lần đẩy code lên nhánh `main`.

## Cấu trúc

```
content/
  site.yaml              # tên site, định vị, bảng quyền lợi, link mở tài khoản / Thực tập số
  chu-de.yaml            # chủ đề và nhóm bài → URL bài học /<chu-de>/<nhom>/<bai>/
  modules.yaml           # khoá học miễn phí và trả phí (topic, topics, price…)
  lo-trinh.yaml          # lộ trình học: các chặng, mỗi chặng gồm bài / khoá / bài thi / live
  nghe-nghiep.yaml       # bản đồ nghề: thang cấp bậc, ma trận kỹ năng, lộ trình chính
  truc-tiep.yaml         # Trainer và lịch live
  keyword-map.csv        # keyword map chung với www.dsc.com.vn
  glossary.yaml          # thuật ngữ
  khoa-hoc/<khoa-hoc>/   # mỗi bài học là 1 file .md
  bai-thi/<khoa-hoc>.yaml
templates/               # giao diện (Jinja)
static/                  # CSS, JS, ảnh
build.py                 # tạo website vào thư mục dist/
```

## Thêm bài viết mới

Tạo file `content/khoa-hoc/<slug-khoa-hoc>/<số>-<tên>.md`:

```markdown
---
title: Tên bài viết
slug: ten-bai-viet
group: chi-tieu-kinh-te   # nhóm trong chủ đề của khoá (chu-de.yaml) → URL /<chu-de>/<group>/<slug>/
keyword: từ khoá chính    # mỗi từ khoá chỉ 1 URL; build báo lỗi nếu trùng
order: 13            # thứ tự trong khoá
minutes: 8           # thời gian đọc
tier: free           # free | acct (cần mở tài khoản) | ekyc
updated: 2026-10-12
description: Mô tả ngắn cho Google.
takeaways:
  - Ý chính 1
  - Ý chính 2
quiz:
  - q: Câu hỏi?
    options: ["Đáp án A", "Đáp án B", "Đáp án C"]   # luôn đặt trong ngoặc kép
    answer: 1                                        # vị trí đáp án đúng, bắt đầu từ 0
    explain: Giải thích hiện khi trả lời đúng.
---

Nội dung bài viết bằng Markdown. Mỗi tiêu đề `##` tự vào Mục lục.

Gắn thuật ngữ: [[NIM]] hoặc [[chữ hiển thị|Tên thuật ngữ]] (thuật ngữ phải có trong glossary.yaml).
```

Component tương tác chèn bằng một dòng HTML trong bài:

| Component | Mã chèn |
|---|---|
| Sơ đồ truyền dẫn lãi suất | `<div data-component="chain"></div>` |
| Thanh kéo mô phỏng lãi suất | `<div data-component="rate-sim" data-debt="4000" data-rate="10" data-ebt="800"></div>` |
| Bài tập phân loại ngành | `<div data-component="sector-sort"></div>` |
| Biểu đồ dữ liệu (khoá eKYC) | `<div data-component="live-rate"></div>` |

## Huy hiệu và điểm

Huy hiệu khai báo trong `content/badges.yaml` (tên, mô tả, điều kiện `rule`, điểm, màu và ký hiệu `art`). Khi build, mỗi huy hiệu được tạo hình SVG, ảnh chia sẻ 1200×630 và trang `/huy-hieu/<id>/` có nút chia sẻ Facebook, LinkedIn.

- Điểm: 10 điểm mỗi bài viết hoàn thành, +5 nếu đúng hết quiz ngay lần đầu, cộng điểm của từng huy hiệu.
- Khách vẫn đạt huy hiệu nhưng ở dạng "đang chờ"; đăng nhập để nhận và lưu tiến độ.
- Điều kiện hỗ trợ: `articles`, `module`, `quiz_first`, `exam_perfect`, `streak`, `terms`, `explore`, `night_owl` (xem chú thích đầu file badges.yaml).
- Chỉ thưởng cho việc học, không gắn với hành vi giao dịch.

Thêm khoá học mới: thêm mục vào `modules.yaml` và tạo thư mục `content/khoa-hoc/<slug>/`. Khoá miễn phí chưa có thư mục sẽ hiển thị "Sắp ra mắt". Khoá trả phí (`price` > 0) có trang giới thiệu tạo từ YAML; bài học riêng của khoá trả phí tự gắn `noindex`.

## Lộ trình, nghề nghiệp, chủ đề

- **Lộ trình** (`lo-trinh.yaml`) trả lời "học gì, theo thứ tự nào". Mỗi chặng liệt kê `{lesson: khoa/bai}`, `{course: khoa}`, `{exam: khoa}`, `{live: trainer, text}` hoặc `{text, url}`. Tiến độ lộ trình tính từ bài đã hoàn thành; bài học hiện thanh "Lộ trình · Chặng · Bài x/n".
- **Bản đồ nghề** (`nghe-nghiep.yaml`) đứng trên lộ trình: mỗi nghề có thang cấp bậc, ma trận kỹ năng × cấp bậc (mỗi kỹ năng trỏ tới nơi học), 1 lộ trình chính và các lộ trình bổ trợ. Không tự điền thu nhập khi chưa có số liệu kèm nguồn.
- **Chủ đề** (`chu-de.yaml`) sinh hub `/<chu-de>/` và trang nhóm `/<chu-de>/<nhom>/`. Một khoá thuộc nhiều chủ đề qua `topics`. Hub chưa có bài học được gắn `noindex`.
- Build cảnh báo khi từ khoá của bài trùng với URL trên host khác trong `keyword-map.csv`.

## Chạy thử trên máy

```bash
pip install -r requirements.txt
python build.py
cd dist && python -m http.server 8000   # rồi build lại với BASE_PATH="" để xem tại http://localhost:8000
```

Build cho tên miền thật: `BASE_PATH="" SITE_URL="https://taichinhso.dsc.com.vn" python build.py`.

## Lưu ý về bản demo

GitHub Pages chỉ chạy web tĩnh, nên:

- **Đăng nhập và phân quyền được giả lập.** Nút "Demo" góc phải dưới cho phép đổi vai trò. Nội dung bài khoá vẫn nằm trong HTML; bản chính thức cần server kiểm tra quyền (SSO tài khoản giao dịch DSC) trước khi trả nội dung.
- **Tiến độ, kết quả quiz, chứng chỉ lưu trong trình duyệt** (localStorage), không đồng bộ giữa thiết bị.
- Mã QR, link mở tài khoản (`open_account_url` trong `site.yaml`) và biểu đồ dữ liệu đang là bản minh hoạ.

Nội dung DSC Tài Chính Số chỉ nhằm mục đích giáo dục, không phải khuyến nghị đầu tư.
