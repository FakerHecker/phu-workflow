# phu-workflow

[English](README.md) · **Tiếng Việt** · [MIT](LICENSE)

**Giúp AI hiểu yêu cầu, viết code và kiểm tra xem thay đổi có hoạt động đúng trước khi bàn giao.**

```text
Hiểu yêu cầu       →  Thực hiện       →  Kiểm chứng
Làm rõ nghiệp vụ      Viết code          Thử luồng thật
Lập kế hoạch          Sửa lỗi            Review độc lập
Đánh giá rủi ro       Thêm test          Báo kết quả
```

## Tại sao cần phu-workflow?

Sửa một dòng CSS và sửa lỗi hoàn tiền hai lần có đáng tốn cùng một khoản kiểm thử? Với CSS, hãy kiểm tra màn hình bị ảnh hưởng. Với hoàn tiền, phải thử gửi lại yêu cầu sau khi mất kết nối và xác nhận số dư chỉ thay đổi một lần.

phu-workflow hướng dẫn AI chỉ đọc tài liệu liên quan, chọn cách kiểm tra theo rủi ro và dừng khi sửa mãi không được. Mục tiêu là giảm **chi phí cho mỗi việc đạt yêu cầu**. Xem cách đo ở mục **Benchmark**.

## Bạn muốn làm gì?

Ví dụ trong Pi với bản đầy đủ. Dùng `/skill:phu-workflow` để áp dụng cả quy trình. Gọi riêng một skill khi chỉ cần bước đó. Với công cụ khác, chọn skill theo tên.

| Nhu cầu | Lệnh trong Pi |
|---|---|
| Xây dựng tính năng | `/skill:phu-workflow Thêm bộ lọc đơn hàng theo trạng thái.` |
| Lập kế hoạch | `/skill:phu-workflow Chỉ lập kế hoạch thêm thanh toán. Chưa sửa file.` |
| Tìm nguyên nhân lỗi | `/skill:phu-diagnose Vì sao tải lại trang làm mất giỏ hàng?` |
| Review code | `/skill:phu-review So sánh nhánh này với main, chỉ rõ lỗi và dòng liên quan.` |
| Kiểm chứng thực tế | `/skill:phu-real-test Thử đăng nhập đúng và sai mật khẩu trên trình duyệt.` |
| Rà rủi ro | `/skill:phu-production-gaps Nếu gửi yêu cầu hoàn tiền hai lần thì sao?` |
| Tiếp nhận dự án | `/skill:phu-onboard Tìm điểm khởi chạy và cách chạy test.` |
| Xây dựng giao diện | `/skill:phu-frontend Lên bố cục trang đơn hàng trên điện thoại.` |
| Phân tích nghiệp vụ | `/skill:phu-requirements Viết tiêu chí nghiệm thu cho việc hủy đơn.` |
| Cứu dự án | `/skill:phu-rescue Tìm phần dễ gây lỗi nhất trước khi đề xuất viết lại.` |

## Cài đặt

Dùng Python 3.9+ từ thư mục chứa `install.py`. Thay `PROJECT` bằng đường dẫn dự án. Chọn **một** lệnh, thêm `--dry-run` để xem trước. Thử `--profile core` nếu chỉ cần bộ lập trình cơ bản.

| Công cụ | Lệnh | Cách gọi trong phiên mới |
|---|---|---|
| Codex | `python install.py PROJECT --host codex` | `$phu-workflow` rồi nhập yêu cầu |
| Claude Code | `python install.py PROJECT --host claude` | `/phu-workflow` |
| Antigravity | `python install.py PROJECT --host antigravity` | Yêu cầu dùng skill `phu-workflow` |
| Pi | `python install.py PROJECT --host pi --with-pi` | `/skill:phu-workflow` và `/workflow status` |
| Agent khác | `python install.py PROJECT --host portable` | Dùng câu lệnh bên dưới |

> Đọc và áp dụng `agent-guides/skills/phu-workflow/SKILL.md` cho yêu cầu sau. Chỉ mở hướng dẫn liên quan. Nếu thiếu công cụ kiểm tra, báo rõ phần chưa kiểm. Yêu cầu: …

