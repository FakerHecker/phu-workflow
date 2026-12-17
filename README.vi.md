# phu-workflow

[English](README.md) · **Tiếng Việt** · [MIT](LICENSE)

**Từ một yêu cầu đến prototype chạy được.** phu-workflow hướng dẫn trợ lý lập trình chọn luồng cần làm trước, nối giao diện với xử lý thật và kiểm tra kết quả trước khi bàn giao.

> Dùng phu-workflow tạo ứng dụng theo dõi sách trên điện thoại và máy tính. Cho phép thêm sách, đánh dấu đã đọc, tìm kiếm và lọc theo trạng thái. Không nhận tên sách trống. Tải lại trang vẫn còn dữ liệu. Chạy thử và báo rõ phần đã kiểm tra.

Mốc đầu tiên là thêm một cuốn sách, tải lại trang và tìm thấy đúng cuốn đó. Sau đó AI hoàn thiện các thao tác còn lại, thử dữ liệu sai và kiểm tra toàn bộ luồng. Hiện thông báo “Đã lưu” chưa đủ để kết luận dữ liệu được lưu. [Đề bài và 8 bước nghiệm thu](examples/one-shot-prototype.md).

> **Đối chứng A/B thực tế (cùng đề bài ứng dụng theo dõi sách, Pi sạch, `gpt-6.3-astra`):** Cả hai nhánh đều qua 4/4 test tự viết, nhưng khi chạy bài kiểm tra độc lập mở 2 tab thêm sách song song, nhánh không dùng skill **bị mất dữ liệu** (`["Book B"]`, mất `Book A`). Nhánh dùng `phu-workflow` tự mở duy nhất guide `phu-prototype`, **giữ đủ cả 2 quyển** (`["Book B", "Book A"]` nhờ lưu per-book key + đồng bộ `storage`), bổ sung CSP và điều khiển focus bàn phím, đồng thời ghi rõ phần giao diện chưa kiểm trên trình duyệt thật — chỉ tốn thêm **+$0,038** (~$0,203 so với ~$0,165, `n=1`). Xem chi tiết ở mục **Benchmark** bên dưới.

“Một yêu cầu” không có nghĩa là một lượt gọi model hay chắc chắn thành công. AI vẫn phải hỏi khi thiếu quyết định quan trọng hoặc quyền thực hiện, đồng thời báo rõ phần mô phỏng và phần chưa kiểm chứng.

## Vì sao nên dùng phu-workflow?

- **Bắt được lỗi sản phẩm thật, không dừng ở unit test xanh:** Các hướng dẫn buộc AI kiểm tra lưu dữ liệu sau reload, ghi đồng thời 2 tab, đầu vào sai, phục hồi sau lỗi và khả năng truy cập.
- **Bàn giao trung thực:** Trước khi báo xong, AI lập bảng đối chiếu từng yêu cầu với bằng chứng lệnh/test đã chạy. Phần nào chưa chạy được (như mở trình duyệt thật hoặc gọi reviewer độc lập) phải ghi rõ **chưa kiểm** hoặc **chờ review**, không báo qua loa là đạt.
- **Kiểm soát theo mức rủi ro:** Câu hỏi thường trả lời thẳng; sửa nhỏ đi luồng `Lite`; các bài liên quan đến tiền, xác thực, phân quyền, migration và sổ cái giữ nguyên mức `Strict` kể cả khi chạy với fixture offline.
- **Gọn ngữ cảnh, dùng được trên mọi công cụ:** 42 hướng dẫn con ẩn khỏi việc model tự gọi (`disable-model-invocation: true`), chỉ nạp khi thật sự cần. Chạy tốt trên Codex, Claude Code, Pi, Antigravity và các agent đọc Markdown khác.
- **Minh bạch khi nào KHÔNG cần dùng:** Với sửa lỗi nhỏ mức Standard (một hàm độc lập có SPEC rõ), chạy agent trực tiếp không cần skill rẻ hơn mà kết quả tương đương. `phu-workflow` phát huy rõ nhất cho prototype hoàn chỉnh, luồng UI/trạng thái nhiều bước và thay đổi rủi ro cao.

## Có sẵn trong mọi bản cài

- [Prototype](skills/phu-prototype/SKILL.md): xác định việc người dùng cần làm, dựng một luồng hoạt động trước khi mở rộng.
- [UI/UX](skills/phu-ui-ux/SKILL.md): chọn bố cục, kiểu chữ và cặp màu. Tra 194 bảng màu của UI/UX Pro Max ngay trên máy bằng `python skills/phu-ui-ux/palette.py "reading tracker"`.
- [Anti-slop](skills/phu-antislop/SKILL.md): rà nội dung bịa đặt, trang trí thừa và nút bấm không hoạt động. Cho phép dữ liệu mẫu có ghi chú rõ.
- [Backend](skills/phu-backend/SKILL.md): kiểm tra đầu vào, lưu dữ liệu, xử lý lỗi và thử lại khi cần.

Chỉ cần trợ lý lập trình và model đang dùng. Bốn hướng dẫn trên không đòi cài thêm bộ thiết kế, extension Pi hay khóa API riêng.

