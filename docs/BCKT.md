# BÁO CÁO KỸ THUẬT DỰ ÁN (BÁO CÁO FINAL MÔN HỌC)

> **Thông tin học phần & dự án:**
> - **Đơn vị đào tạo:** Học viện Công nghệ Bưu chính Viễn thông — Khoa Công nghệ Thông tin 1
> - **Học phần:** Kỹ thuật Lập trình Hướng đối tượng (`INT14103`)
> - **Giảng viên hướng dẫn (GVHD):** Nguyễn Hoàng Anh
> - **Sinh viên thực hiện:** Lê Hoàng Minh Trung — **MSSV:** `K23DTCN062` — **Lớp:** `D23TXCN02-K`
> - **Tên đề tài:** Hệ thống Quản lý Đơn hàng Đa kênh Thông minh (**ODOMS** — *Omnichannel Distributed Order Management System*)
> - **Hình thức thực hiện:** Dự án cá nhân toàn phần (01 thành viên)
> - **Phiên bản mã nguồn nghiệm thu:** `v50` (`?v=20261124_v50`)
> - **Kho lưu trữ GitHub (Public):** `https://github.com/ptitminhtrung/odoms.git` (Nhánh chính: `main`)
> - **Địa chỉ triển khai trực tuyến (Vercel):** `https://odoms.vercel.app`
> - **Ngày cập nhật báo cáo:** `09/12/2026`

---

## PHẦN 1: TÀI LIỆU KỸ THUẬT MÔ TẢ CHỨC NĂNG

### 1.1. Danh sách chức năng thực hiện

#### 1.1.1. Phân tách Tác nhân (Actors) và Ma trận Phân quyền RBAC

Bám sát hồ sơ đăng ký đề tài môn học (`Dang_Ky_De_Tai_OOP_INT14103_K23DTCN062_LeHoangMinhTrung.docx`), hệ thống ODOMS phân tách quyền truy cập theo mô hình **2 tác nhân nghiệp vụ chính (Actors)** được cài đặt bằng ma trận phân quyền chi tiết `Xem (view) | Thao tác (act)` trên 9 phân hệ chức năng và 6 tùy chọn trang Cài đặt:

1. **Quản trị viên (`Admin`):**
   - Đại diện chuẩn trên hệ thống: **`USR-010`** (*Họ tên:* `Admin`, *Vai trò:* `Quản trị hệ thống`, *Phòng ban:* `Phòng Vận hành Đa kênh`, *Ca làm việc:* `Ca Hành chính (08:00 - 17:00)`, `isRoot: true`).
   - Toàn quyền quản trị trên mọi phân hệ nghiệp vụ, quản lý vòng đời nhân sự (`Thêm / Sửa / Khóa có thời hạn / Xóa / Cấp lại mật khẩu / Thu hồi thiết bị tin cậy / Xem kênh nhận mã xác thực`), phê duyệt khách đăng nhập qua Google, theo dõi Nhật ký hệ thống và cấu hình kết nối đám mây.
2. **Nhân viên vận hành (`Staff` — 06 vai trò chuẩn theo từng khâu vận hành, `isRoot: false`):**
   - **`USR-001` — Đỗ Thị Thuỳ Dung** (*Chuyên viên Vận hành — Phòng Vận hành Đa kênh*): Vận hành điều phối tổng hợp các phân hệ kinh doanh.
   - **`USR-002` — Nguyễn Thị Quỳnh Giao** (*Chuyên viên Điều phối — Phòng Điều phối Đơn hàng*): Thao tác chính trên phân hệ Tiếp nhận / Gom đơn (`ingest`) và bật/tắt kết nối 5 kênh bán (`settings.channels`); chế độ Chỉ Xem ở các phân hệ nghiệp vụ khác; ẩn phân hệ Quản trị Nhân sự & Nhật ký.
   - **`USR-003` — Nguyễn Thị Thúy Ngân** (*Quản lý kho — Bộ phận Kho Vận*): Thao tác chính trên phân hệ Kho hàng & Lô FEFO (`inventory`); Chỉ Xem các phân hệ nghiệp vụ khác.
   - **`USR-004` — Phan An Min** (*Nhân viên Vận đơn / Đóng gói — Bộ phận Đóng gói & Vận đơn*): Thao tác chính trên phân hệ Vận đơn & In nhiệt A6 (`qr_api`); Chỉ Xem các phân hệ nghiệp vụ khác.
   - **`USR-005` — Nguyễn Thái Bình Minh** (*Chuyên viên Giao nhận / Vận chuyển — Bộ phận Điều phối Giao nhận*): Thao tác chính trên phân hệ Vận chuyển đơn (`shipping`); Chỉ Xem các phân hệ nghiệp vụ khác.
   - **`USR-006` — Nguyễn Việt Hà** (*Chuyên viên Phân tích & Báo cáo — Phòng Phân tích Kinh doanh*): Thao tác chính trên phân hệ Doanh thu (`revenue_analytics`) và Báo cáo (`reports`); Chỉ Xem các phân hệ nghiệp vụ khác.

> **Chức năng mở rộng của phân hệ Bảo mật & Quản trị Nhân sự (Đăng nhập Google — Chờ duyệt):** Khi người dùng bên ngoài đăng nhập lần đầu bằng nút *Đăng nhập với Google*, Backend tự động tạo hồ sơ ở trạng thái **Chờ duyệt** (khóa cứng chế độ Chỉ Xem & Chế độ thử nghiệm *Sandbox* không cho ghi đè Google Sheets) để **Quản trị viên (`Admin`)** xét duyệt, từ chối hoặc cấp vai trò `Staff` chính thức ngay tại tab `Chờ duyệt`.

#### 1.1.2. Bảng Danh sách Chức năng Toàn hệ thống

| STT | Phân hệ / Mã chức năng | Tên chức năng | Mô tả luồng hoạt động kỹ thuật | Tác nhân chính | Trạng thái |
| :-: | :--- | :--- | :--- | :--- | :-: |
| **1** | **Bảo mật & Xác thực** (`AUTH_*`) | Đăng nhập đa lớp, OTP 6 số, Thiết bị tin cậy 30 ngày & Google OAuth2 | Xác thực mật khẩu `PBKDF2-HMAC-SHA-512` (kèm nâng cấp ngầm từ SHA-256), chống dò mật khẩu (*Rate Limit 5 lần/15 phút*), kiểm tra IP tĩnh hoặc phát mã OTP 6 số (TTL 180s) qua Gmail/Telegram, ghi nhớ đăng nhập 1 chạm 30 ngày, hỗ trợ Google Identity Services và tự động đăng xuất khi không thao tác (`5–300s`). | `Admin`, `Staff` | Hoàn thành |
| **2** | **Tổng quan** (`dashboard`) | Giám sát KPI thời gian thực & Điều phối đơn cần xử lý | Khóa hiển thị mốc thời gian thực `<= Date.now()`, kết xuất 7 thẻ KPI, biểu đồ kết hợp xu hướng 6 tháng, biểu đồ cột chồng 5 kênh, cảnh báo tồn kho thấp và bảng xử lý/duyệt/hủy/in nhanh đơn hàng khẩn cấp. | `Admin`, `Staff` | Hoàn thành |
| **3** | **Tiếp nhận / Gom đơn** (`ingest`) | Chuẩn hóa đơn 5 kênh bán & Nạp tệp Excel/CSV | Nạp đơn hàng từ 5 kênh (`Shopee`, `TikTok Shop`, `Lazada`, `Facebook`, `POS`) qua tệp `.xlsx`/`.xls`/`.csv` (tự ánh xạ cột `COLUMN_MAPPING`) hoặc cổng tiếp nhận giả lập 5 sàn; khử trùng `orderId`, kiểm tra tính hợp lệ (`validateOrder`) và kích hoạt giữ chỗ tồn kho tự động. | `Admin`, `Staff` (`USR-001`, `USR-002`) | Hoàn thành |
| **4** | **Kho hàng & Lô FEFO** (`inventory`) | Kiểm soát tồn khả dụng (ATP), chống bán vượt tồn & quản lý lô hàng | Tính thời gian thực $\text{CoTheBan} = \text{TonKho} - \text{KhachDat}$ theo thứ tự đặt đơn (`FIFO`), tự động chặn đơn vượt tồn (`BACKORDER`), phân bổ lô xuất kho theo hạn sử dụng gần nhất (`FEFO`), hỗ trợ thêm SKU mới, nhập kho bổ sung (`restockSku`) và xem chi tiết từng lô QR. | `Admin`, `Staff` (`USR-001`, `USR-003`) | Hoàn thành |
| **5** | **Vận đơn & Mã QR** (`qr_api`) | Phát hành vận đơn, mã hóa QR ISO/IEC 18004, Code-128B & In nhiệt A6 | Tạo mã vận đơn liên kết đơn hàng đã giữ hàng, tự mã hóa ma trận QR chuẩn `ISO/IEC 18004` và mã vạch `Code-128B` thuần JavaScript, dựng 3 mẫu phiếu in nhiệt A6 (`SPX`, `TikTok/J&T`, `Hóa đơn POS`), in 1 chạm qua iframe ẩn và quét mã QR trực tiếp bằng máy ảnh. | `Admin`, `Staff` (`USR-001`, `USR-004`) | Hoàn thành |
| **6** | **Vận chuyển đơn** (`shipping`) | Theo dõi hành trình giao nhận, ĐVVC 3 tầng & Chỉ đường Google Maps | Quản lý toàn bộ vận đơn theo 4 trạng thái (`Chờ lấy`, `Đang giao`, `Giao thành công`, `Giao thất bại/Hoàn`), áp dụng quy tắc Đơn vị vận chuyển 3 tầng (`VanDon` → `Sàn/Excel` → `Tại quầy/Chưa gán`), hiển thị sơ đồ tiến độ trực quan và mở tuyến đường thực tế qua `Google Maps Directions URL`. | `Admin`, `Staff` (`USR-001`, `USR-005`) | Hoàn thành |
| **7** | **Phân tích Doanh thu** (`revenue_analytics`) | Thống kê doanh thu đa kênh, Donut 5 kênh & Xu hướng Spline | Phân tích doanh thu ròng theo bộ lọc thời gian/kênh bán, vẽ biểu đồ Donut 5 kênh tương tác, bảng xếp hạng kênh, top sản phẩm bán chạy và biểu đồ đường mượt Spline so sánh đơn tiếp nhận/xuất hàng. | `Admin`, `Staff` (`USR-001`, `USR-006`) | Hoàn thành |
| **8** | **Báo cáo & Xuất Excel** (`reports`) | Đối soát tổng hợp, In A4 WYSIWYG & Kết xuất Excel 3 trang tính | Hiển thị bảng đối soát tồn kho, biểu đồ so sánh nhóm hàng, in báo cáo khổ A4 dọc chuẩn bố cục và xuất tệp `.xlsx` OpenXML gồm 3 trang tính (*Tổng hợp Doanh thu*, *Chi tiết Đơn hàng*, *Đối soát Tồn kho & Lô FEFO*) khóa mốc `<= Date.now()`. | `Admin`, `Staff` (`USR-001`, `USR-006`) | Hoàn thành |
| **9** | **Quản trị Nhân sự** (`staff`) | Quản lý tài khoản, phân quyền 4 tầng, trực tuyến & tạm khóa hẹn giờ | Quản trị danh sách nhân sự 7 cột (3 tab phân loại, trạng thái trực tuyến thời gian thực qua `PRESENCE_*`), thiết lập ma trận quyền `Xem / Thao tác`, tạm khóa theo ngày giờ phút kèm tự động mở khóa khi hết hạn, quản lý/thu hồi thiết bị tin cậy và phê duyệt khách Google. | `Admin` (`USR-010`) | Hoàn thành |
| **10** | **Nhật ký & Hoàn tác** (`logs`) | Nhật ký hợp nhất 6 cột, Đối chiếu Trước → Sau & Hoàn tác 1 bước | Hợp nhất nhật ký truy cập (`NhatKy` có cột `DiaChiMang`) và nhật ký xử lý đơn hàng (18 mã sự kiện 5 chữ số, gom đợt, khử trùng 3 giây); hỗ trợ chụp trạng thái trước thao tác và hoàn tác 1 bước đồng bộ đúng 1 nhịp `SYNC_ALL`. | `Admin` (`USR-010`) | Hoàn thành |
| **11** | **Cài đặt & Đồng bộ Đám mây** (`settings`) | Đồng bộ 2 chiều Google Sheets, Chế độ thử nghiệm & Giao diện Sáng/Tối | Chuyển đổi giao diện phẳng `0px` Sáng (`#EEF7FF`) / Tối, cấu hình kết nối Web App `/exec`, đồng bộ thủ công/tự động (`PULL_ALL` / `SYNC_ALL` / `HEARTBEAT` / đa tab trình duyệt) và Chế độ thử nghiệm (*Sandbox*) đối chiếu dấu vân tay `cloudBaselineFingerprint`. | `Admin` (toàn quyền), `Staff` (giới hạn) | Hoàn thành |

