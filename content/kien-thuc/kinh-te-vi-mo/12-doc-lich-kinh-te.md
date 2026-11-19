---
title: Đọc lịch kinh tế và áp dụng vào danh mục
slug: doc-lich-kinh-te
group: chi-tieu-kinh-te
keyword: cách đọc lịch kinh tế
order: 12
minutes: 9
tier: ekyc
updated: 2026-10-12
description: Tổng hợp cách theo dõi lịch công bố số liệu vĩ mô trong nước và quốc tế, và quy trình biến thông tin vĩ mô thành quyết định danh mục.
takeaways:
  - Lịch kinh tế cho biết khi nào các số liệu quan trọng được công bố, giúp nhà đầu tư chuẩn bị trước thay vì bị bất ngờ.
  - Thị trường phản ứng với phần chênh lệch giữa số liệu thực tế và kỳ vọng, không chỉ với bản thân con số.
  - Dùng vĩ mô để định hướng tỷ trọng ngành và mức độ rủi ro của danh mục, không dùng để giao dịch theo từng tin.
quiz:
  - q: Vì sao số liệu tốt đôi khi vẫn khiến thị trường giảm?
    options: ["Vì số liệu luôn bị làm giả", "Vì kết quả vẫn thấp hơn kỳ vọng thị trường đã phản ánh vào giá", "Vì thị trường không quan tâm vĩ mô"]
    answer: 1
    explain: Giá đã phản ánh kỳ vọng; chênh lệch giữa thực tế và kỳ vọng mới tạo ra biến động.
  - q: Số liệu CPI và thương mại của Việt Nam thường được công bố khi nào?
    options: ["Đầu tháng sau", "Cuối quý", "Một lần mỗi năm"]
    answer: 0
    explain: Cục Thống kê công bố số liệu kinh tế – xã hội hằng tháng vào đầu tháng tiếp theo.
  - q: Cách dùng thông tin vĩ mô hợp lý nhất cho danh mục dài hạn là gì?
    options: ["Mua bán theo mỗi tin công bố", "Điều chỉnh tỷ trọng ngành và mức rủi ro theo xu hướng vĩ mô", "Bỏ qua hoàn toàn"]
    answer: 1
    explain: Vĩ mô phù hợp để định hướng phân bổ, còn lựa chọn cổ phiếu cụ thể vẫn cần phân tích doanh nghiệp.
scenario:
  who: Khách hàng
  ask: "CPI vừa công bố. Theo kế hoạch mình đã thống nhất, nếu lạm phát vượt dự báo hơn 0,3 điểm phần trăm thì giảm cổ phiếu bất động sản. Tôi có phải bán không, bán bao nhiêu?"
  rows:
    - ["CPI dự báo (kỳ vọng thị trường)", "3,8%"]
    - ["CPI thực tế công bố", "4,3%"]
    - ["Giá trị danh mục", "500 triệu đồng"]
    - ["Tỷ trọng bất động sản: hiện tại → theo kế hoạch", "30% → 20%"]
  note: Số liệu giả định để luyện tập.
exercises:
  - q: CPI thực tế cao hơn dự báo bao nhiêu điểm phần trăm?
    answer: 0.5
    tol: 0.01
    unit: điểm %
    hint: "Chênh lệch = thực tế − dự báo. So với ngưỡng 0,3 điểm % trong kế hoạch."
    solution: "4,3% − 3,8% = 0,5 điểm %, vượt ngưỡng 0,3. Theo kế hoạch, cần giảm tỷ trọng bất động sản."
  - q: Cần bán bao nhiêu triệu đồng cổ phiếu bất động sản để về đúng tỷ trọng kế hoạch?
    answer: 50
    tol: 0.1
    unit: triệu đồng
    hint: "Giá trị cần bán = giá trị danh mục × (tỷ trọng hiện tại − tỷ trọng kế hoạch)."
    solution: "500 × (30% − 20%) = 50 triệu đồng. Quyết định dựa trên quy tắc viết sẵn, không phải cảm xúc khi thấy tin."
---

Sau 11 bài, bạn đã nắm được các chỉ số vĩ mô quan trọng. Bài cuối gom tất cả lại thành một thói quen thực tế: theo dõi lịch kinh tế và biến thông tin thành quyết định cho danh mục.

## Lịch kinh tế gồm những gì?

Lịch kinh tế liệt kê ngày giờ công bố các số liệu và sự kiện quan trọng, thường kèm số liệu kỳ trước và mức dự báo.

**Trong nước** (tham khảo, ngày cụ thể có thể thay đổi):

| Số liệu | Tần suất | Thời điểm thường gặp |
|---|---|---|
| [[PMI]] sản xuất | Hằng tháng | Ngày làm việc đầu tiên của tháng |
| CPI, sản xuất công nghiệp, bán lẻ, xuất nhập khẩu, FDI | Hằng tháng | Đầu tháng sau, trong báo cáo của Cục Thống kê |
| GDP | Hằng quý | Đầu tháng sau khi kết thúc quý |
| Quyết định điều hành lãi suất, tỷ giá | Không định kỳ | Theo thông báo của NHNN |

**Quốc tế:** các cuộc họp chính sách của [[Fed]] (8 lần mỗi năm), CPI và số liệu việc làm của Mỹ, PMI và GDP của Trung Quốc.

## Đọc số liệu: thực tế so với kỳ vọng

Thị trường thường đã "định giá" những gì được kỳ vọng. Phản ứng mạnh xảy ra khi số liệu **lệch** khỏi dự báo:

- Tốt hơn kỳ vọng → thường tích cực, nhưng nếu quá nóng (ví dụ lạm phát) có thể khiến thị trường lo về thắt chặt.
- Kém hơn kỳ vọng → thường tiêu cực, nhưng có thể làm tăng khả năng nới lỏng chính sách.

## Quy trình 4 bước áp dụng vào danh mục

1. **Xác định bối cảnh:** nền kinh tế đang ở giai đoạn nào của [[chu kỳ|Chu kỳ kinh tế]]? Chính sách tiền tệ, tài khoá đang nới hay siết?
2. **Lập danh sách biến số quan trọng với danh mục của bạn:** danh mục nhiều ngân hàng cần theo dõi tín dụng, lãi suất; danh mục xuất khẩu cần theo dõi tỷ giá, đơn hàng, kinh tế Mỹ – EU.
3. **Đặt kịch bản trước khi số liệu ra:** nếu lạm phát vượt dự báo thì danh mục bị ảnh hưởng ra sao, bạn sẽ làm gì?
4. **Điều chỉnh tỷ trọng, không phản ứng theo từng tin:** dùng xu hướng vĩ mô để tăng hoặc giảm dần tỷ trọng ngành và mức sử dụng đòn bẩy.

> **Ví dụ**
> Lạm phát lõi tăng ba tháng liên tiếp và tỷ giá chịu áp lực. Nhà đầu tư theo quy trình trên có thể giảm dần tỷ trọng nhóm bất động sản dùng nhiều nợ vay, hạn chế dùng margin, và tăng tỷ trọng doanh nghiệp có nhiều tiền mặt ròng, thay vì bán tháo toàn bộ danh mục sau một bản tin.

Chúc mừng bạn đã đi hết khoá học. Bước tiếp theo là làm bài thi cuối khoá để kiểm tra kiến thức và nhận chứng chỉ.
