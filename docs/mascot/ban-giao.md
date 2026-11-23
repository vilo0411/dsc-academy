# Bàn giao DSóC & Khỉ Lướt — bản phác tích hợp

Cập nhật: 21/11/2026. Đây là bản triển khai để duyệt trong website demo, chưa phải bộ nhận diện chính thức.

## Đã triển khai

- Bản phác GPT: bảng 8 ô nhân vật/biểu cảm, bảng 8 dáng (4 DSóC, 4 Khỉ), cảnh Cây Thị Trường. Hero đã sửa hướng đuôi hai thanh lên phải.
- Ảnh nguồn PNG nằm tại thư mục này; ảnh WebP dùng trên web tại `static/img/mascot/`. Giữ nguồn GPT để designer tham chiếu; không giả đổi ảnh raster thành SVG.
- Icon hạt dẻ và hốc cây là SVG gốc, theo bảng màu trong kế hoạch.
- `templates/_mascot.html`: macro `show(character, size, speech, decorative)`; chọn dáng/biểu cảm qua khoá asset trong `content/mascot.yaml`.
- Đợt 1 website: icon Điểm DSC, hero, phản hồi quiz đúng/sai có lời giải, 404, hốc thưởng nhiệm vụ và hạt điểm danh ngày 7.
- Khảo sát có DSóC dẫn và lời kết quả theo cành học; gợi ý bài tập có DSóC ghi sổ; lời nhắc rủi ro; Khỉ dẫn trang đố vui; DSóC ở đăng nhập/mở khoá; trang Design có hồ sơ và link kế hoạch.
- “Cây của tôi”: cấp Hạt/Mầm/Cây non/Cây lớn/Cổ thụ theo tổng bài hoàn thành, ngưỡng 0/1/5/15/30 bài (đề xuất cho demo, sửa trong YAML). Không phụ thuộc số dư điểm nên đổi quà không tụt cấp.
- Sau 7 ngày không học, trang học tập hiển thị lời nhắc ngủ đông; quay lại sau gián đoạn có lời động viên. Đây là thông điệp trạng thái tĩnh, chưa có ảnh ngủ/ảnh động.
- Lộ trình giữ bản đồ và các liên kết hiện có, thêm dấu DSóC ở chặng chưa hoàn thành đầu tiên. Chưa thay toàn bộ bản đồ thành minh hoạ cây.

## Bổ sung ngày 21/11 sau phản hồi

- Đã thêm ba huy hiệu “Không bỏ hết hạt vào một hốc”, “Không đu đỉnh”, “Về bờ” vào `content/badges.yaml`, hiển thị nổi bật tại `/huy-hieu/` và có trang riêng.
- Mỗi huy hiệu có một câu chuyện giáo dục và ba câu kiểm tra trong `content/mascot-lessons.yaml`. Đúng cả ba mới mở; mỗi huy hiệu nhận 20 Điểm DSC một lần. Khách giữ tạm, đăng nhập nhận điểm; mở lại không nhận thêm.
- Điều kiện hoàn thành được dùng chung cho trang huy hiệu, cửa sổ nhận huy hiệu và kệ trong hồ sơ. Nội dung nêu rõ chỉ ghi nhận học tập, không chứng nhận kết quả giao dịch.
- Tạo hình V2 thêm áo Pine với viền xanh và đuôi hai thanh dạng cột rõ hơn. Đã cập nhật bộ dáng và hero cùng V2; hero đã sửa hướng đuôi lên phải. Logo DSC trên khung huy hiệu/hero lấy từ file gốc trong dự án.
- Khung huy hiệu là SVG gốc nhúng ảnh nhân vật raster; ảnh chia sẻ PNG được xuất từ cùng nguồn. Không coi chúng là bộ nhân vật vector chính thức.
- Nguồn ảnh V2: `characters-v2.png`, `poses-v2.png`, `hero-v2.png`; bản WebP tại `static/img/mascot/`. Prompt built-in GPT được lưu trong `prompts-v2.json`.
- Bảng đối chiếu toàn bộ kế hoạch ở `tien-do.md` ghi rõ phần chưa hoàn tất. Bản V2 vẫn cần đánh giá thiết kế; có logo/màu DSC chưa đủ để kết luận nhận diện đã đạt.

