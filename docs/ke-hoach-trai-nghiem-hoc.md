# Kế hoạch trải nghiệm học: học từ DUA Edu (duaedu.net)

Cập nhật: 19/11/2026

**Tiến độ:** Bước 1 (1 → 1f) xong · Bước 2: 0/5 · Bước 3: 0/2 · Backlog: 14/17 (3 mục còn lại cần Design hoặc server)
Trang trình bày cho Design/Lead: `/y-tuong/` (link ở footer).

## DUA Edu giữ chân người học thế nào
Họ biến việc học thành **thói quen mỗi ngày**. Một ngày của người học đi theo vòng: vào site → điểm danh nhận thưởng → làm 4 nhiệm vụ nhỏ → tích "xu" → đổi quà → xem mình đứng thứ mấy → hôm sau quay lại.

Vòng mỗi ngày của Tài Chính Số: **vào site → điểm danh → đố vui 5 câu → học bài, làm nhiệm vụ → đổi quà.**

## Hành trình học trong hệ sinh thái DSC
```
HỌC (Tài Chính Số) → THỬ (DSC Demo) → HỎI & CHIA SẺ (DSC Forum) → ĐẦU TƯ THẬT (mở tài khoản DSC)
```
- DSC Demo: https://demo.hvsvn.com/ (đầu tư mô phỏng bằng tiền ảo)
- DSC Forum: https://forum.hvsvn.com/ (cộng đồng, hỏi chuyên gia)
- Đổi link khi có tên miền chính thức: `demo_url` và `forum_url` trong `content/site.yaml`.

**Nguyên tắc:**
- Chỉ có một loại điểm: **Điểm DSC**.
- Điểm chỉ thưởng cho **việc học**, không thưởng cho giao dịch thật.
- Quà hiện vật chỉ dành cho tài khoản **đã eKYC**.

---

## Bước 1: gamification cơ bản ✅
- [x] **Nhiệm vụ hôm nay:** học 1 bài, đúng 1 quiz, mở DSC Demo, ghé DSC Forum. Rương thưởng khi xong cả 4, đồng hồ đếm ngược tới 0h. *Trang chủ, Học tập của tôi · `content/nhiem-vu.yaml`*
- [x] **Điểm danh 7 ngày:** +5 → +40 điểm, bỏ một ngày thì quay về ngày 1. *Cùng khối nhiệm vụ · `checkin` trong `nhiem-vu.yaml`*
- [x] **Điểm DSC trên thanh đầu trang**, bấm vào là tới trang đổi quà. *Header khi đã đăng nhập*
- [x] **Trang Đổi quà:** quà số, ưu đãi khoá học, quà hiện vật (sticker, sổ tay, bình nước, gối ngủ văn phòng, áo DSC). *`/doi-qua/` · `content/qua-tang.yaml`*
- [x] **Khối "Học xong rồi? Thử ngay và hỏi thêm"** cuối mỗi bài. *`demo_task`, `forum_task` trong front matter (không có thì dùng câu mặc định)*
- [x] **Mục "Học trọn vẹn trong hệ sinh thái DSC"** (4 bước). *Trang chủ*
- [x] **Khối "Thực hành song song"** (DSC Demo, DSC Forum). *Trang lộ trình*
- [x] **Link DSC Demo, DSC Forum, Đổi quà.** *Footer*

## Bước 1b: cấu trúc site mới ✅
Sitemap đã duyệt: https://claude.ai/artifact/Dv7ygppGuxhU1V64Tb6L1a
- [x] Menu: Lộ trình · Khoá học · Kiến thức · Trực tiếp · nút "Tìm lộ trình cho bạn". Bỏ tab Nghề nghiệp, Thực tập số; không làm tab Sinh viên.
- [x] 8 lộ trình, 3 nhóm: Nền tảng kinh tế tài chính · Đầu tư · Nghề tài chính. Trang lộ trình dạng bản đồ chặng, mỗi mục có nhãn (Bài free, Khoá trả phí, Live, DSC Demo, Forum, Bài thi, Sắp có), có "Hành trình của bạn x/n chặng".
- [x] 3 nghề cũ thành 3 lộ trình nghề (nhà môi giới, chuyên viên phân tích, ngân hàng), có "Nghề này làm gì", thang cấp bậc; chặng cuối Thực tập số.
- [x] Khảo sát 4 câu "Tìm lộ trình cho bạn" (`/tim-lo-trinh/` và hero trang chủ).
- [x] Trang chủ hai trạng thái: khách mới (hero + khảo sát → lộ trình → học thử free) và người quay lại (khối "Tiếp tục học" ngay sau phần giới thiệu).
- [x] Trang Kiến thức (`/kien-thuc/`), trang Thực tập số (`/thuc-tap-so/`). Link cũ `/nghe-nghiep/…` tự chuyển hướng.