---

### 1.2. Kiến trúc chi tiết hệ thống

#### 1.2.1. Sơ đồ Kiến trúc Đa tầng (Layered Architecture Diagram)

Hệ thống ODOMS áp dụng mô hình **Kiến trúc Phân tầng Lai (Hybrid 4-Layer Client–Serverless Architecture)** tách biệt hoàn toàn tầng giao diện, tầng nghiệp vụ hướng đối tượng, tầng đồng bộ dữ liệu lai và tầng máy chủ Google Apps Script / Google Sheets:

```mermaid
flowchart TB
    subgraph L1["1. PRESENTATION LAYER (Web Client — Vercel HTTPS)"]
        direction LR
        UI_HTML["index.html + css/style.css<br/>SPA 10 phân hệ · Giao diện phẳng 0px"]
        UI_CTRL["AppUI Controller (js/app.js)<br/>RBAC 4 tầng · Biểu đồ SVG · QR/Code-128B · In A6/A4"]
        UI_HTML <--> UI_CTRL
    end

    subgraph L2["2. BUSINESS LOGIC & OOP DOMAIN LAYER (Client ES6 Classes)"]
        direction LR
        AUTH["UserAuthManager<br/>SHA-256 · Phiên · OTP/Trust · STAFF_*"]
        OMS["OMSEngine<br/>4 bước: Chuẩn hóa → Validate → FIFO → FEFO"]
        XLS["ExcelHandler<br/>Ánh xạ 5 sàn · XLSX/CSV · Báo cáo 3 sheet"]
        MOCK["mock_data.js<br/>25 SKU · 64 lô · 102 đơn · 35 vận đơn"]
        MOCK -.-> OMS
    end

    subgraph L3["3. DATA ACCESS & HYBRID SYNC LAYER"]
        direction LR
        SYNC["CloudSyncAdapter<br/>Debounce 350ms · Cross-Tab · Sandbox Fingerprint"]
        LS[("LocalStorage & SessionStorage<br/>Bộ đệm 0ms & Trạng thái phiên")]
        SYNC <--> LS
    end

    subgraph L4["4. SERVERLESS BACKEND & CLOUD DATABASE (Google Cloud)"]
        direction LR
        GAS["ODOMS_Backend_API.gs (Apps Script /exec)<br/>doGet · doPost · LockService · CacheService"]
        DB[("Google Sheets — 6 Bảng Quan hệ<br/>DatHang · TonKho · LuuKho · VanDon · NhanSu · NhatKy")]
        GAS <--> DB
    end

    subgraph EXT["5. EXTERNAL APIS & THIRD-PARTY SERVICES"]
        direction LR
        GSI["Google Identity & OAuth2 TokenInfo"]
        MAIL["Gmail MailApp & Telegram Bot API"]
        IPIFY["IPify Public IP API"]
        GMAP["Google Maps URLs & SheetJS CDN"]
    end

    UI_CTRL <--> AUTH
    UI_CTRL <--> OMS
    UI_CTRL <--> XLS
    OMS <--> SYNC
    AUTH <--> SYNC
    SYNC <-- "HTTPS REST JSON (PULL_ALL / SYNC_ALL / HEARTBEAT)" --> GAS
    AUTH <-- "HTTPS POST JSON (AUTH_* / STAFF_*)" --> GAS
    AUTH -- "GET JSON (1.5s)" --> IPIFY
    UI_CTRL -- "SDK / Deep Link" --> GMAP
    UI_CTRL -- "ID Token" --> GSI
    GAS -- "Verify JWT" --> GSI
    GAS -- "Send OTP 6-digit" --> MAIL
```

#### 1.2.2. Sơ đồ Trình tự Kết nối Xác thực & Đồng bộ Thời gian thực (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    participant Browser as Trình duyệt (AppUI + Auth)
    participant Sync as CloudSyncAdapter
    participant GAS as Apps Script (/exec)
    participant Cache as CacheService & LockService
    participant Sheet as Google Sheets (6 bảng)
    participant Ext as External APIs

    Browser->>Ext: GET api.ipify.org (lấy Public IP)
    Ext-->>Browser: Trả về địa chỉ IP công khai
    Browser->>GAS: POST AUTH_LOGIN (userHash, authHash, deviceId, clientIp)
    GAS->>Cache: Kiểm tra Rate Limit và bộ đệm NhanSu (TTL 120s)
    alt Thiết bị mới chưa tin cậy
        GAS->>Cache: Tạo mã OTP 6 số (TTL 180s)
        GAS->>Ext: MailApp.sendEmail hoặc POST Telegram Bot API
        GAS-->>Browser: Trả về OTP_REQUIRED và challengeId
        Browser->>GAS: POST AUTH_VERIFY_OTP (VERIFY + CONFIRM_TRUST)
    end
    GAS->>Cache: Cấp sessionToken (6h) và đánh dấu PRESENCE (TTL 40s)
    GAS-->>Browser: Trả về SUCCESS, sessionToken và hồ sơ user

    Browser->>Sync: Khởi động tải dữ liệu Cloud
    Sync->>GAS: GET PULL_ALL kèm sessionToken
    GAS->>Sheet: Đọc 6 bảng (lọc sạch cột bảo mật NhanSu)
    Sheet-->>GAS: Dữ liệu 6 bảng chuẩn hóa
    GAS-->>Sync: JSON datasetVersion, dataVersion và data
    Sync->>Sync: Lưu LocalStorage và cập nhật cloudBaselineFingerprint

    loop Nhịp tim định kỳ (Heartbeat)
        Sync->>GAS: POST HEARTBEAT kèm sessionToken
        GAS->>Cache: Kiểm tra phiên, dataVersion và PRESENCE (0 mở Sheet)
        Cache-->>GAS: Trả về sessionValid, dataVersion, onlineUserIds
        GAS-->>Sync: Phản hồi siêu nhẹ từ CacheService
    end

    Note over Browser,Sheet: Khi phát sinh thao tác nghiệp vụ (Duyệt đơn, Nhập kho, Vận đơn)
    Sync->>GAS: POST SYNC_ALL (debounce 350ms, chỉ 5 bảng nghiệp vụ)
    GAS->>Cache: Khóa đồng bộ LockService.tryLock(30000ms)
    GAS->>GAS: Tường lửa validateIncomingSyncPayload_()
    GAS->>Sheet: Ghi nguyên tử DatHang, TonKho, LuuKho, VanDon, NhatKy
    GAS->>Cache: Tăng ODOMS_DATA_VERSION_V1 và nhả khóa LockService
    GAS-->>Sync: Trả về SUCCESS và số bản ghi đã đồng bộ
```

#### 1.2.3. Phân tích các Tầng (Layers) và Chi tiết Kết nối giữa các Thành phần

1. **Presentation Layer (`index.html`, `css/style.css`, `js/app.js`):**
   - Triển khai mô hình **Single Page Application (SPA)** chạy trực tiếp trên trình duyệt thông qua nền tảng tĩnh **Vercel** (`https://odoms.vercel.app`) tích hợp HTTPS/CDN.
   - Đối tượng điều khiển `AppUI` tách biệt hoàn toàn khỏi thuật toán tồn kho: chỉ gọi phương thức của `OMSEngine`, `UserAuthManager`, `ExcelHandler`, `CloudSyncAdapter` và lắng nghe phản hồi để cập nhật DOM/SVG.
   - Thực thi phân quyền giao diện 4 lớp (*Tầng máy chủ → Điều hướng/DOM → Chế độ Chỉ Xem → Chốt chặn hàm nghiệp vụ `guardModuleAction`* và `ExcelHandler.guardExportPermission`).
