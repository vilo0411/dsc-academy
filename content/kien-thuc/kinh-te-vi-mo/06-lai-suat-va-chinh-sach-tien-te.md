---
title: Lãi suất và chính sách tiền tệ của NHNN
slug: lai-suat-va-chinh-sach-tien-te
group: chinh-sach-tien-te
keyword: lãi suất điều hành và chính sách tiền tệ
order: 6
minutes: 10
tier: free
updated: 2026-10-12
description: Lãi suất là "giá của tiền". Tìm hiểu bộ công cụ điều hành của Ngân hàng Nhà nước và cách lãi suất lan vào định giá cổ phiếu, kèm sơ đồ và mô phỏng tương tác.
takeaways:
  - Lãi suất là "giá của tiền". Khi lãi suất thay đổi, chi phí vốn của doanh nghiệp và sức hấp dẫn của kênh tiết kiệm cũng thay đổi theo.
  - "NHNN điều hành bằng nhiều công cụ: lãi suất điều hành, nghiệp vụ thị trường mở, dự trữ bắt buộc và trần lãi suất huy động."
  - Lãi suất tăng thường gây áp lực lên định giá cổ phiếu; lãi suất giảm thường hỗ trợ thị trường, nhưng mức độ khác nhau giữa các ngành.
quiz:
  - q: Khi NHNN tăng lãi suất điều hành, định giá cổ phiếu thường thế nào?
    options: ["Tăng vì ngân hàng có lãi hơn", "Chịu áp lực giảm", "Không bị ảnh hưởng"]
    answer: 1
    explain: Tỷ suất chiết khấu tăng làm giá trị hiện tại của dòng tiền tương lai giảm, nên định giá cổ phiếu thường chịu áp lực.
  - q: NHNN dùng công cụ nào để bơm hoặc hút tiền khỏi hệ thống hằng ngày?
    options: ["Dự trữ bắt buộc", "Nghiệp vụ thị trường mở (OMO)", "Trần lãi suất huy động"]
    answer: 1
    explain: OMO là công cụ điều tiết thanh khoản linh hoạt nhất, thực hiện gần như mỗi ngày làm việc.
  - q: Ngành nào thường chịu tác động bất lợi rõ nhất khi lãi suất tăng?
    options: ["Bất động sản", "Bảo hiểm", "Doanh nghiệp nhiều tiền mặt ròng"]
    answer: 0
    explain: Bất động sản dùng đòn bẩy cao và phụ thuộc vào khả năng vay của người mua nhà.
scenario:
  who: Khách hàng
  ask: "Tôi gửi tiết kiệm 100 triệu, kỳ hạn 12 tháng, lãi 5,2%/năm. Báo nói lạm phát năm nay khoảng 3,8%. Vậy thật ra tiền của tôi tăng được bao nhiêu?"
  rows:
    - ["Tiền gửi", "100 triệu đồng"]
    - ["Lãi suất tiết kiệm 12 tháng", "5,2%/năm"]
    - ["Lạm phát dự kiến", "3,8%/năm"]
  note: Số liệu giả định để luyện tập.
exercises:
  - q: Sau 12 tháng, khách hàng nhận bao nhiêu triệu đồng tiền lãi?
    answer: 5.2
    tol: 0.01
    unit: triệu đồng
    hint: "Tiền lãi = Tiền gửi × lãi suất năm."
    solution: "100 triệu × 5,2% = 5,2 triệu đồng."
  - q: Lãi suất thực (sau khi trừ lạm phát) xấp xỉ bao nhiêu phần trăm một năm?
    answer: 1.4
    tol: 0.05
    unit: "%"
    hint: "Lãi suất thực ≈ lãi suất danh nghĩa − lạm phát. Đây là phần sức mua tiền của bạn thật sự tăng thêm."
    solution: "5,2% − 3,8% = 1,4%/năm. Tiền nhiều hơn 5,2%, nhưng sức mua chỉ tăng khoảng 1,4%. Nếu lạm phát vượt lãi tiết kiệm, lãi suất thực âm: gửi tiền vẫn mất sức mua."
demo_task: "Mua thử một mã ngân hàng và một mã bất động sản bằng tiền ảo, rồi so sánh hai mã sau mỗi lần NHNN điều chỉnh lãi suất."
forum_task: "Xem chuyên gia nhận định gì về hướng lãi suất điều hành sắp tới, hoặc đặt câu hỏi của bạn."
---

