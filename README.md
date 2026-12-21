# DSC Tài Chính Số

Bản mẫu của **DSC Tài Chính Số** (taichinhso.dsc.com.vn): nền tảng đào tạo kinh tế tài chính của Chứng khoán DSC cho người bắt đầu từ con số 0 (nhà đầu tư F0, học sinh, sinh viên, người đi làm). Lộ trình là xương sống: nền tảng kinh tế tài chính, đầu tư và nghề tài chính (chặng cuối là Thực tập số). Người mới làm khảo sát 4 câu để nhận lộ trình phù hợp. Bài học có quiz, bài thi cuối khoá, chứng nhận, thuật ngữ và phân quyền 3 tầng (Khách / Đã mở tài khoản / Đã eKYC).

Phân vai với www.dsc.com.vn: taichinhso dạy **khái niệm, kỹ năng, nghề**; dsc.com.vn giữ **kiến thức ứng dụng vào đầu tư** và báo cáo phân tích. Mỗi từ khoá chỉ thuộc một URL (xem `content/keyword-map.csv`).

Website tĩnh, tự build và deploy lên GitHub Pages mỗi lần đẩy code lên nhánh `main`.

## Cấu trúc

```
content/
  site.yaml              # tên site, định vị, bảng quyền lợi, link mở tài khoản / Thực tập số
  kien-thuc.yaml         # Huấn luyện miễn phí: Chủ đề (sections) → Chuyên đề (categories) → Bài viết, URL /<chuyen-de>/<nhom>/<bai>/
  modules.yaml           # khoá học trả phí (price, related: danh mục nên đọc trước)
  lo-trinh.yaml          # lộ trình học (3 nhóm), mỗi chặng có 2 hộp kỹ năng: bài / khoá / live / DSC Demo / Forum / bài thi
  khao-sat.yaml          # khảo sát "Tìm lộ trình cho bạn": câu hỏi và luật gợi ý
  nhiem-vu.yaml          # nhiệm vụ hôm nay, điểm danh
  qua-tang.yaml          # quà đổi bằng Điểm DSC
  truc-tiep.yaml         # Trainer và lịch live
  keyword-map.csv        # keyword map chung với www.dsc.com.vn
  glossary.yaml          # thuật ngữ
  kien-thuc/<danh-muc>/  # mỗi bài viết miễn phí là 1 file .md
  khoa-hoc/<khoa-hoc>/   # bài học riêng của khoá trả phí (nếu có)
  bai-thi/<khoa-hoc>.yaml
templates/               # giao diện (Jinja)
static/                  # CSS, JS, ảnh
build.py                 # tạo website vào thư mục dist/
```

## Thêm bài viết mới

Tạo file `content/kien-thuc/<slug-danh-muc>/<số>-<tên>.md`:

```markdown
---
title: Tên bài viết
slug: ten-bai-viet
group: chi-tieu-kinh-te   # nhóm trong danh mục (kien-thuc.yaml) → URL /<danh-muc>/<group>/<slug>/
keyword: từ khoá chính    # mỗi từ khoá chỉ 1 URL; build báo lỗi nếu trùng
order: 13            # thứ tự trong khoá
minutes: 8           # thời gian đọc
tier: free           # free | acct (cần mở tài khoản) | ekyc
updated: 2026-10-12
description: Mô tả ngắn cho Google.
takeaways:
  - Ý chính 1
  - Ý chính 2
scenario:            # (tuỳ chọn) thẻ tình huống mở bài
  who: Trưởng phòng
  ask: "Câu hỏi thực tế người học sẽ trả lời được sau bài"
  rows: [["Chỉ số", "Giá trị"]]
  note: Số liệu giả định để luyện tập.
exercises:           # (tuỳ chọn) bài tập tính toán, chấm tự động; +5 điểm mỗi bài giải đúng lần đầu
  - q: Đề bài?
    answer: 4.03     # đáp số (dùng dấu chấm thập phân)
    tol: 0.02        # sai số chấp nhận
    unit: "%"
    hint: Công thức gợi ý.
    solution: Lời giải hiện khi đúng hoặc sai 2 lần.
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
- Điều kiện hỗ trợ gồm hoàn thành bài/danh mục, quiz, bài thi, chuỗi ngày học, thuật ngữ, bài tập, đố vui, game và bài học mascot (xem chú thích đầu `badges.yaml`). Mỗi badge có đường dẫn tới nội dung cần học/chơi để mở; chỉ cộng điểm một lần.
- Badge bí mật giữ trang chia sẻ nhưng gắn `noindex` và không vào sitemap XML.
- Chỉ thưởng cho việc học, không gắn với hành vi giao dịch.

Thêm danh mục Kiến thức: thêm mục vào `kien-thuc.yaml` và tạo thư mục `content/kien-thuc/<slug>/`. Danh mục chưa có bài hiển thị "Đang biên soạn" và không vào sitemap. Thêm khoá trả phí: thêm mục vào `modules.yaml` (`price` > 0); trang giới thiệu `/khoa-hoc/<slug>/` tạo từ YAML, bài học riêng của khoá tự gắn `noindex`.

## Nhiệm vụ hôm nay, điểm danh, đổi quà, hệ sinh thái

- **Nhiệm vụ hôm nay** và **điểm danh 7 ngày** khai báo trong `content/nhiem-vu.yaml`. Khối nhiệm vụ hiện ở trang chủ và `/hoc-tap/`, làm mới lúc 00:00.
- **Điểm DSC** = điểm học (bài, quiz, huy hiệu) + thưởng nhiệm vụ/điểm danh − điểm đã đổi quà. Số dư hiện trên header khi đã đăng nhập.
- **Trò chơi** (`/tro-choi/`): cấu hình trong `content/tro-choi.yaml`, kịch bản từng game ở `content/tro-choi/`. Điểm ván chơi và danh hiệu dùng cho kỷ lục; Điểm DSC nhận tối đa một lần/game/ngày. Badge game thưởng một lần riêng. Bảng xếp hạng chung cần cấu hình Supabase; khi chưa cấu hình chỉ hiện kỷ lục cá nhân và gắn `noindex`.
- **Bảng cách kiếm điểm** tại Đổi quà và tài liệu `/y-tuong/` được build từ cấu hình nhiệm vụ, game, khảo sát, badge. Nhiệm vụ cần bấm nhận từng mục; đủ cả 5 nhiệm vụ thì mở hốc hạt, trước 00:00 theo giờ máy người học.
- **Đổi quà** (`/doi-qua/`) khai báo trong `content/qua-tang.yaml`. Quà hiện vật cần eKYC. Bản demo lưu quà đã đổi trên trình duyệt.
- **DSC Demo / DSC Forum**: link trong `site.yaml` (`demo_url`, `forum_url`). Cuối mỗi bài có khối dẫn sang hai sản phẩm. Gợi ý riêng cho từng bài đặt bằng `demo_task:` và `forum_task:` trong front matter. Mọi link có `data-eco="demo|forum"` đều được tính vào nhiệm vụ.
- **Sitemap**: sơ đồ điều hướng và flow thưởng/badge tại `/y-tuong/#sitemap` (nội bộ, `noindex`). XML tự sinh, loại URL trùng, trang chưa có nội dung, redirect, đăng nhập, trang cá nhân, nội bộ và badge bí mật.
- Kế hoạch và backlog: `docs/ke-hoach-trai-nghiem-hoc.md`.

## Lộ trình, khảo sát, chủ đề

- **Lộ trình** (`lo-trinh.yaml`) là xương sống của site, chia 3 nhóm (`group`): `nen-tang` (nền tảng kinh tế tài chính), `dau-tu`, `nghe` (nghề tài chính). Trang lộ trình vẽ thành bản đồ chặng: mỗi chặng có 2 hộp kỹ năng `left`/`right`, mỗi mục là `{lesson}`, `{course}`, `{exam}`, `{live, text}`, `{demo: "…"}`, `{forum: "…"}`, `{internship: "…"}` hoặc `{text, url}` (thêm `soon: true` nếu chưa có nội dung). Mỗi mục tự gắn nhãn: Bài free, Khoá trả phí, Live, DSC Demo, DSC Forum, Bài thi, Sắp có. Lộ trình nghề có thêm `job`, `ladder`, `certificate`; chặng cuối là Thực tập số (`/thuc-tap-so/`). Tiến độ tính từ bài đã hoàn thành; bài học hiện thanh "Lộ trình · Chặng · Bài x/n".
- **Khảo sát "Tìm lộ trình cho bạn"** (`khao-sat.yaml`): 4 câu hỏi, luật gợi ý xét từ trên xuống. Hiện ở hero trang chủ, trang `/tim-lo-trinh/`, đầu trang Lộ trình và cuối bài viết chưa thuộc lộ trình nào. Thành viên nhận +20 Điểm DSC một lần; kết quả dùng cho "Tiếp tục học" trên trang chủ.
- **Link cũ** (`/nghe-nghiep/…`, các lộ trình đổi tên) tự chuyển sang trang mới: danh sách `REDIRECTS` trong `build.py`.
- **Kiến thức** (`kien-thuc.yaml`): trang `/kien-thuc/` liệt kê danh mục theo nhóm; mỗi danh mục có trang `/<slug>/` (bài viết, tiến độ, huy hiệu, bài thi `/<slug>/bai-thi/`) và trang nhóm `/<slug>/<nhom>/`. Trong lộ trình: `{category: slug}` trỏ tới danh mục miễn phí, `{course: slug}` trỏ tới khoá trả phí. Link cũ `/khoa-hoc/<danh-muc>/` tự chuyển sang `/<danh-muc>/`.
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
