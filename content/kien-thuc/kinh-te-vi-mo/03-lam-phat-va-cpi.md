---
title: Lạm phát và chỉ số CPI
slug: lam-phat-va-cpi
group: chi-tieu-kinh-te
keyword: lạm phát và cpi
order: 3
minutes: 8
tier: free
updated: 2026-10-12
description: Lạm phát làm giảm sức mua của đồng tiền và là yếu tố chính khiến ngân hàng trung ương thay đổi lãi suất. Tìm hiểu cách đọc chỉ số CPI và lạm phát lõi.
takeaways:
  - Lạm phát là sự tăng lên liên tục của mặt bằng giá chung, thường được đo bằng chỉ số giá tiêu dùng CPI.
  - Lạm phát lõi loại bỏ các mặt hàng biến động mạnh, phản ánh xu hướng giá dài hạn và áp lực từ phía cầu.
  - Lạm phát cao thường dẫn đến lãi suất cao hơn, gây áp lực lên định giá cổ phiếu, nhưng một số ngành có thể hưởng lợi.
quiz:
  - q: CPI tăng 4% so với cùng kỳ năm trước có nghĩa là gì?
    options: [Mặt bằng giá tiêu dùng cao hơn khoảng 4% so với một năm trước, Thu nhập người dân tăng 4%, GDP tăng 4%]
    answer: 0
    explain: CPI đo mức thay đổi giá của giỏ hàng tiêu dùng; so với cùng kỳ là so với cùng tháng năm trước.
  - q: Lạm phát lõi loại trừ những nhóm hàng nào?
    options: ["Toàn bộ hàng nhập khẩu", "Lương thực thực phẩm tươi sống, năng lượng và mặt hàng do Nhà nước quản lý giá", "Chỉ riêng giá vàng"]
    answer: 1
    explain: Lạm phát lõi bỏ qua các mặt hàng biến động mạnh theo cú sốc ngắn hạn để thấy rõ xu hướng nền.
  - q: Lạm phát tăng cao kéo dài thường khiến NHNN làm gì?
    options: [Thắt chặt chính sách tiền tệ, Hạ lãi suất mạnh, Không có phản ứng]
    answer: 0
    explain: Để kiểm soát lạm phát, ngân hàng trung ương thường tăng lãi suất hoặc hút bớt tiền khỏi hệ thống.
scenario:
  who: Trưởng phòng
  ask: "Em xem nhanh giúp anh: CPI tháng 10 năm nay so với cùng kỳ năm ngoái thì lạm phát là bao nhiêu? Có vượt mục tiêu 4,5% không, để chiều anh báo cáo."
  rows:
    - ["CPI tháng 10/2025 (năm gốc = 100)", "104,2"]
    - ["CPI tháng 10/2026", "108,4"]
    - ["Mục tiêu lạm phát cả năm", "4,5%"]
  note: Số liệu giả định để luyện tập.
exercises:
  - q: Lạm phát tháng 10/2026 so với cùng kỳ năm trước là bao nhiêu phần trăm? (làm tròn 2 chữ số thập phân)
    answer: 4.03
    tol: 0.02
    unit: "%"
    hint: "Lạm phát so với cùng kỳ = (CPI kỳ này ÷ CPI cùng kỳ năm trước − 1) × 100."
    solution: "(108,4 ÷ 104,2 − 1) × 100 ≈ 4,03%. Thấp hơn mục tiêu 4,5% khoảng 0,47 điểm phần trăm."
  - q: Một ly cà phê giá 30.000 đồng hôm nay. Nếu giá tăng đúng bằng mức lạm phát vừa tính, năm sau ly cà phê giá khoảng bao nhiêu đồng? (làm tròn tới trăm đồng)
    answer: 31200
    tol: 100
    unit: đồng
    hint: "Giá năm sau = giá hôm nay × (1 + lạm phát)."
    solution: "30.000 × (1 + 4,03%) ≈ 31.209, làm tròn khoảng 31.200 đồng."