## Thử ngay không cần cài đặt

Giải nén ZIP, giữ nguyên các thư mục con và gửi cho trợ lý có quyền đọc tệp:

> Đọc và áp dụng `<đường-dẫn-phu-workflow>/skills/phu-workflow/SKILL.md`. Tạo ứng dụng theo dõi sách có tìm kiếm, trạng thái đã đọc và lưu dữ liệu sau khi tải lại. Chạy thử và báo phần chưa kiểm.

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
| Pi | `python install.py PROJECT --host pi` | `/skill:phu-workflow` |
| Agent khác | `python install.py PROJECT --host portable` | Dùng câu lệnh bên dưới |

> Đọc và áp dụng `agent-guides/skills/phu-workflow/SKILL.md` cho yêu cầu sau. Chỉ mở hướng dẫn liên quan. Nếu thiếu công cụ kiểm tra, báo rõ phần chưa kiểm. Yêu cầu: …

Không cần Python nếu agent đọc được thư mục mã nguồn: chỉ đến `skills/phu-workflow/SKILL.md` và giữ các thư mục bên cạnh. Nếu agent chỉ nhận văn bản, dán nội dung file và các hướng dẫn cần thiết vào cuộc trò chuyện. Đừng coi việc dán hướng dẫn là đã chạy kiểm thử.

Codex và Antigravity dùng chung `.agents/skills` nên chỉ cài một lần trong cùng dự án. Claude Code dùng `.claude/skills`, Pi dùng `.pi/skills`. Nếu phiên bản của bạn đọc đường dẫn khác, truyền thẳng thư mục skill, ví dụ `python install.py PROJECT/.agent/skills`. Trình cài từ chối tên đã tồn tại, không sửa luật dự án.

Gọi `phu-workflow` tường minh. 42 skill con bị ẩn khỏi việc model tự gọi; skill điều phối sẽ mở chúng khi cần, và bạn vẫn gọi riêng được theo tên. Với sửa lỗi nhỏ mức Standard, như một hàm có SPEC rõ, hãy chạy agent không kèm skill: trong thử nghiệm, skill làm tăng chi phí mà chất lượng không đổi.

**Chỉ Pi:** không khuyến nghị mặc định, vì trong các lần so sánh trên Pi, extension làm tăng chi phí mà chưa cho kết quả tốt hơn. Nếu vẫn muốn, thêm `--with-pi` ngay lần cài đầu để dùng extension theo dõi kiểm thử. Mở phiên mới và chạy `/workflow status`. Muốn cài cho tài khoản Pi, dùng `python install.py ~/.pi/agent/skills --with-pi`. Đọc mã trước khi cho phép chạy extension. Không nạp hai extension cùng đăng ký `/workflow`. Xem [chế độ, quota và giới hạn](docs/architecture.md). Các agent khác dùng hướng dẫn Markdown, không tự có checkpoint hay vòng sửa của Pi.

| Thêm vào lệnh cài | Nội dung ngoài skill điều phối |
|---|---|
| `--profile core` | 17 hướng dẫn cốt lõi |
| `--profile frontend` | Core và 15 hướng dẫn giao diện |
| `--profile project` | Core và 10 hướng dẫn dự án |
| `--profile full` (mặc định) | Cả 42 hướng dẫn |

## Workflow

Với câu hỏi đơn giản, AI trả lời trực tiếp, không mở danh mục skill hay chạy quy trình kiểm tra thay đổi. Nếu bạn yêu cầu sửa thêm, AI chọn mức rủi ro cao nhất theo yêu cầu và các tệp liên quan.

| Mức rủi ro | Ví dụ | Cần kiểm tra |
|---|---|---|
| Lite | Sửa chính tả, tài liệu, CSS nhỏ không đổi hành vi | Đối chiếu phần thay đổi cuối với yêu cầu |
| Standard | Sửa giỏ hàng, CRUD, API | Thêm test hồi quy và đối chiếu kết quả với yêu cầu |
| Strict | Hoàn tiền, phân quyền, migration, dữ liệu khó phục hồi | Thử luồng thật và một trường hợp biên, kiểm tra quy tắc nghiệp vụ và review độc lập |

Với ứng dụng mới, hãy chạy từ điểm vào của người dùng, thử luồng chính, lỗi và phục hồi, sau đó mở lại dữ liệu đã lưu. Thử dữ liệu mẫu an toàn trước khi kết luận chưa kiểm được. Độ phức tạp không làm giảm mức rủi ro hay cấp thêm quyền. Không cần nạp hướng dẫn backend chỉ để lưu một tùy chọn cục bộ.

Sau mỗi lần sửa, AI phải kiểm tra lại. Chỉ thử sửa tiếp khi có kiểm tra thất bại hoặc đã tái hiện lỗi và có giả thuyết mới. Giới hạn là một vòng sửa thêm ở mức Lite, hai vòng ở mức khác. Thiếu bằng chứng thì kiểm chứng, không sửa thêm. Nếu bị chặn, AI báo lý do. Skill chỉ hướng dẫn AI; ứng dụng chạy AI quyết định có tự gọi thêm lượt hay không.