**Nội dung còn thiếu (đang gắn nhãn "Sắp có"):** toàn bộ lộ trình Tài chính cá nhân; "Môi giới làm gì một ngày", "Chuyên viên phân tích làm gì", "Ngân hàng kiếm tiền thế nào", ôn chứng chỉ hành nghề; các khoá free chưa có bài (Nhập môn chứng khoán, Phân tích cơ bản, Phân tích kỹ thuật, Quản trị rủi ro, Trái phiếu, Quỹ/ETF, Phái sinh). Bài thi cuối các lộ trình nghề đang tạm dùng bài thi Kinh tế vĩ mô.

## Bước 1c: Kiến thức và Khoá học tách riêng ✅
- [x] Khoá miễn phí cũ thành **danh mục Kiến thức** (`/kien-thuc/`, mỗi danh mục có trang `/<slug>/`), 4 nhóm: Kinh tế, Tài chính cá nhân, Đầu tư chứng khoán, Ngân hàng. URL bài viết giữ nguyên.
- [x] Trang **Khoá học** chỉ còn khoá trả phí. Lộ trình: mục free trỏ tới danh mục Kiến thức, mục trả phí trỏ tới trang khoá.
- [x] Trang chủ "Học thử miễn phí" dùng thẻ danh mục Kiến thức.
- [x] Điểm danh/nhiệm vụ: bỏ khối lớn khỏi trang chủ. Người đã đăng nhập thấy ô nhỏ cạnh "Tiếp tục học"; khách thấy ô giới thiệu quà. Bảng đầy đủ ở Học tập của tôi.

## Bước 1d: trang chủ trả lời 5 câu hỏi ✅
- [x] **Web này là gì?** Hero "Học kinh tế tài chính từ con số 0" + 3 con số; khối giới thiệu, Sứ mệnh, Tầm nhìn.
- [x] **Web cho ai?** "Bạn đang gặp vấn đề nào?": các nhóm người học.
- [x] **Vì sao dùng, khác gì nơi khác?** Bảng so sánh với tự học trên mạng và khoá học online thông thường.
- [x] **Vấn đề gì, giải quyết ra sao?** Mỗi nhóm: vấn đề → Tài Chính Số giúp gì → lộ trình; "Học thế nào?" 4 bước.
- [x] **Có gì thú vị khi học?** "Học vui hơn, có quà thật"; dòng "Học có thưởng" trong bảng so sánh.

Câu chữ nằm ở `home:` trong `content/site.yaml`. **Sứ mệnh, tầm nhìn và bảng so sánh là bản nháp, cần Ban lãnh đạo/Marketing duyệt.**

## Bước 1e: học vui hơn, thưởng rõ hơn ✅
- [x] **Nút hoàn thành ghi rõ phần thưởng:** "Hoàn thành · +15 điểm · bài tiếp" (10 điểm + 5 nếu đúng hết quiz ngay lần đầu).
- [x] **Bài học mở bằng tình huống:** thẻ "Trưởng phòng/Khách hàng hỏi bạn…" kèm bảng số liệu. *12/12 bài Kinh tế vĩ mô · `scenario` trong front matter*
- [x] **Bài tập tính toán, chấm tự động:** đề bài và ô làm bài cạnh nhau, gợi ý, lời giải, +5 điểm mỗi bài giải đúng lần đầu; gõ số kiểu Việt Nam (4,03 hoặc 31.200). *24 bài tập, 2 bài mỗi bài học · `exercises` trong front matter*
- [x] **Đố vui tài chính mỗi ngày:** 5 câu, cả nước cùng một bộ, +3 điểm mỗi câu đúng, chia sẻ kết quả dạng ô màu. *`/do-vui/` · câu hỏi tự lấy từ quiz các bài miễn phí*
- [x] **Đố vui nằm trong vòng học mỗi ngày:** ô "Điểm danh, đố vui, nhiệm vụ" ở trang chủ; điểm danh xong hiện "Bước tiếp: 5 câu đố vui"; khách làm xong được mời làm khảo sát "Tìm lộ trình".
- [x] **Lưu bài, ghi chú cá nhân**, danh sách "Bài đã lưu và ghi chú" ở Học tập của tôi.
- [x] **Nhập mã nhận quà** cho sự kiện offline, hội thảo, live. *`/doi-qua/#nhap-ma` · `codes` trong `content/qua-tang.yaml`*
- [x] **Thanh thông báo đầu trang**, bấm × để ẩn. *`announcement` trong `content/site.yaml`; đổi `id` để hiện lại*
- [x] **Chuỗi ngày học thống nhất:** tính ngày có mở bài học, giải bài tập hoặc chơi đố vui; chỉ điểm danh thì không tính. Điểm danh 7 ngày không còn gọi là "chuỗi".
- [x] **3 huy hiệu nhóm Luyện tập:** Người chơi chăm chỉ (đố vui 7 ngày, +30), Không trượt câu nào (5/5, +15), Thợ tính (6 bài tập, +30). *`content/badges.yaml`*
- [x] **Trang trình bày cho Design/Lead:** nguyên tắc, userflow, cơ chế thưởng (điểm/ngày, số ngày để đổi từng quà), sitemap, hoạt động, việc cần quyết. Userflow (4 luồng, trang chủ hai trạng thái, các trang nối nhau) và sitemap dạng cây trình bày theo mẫu sitemap đã duyệt. *`/y-tuong/` · số liệu lấy từ YAML nên luôn khớp site*

