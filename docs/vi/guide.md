# Hướng dẫn sử dụng Version Helper

[繁體中文](../guide.md) · [简体中文](../zh-CN/guide.md) · [English](../en/guide.md) · [日本語](../ja/guide.md) · [한국어](../ko/guide.md) · [Deutsch](../de/guide.md) · [Español](../es/guide.md) · [Français](../fr/guide.md) · [Italiano](../it/guide.md) · [Português (Brasil)](../pt-BR/guide.md) · [Русский](../ru/guide.md) · **Tiếng Việt** · [ไทย](../th/guide.md) · [Bahasa Indonesia](../id/guide.md) <!-- languages -->

Hướng dẫn này dành cho người dùng Version Helper lần đầu. Bạn không cần biết lập trình hay biết Git, mọi thao tác đều làm bằng chuột.

Những chữ như **“Lưu phiên bản này”** là nút hoặc chữ bạn sẽ thấy trên màn hình. Trên Windows, màn hình gần giống hệt các hình ở đây.

> **Chỉ muốn biết phần cơ bản?** Đọc chương 1 đến chương 4 là bạn có thể bắt đầu. Phần còn lại, khi nào cần hãy đọc.

1. [Ứng dụng giúp được gì cho bạn](#1-ứng-dụng-giúp-được-gì-cho-bạn)
2. [Cài đặt](#2-cài-đặt)
3. [Lần đầu sử dụng](#3-lần-đầu-sử-dụng)
4. [Dùng hằng ngày](#4-dùng-hằng-ngày)
5. [Quay về quá khứ](#5-quay-về-quá-khứ)
6. [Khi sửa hỏng hoặc lưu nhầm](#6-khi-sửa-hỏng-hoặc-lưu-nhầm)
7. [Muốn thử cách khác](#7-muốn-thử-cách-khác)
8. [Sao lưu lên đám mây](#8-sao-lưu-lên-đám-mây)
9. [Câu hỏi thường gặp](#9-câu-hỏi-thường-gặp)
10. [Tóm tắt trong một trang](#10-tóm-tắt-trong-một-trang)

## 1. Ứng dụng giúp được gì cho bạn

Trong thư mục của bạn có phải cũng có “Báo cáo”, “Báo cáo cuối”, “Báo cáo cuối 2” và “Báo cáo cuối thật sự” không?

Với Version Helper, mỗi tệp chỉ cần giữ một bản. Mỗi khi xong một phần việc, hãy bấm **“Lưu phiên bản này”**, ứng dụng sẽ ghi nhớ toàn bộ thư mục đúng như lúc đó. Sau này lỡ sửa hỏng hoặc đổi ý, bạn có thể quay lại bất cứ lúc nào.

Nó giống như điểm lưu trong trò chơi: đã lưu rồi thì cứ thoải mái thử tiếp.

| Từ bạn sẽ gặp | Ý nghĩa |
| --- | --- |
| Thư mục | Nơi bạn để tệp. Version Helper trông coi mọi tệp bên trong. |
| Phiên bản, còn gọi là commit | Một điểm lưu: toàn bộ thư mục đúng như lúc đó. |
| Nhánh (Branch) | Một con đường riêng cho cùng nội dung, nơi bạn có thể yên tâm thử nghiệm. Đến chương 7 mới dùng. |

**Khác gì với cách lưu thông thường?** Khi lưu trong Word, chỉ còn lại nội dung mới nhất. Khi lưu phiên bản trong Version Helper, nội dung của mỗi lần lưu đều được giữ lại. Vì vậy hãy làm cả hai: lưu trong Word trước, rồi lưu phiên bản trong Version Helper.

## 2. Cài đặt

Vào [trang tải xuống](https://github.com/boatman3132/version-helper-for-git/blob/main/docs/vi/README.md#tải-xuống) và tải tệp cài đặt phù hợp với máy của bạn.

### Mac

Bạn cần chip M1 trở lên và macOS 13 trở lên. Nếu không chắc, hãy mở menu Apple ở góc trên bên trái màn hình rồi chọn “Giới thiệu về máy Mac này”. Nếu thấy “Chip” là dùng được. Nếu thấy “Bộ xử lý” thì máy Mac đó hiện chưa dùng được.

1. Mở tệp đã tải và kéo “Version Helper for Git” vào “Ứng dụng”.
2. Mở ứng dụng từ “Ứng dụng”. Máy Mac sẽ báo là ứng dụng chưa được mở. Hãy bấm **“Xong”**, đừng bấm “Chuyển vào Thùng rác”.
3. Mở “Cài đặt hệ thống”, vào “Quyền riêng tư & bảo mật”, cuộn xuống phần “Bảo mật” rồi bấm **“Vẫn mở”**. Nếu được hỏi lại, bấm **“Vẫn mở”** lần nữa và nhập mật khẩu của máy Mac này.

### Windows 10 hoặc 11

1. Bấm đúp vào tệp đã tải, ứng dụng sẽ tự cài đặt và mở ra. Nếu trình duyệt cảnh báo tệp này ít được tải xuống, hãy chọn giữ lại.
2. Nếu hiện màn hình bảo vệ màu xanh dương, bấm **“Thông tin thêm”** (More info), rồi bấm **“Vẫn chạy”** (Run anyway). Nếu không thấy **“Vẫn chạy”**, tức là cài đặt của máy không cho phép và hiện chưa thể cài ứng dụng.

> **Vì sao có cảnh báo bảo mật?** Chỉ phần mềm đã trả phí để có chữ ký của Apple và Microsoft mới mở được mà không bị cảnh báo. Bản dùng thử miễn phí này chưa có chữ ký, nên mỗi lần cài đều phải làm như vậy. Hãy chỉ tải từ trang ở trên.

## 3. Lần đầu sử dụng

Hãy thử với một thư mục để tập trước. Khi đã quen, bạn hãy dùng cho dữ liệu quan trọng.

### Bước 1: Chọn thư mục

Mở Version Helper rồi bấm **“Chọn thư mục”**, hoặc kéo một thư mục vào cửa sổ.

<img src="guide/start.webp" width="760" alt="Màn hình bắt đầu, ở giữa là “Chọn thư mục”">

> Hãy chọn thư mục chỉ chứa một việc, chẳng hạn sổ tay chuyến đi. Đừng chọn cả thư mục “Tài liệu” hay “Màn hình nền”.

### Bước 2: Bắt đầu quản lý

Bấm **“Bắt đầu quản lý”**. Bước này không làm thay đổi tệp nào của bạn.

<img src="guide/begin.webp" width="405" alt="Câu hỏi có muốn bắt đầu quản lý không, góc dưới bên phải là “Bắt đầu quản lý”">

### Bước 3: Lưu phiên bản đầu tiên

Bây giờ bạn sẽ thấy màn hình này. Hãy làm theo các số trong hình:

<img src="guide/first.webp" width="760" alt="Màn hình lưu phiên bản, có đánh dấu danh sách tệp, ô mô tả và “Lưu phiên bản này”">

- ① Mọi tệp trong thư mục đều hiện ở đây và đã được đánh dấu chọn.
- ② Viết một câu mô tả ngắn. Nếu để trống, mô tả sẽ được điền tự động.
- ③ Bấm **“Lưu phiên bản này”**.

Lần đầu lưu, bạn sẽ được hỏi tên để ghi lại ai đã lưu phiên bản. Email có thể để trống. Bấm **“OK”** là xong, những lần sau sẽ không hỏi nữa. Muốn đổi tên, hãy vào **“Cài đặt”**.

Vậy là bạn đã có điểm lưu đầu tiên.

## 4. Dùng hằng ngày

Mỗi lần chỉ cần làm ba việc:

1. Mở tệp như bình thường, chỉnh sửa rồi lưu lại.
2. Quay lại Version Helper. Những tệp đã sửa sẽ tự hiện ra.
3. Viết một câu mô tả ngắn rồi bấm **“Lưu phiên bản này”**.

<img src="guide/save.webp" width="760" alt="Màn hình sau khi sửa tệp, có đánh dấu các tệp đã sửa, nội dung thay đổi, ô mô tả và “Lưu phiên bản này”">

- ① Các tệp đã sửa. Tệp nào chưa muốn lưu lần này thì bỏ dấu chọn.
- ② Những chỗ đã thay đổi. Màu xanh lá là phần thêm vào, màu đỏ là phần đã xóa.
- ③ Mô tả bạn đã thay đổi gì. Viết rõ ràng thì sau này dễ tìm hơn.
- ④ Bấm vào đây là có thêm một điểm lưu. Nếu bạn đã bỏ dấu chọn tệp nào, nút sẽ đổi thành dạng như **“Lưu 1 tệp đã chọn”**. Cứ bấm như bình thường.

**Với Word, Excel và PDF, bạn cũng thấy được chỗ đã thay đổi.** Trong Word, những chữ đã thay đổi được đánh dấu:

<img src="guide/word.webp" width="464" alt="Thay đổi trong kế hoạch.docx: chi phí từ 5.650 Đài tệ thành 5.450 Đài tệ và thêm một đoạn về đăng ký">

Trong Excel, những ô đã thay đổi được đánh dấu. Các ô màu xám không phải do bạn sửa mà là kết quả công thức thay đổi theo:

<img src="guide/excel.webp" width="464" alt="Thay đổi trong chi phí.xlsx: đơn giá chỗ ở từ 3.600 thành 3.200 và thêm một hàng về bảo hiểm">

Trong PDF, những chữ đã thay đổi cũng được đánh dấu, kèm theo số trang:

<img src="guide/pdf.webp" width="464" alt="Thay đổi ở trang 2 của thông tin.pdf: giờ tập trung từ 7:30 thành 7:10 và thêm một câu nhắc mang thẻ bảo hiểm y tế">

Ứng dụng chỉ so sánh chữ và số. Nếu bạn chỉ đổi phông chữ, màu sắc hoặc bố cục, bạn sẽ thấy **“Phần chữ không thay đổi”**.

Nếu bạn thêm một trang ở phần đầu tệp Word hoặc PDF, mọi số trang trong mục lục đều bị dời. Nếu thêm một tài liệu tham khảo, số [3] phía sau sẽ thành [4]. Những số này không phải do bạn sửa nên không được đánh dấu từng chỗ. Ở trên cùng chỉ có một dòng, chẳng hạn **“5 số trang trong mục lục đã thay đổi theo.”**

Có một số tệp chưa xem được chỗ thay đổi, nhưng vẫn được lưu đầy đủ: tệp .doc và .xls kiểu cũ, tệp có mật khẩu và PDF tạo từ bản quét hoặc ảnh chụp (cả trang là một hình, không có chữ bên trong).

**Khi nào nên lưu phiên bản?** Khi xong một phần, trước khi sửa lớn, trước khi giao cho người khác và khi kết thúc ngày làm việc. Lưu nhiều lần cũng không sao.

**Có cần mở ứng dụng suốt không?** Không, khi nào muốn lưu phiên bản hãy mở. Bấm vào thư mục của bạn trong **“Mở gần đây”** để quay lại.

## 5. Quay về quá khứ

Bấm **“Lịch sử”** ở bên trái. Mọi phiên bản đã lưu đều ở đây, mới nhất nằm trên cùng. Bấm vào một phiên bản, bên phải sẽ hiện những tệp đã thay đổi. Bấm vào tên tệp để xem đã thay đổi gì:

<img src="guide/history.webp" width="760" alt="Màn hình lịch sử, có đánh dấu “Đến phiên bản này” và “Lưu một bản sao”">

- Muốn xem toàn bộ thư mục lúc đó, bấm ① **“Đến phiên bản này”**.
- Chỉ muốn lấy lại một tệp, bấm vào tên tệp trước, rồi bấm ② **“Lưu một bản sao”**. Tệp lúc đó được lưu thành một tệp riêng, tệp hiện tại không thay đổi.

> **Trước khi chuyển sang phiên bản khác**, hãy lưu và đóng những tệp đang sửa. Nếu còn thay đổi chưa lưu thành phiên bản, Version Helper sẽ hỏi trước bạn muốn xử lý thế nào.

### Xem trước, rồi mới quyết định

Toàn bộ thư mục tạm thời trở lại như lúc đó. Hãy mở tệp và xem thong thả. Xem xong, chọn một trong ba cách sau:

<img src="guide/travel.webp" width="760" alt="Màn hình sau khi đến một phiên bản cũ, có đánh dấu “Về phiên bản mới nhất”, “Khôi phục phiên bản này” và “Tạo nhánh từ đây”">

| Bạn muốn | Bấm | Kết quả |
| --- | --- | --- |
| Xem xong, trở về hiện tại | ① **“Về phiên bản mới nhất”** | Thư mục trở lại trạng thái mới nhất. |
| Dùng lại nội dung lúc đó | ② **“Khôi phục phiên bản này”** | Thư mục đổi thành nội dung lúc đó và được lưu thành một phiên bản mới. |
| Bắt đầu một việc riêng từ đó | ③ **“Tạo nhánh từ đây”** | Có thêm một con đường mới, nội dung gốc không bị ảnh hưởng. Chương 7 sẽ giải thích về nhánh. |

Cả ba cách đều không làm mất những phiên bản sau đó, nên bạn cứ yên tâm thử.

### Tìm phiên bản bạn cần

Dù có nhiều phiên bản, bạn cũng không cần xem lần lượt. Trong lịch sử, hãy nhập vào ô tìm kiếm ① một từ bạn nhớ, các phiên bản phù hợp sẽ hiện ra. Bấm vào một phiên bản ②, bên phải sẽ mở tệp và đánh dấu từ cần tìm:

<img src="guide/find.webp" width="760" alt="Tìm “Taroko”, có đánh dấu ô tìm kiếm và một phiên bản tìm được">

- **Có thể tìm những gì?** Thẻ, mô tả, tên tệp, người đã lưu và phần chữ được thêm hoặc xóa trong từng phiên bản, kể cả trong tệp Word, Excel và PDF.
- **Chỉ nhớ ngày?** Hãy nhập “24/12”, “tháng 12” hoặc “tuần trước”.
- **Có quá nhiều kết quả?** Nhập thêm một từ nữa, cách nhau bằng dấu cách. Chỉ những phiên bản khớp với tất cả mới hiện ra.

Hình ảnh, PDF quét, bài trình chiếu và tệp .doc, .xls kiểu cũ hãy tìm theo tên tệp.

### Gắn thẻ cho phiên bản quan trọng

Thẻ (Tag) giống như thẻ đánh dấu trang, giúp bạn nhận ra ngay phiên bản quan trọng. Sau khi lưu, bấm vào phiên bản trên cùng trong lịch sử, rồi bấm ① **“Thêm thẻ”**. Nhập tên như “bản-nộp-cô-giáo” và bấm **“Thêm thẻ”** lần nữa.

<img src="guide/tag.webp" width="307" alt="Một phiên bản có thẻ, có đánh dấu “Thêm thẻ” và “Xóa” ở bên phải thẻ">

Muốn gắn thẻ cho phiên bản cũ hơn, hãy bấm **“Đến phiên bản này”** trước, rồi bạn sẽ thấy **“Thêm thẻ”**.

Sau này, bạn có thể tìm bằng cách nhập tên thẻ vào ô tìm kiếm, hoặc chọn **“Phiên bản có thẻ”** ở mục **“Hiện”**.

Thẻ nào không cần nữa, hãy bấm ② **“Xóa”**. Chỉ thẻ bị xóa, phiên bản và tệp của bạn không thay đổi.

## 6. Khi sửa hỏng hoặc lưu nhầm

Trước mỗi việc dưới đây, Version Helper đều hỏi lại để bạn xác nhận, nên không cần lo bấm nhầm.

### Tệp bị sửa hỏng, muốn trở lại như lần lưu trước

Bấm **“Lưu phiên bản”** ở bên trái. Ở bên phải tệp đó, bấm ① **“⋯”**, rồi bấm ② **“Bỏ thay đổi của tệp này…”**.

<img src="guide/undo.webp" width="443" alt="Menu mở ra khi bấm “⋯” ở bên phải tệp, trong đó có “Bỏ thay đổi của tệp này…”">

Nội dung đã bỏ sẽ vào Thùng rác trước, nên nếu đổi ý bạn vẫn lấy lại được.

### Lỡ xóa mất một tệp

Cách làm giống như trên. Tệp đã xóa có ghi **“Đã xóa”**. Bấm **“⋯”**, rồi bấm **“Bỏ thay đổi của tệp này…”**, tệp sẽ trở lại.

### Phiên bản vừa lưu bị sai

Bấm **“Lịch sử”** ở bên trái, bấm vào phiên bản trên cùng, rồi bấm **“Hoàn tác lần lưu này”**. Nội dung các tệp vẫn còn nguyên. Sửa xong, bạn chỉ cần lưu lại.

Phiên bản đã đồng bộ lên đám mây thì không hoàn tác được theo cách này. Hãy đến phiên bản ngay trước đó như trong chương 5, rồi bấm **“Khôi phục phiên bản này”**.

## 7. Muốn thử cách khác

Khi muốn thử viết theo cách khác mà không làm rối nội dung hiện có, hãy tạo một nhánh (Branch).

Hãy hình dung một ngã rẽ. Con đường ban đầu tên là main. Dù bạn thay đổi gì trên đường rẽ, main vẫn giữ nguyên. Nếu kết quả tốt, hãy mang về. Nếu không ưng ý, chỉ cần quay lại main.

### Tạo một nhánh

Bấm **“Nhánh mới”** ở góc trên bên phải, đặt tên, rồi bấm **“Tạo và chuyển sang”**.

<img src="guide/branch.webp" width="405" alt="Cửa sổ tạo nhánh mới, có đánh dấu tên nhánh và “Tạo và chuyển sang”">

Sau đó, cứ sửa tệp và lưu phiên bản như bình thường.

### Đổi sang con đường khác

Bấm **“Nhánh”** ở bên trái, rồi bấm **“Chuyển sang”** (Switch) ở nhánh bạn muốn đến.

Các tệp trong thư mục sẽ đổi thành nội dung của nhánh đó. Nếu thấy phần vừa viết biến mất, trước hết hãy xem **“Nhánh hiện tại”** ở phía trên màn hình đang ghi nhánh nào. Chuyển về nhánh cũ, nội dung sẽ hiện lại.

### Ưng ý rồi thì gộp lại

Bấm **“Nhánh”** ở bên trái:

<img src="guide/merge.webp" width="760" alt="Màn hình nhánh, có đánh dấu hướng gộp và “Bắt đầu gộp”">

- ① Kiểm tra hướng: kết quả của nhánh mới được đưa vào main.
- ② Bấm **“Bắt đầu gộp”** (Merge).

### Hai bên cùng sửa một chỗ

Khi đó, Version Helper sẽ hỏi bạn muốn giữ bên nào:

<img src="guide/conflict.webp" width="760" alt="Màn hình chọn bên muốn giữ, có đánh dấu hai nội dung, “Áp dụng lựa chọn” và “Hoàn tất gộp nhánh”">

- ① Bấm vào bên bạn muốn giữ.
- ② Bấm **“Áp dụng lựa chọn”**.
- ③ Bấm **“Hoàn tất gộp nhánh”**.

Nếu không biết nên chọn bên nào, hãy bấm **“Hủy gộp nhánh và trở lại như ban đầu”**. Nội dung của cả hai bên vẫn còn.

## 8. Sao lưu lên đám mây

Chương này khi nào muốn hãy làm. Khi đã sao lưu, dù máy tính hỏng, bạn vẫn lấy lại được tệp và mọi phiên bản.

1. Tạo tài khoản miễn phí trên [GitHub](https://github.com/signup).
2. Bấm **“Sao lưu đám mây”** ở bên trái, rồi bấm **“Sao lưu bằng GitHub”**.
3. Đặt tên bằng chữ cái không dấu, bấm **“Tạo và tải lên”**, rồi đăng nhập GitHub trong trình duyệt vừa mở.

<img src="guide/cloud.webp" width="760" alt="Màn hình sao lưu đám mây, có đánh dấu “Sao lưu bằng GitHub”">

Từ đó, sau khi lưu phiên bản, thêm hoặc xóa thẻ, hãy bấm **“Đồng bộ”** ở góc trên bên phải để cập nhật đám mây.

> **Người khác có xem được không?** Không, trừ khi bạn đánh dấu **“Công khai cho mọi người xem”**. Khi đã công khai, người khác sẽ thấy mọi phiên bản cũ, cùng với tên và email bạn đã nhập.

**Làm tiếp trên máy khác:** cài Version Helper trên máy mới, bấm **“Tải dự án từ đám mây”** rồi dán địa chỉ của dự án. Khi cần, ứng dụng sẽ yêu cầu bạn đăng nhập GitHub. Địa chỉ nằm trong **“Sao lưu đám mây”** trên máy ban đầu.

## 9. Câu hỏi thường gặp

### Tệp của tôi có bị gửi lên mạng không?

Không. Nội dung chỉ được tải lên khi chính bạn thiết lập sao lưu đám mây. Ứng dụng có kiểm tra trên mạng xem có phiên bản mới không, nhưng chỉ đọc thông tin phiên bản và không bao giờ gửi dữ liệu của bạn.

### Làm sao cập nhật lên phiên bản mới?

Khi có phiên bản mới, ứng dụng sẽ hỏi bạn lúc mở:

<img src="guide/update.webp" width="405" alt="Thông báo có phiên bản mới, có đánh dấu ô tự động cập nhật và nút “Cập nhật”">

Bấm ② **“Cập nhật”**. Trong lúc tải, bạn vẫn dùng bình thường. Khi tải xong, bấm **“Khởi động lại và cập nhật”** để đổi sang phiên bản mới. Tệp, phiên bản và cài đặt của bạn không thay đổi.

Nếu không muốn trả lời mỗi lần, hãy đánh dấu ① trước rồi bấm ②, từ đó ứng dụng sẽ tự cập nhật. Muốn đổi lại, hoặc muốn kiểm tra ngay có phiên bản mới không, hãy đến **“Cập nhật”** ở cuối phần **“Cài đặt”**.

Sau khi cập nhật trên Mac, nếu được hỏi lại có cho ứng dụng dùng những thư mục như “Tài liệu” không, hãy cho phép.

### Dùng được với những tệp nào?

Mọi loại tệp. Với tệp văn bản, hình ảnh, Word, Excel và PDF, bạn xem được thay đổi ngay trong ứng dụng. Những tệp khác cũng được lưu đầy đủ. Tệp rất lớn như video thì không phù hợp lắm, vì mỗi lần sửa lại tốn thêm chừng ấy dung lượng. Ngoài ra, tệp trên 100 MB không thể sao lưu lên GitHub.

### Có thể đổi tên thư mục, di chuyển hoặc chép sang USB không?

Được, mọi phiên bản sẽ đi cùng thư mục. Sau đó chỉ cần chọn lại thư mục. Các phiên bản nằm trong một thư mục ẩn tên là “.git” bên trong, xin đừng xóa nó.

### Có thể để trong iCloud, OneDrive hoặc Dropbox không?

Tốt nhất là không, nhất là khi bạn dùng trên hai máy. Các dịch vụ này tự di chuyển tệp và đôi khi làm hỏng lịch sử phiên bản. Để sao lưu, hãy dùng cách trong chương 8.

### Tôi nhập sai tên, có đổi được không?

Được. Bấm **“Cài đặt”** ở góc dưới bên trái, sửa **“Tên của bạn”** rồi bấm **“Áp dụng”**. Những phiên bản lưu từ lúc này sẽ dùng tên mới. Phiên bản cũ không thay đổi.

Nếu chỉ phiên bản mới nhất bị sai tên, hãy dùng **“Hoàn tác lần lưu này”** trong chương 6 để rút lại rồi lưu lần nữa, phiên bản đó sẽ có tên mới.

### Có đổi sang ngôn ngữ khác được không?

Được. Có tiếng Trung phồn thể, tiếng Trung giản thể, tiếng Anh, tiếng Nhật, tiếng Hàn, tiếng Đức, tiếng Tây Ban Nha, tiếng Pháp, tiếng Ý, tiếng Bồ Đào Nha (Brazil), tiếng Nga, tiếng Việt, tiếng Thái và tiếng Indonesia. Bấm **“Cài đặt”** ở góc dưới bên trái, chọn ở mục **“Ngôn ngữ”** trên cùng, rồi bấm **“Áp dụng”**. Màn hình sẽ đổi ngay. Khi chưa chọn thư mục, bạn cũng có thể đổi ở cuối màn hình bắt đầu.

Chỉ chữ trên màn hình thay đổi. Tệp, thẻ và những mô tả bạn đã viết vẫn giữ nguyên. Hướng dẫn này cũng có đủ các ngôn ngữ đó, bạn có thể đổi ở đầu bản web.

### “Chế độ Git đầy đủ” là gì?

Chế độ này dành cho người đã quen với Git, có thêm nhiều chức năng nâng cao. Nếu màn hình bỗng trở nên phức tạp, hãy bấm **“Cài đặt”** ở góc dưới bên trái, chọn **“Chế độ đơn giản”** rồi bấm **“Áp dụng”** để trở lại như cũ. Tệp của bạn không bị ảnh hưởng.

### Không muốn dùng nữa thì sao?

Chỉ cần gỡ ứng dụng. Mọi tệp của bạn vẫn ở nguyên chỗ cũ.

### Gặp vấn đề thì hỏi ai?

Hãy cho chúng tôi biết trên [trang báo lỗi](https://github.com/boatman3132/version-helper-for-git/issues) bạn đã làm gì và thấy thông báo gì (cần có tài khoản GitHub).

## 10. Tóm tắt trong một trang

| Tôi muốn | Ở đâu | Bấm gì | Trong Git |
| --- | --- | --- | --- |
| Ghi nhớ trạng thái hiện tại | Lưu phiên bản | **“Lưu phiên bản này”** | Commit |
| Xem lại trạng thái trước đây | Lịch sử | **“Đến phiên bản này”** | Checkout |
| Trở về hiện tại | Thông báo màu vàng phía trên | **“Về phiên bản mới nhất”** | Switch |
| Dùng lại nội dung cũ | Lịch sử, đến phiên bản đó trước | **“Khôi phục phiên bản này”** | Restore |
| Bắt đầu riêng từ phiên bản cũ | Lịch sử, đến phiên bản đó trước | **“Tạo nhánh từ đây”** | Branch |
| Chỉ lấy lại một tệp cũ | Lịch sử, bấm tên tệp trước | **“Lưu một bản sao”** | Show |
| Lấy lại tệp bị sửa hỏng hoặc bị xóa | Lưu phiên bản, ⋯ bên phải tệp | **“Bỏ thay đổi của tệp này…”** | Restore |
| Hoàn tác phiên bản vừa lưu sai | Lịch sử, phiên bản trên cùng | **“Hoàn tác lần lưu này”** | Undo |
| Tìm một phiên bản | Lịch sử | Ô tìm kiếm phía trên | Log |
| Đặt tên cho phiên bản quan trọng | Lịch sử | **“Thêm thẻ”** | Tag |
| Bỏ thẻ | Lịch sử, bên phải thẻ | **“Xóa”** | Tag |
| Mở một con đường để thử cách khác | Góc trên bên phải | **“Nhánh mới”** | Branch |
| Đổi sang con đường khác | Nhánh | **“Chuyển sang”** | Switch |
| Mang kết quả về | Nhánh | **“Bắt đầu gộp”** | Merge |
| Cập nhật bản sao lưu trên đám mây | Góc trên bên phải | **“Đồng bộ”** | Sync |
| Đổi tên của mình hoặc ngôn ngữ | Góc dưới bên trái | **“Cài đặt”** | Config |