## Model và quyền

| Vai trò | Trách nhiệm |
|---|---|
| Model chính | Lập kế hoạch, thực hiện và báo những gì đã kiểm tra |
| Reviewer độc lập | Kiểm tra bản thay đổi cuối cho việc rủi ro cao khi được cấp quyền |

Bạn chọn model và nhà cung cấp trong công cụ đang dùng. Nếu thiếu reviewer, trạng thái là **chờ review**. Extension Pi không tự thuê reviewer, không cài Git hook và không cấp quyền cho agent.

## Benchmark

### Đối chứng A/B: Prototype ứng dụng theo dõi sách (bản v2 hiện tại)

Cùng một đề bài ([đề bài one-shot prototype](examples/one-shot-prototype.md)), chạy một lượt mỗi nhánh trong môi trường Pi sạch hoàn toàn (`--offline --no-extensions --no-skills --no-mcp --no-context-files --no-themes --no-prompt-templates --no-session`, `PI_WORKFLOW=off`) với model `openai-codex/gpt-6.3-astra` (`thinking: low`):

| Hạng mục | Pi sạch (không skill) | Pi sạch + `phu-workflow` |
|---|---:|---:|
| Thời gian / Lượt / Tool calls | 74,7s / 5 / 4 | 87,2s / 6 / 6 |
| Tổng tokens / USD ước tính | 22.930 / $0,1650 | 36.596 / $0,2028 (+$0,038) |
| Guide con đã mở | Không | Chỉ `phu-prototype` |
| Test hồi quy tự viết (`node --test`) | 4/4 đạt | 4/4 đạt |
| **Probe độc lập 2 tab ghi song song** | **THẤT BẠI** — `["Book B"]` (mất `Book A`) | **ĐẠT** — `["Book B", "Book A"]` |
| Chất lượng sản phẩm bổ sung | Ghi đè nguyên mảng, không đồng bộ `storage`, không CSP, không `:focus-visible`, nhập trắng im lặng | Per-book key + `window.onstorage`, có CSP, `:focus-visible`, giữ focus khi toggle, giữ input khi lưu lỗi, bảng `Requirement \| Result` báo rõ UI chưa kiểm trên trình duyệt thật |

*Lưu ý phạm vi:* Đây là phép đối chứng đơn lượt có kiểm soát (`n=1`), chưa mở trình duyệt thật kiểm thị giác hai bản đầu ra. Kết quả cho thấy quy trình ngăn được lỗi mất dữ liệu thực tế với chi phí tăng thêm rất nhỏ, không phải cam kết thống kê cho mọi bài toán.

### Các đánh giá khác và bộ benchmark

- **So sánh bán phần 30 ca (`openai-codex/gpt-6.1-terra`, medium):** Trên 23 ca hoàn tất ở cả 3 nhánh, bản v2 giảm **~10%** chi phí ước tính so với bản trước và giảm số lần đọc thừa skill điều phối đã nạp sẵn từ **8 xuống 0**, đạt 16/16 fixture tự động và gắn cờ chờ review độc lập ở cả 3 ca nhạy cảm. Chính bài kiểm tra 2 tab bổ sung sau đợt đo này đã tạo ra kết quả đạt ở trên. [Xem báo cáo chi tiết](docs/terra-checkpoint.md).
- **Thử nghiệm ứng dụng tài chính cá nhân (bản Pi ban đầu):** Đạt **92/100** khi chấm mù độc lập (19/20 UI/UX, 5/5 accessibility và bàn giao, 11/11 test Node). [Xem báo cáo pilot](docs/pilot.md).
- **Tự chạy so sánh trên model của bạn:** [Bộ 30 đề và quy trình chạy](docs/benchmark.md) (mặc định chỉ in kế hoạch; khi chạy thật sẽ tốn phí model và chạy mã vừa tạo trong môi trường dùng một lần).

<details>
<summary>Số liệu so sánh chi phí lịch sử trên Pi (trước bản v2)</summary>

Các số liệu dưới đây được đo trước khi chuyển sang định tuyến v2, ẩn các hướng dẫn con (`disable-model-invocation: true`) và thêm liên kết trực tiếp. Chúng giải thích vì sao gói ẩn các skill con và khuyến nghị bỏ qua workflow với các bài sửa một hàm đơn giản.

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

</details>

## Tài liệu

[Cài đặt](install.py) · [Quy trình](skills/phu-workflow/SKILL.md) · [42 hướng dẫn](skills/phu-workflow/catalog.md) · [Model và quyền](docs/architecture.md) · [Kiểm thử, cập nhật và gỡ cài đặt](docs/architecture.md)

## Nguồn gốc và ghi nhận

Gói này có dữ liệu bảng màu từ UI/UX Pro Max và một số quy tắc biên soạn từ Anti-slop. Mỗi nguồn có thông báo MIT riêng. [Nguồn, tác giả và phạm vi giấy phép](THIRD-PARTY-NOTICES.md).