## Bước 1f: hồ sơ, tài nguyên, sự kiện, nối với DSC Demo ✅
- [x] **Hồ sơ nhiều tab** ở Học tập của tôi: Tổng quan · Việc học · Lịch học (35 ngày: ngày có học, điểm danh, đố vui) · Huy hiệu · Điểm và quà (lịch sử điểm cộng/trừ, quà đã đổi) · Đã lưu. Link cũ `#nhiem-vu`, `#huy-hieu`, `#da-luu` vẫn mở đúng tab.
- [x] **Kho tài nguyên** `/tai-nguyen/`: 5 file Excel mẫu có công thức sẵn (ngân sách 50/30/20, lãi kép, lạm phát và lãi suất thực, kế hoạch giao dịch, lịch kinh tế). 2 file cuối cần đăng nhập. File hiện ở cuối bài học và trang lộ trình liên quan. *Sửa file trong `content/tai-nguyen.yaml`, build tự tạo .xlsx*
- [x] **Nhiệm vụ sự kiện:** "Viết cảm nhận sau khi học Vĩ mô" (+50, dán link Facebook/Threads/LinkedIn), "Đặt câu hỏi đầu tiên trên DSC Forum" (+30). *`events` trong `content/nhiem-vu.yaml`*
- [x] **Số người học** trên thẻ lộ trình, danh mục, khoá học: chỉ hiện khi điền `learners` (số thật) trong YAML.
- [x] **Học cùng cộng đồng:** khối trên trang danh mục và lộ trình, link ở footer. Chỉ hiện khi có link nhóm (`community` trong `site.yaml`, hoặc từng danh mục/lộ trình).
- [x] **Nối với xếp hạng và thi đầu tư của DSC Demo** (Demo đang tự làm, Tài Chính Số không làm trùng): thẻ "Xếp hạng và thi đầu tư mô phỏng" trên 3 lộ trình Đầu tư, ô trong tab Việc học, link footer, bước "Thử" trên trang chủ. *`demo_ranking_url`, `demo_contest_url` trong `site.yaml` (đang tạm trỏ về trang chủ Demo)*

**Cần duyệt/bổ sung:**
- [ ] Lấy link trang xếp hạng và cuộc thi từ đội DSC Demo.
- [ ] Link nhóm Zalo/Facebook (khối cộng đồng đang ẩn vì chưa có link).
- [ ] Số người học thật cho từng lộ trình, danh mục, khoá học.
- [ ] Đổi mã quà mẫu trước khi dùng thật: `TCS-HOITHAO-2026` (+100, hết hạn 31/12/2026), `LIVE1600` (+30).
- [x] Viết tình huống và bài tập cho cả 12 bài Kinh tế vĩ mô: 24 bài tập (số liệu giả định, cần chuyên môn soát lại).
- [ ] Viết tình huống và bài tập cho các danh mục mới khi có bài.
- [ ] Chốt giá quà: học chăm ≈ 139 điểm/ngày, bình nước đổi được sau khoảng 11 ngày. Cần Marketing chốt ngân sách.
- [ ] Duyệt sứ mệnh, tầm nhìn, bảng so sánh trên trang chủ.