Ở bài trước, chúng ta đã thấy lạm phát làm giảm sức mua của đồng tiền. Để giữ lạm phát trong tầm kiểm soát mà vẫn hỗ trợ tăng trưởng, Ngân hàng Nhà nước (NHNN) dùng chính sách tiền tệ, và lãi suất là đòn bẩy quan trọng nhất của chính sách đó.

*Mẹo: bấm vào các từ gạch chấm để xem định nghĩa nhanh.*

## Lãi suất điều hành là gì?

[[Lãi suất điều hành]] là các mức lãi suất NHNN áp dụng khi cho các ngân hàng thương mại vay, gồm lãi suất tái cấp vốn và [[lãi suất tái chiết khấu|Lãi suất tái chiết khấu]]. Đây là "lãi suất gốc": khi NHNN tăng hoặc giảm mức này, lãi suất cho vay và huy động trong toàn hệ thống thường điều chỉnh theo sau một độ trễ.

Hai mức lãi suất này tạo thành một "hành lang". [[Lãi suất liên ngân hàng]] (lãi suất các ngân hàng cho nhau vay) thường dao động trong hành lang đó, nên nó là chỉ báo hằng ngày rất tốt về thanh khoản của hệ thống.

## Bộ công cụ của NHNN

Ngoài lãi suất điều hành, công cụ dùng hằng ngày là [[nghiệp vụ thị trường mở (OMO)|OMO]]. Bảng dưới tóm tắt năm công cụ chính:

| Công cụ | Cách hoạt động |
|---|---|
| Lãi suất tái cấp vốn | Lãi suất NHNN cho ngân hàng thương mại vay khi thiếu vốn; định hướng mức trần cho lãi suất thị trường. |
| Lãi suất tái chiết khấu | Lãi suất khi NHNN chiết khấu giấy tờ có giá cho ngân hàng; thường là mức sàn của hành lang lãi suất. |
| Nghiệp vụ thị trường mở (OMO) | NHNN mua giấy tờ có giá để bơm tiền, hoặc phát hành [[tín phiếu|Tín phiếu NHNN]] để hút tiền về. |
| [[Dự trữ bắt buộc]] | Tỷ lệ tiền gửi ngân hàng phải giữ lại tại NHNN; tăng tỷ lệ này làm giảm lượng tiền có thể cho vay. |
| Trần lãi suất huy động | Mức lãi suất tối đa ngân hàng được trả cho tiền gửi kỳ hạn ngắn, giúp ổn định mặt bằng lãi suất. |

## Lãi suất đi vào thị trường chứng khoán ra sao?

Có ba kênh truyền dẫn chính: **chi phí vốn** của doanh nghiệp, **định giá** cổ phiếu và **dòng tiền** giữa các kênh đầu tư. Tác động vào định giá đi qua [[tỷ suất chiết khấu|Tỷ suất chiết khấu]]: lãi suất là nền của tỷ suất này, nên khi lãi suất tăng, giá trị hiện tại của lợi nhuận tương lai giảm.

<div data-component="chain"></div>

## Thử nghiệm: lãi suất ăn vào lợi nhuận thế nào?

Kéo thanh trượt để thay đổi lãi suất vay và xem lợi nhuận của một doanh nghiệp bất động sản giả định thay đổi ra sao. Doanh nghiệp càng vay nhiều so với lợi nhuận, lợi nhuận càng nhạy với lãi suất.

<div data-component="rate-sim" data-debt="4000" data-rate="10" data-ebt="800"></div>

## Nhóm ngành nhạy cảm với lãi suất

Bất động sản chịu tác động kép: chi phí vốn của chủ đầu tư và khả năng vay mua nhà của người dân. Với ngân hàng, tác động phụ thuộc vào tốc độ điều chỉnh lãi suất đầu vào so với đầu ra, tức [[biên lãi ròng (NIM)|NIM]], nên không xếp đơn giản vào nhóm hưởng lợi hay bất lợi.

<div data-component="sector-sort"></div>

## Theo dõi ở đâu?

Các quyết định về lãi suất điều hành được công bố trên website NHNN. Lãi suất liên ngân hàng qua đêm và khối lượng OMO là những chỉ báo hằng ngày cho thấy thanh khoản hệ thống đang căng hay dư thừa.

<div data-component="live-rate"></div>