demo_task: "Lập danh mục mô phỏng 2 mã: một doanh nghiệp bán lẻ hàng thiết yếu và một doanh nghiệp bất động sản. Theo dõi hai mã phản ứng ra sao vào ngày công bố CPI."
forum_task: "Hỏi chuyên gia: CPI tháng này tăng thì nhóm ngành nào đáng chú ý?"
---

Bạn có để ý một bát phở hay một ly cà phê ngày nay đắt hơn nhiều so với mười năm trước? Đó là [[lạm phát|Lạm phát]]. Với nhà đầu tư, lạm phát không chỉ là chuyện giá cả: nó là biến số then chốt quyết định hướng đi của lãi suất và định giá tài sản.

## Lạm phát là gì?

Lạm phát là hiện tượng **mặt bằng giá chung** của hàng hoá, dịch vụ tăng lên liên tục trong một thời gian, làm giảm sức mua của đồng tiền. Lạm phát ở mức thấp và ổn định là bình thường trong một nền kinh tế đang tăng trưởng. Vấn đề chỉ xuất hiện khi lạm phát quá cao, quá thấp (giảm phát) hoặc biến động khó lường.

Lạm phát thường đến từ hai nguồn:

- **Do cầu kéo:** nhu cầu chi tiêu tăng nhanh hơn khả năng sản xuất, thường khi tín dụng và cung tiền tăng mạnh.
- **Do chi phí đẩy:** chi phí đầu vào như xăng dầu, nguyên liệu, lương tăng, doanh nghiệp chuyển chi phí sang giá bán.

## Chỉ số CPI được tính thế nào?

[[CPI]] (chỉ số giá tiêu dùng) theo dõi giá của một **giỏ hàng hoá, dịch vụ** tiêu biểu mà hộ gia đình thường mua. Ở Việt Nam, giỏ CPI gồm 11 nhóm hàng chính như hàng ăn và dịch vụ ăn uống, nhà ở và vật liệu xây dựng, giao thông, giáo dục, y tế… Mỗi nhóm có quyền số (tỷ trọng) khác nhau, phản ánh mức độ chi tiêu của người dân.

Cục Thống kê công bố CPI hằng tháng, vào đầu tháng sau. Ba cách so sánh thường gặp:

| Cách so sánh | Ý nghĩa |
|---|---|
| So với tháng trước | Biến động ngắn hạn, dễ chịu ảnh hưởng mùa vụ (ví dụ dịp Tết) |
| So với cùng kỳ năm trước | Thước đo lạm phát được theo dõi nhiều nhất |
| Bình quân từ đầu năm | Dùng để so với mục tiêu lạm phát cả năm |

## Lạm phát lõi: nhìn xuyên qua nhiễu

Giá xăng dầu hay thực phẩm tươi sống có thể nhảy vọt vì những cú sốc ngắn hạn như thời tiết hay xung đột địa chính trị. **Lạm phát lõi** loại bỏ lương thực thực phẩm tươi sống, năng lượng và các mặt hàng do Nhà nước quản lý giá (như y tế, giáo dục) để phản ánh xu hướng giá nền. Khi lạm phát lõi tăng bền vững, đó là tín hiệu áp lực giá đã lan rộng và ngân hàng trung ương có thể phải hành động.

## Lạm phát tác động đến đầu tư ra sao?

- **Lãi suất:** lạm phát cao khiến NHNN có xu hướng thắt chặt, kéo [[lãi suất điều hành|Lãi suất điều hành]] và lãi suất thị trường đi lên. Đây là kênh tác động mạnh nhất, sẽ được phân tích ở bài 4.
- **Biên lợi nhuận:** doanh nghiệp không chuyển được chi phí tăng sang giá bán sẽ bị thu hẹp biên lợi nhuận.
- **Định giá:** lợi suất thực (lãi suất trừ lạm phát) tăng làm giảm mức định giá hợp lý của cổ phiếu.

> **Ví dụ**
> Khi giá thép, xăng dầu tăng mạnh, doanh nghiệp sản xuất thép có thể hưởng lợi nhờ giá bán cao, trong khi doanh nghiệp xây dựng dùng thép làm đầu vào bị ép biên lợi nhuận. Cùng một con số lạm phát, tác động lên từng ngành có thể trái chiều.
