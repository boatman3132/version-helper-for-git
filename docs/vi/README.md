# Version Helper for Git

[繁體中文](../../README.md) · [简体中文](../zh-CN/README.md) · [English](../en/README.md) · [日本語](../ja/README.md) · [한국어](../ko/README.md) · [Deutsch](../de/README.md) · [Español](../es/README.md) · [Français](../fr/README.md) · [Italiano](../it/README.md) · [Português (Brasil)](../pt-BR/README.md) · [Русский](../ru/README.md) · **Tiếng Việt** · [ไทย](../th/README.md) · [Bahasa Indonesia](../id/README.md) <!-- languages -->

Giữ lại mọi phiên bản của thư mục và quay về quá khứ bất cứ lúc nào. Ứng dụng dành cho người hoàn toàn không biết lập trình: mọi thao tác đều làm bằng chuột, không cần gõ lệnh nào.

Không cần lưu “bản cuối”, “bản cuối 2”, “bản cuối thật sự” nữa. Lỡ sửa hỏng thì trở lại như trước. Muốn thử cách khác cũng không sợ làm rối tệp gốc.

## Tải xuống

| Máy của bạn | Tệp cài đặt |
| --- | --- |
| Mac (chip Apple M1 trở lên, macOS 13 trở lên) | **[Tải bản cho Mac](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-mac-arm64.dmg)** (185 MB) |
| Windows 10 hoặc 11 (64 bit) | **[Tải bản cho Windows](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-win-x64.exe)** (153 MB) |

Ứng dụng miễn phí và không cần cài riêng Git. Hiện chưa hỗ trợ máy Mac dùng chip Intel.

Có thể đổi màn hình sang 14 ngôn ngữ: 繁體中文, 简体中文, English, 日本語, 한국어, Deutsch, Español, Français, Italiano, Português (Brasil), Русский, Tiếng Việt, ไทย, Bahasa Indonesia. Lần đầu mở, ứng dụng dùng ngôn ngữ của máy, sau đó bạn có thể đổi trong “Cài đặt”.

