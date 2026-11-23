# Bốn hướng funny/meme có chất Việt Nam

Cập nhật 21/11/2026. Xem trực tiếp tại `/mascot/`. Đây là bốn hướng tạo hình độc lập để so sánh, chưa tự chọn một hướng thay cho bộ V2 đang dùng trên website.

| Hướng | Hình dáng và nhịp hài | Chất Việt | Câu mẫu | Hợp nhất với |
|---|---|---|---|---|
| Hội trà đá | Sóc mặt bè, mắt lim dim, rất tỉnh; Khỉ cuống vì nhóm chat | Ghế nhựa thấp, trà đá, sổ ô ly | “Ừ, nhóm chat bảo. Thế nguồn đâu?” | Truyện đôi bạn, cộng đồng, nội dung đều đặn |
| Team bàn cuối | Thân dài, đầu ngang, lông mày linh hoạt, bạn chăm học đối lập bạn tự tin | Túi vải, sổ ô ly, thẻ học | “Khỉ khoanh rất chắc. Chắc là cần đọc lại.” | Sinh viên, quiz, hoạt động ở trường |
| Tan ca chưa tan FOMO | Dáng ngồi công sở, liếc mắt, quầng mắt nhẹ | Cà phê phin, bánh mì, thẻ nhân viên | “Mở sổ trước. Mở app sau.” | Người mới đi làm, bài tâm lý và thói quen |
| Khỉ tấu hài, Sóc tỉnh queo | Đầu rộng, thân nhỏ, nét dày; Khỉ diễn rất lố, Sóc hầu như không đổi mặt | Túi đeo chéo, cách nói bạn bè và phản ứng khi đọc nhóm chat | “Niềm tin đầy pin. Dữ kiện đâu?” | Sticker, meme phản ứng, clip hài ngắn |

Hướng trà đá gần đời sống và dễ kể chuyện dài. Hướng tỉnh queo có tương phản mạnh hơn cho meme. Hướng bàn cuối hợp đối tượng sinh viên; hướng tan ca hợp người mới đi làm. Đây là nhận xét thiết kế trên các bản phác vừa tạo, không phải kết quả khảo sát người dùng.

## Những điểm giữ DSC

- DSóC vẫn xanh Emerald, má và bụng mint, tai chỏm và đuôi hai thanh biểu đồ.
- Khỉ vẫn cam, mặt tim màu kem, ba sợi tóc, kính và đuôi xoắn.
- Pine, Emerald, Mint và viền xanh DSC xuất hiện nhất quán. Logo DSC gốc được dàn ngoài ảnh trong hệ website/huy hiệu, không nhờ GPT viết lại logo.
- Hai bạn đi cùng nhau; DSóC giúp Khỉ hiểu, không biến Khỉ thành đối tượng bị làm nhục.
- Hài bằng hành vi vội, nhóm chat và độ tự tin. Không đùa trên tiền mất thật, không hứa “về bờ”, không dùng mã thật.

## Đã chuẩn bị để xem và dùng thử

- Bốn ảnh phác cặp đôi, lời thoại và mô tả riêng cho mỗi hướng.
- Trang so sánh có nút chọn hướng xem trước, tải ảnh và dùng được bằng bàn phím.
- Bộ V2 tham chiếu: hai bảng bốn góc, hai bảng 12 biểu cảm, tám cảnh bổ sung, bốn phiên bản mỗi nhân vật và hai mẫu đầu 32px.
- 16 nhóm dáng được xuất PNG riêng; 16 sticker PNG 512×512 có alpha, dàn chữ Việt sau khi tạo ảnh, kèm hai file ZIP.
- Bốn truyện phác, mỗi truyện bốn khung, dùng hình V2 hiện tại. Lời thoại nằm trong `content/mascot-comics.yaml`.

Các ảnh vẫn là raster phác GPT. Một số góc nghiêng có hướng đuôi/phụ kiện cần designer chỉnh, mép sticker còn cần rà trước khi in. Chưa coi là bộ nhận diện vector chính thức hay bộ sticker đã duyệt để phát hành trên Zalo/Messenger.

## Tệp

- Ảnh nguồn: `docs/mascot/options/`, `docs/mascot/reference/`.
- Ảnh web và file tải: `static/img/mascot/options/`, `reference/`, `stickers/`, `poses/`, `versions/`.
- Caption và cấu hình: `content/mascot-options.yaml`, `mascot-stickers.yaml`, `mascot-comics.yaml`.
- Công cụ: built-in GPT `image_gen`. Prompt: `docs/mascot/prompts-vn.json`.
- Xuất file lặp lại: `python3 assets-build/export_mascot.py`.