2. **Business Logic / Domain Layer (`js/oms_engine.js`, `js/excel_handler.js`, `js/mock_data.js`):**
   - Áp dụng **Lập trình Hướng đối tượng (ES6 Classes)** đóng gói nghiệp vụ vào các lớp độc lập (`UserAuthManager`, `OMSEngine`, `ExcelHandler`, `CloudSyncAdapter`).
   - Toàn bộ thuật toán chuẩn hóa đơn 5 sàn, kiểm tra hợp lệ, tính tồn khả dụng chống bán vượt tồn (`FIFO`), phân bổ lô hạn sử dụng (`FEFO`) và đối chiếu dấu vân tay hoàn tác đều được trừu tượng hóa bên trong `OMSEngine`.
3. **Data Access & Hybrid Sync Layer (`CloudSyncAdapter` trong `js/oms_engine.js`):**
   - Kết hợp **LocalStorage** (phản hồi tức thời `0ms`, chịu lỗi mất mạng tạm thời) với **Google Sheets Cloud** (đồng bộ tập trung đa người dùng).
   - **Cơ chế bảo vệ kết nối chống ghi đè dữ liệu:** Khóa `_bootPushGuardInstalled` chặn mọi lệnh `POST` trước khi `PULL_ALL` khởi động thành công; cờ `isPulling` ngăn vòng lặp đẩy ngược; cơ chế `debounce 350ms` gom nhiều thay đổi liên tiếp thành 1 gói tin `SYNC_ALL`; `SYNC_ALL` chỉ đẩy **5 bảng nghiệp vụ** và tách hoàn toàn bảng `NhanSu` sang 5 cổng bảo mật `STAFF_*`.
   - **Đồng bộ đa tab trình duyệt (`initCrossTabSync`):** Lắng nghe sự kiện `window.addEventListener("storage")` trên các khóa `ODOMS_ENGINE_STATE_V4`, `ODOMS_USERS_V3`, `ODOMS_ACCESS_LOGS_V3`.
4. **Serverless Cloud Backend & Storage Layer (`ODOMS_Backend_API.gs` & Google Sheets):**
   - Giao tiếp qua **HTTP/HTTPS REST JSON** tại điểm cuối Web App (`/exec`) của Google Apps Script (`doGet` cho `PING`, `PULL_ALL`; `doPost` cho `SYNC_ALL`, `HEARTBEAT`, `AUTH_*`, `STAFF_*`, `AUDIT_LOGS_SYNC`).
   - **Tối ưu hiệu năng bằng Fast-Path `CacheService`:** Các luồng nhạy độ trễ (`HEARTBEAT`, `AUTH_LOGOUT`, `AUTH_VERIFY_OTP` bước `VERIFY`, kiểm tra phiên và hiện diện `PRESENCE_*` TTL 40 giây) rẽ nhánh xử lý ngay trên `CacheService` mà không gọi `LockService` hay mở `SpreadsheetApp`.
   - **Kiểm soát tương tranh (Concurrency Control):** Mọi luồng ghi bảng tính đi qua `LockService.getScriptLock().tryLock(30000)` để chống xung đột khi nhiều nhân viên thao tác cùng thời điểm.
   - **An toàn mật mã & Xác thực:** Sử dụng dẫn xuất khóa **`PBKDF2-HMAC-SHA-512`** (10.000 vòng lặp + muối ngẫu nhiên 16 byte, kèm *Lazy Migration* tự nâng cấp từ SHA-256 cũ), so sánh hằng thời gian `timingSafeEqualStr_()`, `sessionToken` lưu phía máy chủ (TTL 6 giờ) và cơ chế thu hồi tức thì qua `REVOKED_AT`.

---

### 1.3. Mô tả mã nguồn đáp ứng chức năng

#### 1.3.1. Sơ đồ Lớp Hướng đối tượng (OOP Class Diagram)

```mermaid
classDiagram
    direction TB

    class AppUI {
        +String currentMenuTab
        +String currentTheme
        +Object qrScannerState
        +Object actionDiffBarState
        +init() void
        +applyRoleBasedAccessControl() void
        +applyReadOnlyModeForActiveTab(tabKey) void
        +renderDashboardP2() void
        +renderOrdersTable() void
        +renderInventoryTable() void
        +generateWaybillAndQR(saveToHistory) void
        +openShippingMapModal(trackingCode) void
        +renderRevenueAnalyticsView() void
        +renderReportsSummary() void
        +renderStaffManagement() void
        +renderUnifiedLogs() void
    }

    class UserAuthManager {
        +User[] users
        +AccessLog[] accessLogs
        +User currentUser
        +fetchClientNetworkAddress(timeoutMs) Promise
        +authenticateRemote(username, password) Promise
        +verifyOtpRemote(challengeId, code) Promise
        +confirmTrustRemote(token, decision) Promise
        +trustLoginRemote() Promise
        +authenticateWithGoogleRemote(credential) Promise
        +createStaffRemote(data) Promise
        +updateStaffProfileRemote(id, data) Promise
        +revokeStaffDevicesRemote(id, mode) Promise
        +revealStaffVerifyChannelRemote(id) Promise
        +logout() void
    }

    class OMSEngine {
        +InventoryItem[] inventory
        +Order[] orders
        +Shipment[] shipments
        +Object channels
        +Object[] logs
        +normalizeRawOrder(rawRow, sourceHint) Order
        +validateOrder(order) Boolean
        +ingestAndProcessOrders(rawRows, hint) Object
        +recalculateAllAllocations() void
        +resolveOrderCarrier(ord, shipments) String
        +restockSku(sku, additionalQty) Boolean
        +upsertShipment(shipmentData) Shipment
        +captureOperationalSnapshot() Object
        +undoLastAction(actorUser) Object
    }

    class ExcelHandler {
        +Object COLUMN_MAPPING$
        +parseWorkbook(file, callback)$ void
        +parseUploadedFile(file, callback)$ void
        +parseCSVText(csvText)$ Object[]
        +createStyledWorkbookBlob(sheetsConfig)$ Blob
        +downloadAllSampleExcelWorkbook()$ void
        +exportContextReport()$ void
        +exportReportToExcel()$ void
        +exportAllocatedReport()$ void
    }

    class CloudSyncAdapter {
        +String endpointUrl
        +Boolean autoSync
        +Boolean sandboxMode
        +Boolean isPulling
        +saveLocalStateSnapshot() void
        +restoreLocalStateSnapshot() Boolean
        +scheduleCloudPush(reason) void
        +pushStateToCloud(reason, silent) Promise
        +pullStateFromCloud(opts) Promise
        +sendHeartbeat() Promise
        +setSandboxMode(enabled) Object
        +initCrossTabSync() void
    }

    class User {
        +String id
        +String fullName
        +String role
        +String department
        +String shift
        +String status
        +Boolean isRoot
        +Object permissions
    }

    class InventoryItem {
        +String sku
        +String name
        +String category
        +Number price
        +Number physicalStock
        +Number reservedStock
        +Number availableStock
        +Batch[] batches
    }

    class Batch {
        +String batchCode
        +String qrCode
        +String importDate
        +String expiryDate
        +Number initialQty
        +Number remainingQty
    }

    class Order {
        +String orderId
        +String channel
        +String orderTime
        +String sku
        +Number quantity
        +String carrier
        +String status
        +Number fifoRank
        +Object[] allocatedBatches
        +String trackingCode
    }

    class Shipment {
        +String trackingCode
        +String orderId
        +String carrier
        +String status
        +Number codAmount
        +Number progressPercent
        +Object[] timeline
    }

    AppUI ..> UserAuthManager : xác thực & phân quyền
    AppUI ..> OMSEngine : điều phối nghiệp vụ
    AppUI ..> ExcelHandler : nhập/xuất Excel
    AppUI ..> CloudSyncAdapter : đồng bộ & Sandbox
    UserAuthManager "1" *-- "0..*" User : quản lý hồ sơ
    OMSEngine "1" *-- "0..*" InventoryItem : kiểm soát tồn ATP
    OMSEngine "1" *-- "0..*" Order : xử lý đơn đa kênh
    OMSEngine "1" *-- "0..*" Shipment : quản lý vận đơn
    InventoryItem "1" *-- "1..*" Batch : quản lý lô FEFO
    Order "0..*" --> "1" InventoryItem : tham chiếu SKU
    Order "1" --> "0..1" Shipment : liên kết vận đơn
    CloudSyncAdapter ..> OMSEngine : đồng bộ 5 bảng
    CloudSyncAdapter ..> UserAuthManager : đồng bộ phiên & nhật ký
```

#### 1.3.2. Áp dụng Nguyên lý OOP và Thuật toán Lõi 4 Bước

1. **Tính Đóng gói (*Encapsulation*):** `UserAuthManager` bảo vệ thông tin phiên (`sessionToken`), lọc sạch các trường mật mã qua `sanitizeClientProfile()` và chỉ cho phép quản trị nhân sự đi qua các phương thức từ xa (`createStaffRemote`, `updateStaffProfileRemote`, `revokeStaffDevicesRemote`) có xác thực phiên máy chủ.
2. **Tính Trừu tượng hóa (*Abstraction*):** `OMSEngine` ẩn toàn bộ phức tạp của quy trình xử lý 4 bước phía sau các phương thức nghiệp vụ ngắn gọn (`ingestAndProcessOrders`, `recalculateAllAllocations`, `restockSku`, `undoLastAction`):
   - **Bước 1 (`normalizeRawOrder`):** Quy đổi dữ liệu không đồng nhất của 5 kênh bán (tên cột tiếng Việt Shopee, tiếng Anh TikTok, `camelCase` Lazada, đơn Facebook/POS) về một đối tượng `Order` thống nhất kèm chuẩn hóa SĐT 10 số (`normalizePhoneVN`) và ĐVVC 3 tầng (`resolveOrderCarrier`).
   - **Bước 2 (`validateOrder`):** Kiểm tra trạng thái hủy sàn, đối chiếu mã SKU trong `this.inventory.find(...)`, kiểm tra số lượng nguyên dương và đơn giá hợp lệ; gắn cờ `INVALID` nếu sai phạm.
   - **Bước 3 (`recalculateAllAllocations` — Sắp xếp FIFO & Giữ chỗ ATP):** Sắp xếp toàn bộ đơn hợp lệ theo mốc thời gian đặt tăng dần (`a.timestampMs - b.timestampMs`). Với từng đơn, đối chiếu tồn khả dụng $\text{availableStock} = \text{physicalStock} - \text{reservedStock}$. Nếu `availableStock >= order.quantity`, cộng `reservedStock` và trừ `availableStock` (gắn `ALLOCATED` cùng thứ tự `fifoRank`); nếu không đủ, tự động chặn bán vượt tồn (`BACKORDER`). Ví dụ kịch bản chuẩn trên mã `SP-AO-POLO-01` (tồn 10 cái, 2 lô `LO-2026-A1` = 6 và `LO-2026-A2` = 4): 3 đơn đầu (`SP261122001` SL 4, `TT261122101` SL 4, `POS261122301` SL 2) giữ đủ 10 cái, đơn thứ 4 (`LZ261122201` SL 3) bị chặn `BACKORDER`.
   - **Bước 4 (`recalculateAllAllocations` — Phân bổ lô FEFO):** Sắp xếp danh sách lô `inv.batches` theo hạn sử dụng `expiryDate` tăng dần (`FEFO — First Expired, First Out`), trừ tuần tự `remainingQty` để ghi nhận `allocatedBatches` phục vụ đóng gói và in mã QR vận đơn.