**Bạn dùng lần đầu?** Hãy làm theo [hướng dẫn có hình](guide.md) từng bước, bắt đầu từ cài đặt. Bạn cũng có thể [tải bản PDF](https://github.com/boatman3132/version-helper-for-git/raw/main/docs/vi/VersionHelper-guide.pdf) để in hoặc gửi cho người khác.

> **Đây là bản dùng thử.** Lần đầu, hãy thử với một thư mục để tập trước. Bản Windows đã được xác nhận trên máy thật là cài đặt và tự động cập nhật được, nhưng các chức năng khác chưa được kiểm tra đầy đủ. Nếu gặp vấn đề, hãy [cho chúng tôi biết](https://github.com/boatman3132/version-helper-for-git/issues).

![Lịch sử: mọi phiên bản đã lưu đều nằm ở đây, có thể quay lại xem bất cứ lúc nào](history.webp)

### Cài đặt trên Mac

1. Mở tệp đã tải và kéo “Version Helper for Git” vào “Ứng dụng”.
2. Mở ứng dụng từ “Ứng dụng”. Máy Mac sẽ báo là ứng dụng chưa được mở. Hãy bấm **“Xong”**, đừng bấm “Chuyển vào Thùng rác”.
3. Mở “Cài đặt hệ thống”, vào “Quyền riêng tư & bảo mật”, cuộn xuống phần “Bảo mật” rồi bấm **“Vẫn mở”**. Nếu được hỏi lại, bấm **“Vẫn mở”** lần nữa và nhập mật khẩu của máy Mac này.

Chỉ cần làm như vậy ở lần mở đầu tiên sau mỗi lần cài đặt.

### Cài đặt trên Windows

1. Bấm đúp vào tệp đã tải, ứng dụng sẽ tự cài đặt và mở ra. Nếu trình duyệt cảnh báo tệp này ít được tải xuống, hãy chọn giữ lại.
2. Nếu hiện màn hình bảo vệ màu xanh dương, bấm **“Thông tin thêm”** (More info), rồi bấm **“Vẫn chạy”** (Run anyway).
3. Sau này, bạn cũng có thể bấm chuột phải vào bất kỳ thư mục nào và chọn “Mở bằng Version Helper” (trên Windows 11, hãy bấm mục cuối cùng của menu để hiện thêm tùy chọn).

Một số máy Windows 11 đang bật Smart App Control. Tính năng này chặn hẳn phần mềm chưa có chữ ký và không có nút **“Vẫn chạy”**. Hiện chưa thể cài ứng dụng trên những máy như vậy.

### Vì sao có cảnh báo bảo mật?

Chỉ phần mềm đã trả phí để có chữ ký nhà phát triển của Apple và Microsoft mới mở được mà không bị cảnh báo. Bản dùng thử miễn phí này chưa có chữ ký. Hãy chỉ tải từ trang này. Toàn bộ mã nguồn đều công khai ở đây, nếu chưa yên tâm, bạn có thể nhờ người biết lập trình xem giúp.

### Cập nhật

Khi có phiên bản mới, ứng dụng sẽ hỏi bạn lúc mở. Bấm “Cập nhật”, ứng dụng sẽ tự tải và đổi sang phiên bản mới. Dự án và cài đặt vẫn được giữ lại. Bạn cũng có thể chọn luôn tự động cập nhật, hoặc tắt việc kiểm tra trong “Cài đặt”.

Phiên bản 0.3.1 trở về trước chưa có chức năng này. Hãy tải tệp cài đặt mới và cài lại một lần.

## Bắt đầu sử dụng

1. Chọn hoặc kéo một thư mục vào, rồi bấm “Bắt đầu quản lý”.
2. Sau khi sửa tệp, xem chỗ đã thay đổi trong “Lưu phiên bản”, viết một câu mô tả, rồi bấm “Lưu phiên bản này”. Lần đầu sẽ hỏi tên bạn, sau này có thể đổi trong “Cài đặt”.
3. Muốn quay về quá khứ, hãy chọn một phiên bản trong “Lịch sử” và bấm “Đến phiên bản này” để xem lúc đó như thế nào. Xem xong, bạn có thể trở về phiên bản mới nhất. Nếu chắc chắn muốn dùng lại nội dung lúc đó, bấm “Khôi phục phiên bản này”.
4. Bạn có thể gắn thẻ cho phiên bản quan trọng. Khi có nhiều phiên bản, hãy tìm trong “Lịch sử”: thẻ, mô tả, tên tệp, ngày hoặc nội dung đã thay đổi đều tìm được, kể cả chữ trong tệp Word, Excel và PDF.

Hình của từng bước, cùng cách dùng nhánh, hoàn tác và sao lưu đám mây, đều có trong [hướng dẫn](guide.md).

![Lưu phiên bản: bên trái là các tệp đã sửa, bên phải là nội dung thay đổi](save.webp)

Với tệp văn bản, hình ảnh, Word (.docx), Excel (.xlsx) và PDF, bạn thấy ngay chỗ đã thay đổi. Word và PDF đánh dấu những chữ đã thay đổi, còn Excel cho biết ô nào đổi từ giá trị gì sang giá trị gì:

<img src="guide/excel.webp" width="464" alt="Thay đổi trong chi phí.xlsx: đơn giá chỗ ở từ 3.600 thành 3.200 và thêm một hàng về bảo hiểm">

Tệp của bạn luôn ở trên máy của bạn, ứng dụng không thu thập dữ liệu nào. Nội dung chỉ được tải lên khi chính bạn thiết lập “Sao lưu đám mây”, và chỉ đến nơi bạn chỉ định. Ứng dụng có kiểm tra trên GitHub xem có phiên bản mới không, nhưng chỉ đọc thông tin phiên bản. Bạn có thể tắt việc này trong “Cài đặt”.

## Hai chế độ

Bấm “Cài đặt” ở góc dưới bên trái để đổi chế độ (phím tắt: Command + dấu phẩy trên Mac, Ctrl + dấu phẩy trên Windows). Hai chế độ dùng chung một lịch sử, nên đổi lúc nào cũng được mà không ảnh hưởng đến tệp.

- **Chế độ đơn giản** (mặc định): chỉ có những chức năng hay dùng nhất, không cần biết Git.
- **Chế độ Git đầy đủ**: có mọi chức năng của chế độ đơn giản, thêm các chức năng nâng cao như chọn tệp để commit, cất tạm thay đổi và rebase, cũng đều làm bằng chuột.

![Cài đặt: đổi tên, chọn chế độ và quyết định cách cập nhật khi có phiên bản mới](modes.webp)

<details>
<summary>Bảng chức năng (kèm thuật ngữ Git)</summary>

Có ở cả hai chế độ:

| Trong ứng dụng | Trong Git |
| --- | --- |
| Bắt đầu quản lý (nhánh chính tên là main) | init（主分支為 main） |
| Lưu phiên bản này (có thể chọn tệp) | add + commit |
| Bỏ thay đổi (nội dung vào Thùng rác trước) | restore |
| Hoàn tác lần lưu gần nhất | reset --soft |
| Đến phiên bản này | checkout |
| Khôi phục phiên bản này (lưu thành phiên bản mới, không xóa lịch sử) | restore + commit |
| Tạo, chuyển, đổi tên, xóa nhánh | branch / switch |
| Gộp nhánh và chọn từng phần muốn giữ | merge |
| Lịch sử theo dòng thời gian và sơ đồ | log --graph |
| Tìm trong lịch sử (thẻ, mô tả, tên tệp, ngày, nội dung đã thay đổi) | log --grep / -S |
| Lưu một bản sao của tệp cũ | show |
| Thêm, xóa thẻ (khi đồng bộ, đám mây cũng được cập nhật) | tag / tag -d |
| Bỏ qua tệp | .gitignore |
| Sao lưu đám mây, đồng bộ, tải dự án | remote / fetch / merge / push / clone |

Chỉ có ở chế độ Git đầy đủ:

| Trong ứng dụng | Trong Git |
| --- | --- |
| Chọn để commit và bỏ chọn (cả tệp hoặc một phần) | stage / unstage / hunk |
| Thêm vào commit gần nhất | commit --amend |
| Cất tạm thay đổi và lấy lại | stash |
| Chọn cách gộp (kể cả gộp thành một commit) | merge --no-ff / --ff / --squash |
| Rebase nhánh | rebase |
| Sắp xếp commit: đổi mô tả, đổi thứ tự, gộp vào commit trước, bỏ | rebase -i |
| Áp dụng vào nhánh hiện tại | cherry-pick |
| Đảo ngược commit này | revert |
| Đặt lại về đây (ba cách) | reset --soft / --mixed / --hard |
| Fetch, pull, push, push bắt buộc | fetch / pull / push / push --force-with-lease |
| Nhiều kho từ xa, push thẻ, xóa nhánh và thẻ trên kho từ xa | remote / push --tags / push --delete |
| Nhật ký thao tác (lấy lại được commit không còn thuộc nhánh nào) | reflog |
| Xem ai đã sửa từng dòng, lịch sử của một tệp | blame / log |

Không bao gồm: mô-đun con (submodule), nhiều thư mục làm việc (worktree), tìm kiếm nhị phân (bisect), chọn từng dòng để commit, cửa sổ nhập lệnh.

</details>

## Gặp vấn đề hoặc có góp ý

Vào [trang báo lỗi](https://github.com/boatman3132/version-helper-for-git/issues), bấm “New issue” và viết bạn đã làm gì, thấy thông báo gì (cần có tài khoản GitHub). Trước khi chụp màn hình, hãy kiểm tra để không lộ nội dung riêng tư.

## Giấy phép

Mã nguồn dùng [giấy phép MIT](../../LICENSE), ai cũng có thể sử dụng, sửa đổi và phân phối lại. Git và các phần mềm khác đi kèm trong tệp cài đặt có giấy phép riêng, xem [giấy phép phần mềm bên thứ ba](../../THIRD-PARTY-NOTICES.md).

Đây không phải phần mềm chính thức của Git và không liên quan đến dự án Git. Git and the Git logo are either registered trademarks or trademarks of Software Freedom Conservancy, Inc., corporate home of the Git Project, in the United States and/or other countries.

## Dành cho nhà phát triển

- `npm install`, `npm start`: chế độ phát triển (lần chạy đầu sẽ tự tải Electron)
- `npm test`: kiểm thử các chức năng cốt lõi
- `npm run test:ui`: kiểm thử bằng cách điều khiển cửa sổ thật bằng chuột (đặt `APP` để kiểm thử ứng dụng đã đóng gói)
- `npm run test:random`: thay đổi tệp và bấm các chức năng một cách ngẫu nhiên, kiểm tra không mất nội dung và không bị kẹt
- `npm run docs`: làm theo hướng dẫn trên cửa sổ thật bằng cả 14 ngôn ngữ, chụp lại hình cho README và hướng dẫn, rồi tạo PDF. Thêm mã ngôn ngữ để chỉ làm một số ngôn ngữ, ví dụ `npm run docs -- en ja`
- Thêm `LIKE_WINDOWS=1` vào ba phần kiểm thử trên để dùng giá trị mặc định của Git đi kèm bản Windows
- `npm run test:update`: cập nhật thật một lần ứng dụng Mac đã đóng gói (cần đóng gói trước)
- `npm run build`: kiểm thử, đóng gói bản Mac và Windows vào `dist/`, kiểm tra hai bên có cùng mã nguồn, rồi chạy tự động cập nhật một lần (cần máy Mac dùng chip Apple)
- Sau khi đã chạy một lần, trên Mac có thể bấm đúp `開啟測試版.command` để vừa sửa vừa thử. Khi mã nguồn thay đổi, ứng dụng tự cập nhật và trở lại thư mục cũ. Thư mục được mở là thật, nên hãy dùng thư mục để tập

`src/core` là các thao tác Git, tìm kiếm và tự động cập nhật, `src/main` là cửa sổ và chức năng hệ thống, `src/renderer` là màn hình. `src/lang` là bản dịch, mỗi ngôn ngữ một tệp, bên trái là nguyên văn, bên phải là bản dịch. Sau khi sửa, chạy `npm test` để kiểm tra có thiếu gì không. Các tệp `full.js` trong `core` và `renderer` là phần thêm của chế độ Git đầy đủ. Bản Mac và Windows dùng chung toàn bộ mã nguồn.