## Còn cần hoàn thiện theo kế hoạch gốc

- Chốt một trong bốn hướng funny/meme mới hoặc tiếp tục V2, rồi designer chuẩn hoá bộ chính thức. Bốn hướng mới chưa tự thay tạo hình toàn website.
- Bộ góc nhìn, biểu cảm, 16 nhóm dáng, bốn phiên bản và 16 sticker hiện đã có ở dạng raster phác; chưa phải vector chính thức. Một số cảnh nghiêng có hướng đuôi, góc tay/kính và mép cắt cần rà.
- Kiểm tra khác biệt với thương hiệu khác, duyệt nhận diện 32px, màu CMYK theo profile in và hồ sơ pháp chế/nhãn hiệu chưa hoàn tất.
- Quà hiện vật chỉ có ý tưởng và chưa mở đổi; còn chốt mẫu, giá điểm, tồn kho, nhà sản xuất và giao hàng. Bộ sticker phác tải miễn phí, không trừ điểm.
- Lộ trình chưa được thay toàn bộ thành cây; ảnh động/video, Forum/Demo và đăng nội dung ra kênh ngoài chưa thực hiện.
- Chưa có dữ liệu so sánh 4 tuần trước/sau; không kết luận hiệu quả.

## Cách xem và bảo trì

Chạy `npm run build`, sau đó `npm run dev`. Dùng nút Demo để xem vai trò thành viên ở Học tập của tôi. Lời thoại và ngưỡng cấp nằm trong `content/mascot.yaml`.

Bản build chép kế hoạch và tài liệu này vào `/docs/` để các liên kết trên trang Design hoạt động. Prompt và công cụ tạo ảnh được lưu trong `prompts.json`; dùng built-in GPT image generation, không dùng API CLI.

## Kiểm tra đã chạy

- `npm run build`: thành công, 58 trang có thể lập chỉ mục; kiểm tra cả base `/dsc-academy` và base rỗng cho máy local.
- Kiểm tra 87 liên kết ảnh mascot/tài liệu trong HTML của bản build có prefix: tất cả có file đích.
- `node --check static/js/app.js` và `git diff --check`: thành công.
- Chrome với dữ liệu demo trong browser context riêng: quiz sai/đúng đều có lời giải; khảo sát đủ 4 câu; 404 đúng nhân vật; gallery và link tài liệu tải thành công; không có lỗi JavaScript trong những trang kiểm tra.
- Hốc thưởng: sau đủ 4 nhiệm vụ, nhận đúng 30 Điểm DSC, bấm lần hai không nhận thêm. Lời động viên khi mất chuỗi xuất hiện.
- Cây: kiểm tra các mốc 0/1/5/15/30 bài; đổi số dư không làm giảm cấp; vắng hơn 7 ngày có lời nhắc ngủ đông.
- Viewport mobile 390×844: các trang chủ, bài học, học tập, khảo sát, 404, lộ trình và Design không tràn ngang. Ảnh hero cao không quá 1/4 viewport.

Máy đang có dev server theo dõi thay đổi; chạy build thủ công đúng lúc server tự build có thể tranh chấp thư mục `dist`. Các lượt kiểm tra cuối đã chạy lần lượt và hoàn tất thành công.


## Kiểm tra V2 ngày 21/11

- Build có 61 trang có thể lập chỉ mục; tổng huy hiệu tăng từ 13 lên 16.
- Chrome desktop/mobile: ba thẻ huy hiệu có hình và đường dẫn tới bài học; SVG tự chứa ảnh/wordmark tải được; trang và bài học không tràn ngang.
- Trả lời sai: hiện đủ ba lời giải, không mở huy hiệu. Trả lời đúng: khách giữ tạm, điểm vẫn bằng 0; chuyển sang vai trò thành viên nhận đúng 20 điểm cho huy hiệu đầu.
- Hoàn thành cả ba bài rồi nộp lại: có đúng ba huy hiệu, tổng 60 điểm; tải lại vẫn giữ trạng thái đã mở. Không phát thêm điểm khi ôn lại.
- Hero V2 tải đúng ảnh mới trên mobile, cao khoảng 203px trong viewport 844px, không tràn ngang.
- `node --check static/js/app.js`, `git diff --check` đều qua; các trang bài học kiểm tra không có lỗi console.