3. **Tính Mô-đun hóa (*Modularity*):** Tách biệt hoàn toàn lớp đọc/ghi bảng tính (`ExcelHandler` ở `excel_handler.js`) và lớp đồng bộ đám mây (`CloudSyncAdapter`) khỏi lõi nghiệp vụ `OMSEngine` — giúp dễ dàng thay đổi định dạng file sàn TMĐT hoặc thay đổi hệ quản trị CSDL phía sau mà không phải viết lại thuật toán giữ hàng.

#### 1.3.3. Danh sách Các Lớp (Classes) và Hàm/Phương thức (Functions/Methods) chính

##### a. Tầng Nghiệp vụ & Đồng bộ Phía Client (`01_ODOMS_WEB_APP/js/oms_engine.js` — `4.472` dòng, 110 lớp/hàm đã JSDoc 100%)

| Đường dẫn & Vị trí | Tên Lớp / Module | Tên Hàm / Phương thức | Tham số & Giá trị trả về | Giải thích chức năng |
| :--- | :--- | :--- | :--- | :--- |
| `js/oms_engine.js` (`L14`) | Helper Toàn cục | `window.odomsSha256Hex(inputStr)` | `(string) → string` | Cài đặt thuật toán băm SHA-256 trên UTF-8 thuần JavaScript (chạy ổn định cả trên `file:///` không cần `crypto.subtle`), đồng nhất 100% kết quả với Backend Apps Script. |
| `js/oms_engine.js` (`L315`) | `class UserAuthManager` | `authenticateRemote(username, password)` (`L851`) | `(string, string) → Promise<Object>` | Gửi yêu cầu `POST AUTH_LOGIN` kèm mã băm SHA-256/định danh và `deviceId` lên Apps Script; xử lý đăng nhập thẳng hoặc mở bước xác thực OTP 6 số. |
| `js/oms_engine.js` (`L761`) | `class UserAuthManager` | `fetchClientNetworkAddress(timeoutMs, forceRefresh)` | `(number, boolean) → Promise<string>` | Gọi External API `api.ipify.org` (giới hạn thời gian `1.5s`, có lưu đệm SessionStorage) lấy địa chỉ mạng công khai phục vụ ghi nhật ký & kiểm tra IP tĩnh. |
| `js/oms_engine.js` (`L914–L1083`) | `class UserAuthManager` | `verifyOtpRemote()`, `confirmTrustRemote()`, `trustLoginRemote()`, `authenticateWithGoogleRemote()` | `(tokens/code) → Promise<Object>` | Hoàn thiện toàn bộ luồng xác thực nâng cao: kiểm tra mã OTP 6 số, lưu thiết bị tin cậy 30 ngày (1 chạm) và gửi Google ID Token lên cổng `AUTH_GOOGLE_LOGIN`. |
| `js/oms_engine.js` (`L1197–L1523`) | `class UserAuthManager` | `createStaffRemote()`, `updateStaffProfileRemote()`, `approveGuestRemote()`, `rejectGuestRemote()`, `resetStaffAuthRemote()`, `toggleStaffStatusRemote()`, `revokeStaffDevicesRemote()`, `revealStaffVerifyChannelRemote()` | `(targetUserId, payload) → Promise<Object>` | Bộ phương thức gọi 5 cổng quản trị nhân sự bảo mật (`STAFF_*`) có đính kèm `sessionToken` máy chủ. |
| `js/oms_engine.js` (`L1677`) | `class OMSEngine` | `normalizeRawOrder(rawRow, sourceHint)` (`L2116`) | `(Object, string) → Order` | Chuẩn hóa dữ liệu đơn hàng đa định dạng từ 5 sàn TMĐT về đối tượng `Order` thống nhất, chuẩn hóa thời gian, SĐT 10 số và ĐVVC 3 tầng. |
| `js/oms_engine.js` (`L2323`) | `class OMSEngine` | `validateOrder(order)` | `(Order) → boolean` | Xác thực đơn hàng hợp lệ (không bị sàn hủy, mã SKU tồn tại trong `inventory`, số lượng và đơn giá dương). |
| `js/oms_engine.js` (`L2381`) | `class OMSEngine` | `ingestAndProcessOrders(rawRows, sourceHint)` | `(Array, string) → Object` | Tiếp nhận lô đơn mới, khử trùng theo `orderId`, gọi chuẩn hóa/kiểm tra hợp lệ và kích hoạt phân bổ tồn kho. |
| `js/oms_engine.js` (`L2447`) | `class OMSEngine` | `recalculateAllAllocations()` | `() → void` | Trái tim thuật toán: xếp thứ tự giữ chỗ theo thời gian đặt (`FIFO`), trừ tồn khả dụng (`ATP`) chống bán vượt tồn (`BACKORDER`) và trích lô theo hạn sử dụng gần nhất (`FEFO`). |
| `js/oms_engine.js` (`L1814`) | `class OMSEngine` | `resolveOrderCarrier(ord, shipmentsList)` | `(Order, Array) → string` | Giải quyết tên Đơn vị vận chuyển theo quy tắc ưu tiên 3 tầng (`VanDon` → trường gốc Sàn/Excel → `Tại quầy` / `Chưa gán ĐVVC`). |
| `js/oms_engine.js` (`L2678`) | `class OMSEngine` | `restockSku(sku, additionalQty)` | `(string, number) → boolean` | Nhập bổ sung số lượng vật lý, tạo lô hàng mới gắn mã QR và tự động chạy lại `recalculateAllAllocations()` cấp hàng cho đơn đang chờ. |
| `js/oms_engine.js` (`L3197`) | `class OMSEngine` | `undoLastAction(actorUser)` | `(User) → Object` | Khôi phục trạng thái vận hành từ bản chụp `captureOperationalSnapshot()`, ghi nhật ký đối chiếu Trước → Sau và phát đúng 1 nhịp đồng bộ. |
| `js/oms_engine.js` (`L3305`) | `class CloudSyncAdapter` | `pushStateToCloud()`, `pullStateFromCloud()`, `sendHeartbeat()`, `initCrossTabSync()` (`L3873–L4427`) | `(options) → Promise<Object>` | Đồng bộ lai hai chiều giữa `LocalStorage` và Google Apps Script (`/exec`), quản lý Chế độ thử nghiệm (*Sandbox*), nhịp tim `HEARTBEAT` và đồng bộ đa tab trình duyệt. |

##### b. Tầng Đọc/Xuất Tệp Bảng tính (`01_ODOMS_WEB_APP/js/excel_handler.js` — `2.300` dòng, 35 lớp/hàm đã JSDoc 100%)

| Đường dẫn & Vị trí | Tên Lớp | Tên Hàm / Phương thức | Tham số & Giá trị trả về | Giải thích chức năng |
| :--- | :--- | :--- | :--- | :--- |
| `js/excel_handler.js` (`L10`) | `class ExcelHandler` | `static COLUMN_MAPPING` (`L8`) | `Object` *(Static)* | Từ điển ánh xạ linh hoạt các biến thể tên cột tiếng Việt/tiếng Anh của 5 sàn TMĐT về bộ trường chuẩn của ODOMS. |
| `js/excel_handler.js` (`L64, L267, L333`) | `class ExcelHandler` | `parseWorkbook()`, `parseUploadedFile()`, `parseCSVText()` | `(File/string, cb) → void / Array` | Đọc tệp `.xlsx`, `.xls`, `.csv` bằng SheetJS (hoặc bộ giải nén XLSX dự phòng thuần JS `parseUncompressedXlsxBuffer`), tự dò hàng tiêu đề và trích xuất dòng đơn hàng. |
| `js/excel_handler.js` (`L1159, L1249`) | `class ExcelHandler` | `createStyledWorkbookBlob()`, `downloadAllSampleExcelWorkbook()` | `(Array) → Blob / void` | Tự đóng gói cấu trúc OpenXML/ZIP chuẩn CRC-32 thuần JS tạo bộ tệp Excel mẫu đa kênh có định dạng màu, viền và công thức. |
| `js/excel_handler.js` (`L1458, L1835, L1982`) | `class ExcelHandler` | `exportContextReport()`, `exportReportToExcel()`, `exportAllocatedReport()` | `() → void` | Kiểm tra quyền `guardExportPermission()`, khóa dữ liệu `<= Date.now()` và xuất báo cáo Excel 3 trang tính (*Doanh thu*, *Đơn hàng*, *Tồn kho & Lô FEFO*). |

##### c. Tầng Điều khiển Giao diện (`01_ODOMS_WEB_APP/js/app.js` — `21.107` dòng, 465 phương thức đã JSDoc 100%)

*(Tóm lược nhóm phương thức điều phối chính theo từng phân hệ; các phương thức phụ trợ dựng DOM/SVG nhỏ được nhóm gọn theo đúng chức năng)*