**Giới hạn của bản demo:**
- Điểm, nhiệm vụ, huy hiệu, quà đã đổi, bài đã lưu, ghi chú, kết quả đố vui và mã quà đã dùng chỉ lưu trên trình duyệt.
- Nhiệm vụ Demo/Forum tính là xong khi người học **bấm mở** DSC Demo hoặc DSC Forum từ site, chưa kiểm tra được việc đặt lệnh hay đăng bài thật.
- Chưa giới hạn được tổng số lượt dùng mỗi mã quà (cần server).
- Nhiệm vụ sự kiện chỉ kiểm tra link đúng trang (Facebook, Forum…), chưa có người duyệt nội dung bài đăng.

## Bước 2: khi có đăng nhập chung cho 3 sản phẩm
- [ ] **Đồng bộ điểm và tiến độ lên server.** Nhiệm vụ Demo/Forum tính theo hành động thật: đặt lệnh mô phỏng đầu tiên, đăng câu hỏi đầu tiên.
- [ ] **Huy hiệu xuyên sản phẩm:** "Lệnh mô phỏng đầu tiên", "Danh mục Demo có lãi sau 30 ngày", "Câu hỏi đầu tiên trên Forum", "Câu trả lời được chuyên gia đánh dấu hay".
- [ ] **Bảng xếp hạng tuần theo điểm học** (không theo lãi lỗ); top 10 tuần nhận quà. Xếp hạng đầu tư là việc của DSC Demo.
- [ ] **Nhận kết quả từ DSC Demo:** người đạt thứ hạng / thắng cuộc thi trên Demo nhận huy hiệu và Điểm DSC bên Tài Chính Số; duyệt nhiệm vụ sự kiện.
- [ ] **Đổi quà thật:** kiểm tra điểm và tồn kho, giới hạn lượt dùng mã quà, xác nhận địa chỉ giao hàng qua tài khoản DSC.
- [ ] **Khung avatar** hiển thị cả trên DSC Forum.

## Bước 3: theo mùa
- [ ] **Cuộc thi đầu tư mô phỏng: DSC Demo tổ chức** (đang build). Phần của Tài Chính Số: lộ trình "Đầu tư cho người mới" và "Giao dịch có kế hoạch" làm phần học trước khi thi, đề xuất điều kiện tham gia là học xong lộ trình, live ôn thi cùng Trainer, huy hiệu cho người tham gia/đạt giải.
- [ ] **Thi đua giữa các trường đại học**, gắn với chương trình Thực tập số: điểm học theo trường trên Tài Chính Số, vòng thi đầu tư dùng cuộc thi của DSC Demo.

---

## Backlog: ý tưởng khác từ DUA Edu
- [x] **Lộ trình dạng sơ đồ** (bước 1b).
- [x] **Trang chủ "Tiếp tục học" cho người quay lại** (bước 1b).
- [x] **Bài tập tính toán có chấm tự động** (bước 1e).
- [x] **Đố vui tài chính mỗi ngày** (bước 1e).
- [x] **Bài học kể bằng tình huống** (bước 1e).
- [x] **Nút hoàn thành ghi rõ phần thưởng** (bước 1e): "Hoàn thành · +15 điểm".
- [x] **Lưu bài, ghi chú cá nhân, danh sách "Bài đã lưu"** (bước 1e).
- [x] **Thanh thông báo trên đầu trang** (bước 1e).
- [x] **Nhập mã nhận quà** (bước 1e).
- [ ] **Nhân vật linh vật DSC:** dẫn dắt bài học, xuất hiện trong nhiệm vụ và trang đổi quà. *Cần Design vẽ.*
- [ ] **Chia sẻ khoá học có thưởng:** mỗi người bạn tham gia qua link thì người giới thiệu được cộng điểm. *Cần server.*
- [x] **Nhiệm vụ sự kiện** (bước 1f).
- [x] **Đếm "x người học" trên thẻ**, chỉ hiện khi có số liệu thật (bước 1f; chờ số liệu).
- [x] **Hồ sơ cá nhân nhiều tab** (bước 1f).
- [x] **Kho tài nguyên: file Excel mẫu** (bước 1f). Dữ liệu vĩ mô tải về đang "Sắp có", cần nguồn dữ liệu DSC.
- [x] **Cộng đồng: nhóm Zalo/Facebook** (bước 1f; chờ link). Thi đua theo đội/lớp chuyển sang bước 3.
- [ ] **Chế độ tối.** *Cần Design duyệt bảng màu tối trước; nhiều màu đang viết cứng trong CSS.*

**Không học theo:**
- Màn hình loading mỗi lần chuyển trang
- Popup chặn ngay khi vào trang
- Header nhiều biểu tượng không ghi tên
- Quá nhiều loại xu
- Game nông trại xa nội dung học