## Bổ sung hướng Việt/meme ngày 21/11

- Trang `/mascot/`: 4 hướng tạo hình độc lập, chooser có trạng thái/focus bàn phím, lời thoại riêng và tải ảnh; không tự đổi mascot đang chạy.
- Hai bảng bốn góc, hai bảng 12 biểu cảm, bảng 8 cảnh bổ sung và bốn phiên bản mỗi nhân vật. Đã xuất 16 nhóm dáng PNG và ZIP, 8 phiên bản raster và 2 mẫu đầu 32px.
- 16 sticker PNG 512×512 có alpha và chữ Việt dàn sau, logo DSC gốc; hai file nguồn sticker đã được dọn bớt nhiễu ngoài viền bằng GPT. Chưa coi mép sticker là bản in đã duyệt.
- 4 truyện × 4 khung dùng V2 tạm, lời thoại trong `content/mascot-comics.yaml`, mỗi truyện có link bài học.
- 5 bài vĩ mô có cảnh báo theo nội dung và dáng riêng; thẻ tình huống có Khỉ; chứng nhận có hình đập tay. Cây học có 5 SVG riêng; vắng 7 ngày có hình DSóC ngủ.
- Trang đổi quà có ZIP sticker tải miễn phí và 3 ý tưởng hiện vật chưa mở đổi, không thêm đơn vị điểm hay tự trừ điểm.
- Ảnh/prompt: `docs/mascot/options/`, `reference/`, `prompts-vn.json`. Quy trình xuất lặp lại: `python3 assets-build/export_mascot.py`.
- Các thay đổi là bản demo nội bộ; chưa đăng lên mạng xã hội, chưa triển khai vào Forum/Demo và chưa công bố mascot chính thức.

## Kiểm tra bộ funny/meme và file xuất

- Build hoàn tất với base rỗng và `/dsc-academy`; trang review `/mascot/` có noindex, 4 hướng, 4 truyện/16 khung, 16 sticker và 6 bảng tham chiếu.
- Chrome emulation xác nhận viewport thực 390×844: trang review, học tập, bài Lạm phát, đổi quà và chứng nhận không tràn ngang. Chứng nhận có hình đập tay, chiều cao nội dung bằng khung nên không bị cắt.
- 34 ảnh ở khu review decode thành công. 25 link tải ở trang review trả về file hợp lệ. Chuyển 4 hướng luôn chỉ có một nút được chọn, focus về tiêu đề preview và không sửa dữ liệu học/điểm.
- Hai ZIP sticker/dáng có đúng 16 PNG và kiểm tra ZIP không có lỗi. 16 sticker đều RGBA 512×512 có alpha thực; chữ Việt dàn bằng font trong dự án sau khi tạo ảnh.
- Kiểm tra cây tại 0/1/5/15/30 bài: Hạt/Mầm/Cây non/Cây lớn/Cổ thụ, mỗi cấp dùng đúng một SVG riêng. Vắng học có hình DSóC ngủ hiện trên mobile.
- Trang đổi quà có đúng một tải bộ sticker miễn phí và ba ý tưởng quà bị khoá “Đang lên mẫu”; không tự trừ Điểm DSC cho tải sticker.
- `node --check static/js/app.js`, `git diff --check` qua. Các trang Chrome kiểm tra không có lỗi console.

Lưu ý với kết quả kiểm tra ngày trước: thao tác resize cửa sổ Chrome có thể bị giới hạn bề ngang tối thiểu. Lần kiểm tra này dùng device emulation và xác nhận trực tiếp `innerWidth = 390`, không chỉ dựa vào kích thước yêu cầu resize.