| Đường dẫn & Vị trí | Đối tượng | Nhóm Phương thức chính | Giải thích chức năng |
| :--- | :--- | :--- | :--- |
| `js/app.js` (`L28, L122`) | `AppUI` | `init()`, `bindEvents()`, `applyTheme()`, `initCloudSyncPanel()` (`L18845`) | Khởi động SPA, quản lý chế độ Sáng/Tối (`vivo`/`dark`), cài đặt chốt `_bootPushGuardInstalled` chống đẩy dữ liệu trước khi `PULL_ALL` xong và khôi phục phiên F5. |
| `js/app.js` (`L909–L2075`) | `AppUI` | `ensureGoogleIdentityLoaded()`, `handleGoogleCredentialResponse()`, `handleLoginSubmit()`, `startRealtimeHeartbeat()`, `startIdleTimeoutMonitor()` | Điều phối màn hình đăng nhập đa tầng, tải SDK Google Identity Services, hộp thoại OTP 6 ô và Tin cậy thiết bị, nhịp tim trực tuyến (`PRESENCE_*`) và đếm ngược tự đăng xuất khi không thao tác. |
| `js/app.js` (`L2683–L2773`) | `AppUI` | `applyRoleBasedAccessControl()`, `applyReadOnlyModeForActiveTab()`, `switchSidebarTab()`, `guardModuleAction()` | Thực thi RBAC 4 tầng trên giao diện: ẩn phân hệ không có quyền xem, bật chế độ Chỉ Xem (khóa nút sửa nhưng giữ lọc/tra cứu) và chặn gọi hàm nghiệp vụ trái phép. |
| `js/app.js` (`L20049, L9314, L9805`) | `AppUI` | `renderDashboardP2()`, `renderOrdersTable()`, `renderInventoryTable()`, `handleRestock()`, `submitNewInventoryProduct()` | Kết xuất màn hình Tổng quan (7 KPI, biểu đồ xu hướng 6 tháng, cột chồng 5 kênh, bảng đơn khẩn cấp), Tiếp nhận đơn 8 cột và Kho hàng 7 cột kèm khóa thời gian thực `<= Date.now()`. |
| `js/app.js` (`L10845–L13423`) | `AppUI` | `encodeQrMatrixIso18004()`, `generateCode128Svg()`, `generateWaybillAndQR()`, `printWaybillQrTicket()`, `openQrCameraModal()` | Mã hóa QR `ISO/IEC 18004` & `Code-128B` thuần JS, dựng 3 mẫu phiếu vận đơn A6 (`SPX`, `TikTok/J&T`, `POS`), in 1 chạm qua iframe ẩn và quét QR trực tiếp qua camera. |
| `js/app.js` (`L18470, L6761, L16716`) | `AppUI` | `renderShippingTab()`, `openShippingMapModal()`, `renderRevenueAnalyticsView()`, `renderReportsSummary()`, `printReportsSummary()` | Kết xuất phân hệ Vận chuyển 7 cột + lộ trình 4 trạng thái & Google Maps Deep Link; phân hệ Doanh thu (Donut/Spline); phân hệ Báo cáo đối soát và in A4 dọc WYSIWYG. |
| `js/app.js` (`L13610, L15142`) | `AppUI` | `renderStaffManagement()`, `saveEditUser()`, `confirmSuspendUser()`, `handleToggleRevealVerifyChannel()`, `renderUnifiedLogs()` | Quản trị bảng Nhân sự 7 cột (3 tab, cột Tên 3 dòng trực tuyến, lịch tạm khóa theo ngày giờ phút, phê duyệt khách Google) và bảng Nhật ký hợp nhất 6 cột kèm Hoàn tác 1 bước. |

##### d. Tầng Backend Máy chủ Đám mây (`02_REALTIME_BACKEND_SYNC/ODOMS_Backend_API.gs` — `7.572` dòng, 128 hàm đã JSDoc 100%)

| Đường dẫn & Vị trí | Nhóm chức năng | Tên Hàm tiêu biểu | Tham số & Giá trị trả về | Giải thích chức năng |
| :--- | :--- | :--- | :--- | :--- |
| `ODOMS_Backend_API.gs` (`L474, L546`) | REST API Gateway | `doGet(e)`, `doPost(e)` | `(Event) → TextOutput (JSON)` | Cổng tiếp nhận mọi yêu cầu HTTP GET (`PING`, `PULL_ALL`, `HEARTBEAT`) và POST (`SYNC_ALL`, `AUDIT_LOGS_SYNC`, `HEARTBEAT`, `AUTH_*`, `STAFF_*`, `SETUP_DB`, `SEED_FASHION_2026`). Rẽ nhánh Fast-Path trên `CacheService` trước `LockService`. |
| `ODOMS_Backend_API.gs` (`L374, L1222, L1374, L1505`) | Quản trị & Đồng bộ 6 Bảng | `setupODOMSDatabase()`, `readAllSheetsState()`, `validateIncomingSyncPayload_()`, `writeFullStateToSheets()`, `resolveOrderCarrierBackend()` | `(Spreadsheet, payload) → Object` | Khởi tạo 6 trang tính chuẩn PascalCase, tường lửa chặn gói tin thiếu `datasetVersion`/dữ liệu cũ/rỗng, ghi nguyên tử 5 bảng nghiệp vụ (`setNumberFormat("@")` cho SĐT, số nguyên VND) và tách biệt bảng `NhanSu`. |
| `ODOMS_Backend_API.gs` (`L3767, L4906, L5263, L5527`) | Mật mã, Hiện diện & OTP | `pbkdf2HmacSha512Hex_()`, `verifyPasswordAgainstRecord_()`, `handleHeartbeatFast_()`, `autoUnlockExpiredSuspensionForUser_()`, `sendSecurityOtpMessage_()`, `upgradeAuthSecurityV5()` | `(inputs) → string / Object` | Băm mật khẩu `PBKDF2-HMAC-SHA-512` (10.000 vòng + muối 16 byte), nhịp tim & trực tuyến `PRESENCE_*` thuần `CacheService`, tự động mở khóa tài khoản hết hạn tạm khóa, gửi OTP qua Gmail/Telegram và tự mã hóa `onEdit`. |
| `ODOMS_Backend_API.gs` (`L5825–L6570`) | Cổng Xác thực (`AUTH_*`) | `handleAuthLogin_()`, `handleAuthVerifyOtp_()`, `handleAuthTrustLogin_()`, `handleAuthGoogleLogin_()`, `handleAuthLogoutFast_()` | `(ss, payload) → Object` | Xác thực đăng nhập chống dò mật khẩu (`5 lần/15 phút`), Lazy Migration, OTP 6 số, tin cậy thiết bị 30 ngày và xác thực Google OAuth2 TokenInfo (`oauth2.googleapis.com`). |
| `ODOMS_Backend_API.gs` (`L6832–L7514`) | Cổng Quản trị Nhân sự (`STAFF_*`) | `handleStaffCreate_()`, `handleStaffUpdateProfile_()`, `handleStaffResetAuth_()`, `handleStaffRevokeDevices_()`, `handleStaffRevealChannel_()` | `(ss, payload) → Object` | 5 cổng chuyên biệt kiểm tra bắt buộc `sessionToken` máy chủ và phân cấp Quản trị hệ thống (chốt tối thiểu 2 tài khoản Quản trị hệ thống hoạt động), thu hồi thiết bị và giải che kênh nhận mã có ghi nhật ký kiểm toán. |

---

#### 1.3.4. Các Bảng trong Cơ sở dữ liệu (Database Schema — 06 Bảng Chuẩn PascalCase)

##### a. Lược đồ Cơ sở dữ liệu Quan hệ (ERD — Mermaid Chuẩn)

```mermaid
erDiagram
    direction LR
    TonKho ||--o{ LuuKho : "1 SKU co nhieu lo (MaSanPhamSKU)"
    TonKho ||--o{ DatHang : "1 SKU co nhieu don (MaSanPhamSKU)"
    LuuKho |o--o{ DatHang : "Phan bo lo FEFO (PhanBoLoHang)"
    DatHang ||--o| VanDon : "1 Don phat hanh 0..1 Van don (MaDonGoc)"
    NhanSu ||--o{ NhatKy : "1 Nhan su ghi nhieu nhat ky (TenDangNhap)"

    TonKho {
        string MaSanPhamSKU PK
        string TenSanPham
        string NhomHang
        string DonViTinh
        int DonGia
        int SucChuaToiDa
        int TonKho
        int KhachDat
        int CoTheBan
        int GiuChoShopee
        int GiuChoTikTok
        int GiuChoLazada
        int GiuChoFacebook
        int GiuChoPOS
        datetime ThoiGianCapNhat
    }

    LuuKho {
        string MaLoHang PK
        string MaQR UK
        string MaSanPhamSKU FK
        date NgayNhapKho
        date HanSuDung
        int SoLuongBanDau
        int SoLuongConLai
        datetime ThoiGianCapNhat
    }

    DatHang {
        string MaDonGoc PK
        string SanTMDT
        datetime ThoiGianDat
        string MaSanPhamSKU FK
        string TenSanPham
        int SoLuong
        int DonGia
        string KhachHang
        string SoDienThoai
        string DiaChiGiao
        string TrangThaiSan
        string PhuongThucThanhToan
        string NguonTiepNhan
        string TrangThaiDieuPhoi
        int ThuTuGiuHang
        string PhanBoLoHang FK
        string DonViVanChuyen
        string MaVanDon FK
        datetime ThoiGianCapNhat
    }

    VanDon {
        string MaVanDon PK
        string MaDonGoc FK
        string SanTMDT
        string DonViVanChuyen
        string DichVuGiao
        int PhiVanChuyen
        boolean MienPhiVanChuyen
        int TienThuHoCOD
        string TrangThaiVanChuyen
        string NguoiNhan
        string SoDienThoaiNhan
        string DiaChiNhan
        string TomTatHangHoa
        string MaLoHang
        string BuuTaPhuTrach
        string SoDienThoaiBuuTa
        string ViTriHienTai
        int TienDoPhanTram
        datetime ThoiGianBanGiao
        string LichSuHanhTrinh
        datetime ThoiGianCapNhat
    }

    NhanSu {
        string MaNhanSu PK
        string MaBamTaiKhoan UK
        string MaBamDangNhap
        string HoVaTen
        string KyHieuAvatar
        string VaiTro
        string PhongBan
        string CaLamViec
        string TrangThaiTaiKhoan
        boolean QuyenQuanTriGoc
        boolean CoPhanLoaiHeThong
        string DiaChiNhanMa
        json PhanQuyenChiTiet
        json ThietBiTinCay
        string TenDangNhapTam
        string MatKhauTam
        string TamNgungDen
        string LyDoTamNgung
        datetime ThoiGianCapNhat
    }

    NhatKy {
        string MaNhatKy PK
        datetime ThoiGianThucHien
        string TenDangNhap FK
        string HoVaTen
        string NoiDungThaoTac
        string DiaChiMang
        string KetQua
    }
```