Không cần Python nếu agent đọc được thư mục mã nguồn: chỉ đến `skills/phu-workflow/SKILL.md` và giữ các thư mục bên cạnh. Nếu agent chỉ nhận văn bản, dán nội dung file và các hướng dẫn cần thiết vào cuộc trò chuyện. Đừng coi việc dán hướng dẫn là đã chạy kiểm thử.

Codex và Antigravity dùng chung `.agents/skills` nên chỉ cài một lần trong cùng dự án. Claude Code dùng `.claude/skills`, Pi dùng `.pi/skills`. Nếu phiên bản của bạn đọc đường dẫn khác, truyền thẳng thư mục skill, ví dụ `python install.py PROJECT/.agent/skills`. Trình cài từ chối tên đã tồn tại, không sửa luật dự án.

**Chỉ Pi:** bỏ `--with-pi` nếu chỉ muốn skill. Muốn cài cho tài khoản Pi, dùng `python install.py ~/.pi/agent/skills --with-pi`. Đọc mã trước khi cho phép chạy extension. Không nạp hai extension cùng đăng ký `/workflow`. Xem [chế độ, quota và giới hạn](docs/architecture.md). Các agent khác dùng hướng dẫn Markdown, không tự có checkpoint hay vòng sửa của Pi.

| Thêm vào lệnh cài | Nội dung ngoài skill điều phối |
|---|---|
| `--profile core` | 13 hướng dẫn lập trình |
| `--profile frontend` | Core và 15 hướng dẫn giao diện |
| `--profile project` | Core và 10 hướng dẫn dự án |
| `--profile full` (mặc định) | Cả 38 hướng dẫn |

## Workflow

Với câu hỏi đơn giản, AI trả lời trực tiếp, không mở danh mục skill hay chạy quy trình kiểm tra thay đổi. Nếu bạn yêu cầu sửa thêm, AI chọn mức rủi ro cao nhất theo yêu cầu và các tệp liên quan.

| Mức rủi ro | Ví dụ | Cần kiểm tra |
|---|---|---|
| Rất thấp | Sửa lỗi chính tả không đổi hành vi | Đối chiếu phần thay đổi cuối với yêu cầu |
| Thấp | Sửa tài liệu | Đối chiếu bản cuối với yêu cầu |
| Trung bình | Sửa giỏ hàng | Thử thêm luồng thật và một trường hợp biên |
| Cao | Hoàn tiền, phân quyền | Kiểm tra thêm quy tắc nghiệp vụ và review độc lập |

Sau mỗi lần sửa, AI phải kiểm tra lại. Chỉ thử sửa tiếp khi có kiểm tra thất bại hoặc đã tái hiện lỗi và có giả thuyết mới. Giới hạn là một vòng sửa thêm ở mức rất thấp và thấp, hai vòng ở mức khác. Thiếu bằng chứng thì kiểm chứng, không sửa thêm. Nếu bị chặn, AI báo lý do. Skill chỉ hướng dẫn AI; ứng dụng chạy AI quyết định có tự gọi thêm lượt hay không.

## Model và quyền

| Vai trò | Trách nhiệm |
|---|---|
| Model chính | Lập kế hoạch, thực hiện và báo những gì đã kiểm tra |
| Reviewer độc lập | Kiểm tra bản thay đổi cuối cho việc rủi ro cao khi được cấp quyền |

Bạn chọn model và nhà cung cấp trong công cụ đang dùng. Nếu thiếu reviewer, trạng thái là **chờ review**. Extension Pi không tự thuê reviewer, không cài Git hook và không cấp quyền cho agent.

## Benchmark

Các số liệu dưới đây được đo trước khi thêm mức rất thấp và liên kết trực tiếp đến hướng dẫn. Chưa đo lại phiên bản hiện tại.

### Chỉ nạp skill điều phối có tiết kiệm không?

Trên hai bài Node.js, chỉ nạp skill điều phối giảm **51,9% token đầu vào ở lượt đầu** và **14,8% tổng chi phí ước tính** so với nạp đủ bộ. Chi phí vẫn gấp **1,99 lần** Pi không skill và thời gian không giảm.

