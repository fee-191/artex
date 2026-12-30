export const GUIDE_MD = `# Hướng dẫn dùng ARTEX

---

## Checklist nhanh

Trước khi tạo task:

1. Có văn bản uỷ quyền và phạm vi rõ ràng (domain/IP được phép, domain/IP cấm).
2. Đã chốt mức độ cho phép: chỉ chứng minh lỗ hổng (PoC) hay khai thác đến cùng.

Ngay sau khi tạo task, vào Task Detail, tab Overview:

3. Bật "Target gate (approve outbound network targets)".
4. Kiểm tra "Turbo mode" đang tắt. Turbo bật sẽ vô hiệu hoá Target gate.
5. Đặt \`noise_profile\` phù hợp. Hệ thống thật dùng \`quiet\` hoặc \`balanced\`, không dùng \`off\`.

Trong lúc chạy:

6. Goal của wave hiện tại phải hẹp và cụ thể, không mô tả chung chung.
7. Không để task chạy nhiều giờ không có người theo dõi.
8. Target mới chưa duyệt sẽ tự bị từ chối sau khoảng 5 phút nếu không phản hồi.

Trước khi báo cáo một finding:

9. Tự tay xác minh lại PoC (xem phần 5).

---

## 1. ARTEX là gì

ARTEX là agent AI tự chủ thực hiện pentest: tự lập kế hoạch, tự thực thi trong sandbox cô lập, tự ghi nhận phát hiện. Khác với máy quét lỗ hổng dựa trên signature (Nessus, Nuclei), ARTEX chủ động khai thác thử theo cách một pentester con người làm việc.

ARTEX không thay thế được các trường hợp sau.

1. Báo cáo pentest chính thức từ bên thứ ba độc lập khi đối tác hoặc chuẩn tuân thủ yêu cầu (PCI-DSS, SOC2).
2. Kiểm thử mã nguồn ứng dụng di động. ARTEX chỉ chạm tới API/backend mà app gọi, không phân tích APK/IPA.
3. Social engineering và bảo mật vật lý.
4. Phân tích hạ tầng mạng nội bộ phức tạp (Active Directory, kernel) cần chuyên gia hạ tầng.

Phạm vi phù hợp: tự kiểm thử liên tục cho web app và API của sản phẩm được giao, thay cho việc thuê ngoài mỗi lần cần kiểm tra.

---

## 2. Nguyên tắc bắt buộc

1. Phải có uỷ quyền bằng văn bản trước khi nhắm vào bất kỳ domain/IP nào không phải của chính mình, kể cả hệ thống nội bộ công ty.
2. Chốt phạm vi trước khi tạo task: domain/IP được phép, domain/IP cấm tuyệt đối.
3. Chốt mức độ khai thác cho phép trước khi bắt đầu.
4. Luôn có người theo dõi. Dừng và đọc lại sau mỗi wave.
5. Nếu phát hiện dấu hiệu hệ thống đã bị xâm nhập thật, không phải do ARTEX gây ra, dừng ngay và báo cho người phụ trách xử lý sự cố. Đây không còn là pentest.

---

## 3. Khái niệm

| Khái niệm | Giải thích |
|---|---|
| Task / Conversation | Một phiên làm việc của agent. |
| Goal | Mục tiêu giao cho agent, viết bằng ngôn ngữ tự nhiên. |
| Constraint | Giới hạn hoặc điều cấm trong phạm vi task. |
| Scope | Danh sách tài sản (domain/IP/endpoint) agent được phép chạm thật. |
| Target gate | Cổng duyệt thủ công cho tài sản mới. Vị trí: Task Detail, tab Overview, không có ở form tạo task. Mặc định tắt. Target chưa duyệt tự bị từ chối sau khoảng 5 phút. |
| Turbo mode | Switch nằm cạnh Target gate. Bật Turbo nghĩa là agent tự duyệt mọi target mới thay người vận hành, làm Target gate mất tác dụng dù vẫn hiển thị đang bật. Phải để tắt. |
| noise_profile | Tốc độ gửi request tới mục tiêu: off, quiet, balanced, aggressive. Mặc định off (không giới hạn). |
| Budget (token/turn) | Ngân sách chi phí cho một task hoặc một intent. Hết ngân sách thì dừng dù chưa xong việc. Nên cấp nhỏ cho wave đầu, xin thêm khi cần, thay vì cấp sẵn ngân sách lớn. |
| Wave | Một đợt với mục tiêu hẹp trong cùng một task. Cách làm đúng là nhiều wave nhỏ. |
| Intent / Hint | Công cụ để lái agent sang hướng mới trong cùng task, không cần làm lại recon. |
| record_fact | Agent ghi lại thông tin và tài sản tìm được trong lúc chạy. |
| report_finding | Agent ghi nhận một lỗ hổng cụ thể, là đơn vị tổng hợp thành báo cáo cuối. |

---

## 4. Quy trình vận hành

Bước 0. Chuẩn bị ngoài hệ thống: xác nhận uỷ quyền, phạm vi, mức độ cho phép.

Bước 1. Tạo task. Vào Task Detail, tab Overview. Bật Target gate. Xác nhận Turbo mode tắt. Đặt noise_profile phù hợp. Không cấp hết ngân sách cho wave đầu.

Bước 2. Wave 1, chỉ recon, không khai thác. Goal mẫu:

> Liệt kê subdomain, endpoint API, công nghệ nền của [TÊN_SẢN_PHẨM] trong phạm vi [DOMAIN_ĐƯỢC_PHÉP]. Chỉ recon passive/light, không gửi payload tấn công, không brute force. Ghi mọi tài sản tìm được qua record_fact.

Thêm constraint: domain cụ thể được phép, cấm domain khác, cấm làm chậm hoặc quá tải hệ thống.

Bước 3. Dừng, đọc facts. Nếu agent đề xuất tài sản mới, duyệt thủ công từng mục thực sự liên quan. Số tài sản tăng bất thường không có lý do là dấu hiệu lan man (phần 7.1), cần thu hẹp scope.

Bước 4. Từ wave 2, nhắm cụ thể. Dùng add_intent hoặc add_hint trỏ vào các endpoint/chức năng đã tìm ở wave trước. Không lặp lại recon toàn bộ.

Bước 5. Lặp lại bước 3 và 4 cho từng lớp chức năng (xác thực, business logic, injection) đến khi đủ hoặc hết ngân sách hợp lý.

Bước 6. Tổng hợp báo cáo. Nếu chỉ cần danh sách lỗi nội bộ, thêm vào goal cuối: tổng hợp finding theo định dạng endpoint, cách tái hiện, mức độ ảnh hưởng.

### So sánh goal

| Goal kém | Goal đạt chuẩn |
|---|---|
| Kiểm thử bảo mật toàn bộ hệ thống X | Liệt kê subdomain và công nghệ nền của X, chỉ recon, không khai thác |
| Tìm lỗ hổng trong API | Kiểm tra 3 endpoint /api/auth/*, /api/user/*, /api/payment/* về xác thực và IDOR |
| Thâm nhập sâu nhất có thể | Xác minh có bypass được MFA ở luồng đăng nhập không, dừng khi xác minh được |
| Không nêu giới hạn | Không DoS, không brute force quá 2 request/giây, chỉ domain staging.x.com |

Dấu hiệu goal kém: không có domain hoặc endpoint cụ thể, không nêu giới hạn, dùng động từ chung chung như "kiểm thử" hoặc "audit" mà không nói rõ đối tượng.

---

## 5. Thư viện use-case

Thay \`[...]\` bằng thông tin thật của hệ thống đang kiểm thử.

### 5.1 Website công khai, không đăng nhập

Áp dụng cho landing page, trang tin tức, microsite.

Goal: Kiểm tra [DOMAIN] về injection (XSS, SQLi nếu có form/search), lộ thông tin nhạy cảm (.env, .git, backup), thiếu header bảo mật. Không test DoS.

### 5.2 Web app có đăng nhập

Áp dụng cho dashboard nội bộ, SaaS, portal khách hàng.

Goal: Trên [DOMAIN], dùng tài khoản test [thông tin đăng nhập], kiểm tra IDOR, broken access control giữa các role, session fixation và thời hạn phiên.

Đây là nhóm lỗi phổ biến và tác động cao nhất ở web app nội bộ, nên ưu tiên trước injection.

### 5.3 REST/GraphQL API

Goal: Liệt kê endpoint API của [DOMAIN]/api. Kiểm tra thiếu xác thực, mass assignment (field lạ như is_admin=true), rate limit. Với GraphQL, kiểm tra introspection công khai và query lồng sâu.

Nếu có file OpenAPI/Swagger hoặc schema GraphQL, đưa vào add_task_scope trước khi chạy để tiết kiệm thời gian recon.

### 5.4 Xác thực, đăng nhập, OTP, quên mật khẩu

Goal: Kiểm tra luồng đăng nhập, quên mật khẩu, OTP của [DOMAIN]. Token reset có đoán được hoặc hết hạn đúng không, OTP có giới hạn số lần thử, đổi email/mật khẩu có yêu cầu xác thực lại, có bypass MFA được không.

Nhóm lỗi này thường có impact cao nhất, nên làm sớm trong quá trình kiểm thử.

### 5.5 Admin panel, CMS

Goal: Kiểm tra [DOMAIN]/admin. Có lộ ra ngoài không cần VPN, mật khẩu mặc định, file upload có kiểm tra loại file, SSRF qua chức năng fetch URL/preview.

Admin panel lộ ra internet là rủi ro nghiêm trọng kể cả khi chưa tìm thấy lỗi cụ thể.

### 5.6 E-commerce, thanh toán

Goal: Kiểm tra logic giỏ hàng và thanh toán ở [DOMAIN]. Có sửa được giá hoặc số lượng âm từ client, mã giảm giá dùng lại nhiều lần qua race condition, bước xác nhận thanh toán có tin dữ liệu từ client. Không thực hiện giao dịch bằng tiền thật.

Luôn dùng môi trường sandbox của cổng thanh toán.

### 5.7 Webhook, tích hợp bên thứ ba

Goal: Kiểm tra endpoint webhook của [DOMAIN]. Có xác minh chữ ký và nguồn gửi, có giả mạo request để kích hoạt hành động, SSRF qua URL callback do người dùng cấu hình.

### 5.8 Hạ tầng lộ ra ngoài

Áp dụng cho subdomain, cổng mở, cloud storage public.

Goal: Quét subdomain của [DOMAIN_GỐC]. Tìm subdomain trỏ tới dịch vụ đã ngừng (subdomain takeover), cổng dịch vụ không cần thiết mở ra ngoài, bucket cloud để public.

Đây là dạng dễ lan man nhất do phạm vi mở rộng theo wildcard. Luôn giới hạn rõ \`*.domain.com\` nào được phép trước khi chạy.

### 5.9 API phục vụ app di động

Goal: Kiểm tra API backend mà app [TÊN_APP] gọi tới, tại [DOMAIN]/api. Endpoint có kiểm tra quyền theo user hiện tại, có bypass được cơ chế chỉ cho phép gọi từ app (API key hardcode, cert pinning giả) để gọi trực tiếp.

ARTEX không phân tích file APK/IPA của app. Phần này chỉ test API, kiểm thử mã nguồn app di động cần pipeline riêng, ngoài phạm vi tài liệu này.

### 5.10 Hệ thống nội bộ, sau VPN/firewall

Dùng goal tương tự mục 5.2 và 5.3, thêm constraint: chỉ test qua kết nối nội bộ đã được cấp, không bypass VPN/firewall để vào.

Nếu ARTEX chạy trên máy không có đường vào mạng nội bộ đó, task sẽ không test được gì. Xác nhận đường kết nối trước khi tạo task.

### 5.11 Có sẵn mã nguồn

Thuộc phạm vi công cụ đọc mã tĩnh, không phải ARTEX. ARTEX kiểm thử từ bên ngoài (black-box), công cụ đọc source tập trung lỗi nhìn thấy trong code (white-box). Hai hướng bổ sung cho nhau.

---

## 6. Đánh giá finding

Mức độ nghiêm trọng:

1. Critical/High: có thể chiếm quyền, truy cập dữ liệu người khác, ảnh hưởng giao dịch thật. Báo sửa ngay, không đợi lịch sprint.
2. Medium: rò rỉ thông tin không nhạy cảm trực tiếp, hoặc cần điều kiện khó mới khai thác được. Đưa vào backlog ưu tiên gần.
3. Low/Info: thiếu header bảo mật, lộ thông tin version. Sửa khi tiện.

Nguyên tắc bắt buộc: tự tay xác minh lại PoC trước khi báo cho dev hoặc đối tác. ARTEX đưa bằng chứng thật kèm finding nhưng có thể hiểu sai ngữ cảnh nghiệp vụ.

Cách xác minh PoC:

1. Mở finding, lấy request/response mẫu trong phần bằng chứng.
2. Chạy lại đúng request đó, qua Chrome DevTools (tab Network, Copy as cURL) hoặc dán thẳng lệnh curl ARTEX cung cấp vào terminal.
3. So sánh kết quả với mô tả finding.
4. Nếu không tái hiện được, đánh dấu nghi ngờ, không báo cho dev khi chưa xác nhận.

---

## 7. Các lỗi thường gặp

### 7.1 Goal quá rộng

Dấu hiệu: số tài sản tăng liên tục mà không có finding tương ứng. Tăng ngân sách không giúp hội tụ, chỉ mở rộng phạm vi khám phá. Xử lý: quay lại phần 4, chia nhỏ wave, thu hẹp goal.

### 7.2 Quên bật Target gate, hoặc Turbo mode vẫn đang bật

Target gate mặc định tắt và nằm ở Task Detail, tab Overview, không phải lúc tạo task. Turbo mode nằm cạnh Target gate trên UI, dễ bật nhầm hoặc bị bỏ sót. Turbo bật làm Target gate mất tác dụng dù vẫn hiển thị đang bật. Luôn kiểm tra cả hai: Target gate bật, Turbo tắt.

### 7.3 noise_profile để off khi test hệ thống thật đang vận hành

off nghĩa là gửi request không giới hạn, có thể làm chậm hoặc quá tải hệ thống đang phục vụ người dùng thật. Chỉ dùng off cho mục tiêu lab riêng.

### 7.4 Để task chạy nhiều giờ không giám sát

Agent có thể đi sai hướng hoặc lặp vòng. Quay lại kiểm tra sau mỗi wave.

### 7.5 Nhầm lẫn giữa agent từ chối thực hiện và lỗi hệ thống

Một số model LLM tự chặn yêu cầu nghe giống tấn công chủ động dù task hợp pháp. Đây là giới hạn của model, không phải lỗi cấu hình. Nếu agent liên tục báo không thể thực hiện dù goal hợp lệ, cân nhắc đổi model, không cố viết lại goal nhiều lần.

### 7.6 Task hoặc worker bị kẹt

Dấu hiệu: task dừng không rõ lý do dù ngân sách còn nhiều. Thường là container cũ còn sót lại, không phải agent dừng việc. Cần kiểm tra và dọn hạ tầng, không nên đổi goal.

### 7.7 Vượt khung giờ đã cam kết

ARTEX không tự biết giờ hành chính hay cửa sổ bảo trì. Nếu có giới hạn giờ test theo hợp đồng, dùng nút Pause ở trang Tasks để dừng đúng giờ.

---

## 8. Khi nào cần thuê đơn vị chuyên nghiệp

1. Đối tác hoặc chuẩn tuân thủ yêu cầu báo cáo pentest từ bên thứ ba độc lập (PCI-DSS, SOC2, ISO27001).
2. Cần test social engineering.
3. Cần test bảo mật vật lý.
4. Cần kiểm thử mã nguồn ứng dụng di động (phân tích APK/IPA, runtime instrumentation).
5. Hạ tầng phức tạp cần chuyên gia sâu (Active Directory, kernel, mạng nội bộ nhiều lớp).
6. Nghi ngờ hệ thống đã bị xâm nhập thật. Đây là xử lý sự cố, không phải pentest, cần quy trình khác.

---

## 9. Thuật ngữ

| Thuật ngữ | Ý nghĩa |
|---|---|
| Target gate | Cổng duyệt tài sản mới, ở Task Detail, tab Overview. Mặc định tắt, tự chối sau khoảng 5 phút nếu không duyệt. |
| Turbo mode | Switch cạnh Target gate, bật nghĩa là tự động duyệt, làm Target gate mất tác dụng. |
| noise_profile | Tốc độ request: off, quiet, balanced, aggressive. |
| ARTEX_SANDBOX=required | Mọi hành động chạy trong container cô lập, không chạy trực tiếp trên máy chủ. |
| ARTEX_TASK_BUDGET_TOKENS/TURNS | Ngân sách tối đa cho cả task. |
| ARTEX_INTENT_BUDGET_TOKENS/TURNS | Ngân sách tối đa cho một intent/wave. |
| add_intent, add_hint | Công cụ lái agent sang hướng mới trong cùng task. |
| record_fact | Agent ghi thông tin tìm được. |
| report_finding | Agent ghi nhận một lỗ hổng cụ thể. |
| Pause (trang Tasks) | Dừng khẩn cấp một task đang chạy. |

---

## 10. Câu hỏi thường gặp

Agent báo từ chối hoặc dừng giữa chừng không rõ lý do, dù goal hợp lệ.
Nguyên nhân thường gặp là model LLM tự chặn (phần 7.5), không phải lỗi scope hay cấu hình. Cân nhắc đổi model.

Task không chạy được gì, mọi request bị egress chặn.
Bình thường nếu Target gate đang bật và scope chưa được duyệt. Vào duyệt đề xuất scope nếu đúng phạm vi cho phép.

Cần dừng ngay lập tức.
Trang Tasks, chọn task, bấm Pause.

Chi phí hoặc ngân sách tăng bất thường nhanh.
Dấu hiệu lan man (phần 7.1) hoặc một wave đang lặp vòng không hiệu quả. Pause, đọc facts, thu hẹp goal rồi chạy tiếp.

Finding báo ra nghe không hợp lý.
Luôn tự xác minh PoC trước khi tin (phần 6). Model có thể hiểu sai ngữ cảnh nghiệp vụ riêng của sản phẩm.
`;