##### b. Bảng Tổng hợp & Giải thích Chi tiết 6 Bảng Dữ liệu

Toàn bộ cấu trúc cột được định nghĩa đồng nhất tại hằng số `ODOMS_CONFIG.HEADERS` ([ODOMS_Backend_API.gs#L37-L139](file:///S:/HTTT/02_REALTIME_BACKEND_SYNC/ODOMS_Backend_API.gs#L37-L139)):

| STT | Tên Bảng (Sheet) | Số cột | Khóa chính (`PK`) / Khóa ngoại (`FK`) / `UK` | Các trường nghiệp vụ cốt lõi | Mục đích lưu trữ |
| :-: | :--- | :-: | :--- | :--- | :--- |
| **1** | **`TonKho`** | 15 | `PK`: `MaSanPhamSKU` | `TenSanPham`, `NhomHang`, `DonViTinh`, `DonGia` (số nguyên VND), `SucChuaToiDa`, `TonKho`, `KhachDat`, `CoTheBan`, `GiuChoShopee`, `GiuChoTikTok`, `GiuChoLazada`, `GiuChoFacebook`, `GiuChoPOS`, `ThoiGianCapNhat` | Lưu danh mục sản phẩm gốc (25 SKU thời trang chia đều 5 danh mục) và kiểm soát tức thời 3 chỉ số tồn kho đa kênh ($\text{CoTheBan} = \text{TonKho} - \text{KhachDat}$). |
| **2** | **`LuuKho`** | 8 | `PK`: `MaLoHang`<br>`UK`: `MaQR`<br>`FK`: `MaSanPhamSKU` → `TonKho` | `NgayNhapKho`, `HanSuDung`, `SoLuongBanDau`, `SoLuongConLai`, `ThoiGianCapNhat` | Lưu chi tiết từng lô hàng nhập kho (64 lô chuẩn) kèm hạn sử dụng và mã QR truy xuất, phục vụ giải thuật xuất lô hết hạn trước (`FEFO`). |
| **3** | **`DatHang`** | 19 | `PK`: `MaDonGoc`<br>`FK`: `MaSanPhamSKU` → `TonKho`<br>`FK` (logic): `PhanBoLoHang` → `LuuKho`, `MaVanDon` → `VanDon` | `SanTMDT`, `ThoiGianDat`, `SoLuong`, `DonGia`, `KhachHang`, `SoDienThoai` (text `@`), `DiaChiGiao`, `TrangThaiSan`, `PhuongThucThanhToan`, `NguonTiepNhan`, `TrangThaiDieuPhoi` (`ALLOCATED`/`BACKORDER`/`INVALID`), `ThuTuGiuHang` (`fifoRank`), `DonViVanChuyen` | Lưu tập trung toàn bộ đơn hàng đa kênh chuẩn hóa từ 5 sàn bán cùng kết quả điều phối giữ hàng FIFO, lô phân bổ FEFO và liên kết vận đơn. |
| **4** | **`VanDon`** | 21 | `PK`: `MaVanDon`<br>`FK`: `MaDonGoc` → `DatHang` | `SanTMDT`, `DonViVanChuyen`, `DichVuGiao`, `PhiVanChuyen`, `MienPhiVanChuyen`, `TienThuHoCOD`, `TrangThaiVanChuyen`, `NguoiNhan`, `SoDienThoaiNhan` (`@`), `DiaChiNhan`, `TomTatHangHoa`, `MaLoHang`, `BuuTaPhuTrach`, `SoDienThoaiBuuTa` (`@`), `ViTriHienTai`, `TienDoPhanTram`, `ThoiGianBanGiao`, `LichSuHanhTrinh` | Lưu trữ phiếu vận đơn phát hành (in nhiệt khổ A6 mã QR/Code-128B), thu hộ COD, thông tin bưu tá và chuỗi mốc lịch sử hành trình giao nhận; là tầng ưu tiên số 1 trong quy tắc ĐVVC 3 tầng. |
| **5** | **`NhanSu`** | 19 | `PK`: `MaNhanSu`<br>`UK`: `MaBamTaiKhoan` | `MaBamDangNhap` (`PBKDF2-HMAC-SHA-512`), `HoVaTen`, `KyHieuAvatar`, `VaiTro`, `PhongBan`, `CaLamViec`, `TrangThaiTaiKhoan`, `QuyenQuanTriGoc`, `DiaChiNhanMa`, `PhanQuyenChiTiet` (JSON), `ThietBiTinCay` (JSON 30 ngày), `TenDangNhapTam`, `MatKhauTam` (`onEdit` tự mã hóa), `TamNgungDen`, `LyDoTamNgung` | Lưu trữ hồ sơ tài khoản phân quyền (`USR-010` Admin và 6 nhân sự vận hành `USR-001`–`USR-006`), mật khẩu băm một chiều kèm muối, ma trận phân quyền, thiết bị tin cậy và trạng thái tạm khóa có thời hạn. Tách biệt hoàn toàn khỏi `SYNC_ALL`. |
| **6** | **`NhatKy`** | 7 | `PK`: `MaNhatKy`<br>`FK`: `TenDangNhap` → `NhanSu` | `ThoiGianThucHien`, `HoVaTen`, `NoiDungThaoTac`, `DiaChiMang`, `KetQua` (`SUCCESS`/`FAILED`) | Ghi vết kiểm toán bảo mật và nghiệp vụ (tối đa 100 bản ghi gần nhất): đăng nhập/đăng xuất, OTP, giải che kênh nhận mã, tự động mở khóa hết hạn, thao tác kho/đơn và hoàn tác 1 bước. |

##### c. Giải thích 5 Mối quan hệ Dữ liệu

1. **`TonKho` — `LuuKho` (`1 : N` qua `MaSanPhamSKU`):** Một mã SKU trong `TonKho` gồm nhiều lô nhập ở các đợt khác nhau; tổng `SoLuongConLai` của các lô tương ứng với lượng hàng thực xuất. Thao tác `restockSku()` đồng thời tăng `TonKho` và tạo thêm 1 dòng lô mới trên `LuuKho`.
2. **`TonKho` — `DatHang` (`1 : N` qua `MaSanPhamSKU`):** Nhiều đơn hàng đa kênh cùng đặt mua một mã SKU; hệ thống đối chiếu `MaSanPhamSKU` để chặn đơn lỗi (`INVALID`) và lần lượt khấu trừ vào `CoTheBan` chống bán vượt tồn (`BACKORDER`).
3. **`LuuKho` — `DatHang` (Liên kết phân bổ FEFO qua `PhanBoLoHang`):** Một lô hàng có thể cấp cho nhiều đơn và một đơn số lượng lớn có thể tách xuất từ nhiều lô liên tiếp theo thứ tự `HanSuDung` tăng dần.
4. **`DatHang` — `VanDon` (`1 : 0..1` qua `MaDonGoc` / `MaVanDon`):** Mỗi đơn hàng đã giữ hàng thành công phát hành tối đa 1 vận đơn thực tế trong `VanDon`; bảng `VanDon` đồng thời là nguồn ưu tiên tầng 1 để tự động đồng bộ `DonViVanChuyen` ngược về bảng `DatHang`.
5. **`NhanSu` — `NhatKy` (`1 : N` qua `TenDangNhap` / mã nhân sự):** Mỗi nhân sự thực hiện nhiều lần đăng nhập và thao tác nghiệp vụ, cho phép Quản trị viên truy vết đầy đủ theo người thực hiện và `DiaChiMang`.

---

#### 1.3.5. Danh sách Các API Gọi Ngoài (External APIs & Services)

| STT | Dịch vụ / Endpoint | Phương thức | Vị trí gọi trong mã nguồn | Dữ liệu gửi / nhận | Mục đích sử dụng |
| :-: | :--- | :-: | :--- | :--- | :--- |
| **1** | **Google Apps Script Web App REST API**<br>`https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec` | `GET` / `POST` | `01_ODOMS_WEB_APP/js/oms_engine.js`<br>(`postAuthOrStaffAction`, `pushStateToCloud`, `pullStateFromCloud`, `sendHeartbeat`) | Gửi JSON `{ action, sessionToken, ... }` / Nhận JSON `{ status, data, dataVersion, onlineUserIds }` | Cổng giao tiếp trung tâm kết nối Web App tĩnh trên Vercel với tầng Backend Google Apps Script và 6 trang tính Google Sheets. |
| **2** | **Google Identity Services SDK**<br>`https://accounts.google.com/gsi/client` | `GET` *(Script SDK)* | `01_ODOMS_WEB_APP/js/app.js`<br>(`ensureGoogleIdentityLoaded`, `renderGoogleSignInButton`) | Khởi tạo với `client_id` / Nhận chuỗi JWT `credential` (ID Token) từ Google | Cung cấp nút *Đăng nhập với Google* chuẩn OAuth2 trên môi trường HTTPS/localhost (tự ẩn khi chạy `file:///`). |
| **3** | **Google OAuth2 TokenInfo API**<br>`https://oauth2.googleapis.com/tokeninfo?id_token=<JWT>` | `GET` | `02_REALTIME_BACKEND_SYNC/ODOMS_Backend_API.gs`<br>(`handleAuthGoogleLogin_` qua `UrlFetchApp.fetch`) | Gửi `id_token` / Nhận `{ aud, iss, email, email_verified, name, exp }` | Xác thực chữ ký, `client_id` (`aud`), nguồn phát hành (`iss`), trạng thái xác minh email và thời hạn token ở phía máy chủ trước khi cấp phiên. |
| **4** | **Google Gmail Service (`MailApp.sendEmail`)** | Nội bộ GAS | `02_REALTIME_BACKEND_SYNC/ODOMS_Backend_API.gs`<br>(`sendSecurityOtpMessage_`) | Gửi `{ to, subject, body, htmlBody, name }` / Trả `{ sent: true, via: "EMAIL" }` | Gửi email HTML chứa mã xác thực OTP 6 chữ số (hiệu lực 180 giây) khi tài khoản đăng nhập từ thiết bị hoặc mạng mới. |
| **5** | **Telegram Bot API**<br>`https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/sendMessage` | `POST` | `02_REALTIME_BACKEND_SYNC/ODOMS_Backend_API.gs`<br>(`sendSecurityOtpMessage_` qua `UrlFetchApp.fetch`) | Gửi JSON `{ chat_id, text, parse_mode }` / Nhận JSON `{ ok: true, result }` | Kênh dự phòng thứ 2 gửi mã OTP 6 chữ số tức thời tới Telegram Chat ID đã đăng ký của nhân sự. |
| **6** | **IPify Public IP API**<br>`https://api.ipify.org?format=json` | `GET` | `01_ODOMS_WEB_APP/js/oms_engine.js`<br>(`fetchClientNetworkAddress`) | Không truyền body (`timeout 1500ms`) / Nhận `{ ip: "..." }` | Thu thập địa chỉ mạng công khai của trình duyệt để đối chiếu danh sách IP tĩnh tin cậy (`TRUSTED_OFFICE_IPS`) và ghi cột `DiaChiMang` trong bảng `NhatKy`. |
| **7** | **Google Maps Directions URL**<br>`https://www.google.com/maps/dir/?api=1&origin=...&destination=...` | `GET` *(Deep Link)* | `01_ODOMS_WEB_APP/js/app.js`<br>(`openShippingMapModal`) | Truyền tham số URL `origin` (Kho Bình Phú) & `destination` (địa chỉ nhận đã mã hóa `encodeURIComponent`) | Mở trực tiếp tuyến đường giao hàng thực tế trên Google Maps hoàn toàn miễn phí mà không phụ thuộc khóa trả phí Cloud Billing. |
| **8** | **SheetJS CDN (`xlsx@0.18.5`)**<br>`https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js` | `GET` *(Library CDN)* | `01_ODOMS_WEB_APP/index.html` (`L27`) & `js/excel_handler.js` | Tải thư viện `window.XLSX` | Hỗ trợ phân tích tệp Excel `.xlsx` / `.xls` tải lên từ 5 sàn TMĐT (có cơ chế giải nén dự phòng thuần JS khi mất CDN). |

---

### 1.4. Hướng dẫn và Các lưu ý khi cài đặt, triển khai

#### 1.4.1. Yêu cầu môi trường & Công cụ

| Thành phần | Yêu cầu tối thiểu | Ghi chú |
| :--- | :--- | :--- |
| **Trình duyệt Web (Client)** | Chrome / Edge / Firefox / Safari phiên bản hiện đại (hỗ trợ ES6+, `Fetch API`, `LocalStorage`, `SessionStorage`, `MediaDevices` nếu quét QR camera) | Không cần cài đặt Node.js, cơ sở dữ liệu hay trình biên dịch trên máy người dùng cuối. |
| **Nền tảng Backend & CSDL** | Tài khoản Google hỗ trợ **Google Sheets** và **Google Apps Script** (Runtime V8) | Đóng vai trò máy chủ Serverless miễn phí và cơ sở dữ liệu 6 bảng. |
| **Nền tảng Lưu trữ & Triển khai Web** | **GitHub** (nhánh `main`) kết nối **Vercel** (Static Site Hosting) | Tự động phát hành lại mỗi khi đẩy mã mới lên nhánh `main` với HTTPS mặc định. |

#### 1.4.2. Tham số Cấu hình & Biến Bảo mật (Không công khai giá trị thật)

Hệ thống không dùng tệp `.env` truyền thống mà lưu cấu hình bí mật phía máy chủ trong **Google Apps Script `PropertiesService` (*Project Settings → Script Properties*)** và cấu hình kết nối phía Client trong `LocalStorage` (`ODOMS_CLOUD_CONFIG_V4`):

| Tên tham số / Khóa cấu hình | Nơi lưu trữ | Bắt buộc | Mô tả vai trò |
| :--- | :--- | :---: | :--- |
| `TELEGRAM_BOT_TOKEN` | GAS `ScriptProperties` | Tùy chọn | Mã token của Telegram Bot (tạo qua `@BotFather`) dùng khi nhân sự đăng ký nhận mã OTP 6 số qua Telegram Chat ID. |
| `TRUSTED_OFFICE_IPS` | GAS `ScriptProperties` | Tùy chọn | Danh sách IP tĩnh văn phòng phân tách bằng dấu phẩy (ví dụ `x.x.x.x,y.y.y.y`) cho phép bỏ qua bước OTP khi đăng nhập tại mạng nội bộ. |
| `GOOGLE_CLIENT_ID` | `ODOMS_CONFIG.AUTH_SECURITY` (`ODOMS_Backend_API.gs`) & `app.js` | Tùy chọn | Mã OAuth 2.0 Web Client ID khai báo trên Google Cloud Console (*Authorized JavaScript origins* cần thêm `https://odoms.vercel.app`) để bật nút *Đăng nhập với Google*. |
| `endpointUrl` | `CloudSyncAdapter` (`oms_engine.js`) / Giao diện Cài đặt | **Bắt buộc** | Đường dẫn Web App `/exec` sinh ra sau khi triển khai Google Apps Script. |
| `secretToken` | `CloudSyncAdapter` / `ODOMS_CONFIG.SECRET_TOKEN` | Khuyến nghị | Khóa xác nhận ứng dụng đi kèm gói tin đồng bộ. |

#### 1.4.3. Quy trình Cài đặt và Triển khai từng bước

**Bước 1 — Thiết lập Cơ sở dữ liệu Google Sheets & Backend Google Apps Script:**
1. Tạo một bảng tính Google Sheets mới (ví dụ `ODOMS_Database_6Tables`).
2. Vào menu **Tiện ích mở rộng (Extensions) → Apps Script**, xóa nội dung mặc định và dán toàn bộ mã nguồn từ tệp `02_REALTIME_BACKEND_SYNC/ODOMS_Backend_API.gs`.
3. Chạy thủ công hàm `setupODOMSDatabase()` để tự động tạo đủ 6 trang tính chuẩn (`DatHang`, `TonKho`, `LuuKho`, `VanDon`, `NhanSu`, `NhatKy`) kèm định dạng văn bản `@` cho cột SĐT.
4. Chạy thủ công **01 lần** hàm `seedFashion2026Data()` (nạp 25 SKU thời trang, 64 lô, 102 đơn, 35 vận đơn mà không ghi đè `NhanSu`) và hàm `upgradeAuthSecurityV5()` (chuẩn hóa bảng `NhanSu` 19 cột, mã hóa mật khẩu và tự điền email chủ sở hữu chống tự khóa tài khoản).
5. Bấm **Triển khai (Deploy) → Triển khai mới (New deployment)**, chọn loại **Ứng dụng web (Web app)**:
   - *Thực thi dưới dạng (Execute as):* **Tôi (Me)** — bắt buộc để cấp quyền truy cập Google Sheets và gửi thư qua `MailApp`.
   - *Ai có quyền truy cập (Who has access):* **Bất kỳ ai (Anyone)** — để Web App trên Vercel gọi được qua HTTPS.
6. Sao chép đường dẫn `/exec` vừa sinh ra.

**Bước 2 — Cấu hình & Chạy kiểm thử cục bộ (Local):**
1. Clone kho mã nguồn từ GitHub: `git clone https://github.com/ptitminhtrung/odoms.git`.
2. Cập nhật `DEFAULT_ENDPOINT_URL` trong `01_ODOMS_WEB_APP/js/oms_engine.js` (hoặc nhập trực tiếp trong màn hình *Cài đặt hệ thống* bằng tài khoản `Admin`) bằng đường dẫn `/exec` ở Bước 1.
3. Mở tệp `01_ODOMS_WEB_APP/index.html` trực tiếp trên trình duyệt (hoặc chạy bằng máy chủ tĩnh cục bộ như VS Code Live Server tại `http://localhost:5500/01_ODOMS_WEB_APP/`) để kiểm thử đầy đủ.

**Bước 3 — Triển khai trực tuyến lên Vercel từ GitHub:**
1. Đăng nhập **Vercel**, chọn **Add New Project → Import Git Repository** và chọn kho `ptitminhtrung/odoms` (nhánh `main`).
2. Thiết lập **Root Directory** trỏ vào `01_ODOMS_WEB_APP`, **Framework Preset** chọn `Other` (Static HTML/CSS/JS, không cần lệnh build).
3. Nhấn **Deploy** để xuất bản lên miền cố định `https://odoms.vercel.app`. Nếu sử dụng *Đăng nhập với Google*, bổ sung `https://odoms.vercel.app` vào mục *Authorized JavaScript origins* trên Google Cloud Console.

#### 1.4.4. Các Lưu ý Quan trọng khi Cài đặt, Vận hành & Bảo mật

1. **Quản lý phiên bản triển khai Apps Script (Deploy New Version):** Mỗi khi chỉnh sửa tệp `ODOMS_Backend_API.gs` trên trình soạn thảo Apps Script, bắt buộc vào *Quản lý các lần triển khai → Chỉnh sửa → Chọn "Phiên bản mới" → Triển khai* để áp dụng code mới mà vẫn giữ nguyên đường dẫn `/exec` cũ.
2. **Xử lý CORS của Google Apps Script:** Web Client chủ động gửi `fetch()` với `Content-Type: "text/plain;charset=utf-8"` chứa chuỗi JSON thay vì `application/json` để tránh yêu cầu preflight `OPTIONS` vốn không được Google Apps Script Web App hỗ trợ.
3. **Khác biệt giữa `file:///` và `https:`:** Tính năng băm SHA-256 (`odomsSha256Hex`) hoạt động tốt trên cả `file:///` lẫn `https:`; tuy nhiên **Google Identity Services OAuth2** và **Quét QR bằng máy ảnh (`getUserMedia`)** yêu cầu ngữ cảnh bảo mật (`https://odoms.vercel.app` hoặc `http://localhost`), nên trên `file:///` giao diện sẽ tự động ẩn nút Google để tránh lỗi nguồn gốc.
4. **Giới hạn hạn mức (*Quota*) & Khóa tương tranh:** Google Apps Script giới hạn khóa `LockService` tối đa 30 giây/lượt và dung lượng mỗi mục `CacheService` là `100 KB`. Hệ thống đã tối ưu bằng cách chuyển `HEARTBEAT` và `PRESENCE_*` sang thuần `CacheService` (0 lần mở `SpreadsheetApp`), gom lệnh đẩy bằng `debounce 350ms` và cắt giới hạn `NhatKy` ở 100 bản ghi gần nhất.
5. **Chống ghi đè & Cô lập bảng `NhanSu`:** Tuyệt đối không gộp bảng `NhanSu` vào `SYNC_ALL`; mọi thay đổi tài khoản bắt buộc đi qua 5 cổng `STAFF_*` kiểm tra `sessionToken` và chốt bảo vệ tối thiểu 2 tài khoản `Quản trị hệ thống` đang hoạt động.
6. **Chống lưu đệm trình duyệt (*Cache-busting*) & Khóa giao diện Cài đặt:** Khi cập nhật CSS/JS lớn, cần nâng đồng bộ chuỗi truy vấn phiên bản (hiện hành `?v=20261124_v50`) trong `index.html`; đồng thời không tùy tiện chỉnh sửa hai vùng khóa cấu trúc `[LOCKED: SETTINGS_UI_HTML]` và `[LOCKED: SETTINGS_UI_CSS]`.

---

## PHẦN 2: MÃ NGUỒN (CODE) & PHẠM VI CÁ NHÂN THỰC HIỆN

### 2.1. Thông tin Lưu trữ và Triển khai Mã nguồn

- **Hình thức thực hiện:** Dự án cá nhân toàn phần — 01 sinh viên (**Lê Hoàng Minh Trung**, MSSV `K23DTCN062`, tài khoản GitHub `ptitminhtrung`).
- **Liên kết Kho lưu trữ GitHub (Public):** `https://github.com/ptitminhtrung/odoms.git`
- **Nhánh chính / Nhánh nộp bài:** `main`
- **Trạng thái quyền truy cập kho:** **Công khai (Public)** — giảng viên hướng dẫn có thể truy cập trực tiếp xem toàn bộ cây mã nguồn, lịch sử commit và chú thích JSDoc trong từng tệp mà không cần cấp quyền riêng.
- **Liên kết Ứng dụng Web triển khai trực tuyến:** `https://odoms.vercel.app`

### 2.2. Danh sách & Mô tả chi tiết 07 Tệp Mã nguồn Thực thi Chính thuộc Phạm vi Cá nhân Thực hiện

Tập trung vào hai thư mục thực thi cốt lõi của ứng dụng Web (`01_ODOMS_WEB_APP/`) và máy chủ đồng bộ đám mây (`02_REALTIME_BACKEND_SYNC/`), phạm vi cá nhân bao gồm trọn vẹn **07 tệp mã nguồn chính** sau:

| STT | Đường dẫn tệp trong Repository | Quy mô (dòng) | Vai trò & Nội dung cá nhân thực hiện | Tình trạng Tối ưu & Comment (JSDoc) |
| :-: | :--- | :-: | :--- | :--- |
| **1** | `01_ODOMS_WEB_APP/index.html` | `4.548` | Khung vỏ ứng dụng SPA (*Single Page Application*): màn hình đăng nhập đa tầng (mật khẩu, hộp thoại OTP 6 ô, hộp thoại Tin cậy thiết bị, nút Google OAuth2), thanh điều hướng Sidebar và đầy đủ DOM của 10 phân hệ nghiệp vụ cùng các hộp thoại chi tiết, phiếu in A6 và báo cáo A4. | Đã bổ sung chú thích phân vùng đầu tệp và đánh dấu rõ thẻ tải CDN SheetJS (`[EXTERNAL CDN]`); bảo toàn nguyên vẹn khóa cấu trúc Cài đặt (`546` ID duy nhất, `0` trùng lặp). |
| **2** | `01_ODOMS_WEB_APP/css/style.css` | `23.040` | Hệ thống kiểu dáng phẳng `0px` hỗ trợ 2 chủ đề Sáng (`#EEF7FF` / `#FFFFFF`) & Tối, hệ thống biến CSS (*Design Tokens*), bố cục bảng 7–9 cột, biểu đồ SVG, hộp thoại lịch tạm khóa nhúng liền, quy tắc `@media print` cho phiếu nhiệt A6 & báo cáo A4 dọc. | Đã chuẩn hóa chú thích kiến trúc giao diện đầu tệp, kiểm tra cân bằng dấu ngoặc CSS 100% và bảo toàn nguyên vẹn khối khóa Cài đặt. |
| **3** | `01_ODOMS_WEB_APP/js/mock_data.js` | `2.102` | Định nghĩa dữ liệu khởi tạo sạch chuẩn Thời trang 2026–2027: 7 hồ sơ hiển thị chuẩn (`USR-001`–`USR-006` `Staff` và `USR-010` `Admin`, không chứa mật khẩu chữ rõ), 25 mã SKU (kèm kịch bản tranh chấp `SP-AO-POLO-01` 10 cái / 2 lô), cấu hình 5 kênh bán, 102 đơn hàng mẫu và 35 vận đơn mẫu. | Đã bổ sung đầy đủ 7 khối comment JSDoc mô tả từng cấu trúc dữ liệu toàn cục (`DEFAULT_OMS_STAFF_PROFILES`, `INITIAL_INVENTORY`, `CHANNELS_CONFIG`, `SAMPLE_EXCEL_DATASETS`, `UNIFIED_SAMPLE_DATASET`, `ODOMS_WAREHOUSE_CONFIG`, `SAMPLE_SHIPMENTS_DATA`). |
| **4** | `01_ODOMS_WEB_APP/js/oms_engine.js` | `4.472` | Tệp lõi OOP phía Client chứa 3 lớp chính (`UserAuthManager`, `OMSEngine`, `CloudSyncAdapter`) cùng hàm băm `odomsSha256Hex` và bộ chuẩn hóa phân quyền: cài đặt trọn vẹn thuật toán xử lý đơn 4 bước (`FIFO`/`FEFO`), quy tắc ĐVVC 3 tầng, hoàn tác 1 bước và đồng bộ 2 chiều Google Sheets / `HEARTBEAT`. | Đạt **100% JSDoc (`110/110` lớp, hàm và phương thức)** kèm đánh dấu tường minh `[EXTERNAL API]` tại `api.ipify.org` và `[BACKEND API]` tại các điểm `fetch()` gọi Google Apps Script `/exec`. |
| **5** | `01_ODOMS_WEB_APP/js/excel_handler.js` | `2.300` | Định nghĩa lớp `ExcelHandler` tách biệt tầng đọc/ghi tệp bảng tính (File I/O): từ điển ánh xạ đa sàn `COLUMN_MAPPING`, đọc `.xlsx`/`.xls`/`.csv` (kèm bộ giải mã dự phòng thuần JS), tự đóng gói OpenXML/ZIP tạo bộ tệp mẫu đa kênh và xuất báo cáo Excel 3 trang tính khóa mốc `<= Date.now()`. | Đạt **100% JSDoc (`35/35` lớp và phương thức tĩnh/thực thể)** mô tả rõ tham số đầu vào và giá trị trả về. |
| **6** | `01_ODOMS_WEB_APP/js/app.js` | `21.107` | Đối tượng điều khiển tầng giao diện `AppUI`: gắn sự kiện, thực thi RBAC 4 tầng và chế độ Chỉ Xem, luồng Google Identity/OTP/Heartbeat/Idle Timeout, vẽ toàn bộ biểu đồ SVG (Combo, Stacked Bar, Donut, Spline), mã hóa QR `ISO/IEC 18004` & `Code-128B`, quét QR camera, bản đồ lộ trình & liên kết Google Maps. | Đạt **100% JSDoc (`465/465` phương thức + mô tả đối tượng `AppUI`)** kèm chú thích `[EXTERNAL API]` tại điểm tải SDK Google Identity Services và Google Maps Directions URL. |
| **7** | `02_REALTIME_BACKEND_SYNC/ODOMS_Backend_API.gs` | `7.572` | Tệp mã nguồn Backend Serverless chạy trên Google Apps Script kết nối 6 trang tính Google Sheets: cổng REST `doGet`/`doPost`, khóa `LockService`, Fast-Path `CacheService` (`PRESENCE_*`, `HEARTBEAT`), tường lửa `validateIncomingSyncPayload_`, thuật toán băm `PBKDF2-HMAC-SHA-512` + muối 16 byte, 5 cổng `AUTH_*`, 5 cổng `STAFF_*`, gửi OTP qua Gmail/Telegram và xác thực Google OAuth2 TokenInfo. | Đạt **100% JSDoc (`128/128` hàm)** kèm đánh dấu tường minh `[EXTERNAL API]` tại `MailApp.sendEmail`, Telegram Bot `UrlFetchApp.fetch` và Google OAuth2 TokenInfo `UrlFetchApp.fetch`. |

### 2.3. Tối ưu hóa & Checklist Chất lượng Mã nguồn

- [x] **Hoàn thiện chú thích mã nguồn 100%:** Toàn bộ **`738/738`** lớp, hàm và phương thức trên 4 tệp logic chính (`110` trong `oms_engine.js`, `35` trong `excel_handler.js`, `465` trong `app.js`, `128` trong `ODOMS_Backend_API.gs`), 7 khối dữ liệu trong `mock_data.js`, cấu trúc `index.html`/`style.css` và 100% các đoạn gọi External API đều đã có chú thích tiếng Việt chuẩn JSDoc (`/** ... */`) giải thích rõ chức năng, `@param` và `@returns`.
- [x] **Kiểm định cú pháp và tính toàn vẹn:** Toàn bộ tệp JavaScript (qua `node --check`) và Apps Script (qua biên dịch cú pháp V8) đạt **0 lỗi cú pháp**; `index.html` có `546` mã định danh `id` duy nhất (**0 trùng lặp**); `style.css` cân bằng ngoặc 100%.
- [x] **Kiểm soát bảo mật & không lộ thông tin nhạy cảm:** Không lưu mật khẩu hoặc khóa bí mật chữ rõ trên các tệp trình duyệt hay lịch sử đẩy mã; phản hồi `PULL_ALL` đã lọc bỏ toàn bộ cột băm mật khẩu, muối và thông tin nhạy cảm; các khóa tích hợp ngoài (`TELEGRAM_BOT_TOKEN`, `TRUSTED_OFFICE_IPS`) được cấu hình riêng tại `ScriptProperties`.
- [x] **Đồng bộ hóa trên GitHub & Vercel:** Mã nguồn đã chuẩn hóa thống nhất vai trò `USR-010` (`Admin`, `isRoot: true`) và 6 nhân sự vận hành `USR-001`–`USR-006` (`isRoot: false`), sẵn sàng đối chiếu trực tiếp giữa báo cáo kỹ thuật, kho GitHub công khai và hệ thống vận hành trực tuyến.