| Cấu hình Pi | Token đầu vào lượt đầu (trung bình) | Tổng giây | Tổng USD ước tính | Ca CLI đạt |
|---|---:|---:|---:|---:|
| Không skill | 1.365 | 58,24 | 0,105550 | 12/12 |
| Nạp đủ bộ | 4.262 | 92,92 | 0,246781 | 12/12 |
| Chỉ skill điều phối | 2.048 | 93,72 | 0,210221 | 12/12 |

Mỗi cấu hình chạy một lần mỗi bài trong phiên Pi mới với `openai-codex/gpt-6.3-astra` (medium), cùng đề và quyền, tắt extension và luật cá nhân. Sáu ca kiểm tra phân trang theo con trỏ (kể cả khi đã xóa dòng mốc), sáu ca tìm khoảng trống lịch (kể cả lịch chồng nhau). Bộ chấm chạy CLI riêng. Cả hai lượt chỉ nạp skill điều phối vẫn đọc `phu-tdd` và `phu-real-test`. Mẫu nhỏ, không đo chi phí nghiệm thu.

### Ba tác vụ nhỏ: Pi không skill và bản đầy đủ

**Cả hai cấu hình qua 3/3 ca kiểm tra kỹ thuật.** Chi phí ước tính mỗi ca qua kiểm tra là 0,0348 USD với Pi không skill và 0,0993 USD với phu-workflow (**gấp 2,85 lần**). Đây chưa phải chi phí cho mỗi việc đủ điều kiện bàn giao.

| Tình huống | Pi không skill (giây / USD) | phu-workflow (giây / USD) |
|---|---:|---:|
| Sửa lỗi hoàn tiền trùng | 28,69 / 0,045918 | 44,66 / 0,124898 |
| Thêm bộ lọc đơn hàng | 25,05 / 0,037305 | 39,75 / 0,108517 |
| Review bản sửa giỏ hàng | 11,59 / 0,021256 | 17,88 / 0,064614 |
| **Tổng** | **65,33 / 0,104479** | **102,29 / 0,298029** |

Sáu phiên Pi mới dùng `openai-codex/gpt-6.3-astra` (medium), mỗi cấu hình chạy một lần mỗi ca với cùng dữ liệu giả, yêu cầu và quyền. Tắt extension và luật cá nhân. Chỉ bên phu-workflow nạp bộ skill đầy đủ và gọi skill điều phối. Thời gian tính cả khởi động Pi. USD là ước tính từ Pi, không phải hóa đơn, không gồm chấm bài hay review tài liệu.

Kiểm tra Node riêng xác nhận gửi lại trong cùng phiên hoặc sau khi nạp lại JSON không cộng tiền hai lần. Bộ lọc giữ thứ tự và trả danh sách rỗng khi không có kết quả. Cả hai bản review đều chỉ đúng hai lỗi ở `cart.js:3`: không xóa được phần tử đầu và xóa nhầm phần tử cuối khi không tìm thấy ID. AI chấm bài đối chiếu nội dung review riêng vì bộ chấm tự động chỉ kiểm tra bản diff không đổi.

Điểm chỉ tính kết quả kỹ thuật. Hai bên đều không được giao việc cho agent khác. phu-workflow báo ca hoàn tiền **còn chờ review độc lập**. Một lượt mỗi ca chưa đủ để kết luận về dự án lớn hoặc chi phí dài hạn.

## Tài liệu

[Cài đặt](install.py) · [Quy trình](skills/phu-workflow/SKILL.md) · [38 hướng dẫn](skills/phu-workflow/catalog.md) · [Model và quyền](docs/architecture.md) · [Kiểm thử, cập nhật và gỡ cài đặt](docs/architecture.md)

## Nguồn gốc và ghi nhận

phu-workflow đúc kết cách tác giả làm việc với Pi. Bộ công cụ gốc có dùng [mattpocock/skills](https://github.com/mattpocock/skills), [emilkowalski/skills](https://github.com/emilkowalski/skills) và [chrome-devtools-axi](https://github.com/kunchenguid/chrome-devtools-axi). Các hướng dẫn trong bản chia sẻ được viết mới, không phân phối lại các bộ skill đó. [Nguồn và phạm vi giấy phép](THIRD-PARTY-NOTICES.md).
