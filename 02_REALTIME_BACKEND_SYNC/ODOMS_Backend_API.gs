/**
 * =========================================================================================
 * DỰ ÁN: HỆ THỐNG QUẢN LÝ ĐƠN HÀNG ĐA KÊNH THÔNG MINH (ODOMS)
 * TỆP TIN: S:\HTTT\02_REALTIME_BACKEND_SYNC\ODOMS_Backend_API.gs
 * MÔ TẢ:
 *   Mã nguồn Google Apps Script độc lập kết nối Sổ dữ liệu Google Sheets chuẩn 6 trang tính
 *   Tiếng Việt không dấu (PascalCase) — copy dán 1 lần và triển khai (Deploy) trên Google Sheets:
 *     1. DatHang (19 cột — bổ sung cột DonViVanChuyen theo quy tắc ĐVVC 3 tầng)
 *     2. TonKho  (15 cột — Tồn kho vật lý, đang giữ theo từng sàn và khả dụng)
 *     3. LuuKho  (8 cột  — Lô hàng & mã QR truy xuất)
 *     4. VanDon  (21 cột — Danh sách vận đơn, trạng thái giao nhận và hành trình)
 *     5. NhanSu  (19 cột — Mô hình 6 vai trò vận hành chuẩn & xác thực SHA-256)
 *     6. NhatKy  (7 cột  — Nhật ký hoạt động hệ thống)
 *   - Khóa chống ghi đè đồng thời (LockService) hỗ trợ nhiều nhân viên thao tác cùng lúc.
 *   - Tự động nâng cấp an toàn bảng DatHang 18 cột cũ sang 19 cột (chèn cột DonViVanChuyen
 *     ngay trước MaVanDon) không làm lệch dữ liệu cũ.
 * =========================================================================================
 */

const ODOMS_CONFIG = {
  SHEETS: {
    ORDERS: "DatHang",
    INVENTORY: "TonKho",
    BATCHES: "LuuKho",
    SHIPMENTS: "VanDon",
    USERS: "NhanSu",
    LOGS: "NhatKy"
  },
  LEGACY_SHEET_MAP: {
    Orders: "DatHang",
    Inventory_ATP: "TonKho",
    Batches: "LuuKho",
    Shipments: "VanDon",
    Users_RBAC: "NhanSu",
    AuditLogs: "NhatKy"
  },
  HEADERS: {
    DatHang: [
      "MaDonGoc",
      "SanTMDT",
      "ThoiGianDat",
      "MaSanPhamSKU",
      "TenSanPham",
      "SoLuong",
      "DonGia",
      "KhachHang",
      "SoDienThoai",
      "DiaChiGiao",
      "TrangThaiSan",
      "PhuongThucThanhToan",
      "NguonTiepNhan",
      "TrangThaiDieuPhoi",
      "ThuTuGiuHang",
      "PhanBoLoHang",
      "DonViVanChuyen",
      "MaVanDon",
      "ThoiGianCapNhat"
    ],
    TonKho: [
      "MaSanPhamSKU",
      "TenSanPham",
      "NhomHang",
      "DonViTinh",
      "DonGia",
      "SucChuaToiDa",
      "TonKho",
      "KhachDat",
      "CoTheBan",
      "GiuChoShopee",
      "GiuChoTikTok",
      "GiuChoLazada",
      "GiuChoFacebook",
      "GiuChoPOS",
      "ThoiGianCapNhat"
    ],
    LuuKho: [
      "MaLoHang",
      "MaQR",
      "MaSanPhamSKU",
      "NgayNhapKho",
      "HanSuDung",
      "SoLuongBanDau",
      "SoLuongConLai",
      "ThoiGianCapNhat"
    ],
    VanDon: [
      "MaVanDon",
      "MaDonGoc",
      "SanTMDT",
      "DonViVanChuyen",
      "DichVuGiao",
      "PhiVanChuyen",
      "MienPhiVanChuyen",
      "TienThuHoCOD",
      "TrangThaiVanChuyen",
      "NguoiNhan",
      "SoDienThoaiNhan",
      "DiaChiNhan",
      "TomTatHangHoa",
      "MaLoHang",
      "BuuTaPhuTrach",
      "SoDienThoaiBuuTa",
      "ViTriHienTai",
      "TienDoPhanTram",
      "ThoiGianBanGiao",
      "LichSuHanhTrinh",
      "ThoiGianCapNhat"
    ],
    NhanSu: [
      "MaNhanSu",
      "MaBamTaiKhoan",
      "MaBamDangNhap",
      "HoVaTen",
      "KyHieuAvatar",
      "VaiTro",
      "PhongBan",
      "CaLamViec",
      "TrangThaiTaiKhoan",
      "QuyenQuanTriGoc",
      "TaiKhoanDuPhongAn",
      "DiaChiNhanMa",
      "PhanQuyenChiTiet",
      "ThietBiTinCay",
      "TenDangNhapTam",
      "MatKhauTam",
      "TamNgungDen",
      "LyDoTamNgung",
      "ThoiGianCapNhat"
    ],
    NhatKy: [
      "MaNhatKy",
      "ThoiGianThucHien",
      "TenDangNhap",
      "HoVaTen",
      "NoiDungThaoTac",
      "DiaChiMang",
      "KetQua"
    ]
  },
  AUTH_SECURITY: {
    OTP_TTL_SECONDS: 180,
    OTP_MAX_ATTEMPTS: 5,
    OTP_RESEND_COOLDOWN_SEC: 60,
    PENDING_TRUST_TTL_SECONDS: 180,
    RATE_LIMIT_MAX_FAILS: 5,
    RATE_LIMIT_WINDOW_SEC: 900,
    RATE_LIMIT_LOCK_SEC: 300,
    TRUST_DAYS: 30,
    SERVER_SESSION_TTL_SEC: 21600,
    USERS_CACHE_KEY: "ODOMS_NHANSU_CACHE_V1",
    USERS_CACHE_TTL_SEC: 120,
    DATA_VERSION_CACHE_KEY: "ODOMS_DATA_VERSION_V1",
    PENDING_GUESTS_CACHE_KEY: "ODOMS_PENDING_GUESTS_COUNT_V1",
    DATA_VERSION_TTL_SEC: 21600,
    DEFAULT_IDLE_TIMEOUT_SEC: 300,
    MIN_IDLE_TIMEOUT_SEC: 5,
    MAX_IDLE_TIMEOUT_SEC: 300,
    GOOGLE_CLIENT_ID: "781585084525-288a3ptcr5hrk0t06gcbd76udtt2d63n.apps.googleusercontent.com",
    LEGACY_EXCLUDED_USER_HASH: "1db41e2d5e6c8278d36e6a04d5e6d110d4752083091f6044d0b55e3f14e3c177",
    LEGACY_EXCLUDED_NAME_HASH: "28c8afadd5e215ee7bde9437696a3747d58408f43d86ee43783634279307df10",
    HIDDEN_BACKUP_USER_HASH: "c2a4d54155fbcd0d78a7e658e180d4debbc46b1921b638603174ba21dd15f043",
    HIDDEN_BACKUP_ID: "USR-100",
    HIDDEN_BACKUP_LOG_USERNAME: "SYS-ADMIN",
    HIDDEN_BACKUP_DISPLAY_NAME: "Quản trị hệ thống",
    HIDDEN_BACKUP_AVATAR: "AD",
    TEMP_ENCRYPTED_LABEL: "Đã mã hóa",
    PBKDF2_PREFIX: "pbkdf2_sha512",
    PBKDF2_ITERATIONS: 10000,
    PBKDF2_SALT_BYTES: 16,
    PBKDF2_KEY_BYTES: 64,
    PRESENCE_CACHE_PREFIX: "PRESENCE_",
    PRESENCE_TTL_SEC: 40
  },
  CARRIER_POS_LABEL: "Tại quầy",
  CARRIER_UNASSIGNED_LABEL: "Chưa gán ĐVVC",
  PHONE_TEXT_COLUMNS: {
    DatHang: ["SoDienThoai"],
    VanDon: ["SoDienThoaiNhan", "SoDienThoaiBuuTa"]
  },
  DEFAULT_SENDER: {
    name: "ODOMS Store — Kho Phường Bình Phú",
    phone: "02877776868",
    address: "186 An Dương Vương, Phường Bình Phú, TP.HCM"
  },
  LOCK_TIMEOUT_MS: 30000,
  DEFAULT_SECRET_TOKEN: "ODOMS_SECURE_TOKEN_2026",
  DATASET_VERSION: "FASHION_2026_V4",
  MIN_FASHION_SKU_COUNT: 25,
  MAX_ALLOWED_INVALID_ORDERS: 3,
  // Danh sách đen (blocklist) duy nhất dùng để chặn các bản Web/Vercel cũ đẩy 4 nhóm mã phi thời trang & 11 đơn tháng 10 (261022)
  LEGACY_BLOCKED_SKUS: [
    "SP-TAI-NGHE-02",
    "SP-BALO-LAP-03",
    "SP-BALO-LAP-04",
    "SP-BINH-NHIET-04",
    "SP-BINH-NHIET-05",
    "SP-BAN-PHIM-03",
    "SP-BAN-PHIM-05"
  ],
  LEGACY_BLOCKED_ORDER_PREFIXES: [
    "SP261022",
    "TT261022",
    "LZ261022",
    "POS261022",
    "FB261022"
  ]
};

/**
 * =========================================================================================
 * 1. KHỞI TẠO & NÂNG CẤP AN TOÀN SỔ DỮ LIỆU 6 TRANG TÍNH CHUẨN PASCALCASE
 * =========================================================================================
 */
function migrateLegacySheets(ss) {
  const legacyMap = ODOMS_CONFIG.LEGACY_SHEET_MAP;
  Object.keys(legacyMap).forEach(function (oldName) {
    const newName = legacyMap[oldName];
    const oldSheet = ss.getSheetByName(oldName);
    const newSheet = ss.getSheetByName(newName);
    if (oldSheet && !newSheet) {
      oldSheet.setName(newName);
    }
  });
}

/**
 * Tự động di trú bảng DatHang từ 18 cột cũ sang 19 cột (chèn cột DonViVanChuyen ngay trước MaVanDon) bảo toàn dữ liệu hiện có.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @returns {void}
 */
function migrateDatHangAddCarrierColumn(ss) {
  const sheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.ORDERS);
  if (!sheet || sheet.getLastRow() === 0 || sheet.getLastColumn() === 0) return;

  const lastCol = sheet.getLastColumn();
  const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h || "").trim();
  });

  if (headerRow.indexOf("DonViVanChuyen") !== -1) {
    return;
  }

  // Chèn cột DonViVanChuyen ngay trước MaVanDon (nếu có) để không làm lệch dữ liệu cột cũ
  const trackingIdx = headerRow.indexOf("MaVanDon");
  const updatedIdx = headerRow.indexOf("ThoiGianCapNhat");
  let insertCol1Based = lastCol + 1;

  if (trackingIdx >= 0) {
    insertCol1Based = trackingIdx + 1;
    sheet.insertColumnBefore(insertCol1Based);
  } else if (updatedIdx >= 0) {
    insertCol1Based = updatedIdx + 1;
    sheet.insertColumnBefore(insertCol1Based);
  }

  sheet.getRange(1, insertCol1Based).setValue("DonViVanChuyen");

  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const shipmentsIndex = buildShipmentLookupMaps(readShipmentsList(ss));
    const currentLastCol = sheet.getLastColumn();
    const updatedHeaders = sheet.getRange(1, 1, 1, currentLastCol).getValues()[0].map(function (h) {
      return String(h || "").trim();
    });
    const orderIdIdx = updatedHeaders.indexOf("MaDonGoc");
    const channelIdx = updatedHeaders.indexOf("SanTMDT");
    const newTrackingIdx = updatedHeaders.indexOf("MaVanDon");
    const bodyValues = sheet.getRange(2, 1, lastRow - 1, currentLastCol).getValues();

    const carrierCells = bodyValues.map(function (row) {
      const ordObj = {
        orderId: orderIdIdx >= 0 ? String(row[orderIdIdx] || "").trim() : "",
        channel: channelIdx >= 0 ? String(row[channelIdx] || "").trim() : "",
        trackingCode: newTrackingIdx >= 0 ? String(row[newTrackingIdx] || "").trim() : "",
        carrier: ""
      };
      return [resolveOrderCarrierBackend(ordObj, shipmentsIndex.byOrderId, shipmentsIndex.byTracking)];
    });

    sheet.getRange(2, insertCol1Based, carrierCells.length, 1).setValues(carrierCells);
  }
}

/**
 * Kiểm tra hàng tiêu đề hiện tại của một trang tính có khớp hoàn toàn với danh sách cột chuẩn hay không.
 * @param {*} sheet - Tham số đầu vào `sheet`.
 * @param {*} expectedHeaders - Tham số đầu vào `expectedHeaders`.
 * @returns {boolean}
 */
function hasExpectedHeaders(sheet, expectedHeaders) {
  if (!sheet || sheet.getLastRow() === 0) return false;
  if (sheet.getLastColumn() < expectedHeaders.length) return false;
  const actualHeaders = sheet.getRange(1, 1, 1, expectedHeaders.length).getValues()[0];
  for (let i = 0; i < expectedHeaders.length; i++) {
    if (String(actualHeaders[i] || "").trim() !== expectedHeaders[i]) {
      return false;
    }
  }
  return true;
}

/**
 * Ghi hàng tiêu đề chuẩn, định dạng in đậm, đóng băng dòng đầu và căn chỉnh độ rộng cột cho trang tính.
 * @param {*} sheet - Tham số đầu vào `sheet`.
 * @param {*} headers - Tham số đầu vào `headers`.
 * @returns {void}
 */
function applySheetHeaderRow(sheet, headers) {
  if (!sheet || !headers || headers.length === 0) return;
  const maxCols = Math.max(sheet.getLastColumn(), headers.length);
  if (maxCols > headers.length) {
    sheet
      .getRange(1, headers.length + 1, Math.max(1, sheet.getLastRow()), maxCols - headers.length)
      .clearContent();
  }
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  const headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setBackground("#0A2947");
  headerRange.setFontColor("#F3E4C9");
  headerRange.setFontWeight("bold");
  sheet.setFrozenRows(1);
}

/**
 * Áp dụng định dạng văn bản thuần (@) cho các cột số điện thoại nhằm chống Google Sheets làm mất chữ số 0 đầu.
 * @param {*} sheet - Tham số đầu vào `sheet`.
 * @param {*} columnNames - Tham số đầu vào `columnNames`.
 * @param {*} minDataRows - Tham số đầu vào `minDataRows`.
 * @returns {void}
 */
function applyPhoneTextFormatToSheet(sheet, columnNames, minDataRows) {
  if (!sheet || !Array.isArray(columnNames) || columnNames.length === 0) return;
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  let headerRow = [];
  if (sheet.getLastRow() >= 1) {
    headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
      return String(h || "").trim();
    });
  }
  const fallbackHeaders = ODOMS_CONFIG.HEADERS[sheet.getName()] || [];
  const effectiveHeaders = headerRow.length >= fallbackHeaders.length ? headerRow : fallbackHeaders;
  const maxRows = typeof sheet.getMaxRows === "function" ? sheet.getMaxRows() : 0;
  const dataRowCount = Math.max(maxRows - 1, sheet.getLastRow() - 1, Number(minDataRows || 0), 1);

  columnNames.forEach(function (colName) {
    const idx = effectiveHeaders.indexOf(colName);
    if (idx >= 0) {
      sheet.getRange(2, idx + 1, dataRowCount, 1).setNumberFormat("@");
    }
  });
}

/**
 * Áp dụng đồng loạt định dạng văn bản thuần (@) cho toàn bộ cột số điện thoại trên bảng DatHang và VanDon.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @returns {void}
 */
function applyPhoneTextFormatToAllSheets(ss) {
  if (!ss) return;
  const map = ODOMS_CONFIG.PHONE_TEXT_COLUMNS || {};
  Object.keys(map).forEach(function (sheetName) {
    const sheet = ss.getSheetByName(sheetName);
    if (sheet) {
      applyPhoneTextFormatToSheet(sheet, map[sheetName], 1);
    }
  });
}

/**
 * Khởi tạo đầy đủ 6 trang tính chuẩn PascalCase (DatHang, TonKho, LuuKho, VanDon, NhanSu, NhatKy) cùng dữ liệu mặc định nếu trống.
 * @returns {Object}
 */
function setupODOMSDatabase() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("SECRET_TOKEN")) {
    props.setProperty("SECRET_TOKEN", ODOMS_CONFIG.DEFAULT_SECRET_TOKEN);
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  migrateLegacySheets(ss);
  migrateDatHangAddCarrierColumn(ss);

  const sheetNames = Object.values(ODOMS_CONFIG.SHEETS);
  sheetNames.forEach(function (sheetName) {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    const headers = ODOMS_CONFIG.HEADERS[sheetName];
    applySheetHeaderRow(sheet, headers);
  });

  applyPhoneTextFormatToAllSheets(ss);
  seedDefaultDataIfEmpty(ss);

  return {
    status: "SUCCESS",
    message:
      "Đã khởi tạo hoàn tất sổ dữ liệu 6 trang tính chuẩn ODOMS (DatHang, TonKho, LuuKho, VanDon, NhanSu, NhatKy).",
    sheets: sheetNames,
    timestamp: formatNowVN()
  };
}

/**
 * Đảm bảo cả 6 trang tính chuẩn đều tồn tại và đúng cấu trúc cột trước khi đọc/ghi dữ liệu.
 * @returns {GoogleAppsScript.Spreadsheet.Spreadsheet}
 */
function ensureSheetsInitialized() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  migrateLegacySheets(ss);
  migrateDatHangAddCarrierColumn(ss);

  const needsSetup = Object.values(ODOMS_CONFIG.SHEETS).some(function (name) {
    const sh = ss.getSheetByName(name);
    const expected = ODOMS_CONFIG.HEADERS[name];
    return !hasExpectedHeaders(sh, expected);
  });

  if (needsSetup) {
    setupODOMSDatabase();
  } else {
    applyPhoneTextFormatToAllSheets(ss);
  }
  return ss;
}

/**
 * Nạp bộ dữ liệu mẫu Thời trang 2026–2027 và nhân sự chuẩn nếu sổ Google Sheets mới tạo đang trống.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @returns {void}
 */
function seedDefaultDataIfEmpty(ss) {
  const nowStr = formatNowVN();

  // 1. Khởi tạo TonKho & LuuKho Thời trang (25 mã SP, 40 lô hàng — bảo toàn kịch bản SP-AO-POLO-01: 10 cái) nếu đang trống
  const invSheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.INVENTORY);
  const batchSheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.BATCHES);
  if ((invSheet && invSheet.getLastRow() <= 1) || (batchSheet && batchSheet.getLastRow() <= 1)) {
    const fashionCatalog = getFashion2026InventoryCatalog_();
    writeInventoryAndBatchesSheets(ss, fashionCatalog);
  }

  // 2. Khởi tạo VanDon Thời trang (10 vận đơn) nếu đang trống
  const shipSheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.SHIPMENTS);
  if (shipSheet && shipSheet.getLastRow() <= 1) {
    const fashionShipments = getFashion2026ShipmentsSeed_();
    writeShipmentsSheet(ss, fashionShipments);
  }

  // 3. Khởi tạo NhanSu nếu đang trống (7 tài khoản chuẩn đã băm SHA-256 + PhanQuyenChiTiet)
  const userSheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.USERS);
  if (userSheet && userSheet.getLastRow() <= 1) {
    const defaultUsers = getDefaultSeedUsersBackend_();
    writeUsersSheet(ss, defaultUsers);
  }

  // 4. Khởi tạo NhatKy nếu đang trống
  const logSheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.LOGS);
  if (logSheet && logSheet.getLastRow() <= 1) {
    const defaultLogs = [
      ["LOG-INIT-1", nowStr, "USR-001", "Đỗ Thị Thuỳ Dung", "Khởi tạo sổ dữ liệu 6 trang tính ODOMS ngành Thời trang (25 sản phẩm) trên Google Sheets", "Sổ dữ liệu Google Sheets", "SUCCESS"]
    ];
    logSheet.getRange(2, 1, defaultLogs.length, defaultLogs[0].length).setValues(defaultLogs);
  }
}

/**
 * =========================================================================================
 * 2. CỔNG ĐỌC DỮ LIỆU THỜI GIAN THỰC: doGet(e)
 * =========================================================================================
 */
function doGet(e) {
  try {
    const action = e && e.parameter && e.parameter.action ? String(e.parameter.action).toUpperCase() : "PULL_ALL";

    // Rẽ nhánh siêu nhẹ HEARTBEAT thuần CacheService (0 LockService, 0 SpreadsheetApp khi bộ đệm ấm)
    if (action === "HEARTBEAT") {
      const hbToken = e && e.parameter && e.parameter.sessionToken ? String(e.parameter.sessionToken).trim() : "";
      return jsonResponse(handleHeartbeatFast_(hbToken));
    }

    if (action !== "PING") {
      const clientSessToken = e && e.parameter && e.parameter.sessionToken ? String(e.parameter.sessionToken).trim() : "";
      if (clientSessToken) {
        const sessCheck = validateClientSessionIfProvided_(clientSessToken);
        if (!sessCheck.ok) {
          return jsonResponse({
            status: "SESSION_REVOKED",
            sessionValid: false,
            message: sessCheck.message
          });
        }
      }
    }

    const ss = ensureSheetsInitialized();

    if (action === "PING") {
      return jsonResponse({
        status: "SUCCESS",
        service: "ODOMS_SHEETS_SYNC",
        message: "Kết nối Sổ dữ liệu Google Sheets 6 trang tính đang hoạt động ổn định.",
        sheets: Object.values(ODOMS_CONFIG.SHEETS),
        serverTime: formatNowVN()
      });
    }

    autoEncryptTempCredentials_(ss);
    const state = readAllSheetsState(ss, { sanitizeUsersForPull: true });
    let currentDataVer = "";
    const pullCache = getScriptCacheSafe_();
    if (pullCache) {
      try {
        const verKey = ODOMS_CONFIG.AUTH_SECURITY.DATA_VERSION_CACHE_KEY;
        const verTtl = ODOMS_CONFIG.AUTH_SECURITY.DATA_VERSION_TTL_SEC || 21600;
        currentDataVer = String(pullCache.get(verKey) || "").trim();
        if (!currentDataVer) {
          currentDataVer = String(Date.now());
          pullCache.put(verKey, currentDataVer, verTtl);
        }
      } catch (e) {}
    }
    return jsonResponse({
      status: "SUCCESS",
      action: action,
      datasetVersion: ODOMS_CONFIG.DATASET_VERSION,
      dataVersion: currentDataVer || String(Date.now()),
      serverTime: formatNowVN(),
      data: state
    });
  } catch (err) {
    return jsonResponse({
      status: "ERROR",
      message: "Không thể đọc dữ liệu từ Sổ Google Sheets: " + err.toString()
    });
  }
}

/**
 * =========================================================================================
 * 3. CỔNG GHI & ĐỒNG BỘ DỮ LIỆU CÓ KHÓA TƯƠNG TRANH: doPost(e)
 * =========================================================================================
 */
function doPost(e) {
  let payload = {};
  try {
    if (e && e.postData && e.postData.contents) {
      payload = JSON.parse(e.postData.contents);
    }
  } catch (parseErr) {
    return jsonResponse({
      status: "INVALID_INPUT",
      message: "Dữ liệu gửi lên không hợp lệ."
    });
  }

  const action = String((payload && payload.action) || "SYNC_ALL").toUpperCase();

  // RẼ NHÁNH SỚM (FAST-PATH) TRƯỚC LockService & TRƯỚC SpreadsheetApp
  if (action === "HEARTBEAT") {
    return jsonResponse(handleHeartbeatFast_(payload && payload.sessionToken));
  }

  if (action === "AUTH_LOGOUT") {
    return jsonResponse(handleAuthLogoutFast_(payload));
  }

  if (action === "AUTH_VERIFY_OTP") {
    const otpMode = String((payload && payload.mode) || "VERIFY").toUpperCase();
    const trustDecision = String((payload && payload.decision) || "").toUpperCase();
    if (otpMode === "VERIFY" || (otpMode === "CONFIRM_TRUST" && (trustDecision === "CANCEL" || trustDecision === "CANCEL_PENDING"))) {
      return jsonResponse(handleAuthVerifyOtpFast_(payload));
    }
    try {
      return jsonResponse(handleAuthVerifyOtp_(null, payload));
    } catch (authOtpErr) {
      return jsonResponse({
        status: "ERROR",
        message: "Lỗi xử lý xác thực thiết bị: " + authOtpErr.toString()
      });
    }
  }

  if (action === "AUTH_LOGIN") {
    try {
      return jsonResponse(handleAuthLogin_(null, payload));
    } catch (loginErr) {
      return jsonResponse({
        status: "ERROR",
        message: "Lỗi xác thực đăng nhập: " + loginErr.toString()
      });
    }
  }

  if (action === "AUTH_TRUST_LOGIN") {
    try {
      return jsonResponse(handleAuthTrustLogin_(null, payload));
    } catch (trustErr) {
      return jsonResponse({
        status: "ERROR",
        message: "Lỗi đăng nhập nhanh trên thiết bị tin cậy: " + trustErr.toString()
      });
    }
  }

  if (action === "AUTH_GOOGLE_LOGIN") {
    try {
      return jsonResponse(handleAuthGoogleLogin_(payload));
    } catch (googleErr) {
      return jsonResponse({
        status: "ERROR",
        message: "Lỗi xác thực đăng nhập qua Google: " + googleErr.toString()
      });
    }
  }

  // Kiểm tra phiên đồng bộ cho các tác vụ có đính kèm sessionToken (ngoài AUTH_*) trước khi lấy khóa ghi
  if (payload && payload.sessionToken && action.indexOf("AUTH_") !== 0) {
    const postSessCheck = validateClientSessionIfProvided_(payload.sessionToken);
    if (!postSessCheck.ok) {
      return jsonResponse({
        status: "SESSION_REVOKED",
        message: postSessCheck.message
      });
    }
  }

  const lock = LockService.getScriptLock();
  const hasLock = lock.tryLock(ODOMS_CONFIG.LOCK_TIMEOUT_MS);

  if (!hasLock) {
    return jsonResponse({
      status: "BUSY",
      message: "Sổ Google Sheets đang bận cập nhật từ một nhân viên khác. Vui lòng thử lại sau vài giây."
    });
  }

  try {
    if (action === "STAFF_CREATE") {
      return jsonResponse(handleStaffCreate_(getSpreadsheetLazy_(null), payload));
    }

    if (action === "STAFF_UPDATE_PROFILE") {
      return jsonResponse(handleStaffUpdateProfile_(getSpreadsheetLazy_(null), payload));
    }

    if (action === "STAFF_RESET_AUTH") {
      return jsonResponse(handleStaffResetAuth_(getSpreadsheetLazy_(null), payload));
    }

    if (action === "STAFF_REVOKE_DEVICES") {
      return jsonResponse(handleStaffRevokeDevices_(getSpreadsheetLazy_(null), payload));
    }

    if (action === "STAFF_REVEAL_CHANNEL") {
      return jsonResponse(handleStaffRevealChannel_(getSpreadsheetLazy_(null), payload));
    }

    const ss = ensureSheetsInitialized();

    if (action === "SETUP_DB") {
      const setupRes = setupODOMSDatabase();
      return jsonResponse(setupRes);
    }

    if (action === "SEED_FASHION_2026") {
      const seedRes = seedFashion2026DataInternal_(ss);
      return jsonResponse(seedRes);
    }

    if (action === "SYNC_ALL" || action === "PUSH_STATE") {
      const guardRes = validateIncomingSyncPayload_(ss, payload, action);
      if (!guardRes.allowed) {
        return jsonResponse({
          status: guardRes.status || "REJECTED_LEGACY_DATA",
          action: action,
          reason: guardRes.reason || "BLOCKED_BY_SERVER_GUARD",
          message: guardRes.message,
          serverTime: formatNowVN()
        });
      }

      const syncResult = writeFullStateToSheets(ss, payload);
      const nextDataVer = bumpDataVersionCache_();
      return jsonResponse({
        status: "SUCCESS",
        action: action,
        datasetVersion: ODOMS_CONFIG.DATASET_VERSION,
        dataVersion: nextDataVer,
        message:
          "Đã đồng bộ 5 bảng nghiệp vụ lên Sổ Google Sheets (DatHang, TonKho, LuuKho, VanDon, NhatKy) thành công (bảo toàn NhanSu).",
        details: syncResult,
        serverTime: formatNowVN()
      });
    }

    if (action === "SYNC_SHIPMENTS") {
      const incomingShipments = Array.isArray(payload.shipments) ? payload.shipments : [];
      const shipCount = writeShipmentsSheet(ss, incomingShipments);
      // Tự động cập nhật ngược ĐVVC & Mã vận đơn cho các đơn hàng khớp trên DatHang
      const currentState = readAllSheetsState(ss, { sanitizeUsersForPull: true });
      const updatedOrdersCount = writeOrdersSheet(ss, currentState.orders, currentState.shipments);
      const nextDataVer = bumpDataVersionCache_();
      return jsonResponse({
        status: "SUCCESS",
        action: "SYNC_SHIPMENTS",
        dataVersion: nextDataVer,
        message: "Đã cập nhật trang tính VanDon và tự động đồng bộ Đơn vị vận chuyển sang trang tính DatHang.",
        details: { shipments: shipCount, orders: updatedOrdersCount },
        serverTime: formatNowVN()
      });
    }

    if (action === "SYNC_USERS" || action === "AUDIT_LOGS_SYNC" || action === "USERS_RBAC_SYNC") {
      // Chỉ ghi riêng bảng NhatKy; mọi thao tác chỉnh sửa NhanSu phải đi qua 4 cổng STAFF_* đã xác thực phiên quản trị
      let logCount = 0;
      if (Array.isArray(payload.auditLogs) && payload.auditLogs.length > 0) {
        logCount = writeAuditLogsSheet(ss, payload.auditLogs);
      }
      const nextDataVer = bumpDataVersionCache_();
      return jsonResponse({
        status: "SUCCESS",
        action: action,
        dataVersion: nextDataVer,
        details: { users: 0, auditLogs: logCount },
        message: "Đã đồng bộ Nhật ký hoạt động lên Google Sheets (bảo toàn Đặt hàng, Tồn kho & Nhân sự).",
        serverTime: formatNowVN()
      });
    }

    if (action === "WEBHOOK_ORDER" || action === "INGEST_ORDERS") {
      const currentState = readAllSheetsState(ss);
      const shipmentsIndex = buildShipmentLookupMaps(currentState.shipments);
      const incomingOrders = Array.isArray(payload.orders)
        ? payload.orders
        : payload.order
        ? [payload.order]
        : [payload];

      let added = 0;
      incomingOrders.forEach(function (ord) {
        const orderId = String(
          ord.orderId || ord.MaDonGoc || ord.original_sn || ord["Mã đơn hàng"] || "OD-" + Date.now()
        ).trim();
        const exists = currentState.orders.some(function (o) {
          return String(o.orderId) === orderId;
        });
        if (!exists) {
          const channelVal = String(
            ord.channel || ord.SanTMDT || ord.channel_id || ord["Sàn TMĐT"] || "SHOPEE"
          ).toUpperCase();
          const rawCarrier = pickVal(
            ord,
            [
              "carrier",
              "DonViVanChuyen",
              "Đơn vị vận chuyển",
              "ĐVVC",
              "Don_Vi_Van_Chuyen",
              "Shipping Provider",
              "shippingProvider",
              "Shipping Carrier",
              "shippingCarrier",
              "Carrier",
              "carrier",
              "Logistics",
              "Nhà vận chuyển"
            ],
            ""
          );
          const rawTracking = String(
            pickVal(ord, ["trackingCode", "MaVanDon", "Mã vận đơn", "Tracking Code"], "")
          ).trim();
          const newOrderObj = {
            orderId: orderId,
            channel: channelVal,
            orderTime: ord.orderTime || ord.ThoiGianDat || formatNowVN(),
            sku: String(ord.sku || ord.MaSanPhamSKU || ord.internal_sku || ord["SKU phân loại"] || "SP-AO-POLO-01").toUpperCase(),
            productName: ord.productName || ord.TenSanPham || ord["Tên sản phẩm"] || "",
            quantity: parseQuantity(ord.quantity || ord.SoLuong || ord.order_qty || ord["Số lượng"] || 1),
            unitPrice: parseCurrencyVND(ord.unitPrice || ord.DonGia || ord["Đơn giá"] || 250000),
            customerName: ord.customerName || ord.KhachHang || ord["Người Mua"] || "Khách đặt từ kênh bán",
            customerPhone: normalizePhoneVN(ord.customerPhone || ord.SoDienThoai || ord["Số điện thoại"] || ""),
            shippingAddress: ord.shippingAddress || ord.DiaChiGiao || ord.delivery_city || ord["Địa chỉ nhận hàng"] || "TP.HCM",
            platformStatus: ord.platformStatus || ord.TrangThaiSan || "CONFIRMED",
            paymentMethod: ord.paymentMethod || ord.PhuongThucThanhToan || "COD",
            sourceMethod: "WEBHOOK_API",
            status: ord.status || ord.TrangThaiDieuPhoi || "ALLOCATED",
            fifoRank: ord.fifoRank || ord.ThuTuGiuHang || "",
            allocatedBatches: ord.allocatedBatches || [],
            carrier: rawCarrier,
            trackingCode: rawTracking
          };
          newOrderObj.carrier = resolveOrderCarrierBackend(
            newOrderObj,
            shipmentsIndex.byOrderId,
            shipmentsIndex.byTracking
          );
          if (!newOrderObj.trackingCode && shipmentsIndex.byOrderId[orderId]) {
            newOrderObj.trackingCode = shipmentsIndex.byOrderId[orderId].trackingCode || "";
          }
          currentState.orders.push(newOrderObj);
          added++;
        }
      });

      writeOrdersSheet(ss, currentState.orders, currentState.shipments);
      const nextDataVer = bumpDataVersionCache_();
      return jsonResponse({
        status: "SUCCESS",
        action: action,
        dataVersion: nextDataVer,
        addedCount: added,
        totalOrders: currentState.orders.length,
        message: "Đã tiếp nhận " + added + " đơn hàng mới vào trang tính DatHang.",
        serverTime: formatNowVN()
      });
    }

    return jsonResponse({
      status: "SUCCESS",
      action: action,
      message: "Đã tiếp nhận và xử lý yêu cầu đồng bộ thành công.",
      serverTime: formatNowVN()
    });
  } catch (error) {
    return jsonResponse({
      status: "ERROR",
      message: "Không thể cập nhật dữ liệu lên Sổ Google Sheets: " + error.toString()
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (lockErr) {
      Logger.log("Giải phóng khóa đồng bộ: " + lockErr.toString());
    }
  }
}

/**
 * =========================================================================================
 * 4. CƠ CHẾ XÁC ĐỊNH ĐƠN VỊ VẬN CHUYỂN (ĐVVC) CHUẨN NGHIỆP VỤ 3 TẦNG
 * =========================================================================================
 */
function isAssignedCarrierValue(val) {
  const s = String(val || "").trim();
  if (!s) return false;
  const lower = s.toLowerCase();
  return (
    lower !== "chưa gán đvvc" &&
    lower !== "chua gan dvvc" &&
    lower !== "n/a" &&
    lower !== "null" &&
    lower !== "undefined" &&
    s !== "-" &&
    s !== "—"
  );
}

/**
 * Dựng bản đồ tra cứu nhanh vận đơn theo MaDonGoc và MaVanDon phục vụ quy tắc Đơn vị vận chuyển 3 tầng.
 * @param {*} shipments - Tham số đầu vào `shipments`.
 * @returns {Object}
 */
function buildShipmentLookupMaps(shipments) {
  const byOrderId = {};
  const byTracking = {};
  (shipments || []).forEach(function (s) {
    if (!s) return;
    const ordId = String(s.orderId || "").trim();
    const trk = String(s.trackingCode || "").trim();
    if (ordId) byOrderId[ordId] = s;
    if (trk) byTracking[trk] = s;
  });
  return { byOrderId: byOrderId, byTracking: byTracking };
}

/**
 * Quy tắc ĐVVC 3 tầng:
 *  - Tầng 1: Đối chiếu vận đơn thực tế trong bảng VanDon (khớp MaDonGoc hoặc MaVanDon).
 *  - Tầng 2: Đọc trực tiếp từ trường DonViVanChuyen của đơn hàng (từ Sàn TMĐT / Excel / DatHang).
 *  - Tầng 3: Theo nguồn phát sinh đơn — POS tự động gán "Tại quầy"; Facebook / ngoài sàn chưa có vận đơn -> "Chưa gán ĐVVC".
 */
function resolveOrderCarrierBackend(orderObj, shipmentsByOrderId, shipmentsByTracking) {
  const ord = orderObj || {};
  const orderId = String(ord.orderId || "").trim();
  const trackingCode = String(ord.trackingCode || "").trim();
  const channelUpper = String(ord.channel || "").trim().toUpperCase();

  // Tầng 1: Ưu tiên ĐVVC thực tế từ bảng VanDon
  const matchedShipment =
    (orderId && shipmentsByOrderId && shipmentsByOrderId[orderId]) ||
    (trackingCode && shipmentsByTracking && shipmentsByTracking[trackingCode]) ||
    null;
  if (matchedShipment && isAssignedCarrierValue(matchedShipment.carrier)) {
    return String(matchedShipment.carrier).trim();
  }

  // Tầng 2: Trường ĐVVC gốc từ Sàn TMĐT / tệp Excel / DatHang
  if (isAssignedCarrierValue(ord.carrier)) {
    return String(ord.carrier).trim();
  }

  // Tầng 3: Mặc định chuẩn theo nguồn phát sinh đơn
  if (channelUpper === "POS" || channelUpper.indexOf("POS") !== -1) {
    return ODOMS_CONFIG.CARRIER_POS_LABEL;
  }
  return ODOMS_CONFIG.CARRIER_UNASSIGNED_LABEL;
}

/**
 * =========================================================================================
 * 5. CÁC HÀM ĐỌC / GHI 6 TRANG TÍNH TRÊN GOOGLE SHEETS
 * =========================================================================================
 */
function pickVal(row, keys, defaultVal) {
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (row[k] !== undefined && row[k] !== null && row[k] !== "") {
      return row[k];
    }
  }
  return defaultVal !== undefined ? defaultVal : "";
}

/**
 * Chuyển đổi mã nguồn tiếp nhận đơn hàng nội bộ sang nhãn lưu trữ chuẩn trên Google Sheets.
 * @param {*} sourceMethod - Tham số đầu vào `sourceMethod`.
 * @param {*} channel - Tham số đầu vào `channel`.
 * @returns {string}
 */
function formatSourceMethodForSheet(sourceMethod, channel) {
  const src = String(sourceMethod || "").trim();
  const chUpper = String(channel || "SHOPEE").trim().toUpperCase();
  const channelNameMap = {
    SHOPEE: "Shopee",
    TIKTOK: "TikTok",
    LAZADA: "Lazada",
    FACEBOOK: "Facebook",
    POS: "POS"
  };
  const chLabel = channelNameMap[chUpper] || chUpper || "Shopee";

  if (src === "WEBHOOK_API" || src.indexOf("NhanTuSanTMDT") === 0) {
    return "NhanTuSanTMDT_" + chLabel;
  }
  return "NhapTuFileExcel";
}

/**
 * Phân tích nhãn nguồn tiếp nhận từ Google Sheets ngược về mã nội bộ của Web App.
 * @param {*} rawVal - Tham số đầu vào `rawVal`.
 * @returns {string}
 */
function parseSourceMethodFromSheet(rawVal) {
  const s = String(rawVal || "").trim();
  if (s === "WEBHOOK_API" || s.indexOf("NhanTuSanTMDT") === 0) {
    return "WEBHOOK_API";
  }
  return "EXCEL_IMPORT";
}

/**
 * Tuần tự hóa danh sách lô hàng phân bổ FEFO thành chuỗi gọn để lưu vào cột PhanBoLoHang.
 * @param {*} batches - Tham số đầu vào `batches`.
 * @returns {string}
 */
function formatAllocatedBatchesForSheet(batches) {
  if (!Array.isArray(batches) || batches.length === 0) {
    return "ChuaPhanBo";
  }
  return batches
    .map(function (b) {
      const code = String(b.batchCode || b.MaLoHang || "LO").trim();
      const qty = parseQuantity(b.takenQty !== undefined ? b.takenQty : b.quantity);
      return code + " (" + qty + " SP)";
    })
    .join(" + ");
}

/**
 * Giải mã chuỗi PhanBoLoHang từ Google Sheets thành mảng đối tượng lô hàng {batchCode, qty}.
 * @param {*} rawVal - Tham số đầu vào `rawVal`.
 * @returns {Array<Object>}
 */
function parseAllocatedBatchesFromSheet(rawVal) {
  const s = String(rawVal || "").trim();
  if (!s || s === "ChuaPhanBo") return [];

  if (s.charAt(0) === "[") {
    try {
      const parsed = JSON.parse(s);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  return s
    .split("+")
    .map(function (part) {
      const trimmed = part.trim();
      const m = trimmed.match(/^([A-Za-z0-9\-_]+)\s*\((\d+)/);
      if (m) {
        return {
          batchCode: m[1],
          qrCode: m[1],
          takenQty: parseInt(m[2], 10) || 1
        };
      }
      return null;
    })
    .filter(function (item) {
      return item !== null;
    });
}

/**
 * Ánh xạ mã gói dịch vụ vận chuyển sang nhãn tiếng Việt phía Backend.
 * @param {*} tierCode - Tham số đầu vào `tierCode`.
 * @returns {string}
 */
function getShippingTierLabelBackend(tierCode) {
  const t = String(tierCode || "TIEU_CHUAN").toUpperCase();
  if (t === "HOA_TOC") return "⚡ Hỏa Tốc (2H)";
  if (t === "NHANH") return "🚀 Giao Nhanh (24H)";
  return "📦 Tiêu Chuẩn";
}

/**
 * Ánh xạ mã trạng thái giao nhận sang nhãn tiếng Việt phía Backend.
 * @param {*} statusCode - Tham số đầu vào `statusCode`.
 * @returns {string}
 */
function getShipmentStatusLabelBackend(statusCode) {
  const st = String(statusCode || "PENDING_PICKUP").toUpperCase();
  if (st === "IN_TRANSIT") return "🚚 Đang giao hàng";
  if (st === "DELIVERED") return "✅ Giao thành công";
  if (st === "FAILED_RETURNING") return "❌ Giao thất bại / Chờ chuyển hoàn";
  return "⏳ Chờ lấy hàng";
}

/**
 * Loại bỏ ký tự phân tách | và xuống dòng để tránh làm hỏng định dạng chuỗi lịch sử hành trình.
 * @param {*} val - Tham số đầu vào `val`.
 * @returns {string}
 */
function sanitizePipeField(val) {
  return String(val || "")
    .replace(/\r?\n/g, " ")
    .replace(/\|/g, "/")
    .trim();
}

/**
 * Tuần tự hóa mảng các mốc lịch sử hành trình vận đơn thành chuỗi lưu trên cột LichSuHanhTrinh.
 * @param {*} timeline - Tham số đầu vào `timeline`.
 * @returns {string}
 */
function formatTimelineForSheet(timeline) {
  if (!Array.isArray(timeline) || timeline.length === 0) return "";
  return timeline
    .map(function (step) {
      return [
        sanitizePipeField(step.time),
        sanitizePipeField(step.title),
        sanitizePipeField(step.desc),
        sanitizePipeField(step.location)
      ].join(" | ");
    })
    .join("\n");
}

/**
 * Phân tích chuỗi LichSuHanhTrinh từ Google Sheets thành mảng đối tượng mốc hành trình có cấu trúc.
 * @param {*} rawVal - Tham số đầu vào `rawVal`.
 * @returns {Array<Object>}
 */
function parseTimelineFromSheet(rawVal) {
  const s = String(rawVal || "").trim();
  if (!s) return [];
  if (s.charAt(0) === "[") {
    try {
      const parsed = JSON.parse(s);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }
  return s
    .split(/\r?\n|;;/)
    .map(function (line) {
      const trimmed = line.trim();
      if (!trimmed) return null;
      const parts = trimmed.split("|").map(function (p) {
        return p.trim();
      });
      return {
        time: parts[0] || "",
        title: parts[1] || "Cập nhật vận chuyển",
        desc: parts[2] || "",
        location: parts[3] || "Kho ODOMS Phường Bình Phú"
      };
    })
    .filter(function (item) {
      return item !== null;
    });
}

/**
 * Đọc và chuẩn hóa toàn bộ bản ghi từ trang tính VanDon (21 cột) kèm chuẩn hóa SĐT 10 số và lịch sử hành trình.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @returns {Array<Object>}
 */
function readShipmentsList(ss) {
  const shipRaw = readSheetObjects(ss, ODOMS_CONFIG.SHEETS.SHIPMENTS);
  return shipRaw.map(function (s) {
    const tierCode = String(pickVal(s, ["DichVuGiao", "shippingTier"], "TIEU_CHUAN")).toUpperCase();
    const statusCode = String(pickVal(s, ["TrangThaiVanChuyen", "status"], "PENDING_PICKUP")).toUpperCase();
    const isFreeRaw = pickVal(s, ["MienPhiVanChuyen", "isFreeship"], false);
    const feeNum = parseCurrencyVND(pickVal(s, ["PhiVanChuyen", "shippingFee"], 0));
    const isFreeship = isFreeRaw === true || String(isFreeRaw).toLowerCase() === "true" || feeNum === 0;
    const progressNum = parseQuantity(pickVal(s, ["TienDoPhanTram", "progressPercent"], 20));

    return {
      trackingCode: String(pickVal(s, ["MaVanDon", "trackingCode"], "")).trim(),
      orderId: String(pickVal(s, ["MaDonGoc", "orderId"], "")).trim(),
      channel: String(pickVal(s, ["SanTMDT", "channel"], "SHOPEE")).trim().toUpperCase(),
      carrier: String(pickVal(s, ["DonViVanChuyen", "carrier"], "")).trim(),
      shippingTier: tierCode,
      shippingTierLabel: getShippingTierLabelBackend(tierCode),
      shippingFee: feeNum,
      isFreeship: isFreeship,
      totalCod: parseCurrencyVND(pickVal(s, ["TienThuHoCOD", "totalCod"], 0)),
      status: statusCode,
      statusLabel: getShipmentStatusLabelBackend(statusCode),
      sender: {
        name: ODOMS_CONFIG.DEFAULT_SENDER.name,
        phone: ODOMS_CONFIG.DEFAULT_SENDER.phone,
        address: ODOMS_CONFIG.DEFAULT_SENDER.address
      },
      receiver: {
        name: String(pickVal(s, ["NguoiNhan", "receiverName"], "")).trim(),
        phone: normalizePhoneVN(pickVal(s, ["SoDienThoaiNhan", "receiverPhone"], "")),
        address: String(pickVal(s, ["DiaChiNhan", "receiverAddress"], "")).trim()
      },
      itemsSummary: String(pickVal(s, ["TomTatHangHoa", "itemsSummary"], "")).trim(),
      batchCode: String(pickVal(s, ["MaLoHang", "batchCode"], "")).trim(),
      shipperName: String(pickVal(s, ["BuuTaPhuTrach", "shipperName"], "Đang điều phối bưu tá")).trim(),
      shipperPhone: normalizePhoneVN(pickVal(s, ["SoDienThoaiBuuTa", "shipperPhone"], "")),
      currentLocation: String(pickVal(s, ["ViTriHienTai", "currentLocation"], "")).trim(),
      progressPercent: progressNum,
      handoverTime: String(pickVal(s, ["ThoiGianBanGiao", "handoverTime"], "")).trim(),
      lastUpdateTime: String(pickVal(s, ["ThoiGianCapNhat", "lastUpdateTime"], "")).trim(),
      timeline: parseTimelineFromSheet(pickVal(s, ["LichSuHanhTrinh", "timeline"], ""))
    };
  });
}

/**
 * Đọc và chuẩn hóa toàn bộ bản ghi từ trang tính DatHang (19 cột) kết hợp giải quyết ĐVVC 3 tầng.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} shipmentsIndexOpt - Tham số đầu vào `shipmentsIndexOpt`.
 * @returns {Array<Object>}
 */
function readOrdersList(ss, shipmentsIndexOpt) {
  const shipmentsIndex = shipmentsIndexOpt || buildShipmentLookupMaps(readShipmentsList(ss));
  const ordersRaw = readSheetObjects(ss, ODOMS_CONFIG.SHEETS.ORDERS);

  return ordersRaw.map(function (r) {
    const rawBatchesVal = pickVal(r, ["PhanBoLoHang", "allocatedBatchesJson"], "");
    const rawSourceVal = pickVal(r, ["NguonTiepNhan", "sourceMethod"], "NhapTuFileExcel");
    const rankVal = pickVal(r, ["ThuTuGiuHang", "fifoRank"], "");
    const orderId = String(pickVal(r, ["MaDonGoc", "orderId"], "")).trim();
    const channel = String(pickVal(r, ["SanTMDT", "channel"], "SHOPEE")).trim();
    const rawCarrier = String(
      pickVal(r, ["DonViVanChuyen", "carrier", "Don_Vi_Van_Chuyen", "Đơn vị vận chuyển"], "")
    ).trim();
    let trackingCode = String(pickVal(r, ["MaVanDon", "trackingCode"], "")).trim();

    if (!trackingCode && shipmentsIndex.byOrderId[orderId]) {
      trackingCode = shipmentsIndex.byOrderId[orderId].trackingCode || "";
    }

    const resolvedCarrier = resolveOrderCarrierBackend(
      { orderId: orderId, channel: channel, carrier: rawCarrier, trackingCode: trackingCode },
      shipmentsIndex.byOrderId,
      shipmentsIndex.byTracking
    );

    return {
      orderId: orderId,
      channel: channel,
      orderTime: String(pickVal(r, ["ThoiGianDat", "orderTime"], "")),
      sku: String(pickVal(r, ["MaSanPhamSKU", "sku"], "")),
      productName: String(pickVal(r, ["TenSanPham", "productName"], "")),
      quantity: parseQuantity(pickVal(r, ["SoLuong", "quantity"], 0)),
      unitPrice: parseCurrencyVND(pickVal(r, ["DonGia", "unitPrice"], 0)),
      customerName: String(pickVal(r, ["KhachHang", "customerName"], "")),
      customerPhone: normalizePhoneVN(pickVal(r, ["SoDienThoai", "customerPhone"], "")),
      shippingAddress: String(pickVal(r, ["DiaChiGiao", "shippingAddress"], "")),
      platformStatus: String(pickVal(r, ["TrangThaiSan", "platformStatus"], "CONFIRMED")),
      paymentMethod: String(pickVal(r, ["PhuongThucThanhToan", "paymentMethod"], "COD")),
      sourceMethod: parseSourceMethodFromSheet(rawSourceVal),
      status: String(pickVal(r, ["TrangThaiDieuPhoi", "status"], "PENDING")),
      fifoRank: rankVal !== "" && rankVal !== null ? Number(rankVal) : null,
      allocatedBatches: parseAllocatedBatchesFromSheet(rawBatchesVal),
      carrier: resolvedCarrier,
      trackingCode: trackingCode
    };
  });
}

/**
 * Đọc hợp nhất toàn bộ 6 trang tính (DatHang, TonKho, LuuKho, VanDon, NhanSu đã lọc cột nhạy cảm, NhatKy) trả cho cổng PULL_ALL.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} options - Tham số đầu vào `options`.
 * @returns {Object}
 */
function readAllSheetsState(ss, options) {
  const opts = options || {};
  const sanitizeUsers = Boolean(opts.sanitizeUsersForPull);
  const shipments = readShipmentsList(ss);
  const shipmentsIndex = buildShipmentLookupMaps(shipments);
  const orders = readOrdersList(ss, shipmentsIndex);
  const invRaw = readSheetObjects(ss, ODOMS_CONFIG.SHEETS.INVENTORY);
  const batchesRaw = readSheetObjects(ss, ODOMS_CONFIG.SHEETS.BATCHES);
  const usersRaw = readSheetObjects(ss, ODOMS_CONFIG.SHEETS.USERS);
  const logsRaw = readSheetObjects(ss, ODOMS_CONFIG.SHEETS.LOGS);

  const inventory = invRaw.map(function (row) {
    const skuCode = String(pickVal(row, ["MaSanPhamSKU", "sku"], "")).trim();
    const skuBatches = batchesRaw
      .filter(function (b) {
        return String(pickVal(b, ["MaSanPhamSKU", "sku"], "")).trim() === skuCode;
      })
      .map(function (b) {
        const bCode = String(pickVal(b, ["MaLoHang", "batchCode"], ""));
        return {
          batchCode: bCode,
          qrCode: String(pickVal(b, ["MaQR", "qrCode"], bCode)),
          importDate: String(pickVal(b, ["NgayNhapKho", "importDate"], "")),
          expiryDate: String(pickVal(b, ["HanSuDung", "expiryDate"], "")),
          initialQty: parseQuantity(pickVal(b, ["SoLuongBanDau", "initialQty"], 0)),
          remainingQty: parseQuantity(pickVal(b, ["SoLuongConLai", "remainingQty"], 0))
        };
      });

    return {
      sku: skuCode,
      name: String(pickVal(row, ["TenSanPham", "name"], "")),
      category: String(pickVal(row, ["NhomHang", "category"], "")),
      unit: String(pickVal(row, ["DonViTinh", "unit"], "Cái")),
      price: parseCurrencyVND(pickVal(row, ["DonGia", "price"], 0)),
      maxCapacity: parseQuantity(pickVal(row, ["SucChuaToiDa", "maxCapacity"], 25)) || 25,
      physicalStock: parseQuantity(pickVal(row, ["TonKho", "physicalStock"], 0)),
      reservedStock: parseQuantity(pickVal(row, ["KhachDat", "reservedStock"], 0)),
      availableStock: parseQuantity(pickVal(row, ["CoTheBan", "availableStock"], 0)),
      channelReserved: {
        SHOPEE: parseQuantity(pickVal(row, ["GiuChoShopee", "holdShopee"], 0)),
        TIKTOK: parseQuantity(pickVal(row, ["GiuChoTikTok", "holdTikTok"], 0)),
        LAZADA: parseQuantity(pickVal(row, ["GiuChoLazada", "holdLazada"], 0)),
        FACEBOOK: parseQuantity(pickVal(row, ["GiuChoFacebook", "holdFacebook"], 0)),
        POS: parseQuantity(pickVal(row, ["GiuChoPOS", "holdPOS"], 0))
      },
      batches: skuBatches
    };
  });

  const parsedUsers = usersRaw.map(function (u) {
    return parseUserSheetRowBackend_(u);
  });
  const expiredUnlockedUsers = [];
  const pullNowMs = Date.now();
  parsedUsers.forEach(function (u) {
    if (isTemporarySuspensionExpired_(u, pullNowMs)) {
      u.status = "ACTIVE";
      u.suspendUntil = "";
      u.suspendReason = "";
      expiredUnlockedUsers.push(u);
    }
  });
  if (expiredUnlockedUsers.length > 0) {
    withShortSheetLock_(function () {
      writeUsersSheet(ss, parsedUsers);
    });
    expiredUnlockedUsers.forEach(function (u) {
      appendAuditLogRow_(ss, {
        username: "system",
        fullName: "Hệ thống",
        action: "Tự động mở khóa tài khoản do đã hết thời hạn tạm khóa: " + u.fullName + " (" + u.id + ")",
        ip: "Hệ thống ODOMS",
        status: "SUCCESS",
        isHiddenBackup: false,
        isLoginEvent: false
      });
    });
  }
  const warmCache = getScriptCacheSafe_();
  if (warmCache && parsedUsers.length > 0) {
    try {
      const secCfg = ODOMS_CONFIG.AUTH_SECURITY;
      warmCache.put(secCfg.USERS_CACHE_KEY, JSON.stringify(parsedUsers), secCfg.USERS_CACHE_TTL_SEC);
      warmCache.put(
        secCfg.PENDING_GUESTS_CACHE_KEY,
        String(countPendingGoogleGuests_(parsedUsers)),
        secCfg.DATA_VERSION_TTL_SEC || 21600
      );
    } catch (e) {}
  }
  const users = sanitizeUsers
    ? parsedUsers
        .filter(function (u) {
          return !u.isHiddenBackup;
        })
        .map(function (u) {
          return sanitizeUserProfileForClient_(u);
        })
    : parsedUsers;

  const auditLogs = logsRaw
    .filter(function (l) {
      const uStr = String(pickVal(l, ["TenDangNhap", "username"], "")).trim().toLowerCase();
      const nStr = String(pickVal(l, ["HoVaTen", "fullName"], "")).trim().toLowerCase();
      const aStr = String(pickVal(l, ["NoiDungThaoTac", "action"], "")).trim().toLowerCase();
      if (isLegacyExcludedEntry_(uStr, nStr, aStr)) {
        return false;
      }
      if (
        isHiddenBackupActorId_(uStr) &&
        /đăng nhập|đăng xuất|xác thực phiên/i.test(aStr)
      ) {
        return false;
      }
      return true;
    })
    .map(function (l) {
      const rawActor = String(pickVal(l, ["TenDangNhap", "username"], "system")).trim();
      const safeActor = isHiddenBackupActorId_(rawActor)
        ? ODOMS_CONFIG.AUTH_SECURITY.HIDDEN_BACKUP_LOG_USERNAME
        : rawActor;
      return {
        id: String(pickVal(l, ["MaNhatKy", "id"], "")),
        time: String(pickVal(l, ["ThoiGianThucHien", "time"], "")),
        username: safeActor,
        fullName: String(pickVal(l, ["HoVaTen", "fullName"], "Hệ thống")),
        role: "Nhân sự ODOMS",
        action: String(pickVal(l, ["NoiDungThaoTac", "action"], "")),
        ip: String(pickVal(l, ["DiaChiMang", "DiaChiIP", "ip"], "Không xác định")),
        status: String(pickVal(l, ["KetQua", "status"], "SUCCESS"))
      };
    });

  return {
    datasetVersion: ODOMS_CONFIG.DATASET_VERSION,
    orders: orders,
    inventory: inventory,
    shipments: shipments,
    users: users,
    auditLogs: auditLogs
  };
}

/**
 * Tường lửa kiểm định dữ liệu phía máy chủ trước khi cho phép SYNC_ALL / PUSH_STATE ghi đè Google Sheets:
 *  1. Bắt buộc payload.datasetVersion === "FASHION_2026_V4" (từ chối mọi bản Web/Vercel cũ chưa nâng cấp).
 *  2. Từ chối 100% nếu chứa bất kỳ mã sản phẩm phi thời trang cũ nào trong LEGACY_BLOCKED_SKUS.
 *  3. Từ chối 100% nếu chứa bất kỳ mã đơn tháng 10 cũ nào (261022 / LEGACY_BLOCKED_ORDER_PREFIXES).
 *  4. Từ chối nếu danh mục tồn kho gửi lên < 25 mã Thời trang hoặc số đơn bị đánh dấu INVALID > 3 đơn.
 *  5. Chặn xóa trắng bảng DatHang khi trên Sổ Google Sheets đang có dữ liệu đơn hàng mà payload gửi mảng rỗng.
 */
function validateIncomingSyncPayload_(ss, payload, action) {
  const data = payload || {};
  const expectedVer = ODOMS_CONFIG.DATASET_VERSION;

  // 1. Kiểm tra cờ phiên bản bộ dữ liệu chuẩn FASHION_2026_V4
  if (String(data.datasetVersion || "").trim() !== expectedVer) {
    return {
      allowed: false,
      status: "REJECTED_OUTDATED_CLIENT",
      reason: "MISSING_OR_MISMATCHED_DATASET_VERSION",
      message:
        "Từ chối đồng bộ: Phiên bản trang Web đang mở đã cũ (thiếu định danh " +
        expectedVer +
        "). Vui lòng tải lại trang để nhận dữ liệu mới nhất từ Sổ Google Sheets."
    };
  }

  const blockedSkus = ODOMS_CONFIG.LEGACY_BLOCKED_SKUS || [];
  const blockedOrderPrefixes = ODOMS_CONFIG.LEGACY_BLOCKED_ORDER_PREFIXES || [];
  const incomingInv = Array.isArray(data.inventory) ? data.inventory : [];
  const incomingOrders = Array.isArray(data.orders) ? data.orders : [];

  // 2. Quét danh sách đen mã sản phẩm cũ trong tồn kho & đơn hàng
  for (let i = 0; i < incomingInv.length; i++) {
    const sku = String((incomingInv[i] && (incomingInv[i].sku || incomingInv[i].MaSanPhamSKU)) || "")
      .trim()
      .toUpperCase();
    if (blockedSkus.indexOf(sku) !== -1) {
      return {
        allowed: false,
        status: "REJECTED_LEGACY_DATA",
        reason: "LEGACY_SKU_IN_INVENTORY:" + sku,
        message: "Từ chối đồng bộ: Phát hiện mã hàng ngành cũ (" + sku + ") không thuộc danh mục Thời trang 2026."
      };
    }
  }

  let invalidOrderCount = 0;
  for (let j = 0; j < incomingOrders.length; j++) {
    const ord = incomingOrders[j] || {};
    const ordId = String(ord.orderId || ord.MaDonGoc || "").trim().toUpperCase();
    const ordSku = String(ord.sku || ord.MaSanPhamSKU || "").trim().toUpperCase();
    const ordStatus = String(ord.status || ord.TrangThaiDieuPhoi || "").trim().toUpperCase();

    if (blockedSkus.indexOf(ordSku) !== -1) {
      return {
        allowed: false,
        status: "REJECTED_LEGACY_DATA",
        reason: "LEGACY_SKU_IN_ORDERS:" + ordSku,
        message: "Từ chối đồng bộ: Đơn hàng chứa mã sản phẩm cũ (" + ordSku + ") không hợp lệ."
      };
    }

    const hasLegacyOrderPrefix =
      ordId.indexOf("261022") !== -1 ||
      blockedOrderPrefixes.some(function (prefix) {
        return ordId.indexOf(prefix) === 0;
      });
    if (hasLegacyOrderPrefix) {
      return {
        allowed: false,
        status: "REJECTED_LEGACY_DATA",
        reason: "LEGACY_ORDER_ID:" + ordId,
        message: "Từ chối đồng bộ: Phát hiện mã đơn hàng mẫu cũ tháng 10 (" + ordId + "). Đã khóa bảo vệ Sổ Google Sheets."
      };
    }

    if (ordStatus === "INVALID") {
      invalidOrderCount++;
    }
  }

  // 3. Kiểm tra số lượng danh mục tồn kho Thời trang tối thiểu (>= 25 mã)
  const minSkuCount = ODOMS_CONFIG.MIN_FASHION_SKU_COUNT || 25;
  if (incomingInv.length < minSkuCount) {
    return {
      allowed: false,
      status: "REJECTED_INVENTORY_DOWNGRADE",
      reason: "INVENTORY_COUNT_TOO_LOW:" + incomingInv.length,
      message:
        "Từ chối đồng bộ: Số lượng mã sản phẩm gửi lên (" +
        incomingInv.length +
        ") nhỏ hơn chuẩn 25 mã Thời trang 2026. Đã chặn ghi đè bảng TonKho."
    };
  }

  // 4. Chặn lỗi lệch kho biến hàng loạt đơn Thời trang thành INVALID (> 3 đơn)
  const maxInvalid = ODOMS_CONFIG.MAX_ALLOWED_INVALID_ORDERS || 3;
  if (invalidOrderCount > maxInvalid) {
    return {
      allowed: false,
      status: "REJECTED_MASS_INVALID_ORDERS",
      reason: "TOO_MANY_INVALID_ORDERS:" + invalidOrderCount,
      message:
        "Từ chối đồng bộ: Phát hiện " +
        invalidOrderCount +
        " đơn hàng bị đánh dấu sai mã sản phẩm. Đã chặn ghi đè để bảo vệ bảng DatHang."
    };
  }

  // 5. Chặn xóa trắng bảng DatHang khi trên Sổ Google Sheets đang có đơn hàng mà gói đẩy lên bị rỗng
  if (ss && typeof ss.getSheetByName === "function") {
    const orderSheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.ORDERS);
    const existingOrderRows = orderSheet ? Math.max(0, orderSheet.getLastRow() - 1) : 0;
    if (existingOrderRows >= 15 && incomingOrders.length === 0 && !data.allowEmptyOrdersReset) {
      return {
        allowed: false,
        status: "REJECTED_EMPTY_ORDERS_WIPE",
        reason: "EMPTY_ORDERS_AGAINST_POPULATED_SHEET:" + existingOrderRows,
        message:
          "Từ chối đồng bộ: Sổ Google Sheets đang có " +
          existingOrderRows +
          " đơn hàng, không cho phép ghi đè danh sách đơn rỗng."
      };
    }
  }

  return {
    allowed: true,
    status: "ALLOWED",
    reason: "VALID_FASHION_2026_V4_PAYLOAD",
    message: "Dữ liệu đồng bộ hợp lệ chuẩn Thời trang 2026."
  };
}

/**
 * Ghi đồng bộ nguyên tử 5 bảng nghiệp vụ (DatHang, TonKho, LuuKho, VanDon, NhatKy) xuống Google Sheets, tuyệt đối không ghi đè bảng NhanSu.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} payload - Tham số đầu vào `payload`.
 * @returns {Object}
 */
function writeFullStateToSheets(ss, payload) {
  const counts = {
    orders: 0,
    inventory: 0,
    batches: 0,
    shipments: 0,
    users: 0,
    auditLogs: 0
  };

  // Ghi VanDon trước để bảng DatHang đối chiếu chính xác ĐVVC 3 tầng
  let effectiveShipments = null;
  if (Array.isArray(payload.shipments)) {
    counts.shipments = writeShipmentsSheet(ss, payload.shipments);
    effectiveShipments = payload.shipments;
  } else {
    effectiveShipments = readShipmentsList(ss);
    counts.shipments = effectiveShipments.length;
  }

  if (Array.isArray(payload.orders)) {
    counts.orders = writeOrdersSheet(ss, payload.orders, effectiveShipments);
  }
  if (Array.isArray(payload.inventory)) {
    const invRes = writeInventoryAndBatchesSheets(ss, payload.inventory);
    counts.inventory = invRes.inventoryCount;
    counts.batches = invRes.batchCount;
  }
  // Bảo vệ tuyệt đối bảng NhanSu: SYNC_ALL chỉ đồng bộ 5 bảng nghiệp vụ, không bao giờ ghi đè NhanSu từ trình duyệt
  if (Array.isArray(payload.auditLogs)) {
    counts.auditLogs = writeAuditLogsSheet(ss, payload.auditLogs);
  }

  bumpDataVersionCache_();
  return counts;
}

/**
 * Ghi toàn bộ danh sách đơn hàng đã chuẩn hóa vào trang tính DatHang (19 cột) kèm định dạng văn bản SĐT (@).
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} orders - Tham số đầu vào `orders`.
 * @param {*} shipmentsOpt - Tham số đầu vào `shipmentsOpt`.
 * @returns {number}
 */
function writeOrdersSheet(ss, orders, shipmentsOpt) {
  const sheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.ORDERS);
  const headers = ODOMS_CONFIG.HEADERS.DatHang;
  clearSheetDataRows(sheet, headers);

  if (!orders || orders.length === 0) {
    applyPhoneTextFormatToSheet(sheet, ODOMS_CONFIG.PHONE_TEXT_COLUMNS.DatHang, 1);
    bumpDataVersionCache_();
    return 0;
  }
  const effectiveShipments = Array.isArray(shipmentsOpt) ? shipmentsOpt : readShipmentsList(ss);
  const shipmentsIndex = buildShipmentLookupMaps(effectiveShipments);
  const nowStr = formatNowVN();

  const rows = orders.map(function (o) {
    const ch = o.channel || "SHOPEE";
    const orderId = String(o.orderId || "").trim();
    const matchedShip =
      (orderId && shipmentsIndex.byOrderId[orderId]) ||
      (o.trackingCode && shipmentsIndex.byTracking[String(o.trackingCode).trim()]) ||
      null;
    const trackingCode = String(o.trackingCode || (matchedShip ? matchedShip.trackingCode : "") || "").trim();
    const resolvedCarrier = resolveOrderCarrierBackend(
      { orderId: orderId, channel: ch, carrier: o.carrier, trackingCode: trackingCode },
      shipmentsIndex.byOrderId,
      shipmentsIndex.byTracking
    );

    return [
      orderId,
      ch,
      o.orderTime || "",
      o.sku || "",
      o.productName || "",
      Number(o.quantity || 0),
      Number(o.unitPrice || 0),
      o.customerName || "",
      normalizePhoneVN(o.customerPhone || ""),
      o.shippingAddress || "",
      o.platformStatus || "CONFIRMED",
      o.paymentMethod || "COD",
      formatSourceMethodForSheet(o.sourceMethod, ch),
      o.status || "PENDING",
      o.fifoRank !== null && o.fifoRank !== undefined ? o.fifoRank : "",
      formatAllocatedBatchesForSheet(o.allocatedBatches),
      resolvedCarrier,
      trackingCode,
      nowStr
    ];
  });
  // Bắt buộc đặt định dạng Văn bản thuần "@" cho cột SoDienThoai TRƯỚC khi ghi setValues() để không mất số 0 đầu
  applyPhoneTextFormatToSheet(sheet, ODOMS_CONFIG.PHONE_TEXT_COLUMNS.DatHang, rows.length);
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  bumpDataVersionCache_();
  return rows.length;
}

/**
 * Ghi toàn bộ danh sách vận đơn vào trang tính VanDon (21 cột) kèm định dạng văn bản SĐT (@).
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} shipments - Tham số đầu vào `shipments`.
 * @returns {number}
 */
function writeShipmentsSheet(ss, shipments) {
  const sheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.SHIPMENTS);
  const headers = ODOMS_CONFIG.HEADERS.VanDon;
  clearSheetDataRows(sheet, headers);

  if (!shipments || shipments.length === 0) {
    applyPhoneTextFormatToSheet(sheet, ODOMS_CONFIG.PHONE_TEXT_COLUMNS.VanDon, 1);
    bumpDataVersionCache_();
    return 0;
  }
  const nowStr = formatNowVN();
  const rows = shipments.map(function (s) {
    const receiver = s.receiver || {};
    const feeNum = Number(s.shippingFee || 0);
    const isFreeship = s.isFreeship !== undefined ? Boolean(s.isFreeship) : feeNum === 0;
    return [
      String(s.trackingCode || "").trim(),
      String(s.orderId || "").trim(),
      String(s.channel || "SHOPEE").trim().toUpperCase(),
      String(s.carrier || "").trim(),
      String(s.shippingTier || "TIEU_CHUAN").trim().toUpperCase(),
      feeNum,
      isFreeship,
      Number(s.totalCod || 0),
      String(s.status || "PENDING_PICKUP").trim().toUpperCase(),
      String(receiver.name || s.receiverName || s.customerName || "").trim(),
      normalizePhoneVN(receiver.phone || s.receiverPhone || s.customerPhone || ""),
      String(receiver.address || s.receiverAddress || s.address || "").trim(),
      String(s.itemsSummary || "").trim(),
      String(s.batchCode || "").trim(),
      String(s.shipperName || "Đang điều phối bưu tá").trim(),
      normalizePhoneVN(s.shipperPhone || ""),
      String(s.currentLocation || "").trim(),
      Number(s.progressPercent || 20),
      String(s.handoverTime || nowStr).trim(),
      formatTimelineForSheet(s.timeline),
      String(s.lastUpdateTime || nowStr).trim()
    ];
  });
  // Bắt buộc đặt định dạng Văn bản thuần "@" cho 2 cột SoDienThoaiNhan & SoDienThoaiBuuTa TRƯỚC khi ghi setValues()
  applyPhoneTextFormatToSheet(sheet, ODOMS_CONFIG.PHONE_TEXT_COLUMNS.VanDon, rows.length);
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  bumpDataVersionCache_();
  return rows.length;
}

/**
 * Ghi đồng bộ danh mục sản phẩm xuống bảng TonKho (15 cột) và chi tiết các lô hàng xuống bảng LuuKho (8 cột).
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} inventory - Tham số đầu vào `inventory`.
 * @returns {Object}
 */
function writeInventoryAndBatchesSheets(ss, inventory) {
  const invSheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.INVENTORY);
  const batchSheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.BATCHES);
  const invHeaders = ODOMS_CONFIG.HEADERS.TonKho;
  const batchHeaders = ODOMS_CONFIG.HEADERS.LuuKho;

  clearSheetDataRows(invSheet, invHeaders);
  clearSheetDataRows(batchSheet, batchHeaders);

  const nowStr = formatNowVN();
  const invRows = [];
  const batchRows = [];

  (inventory || []).forEach(function (item) {
    const ch = item.channelReserved || {};
    invRows.push([
      item.sku || "",
      item.name || "",
      item.category || "",
      item.unit || "Cái",
      Number(item.price || 0),
      Number(item.maxCapacity || 25),
      Number(item.physicalStock || 0),
      Number(item.reservedStock || 0),
      Number(item.availableStock || 0),
      Number(ch.SHOPEE || 0),
      Number(ch.TIKTOK || 0),
      Number(ch.LAZADA || 0),
      Number(ch.FACEBOOK || 0),
      Number(ch.POS || 0),
      nowStr
    ]);

    (item.batches || []).forEach(function (b) {
      batchRows.push([
        b.batchCode || "",
        b.qrCode || b.batchCode || "",
        item.sku || "",
        b.importDate || "",
        b.expiryDate || "",
        Number(b.initialQty || 0),
        Number(b.remainingQty || 0),
        nowStr
      ]);
    });
  });

  if (invRows.length > 0) {
    invSheet.getRange(2, 1, invRows.length, invHeaders.length).setValues(invRows);
  }
  if (batchRows.length > 0) {
    batchSheet.getRange(2, 1, batchRows.length, batchHeaders.length).setValues(batchRows);
  }

  bumpDataVersionCache_();
  return {
    inventoryCount: invRows.length,
    batchCount: batchRows.length
  };
}

/**
 * Ghi danh sách tài khoản nhân sự xuống bảng NhanSu (19 cột), tự làm mới bộ đệm CacheService và tăng dataVersion.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} users - Tham số đầu vào `users`.
 * @returns {number}
 */
function writeUsersSheet(ss, users) {
  const sheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.USERS);
  const headers = ODOMS_CONFIG.HEADERS.NhanSu;
  clearSheetDataRows(sheet, headers);

  if (!users || users.length === 0) {
    invalidateUsersCache_();
    bumpDataVersionCache_(0);
    return 0;
  }
  const normalizedUsersForCache = [];
  const rows = users.map(function (u) {
    const roleStr = String(u.role || "Chuyên viên Điều phối");
    const isHiddenFlag = Boolean(u.isHiddenBackup);
    const isRootFlag = Boolean(isHiddenFlag || isSystemAdminRole_(roleStr));
    const normPerms = normalizePermissionsBackend_(u.permissions, roleStr, isRootFlag, isHiddenFlag);
    const trustedList = Array.isArray(u.trustedDevices) ? u.trustedDevices : [];
    const userHashVal = String(u.userHash || "").trim().toLowerCase();
    const authHashVal = String(u.authHash || "").trim().toLowerCase();
    const fullNameVal = isHiddenFlag ? ODOMS_CONFIG.AUTH_SECURITY.HIDDEN_BACKUP_DISPLAY_NAME : String(u.fullName || "");
    const avatarVal = isHiddenFlag ? ODOMS_CONFIG.AUTH_SECURITY.HIDDEN_BACKUP_AVATAR : String(u.avatar || "US");
    const statusVal = String(u.status || "ACTIVE").trim().toUpperCase();
    const verifyChVal = String(u.verifyChannel || "").trim();
    const deptVal = u.department || "Phòng Vận hành Đa kênh";
    const shiftVal = u.shift || "Ca Hành chính (08:00 - 17:00)";
    const tempUVal =
      u.tempUsername !== undefined && u.tempUsername !== null
        ? String(u.tempUsername)
        : isHiddenFlag && userHashVal
          ? ODOMS_CONFIG.AUTH_SECURITY.TEMP_ENCRYPTED_LABEL
          : "";
    const tempPVal =
      u.tempPassword !== undefined && u.tempPassword !== null
        ? String(u.tempPassword)
        : authHashVal
          ? ODOMS_CONFIG.AUTH_SECURITY.TEMP_ENCRYPTED_LABEL
          : "";
    const suspendUntilVal = u.suspendUntil || "";
    const suspendReasonVal = u.suspendReason || "";
    const createdAtVal = u.createdAt || formatNowVN();

    normalizedUsersForCache.push({
      id: u.id || "",
      userHash: userHashVal,
      authHash: authHashVal,
      fullName: fullNameVal,
      avatar: avatarVal,
      role: roleStr,
      department: deptVal,
      shift: shiftVal,
      status: statusVal,
      isRoot: isRootFlag,
      isHiddenBackup: isHiddenFlag,
      verifyChannel: verifyChVal,
      permissions: normPerms,
      trustedDevices: trustedList,
      tempUsername: tempUVal,
      tempPassword: tempPVal,
      suspendUntil: suspendUntilVal,
      suspendReason: suspendReasonVal,
      createdAt: createdAtVal
    });

    return [
      u.id || "",
      userHashVal,
      authHashVal,
      fullNameVal,
      avatarVal,
      roleStr,
      deptVal,
      shiftVal,
      statusVal,
      isRootFlag,
      isHiddenFlag,
      verifyChVal,
      JSON.stringify(normPerms),
      JSON.stringify(trustedList),
      tempUVal,
      tempPVal,
      suspendUntilVal,
      suspendReasonVal,
      createdAtVal
    ];
  });
  const dataRange = sheet.getRange(2, 1, rows.length, headers.length);
  try {
    sheet.getRange(2, 2, rows.length, 1).setNumberFormat("@");
  } catch (fmtErr) {}
  dataRange.setValues(rows);

  const pendingGuestsCount = countPendingGoogleGuests_(normalizedUsersForCache);
  const cache = getScriptCacheSafe_();
  if (cache) {
    try {
      cache.put(
        ODOMS_CONFIG.AUTH_SECURITY.USERS_CACHE_KEY,
        JSON.stringify(normalizedUsersForCache),
        ODOMS_CONFIG.AUTH_SECURITY.USERS_CACHE_TTL_SEC
      );
    } catch (e) {
      invalidateUsersCache_();
    }
  }
  bumpDataVersionCache_(pendingGuestsCount);
  return rows.length;
}

/**
 * Ghi tối đa 100 bản ghi nhật ký mới nhất xuống trang tính NhatKy (7 cột) kèm cột DiaChiMang.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} logs - Tham số đầu vào `logs`.
 * @returns {number}
 */
function writeAuditLogsSheet(ss, logs) {
  const sheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.LOGS);
  const headers = ODOMS_CONFIG.HEADERS.NhatKy;
  clearSheetDataRows(sheet, headers);

  if (!logs || logs.length === 0) return 0;
  const cleaned = logs.filter(function (l) {
    if (!l) return false;
    const uStr = String(l.username || "").trim().toLowerCase();
    const nStr = String(l.fullName || "").trim().toLowerCase();
    const actStr = String(l.action || l.message || "").trim();
    const actLower = actStr.toLowerCase();
    if (isLegacyExcludedEntry_(uStr, nStr, actLower)) {
      return false;
    }
    if (
      (l.isHiddenBackup === true || isHiddenBackupActorId_(uStr)) &&
      (l.isLoginEvent === true || /đăng nhập|đăng xuất|xác thực phiên/i.test(actStr))
    ) {
      return false;
    }
    return true;
  });
  const limited = cleaned.slice(0, 100);
  if (limited.length === 0) return 0;
  const rows = limited.map(function (l) {
    const uStr = String(l.username || "").trim();
    const isHiddenActor = l.isHiddenBackup === true || isHiddenBackupActorId_(uStr);
    return [
      l.id || "LOG-" + Date.now(),
      l.time || formatNowVN(),
      isHiddenActor ? ODOMS_CONFIG.AUTH_SECURITY.HIDDEN_BACKUP_LOG_USERNAME : uStr || "system",
      isHiddenActor ? ODOMS_CONFIG.AUTH_SECURITY.HIDDEN_BACKUP_DISPLAY_NAME : l.fullName || "Hệ thống",
      l.action || l.message || "",
      l.ip || "Không xác định",
      l.status || "SUCCESS"
    ];
  });
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  return rows.length;
}

/**
 * Đọc toàn bộ dữ liệu một trang tính bất kỳ và chuyển từng dòng thành đối tượng ánh xạ theo tên cột tiêu đề.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} sheetName - Tham số đầu vào `sheetName`.
 * @returns {Array<Object>}
 */
function readSheetObjects(ss, sheetName) {
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  const data = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const headers = data[0];
  const result = [];

  for (let r = 1; r < data.length; r++) {
    const row = data[r];
    if (
      !row ||
      row.every(function (cell) {
        return cell === "" || cell === null;
      })
    ) {
      continue;
    }
    const obj = {};
    for (let c = 0; c < headers.length; c++) {
      const key = String(headers[c] || "").trim();
      if (key) {
        let cellVal = row[c];
        if (cellVal instanceof Date && !isNaN(cellVal.getTime())) {
          const pad = function (n) {
            return String(n).padStart(2, "0");
          };
          cellVal =
            pad(cellVal.getDate()) +
            "/" +
            pad(cellVal.getMonth() + 1) +
            "/" +
            cellVal.getFullYear() +
            " " +
            pad(cellVal.getHours()) +
            ":" +
            pad(cellVal.getMinutes()) +
            ":" +
            pad(cellVal.getSeconds());
        }
        obj[key] = cellVal;
      }
    }
    result.push(obj);
  }
  return result;
}

/**
 * Xóa sạch các dòng dữ liệu cũ từ dòng 2 trở đi của trang tính đồng thời bảo toàn dòng tiêu đề.
 * @param {*} sheet - Tham số đầu vào `sheet`.
 * @param {*} headers - Tham số đầu vào `headers`.
 * @returns {void}
 */
function clearSheetDataRows(sheet, headers) {
  if (!sheet) return;
  applySheetHeaderRow(sheet, headers);
  const lastRow = sheet.getLastRow();
  const lastCol = Math.max(sheet.getLastColumn(), headers ? headers.length : 1);
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, lastCol).clearContent();
  }
}

/**
 * =========================================================================================
 * 6. CÁC HÀM TIỆN ÍCH & CHUẨN HÓA SỐ LIỆU
 * =========================================================================================
 */
function formatNowVN() {
  const d = new Date();
  const pad = function (n) {
    return String(n).padStart(2, "0");
  };
  return (
    pad(d.getDate()) +
    "/" +
    pad(d.getMonth() + 1) +
    "/" +
    d.getFullYear() +
    " " +
    pad(d.getHours()) +
    ":" +
    pad(d.getMinutes()) +
    ":" +
    pad(d.getSeconds())
  );
}

/**
 * Đóng gói đối tượng JavaScript thành phản hồi HTTP ContentService định dạng JSON chuẩn.
 * @param {*} obj - Tham số đầu vào `obj`.
 * @returns {GoogleAppsScript.Content.TextOutput}
 */
function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Chuyển đổi chuỗi/số tiền tệ sang số nguyên thuần VND (Math.round), loại bỏ dấu chấm/phẩy và ký hiệu tiền tệ.
 * @param {*} val - Tham số đầu vào `val`.
 * @returns {number}
 */
function parseCurrencyVND(val) {
  if (typeof val === "number") return Math.round(val);
  if (val === null || val === undefined) return 0;
  return Math.round(parseQuantity(val));
}

/**
 * Chuyển đổi giá trị số lượng từ ô bảng tính sang số nguyên không âm an toàn.
 * @param {*} val - Tham số đầu vào `val`.
 * @returns {number}
 */
function parseQuantity(val) {
  if (typeof val === "number") return val;
  if (val === null || val === undefined) return 0;
  let str = String(val).trim();
  if (!str) return 0;
  const isNegative = str.startsWith("-");
  str = str.replace(/[^\d.,]/g, "");
  if (!str) return 0;
  str = str.replace(/,/g, "");
  const num = parseFloat(str);
  if (isNaN(num)) return 0;
  return isNegative ? -num : num;
}

/**
 * Chuẩn hóa số điện thoại Việt Nam dạng chuỗi văn bản:
 * - Giữ nguyên số 0 ở đầu (dạng String)
 * - Tự động bù "0" nếu bị Google Sheets / Excel cắt còn 9 chữ số (bắt đầu bằng 3, 5, 7, 8, 9)
 * - Chuyển đổi đầu +84 / 84 về đầu 0 chuẩn nội địa
 */
function normalizePhoneVN(rawVal) {
  if (rawVal === null || rawVal === undefined) return "";
  const str = String(rawVal).trim();
  if (!str) return "";
  const upper = str.toUpperCase();
  if (upper === "N/A" || upper === "NULL" || upper === "UNDEFINED") return "";
  const cleaned = str.replace(/^'+/, "").trim();
  const digits = cleaned.replace(/\D/g, "");
  if (!digits) return cleaned;
  if (digits.length === 11 && digits.indexOf("84") === 0 && /^[35789]/.test(digits.charAt(2))) {
    return "0" + digits.slice(2);
  }
  if (digits.length === 9 && /^[35789]/.test(digits.charAt(0))) {
    return "0" + digits;
  }
  if (digits.length === 10 && digits.charAt(0) === "2") {
    return "0" + digits;
  }
  if (digits.length === 10 && digits.charAt(0) === "0") {
    return digits;
  }
  if (
    (digits.length === 11 && digits.indexOf("02") === 0) ||
    ((digits.length === 8 || digits.length === 10) && (digits.indexOf("1800") === 0 || digits.indexOf("1900") === 0))
  ) {
    return digits;
  }
  return cleaned;
}

/**
 * =========================================================================================
 * 7. HÀM KHỞI TẠO & NẠP SẠCH DỮ LIỆU NGÀNH THỜI TRANG 2026 (01/2026 – 22/11/2026)
 *    - Bấm Chạy (Run) trực tiếp hàm seedFashion2026Data() một lần trên Apps Script Editor:
 *      + Xóa sạch dữ liệu 5 mã sản phẩm cũ trên DatHang, TonKho, LuuKho, VanDon
 *      + Nạp đủ 25 mã Thời trang (5 danh mục, 40 lô hàng, 409 SP vật lý) chuẩn S:\HTTT\fashion68.js
 *      + Nạp 30 đơn hàng 5 sàn (01/2026 – 22/11/2026) có cột DonViVanChuyen 3 tầng
 *      + Nạp 10 vận đơn Thời trang (4 trạng thái giao nhận) khớp 1:1 với Web App & 5 tệp CSV
 *      + Giữ nguyên kịch bản tranh chấp tồn kho SP-AO-POLO-01 (10 cái: LO-2026-A1 6 cái + LO-2026-A2 4 cái)
 *      + Bảo toàn tuyệt đối danh sách nhân sự chuẩn (19 cột, mã hóa SHA-256) trong trang tính NhanSu
 * =========================================================================================
 */
function seedFashion2026Data() {
  const lock = LockService.getScriptLock();
  let hasLock = false;
  try {
    hasLock = lock.tryLock(ODOMS_CONFIG.LOCK_TIMEOUT_MS);
  } catch (e) {
    hasLock = false;
  }

  try {
    const ss = ensureSheetsInitialized();
    const res = seedFashion2026DataInternal_(ss);
    Logger.log(JSON.stringify(res));
    return res;
  } finally {
    if (hasLock) {
      try {
        lock.releaseLock();
      } catch (releaseErr) {
        Logger.log("Giải phóng khóa seedFashion2026Data: " + releaseErr.toString());
      }
    }
  }
}

/**
 * Thực thi ghi khởi tạo bộ dữ liệu Thời trang 2026–2027 (25 mã SP, 64 lô, 102 đơn, 35 vận đơn) mà không ghi đè bảng NhanSu.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @returns {Object}
 */
function seedFashion2026DataInternal_(ss) {
  // Đảm bảo đủ 6 trang tính chuẩn (có DonViVanChuyen & VanDon) và định dạng cột SĐT dạng "@"
  applyPhoneTextFormatToAllSheets(ss);

  const inventory = getFashion2026InventoryCatalog_();
  const orders = getFashion2026OrdersSeed_();
  const shipments = getFashion2026ShipmentsSeed_();

  // Chạy phân bổ tồn kho FIFO/FEFO và đối chiếu ĐVVC 3 tầng đồng nhất với OMSEngine
  allocateFashionSeedData_(inventory, orders, shipments);

  // Ghi VanDon trước để DatHang đối chiếu chính xác ĐVVC 3 tầng & Mã vận đơn
  const shipCount = writeShipmentsSheet(ss, shipments);
  const orderCount = writeOrdersSheet(ss, orders, shipments);
  const invRes = writeInventoryAndBatchesSheets(ss, inventory);

  // Bảo toàn tuyệt đối trang tính NhanSu: chỉ khởi tạo nếu trang tính đang trống (dùng bản băm SHA-256 chuẩn)
  const userSheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.USERS);
  let nhanSuPreserved = true;
  if (userSheet && userSheet.getLastRow() <= 1) {
    writeUsersSheet(ss, getDefaultSeedUsersBackend_());
    nhanSuPreserved = false;
  }
  const userCount = userSheet ? Math.max(0, userSheet.getLastRow() - 1) : 0;

  // Ghi nhận vào trang tính NhatKy (không xóa nhật ký cũ nếu đã có)
  const logSheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.LOGS);
  if (logSheet) {
    const nextRow = Math.max(2, logSheet.getLastRow() + 1);
    logSheet.getRange(nextRow, 1, 1, ODOMS_CONFIG.HEADERS.NhatKy.length).setValues([
      [
        "LOG-SEED-2026",
        formatNowVN(),
        "USR-001",
        "Đỗ Thị Thuỳ Dung",
        "Nạp bộ dữ liệu Thời trang 2026 (01/2026 - 22/11/2026): " +
          invRes.inventoryCount +
          " mã SP, " +
          invRes.batchCount +
          " lô hàng, " +
          orderCount +
          " đơn hàng, " +
          shipCount +
          " vận đơn (bảo toàn NhanSu)",
        "Sổ dữ liệu Google Sheets",
        "SUCCESS"
      ]
    ]);
  }

  const nextDataVer = bumpDataVersionCache_();
  return {
    status: "SUCCESS",
    action: "SEED_FASHION_2026",
    dataVersion: nextDataVer,
    message:
      "Đã xóa sạch dữ liệu cũ và nạp trọn bộ 25 mã Thời trang (40 lô hàng), 30 đơn hàng (01/2026 - 22/11/2026) và 10 vận đơn chuẩn ĐVVC 3 tầng lên Google Sheets; bảo toàn nguyên vẹn trang tính NhanSu.",
    details: {
      inventory: invRes.inventoryCount,
      batches: invRes.batchCount,
      orders: orderCount,
      shipments: shipCount,
      users: userCount,
      nhanSuPreserved: nhanSuPreserved
    },
    serverTime: formatNowVN()
  };
}

/**
 * Phân tích chuỗi thời gian đặt đơn định dạng Việt Nam sang timestamp millisecond phục vụ sắp xếp FIFO.
 * @param {*} timeStr - Tham số đầu vào `timeStr`.
 * @returns {number}
 */
function parseVNOrderTimeMs_(timeStr) {
  const s = String(timeStr || "").trim();
  const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
  if (dmy) {
    return new Date(
      Number(dmy[3]),
      Number(dmy[2]) - 1,
      Number(dmy[1]),
      Number(dmy[4] || 0),
      Number(dmy[5] || 0),
      Number(dmy[6] || 0)
    ).getTime();
  }
  const ymd = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
  if (ymd) {
    return new Date(
      Number(ymd[1]),
      Number(ymd[2]) - 1,
      Number(ymd[3]),
      Number(ymd[4] || 0),
      Number(ymd[5] || 0),
      Number(ymd[6] || 0)
    ).getTime();
  }
  return 0;
}

/**
 * Chạy mô phỏng phân bổ giữ chỗ FIFO và trích lô FEFO trên bộ dữ liệu mẫu trước khi ghi xuống Google Sheets.
 * @param {*} inventory - Tham số đầu vào `inventory`.
 * @param {*} orders - Tham số đầu vào `orders`.
 * @param {*} shipments - Tham số đầu vào `shipments`.
 * @returns {void}
 */
function allocateFashionSeedData_(inventory, orders, shipments) {
  const shipmentsIndex = buildShipmentLookupMaps(shipments);
  const invMap = {};
  inventory.forEach(function (item) {
    invMap[item.sku] = item;
  });

  const validOrders = [];
  orders.forEach(function (ord) {
    ord.allocatedBatches = [];
    ord.fifoRank = null;
    ord.customerPhone = normalizePhoneVN(ord.customerPhone);
    const matchedShip = shipmentsIndex.byOrderId[ord.orderId];
    if (matchedShip && matchedShip.trackingCode) {
      ord.trackingCode = matchedShip.trackingCode;
    }
    ord.carrier = resolveOrderCarrierBackend(ord, shipmentsIndex.byOrderId, shipmentsIndex.byTracking);

    if (ord.platformStatus === "CANCELLED") {
      ord.status = "CANCELLED";
      return;
    }
    if (!invMap[ord.sku] || !ord.quantity || ord.quantity <= 0) {
      ord.status = "INVALID";
      return;
    }
    validOrders.push(ord);
  });

  validOrders.sort(function (a, b) {
    return parseVNOrderTimeMs_(a.orderTime) - parseVNOrderTimeMs_(b.orderTime);
  });

  const skuRankCounter = {};
  validOrders.forEach(function (ord) {
    skuRankCounter[ord.sku] = (skuRankCounter[ord.sku] || 0) + 1;
    ord.fifoRank = skuRankCounter[ord.sku];

    if (ord.platformStatus === "UNCONFIRMED") {
      ord.status = "PENDING";
      return;
    }

    const inv = invMap[ord.sku];
    if (inv.availableStock >= ord.quantity) {
      let needQty = ord.quantity;
      const batchDetails = [];
      for (let i = 0; i < inv.batches.length; i++) {
        if (needQty <= 0) break;
        const b = inv.batches[i];
        if (b.remainingQty > 0) {
          const take = Math.min(b.remainingQty, needQty);
          b.remainingQty -= take;
          needQty -= take;
          batchDetails.push({
            batchCode: b.batchCode,
            qrCode: b.qrCode || b.batchCode,
            takenQty: take
          });
        }
      }
      inv.reservedStock += ord.quantity;
      inv.availableStock = inv.physicalStock - inv.reservedStock;
      inv.channelReserved[ord.channel] = (inv.channelReserved[ord.channel] || 0) + ord.quantity;
      ord.status = "ALLOCATED";
      ord.allocatedBatches = batchDetails;
    } else {
      ord.status = "BACKORDER";
    }
  });
}

/**
 * Trả về danh mục chuẩn 25 mã sản phẩm thời trang 2026 (5 danh mục) kèm 64 lô hàng nhập kho.
 * @returns {Array<Object>}
 */
function getFashion2026InventoryCatalog_() {
  const mkHold = function () {
    return { SHOPEE: 0, TIKTOK: 0, LAZADA: 0, FACEBOOK: 0, POS: 0 };
  };
  const catalog = [
    // DANH MỤC 1: ÁO (5 SẢN PHẨM)
    {
      sku: "SP-AO-POLO-01",
      name: "Áo Polo Nam Coolmate Pro (Đen - Size L)",
      category: "Áo",
      unit: "Cái",
      price: 250000,
      maxCapacity: 25,
      physicalStock: 10,
      reservedStock: 0,
      availableStock: 10,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-A1", qrCode: "OD-POLO-1001", importDate: "2026-10-01", expiryDate: "2027-10-01", initialQty: 6, remainingQty: 6 },
        { batchCode: "LO-2026-A2", qrCode: "OD-POLO-1010", importDate: "2026-10-10", expiryDate: "2027-10-10", initialQty: 4, remainingQty: 4 }
      ]
    },
    {
      sku: "SP-AO-THUN-02",
      name: "Áo Thun Cotton Oversize Unisex (Trắng - Size M)",
      category: "Áo",
      unit: "Cái",
      price: 190000,
      maxCapacity: 40,
      physicalStock: 25,
      reservedStock: 0,
      availableStock: 25,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-B1", qrCode: "OD-THUN-1002", importDate: "2026-10-02", expiryDate: "2027-10-02", initialQty: 15, remainingQty: 15 },
        { batchCode: "LO-2026-B2", qrCode: "OD-THUN-1012", importDate: "2026-10-12", expiryDate: "2027-10-12", initialQty: 10, remainingQty: 10 }
      ]
    },
    {
      sku: "SP-AO-SOMI-03",
      name: "Áo Sơ Mi Oxford Dài Tay Chống Nhăn (Xanh Nhạt - Size L)",
      category: "Áo",
      unit: "Cái",
      price: 320000,
      maxCapacity: 30,
      physicalStock: 12,
      reservedStock: 0,
      availableStock: 12,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-C1", qrCode: "OD-SOMI-1003", importDate: "2026-10-03", expiryDate: "2027-10-03", initialQty: 12, remainingQty: 12 }
      ]
    },
    {
      sku: "SP-AO-KHOAC-04",
      name: "Áo Khoác Dù Chống UV 2 Lớp (Xám - Size XL)",
      category: "Áo",
      unit: "Cái",
      price: 420000,
      maxCapacity: 20,
      physicalStock: 8,
      reservedStock: 0,
      availableStock: 8,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-D1", qrCode: "OD-KHOAC-1004", importDate: "2026-10-04", expiryDate: "2028-04-04", initialQty: 5, remainingQty: 5 },
        { batchCode: "LO-2026-D2", qrCode: "OD-KHOAC-1014", importDate: "2026-10-14", expiryDate: "2028-04-14", initialQty: 3, remainingQty: 3 }
      ]
    },
    {
      sku: "SP-AO-HOODIE-05",
      name: "Áo Hoodie Nỉ Bông Form Rộng (Nâu - Size L)",
      category: "Áo",
      unit: "Cái",
      price: 390000,
      maxCapacity: 30,
      physicalStock: 14,
      reservedStock: 0,
      availableStock: 14,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-E1", qrCode: "OD-HOOD-1005", importDate: "2026-10-05", expiryDate: "2028-04-05", initialQty: 14, remainingQty: 14 }
      ]
    },
    // DANH MỤC 2: QUẦN (5 SẢN PHẨM)
    {
      sku: "SP-QUAN-JEANS-06",
      name: "Quần Jeans Nam Slim-fit Co Giãn (Xanh Đậm - Size 31)",
      category: "Quần",
      unit: "Chiếc",
      price: 450000,
      maxCapacity: 35,
      physicalStock: 18,
      reservedStock: 0,
      availableStock: 18,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-F1", qrCode: "OD-JEAN-1006", importDate: "2026-10-02", expiryDate: "2028-10-02", initialQty: 10, remainingQty: 10 },
        { batchCode: "LO-2026-F2", qrCode: "OD-JEAN-1015", importDate: "2026-10-15", expiryDate: "2028-10-15", initialQty: 8, remainingQty: 8 }
      ]
    },
    {
      sku: "SP-QUAN-KAKI-07",
      name: "Quần Kaki Chinos Công Sở (Be - Size 30)",
      category: "Quần",
      unit: "Chiếc",
      price: 380000,
      maxCapacity: 30,
      physicalStock: 15,
      reservedStock: 0,
      availableStock: 15,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-G1", qrCode: "OD-KAKI-1007", importDate: "2026-10-04", expiryDate: "2028-04-04", initialQty: 15, remainingQty: 15 }
      ]
    },
    {
      sku: "SP-QUAN-SHORT-08",
      name: "Quần Short Thể Thao Vải Gió (Đen - Size L)",
      category: "Quần",
      unit: "Chiếc",
      price: 180000,
      maxCapacity: 50,
      physicalStock: 30,
      reservedStock: 0,
      availableStock: 30,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-H1", qrCode: "OD-SHRT-1008", importDate: "2026-10-06", expiryDate: "2027-10-06", initialQty: 20, remainingQty: 20 },
        { batchCode: "LO-2026-H2", qrCode: "OD-SHRT-1016", importDate: "2026-10-16", expiryDate: "2027-10-16", initialQty: 10, remainingQty: 10 }
      ]
    },
    {
      sku: "SP-QUAN-TAY-09",
      name: "Quần Tây Âu Ống Đứng Cao Cấp (Xám Than - Size 31)",
      category: "Quần",
      unit: "Chiếc",
      price: 490000,
      maxCapacity: 25,
      physicalStock: 9,
      reservedStock: 0,
      availableStock: 9,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-I1", qrCode: "OD-QTAY-1009", importDate: "2026-10-07", expiryDate: "2028-04-07", initialQty: 9, remainingQty: 9 }
      ]
    },
    {
      sku: "SP-QUAN-JOGGER-10",
      name: "Quần Jogger Thun Nỉ Thể Thao (Ghi Sáng - Size M)",
      category: "Quần",
      unit: "Chiếc",
      price: 290000,
      maxCapacity: 25,
      physicalStock: 12,
      reservedStock: 0,
      availableStock: 12,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-J1", qrCode: "OD-JOGG-1010", importDate: "2026-10-08", expiryDate: "2027-10-08", initialQty: 7, remainingQty: 7 },
        { batchCode: "LO-2026-J2", qrCode: "OD-JOGG-1017", importDate: "2026-10-17", expiryDate: "2027-10-17", initialQty: 5, remainingQty: 5 }
      ]
    },
    // DANH MỤC 3: VÁY & ĐẦM (5 SẢN PHẨM)
    {
      sku: "SP-DAM-MIDI-11",
      name: "Đầm Midi Lụa Xếp Ly Dự Tiệc (Kem - Size S)",
      category: "Váy & Đầm",
      unit: "Chiếc",
      price: 550000,
      maxCapacity: 25,
      physicalStock: 10,
      reservedStock: 0,
      availableStock: 10,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-K1", qrCode: "OD-MIDI-1011", importDate: "2026-10-03", expiryDate: "2027-10-03", initialQty: 6, remainingQty: 6 },
        { batchCode: "LO-2026-K2", qrCode: "OD-MIDI-1013", importDate: "2026-10-13", expiryDate: "2027-10-13", initialQty: 4, remainingQty: 4 }
      ]
    },
    {
      sku: "SP-CHAN-VAY-12",
      name: "Chân Váy Chữ A Công Sở Dáng Ngắn (Đen - Size M)",
      category: "Váy & Đầm",
      unit: "Chiếc",
      price: 260000,
      maxCapacity: 30,
      physicalStock: 16,
      reservedStock: 0,
      availableStock: 16,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-L1", qrCode: "OD-CVAY-1012", importDate: "2026-10-05", expiryDate: "2027-10-05", initialQty: 16, remainingQty: 16 }
      ]
    },
    {
      sku: "SP-DAM-MAXI-13",
      name: "Đầm Maxi Hoa Nhí Voan Mềm (Hồng Pastel - Size M)",
      category: "Váy & Đầm",
      unit: "Chiếc",
      price: 480000,
      maxCapacity: 30,
      physicalStock: 14,
      reservedStock: 0,
      availableStock: 14,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-M1", qrCode: "OD-MAXI-1013", importDate: "2026-10-06", expiryDate: "2027-10-06", initialQty: 8, remainingQty: 8 },
        { batchCode: "LO-2026-M2", qrCode: "OD-MAXI-1018", importDate: "2026-10-18", expiryDate: "2027-10-18", initialQty: 6, remainingQty: 6 }
      ]
    },
    {
      sku: "SP-SET-BLAZER-14",
      name: "Set Vest Blazer Nữ & Chân Váy (Trắng Kem - Size S)",
      category: "Váy & Đầm",
      unit: "Bộ",
      price: 720000,
      maxCapacity: 20,
      physicalStock: 7,
      reservedStock: 0,
      availableStock: 7,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-N1", qrCode: "OD-BLAZ-1014", importDate: "2026-10-09", expiryDate: "2028-04-09", initialQty: 7, remainingQty: 7 }
      ]
    },
    {
      sku: "SP-DAM-THUN-15",
      name: "Đầm Thun Suông Dáng Ngắn Basic (Xanh Navy - Size M)",
      category: "Váy & Đầm",
      unit: "Chiếc",
      price: 240000,
      maxCapacity: 35,
      physicalStock: 20,
      reservedStock: 0,
      availableStock: 20,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-O1", qrCode: "OD-DTHN-1015", importDate: "2026-10-04", expiryDate: "2027-10-04", initialQty: 12, remainingQty: 12 },
        { batchCode: "LO-2026-O2", qrCode: "OD-DTHN-1014", importDate: "2026-10-14", expiryDate: "2027-10-14", initialQty: 8, remainingQty: 8 }
      ]
    },
    // DANH MỤC 4: GIÀY & DÉP (5 SẢN PHẨM)
    {
      sku: "SP-GIAY-SNEAKER-16",
      name: "Giày Sneaker Da Trắng Cổ Thấp (Trắng - Size 41)",
      category: "Giày & Dép",
      unit: "Đôi",
      price: 620000,
      maxCapacity: 30,
      physicalStock: 15,
      reservedStock: 0,
      availableStock: 15,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-P1", qrCode: "OD-SNEK-1016", importDate: "2026-10-02", expiryDate: "2028-10-02", initialQty: 10, remainingQty: 10 },
        { batchCode: "LO-2026-P2", qrCode: "OD-SNEK-1012", importDate: "2026-10-12", expiryDate: "2028-10-12", initialQty: 5, remainingQty: 5 }
      ]
    },
    {
      sku: "SP-GIAY-CHAYBO-17",
      name: "Giày Chạy Bộ Đế Đệm Siêu Nhẹ (Xám Xanh - Size 42)",
      category: "Giày & Dép",
      unit: "Đôi",
      price: 750000,
      maxCapacity: 25,
      physicalStock: 11,
      reservedStock: 0,
      availableStock: 11,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-Q1", qrCode: "OD-RUNG-1017", importDate: "2026-10-06", expiryDate: "2028-10-06", initialQty: 11, remainingQty: 11 }
      ]
    },
    {
      sku: "SP-GIAY-LOAFER-18",
      name: "Giày Lười Da Bò Nam Công Sở (Nâu Bò - Size 40)",
      category: "Giày & Dép",
      unit: "Đôi",
      price: 890000,
      maxCapacity: 20,
      physicalStock: 9,
      reservedStock: 0,
      availableStock: 9,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-R1", qrCode: "OD-LOAF-1018", importDate: "2026-10-05", expiryDate: "2029-10-05", initialQty: 6, remainingQty: 6 },
        { batchCode: "LO-2026-R2", qrCode: "OD-LOAF-1015", importDate: "2026-10-15", expiryDate: "2029-10-15", initialQty: 3, remainingQty: 3 }
      ]
    },
    {
      sku: "SP-SANDAL-NU-19",
      name: "Giày Sandal Cao Gót Quai Mảnh 5cm (Be - Size 37)",
      category: "Giày & Dép",
      unit: "Đôi",
      price: 390000,
      maxCapacity: 30,
      physicalStock: 14,
      reservedStock: 0,
      availableStock: 14,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-S1", qrCode: "OD-SAND-1019", importDate: "2026-10-08", expiryDate: "2028-04-08", initialQty: 14, remainingQty: 14 }
      ]
    },
    {
      sku: "SP-DEP-DUC-20",
      name: "Dép Quai Ngang Đúc Nguyên Khối EVA (Đen - Size 41)",
      category: "Giày & Dép",
      unit: "Đôi",
      price: 150000,
      maxCapacity: 50,
      physicalStock: 30,
      reservedStock: 0,
      availableStock: 30,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-T1", qrCode: "OD-DEPE-1020", importDate: "2026-10-01", expiryDate: "2028-10-01", initialQty: 18, remainingQty: 18 },
        { batchCode: "LO-2026-T2", qrCode: "OD-DEPE-1011", importDate: "2026-10-11", expiryDate: "2028-10-11", initialQty: 12, remainingQty: 12 }
      ]
    },
    // DANH MỤC 5: PHỤ KIỆN THỜI TRANG (5 SẢN PHẨM)
    {
      sku: "SP-TUI-DEO-21",
      name: "Túi Đeo Chéo Da PU Chống Nước (Đen)",
      category: "Phụ kiện thời trang",
      unit: "Chiếc",
      price: 340000,
      maxCapacity: 30,
      physicalStock: 15,
      reservedStock: 0,
      availableStock: 15,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-U1", qrCode: "OD-TUID-1021", importDate: "2026-10-03", expiryDate: "2028-10-03", initialQty: 9, remainingQty: 9 },
        { batchCode: "LO-2026-U2", qrCode: "OD-TUID-1013", importDate: "2026-10-13", expiryDate: "2028-10-13", initialQty: 6, remainingQty: 6 }
      ]
    },
    {
      sku: "SP-THAT-LUNG-22",
      name: "Thắt Lưng Nam Da Thật Khóa Tự Động (Đen)",
      category: "Phụ kiện thời trang",
      unit: "Chiếc",
      price: 320000,
      maxCapacity: 35,
      physicalStock: 18,
      reservedStock: 0,
      availableStock: 18,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-V1", qrCode: "OD-BELT-1022", importDate: "2026-10-07", expiryDate: "2029-10-07", initialQty: 18, remainingQty: 18 }
      ]
    },
    {
      sku: "SP-NON-KET-23",
      name: "Nón Kết Lưỡi Trai Vải Kaki Thêu Chữ (Xanh Rêu)",
      category: "Phụ kiện thời trang",
      unit: "Chiếc",
      price: 160000,
      maxCapacity: 40,
      physicalStock: 25,
      reservedStock: 0,
      availableStock: 25,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-W1", qrCode: "OD-NONK-1023", importDate: "2026-10-04", expiryDate: "2028-04-04", initialQty: 15, remainingQty: 15 },
        { batchCode: "LO-2026-W2", qrCode: "OD-NONK-1016", importDate: "2026-10-16", expiryDate: "2028-04-16", initialQty: 10, remainingQty: 10 }
      ]
    },
    {
      sku: "SP-KINH-MAT-24",
      name: "Kính Mát Thời Trang Chống Tia UV400 (Đen Bóng)",
      category: "Phụ kiện thời trang",
      unit: "Chiếc",
      price: 280000,
      maxCapacity: 25,
      physicalStock: 12,
      reservedStock: 0,
      availableStock: 12,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-X1", qrCode: "OD-KINH-1024", importDate: "2026-10-09", expiryDate: "2028-10-09", initialQty: 12, remainingQty: 12 }
      ]
    },
    {
      sku: "SP-TAT-CO-25",
      name: "Set 5 Đôi Tất Cổ Ngắn Khử Mùi Bamboo (Mix Màu)",
      category: "Phụ kiện thời trang",
      unit: "Hộp",
      price: 120000,
      maxCapacity: 60,
      physicalStock: 40,
      reservedStock: 0,
      availableStock: 40,
      channelReserved: mkHold(),
      batches: [
        { batchCode: "LO-2026-Y1", qrCode: "OD-TATC-1025", importDate: "2026-10-02", expiryDate: "2027-10-02", initialQty: 25, remainingQty: 25 },
        { batchCode: "LO-2026-Y2", qrCode: "OD-TATC-1014", importDate: "2026-10-14", expiryDate: "2027-10-14", initialQty: 15, remainingQty: 15 }
      ]
    }
  ];

  // Bổ sung 24 lô nhập dự trữ cao điểm (15/11/2026 – 22/11/2026, +20 SP/lô) cho 24 mã từ SP-AO-THUN-02 đến SP-TAT-CO-25
  // TUYỆT ĐỐI bảo toàn nguyên vẹn SP-AO-POLO-01 (index 0: đúng 10 cái, 2 lô LO-2026-A1 & LO-2026-A2)
  for (let idx = 1; idx < catalog.length; idx++) {
    const item = catalog[idx];
    const numStr = String(idx + 1).padStart(2, "0");
    const importDay = 15 + ((idx - 1) % 8); // 15/11/2026 -> 22/11/2026
    const dayStr = String(importDay).padStart(2, "0");
    const extraQty = 20;
    item.physicalStock += extraQty;
    item.availableStock += extraQty;
    item.maxCapacity = Math.max(Number(item.maxCapacity || 30), item.physicalStock + 10);
    item.batches.push({
      batchCode: "LO-2026-B" + numStr,
      qrCode: "OD-RESV-11" + numStr,
      importDate: "2026-11-" + dayStr,
      expiryDate: "2028-11-" + dayStr,
      initialQty: extraQty,
      remainingQty: extraQty
    });
  }
  return catalog;
}

/**
 * Trả về 102 đơn hàng mẫu đa kênh (30 đơn gốc 01/2026–22/11/2026 gồm 4 đơn tranh chấp SP-AO-POLO-01 + 72 đơn mở rộng đến 30/06/2027).
 * @returns {Array<Object>}
 */
function getFashion2026OrdersSeed_() {
  return [
    // SHOPEE (8 đơn — khớp 1:1 với mock_data.js và 2_Don_Hang_Shopee_Mau.csv)
    { orderId: "SP261122001", channel: "SHOPEE", orderTime: "22/11/2026 08:15:10", sku: "SP-AO-POLO-01", productName: "Áo Polo Nam Coolmate Pro (Đen - Size L)", quantity: 4, unitPrice: 250000, customerName: "Nguyễn Văn An", customerPhone: "0901234567", shippingAddress: "123 Nguyễn Huệ, Phường Sài Gòn, TP.HCM", platformStatus: "CONFIRMED", paymentMethod: "Ví ShopeePay", sourceMethod: "EXCEL_IMPORT", carrier: "SPX Express", trackingCode: "VD-SP-261122-8801" },
    { orderId: "SP260115002", channel: "SHOPEE", orderTime: "15/01/2026 09:20:00", sku: "SP-AO-THUN-02", productName: "Áo Thun Cotton Oversize Unisex (Trắng - Size M)", quantity: 5, unitPrice: 190000, customerName: "Trần Thị Bích", customerPhone: "0912345678", shippingAddress: "45 Lê Lợi, Phường Hải Châu, TP.Đà Nẵng", platformStatus: "CONFIRMED", paymentMethod: "COD (Thanh toán khi nhận hàng)", sourceMethod: "EXCEL_IMPORT", carrier: "SPX Express", trackingCode: "VD-SP-260115-1102" },
    { orderId: "SP260318003", channel: "SHOPEE", orderTime: "18/03/2026 14:10:00", sku: "SP-QUAN-JEANS-06", productName: "Quần Jeans Nam Slim-fit Co Giãn (Xanh Đậm - Size 31)", quantity: 4, unitPrice: 450000, customerName: "Lê Hoàng Nam", customerPhone: "0987654321", shippingAddress: "88 Cầu Giấy, Phường Cầu Giấy, TP.Hà Nội", platformStatus: "CONFIRMED", paymentMethod: "Ví ShopeePay", sourceMethod: "EXCEL_IMPORT", carrier: "SPX Express", trackingCode: "" },
    { orderId: "SP260520004", channel: "SHOPEE", orderTime: "20/05/2026 10:35:00", sku: "SP-DAM-MIDI-11", productName: "Đầm Midi Lụa Xếp Ly Dự Tiệc (Kem - Size S)", quantity: 3, unitPrice: 550000, customerName: "Phạm Ngọc Hân", customerPhone: "0905112233", shippingAddress: "210 Phan Xích Long, Phường Cầu Kiệu, TP.HCM", platformStatus: "CONFIRMED", paymentMethod: "Ví ShopeePay", sourceMethod: "EXCEL_IMPORT", carrier: "SPX Express", trackingCode: "" },
    { orderId: "SP260812005", channel: "SHOPEE", orderTime: "12/08/2026 16:40:00", sku: "SP-GIAY-SNEAKER-16", productName: "Giày Sneaker Da Trắng Cổ Thấp (Trắng - Size 41)", quantity: 4, unitPrice: 620000, customerName: "Vũ Minh Đức", customerPhone: "0913456789", shippingAddress: "19 Hùng Vương, Phường Thuận Hóa, TP.Huế", platformStatus: "CONFIRMED", paymentMethod: "COD (Thanh toán khi nhận hàng)", sourceMethod: "EXCEL_IMPORT", carrier: "SPX Express", trackingCode: "" },
    { orderId: "SP261106006", channel: "SHOPEE", orderTime: "06/11/2026 11:15:00", sku: "SP-SET-BLAZER-14", productName: "Set Vest Blazer Nữ & Chân Váy (Trắng Kem - Size S)", quantity: 5, unitPrice: 720000, customerName: "Nguyễn Thùy Dương", customerPhone: "0908223344", shippingAddress: "72 Hai Bà Trưng, Phường Hoàn Kiếm, TP.Hà Nội", platformStatus: "CONFIRMED", paymentMethod: "Ví ShopeePay", sourceMethod: "EXCEL_IMPORT", carrier: "SPX Express", trackingCode: "" },
    { orderId: "SP261117007", channel: "SHOPEE", orderTime: "17/11/2026 15:05:00", sku: "SP-AO-KHOAC-04", productName: "Áo Khoác Dù Chống UV 2 Lớp (Xám - Size XL)", quantity: 5, unitPrice: 420000, customerName: "Đặng Thị Thảo", customerPhone: "0933445588", shippingAddress: "78 Quang Trung, Phường Gò Vấp, TP.HCM", platformStatus: "CONFIRMED", paymentMethod: "COD (Thanh toán khi nhận hàng)", sourceMethod: "EXCEL_IMPORT", carrier: "SPX Express", trackingCode: "VD-SP-261117-5519" },
    { orderId: "SP261122008", channel: "SHOPEE", orderTime: "22/11/2026 09:25:30", sku: "SP-TUI-DEO-21", productName: "Túi Đeo Chéo Da PU Chống Nước (Đen)", quantity: 3, unitPrice: 340000, customerName: "Trương Gia Huy", customerPhone: "0978123456", shippingAddress: "154 Nguyễn Trãi, Phường Bến Thành, TP.HCM", platformStatus: "UNCONFIRMED", paymentMethod: "Ví ShopeePay", sourceMethod: "EXCEL_IMPORT", carrier: "SPX Express", trackingCode: "" },
    // TIKTOK (7 đơn — khớp 1:1 với mock_data.js và 3_Don_Hang_TikTokShop_Mau.csv)
    { orderId: "TT261122101", channel: "TIKTOK", orderTime: "22/11/2026 08:16:05", sku: "SP-AO-POLO-01", productName: "Áo Polo Nam Coolmate Pro (Đen - Size L)", quantity: 4, unitPrice: 250000, customerName: "Phạm Minh Tuấn", customerPhone: "0933445566", shippingAddress: "56 Võ Văn Ngân, Phường Thủ Đức, TP.HCM", platformStatus: "CONFIRMED", paymentMethod: "COD (Thanh toán khi nhận hàng)", sourceMethod: "EXCEL_IMPORT", carrier: "J&T Express", trackingCode: "VD-TT-261122-4420" },
    { orderId: "TT260214102", channel: "TIKTOK", orderTime: "14/02/2026 10:15:00", sku: "SP-CHAN-VAY-12", productName: "Chân Váy Chữ A Công Sở Dáng Ngắn (Đen - Size M)", quantity: 5, unitPrice: 260000, customerName: "Hoàng Thùy Linh", customerPhone: "0977889900", shippingAddress: "12 Trần Phú, Phường Nha Trang, tỉnh Khánh Hòa", platformStatus: "CONFIRMED", paymentMethod: "Ví ZaloPay", sourceMethod: "EXCEL_IMPORT", carrier: "J&T Express", trackingCode: "" },
    { orderId: "TT260422103", channel: "TIKTOK", orderTime: "22/04/2026 13:50:00", sku: "SP-AO-HOODIE-05", productName: "Áo Hoodie Nỉ Bông Form Rộng (Nâu - Size L)", quantity: 4, unitPrice: 390000, customerName: "Đặng Quốc Khánh", customerPhone: "0966112233", shippingAddress: "90 Lạch Tray, Phường Lê Chân, TP.Hải Phòng", platformStatus: "CONFIRMED", paymentMethod: "COD (Thanh toán khi nhận hàng)", sourceMethod: "EXCEL_IMPORT", carrier: "J&T Express", trackingCode: "" },
    { orderId: "TT260719104", channel: "TIKTOK", orderTime: "19/07/2026 19:20:00", sku: "SP-DAM-MAXI-13", productName: "Đầm Maxi Hoa Nhí Voan Mềm (Hồng Pastel - Size M)", quantity: 5, unitPrice: 480000, customerName: "Lý Thảo Nhi", customerPhone: "0935667788", shippingAddress: "31 Nguyễn Văn Cừ, Phường Ninh Kiều, TP.Cần Thơ", platformStatus: "CONFIRMED", paymentMethod: "Ví ZaloPay", sourceMethod: "EXCEL_IMPORT", carrier: "J&T Express", trackingCode: "" },
    { orderId: "TT261010105", channel: "TIKTOK", orderTime: "10/10/2026 20:15:00", sku: "SP-DEP-DUC-20", productName: "Dép Quai Ngang Đúc Nguyên Khối EVA (Đen - Size 41)", quantity: 8, unitPrice: 150000, customerName: "Phan Anh Khoa", customerPhone: "0942778899", shippingAddress: "64 Lê Duẩn, Phường Buôn Ma Thuột, tỉnh Đắk Lắk", platformStatus: "CONFIRMED", paymentMethod: "COD (Thanh toán khi nhận hàng)", sourceMethod: "EXCEL_IMPORT", carrier: "J&T Express", trackingCode: "" },
    { orderId: "TT261114106", channel: "TIKTOK", orderTime: "14/11/2026 14:30:00", sku: "SP-GIAY-CHAYBO-17", productName: "Giày Chạy Bộ Đế Đệm Siêu Nhẹ (Xám Xanh - Size 42)", quantity: 4, unitPrice: 750000, customerName: "Bùi Tiến Dũng", customerPhone: "0983556677", shippingAddress: "102 Trần Hưng Đạo, Phường An Đông, TP.HCM", platformStatus: "CONFIRMED", paymentMethod: "COD (Thanh toán khi nhận hàng)", sourceMethod: "EXCEL_IMPORT", carrier: "J&T Express", trackingCode: "VD-TT-261114-4418" },
    { orderId: "TT261120107", channel: "TIKTOK", orderTime: "20/11/2026 16:45:00", sku: "SP-QUAN-JOGGER-10", productName: "Quần Jogger Thun Nỉ Thể Thao (Ghi Sáng - Size M)", quantity: 3, unitPrice: 290000, customerName: "Mai Phương Anh", customerPhone: "0916998877", shippingAddress: "28 Phan Đình Phùng, Phường Ba Đình, TP.Hà Nội", platformStatus: "UNCONFIRMED", paymentMethod: "COD (Thanh toán khi nhận hàng)", sourceMethod: "EXCEL_IMPORT", carrier: "J&T Express", trackingCode: "" },
    // LAZADA (6 đơn — khớp 1:1 với mock_data.js và 4_Don_Hang_Lazada_Mau.csv)
    { orderId: "LZ261122201", channel: "LAZADA", orderTime: "22/11/2026 08:18:45", sku: "SP-AO-POLO-01", productName: "Áo Polo Nam Coolmate Pro (Đen - Size L)", quantity: 3, unitPrice: 250000, customerName: "Võ Thành Đạt", customerPhone: "0944556677", shippingAddress: "78 Nguyễn Văn Linh, Phường Tân Thuận, TP.HCM", platformStatus: "CONFIRMED", paymentMethod: "Thẻ Visa / Mastercard", sourceMethod: "EXCEL_IMPORT", carrier: "GHN (Giao Hàng Nhanh)", trackingCode: "" },
    { orderId: "LZ260308202", channel: "LAZADA", orderTime: "08/03/2026 11:05:00", sku: "SP-AO-SOMI-03", productName: "Áo Sơ Mi Oxford Dài Tay Chống Nhăn (Xanh Nhạt - Size L)", quantity: 4, unitPrice: 320000, customerName: "Nguyễn Quốc Bảo", customerPhone: "0907334455", shippingAddress: "145 Điện Biên Phủ, Phường Gia Định, TP.HCM", platformStatus: "CONFIRMED", paymentMethod: "Thẻ Visa / Mastercard", sourceMethod: "EXCEL_IMPORT", carrier: "GHN (Giao Hàng Nhanh)", trackingCode: "" },
    { orderId: "LZ260615203", channel: "LAZADA", orderTime: "15/06/2026 09:40:00", sku: "SP-QUAN-KAKI-07", productName: "Quần Kaki Chinos Công Sở (Be - Size 30)", quantity: 5, unitPrice: 380000, customerName: "Ngô Thanh Vân", customerPhone: "0918273645", shippingAddress: "22 Đại lộ Hòa Bình, Phường An Cư, TP.Cần Thơ", platformStatus: "CONFIRMED", paymentMethod: "COD (Thanh toán khi nhận hàng)", sourceMethod: "EXCEL_IMPORT", carrier: "GHN (Giao Hàng Nhanh)", trackingCode: "VD-LZ-260615-6603" },
    { orderId: "LZ260909204", channel: "LAZADA", orderTime: "09/09/2026 15:25:00", sku: "SP-SANDAL-NU-19", productName: "Giày Sandal Cao Gót Quai Mảnh 5cm (Be - Size 37)", quantity: 5, unitPrice: 390000, customerName: "Đinh Hồng Nhung", customerPhone: "0939112244", shippingAddress: "51 Nguyễn Văn Thoại, Phường Ngũ Hành Sơn, TP.Đà Nẵng", platformStatus: "CONFIRMED", paymentMethod: "Thẻ Visa / Mastercard", sourceMethod: "EXCEL_IMPORT", carrier: "GHN (Giao Hàng Nhanh)", trackingCode: "" },
    { orderId: "LZ261110205", channel: "LAZADA", orderTime: "10/11/2026 10:12:00", sku: "SP-GIAY-LOAFER-18", productName: "Giày Lười Da Bò Nam Công Sở (Nâu Bò - Size 40)", quantity: 5, unitPrice: 890000, customerName: "Tô Hoàng Long", customerPhone: "0903667799", shippingAddress: "18 Lý Tự Trọng, Phường Sài Gòn, TP.HCM", platformStatus: "CONFIRMED", paymentMethod: "Thẻ Visa / Mastercard", sourceMethod: "EXCEL_IMPORT", carrier: "GHN (Giao Hàng Nhanh)", trackingCode: "" },
    { orderId: "LZ261120206", channel: "LAZADA", orderTime: "20/11/2026 13:20:00", sku: "SP-THAT-LUNG-22", productName: "Thắt Lưng Nam Da Thật Khóa Tự Động (Đen)", quantity: 5, unitPrice: 320000, customerName: "Hồ Nhật Minh", customerPhone: "0914889922", shippingAddress: "67 Lê Văn Sỹ, Phường Nhiêu Lộc, TP.HCM", platformStatus: "CONFIRMED", paymentMethod: "COD (Thanh toán khi nhận hàng)", sourceMethod: "EXCEL_IMPORT", carrier: "GHN (Giao Hàng Nhanh)", trackingCode: "VD-LZ-261120-9102" },
    // POS & FACEBOOK (9 đơn — khớp 1:1 với mock_data.js và 5_Don_Hang_Facebook_POS_Mau.csv)
    { orderId: "POS261122301", channel: "POS", orderTime: "22/11/2026 08:17:20", sku: "SP-AO-POLO-01", productName: "Áo Polo Nam Coolmate Pro (Đen - Size L)", quantity: 2, unitPrice: 250000, customerName: "Khách lẻ tại Quầy POS Phường Bình Phú", customerPhone: "0909888777", shippingAddress: "186 An Dương Vương, Phường Bình Phú, TP.HCM (Nhận trực tiếp tại kho)", platformStatus: "CONFIRMED", paymentMethod: "Tiền mặt tại quầy", sourceMethod: "EXCEL_IMPORT", carrier: "Tại quầy", trackingCode: "" },
    { orderId: "POS260405302", channel: "POS", orderTime: "05/04/2026 15:10:00", sku: "SP-QUAN-SHORT-08", productName: "Quần Short Thể Thao Vải Gió (Đen - Size L)", quantity: 6, unitPrice: 180000, customerName: "Lương Văn Hải (Mua tại quầy)", customerPhone: "0902445566", shippingAddress: "186 An Dương Vương, Phường Bình Phú, TP.HCM (Nhận trực tiếp tại kho)", platformStatus: "CONFIRMED", paymentMethod: "Tiền mặt tại quầy", sourceMethod: "EXCEL_IMPORT", carrier: "Tại quầy", trackingCode: "" },
    { orderId: "POS260828303", channel: "POS", orderTime: "28/08/2026 17:30:00", sku: "SP-QUAN-TAY-09", productName: "Quần Tây Âu Ống Đứng Cao Cấp (Xám Than - Size 31)", quantity: 5, unitPrice: 490000, customerName: "Trịnh Công Sơn (Mua tại quầy)", customerPhone: "0915223311", shippingAddress: "186 An Dương Vương, Phường Bình Phú, TP.HCM (Nhận trực tiếp tại kho)", platformStatus: "CONFIRMED", paymentMethod: "Chuyển khoản VietQR", sourceMethod: "EXCEL_IMPORT", carrier: "Tại quầy", trackingCode: "" },
    { orderId: "POS261117304", channel: "POS", orderTime: "17/11/2026 10:45:00", sku: "SP-TAT-CO-25", productName: "Set 5 Đôi Tất Cổ Ngắn Khử Mùi Bamboo (Mix Màu)", quantity: 8, unitPrice: 120000, customerName: "Châu Ngọc Lan (Mua tại quầy)", customerPhone: "0938776655", shippingAddress: "186 An Dương Vương, Phường Bình Phú, TP.HCM (Nhận trực tiếp tại kho)", platformStatus: "CONFIRMED", paymentMethod: "Tiền mặt tại quầy", sourceMethod: "EXCEL_IMPORT", carrier: "Tại quầy", trackingCode: "" },
    { orderId: "FB260225401", channel: "FACEBOOK", orderTime: "25/02/2026 20:00:00", sku: "SP-DAM-THUN-15", productName: "Đầm Thun Suông Dáng Ngắn Basic (Xanh Navy - Size M)", quantity: 5, unitPrice: 240000, customerName: "Nguyễn Thị Thanh Trúc (Chốt đơn Livestream FB)", customerPhone: "0922334455", shippingAddress: "34 Lý Thường Kiệt, Phường Cửa Nam, TP.Hà Nội", platformStatus: "CONFIRMED", paymentMethod: "Chuyển khoản VietQR", sourceMethod: "EXCEL_IMPORT", carrier: "", trackingCode: "VD-FB-260225-2201" },
    { orderId: "FB260626402", channel: "FACEBOOK", orderTime: "26/06/2026 21:15:00", sku: "SP-NON-KET-23", productName: "Nón Kết Lưỡi Trai Vải Kaki Thêu Chữ (Xanh Rêu)", quantity: 6, unitPrice: 160000, customerName: "Phạm Quang Vinh (Chốt đơn Livestream FB)", customerPhone: "0979443322", shippingAddress: "85 Cộng Hòa, Phường Bảy Hiền, TP.HCM", platformStatus: "CONFIRMED", paymentMethod: "COD (Thu hộ khi giao)", sourceMethod: "EXCEL_IMPORT", carrier: "", trackingCode: "VD-FB-260626-6602" },
    { orderId: "FB261102403", channel: "FACEBOOK", orderTime: "02/11/2026 19:40:00", sku: "SP-KINH-MAT-24", productName: "Kính Mát Thời Trang Chống Tia UV400 (Đen Bóng)", quantity: 4, unitPrice: 280000, customerName: "Bùi Anh Tuấn (Chốt đơn Livestream FB)", customerPhone: "0928112233", shippingAddress: "34 Lý Thường Kiệt, Phường Cửa Nam, TP.Hà Nội", platformStatus: "CONFIRMED", paymentMethod: "Chuyển khoản VietQR", sourceMethod: "EXCEL_IMPORT", carrier: "", trackingCode: "VD-FB-261102-3351" },
    { orderId: "FB261118404", channel: "FACEBOOK", orderTime: "18/11/2026 20:30:00", sku: "SP-AO-THUN-02", productName: "Áo Thun Cotton Oversize Unisex (Trắng - Size M)", quantity: 4, unitPrice: 190000, customerName: "Lê Ngọc Bích (Inbox Fanpage)", customerPhone: "0965334411", shippingAddress: "112 Cách Mạng Tháng 8, Phường Xuân Hòa, TP.HCM", platformStatus: "CONFIRMED", paymentMethod: "COD (Thu hộ khi giao)", sourceMethod: "EXCEL_IMPORT", carrier: "", trackingCode: "" },
    { orderId: "FB261122405", channel: "FACEBOOK", orderTime: "22/11/2026 08:24:00", sku: "SP-MA-LOI-999", productName: "Áo Khoác Gió — Sai mã sản phẩm", quantity: 2, unitPrice: 350000, customerName: "Đỗ Mỹ Linh", customerPhone: "0938111222", shippingAddress: "15 Hai Bà Trưng, Phường Tân Định, TP.HCM", platformStatus: "CANCELLED", paymentMethod: "COD (Thu hộ khi giao)", sourceMethod: "EXCEL_IMPORT", carrier: "", trackingCode: "" }
  ].concat(generateExtendedFashion2026To2027Seed_().orders);
}

/**
 * Bộ sinh ngẫu nhiên tất định (Deterministic PRNG — Seed cố định 20262027):
 * - Sinh đúng 72 đơn hàng từ 23/11/2026 đến hết 30/06/2027 (nâng tổng đơn từ 30 lên 102 đơn):
 *   + 23/11/2026 – 30/11/2026: 6 đơn (đúng 2 đơn sáng 23/11/2026 lúc 08:35 & 10:15, 4 đơn từ 24/11 đến 30/11/2026)
 *   + 01/12/2026 – 31/12/2026: 12 đơn (cao điểm cuối năm)
 *   + 01/01/2027 – 30/06/2027: 54 đơn (9 đơn/tháng × 6 tháng, kết thúc đúng ngày 30/06/2027)
 * - Chỉ sử dụng 24 mã Thời trang từ SP-AO-THUN-02 đến SP-TAT-CO-25 (TUYỆT ĐỐI không chạm vào SP-AO-POLO-01).
 * - Sinh kèm 25 vận đơn tương ứng (nâng tổng vận đơn từ 10 lên 35 vận đơn).
 */
function generateExtendedFashion2026To2027Seed_() {
  const catalog24 = [
    { sku: "SP-AO-THUN-02", name: "Áo Thun Cotton Oversize Unisex (Trắng - Size M)", price: 190000, batch: "LO-2026-B02" },
    { sku: "SP-AO-SOMI-03", name: "Áo Sơ Mi Oxford Dài Tay Chống Nhăn (Xanh Nhạt - Size L)", price: 320000, batch: "LO-2026-B03" },
    { sku: "SP-AO-KHOAC-04", name: "Áo Khoác Dù Chống UV 2 Lớp (Xám - Size XL)", price: 420000, batch: "LO-2026-B04" },
    { sku: "SP-AO-HOODIE-05", name: "Áo Hoodie Nỉ Bông Form Rộng (Nâu - Size L)", price: 390000, batch: "LO-2026-B05" },
    { sku: "SP-QUAN-JEANS-06", name: "Quần Jeans Nam Slim-fit Co Giãn (Xanh Đậm - Size 31)", price: 450000, batch: "LO-2026-B06" },
    { sku: "SP-QUAN-KAKI-07", name: "Quần Kaki Chinos Công Sở (Be - Size 30)", price: 380000, batch: "LO-2026-B07" },
    { sku: "SP-QUAN-SHORT-08", name: "Quần Short Thể Thao Vải Gió (Đen - Size L)", price: 180000, batch: "LO-2026-B08" },
    { sku: "SP-QUAN-TAY-09", name: "Quần Tây Âu Ống Đứng Cao Cấp (Xám Than - Size 31)", price: 490000, batch: "LO-2026-B09" },
    { sku: "SP-QUAN-JOGGER-10", name: "Quần Jogger Thun Nỉ Thể Thao (Ghi Sáng - Size M)", price: 290000, batch: "LO-2026-B10" },
    { sku: "SP-DAM-MIDI-11", name: "Đầm Midi Lụa Xếp Ly Dự Tiệc (Kem - Size S)", price: 550000, batch: "LO-2026-B11" },
    { sku: "SP-CHAN-VAY-12", name: "Chân Váy Chữ A Công Sở Dáng Ngắn (Đen - Size M)", price: 260000, batch: "LO-2026-B12" },
    { sku: "SP-DAM-MAXI-13", name: "Đầm Maxi Hoa Nhí Voan Mềm (Hồng Pastel - Size M)", price: 480000, batch: "LO-2026-B13" },
    { sku: "SP-SET-BLAZER-14", name: "Set Vest Blazer Nữ & Chân Váy (Trắng Kem - Size S)", price: 720000, batch: "LO-2026-B14" },
    { sku: "SP-DAM-THUN-15", name: "Đầm Thun Suông Dáng Ngắn Basic (Xanh Navy - Size M)", price: 240000, batch: "LO-2026-B15" },
    { sku: "SP-GIAY-SNEAKER-16", name: "Giày Sneaker Da Trắng Cổ Thấp (Trắng - Size 41)", price: 620000, batch: "LO-2026-B16" },
    { sku: "SP-GIAY-CHAYBO-17", name: "Giày Chạy Bộ Đế Đệm Siêu Nhẹ (Xám Xanh - Size 42)", price: 750000, batch: "LO-2026-B17" },
    { sku: "SP-GIAY-LOAFER-18", name: "Giày Lười Da Bò Nam Công Sở (Nâu Bò - Size 40)", price: 890000, batch: "LO-2026-B18" },
    { sku: "SP-SANDAL-NU-19", name: "Giày Sandal Cao Gót Quai Mảnh 5cm (Be - Size 37)", price: 390000, batch: "LO-2026-B19" },
    { sku: "SP-DEP-DUC-20", name: "Dép Quai Ngang Đúc Nguyên Khối EVA (Đen - Size 41)", price: 150000, batch: "LO-2026-B20" },
    { sku: "SP-TUI-DEO-21", name: "Túi Đeo Chéo Da PU Chống Nước (Đen)", price: 340000, batch: "LO-2026-B21" },
    { sku: "SP-THAT-LUNG-22", name: "Thắt Lưng Nam Da Thật Khóa Tự Động (Đen)", price: 320000, batch: "LO-2026-B22" },
    { sku: "SP-NON-KET-23", name: "Nón Kết Lưỡi Trai Vải Kaki Thêu Chữ (Xanh Rêu)", price: 160000, batch: "LO-2026-B23" },
    { sku: "SP-KINH-MAT-24", name: "Kính Mát Thời Trang Chống Tia UV400 (Đen Bóng)", price: 280000, batch: "LO-2026-B24" },
    { sku: "SP-TAT-CO-25", name: "Set 5 Đôi Tất Cổ Ngắn Khử Mùi Bamboo (Mix Màu)", price: 120000, batch: "LO-2026-B25" }
  ];

  const channels = ["SHOPEE", "TIKTOK", "LAZADA", "POS", "FACEBOOK"];
  const prefixMap = { SHOPEE: "SP", TIKTOK: "TT", LAZADA: "LZ", POS: "POS", FACEBOOK: "FB" };
  const defaultCarrierMap = {
    SHOPEE: "SPX Express",
    TIKTOK: "J&T Express",
    LAZADA: "GHN (Giao Hàng Nhanh)",
    POS: "Tại quầy",
    FACEBOOK: ""
  };
  const customers = [
    "Nguyễn Hoàng Phúc", "Trần Ngọc Mai", "Lê Quang Khải", "Phạm Thanh Hà", "Võ Minh Khôi",
    "Đặng Bích Phương", "Bùi Quốc Tuấn", "Hoàng Yến Nhi", "Đỗ Gia Bảo", "Ngô Phương Thảo",
    "Dương Tuấn Kiệt", "Lý Khánh Linh", "Trương Minh Quân", "Phan Bảo Ngọc", "Huỳnh Tấn Tài",
    "Mai Thanh Trúc", "Đinh Quốc Việt", "Vương Thảo Vy", "Hồ Anh Dũng", "Châu Minh Thư",
    "Tạ Quang Huy", "Lương Mỹ Duyên", "Cao Tuấn Anh", "Đoàn Ngọc Ánh"
  ];
  const addresses = [
    "245 Nguyễn Thị Minh Khai, Phường Nguyễn Cư Trinh, TP.HCM",
    "118 Lê Văn Sỹ, Phường Nhiêu Lộc, TP.HCM",
    "56 Hoàng Diệu, Phường Hải Châu, TP.Đà Nẵng",
    "102 Phố Huế, Phường Hai Bà Trưng, TP.Hà Nội",
    "89 Nguyễn Văn Linh, Phường Hưng Lợi, TP.Cần Thơ",
    "34 Trần Phú, Phường Lộc Thọ, tỉnh Khánh Hòa",
    "19 Đại lộ Bình Dương, Phường Thủ Dầu Một, tỉnh Bình Dương",
    "77 Điện Biên Phủ, Phường Đa Kao, TP.HCM",
    "150 Cầu Giấy, Phường Quan Hoa, TP.Hà Nội",
    "62 Phan Chu Trinh, Phường Minh An, tỉnh Quảng Nam",
    "208 Võ Văn Ngân, Phường Linh Chiểu, TP.HCM",
    "41 Lê Hồng Phong, Phường Đông Khê, TP.Hải Phòng"
  ];

  // 72 mốc ngày giờ cụ thể từ 23/11/2026 đến 30/06/2027
  const slots = [
    // 1. Giai đoạn 23/11/2026 – 30/11/2026 (6 đơn: đúng 2 đơn sáng 23/11 trước 12:00, 4 đơn từ 24/11 đến 30/11)
    { d: "23/11/2026", t: "08:35:00", yy: "26", mm: "11", dd: "23" },
    { d: "23/11/2026", t: "10:15:00", yy: "26", mm: "11", dd: "23" },
    { d: "24/11/2026", t: "14:20:00", yy: "26", mm: "11", dd: "24" },
    { d: "26/11/2026", t: "09:45:00", yy: "26", mm: "11", dd: "26" },
    { d: "28/11/2026", t: "16:10:00", yy: "26", mm: "11", dd: "28" },
    { d: "30/11/2026", t: "19:30:00", yy: "26", mm: "11", dd: "30" },
    // 2. Tháng 12/2026 (12 đơn cao điểm cuối năm)
    { d: "02/12/2026", t: "09:10:00", yy: "26", mm: "12", dd: "02" },
    { d: "05/12/2026", t: "11:25:00", yy: "26", mm: "12", dd: "05" },
    { d: "07/12/2026", t: "15:40:00", yy: "26", mm: "12", dd: "07" },
    { d: "10/12/2026", t: "10:05:00", yy: "26", mm: "12", dd: "10" },
    { d: "12/12/2026", t: "13:50:00", yy: "26", mm: "12", dd: "12" },
    { d: "15/12/2026", t: "17:15:00", yy: "26", mm: "12", dd: "15" },
    { d: "18/12/2026", t: "08:50:00", yy: "26", mm: "12", dd: "18" },
    { d: "20/12/2026", t: "14:30:00", yy: "26", mm: "12", dd: "20" },
    { d: "22/12/2026", t: "19:05:00", yy: "26", mm: "12", dd: "22" },
    { d: "25/12/2026", t: "10:45:00", yy: "26", mm: "12", dd: "25" },
    { d: "28/12/2026", t: "16:20:00", yy: "26", mm: "12", dd: "28" },
    { d: "30/12/2026", t: "20:10:00", yy: "26", mm: "12", dd: "30" },
    // 3. Tháng 01/2027 (9 đơn)
    { d: "03/01/2027", t: "09:15:00", yy: "27", mm: "01", dd: "03" },
    { d: "06/01/2027", t: "11:30:00", yy: "27", mm: "01", dd: "06" },
    { d: "10/01/2027", t: "14:45:00", yy: "27", mm: "01", dd: "10" },
    { d: "14/01/2027", t: "16:00:00", yy: "27", mm: "01", dd: "14" },
    { d: "17/01/2027", t: "10:20:00", yy: "27", mm: "01", dd: "17" },
    { d: "21/01/2027", t: "13:35:00", yy: "27", mm: "01", dd: "21" },
    { d: "24/01/2027", t: "15:50:00", yy: "27", mm: "01", dd: "24" },
    { d: "27/01/2027", t: "18:25:00", yy: "27", mm: "01", dd: "27" },
    { d: "30/01/2027", t: "20:00:00", yy: "27", mm: "01", dd: "30" },
    // 4. Tháng 02/2027 (9 đơn - tháng 2 có 28 ngày)
    { d: "02/02/2027", t: "08:40:00", yy: "27", mm: "02", dd: "02" },
    { d: "05/02/2027", t: "10:55:00", yy: "27", mm: "02", dd: "05" },
    { d: "09/02/2027", t: "14:10:00", yy: "27", mm: "02", dd: "09" },
    { d: "12/02/2027", t: "16:30:00", yy: "27", mm: "02", dd: "12" },
    { d: "15/02/2027", t: "09:25:00", yy: "27", mm: "02", dd: "15" },
    { d: "18/02/2027", t: "13:15:00", yy: "27", mm: "02", dd: "18" },
    { d: "22/02/2027", t: "15:45:00", yy: "27", mm: "02", dd: "22" },
    { d: "25/02/2027", t: "17:50:00", yy: "27", mm: "02", dd: "25" },
    { d: "28/02/2027", t: "19:20:00", yy: "27", mm: "02", dd: "28" },
    // 5. Tháng 03/2027 (9 đơn)
    { d: "03/03/2027", t: "09:05:00", yy: "27", mm: "03", dd: "03" },
    { d: "07/03/2027", t: "11:40:00", yy: "27", mm: "03", dd: "07" },
    { d: "10/03/2027", t: "14:25:00", yy: "27", mm: "03", dd: "10" },
    { d: "13/03/2027", t: "16:15:00", yy: "27", mm: "03", dd: "13" },
    { d: "15/03/2027", t: "10:30:00", yy: "27", mm: "03", dd: "15" },
    { d: "19/03/2027", t: "13:45:00", yy: "27", mm: "03", dd: "19" },
    { d: "23/03/2027", t: "15:20:00", yy: "27", mm: "03", dd: "23" },
    { d: "27/03/2027", t: "18:10:00", yy: "27", mm: "03", dd: "27" },
    { d: "30/03/2027", t: "20:05:00", yy: "27", mm: "03", dd: "30" },
    // 6. Tháng 04/2027 (9 đơn - tháng 4 có 30 ngày)
    { d: "02/04/2027", t: "08:50:00", yy: "27", mm: "04", dd: "02" },
    { d: "06/04/2027", t: "10:35:00", yy: "27", mm: "04", dd: "06" },
    { d: "10/04/2027", t: "14:00:00", yy: "27", mm: "04", dd: "10" },
    { d: "14/04/2027", t: "16:25:00", yy: "27", mm: "04", dd: "14" },
    { d: "18/04/2027", t: "09:30:00", yy: "27", mm: "04", dd: "18" },
    { d: "21/04/2027", t: "13:55:00", yy: "27", mm: "04", dd: "21" },
    { d: "25/04/2027", t: "15:40:00", yy: "27", mm: "04", dd: "25" },
    { d: "28/04/2027", t: "17:30:00", yy: "27", mm: "04", dd: "28" },
    { d: "30/04/2027", t: "19:15:00", yy: "27", mm: "04", dd: "30" },
    // 7. Tháng 05/2027 (9 đơn)
    { d: "03/05/2027", t: "09:20:00", yy: "27", mm: "05", dd: "03" },
    { d: "07/05/2027", t: "11:10:00", yy: "27", mm: "05", dd: "07" },
    { d: "11/05/2027", t: "14:35:00", yy: "27", mm: "05", dd: "11" },
    { d: "15/05/2027", t: "16:50:00", yy: "27", mm: "05", dd: "15" },
    { d: "19/05/2027", t: "10:05:00", yy: "27", mm: "05", dd: "19" },
    { d: "22/05/2027", t: "13:25:00", yy: "27", mm: "05", dd: "22" },
    { d: "26/05/2027", t: "15:30:00", yy: "27", mm: "05", dd: "26" },
    { d: "29/05/2027", t: "18:00:00", yy: "27", mm: "05", dd: "29" },
    { d: "31/05/2027", t: "20:20:00", yy: "27", mm: "05", dd: "31" },
    // 8. Tháng 06/2027 (9 đơn - tháng 6 có đúng 30 ngày, kết thúc 30/06/2027)
    { d: "02/06/2027", t: "08:45:00", yy: "27", mm: "06", dd: "02" },
    { d: "06/06/2027", t: "10:50:00", yy: "27", mm: "06", dd: "06" },
    { d: "10/06/2027", t: "14:15:00", yy: "27", mm: "06", dd: "10" },
    { d: "14/06/2027", t: "16:40:00", yy: "27", mm: "06", dd: "14" },
    { d: "18/06/2027", t: "09:35:00", yy: "27", mm: "06", dd: "18" },
    { d: "21/06/2027", t: "13:20:00", yy: "27", mm: "06", dd: "21" },
    { d: "25/06/2027", t: "15:55:00", yy: "27", mm: "06", dd: "25" },
    { d: "28/06/2027", t: "18:10:00", yy: "27", mm: "06", dd: "28" },
    { d: "30/06/2027", t: "19:45:00", yy: "27", mm: "06", dd: "30" }
  ];

  // PRNG tất định (LCG seed 20262027)
  let seed = 20262027;
  const nextRand = function (mod) {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed % mod;
  };

  const orders = [];
  const shipments = [];
  const phonePrefixes = ["090", "091", "093", "094", "096", "097", "098", "035", "038", "077"];

  for (let i = 0; i < slots.length; i++) {
    const sl = slots[i];
    const channel = channels[i % channels.length];
    const prefix = prefixMap[channel];
    const seqStr = String(501 + i);
    const orderId = prefix + sl.yy + sl.mm + sl.dd + seqStr;
    const item = catalog24[i % catalog24.length];
    const quantity = (i % 2) + 1; // 1 hoặc 2 SP/đơn (tổng mỗi SKU chỉ ~4-5 SP xuyên 72 đơn, luôn nhỏ hơn lượng tồn +20 SP)
    const custName = customers[(i + nextRand(5)) % customers.length];
    const phoneBody = String(1000000 + ((i * 137911 + nextRand(899999)) % 8999999)).slice(0, 7);
    const custPhone = phonePrefixes[i % phonePrefixes.length] + phoneBody;
    const addr =
      channel === "POS"
        ? "186 An Dương Vương, Phường Bình Phú, TP.HCM (Nhận trực tiếp tại kho)"
        : addresses[(i + nextRand(3)) % addresses.length];

    let platformStatus = "CONFIRMED";
    if (i === 17 || i === 44) {
      platformStatus = "CANCELLED";
    } else if (i === 5 || i === 35 || i === 68) {
      platformStatus = "UNCONFIRMED";
    }

    let paymentMethod = "COD (Thanh toán khi nhận hàng)";
    if (channel === "POS") {
      paymentMethod = i % 2 === 0 ? "Tiền mặt tại quầy" : "Chuyển khoản VietQR";
    } else if (channel === "SHOPEE") {
      paymentMethod = i % 2 === 0 ? "Ví ShopeePay" : "COD (Thanh toán khi nhận hàng)";
    } else if (channel === "TIKTOK") {
      paymentMethod = i % 2 === 0 ? "COD (Thanh toán khi nhận hàng)" : "Ví ZaloPay";
    } else if (channel === "LAZADA") {
      paymentMethod = i % 2 === 0 ? "Thẻ Visa / Mastercard" : "COD (Thanh toán khi nhận hàng)";
    } else if (channel === "FACEBOOK") {
      paymentMethod = i % 2 === 0 ? "Chuyển khoản VietQR" : "COD (Thu hộ khi giao)";
    }

    let carrier = defaultCarrierMap[channel];
    let trackingCode = "";

    // Sinh 25 vận đơn cho các đơn CONFIRMED ngoài POS (bao gồm cả đơn sáng 23/11/2026 và trải đều đến 30/06/2027)
    const shouldCreateShipment =
      platformStatus === "CONFIRMED" &&
      channel !== "POS" &&
      (i === 0 || i === 1 || i % 2 === 0);

    if (shouldCreateShipment && shipments.length < 25) {
      const shPrefix = channel.slice(0, 2);
      trackingCode = "VD-" + shPrefix + "-" + sl.yy + sl.mm + sl.dd + "-" + String(7101 + shipments.length);
      const effectiveCarrier =
        channel === "FACEBOOK"
          ? i % 2 === 0
            ? "GHTK (Giao Hàng Tiết Kiệm)"
            : "Viettel Post"
          : carrier;
      carrier = effectiveCarrier;

      const shipStatuses = ["DELIVERED", "IN_TRANSIT", "PENDING_PICKUP", "DELIVERED", "IN_TRANSIT"];
      const shipStatus = i <= 1 ? "IN_TRANSIT" : shipStatuses[shipments.length % shipStatuses.length];
      const shipTiers = ["NHANH", "TIEU_CHUAN", "HOA_TOC"];
      const tier = shipTiers[shipments.length % shipTiers.length];
      const fee = shipments.length % 2 === 0 ? 0 : 25000;
      const isCod = paymentMethod.indexOf("COD") !== -1;
      const totalCod = isCod ? quantity * item.price : 0;
      const orderTimeFull = sl.d + " " + sl.t;
      const progressPct = shipStatus === "DELIVERED" ? 100 : shipStatus === "IN_TRANSIT" ? 75 : 25;

      shipments.push({
        trackingCode: trackingCode,
        orderId: orderId,
        channel: channel,
        carrier: effectiveCarrier,
        shippingTier: tier,
        shippingTierLabel: getShippingTierLabelBackend(tier),
        shippingFee: fee,
        isFreeship: fee === 0,
        totalCod: totalCod,
        status: shipStatus,
        statusLabel: getShipmentStatusLabelBackend(shipStatus),
        sender: {
          name: "ODOMS Store — Kho Phường Bình Phú",
          phone: "02877776868",
          address: "186 An Dương Vương, Phường Bình Phú, TP.HCM"
        },
        receiver: {
          name: custName,
          phone: custPhone,
          address: addr
        },
        itemsSummary: item.name + " × " + quantity,
        batchCode: item.batch,
        shipperName: "Bưu tá điều phối (" + effectiveCarrier + ")",
        shipperPhone: "0908" + String(200000 + shipments.length * 1423).slice(0, 6),
        currentLocation:
          shipStatus === "DELIVERED"
            ? "Đã giao thành công — Người nhận đã ký nhận đủ kiện hàng"
            : shipStatus === "IN_TRANSIT"
            ? "Đang trên tuyến đường giao đến " + addr
            : "Đã đóng gói tại Kho Phường Bình Phú — Chờ bưu tá nhận hàng",
        progressPercent: progressPct,
        handoverTime: orderTimeFull,
        lastUpdateTime: orderTimeFull,
        timeline: [
          {
            time: sl.t,
            title: "Xuất kho ODOMS & Đóng gói",
            desc: "Đã đóng gói " + quantity + " " + item.name + " từ lô " + item.batch + ".",
            location: "Kho ODOMS Phường Bình Phú"
          }
        ]
      });
    }

    orders.push({
      orderId: orderId,
      channel: channel,
      orderTime: sl.d + " " + sl.t,
      sku: item.sku,
      productName: item.name,
      quantity: quantity,
      unitPrice: item.price,
      customerName: custName,
      customerPhone: custPhone,
      shippingAddress: addr,
      platformStatus: platformStatus,
      paymentMethod: paymentMethod,
      sourceMethod: "EXCEL_IMPORT",
      carrier: carrier,
      trackingCode: trackingCode
    });
  }

  return { orders: orders, shipments: shipments };
}

/**
 * Trả về 35 vận đơn mẫu đa ĐVVC (10 vận đơn gốc + 25 vận đơn mở rộng) kèm lịch sử hành trình.
 * @returns {Array<Object>}
 */
function getFashion2026ShipmentsSeed_() {
  return [
    {
      trackingCode: "VD-SP-261122-8801",
      orderId: "SP261122001",
      channel: "SHOPEE",
      carrier: "SPX Express",
      shippingTier: "HOA_TOC",
      shippingFee: 0,
      isFreeship: true,
      totalCod: 0,
      status: "IN_TRANSIT",
      receiver: { name: "Nguyễn Văn An", phone: "0901234567", address: "123 Nguyễn Huệ, Phường Sài Gòn, TP.HCM" },
      itemsSummary: "Áo Polo Nam Coolmate Pro (Đen - Size L) × 4",
      batchCode: "LO-2026-A1",
      shipperName: "Trần Quốc Bảo (Bưu tá SPX Express)",
      shipperPhone: "0934567890",
      currentLocation: "Đang trên đường phát — Cách người nhận 1.2 km (Gần Ngã tư Lê Lợi - Pasteur, Phường Sài Gòn, TP.HCM)",
      progressPercent: 80,
      handoverTime: "22/11/2026 08:30:15",
      lastUpdateTime: "22/11/2026 14:20:00",
      timeline: [
        { time: "08:15:10", title: "Xuất kho ODOMS & Đóng gói", desc: "Đã xuất kho tại 186 An Dương Vương, Phường Bình Phú, TP.HCM.", location: "Kho ODOMS Phường Bình Phú" },
        { time: "09:00:25", title: "Bưu tá đã nhận hàng", desc: "Bưu tá SPX Express Trần Quốc Bảo đã tiếp nhận kiện hàng tại kho.", location: "186 An Dương Vương, Phường Bình Phú, TP.HCM" },
        { time: "11:15:40", title: "Đến điểm trung chuyển", desc: "Kiện hàng đã qua trung tâm phân loại Trung tâm TP.HCM.", location: "Điểm phân loại SPX Phường Sài Gòn" },
        { time: "13:45:00", title: "Đang trên đường giao", desc: "Bưu tá đang di chuyển phát hàng đến địa chỉ 123 Nguyễn Huệ, Phường Sài Gòn, TP.HCM.", location: "Tuyến đường Lê Lợi - Nguyễn Huệ, Phường Sài Gòn, TP.HCM" }
      ]
    },
    {
      trackingCode: "VD-TT-261122-4420",
      orderId: "TT261122101",
      channel: "TIKTOK",
      carrier: "J&T Express",
      shippingTier: "NHANH",
      shippingFee: 25000,
      isFreeship: false,
      totalCod: 1000000,
      status: "IN_TRANSIT",
      receiver: { name: "Phạm Minh Tuấn", phone: "0933445566", address: "56 Võ Văn Ngân, Phường Thủ Đức, TP.HCM" },
      itemsSummary: "Áo Polo Nam Coolmate Pro (Đen - Size L) × 4 (Chia 2 lô A1 + A2)",
      batchCode: "LO-2026-A1 + LO-2026-A2",
      shipperName: "Lê Minh Tuấn (J&T Express)",
      shipperPhone: "0908776554",
      currentLocation: "Đang giao hàng — Cách người nhận 2.0 km (Khu vực Phường Thủ Đức)",
      progressPercent: 70,
      handoverTime: "22/11/2026 09:10:00",
      lastUpdateTime: "22/11/2026 13:50:00",
      timeline: [
        { time: "08:45:00", title: "Xuất kho ODOMS & Bàn giao", desc: "Xuất từ Kho 186 An Dương Vương, Phường Bình Phú, TP.HCM.", location: "Kho ODOMS Phường Bình Phú" },
        { time: "09:30:10", title: "J&T Express đã nhận", desc: "Kiện hàng đã nhập bưu cục J&T Phường Bình Phú.", location: "Bưu cục J&T Phường Bình Phú" },
        { time: "11:40:20", title: "Chuyển giao bưu cục phát", desc: "Kiện hàng đã tới bưu cục phát Phường Thủ Đức.", location: "Bưu cục J&T Phường Thủ Đức" },
        { time: "13:30:00", title: "Đang giao hàng", desc: "Bưu tá đang gọi khách hẹn nhận tại 56 Võ Văn Ngân, Phường Thủ Đức, TP.HCM.", location: "Đường Võ Văn Ngân, Phường Thủ Đức, TP.HCM" }
      ]
    },
    {
      trackingCode: "VD-LZ-261120-9102",
      orderId: "LZ261120206",
      channel: "LAZADA",
      carrier: "GHN (Giao Hàng Nhanh)",
      shippingTier: "TIEU_CHUAN",
      shippingFee: 0,
      isFreeship: true,
      totalCod: 1600000,
      status: "PENDING_PICKUP",
      receiver: { name: "Hồ Nhật Minh", phone: "0914889922", address: "67 Lê Văn Sỹ, Phường Nhiêu Lộc, TP.HCM" },
      itemsSummary: "Thắt Lưng Nam Da Thật Khóa Tự Động (Đen) × 5",
      batchCode: "LO-2026-V1",
      shipperName: "Phạm Văn Hùng (GHN TP.HCM)",
      shipperPhone: "0977123456",
      currentLocation: "Đã đóng gói — Chờ bưu tá GHN tới nhận tại Kho ODOMS Phường Bình Phú",
      progressPercent: 25,
      handoverTime: "20/11/2026 14:15:00",
      lastUpdateTime: "20/11/2026 15:00:00",
      timeline: [
        { time: "20/11 13:55", title: "Duyệt đơn & Đóng gói", desc: "Đã đóng gói 5 Thắt Lưng Nam Da Thật từ lô LO-2026-V1.", location: "Kho ODOMS Phường Bình Phú" },
        { time: "20/11 14:15", title: "Báo đơn vị vận chuyển lấy hàng", desc: "Đã gửi yêu cầu bưu tá GHN tới kho tiếp nhận kiện hàng.", location: "Kho ODOMS Phường Bình Phú" }
      ]
    },
    {
      trackingCode: "VD-FB-261102-3351",
      orderId: "FB261102403",
      channel: "FACEBOOK",
      carrier: "GHTK (Giao Hàng Tiết Kiệm)",
      shippingTier: "NHANH",
      shippingFee: 35000,
      isFreeship: false,
      totalCod: 0,
      status: "PENDING_PICKUP",
      receiver: { name: "Bùi Anh Tuấn", phone: "0928112233", address: "34 Lý Thường Kiệt, Phường Cửa Nam, TP.Hà Nội" },
      itemsSummary: "Kính Mát Thời Trang Chống Tia UV400 (Đen Bóng) × 4",
      batchCode: "LO-2026-X1",
      shipperName: "Nguyễn Hoàng Hải (Điều phối GHTK)",
      shipperPhone: "0909609200",
      currentLocation: "Đã đóng gói chống sốc — Chờ bưu tá GHTK tới lấy tại 186 An Dương Vương, Phường Bình Phú, TP.HCM",
      progressPercent: 20,
      handoverTime: "02/11/2026 20:10:00",
      lastUpdateTime: "02/11/2026 20:25:00",
      timeline: [
        { time: "02/11 20:05", title: "Duyệt đơn & Đóng gói", desc: "Đã in vận đơn VD-FB-261102-3351 và đóng hộp bảo vệ kính mát.", location: "Kho ODOMS Phường Bình Phú" },
        { time: "02/11 20:25", title: "Báo đơn vị vận chuyển lấy hàng", desc: "Đã gửi yêu cầu bưu tá GHTK ghé kho lấy kiện hàng.", location: "Kho ODOMS Phường Bình Phú" }
      ]
    },
    {
      trackingCode: "VD-SP-261117-5519",
      orderId: "SP261117007",
      channel: "SHOPEE",
      carrier: "SPX Express",
      shippingTier: "TIEU_CHUAN",
      shippingFee: 0,
      isFreeship: true,
      totalCod: 2100000,
      status: "FAILED_RETURNING",
      receiver: { name: "Đặng Thị Thảo", phone: "0933445588", address: "78 Quang Trung, Phường Gò Vấp, TP.HCM" },
      itemsSummary: "Áo Khoác Dù Chống UV 2 Lớp (Xám - Size XL) × 5",
      batchCode: "LO-2026-D1",
      shipperName: "Vũ Đình Trọng (SPX Express)",
      shipperPhone: "0961889900",
      currentLocation: "Bưu tá gọi 3 cuộc không nghe máy — Lưu kho Phường Gò Vấp chờ giao lại lần 2",
      progressPercent: 60,
      handoverTime: "17/11/2026 16:00:00",
      lastUpdateTime: "19/11/2026 15:10:00",
      timeline: [
        { time: "17/11 16:00", title: "Xuất kho ODOMS", desc: "Xuất 5 Áo Khoác Dù từ lô LO-2026-D1 tại Kho Phường Bình Phú.", location: "Kho ODOMS Phường Bình Phú" },
        { time: "18/11 09:00", title: "Nhập kho bưu cục Phường Gò Vấp", desc: "Kiện hàng đã tới bưu cục phát.", location: "Bưu cục SPX Phường Gò Vấp" },
        { time: "19/11 14:30", title: "Giao không thành công lần 1", desc: "Thuê bao không liên lạc được lúc 14:15, 14:22, 14:30.", location: "Đường Quang Trung, Phường Gò Vấp, TP.HCM" },
        { time: "19/11 15:10", title: "Chờ giao lại lần 2", desc: "Kiện hàng lưu tạm tại bưu cục, dự kiến giao lại sáng hôm sau.", location: "Bưu cục SPX Phường Gò Vấp" }
      ]
    },
    {
      trackingCode: "VD-TT-261114-4418",
      orderId: "TT261114106",
      channel: "TIKTOK",
      carrier: "J&T Express",
      shippingTier: "NHANH",
      shippingFee: 28000,
      isFreeship: false,
      totalCod: 3000000,
      status: "IN_TRANSIT",
      receiver: { name: "Bùi Tiến Dũng", phone: "0983556677", address: "102 Trần Hưng Đạo, Phường An Đông, TP.HCM" },
      itemsSummary: "Giày Chạy Bộ Đế Đệm Siêu Nhẹ (Xám Xanh - Size 42) × 4",
      batchCode: "LO-2026-Q1",
      shipperName: "Đỗ Thanh Tùng (J&T Express)",
      shipperPhone: "0919334455",
      currentLocation: "Đang giao hàng — Bưu tá đang trên tuyến đường Trần Hưng Đạo, Phường An Đông",
      progressPercent: 75,
      handoverTime: "14/11/2026 15:20:00",
      lastUpdateTime: "16/11/2026 10:40:00",
      timeline: [
        { time: "14/11 15:20", title: "Xuất kho ODOMS & Đóng hộp", desc: "Xuất 4 đôi Giày Chạy Bộ từ lô LO-2026-Q1.", location: "Kho ODOMS Phường Bình Phú" },
        { time: "15/11 08:30", title: "Đến bưu cục Phường An Đông", desc: "Kiện hàng đã hoàn tất phân loại nội thành.", location: "Bưu cục J&T Phường An Đông" },
        { time: "16/11 10:40", title: "Đang giao hàng", desc: "Bưu tá đang giao kiện hàng tới địa chỉ người nhận.", location: "Phường An Đông, TP.HCM" }
      ]
    },
    {
      trackingCode: "VD-SP-260115-1102",
      orderId: "SP260115002",
      channel: "SHOPEE",
      carrier: "SPX Express",
      shippingTier: "TIEU_CHUAN",
      shippingFee: 0,
      isFreeship: true,
      totalCod: 950000,
      status: "DELIVERED",
      receiver: { name: "Trần Thị Bích", phone: "0912345678", address: "45 Lê Lợi, Phường Hải Châu, TP.Đà Nẵng" },
      itemsSummary: "Áo Thun Cotton Oversize Unisex (Trắng - Size M) × 5",
      batchCode: "LO-2026-B1",
      shipperName: "Nguyễn Tấn Phát (SPX Đà Nẵng)",
      shipperPhone: "0905887766",
      currentLocation: "Đã giao thành công — Khách ký nhận lúc 10:25 ngày 17/01/2026",
      progressPercent: 100,
      handoverTime: "15/01/2026 11:00:00",
      lastUpdateTime: "17/01/2026 10:25:00",
      timeline: [
        { time: "15/01 11:00", title: "Xuất kho ODOMS Phường Bình Phú", desc: "Xuất 5 Áo Thun Cotton Oversize từ lô LO-2026-B1.", location: "Kho ODOMS Phường Bình Phú" },
        { time: "16/01 18:10", title: "Đến kho trung chuyển Đà Nẵng", desc: "Kiện hàng đã tới trung tâm khai thác miền Trung.", location: "Kho SPX TP.Đà Nẵng" },
        { time: "17/01 10:25", title: "Giao thành công", desc: "Khách hàng Trần Thị Bích đã nhận đủ hàng và thanh toán thu hộ.", location: "45 Lê Lợi, Phường Hải Châu, TP.Đà Nẵng" }
      ]
    },
    {
      trackingCode: "VD-FB-260225-2201",
      orderId: "FB260225401",
      channel: "FACEBOOK",
      carrier: "GHTK (Giao Hàng Tiết Kiệm)",
      shippingTier: "NHANH",
      shippingFee: 32000,
      isFreeship: false,
      totalCod: 0,
      status: "DELIVERED",
      receiver: { name: "Nguyễn Thị Thanh Trúc", phone: "0922334455", address: "34 Lý Thường Kiệt, Phường Cửa Nam, TP.Hà Nội" },
      itemsSummary: "Đầm Thun Suông Dáng Ngắn Basic (Xanh Navy - Size M) × 5",
      batchCode: "LO-2026-O1",
      shipperName: "Trần Văn Mạnh (GHTK Hà Nội)",
      shipperPhone: "0984221100",
      currentLocation: "Đã giao thành công — Khách đã nhận đủ kiện hàng",
      progressPercent: 100,
      handoverTime: "26/02/2026 08:30:00",
      lastUpdateTime: "28/02/2026 15:40:00",
      timeline: [
        { time: "26/02 08:30", title: "Xuất kho ODOMS & Bàn giao GHTK", desc: "Xuất 5 Đầm Thun Suông từ lô LO-2026-O1.", location: "Kho ODOMS Phường Bình Phú" },
        { time: "27/02 20:00", title: "Đến kho khai thác Hà Nội", desc: "Kiện hàng đã đến bưu cục phát Phường Cửa Nam.", location: "Kho GHTK Hà Nội" },
        { time: "28/02 15:40", title: "Giao thành công", desc: "Người nhận Nguyễn Thị Thanh Trúc đã ký nhận hoàn tất.", location: "34 Lý Thường Kiệt, Phường Cửa Nam, TP.Hà Nội" }
      ]
    },
    {
      trackingCode: "VD-LZ-260615-6603",
      orderId: "LZ260615203",
      channel: "LAZADA",
      carrier: "GHN (Giao Hàng Nhanh)",
      shippingTier: "TIEU_CHUAN",
      shippingFee: 0,
      isFreeship: true,
      totalCod: 1900000,
      status: "DELIVERED",
      receiver: { name: "Ngô Thanh Vân", phone: "0918273645", address: "22 Đại lộ Hòa Bình, Phường An Cư, TP.Cần Thơ" },
      itemsSummary: "Quần Kaki Chinos Công Sở (Be - Size 30) × 5",
      batchCode: "LO-2026-G1",
      shipperName: "Phạm Văn Hùng (GHN Cần Thơ)",
      shipperPhone: "0977123456",
      currentLocation: "Đã giao thành công — Khách ký nhận lúc 11:28 ngày 17/06/2026",
      progressPercent: 100,
      handoverTime: "15/06/2026 14:00:00",
      lastUpdateTime: "17/06/2026 11:28:00",
      timeline: [
        { time: "15/06 14:00", title: "Xuất kho ODOMS Phường Bình Phú", desc: "Xuất 5 Quần Kaki Chinos từ lô LO-2026-G1.", location: "Kho ODOMS Phường Bình Phú" },
        { time: "16/06 06:30", title: "Rời trung tâm phân loại TP.HCM", desc: "Kiện hàng lên xe vận chuyển đi Tây Nam Bộ.", location: "Kho trung chuyển GHN Tân Bình" },
        { time: "17/06 07:15", title: "Đến bưu cục Phường An Cư", desc: "Đã tới bưu cục phát Cần Thơ.", location: "Bưu cục GHN Phường An Cư, TP.Cần Thơ" },
        { time: "17/06 11:28", title: "Giao thành công", desc: "Khách hàng Ngô Thanh Vân đã nhận hàng và thanh toán đủ tiền thu hộ.", location: "22 Đại lộ Hòa Bình, Phường An Cư, TP.Cần Thơ" }
      ]
    },
    {
      trackingCode: "VD-FB-260626-6602",
      orderId: "FB260626402",
      channel: "FACEBOOK",
      carrier: "GHTK (Giao Hàng Tiết Kiệm)",
      shippingTier: "TIEU_CHUAN",
      shippingFee: 22000,
      isFreeship: false,
      totalCod: 960000,
      status: "DELIVERED",
      receiver: { name: "Phạm Quang Vinh", phone: "0979443322", address: "85 Cộng Hòa, Phường Bảy Hiền, TP.HCM" },
      itemsSummary: "Nón Kết Lưỡi Trai Vải Kaki Thêu Chữ (Xanh Rêu) × 6",
      batchCode: "LO-2026-W1",
      shipperName: "Lý Quốc Cường (GHTK TP.HCM)",
      shipperPhone: "0937665544",
      currentLocation: "Đã giao thành công — Hoàn tất thu hộ nội thành TP.HCM",
      progressPercent: 100,
      handoverTime: "27/06/2026 09:00:00",
      lastUpdateTime: "28/06/2026 16:15:00",
      timeline: [
        { time: "27/06 09:00", title: "Xuất kho ODOMS & Bàn giao GHTK", desc: "Xuất 6 Nón Kết Lưỡi Trai từ lô LO-2026-W1.", location: "Kho ODOMS Phường Bình Phú" },
        { time: "28/06 16:15", title: "Giao thành công", desc: "Khách hàng Phạm Quang Vinh đã nhận đủ hàng và thanh toán thu hộ.", location: "85 Cộng Hòa, Phường Bảy Hiền, TP.HCM" }
      ]
    }
  ].concat(generateExtendedFashion2026To2027Seed_().shipments);
}


/**
 * =========================================================================================
 * 8. BẢO MẬT SHA-256, XÁC THỰC THIẾT BỊ LẠ, PHÂN QUYỀN 6 THÀNH VIÊN & 4 CỔNG STAFF_*
 * =========================================================================================
 */
function getScriptCacheSafe_() {
  try {
    if (typeof CacheService !== "undefined" && CacheService && typeof CacheService.getScriptCache === "function") {
      return CacheService.getScriptCache();
    }
  } catch (e) {}
  return null;
}

/**
 * Truy xuất đối tượng PropertiesService (ScriptProperties) an toàn có xử lý ngoại lệ cho môi trường giả lập.
 * @returns {Object|null}
 */
function getScriptPropsSafe_() {
  try {
    if (typeof PropertiesService !== "undefined" && PropertiesService && typeof PropertiesService.getScriptProperties === "function") {
      return PropertiesService.getScriptProperties();
    }
  } catch (e) {}
  return null;
}

/**
 * Lấy địa chỉ email chủ sở hữu Google Apps Script hiện hành phục vụ gửi cảnh báo và chống khóa tài khoản quản trị.
 * @returns {string}
 */
function getEffectiveOwnerEmail_() {
  try {
    if (typeof Session !== "undefined" && Session && typeof Session.getEffectiveUser === "function") {
      const userObj = Session.getEffectiveUser();
      if (userObj && typeof userObj.getEmail === "function") {
        return String(userObj.getEmail() || "").trim();
      }
    }
  } catch (e) {}
  return "";
}

/**
 * Cài đặt thuật toán băm SHA-256 thuần JavaScript trên UTF-8 làm phương án dự phòng đồng nhất với Frontend.
 * @param {*} inputStr - Tham số đầu vào `inputStr`.
 * @returns {string}
 */
function pureJsSha256Hex_(inputStr) {
  const str = String(inputStr === null || inputStr === undefined ? "" : inputStr);
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = ((code - 0xd800) << 10) + (next - 0xdc00) + 0x10000;
        i++;
      }
    }
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0x10000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }

  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while ((bytes.length % 64) !== 56) bytes.push(0);
  const hiLen = Math.floor(bitLen / 0x100000000);
  const loLen = bitLen >>> 0;
  bytes.push((hiLen >>> 24) & 0xff, (hiLen >>> 16) & 0xff, (hiLen >>> 8) & 0xff, hiLen & 0xff);
  bytes.push((loLen >>> 24) & 0xff, (loLen >>> 16) & 0xff, (loLen >>> 8) & 0xff, loLen & 0xff);

  const rotr = function (v, n) {
    return (v >>> n) | (v << (32 - n));
  };
  const W = new Array(64);
  for (let offset = 0; offset < bytes.length; offset += 64) {
    for (let t = 0; t < 16; t++) {
      const base = offset + t * 4;
      W[t] = ((bytes[base] << 24) | (bytes[base + 1] << 16) | (bytes[base + 2] << 8) | bytes[base + 3]) >>> 0;
    }
    for (let t = 16; t < 64; t++) {
      const s0 = (rotr(W[t - 15], 7) ^ rotr(W[t - 15], 18) ^ (W[t - 15] >>> 3)) >>> 0;
      const s1 = (rotr(W[t - 2], 17) ^ rotr(W[t - 2], 19) ^ (W[t - 2] >>> 10)) >>> 0;
      W[t] = (W[t - 16] + s0 + W[t - 7] + s1) >>> 0;
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let t = 0; t < 64; t++) {
      const S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
      const ch = ((e & f) ^ ((~e) & g)) >>> 0;
      const temp1 = (h + S1 + ch + K[t] + W[t]) >>> 0;
      const S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }
  return H.map(function (word) {
    return ("00000000" + word.toString(16)).slice(-8);
  }).join("");
}

/**
 * Tính mã băm SHA-256 chuỗi UTF-8 bằng Utilities.computeDigest của Google Apps Script (hoặc thuần JS dự phòng).
 * @param {*} str - Tham số đầu vào `str`.
 * @returns {string}
 */
function sha256HexBackend_(str) {
  const raw = String(str === null || str === undefined ? "" : str);
  try {
    if (typeof Utilities !== "undefined" && Utilities && typeof Utilities.computeDigest === "function") {
      const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8);
      return digest
        .map(function (b) {
          const v = b < 0 ? b + 256 : b;
          return ("0" + v.toString(16)).slice(-2);
        })
        .join("");
    }
  } catch (e) {}
  return pureJsSha256Hex_(raw);
}

let _odomsRandNonceCounter_ = 0;

/**
 * Sinh chuỗi mã ngẫu nhiên bảo mật dạng hex cho sessionToken, challengeId, pendingTrustToken và muối PBKDF2.
 * @param {*} byteCount - Tham số đầu vào `byteCount`.
 * @returns {string}
 */
function generateRandomHexToken_(byteCount) {
  const len = byteCount || 24;
  _odomsRandNonceCounter_ = (_odomsRandNonceCounter_ + 1) % 1000000000;
  let seed = "";
  try {
    if (typeof Utilities !== "undefined" && Utilities && typeof Utilities.getUuid === "function") {
      seed += Utilities.getUuid() + ":" + Utilities.getUuid();
    }
  } catch (e) {}
  seed +=
    ":" +
    Date.now() +
    ":" +
    _odomsRandNonceCounter_ +
    ":" +
    Math.random().toString(36).slice(2) +
    ":" +
    Math.random().toString(36).slice(2);
  return sha256HexBackend_(seed).slice(0, len * 2);
}

// ============================================================================
// BỘ HÀM MẬT MÃ PBKDF2-HMAC-SHA-512 THUẦN JS V8 (RFC 6070 / NIST SP 800-132)
// ============================================================================
const ODOMS_SHA512_K_HI_ = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  0xca273ece, 0xd186b8c7, 0xeada7dd6, 0xf57d4f7f, 0x06f067aa, 0x0a637dc5, 0x113f9804, 0x1b710b35,
  0x28db77f5, 0x32caab7b, 0x3c9ebe0a, 0x431d67c4, 0x4cc5d4be, 0x597f299c, 0x5fcb6fab, 0x6c44198c
]);
const ODOMS_SHA512_K_LO_ = new Uint32Array([
  0xd728ae22, 0x23ef65cd, 0xec4d3b2f, 0x8189dbbc, 0xf348b538, 0xb605d019, 0xaf194f9b, 0xda6d8118,
  0xa3030242, 0x45706fbe, 0x4ee4b28c, 0xd5ffb4e2, 0xf27b896f, 0x3b1696b1, 0x25c71235, 0xcf692694,
  0x9ef14ad2, 0x384f25e3, 0x8b8cd5b5, 0x77ac9c65, 0x592b0275, 0x6ea6e483, 0xbd41fbd4, 0x831153b5,
  0xee66dfab, 0x2db43210, 0x98fb213f, 0xbeef0ee4, 0x3da88fc2, 0x930aa725, 0xe003826f, 0x0a0e6e70,
  0x46d22ffc, 0x5c26c926, 0x5ac42aed, 0x9d95b3df, 0x8baf63de, 0x3c77b2a8, 0x47edaee6, 0x1482353b,
  0x4cf10364, 0xbc423001, 0xd0f89791, 0x0654be30, 0xd6ef5218, 0x5565a910, 0x5771202a, 0x32bbd1b8,
  0xb8d2d0c8, 0x5141ab53, 0xdf8eeb99, 0xe19b48a8, 0xc5c95a63, 0xe3418acb, 0x7763e373, 0xd6b2b8a3,
  0x5defb2fc, 0x43172f60, 0xa1f0ab72, 0x1a6439ec, 0x23631e28, 0xde82bde9, 0xb2c67915, 0xe372532b,
  0xea26619c, 0x21c0c207, 0xcde0eb1e, 0xee6ed178, 0x72176fba, 0xa2c898a6, 0xbef90dae, 0x131c471b,
  0x23047d84, 0x40c72493, 0x15c9bebc, 0x9c100d4c, 0xcb3e42b6, 0xfc657e2a, 0x3ad6faec, 0x4a475817
]);
const ODOMS_SHA512_IV_HI_ = new Uint32Array([
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
]);
const ODOMS_SHA512_IV_LO_ = new Uint32Array([
  0xf3bcc908, 0x84caa73b, 0xfe94f82b, 0x5f1d36f1, 0xade682d1, 0x2b3e6c1f, 0xfb41bd6b, 0x137e2179
]);
const ODOMS_SHA512_W_HI_ = new Uint32Array(80);
const ODOMS_SHA512_W_LO_ = new Uint32Array(80);

/**
 * Chuyển đổi chuỗi văn bản UTF-8 sang mảng byte phục vụ tính toán băm mật mã PBKDF2-HMAC-SHA-512.
 * @param {*} str - Tham số đầu vào `str`.
 * @returns {Array<number>}
 */
function utf8StringToBytes_(str) {
  const s = String(str === null || str === undefined ? "" : str);
  const bytes = [];
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c < 0x80) {
      bytes.push(c);
    } else if (c < 0x800) {
      bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    } else if ((c & 0xfc00) === 0xd800 && i + 1 < s.length && (s.charCodeAt(i + 1) & 0xfc00) === 0xdc00) {
      c = 0x10000 + (((c & 0x3ff) << 10) | (s.charCodeAt(++i) & 0x3ff));
      bytes.push(
        0xf0 | (c >> 18),
        0x80 | ((c >> 12) & 0x3f),
        0x80 | ((c >> 6) & 0x3f),
        0x80 | (c & 0x3f)
      );
    } else {
      bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
  }
  return bytes;
}

/**
 * Chuyển đổi chuỗi thập lục phân (hex) sang mảng byte.
 * @param {*} hexStr - Tham số đầu vào `hexStr`.
 * @returns {Array<number>}
 */
function hexToBytes_(hexStr) {
  const clean = String(hexStr || "").trim().replace(/^0x/i, "");
  const out = [];
  for (let i = 0; i + 1 < clean.length; i += 2) {
    out.push(parseInt(clean.slice(i, i + 2), 16) & 0xff);
  }
  return out;
}

/**
 * Chuyển đổi mảng byte nhị phân sang chuỗi hex chữ thường.
 * @param {*} bytes - Tham số đầu vào `bytes`.
 * @returns {string}
 */
function bytesToHex_(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += ("0" + (bytes[i] & 0xff).toString(16)).slice(-2);
  }
  return out;
}

/**
 * Hàm nén khối 1024-bit lõi của thuật toán SHA-512 sử dụng số học 64-bit mô phỏng trên cặp số nguyên 32-bit.
 * @param {*} stateH - Tham số đầu vào `stateH`.
 * @param {*} stateL - Tham số đầu vào `stateL`.
 * @param {*} block - Tham số đầu vào `block`.
 * @param {*} offset - Tham số đầu vào `offset`.
 * @returns {void}
 */
function sha512CompressBlock_(stateH, stateL, block, offset) {
  const wH = ODOMS_SHA512_W_HI_;
  const wL = ODOMS_SHA512_W_LO_;
  const kH = ODOMS_SHA512_K_HI_;
  const kL = ODOMS_SHA512_K_LO_;
  for (let t = 0; t < 16; t++) {
    const b = offset + t * 8;
    wH[t] = ((block[b] << 24) | (block[b + 1] << 16) | (block[b + 2] << 8) | block[b + 3]) >>> 0;
    wL[t] = ((block[b + 4] << 24) | (block[b + 5] << 16) | (block[b + 6] << 8) | block[b + 7]) >>> 0;
  }
  for (let t = 16; t < 80; t++) {
    const xH = wH[t - 15], xL = wL[t - 15];
    const s0H = (((xH >>> 1) | (xL << 31)) ^ ((xH >>> 8) | (xL << 24)) ^ (xH >>> 7)) >>> 0;
    const s0L = (((xL >>> 1) | (xH << 31)) ^ ((xL >>> 8) | (xH << 24)) ^ ((xL >>> 7) | (xH << 25))) >>> 0;

    const yH = wH[t - 2], yL = wL[t - 2];
    const s1H = (((yH >>> 19) | (yL << 13)) ^ ((yL >>> 29) | (yH << 3)) ^ (yH >>> 6)) >>> 0;
    const s1L = (((yL >>> 19) | (yH << 13)) ^ ((yH >>> 29) | (yL << 3)) ^ ((yL >>> 6) | (yH << 26))) >>> 0;

    const sumL = wL[t - 16] + s0L + wL[t - 7] + s1L;
    wL[t] = sumL >>> 0;
    wH[t] = (wH[t - 16] + s0H + wH[t - 7] + s1H + Math.floor(sumL / 0x100000000)) >>> 0;
  }

  let aH = stateH[0], aL = stateL[0];
  let bH = stateH[1], bL = stateL[1];
  let cH = stateH[2], cL = stateL[2];
  let dH = stateH[3], dL = stateL[3];
  let eH = stateH[4], eL = stateL[4];
  let fH = stateH[5], fL = stateL[5];
  let gH = stateH[6], gL = stateL[6];
  let hH = stateH[7], hL = stateL[7];

  for (let t = 0; t < 80; t++) {
    const S1H = (((eH >>> 14) | (eL << 18)) ^ ((eH >>> 18) | (eL << 14)) ^ ((eL >>> 9) | (eH << 23))) >>> 0;
    const S1L = (((eL >>> 14) | (eH << 18)) ^ ((eL >>> 18) | (eH << 14)) ^ ((eH >>> 9) | (eL << 23))) >>> 0;
    const chH = ((eH & fH) ^ (~eH & gH)) >>> 0;
    const chL = ((eL & fL) ^ (~eL & gL)) >>> 0;
    const t1SumL = hL + S1L + chL + kL[t] + wL[t];
    const t1L = t1SumL >>> 0;
    const t1H = (hH + S1H + chH + kH[t] + wH[t] + Math.floor(t1SumL / 0x100000000)) >>> 0;

    const S0H = (((aH >>> 28) | (aL << 4)) ^ ((aL >>> 2) | (aH << 30)) ^ ((aL >>> 7) | (aH << 25))) >>> 0;
    const S0L = (((aL >>> 28) | (aH << 4)) ^ ((aH >>> 2) | (aL << 30)) ^ ((aH >>> 7) | (aL << 25))) >>> 0;
    const majH = ((aH & bH) ^ (aH & cH) ^ (bH & cH)) >>> 0;
    const majL = ((aL & bL) ^ (aL & cL) ^ (bL & cL)) >>> 0;
    const t2SumL = S0L + majL;
    const t2L = t2SumL >>> 0;
    const t2H = (S0H + majH + (t2SumL >= 0x100000000 ? 1 : 0)) >>> 0;

    hH = gH; hL = gL;
    gH = fH; gL = fL;
    fH = eH; fL = eL;
    const eSumL = dL + t1L;
    eL = eSumL >>> 0;
    eH = (dH + t1H + (eSumL >= 0x100000000 ? 1 : 0)) >>> 0;
    dH = cH; dL = cL;
    cH = bH; cL = bL;
    bH = aH; bL = aL;
    const aSumL = t1L + t2L;
    aL = aSumL >>> 0;
    aH = (t1H + t2H + (aSumL >= 0x100000000 ? 1 : 0)) >>> 0;
  }

  let sL;
  sL = stateL[0] + aL; stateL[0] = sL >>> 0; stateH[0] = (stateH[0] + aH + (sL >= 0x100000000 ? 1 : 0)) >>> 0;
  sL = stateL[1] + bL; stateL[1] = sL >>> 0; stateH[1] = (stateH[1] + bH + (sL >= 0x100000000 ? 1 : 0)) >>> 0;
  sL = stateL[2] + cL; stateL[2] = sL >>> 0; stateH[2] = (stateH[2] + cH + (sL >= 0x100000000 ? 1 : 0)) >>> 0;
  sL = stateL[3] + dL; stateL[3] = sL >>> 0; stateH[3] = (stateH[3] + dH + (sL >= 0x100000000 ? 1 : 0)) >>> 0;
  sL = stateL[4] + eL; stateL[4] = sL >>> 0; stateH[4] = (stateH[4] + eH + (sL >= 0x100000000 ? 1 : 0)) >>> 0;
  sL = stateL[5] + fL; stateL[5] = sL >>> 0; stateH[5] = (stateH[5] + fH + (sL >= 0x100000000 ? 1 : 0)) >>> 0;
  sL = stateL[6] + gL; stateL[6] = sL >>> 0; stateH[6] = (stateH[6] + gH + (sL >= 0x100000000 ? 1 : 0)) >>> 0;
  sL = stateL[7] + hL; stateL[7] = sL >>> 0; stateH[7] = (stateH[7] + hH + (sL >= 0x100000000 ? 1 : 0)) >>> 0;
}

/**
 * Thực hiện đệm (padding) và hoàn tất trạng thái băm SHA-512 ra mảng 64 byte.
 * @param {*} initH - Tham số đầu vào `initH`.
 * @param {*} initL - Tham số đầu vào `initL`.
 * @param {*} msgBytes - Tham số đầu vào `msgBytes`.
 * @param {*} prefixByteLen - Tham số đầu vào `prefixByteLen`.
 * @returns {Array<number>}
 */
function sha512FinalizeFromState_(initH, initL, msgBytes, prefixByteLen) {
  const sH = new Uint32Array(initH);
  const sL = new Uint32Array(initL);
  const totalBytes = prefixByteLen + msgBytes.length;
  const rem = msgBytes.length % 128;
  const padLen = rem < 112 ? 112 - rem : 240 - rem;
  const padded = new Uint8Array(msgBytes.length + padLen + 16);
  padded.set(msgBytes, 0);
  padded[msgBytes.length] = 0x80;
  const bitLen = totalBytes * 8;
  const hiBits = Math.floor(bitLen / 0x100000000);
  const loBits = bitLen >>> 0;
  const pEnd = padded.length;
  padded[pEnd - 8] = (hiBits >>> 24) & 0xff;
  padded[pEnd - 7] = (hiBits >>> 16) & 0xff;
  padded[pEnd - 6] = (hiBits >>> 8) & 0xff;
  padded[pEnd - 5] = hiBits & 0xff;
  padded[pEnd - 4] = (loBits >>> 24) & 0xff;
  padded[pEnd - 3] = (loBits >>> 16) & 0xff;
  padded[pEnd - 2] = (loBits >>> 8) & 0xff;
  padded[pEnd - 1] = loBits & 0xff;
  for (let off = 0; off < padded.length; off += 128) {
    sha512CompressBlock_(sH, sL, padded, off);
  }
  const out = new Array(64);
  for (let i = 0; i < 8; i++) {
    const h = sH[i], l = sL[i];
    out[i * 8] = (h >>> 24) & 0xff;
    out[i * 8 + 1] = (h >>> 16) & 0xff;
    out[i * 8 + 2] = (h >>> 8) & 0xff;
    out[i * 8 + 3] = h & 0xff;
    out[i * 8 + 4] = (l >>> 24) & 0xff;
    out[i * 8 + 5] = (l >>> 16) & 0xff;
    out[i * 8 + 6] = (l >>> 8) & 0xff;
    out[i * 8 + 7] = l & 0xff;
  }
  return out;
}

/**
 * Tính giá trị băm SHA-512 (64 byte) cho mảng byte đầu vào thuần JavaScript.
 * @param {*} msgBytes - Tham số đầu vào `msgBytes`.
 * @returns {Array<number>}
 */
function pureJsSha512Bytes_(msgBytes) {
  const arr = Array.isArray(msgBytes) || msgBytes instanceof Uint8Array ? msgBytes : utf8StringToBytes_(msgBytes);
  return sha512FinalizeFromState_(ODOMS_SHA512_IV_HI_, ODOMS_SHA512_IV_LO_, arr, 0);
}

/**
 * Tính mã xác thực thông điệp HMAC-SHA-512 (RFC 2104) dùng trong dẫn xuất khóa PBKDF2.
 * @param {*} keyBytes - Tham số đầu vào `keyBytes`.
 * @param {*} msgBytes - Tham số đầu vào `msgBytes`.
 * @returns {Array<number>}
 */
function hmacSha512Bytes_(keyBytes, msgBytes) {
  const rawKey = Array.isArray(keyBytes) || keyBytes instanceof Uint8Array ? keyBytes : utf8StringToBytes_(keyBytes);
  const rawMsg = Array.isArray(msgBytes) || msgBytes instanceof Uint8Array ? msgBytes : utf8StringToBytes_(msgBytes);
  const k = rawKey.length > 128 ? pureJsSha512Bytes_(rawKey) : rawKey;
  const ipad = new Uint8Array(128);
  const opad = new Uint8Array(128);
  for (let i = 0; i < 128; i++) {
    const b = i < k.length ? (k[i] & 0xff) : 0;
    ipad[i] = b ^ 0x36;
    opad[i] = b ^ 0x5c;
  }
  const iH = new Uint32Array(ODOMS_SHA512_IV_HI_);
  const iL = new Uint32Array(ODOMS_SHA512_IV_LO_);
  sha512CompressBlock_(iH, iL, ipad, 0);
  const innerHash = sha512FinalizeFromState_(iH, iL, rawMsg, 128);

  const oH = new Uint32Array(ODOMS_SHA512_IV_HI_);
  const oL = new Uint32Array(ODOMS_SHA512_IV_LO_);
  sha512CompressBlock_(oH, oL, opad, 0);
  return sha512FinalizeFromState_(oH, oL, innerHash, 128);
}

/**
 * Cài đặt chuẩn PBKDF2-HMAC-SHA-512 (RFC 2898, 10.000 vòng lặp, salt 16 byte) để băm mật khẩu chống dò bảng cầu vồng.
 * @param {*} passwordStr - Tham số đầu vào `passwordStr`.
 * @param {*} saltHex - Tham số đầu vào `saltHex`.
 * @param {*} iterations - Tham số đầu vào `iterations`.
 * @param {*} keyBytes - Tham số đầu vào `keyBytes`.
 * @returns {string}
 */
function pbkdf2HmacSha512Hex_(passwordStr, saltHex, iterations, keyBytes) {
  const secCfg = ODOMS_CONFIG.AUTH_SECURITY || {};
  const passBytes = utf8StringToBytes_(passwordStr);
  const saltBytes = hexToBytes_(saltHex);
  const iters = Math.max(1, Math.round(Number(iterations) || Number(secCfg.PBKDF2_ITERATIONS || 10000)));
  const dkLen = Math.max(1, Math.round(Number(keyBytes) || Number(secCfg.PBKDF2_KEY_BYTES || 64)));

  const k = passBytes.length > 128 ? pureJsSha512Bytes_(passBytes) : passBytes;
  const ipad = new Uint8Array(128);
  const opad = new Uint8Array(128);
  for (let i = 0; i < 128; i++) {
    const b = i < k.length ? (k[i] & 0xff) : 0;
    ipad[i] = b ^ 0x36;
    opad[i] = b ^ 0x5c;
  }
  const ipadH = new Uint32Array(ODOMS_SHA512_IV_HI_);
  const ipadL = new Uint32Array(ODOMS_SHA512_IV_LO_);
  sha512CompressBlock_(ipadH, ipadL, ipad, 0);

  const opadH = new Uint32Array(ODOMS_SHA512_IV_HI_);
  const opadL = new Uint32Array(ODOMS_SHA512_IV_LO_);
  sha512CompressBlock_(opadH, opadL, opad, 0);

  const block64 = new Uint8Array(128);
  block64[64] = 0x80;
  block64[126] = 0x06;
  block64[127] = 0x00;

  const sH = new Uint32Array(8);
  const sL = new Uint32Array(8);
  const numBlocks = Math.ceil(dkLen / 64);
  const dk = [];

  for (let blockIdx = 1; blockIdx <= numBlocks; blockIdx++) {
    const firstMsg = new Uint8Array(saltBytes.length + 4);
    firstMsg.set(saltBytes, 0);
    firstMsg[saltBytes.length] = (blockIdx >>> 24) & 0xff;
    firstMsg[saltBytes.length + 1] = (blockIdx >>> 16) & 0xff;
    firstMsg[saltBytes.length + 2] = (blockIdx >>> 8) & 0xff;
    firstMsg[saltBytes.length + 3] = blockIdx & 0xff;

    const inner1 = sha512FinalizeFromState_(ipadH, ipadL, firstMsg, 128);
    for (let i = 0; i < 64; i++) block64[i] = inner1[i];
    sH.set(opadH);
    sL.set(opadL);
    sha512CompressBlock_(sH, sL, block64, 0);

    const tH = new Uint32Array(sH);
    const tL = new Uint32Array(sL);

    for (let iter = 2; iter <= iters; iter++) {
      for (let i = 0; i < 8; i++) {
        const h = sH[i], l = sL[i];
        block64[i * 8] = (h >>> 24) & 0xff;
        block64[i * 8 + 1] = (h >>> 16) & 0xff;
        block64[i * 8 + 2] = (h >>> 8) & 0xff;
        block64[i * 8 + 3] = h & 0xff;
        block64[i * 8 + 4] = (l >>> 24) & 0xff;
        block64[i * 8 + 5] = (l >>> 16) & 0xff;
        block64[i * 8 + 6] = (l >>> 8) & 0xff;
        block64[i * 8 + 7] = l & 0xff;
      }
      sH.set(ipadH);
      sL.set(ipadL);
      sha512CompressBlock_(sH, sL, block64, 0);
      for (let i = 0; i < 8; i++) {
        const h = sH[i], l = sL[i];
        block64[i * 8] = (h >>> 24) & 0xff;
        block64[i * 8 + 1] = (h >>> 16) & 0xff;
        block64[i * 8 + 2] = (h >>> 8) & 0xff;
        block64[i * 8 + 3] = h & 0xff;
        block64[i * 8 + 4] = (l >>> 24) & 0xff;
        block64[i * 8 + 5] = (l >>> 16) & 0xff;
        block64[i * 8 + 6] = (l >>> 8) & 0xff;
        block64[i * 8 + 7] = l & 0xff;
      }
      sH.set(opadH);
      sL.set(opadL);
      sha512CompressBlock_(sH, sL, block64, 0);

      for (let i = 0; i < 8; i++) {
        tH[i] = (tH[i] ^ sH[i]) >>> 0;
        tL[i] = (tL[i] ^ sL[i]) >>> 0;
      }
    }

    for (let i = 0; i < 8 && dk.length < dkLen; i++) {
      const h = tH[i], l = tL[i];
      const wBytes = [
        (h >>> 24) & 0xff, (h >>> 16) & 0xff, (h >>> 8) & 0xff, h & 0xff,
        (l >>> 24) & 0xff, (l >>> 16) & 0xff, (l >>> 8) & 0xff, l & 0xff
      ];
      for (let j = 0; j < 8 && dk.length < dkLen; j++) dk.push(wBytes[j]);
    }
  }
  return bytesToHex_(dk);
}

/**
 * So sánh hai chuỗi mật mã trong thời gian hằng số nhằm ngăn chặn tấn công đo thời gian (Timing Attack).
 * @param {*} a - Tham số đầu vào `a`.
 * @param {*} b - Tham số đầu vào `b`.
 * @returns {boolean}
 */
function timingSafeEqualStr_(a, b) {
  const sa = String(a === null || a === undefined ? "" : a);
  const sb = String(b === null || b === undefined ? "" : b);
  let diff = sa.length ^ sb.length;
  const maxLen = Math.max(sa.length, sb.length);
  for (let i = 0; i < maxLen; i++) {
    const ca = i < sa.length ? sa.charCodeAt(i) : 0;
    const cb = i < sb.length ? sb.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

/**
 * Kiểm tra chuỗi băm mật khẩu có đang ở định dạng SHA-256 64 ký tự đời cũ cần nâng cấp Lazy Migration hay không.
 * @param {*} val - Tham số đầu vào `val`.
 * @returns {boolean}
 */
function isLegacySha256Hex_(val) {
  return /^[a-f0-9]{64}$/i.test(String(val || "").trim());
}

/**
 * Sinh muối ngẫu nhiên 16 byte và băm mật khẩu theo định dạng chuẩn pbkdf2_sha512$<iterations>$<saltHex>$<derivedHex>.
 * @param {*} plainPassword - Tham số đầu vào `plainPassword`.
 * @param {*} iterationsOpt - Tham số đầu vào `iterationsOpt`.
 * @returns {string}
 */
function hashPasswordPbkdf2_(plainPassword, iterationsOpt) {
  const secCfg = ODOMS_CONFIG.AUTH_SECURITY || {};
  const prefix = String(secCfg.PBKDF2_PREFIX || "pbkdf2_sha512");
  const iters = Math.max(1, Math.round(Number(iterationsOpt) || Number(secCfg.PBKDF2_ITERATIONS || 10000)));
  const saltBytes = Math.max(8, Math.round(Number(secCfg.PBKDF2_SALT_BYTES || 16)));
  const keyBytes = Math.max(32, Math.round(Number(secCfg.PBKDF2_KEY_BYTES || 64)));
  const saltHex = generateRandomHexToken_(saltBytes);
  const hashHex = pbkdf2HmacSha512Hex_(String(plainPassword || ""), saltHex, iters, keyBytes);
  return prefix + "$" + iters + "$" + saltHex + "$" + hashHex;
}

/**
 * Xác minh mật khẩu đầu vào đối chiếu cả định dạng mới PBKDF2-HMAC-SHA-512 lẫn SHA-256 cũ, đồng thời báo cờ cần nâng cấp ngầm.
 * @param {*} plainUsername - Tham số đầu vào `plainUsername`.
 * @param {*} plainPassword - Tham số đầu vào `plainPassword`.
 * @param {*} legacyAuthHashOpt - Tham số đầu vào `legacyAuthHashOpt`.
 * @param {*} storedAuthHash - Tham số đầu vào `storedAuthHash`.
 * @returns {Object}
 */
function verifyPasswordAgainstRecord_(plainUsername, plainPassword, legacyAuthHashOpt, storedAuthHash) {
  const secCfg = ODOMS_CONFIG.AUTH_SECURITY || {};
  const prefix = String(secCfg.PBKDF2_PREFIX || "pbkdf2_sha512");
  const stored = String(storedAuthHash || "").trim();
  if (!stored) {
    return { matched: false, needsUpgrade: false };
  }
  if (stored.indexOf(prefix + "$") === 0) {
    const parts = stored.split("$");
    if (parts.length !== 4) {
      return { matched: false, needsUpgrade: false };
    }
    const iters = Number(parts[1]);
    const saltHex = String(parts[2] || "").trim().toLowerCase();
    const expectedHex = String(parts[3] || "").trim().toLowerCase();
    const passStr = String(plainPassword === null || plainPassword === undefined ? "" : plainPassword);
    if (
      !passStr ||
      !isFinite(iters) ||
      iters < 1 ||
      iters > 1000000 ||
      saltHex.length < 16 ||
      saltHex.length % 2 !== 0 ||
      !/^[a-f0-9]+$/i.test(saltHex) ||
      expectedHex.length < 32 ||
      expectedHex.length % 2 !== 0 ||
      !/^[a-f0-9]+$/i.test(expectedHex)
    ) {
      return { matched: false, needsUpgrade: false };
    }
    const derivedHex = pbkdf2HmacSha512Hex_(passStr, saltHex, iters, expectedHex.length / 2);
    return {
      matched: timingSafeEqualStr_(derivedHex, expectedHex),
      needsUpgrade: false
    };
  }
  if (isLegacySha256Hex_(stored)) {
    const cleanUser = String(plainUsername || "").trim().toLowerCase();
    const cleanPass = String(plainPassword === null || plainPassword === undefined ? "" : plainPassword);
    let candidate = "";
    if (cleanUser && cleanPass) {
      candidate = sha256HexBackend_(cleanUser + ":" + cleanPass);
    } else if (legacyAuthHashOpt) {
      candidate = String(legacyAuthHashOpt).trim().toLowerCase();
    }
    const ok = Boolean(candidate && timingSafeEqualStr_(candidate, stored.toLowerCase()));
    return { matched: ok, needsUpgrade: ok };
  }
  return { matched: false, needsUpgrade: false };
}

/**
 * Đối chiếu định danh đăng nhập theo cả tên đăng nhập rõ (v49) lẫn mã băm SHA-256 cũ.
 * @param {*} u - Tham số đầu vào `u`.
 * @param {*} plainUsername - Tham số đầu vào `plainUsername`.
 * @param {*} legacyUserHashOpt - Tham số đầu vào `legacyUserHashOpt`.
 * @returns {boolean}
 */
function matchesUserLoginIdentifier_(u, plainUsername, legacyUserHashOpt) {
  if (!u) return false;
  const stored = String(u.userHash || "").trim().toLowerCase();
  if (!stored) return false;
  const cleanUser = String(plainUsername || "").trim().toLowerCase();
  const cleanHash =
    String(legacyUserHashOpt || "").trim().toLowerCase() || (cleanUser ? sha256HexBackend_(cleanUser) : "");
  if (isLegacySha256Hex_(stored)) {
    return Boolean(cleanHash && timingSafeEqualStr_(stored, cleanHash));
  }
  if (cleanUser && timingSafeEqualStr_(stored, cleanUser)) {
    return true;
  }
  if (cleanHash && timingSafeEqualStr_(sha256HexBackend_(stored), cleanHash)) {
    return true;
  }
  return false;
}

/**
 * Kiểm tra trùng lặp tên đăng nhập trong danh sách nhân sự khi tạo mới hoặc đổi tên đăng nhập.
 * @param {*} users - Tham số đầu vào `users`.
 * @param {*} candidateUsername - Tham số đầu vào `candidateUsername`.
 * @param {*} excludeUserId - Tham số đầu vào `excludeUserId`.
 * @param {*} candidateUserHashOpt - Tham số đầu vào `candidateUserHashOpt`.
 * @returns {boolean}
 */
function isDuplicateUsernameInList_(users, candidateUsername, excludeUserId, candidateUserHashOpt) {
  if (!Array.isArray(users)) return false;
  const cleanUser = String(candidateUsername || "").trim().toLowerCase();
  const cleanHash = String(candidateUserHashOpt || "").trim().toLowerCase();
  const exclId = String(excludeUserId || "").trim();
  if (!cleanUser && !cleanHash) return false;
  return users.some(function (u) {
    if (!u) return false;
    if (exclId && String(u.id || "").trim() === exclId) return false;
    return matchesUserLoginIdentifier_(u, cleanUser, cleanHash);
  });
}

/**
 * Sinh 2 ký tự viết tắt ảnh đại diện thống nhất với quy tắc trên trình duyệt.
 * @param {*} fullName - Tham số đầu vào `fullName`.
 * @returns {string}
 */
function generateAvatarInitialsBackend_(fullName) {
  const clean = String(fullName || "").trim();
  if (!clean) return "NS";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  const secondLast = parts[parts.length - 2].charAt(0) || "";
  const last = parts[parts.length - 1].charAt(0) || "";
  return (secondLast + last).toUpperCase();
}

/**
 * Ràng buộc thời gian chờ tự đăng xuất (idleTimeoutSec) trong khoảng hợp lệ 5–300 giây.
 * @param {*} val - Tham số đầu vào `val`.
 * @returns {number}
 */
function clampIdleTimeoutSec_(val) {
  const secCfg = ODOMS_CONFIG.AUTH_SECURITY || {};
  const defaultSec = Number(secCfg.DEFAULT_IDLE_TIMEOUT_SEC || 300);
  const minSec = Number(secCfg.MIN_IDLE_TIMEOUT_SEC || 5);
  const maxSec = Number(secCfg.MAX_IDLE_TIMEOUT_SEC || 300);
  if (val === undefined || val === null || val === "") {
    return defaultSec;
  }
  const num = Number(val);
  if (!isFinite(num)) {
    return defaultSec;
  }
  return Math.min(maxSec, Math.max(minSec, Math.round(num)));
}

/**
 * Xác định vai trò có phải cấp Quản trị hệ thống (toàn quyền phân cấp cao nhất) hay không.
 * @param {*} role - Tham số đầu vào `role`.
 * @returns {boolean}
 */
function isSystemAdminRole_(role) {
  return String(role || "").trim().toLowerCase() === "quản trị hệ thống";
}

/**
 * Đếm số lượng tài khoản Quản trị hệ thống đang hoạt động (ACTIVE) để thực thi chốt bảo vệ tối thiểu 2 Quản trị hệ thống.
 * @param {*} users - Tham số đầu vào `users`.
 * @returns {number}
 */
function countActiveVisibleSystemAdmins_(users) {
  if (!Array.isArray(users)) return 0;
  let count = 0;
  for (let i = 0; i < users.length; i++) {
    const u = users[i];
    if (!u || u.isHiddenBackup) continue;
    if (String(u.status || "").trim().toUpperCase() !== "ACTIVE") continue;
    if (isSystemAdminRole_(u.role)) count++;
  }
  return count;
}

/**
 * Sinh ma trận phân quyền chuẩn mặc định phía Backend tương ứng với từng vai trò nghiệp vụ.
 * @param {*} role - Tham số đầu vào `role`.
 * @param {*} isRoot - Tham số đầu vào `isRoot`.
 * @returns {Object}
 */
function getDefaultPermissionsForRoleBackend_(role, isRoot) {
  const defaultIdleSec = ODOMS_CONFIG.AUTH_SECURITY.DEFAULT_IDLE_TIMEOUT_SEC || 300;
  const r = String(role || "").trim();
  if (isSystemAdminRole_(r)) {
    return {
      dashboard: { view: true, act: true },
      inventory: { view: true, act: true },
      ingest: { view: true, act: true },
      qr_api: { view: true, act: true },
      shipping: { view: true, act: true },
      revenue_analytics: { view: true, act: true },
      reports: { view: true, act: true },
      staff: { view: true, act: true },
      logs: { view: true, act: true },
      settings: { view: true, theme: true, sandbox: true, sandboxLocked: false, sync: true, cloudUrl: true, channels: true },
      auth: { skipOtpVerify: true, idleTimeoutSec: defaultIdleSec }
    };
  }
  const isOpsLead = /^Chuyên viên Vận hành$/i.test(r);
  if (isOpsLead) {
    return {
      dashboard: { view: true, act: true },
      inventory: { view: true, act: true },
      ingest: { view: true, act: true },
      qr_api: { view: true, act: true },
      shipping: { view: true, act: true },
      revenue_analytics: { view: true, act: true },
      reports: { view: true, act: true },
      staff: { view: true, act: true },
      logs: { view: true, act: true },
      settings: { view: true, theme: true, sandbox: true, sandboxLocked: false, sync: true, cloudUrl: Boolean(isRoot), channels: true },
      auth: { skipOtpVerify: false, idleTimeoutSec: defaultIdleSec }
    };
  }
  if (isRoot) {
    return {
      dashboard: { view: true, act: true },
      inventory: { view: true, act: true },
      ingest: { view: true, act: true },
      qr_api: { view: true, act: true },
      shipping: { view: true, act: true },
      revenue_analytics: { view: true, act: true },
      reports: { view: true, act: true },
      staff: { view: true, act: true },
      logs: { view: true, act: true },
      settings: { view: true, theme: true, sandbox: true, sandboxLocked: false, sync: true, cloudUrl: true, channels: true },
      auth: { skipOtpVerify: false, idleTimeoutSec: defaultIdleSec }
    };
  }
  return {
    dashboard: { view: true, act: false },
    inventory: { view: true, act: r === "Quản lý kho" },
    ingest: { view: true, act: r === "Chuyên viên Điều phối" },
    qr_api: { view: true, act: r === "Nhân viên Vận đơn / Đóng gói" },
    shipping: { view: true, act: r === "Chuyên viên Giao nhận / Vận chuyển" },
    revenue_analytics: { view: true, act: r === "Chuyên viên Phân tích & Báo cáo" },
    reports: { view: true, act: r === "Chuyên viên Phân tích & Báo cáo" },
    staff: { view: false, act: false },
    logs: { view: false, act: false },
    settings: {
      view: true,
      theme: true,
      sandbox: true,
      sandboxLocked: false,
      sync: true,
      cloudUrl: false,
      channels: r === "Chuyên viên Điều phối"
    },
    auth: { skipOtpVerify: false, idleTimeoutSec: defaultIdleSec }
  };
}

/**
 * Khởi tạo cấu hình quyền Chỉ Xem & khóa Chế độ thử nghiệm cho tài khoản khách đăng nhập lần đầu bằng Google.
 * @param {*} guestNum - Tham số đầu vào `guestNum`.
 * @param {*} googleName - Tham số đầu vào `googleName`.
 * @returns {Object}
 */
function getGoogleGuestPermissionsBackend_(guestNum, googleName) {
  const defaultIdleSec = ODOMS_CONFIG.AUTH_SECURITY.DEFAULT_IDLE_TIMEOUT_SEC || 300;
  return {
    dashboard: { view: true, act: false },
    inventory: { view: true, act: false },
    ingest: { view: true, act: false },
    qr_api: { view: true, act: false },
    shipping: { view: true, act: false },
    revenue_analytics: { view: true, act: false },
    reports: { view: true, act: false },
    staff: { view: false, act: false },
    logs: { view: true, act: false },
    settings: {
      view: true,
      theme: true,
      sandbox: true,
      sandboxLocked: true,
      sync: false,
      cloudUrl: false,
      channels: false
    },
    auth: { skipOtpVerify: false, idleTimeoutSec: defaultIdleSec },
    guestMeta: {
      isGoogleGuest: true,
      googleGuestNumber: Number(guestNum) || 1,
      googleName: String(googleName || "").trim(),
      reviewStatus: "PENDING",
      firstLoginAt: formatNowVN(),
      reviewedAt: "",
      reviewedBy: ""
    }
  };
}

/**
 * Chuẩn hóa đầy đủ JSON phân quyền lưu trong cột PhanQuyenChiTiet của bảng NhanSu.
 * @param {*} raw - Tham số đầu vào `raw`.
 * @param {*} role - Tham số đầu vào `role`.
 * @param {*} isRoot - Tham số đầu vào `isRoot`.
 * @param {*} isHiddenBackup - Tham số đầu vào `isHiddenBackup`.
 * @returns {Object}
 */
function normalizePermissionsBackend_(raw, role, isRoot, isHiddenBackup) {
  let parsed = raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed && trimmed.charAt(0) === "{") {
      try {
        parsed = JSON.parse(trimmed);
      } catch (e) {
        parsed = null;
      }
    } else {
      parsed = null;
    }
  }
  const effectiveRoot = Boolean(isHiddenBackup || isSystemAdminRole_(role) || isRoot);
  const defaults = getDefaultPermissionsForRoleBackend_(role, effectiveRoot);
  if (!parsed || typeof parsed !== "object") {
    return defaults;
  }
  const mods = ["dashboard", "inventory", "ingest", "qr_api", "shipping", "revenue_analytics", "reports", "staff", "logs"];
  const out = {};
  mods.forEach(function (k) {
    const src = parsed[k];
    const def = defaults[k];
    if (src && typeof src === "object") {
      const act = Boolean(src.act);
      const view = act || Boolean(src.view);
      out[k] = { view: view, act: act };
    } else {
      out[k] = { view: Boolean(def.view), act: Boolean(def.act) };
    }
  });
  const sSrc = parsed.settings && typeof parsed.settings === "object" ? parsed.settings : {};
  const sDef = defaults.settings || {};
  out.settings = {
    view: sSrc.view !== undefined ? sSrc.view !== false : sDef.view !== false,
    theme: sSrc.theme !== undefined ? sSrc.theme !== false : sDef.theme !== false,
    sandbox: sSrc.sandbox !== undefined ? sSrc.sandbox !== false : sDef.sandbox !== false,
    sandboxLocked: sSrc.sandboxLocked !== undefined ? Boolean(sSrc.sandboxLocked) : Boolean(sDef.sandboxLocked),
    sync: sSrc.sync !== undefined ? sSrc.sync !== false : sDef.sync !== false,
    cloudUrl: sSrc.cloudUrl !== undefined ? Boolean(sSrc.cloudUrl) : Boolean(sDef.cloudUrl),
    channels: sSrc.channels !== undefined ? Boolean(sSrc.channels) : Boolean(sDef.channels)
  };
  const aSrc = parsed.auth && typeof parsed.auth === "object" ? parsed.auth : {};
  const aDef = defaults.auth || {};
  out.auth = {
    skipOtpVerify: aSrc.skipOtpVerify !== undefined ? Boolean(aSrc.skipOtpVerify) : Boolean(aDef.skipOtpVerify),
    idleTimeoutSec: clampIdleTimeoutSec_(aSrc.idleTimeoutSec !== undefined ? aSrc.idleTimeoutSec : aDef.idleTimeoutSec)
  };
  if (parsed.guestMeta && typeof parsed.guestMeta === "object") {
    const rawRevStatus = String(parsed.guestMeta.reviewStatus || "PENDING").trim().toUpperCase();
    const normRevStatus = rawRevStatus === "APPROVED" ? "APPROVED" : rawRevStatus === "REJECTED" ? "REJECTED" : "PENDING";
    out.guestMeta = {
      isGoogleGuest: Boolean(parsed.guestMeta.isGoogleGuest),
      googleGuestNumber: Number(parsed.guestMeta.googleGuestNumber || 0),
      googleName: String(parsed.guestMeta.googleName || "").trim(),
      reviewStatus: normRevStatus,
      firstLoginAt: String(parsed.guestMeta.firstLoginAt || "").trim(),
      reviewedAt: String(parsed.guestMeta.reviewedAt || "").trim(),
      reviewedBy: String(parsed.guestMeta.reviewedBy || "").trim()
    };
  }
  return out;
}

/**
 * Trả về danh sách tài khoản khởi tạo chuẩn của hệ thống (6 nhân sự vận hành USR-001–USR-006 và Quản trị hệ thống USR-010).
 * @returns {Array<Object>}
 */
function getDefaultSeedUsersBackend_() {
  const ownerEmail = getEffectiveOwnerEmail_();
  const defs = [
    {
      id: "USR-001",
      userHash: "0492f0c71ba2264371dc5b188789813b0a1f2f36eb026e6947d418c95c4573a4",
      authHash: "e19bd4081e0f7735eea31a6d88f1b3f01c56923d2e1671cbacc09b9da6ebed55",
      fullName: "Đỗ Thị Thuỳ Dung",
      avatar: "TD",
      role: "Chuyên viên Vận hành",
      department: "Phòng Vận hành Đa kênh",
      shift: "Ca Hành chính (08:00 - 17:00)",
      isRoot: false,
      isHiddenBackup: false,
      verifyChannel: ownerEmail,
      createdAt: "2026-10-01 08:00:00"
    },
    {
      id: "USR-002",
      userHash: "7965bf2c608a4ba883801fe6316e72acdbb047f09664d9bc293ea036a534b051",
      authHash: "d03bb4295b44d53132d3b07755b6f9f683b357c6fdbaaaaa34c501fe6b507623",
      fullName: "Nguyễn Thị Quỳnh Giao",
      avatar: "QG",
      role: "Chuyên viên Điều phối",
      department: "Phòng Điều phối Đơn hàng",
      shift: "Ca Sáng (07:30 - 16:30)",
      isRoot: false,
      isHiddenBackup: false,
      verifyChannel: "",
      createdAt: "2026-10-10 08:30:00"
    },
    {
      id: "USR-003",
      userHash: "c53bfe0af354ce883d513caeca62b02321f42ac431400f1d1b89acac4d3b2c73",
      authHash: "beaba5cb49807979eb4d5141c61cc16c9a3688ba62946b39ce5812b5f528277f",
      fullName: "Nguyễn Thị Thúy Ngân",
      avatar: "TN",
      role: "Quản lý kho",
      department: "Bộ phận Kho Vận",
      shift: "Ca Chiều (13:00 - 21:00)",
      isRoot: false,
      isHiddenBackup: false,
      verifyChannel: "",
      createdAt: "2026-10-12 13:00:00"
    },
    {
      id: "USR-004",
      userHash: "ee96e48ac867ab59efb688ad1eaef6ef54d06bc565785570164bd9bbb03d67e3",
      authHash: "c130922102ea5a82e950b2fbf683f74720ca0b64f30381c5a5fea1c501a06043",
      fullName: "Phan An Min",
      avatar: "AM",
      role: "Nhân viên Vận đơn / Đóng gói",
      department: "Bộ phận Đóng gói & Vận đơn",
      shift: "Ca Sáng (07:30 - 16:30)",
      isRoot: false,
      isHiddenBackup: false,
      verifyChannel: "",
      createdAt: "2026-10-14 08:00:00"
    },
    {
      id: "USR-005",
      userHash: "326f14688570bd20bb63fdfc91bc97e8d56377f094d8669d80c9422990e89e89",
      authHash: "8d9af4355073cd46327047db31ce3f78176b05fc0ea98864b3cb7fdff1864729",
      fullName: "Nguyễn Thái Bình Minh",
      avatar: "BM",
      role: "Chuyên viên Giao nhận / Vận chuyển",
      department: "Bộ phận Điều phối Giao nhận",
      shift: "Ca Chiều (13:00 - 21:00)",
      isRoot: false,
      isHiddenBackup: false,
      verifyChannel: "",
      createdAt: "2026-10-15 13:00:00"
    },
    {
      id: "USR-006",
      userHash: "3a8cdb760876b5f35b2f99172f001b82db21a2d9b3ae9dbc0d03a8190fca203e",
      authHash: "dbaa9ae86ff2cc1c0133434f1bea1b24173ddb116e62290feef4f30f861243ab",
      fullName: "Nguyễn Việt Hà",
      avatar: "VH",
      role: "Chuyên viên Phân tích & Báo cáo",
      department: "Phòng Phân tích Kinh doanh",
      shift: "Ca Hành chính (08:00 - 17:00)",
      isRoot: false,
      isHiddenBackup: false,
      verifyChannel: "",
      createdAt: "2026-10-16 08:00:00"
    },
    {
      id: "USR-010",
      userHash: "8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918",
      authHash: "bf6b5bdb74c79ece9fc0ad0ac9fb0359f9555d4f35a83b2e6ec69ae99e09603d",
      fullName: "Admin",
      avatar: "AD",
      role: "Quản trị hệ thống",
      department: "Phòng Vận hành Đa kênh",
      shift: "Ca Hành chính (08:00 - 17:00)",
      isRoot: true,
      isHiddenBackup: false,
      verifyChannel: "",
      createdAt: "2026-10-01 07:30:00"
    },
    {
      id: ODOMS_CONFIG.AUTH_SECURITY.HIDDEN_BACKUP_ID,
      userHash: "c2a4d54155fbcd0d78a7e658e180d4debbc46b1921b638603174ba21dd15f043",
      authHash: "f29f759b2684cb66bbd256b9892a83cf9b8e06167018601e529851c0c6aea690",
      fullName: ODOMS_CONFIG.AUTH_SECURITY.HIDDEN_BACKUP_DISPLAY_NAME,
      avatar: ODOMS_CONFIG.AUTH_SECURITY.HIDDEN_BACKUP_AVATAR,
      role: "Quản trị hệ thống",
      department: "Phòng Vận hành Đa kênh",
      shift: "Toàn thời gian (Cứu hộ hệ thống)",
      isRoot: true,
      isHiddenBackup: true,
      verifyChannel: ownerEmail,
      createdAt: "2026-10-05 09:15:00"
    }
  ];

  return defs.map(function (d) {
    const syncedRoot = Boolean(d.isHiddenBackup || isSystemAdminRole_(d.role));
    return {
      id: d.id,
      userHash: d.userHash,
      authHash: d.authHash,
      fullName: d.fullName,
      avatar: d.avatar,
      role: d.role,
      department: d.department,
      shift: d.shift,
      status: "ACTIVE",
      isRoot: syncedRoot,
      isHiddenBackup: d.isHiddenBackup,
      verifyChannel: d.verifyChannel,
      permissions: getDefaultPermissionsForRoleBackend_(d.role, Boolean(syncedRoot || d.id === "USR-001")),
      trustedDevices: [],
      tempUsername: ODOMS_CONFIG.AUTH_SECURITY.TEMP_ENCRYPTED_LABEL,
      tempPassword: ODOMS_CONFIG.AUTH_SECURITY.TEMP_ENCRYPTED_LABEL,
      suspendUntil: "",
      suspendReason: "",
      createdAt: d.createdAt
    };
  });
}

/**
 * Phân tích chuỗi JSON cột ThietBiTinCay thành mảng thiết bị đã xác thực.
 * @param {*} raw - Tham số đầu vào `raw`.
 * @returns {Array<Object>}
 */
function parseTrustedDevicesJson_(raw) {
  if (Array.isArray(raw)) return raw;
  const str = String(raw || "").trim();
  if (!str || str.charAt(0) !== "[") return [];
  try {
    const arr = JSON.parse(str);
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

/**
 * Chuyển đổi 1 dòng dữ liệu bảng NhanSu (19 cột) thành đối tượng tài khoản nội bộ hoàn chỉnh.
 * @param {*} u - Tham số đầu vào `u`.
 * @returns {Object}
 */
function parseUserSheetRowBackend_(u) {
  const isHiddenRaw = pickVal(u, ["TaiKhoanDuPhongAn", "isHiddenBackup"], false);
  const isHiddenBackup = isHiddenRaw === true || String(isHiddenRaw).toLowerCase() === "true";
  const idStr = String(pickVal(u, ["MaNhanSu", "id"], "")).trim();
  const roleStr = String(pickVal(u, ["VaiTro", "role"], "Chuyên viên Điều phối")).trim();
  const isRoot = Boolean(isHiddenBackup || isSystemAdminRole_(roleStr));
  let userHash = String(pickVal(u, ["MaBamTaiKhoan", "userHash"], "")).trim().toLowerCase();
  let authHash = String(pickVal(u, ["MaBamDangNhap", "authHash"], "")).trim().toLowerCase();
  const legacyUser = String(pickVal(u, ["TenDangNhap", "username"], "")).trim().toLowerCase();
  const legacyPass = String(pickVal(u, ["MatKhau", "password"], "")).trim();
  if (!userHash && legacyUser) userHash = sha256HexBackend_(legacyUser);
  if (!authHash && legacyUser && legacyPass) authHash = sha256HexBackend_(legacyUser + ":" + legacyPass);

  return {
    id: idStr,
    userHash: userHash,
    authHash: authHash,
    fullName: isHiddenBackup
      ? ODOMS_CONFIG.AUTH_SECURITY.HIDDEN_BACKUP_DISPLAY_NAME
      : String(pickVal(u, ["HoVaTen", "fullName"], "")).trim(),
    avatar: isHiddenBackup
      ? ODOMS_CONFIG.AUTH_SECURITY.HIDDEN_BACKUP_AVATAR
      : String(pickVal(u, ["KyHieuAvatar", "avatar"], "NS")).trim(),
    role: roleStr,
    department: String(pickVal(u, ["PhongBan", "department"], "Phòng Vận hành Đa kênh")).trim(),
    shift: String(pickVal(u, ["CaLamViec", "shift"], "Ca Hành chính (08:00 - 17:00)")).trim(),
    status: String(pickVal(u, ["TrangThaiTaiKhoan", "status"], "ACTIVE")).trim().toUpperCase(),
    isRoot: isRoot,
    isHiddenBackup: isHiddenBackup,
    verifyChannel: String(pickVal(u, ["DiaChiNhanMa", "verifyChannel"], "")).trim(),
    permissions: normalizePermissionsBackend_(pickVal(u, ["PhanQuyenChiTiet", "permissions"], ""), roleStr, isRoot, isHiddenBackup),
    trustedDevices: parseTrustedDevicesJson_(pickVal(u, ["ThietBiTinCay", "trustedDevices"], "")),
    tempUsername: String(pickVal(u, ["TenDangNhapTam", "tempUsername"], "")).trim(),
    tempPassword: String(pickVal(u, ["MatKhauTam", "tempPassword"], "")).trim(),
    suspendUntil: String(pickVal(u, ["TamNgungDen", "suspendUntil"], "")).trim(),
    suspendReason: String(pickVal(u, ["LyDoTamNgung", "suspendReason"], "")).trim(),
    createdAt: String(pickVal(u, ["ThoiGianCapNhat", "createdAt"], "")).trim()
  };
}

/**
 * Lọc sạch toàn bộ trường nhạy cảm (authHash, salt, thiết bị tin cậy chi tiết, kênh nhận mã nguyên văn) trước khi trả về trình duyệt.
 * @param {*} u - Tham số đầu vào `u`.
 * @returns {Object}
 */
function sanitizeUserProfileForClient_(u) {
  const secCfg = ODOMS_CONFIG.AUTH_SECURITY || {};
  const pbkdf2Prefix = String(secCfg.PBKDF2_PREFIX || "pbkdf2_sha512") + "$";
  const rawChannel = String(u.verifyChannel || "").trim();
  const activeDevices = pruneExpiredTrustedDevices_(u.trustedDevices);
  const isHiddenFlag = Boolean(u.isHiddenBackup);
  const isRootFlag = Boolean(isHiddenFlag || isSystemAdminRole_(u.role));
  const rawUserCol = String(u.userHash || "").trim().toLowerCase();
  const rawAuthCol = String(u.authHash || "").trim();
  const hasAuth = Boolean(rawAuthCol);
  const userColIsLegacyHash = isLegacySha256Hex_(rawUserCol);

  let passwordScheme = "GOOGLE_ONLY";
  if (rawAuthCol.indexOf(pbkdf2Prefix) === 0) {
    passwordScheme = "PBKDF2_SHA512";
  } else if (isLegacySha256Hex_(rawAuthCol)) {
    passwordScheme = "LEGACY_SHA256";
  }

  let clientUsername = "";
  let usernameLegacyHashed = false;
  if (!isHiddenFlag && rawUserCol) {
    if (userColIsLegacyHash) {
      usernameLegacyHashed = hasAuth;
    } else {
      clientUsername = rawUserCol;
    }
  }

  return {
    id: u.id,
    username: clientUsername,
    usernameLegacyHashed: usernameLegacyHashed,
    passwordScheme: passwordScheme,
    fullName: isHiddenFlag ? ODOMS_CONFIG.AUTH_SECURITY.HIDDEN_BACKUP_DISPLAY_NAME : u.fullName,
    avatar: isHiddenFlag ? ODOMS_CONFIG.AUTH_SECURITY.HIDDEN_BACKUP_AVATAR : u.avatar,
    role: u.role,
    department: u.department,
    shift: u.shift,
    status: u.status,
    isRoot: isRootFlag,
    isHiddenBackup: isHiddenFlag,
    verifyChannelMasked: rawChannel ? maskVerifyChannel_(rawChannel) : "",
    trustedDeviceCount: activeDevices.length,
    permissions: normalizePermissionsBackend_(u.permissions, u.role, isRootFlag, isHiddenFlag),
    suspendUntil: String(u.suspendUntil || ""),
    suspendReason: String(u.suspendReason || ""),
    createdAt: String(u.createdAt || "")
  };
}

/**
 * Nhận diện và loại trừ bản ghi cũ không còn thuộc phạm vi dữ liệu chuẩn khi nâng cấp bảng NhanSu/NhatKy.
 * @param {*} usernameStr - Tham số đầu vào `usernameStr`.
 * @param {*} fullNameStr - Tham số đầu vào `fullNameStr`.
 * @param {*} actionStr - Tham số đầu vào `actionStr`.
 * @returns {boolean}
 */
function isLegacyExcludedEntry_(usernameStr, fullNameStr, actionStr) {
  const secCfg = ODOMS_CONFIG.AUTH_SECURITY;
  const uHashTarget = secCfg.LEGACY_EXCLUDED_USER_HASH;
  const nHashTarget = secCfg.LEGACY_EXCLUDED_NAME_HASH;
  const u = String(usernameStr || "").trim().toLowerCase();
  const n = String(fullNameStr || "").trim().toLowerCase();
  const a = String(actionStr || "").trim().toLowerCase();

  if (u && sha256HexBackend_(u) === uHashTarget) return true;
  if (n && sha256HexBackend_(n) === nHashTarget) return true;

  const combined = [n, a].filter(Boolean).join(" ");
  if (combined) {
    const words = combined.split(/\s+/).filter(Boolean);
    for (let i = 0; i < words.length; i++) {
      if (sha256HexBackend_(words[i]) === uHashTarget) return true;
      if (i + 3 < words.length) {
        const phrase4 = words[i] + " " + words[i + 1] + " " + words[i + 2] + " " + words[i + 3];
        if (sha256HexBackend_(phrase4) === nHashTarget) return true;
      }
    }
  }
  return false;
}

/**
 * Kiểm tra định danh tác nhân kỹ thuật nội bộ phục vụ chuẩn hóa ghi vết nhật ký.
 * @param {*} rawActor - Tham số đầu vào `rawActor`.
 * @returns {boolean}
 */
function isHiddenBackupActorId_(rawActor) {
  const s = String(rawActor || "").trim();
  if (!s) return false;
  const upper = s.toUpperCase();
  const secCfg = ODOMS_CONFIG.AUTH_SECURITY;
  if (upper === secCfg.HIDDEN_BACKUP_ID || upper === secCfg.HIDDEN_BACKUP_LOG_USERNAME) {
    return true;
  }
  return sha256HexBackend_(s.toLowerCase()) === secCfg.HIDDEN_BACKUP_USER_HASH;
}

/**
 * Mở SpreadsheetApp theo cơ chế lười (lazy-loading) để các tác vụ thuần CacheService không tốn thời gian mở bảng tính.
 * @param {*} existingSs - Tham số đầu vào `existingSs`.
 * @returns {GoogleAppsScript.Spreadsheet.Spreadsheet}
 */
function getSpreadsheetLazy_(existingSs) {
  if (existingSs) return existingSs;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const userSheet = ss ? ss.getSheetByName(ODOMS_CONFIG.SHEETS.USERS) : null;
  if (!userSheet) {
    return ensureSheetsInitialized();
  }
  return ss;
}

/**
 * Truy cập nhanh Spreadsheet hiện hành của Google Apps Script.
 * @returns {GoogleAppsScript.Spreadsheet.Spreadsheet}
 */
function getSpreadsheetFast_() {
  return getSpreadsheetLazy_(null);
}

/**
 * Xóa bộ đệm danh sách nhân sự (ODOMS_NHANSU_CACHE_V1) trên CacheService ngay sau khi bảng NhanSu thay đổi.
 * @returns {void}
 */
function invalidateUsersCache_() {
  const cache = getScriptCacheSafe_();
  if (!cache) return;
  try {
    cache.remove(ODOMS_CONFIG.AUTH_SECURITY.USERS_CACHE_KEY);
  } catch (e) {}
}

/**
 * Đếm số tài khoản khách đăng nhập qua Google đang ở trạng thái chờ phê duyệt (PENDING).
 * @param {*} usersList - Tham số đầu vào `usersList`.
 * @returns {number}
 */
function countPendingGoogleGuests_(usersList) {
  if (!Array.isArray(usersList)) return 0;
  let count = 0;
  for (let i = 0; i < usersList.length; i++) {
    const u = usersList[i];
    if (!u || u.isHiddenBackup) continue;
    if (String(u.status || "").trim().toUpperCase() !== "ACTIVE") continue;
    const gm = u.permissions && u.permissions.guestMeta;
    if (gm && gm.isGoogleGuest && String(gm.reviewStatus || "").trim().toUpperCase() === "PENDING") {
      count++;
    }
  }
  return count;
}

/**
 * Tăng chỉ số phiên bản dữ liệu (ODOMS_DATA_VERSION_V1) trên CacheService giúp các trình duyệt nhận biết thay đổi qua HEARTBEAT.
 * @param {*} pendingGuestsCountOpt - Tham số đầu vào `pendingGuestsCountOpt`.
 * @returns {string}
 */
function bumpDataVersionCache_(pendingGuestsCountOpt) {
  const cache = getScriptCacheSafe_();
  const secCfg = ODOMS_CONFIG.AUTH_SECURITY;
  const ttlSec = secCfg.DATA_VERSION_TTL_SEC || 21600;
  const nowNum = Date.now();
  let nextVer = String(nowNum);
  if (cache) {
    try {
      const prevRaw = cache.get(secCfg.DATA_VERSION_CACHE_KEY);
      const prevNum = Number(prevRaw || 0);
      if (isFinite(prevNum) && prevNum >= nowNum) {
        nextVer = String(prevNum + 1);
      }
      cache.put(secCfg.DATA_VERSION_CACHE_KEY, nextVer, ttlSec);
      if (
        pendingGuestsCountOpt !== undefined &&
        pendingGuestsCountOpt !== null &&
        isFinite(Number(pendingGuestsCountOpt))
      ) {
        cache.put(
          secCfg.PENDING_GUESTS_CACHE_KEY,
          String(Math.max(0, Math.round(Number(pendingGuestsCountOpt)))),
          ttlSec
        );
      }
    } catch (e) {}
  }
  return nextVer;
}

/**
 * Đánh dấu trạng thái đang truy cập trực tuyến của nhân sự trên CacheService (PRESENCE_*, TTL 40 giây, không mở SpreadsheetApp).
 * @param {*} userObj - Tham số đầu vào `userObj`.
 * @returns {void}
 */
function markUserPresenceOnline_(userObj) {
  if (!userObj || !userObj.id || userObj.isHiddenBackup) return false;
  const cache = getScriptCacheSafe_();
  if (!cache) return false;
  const secCfg = ODOMS_CONFIG.AUTH_SECURITY || {};
  const prefix = String(secCfg.PRESENCE_CACHE_PREFIX || "PRESENCE_");
  const ttlSec = Math.max(15, Number(secCfg.PRESENCE_TTL_SEC || 40));
  try {
    cache.put(prefix + String(userObj.id).trim(), String(Date.now()), ttlSec);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Xóa ngay cờ hiện diện trực tuyến của nhân sự trên CacheService khi đăng xuất hoặc bị khóa/từ chối.
 * @param {*} userId - Tham số đầu vào `userId`.
 * @returns {void}
 */
function clearUserPresence_(userId) {
  const cleanId = String(userId || "").trim();
  if (!cleanId) return false;
  const cache = getScriptCacheSafe_();
  if (!cache) return false;
  const secCfg = ODOMS_CONFIG.AUTH_SECURITY || {};
  const prefix = String(secCfg.PRESENCE_CACHE_PREFIX || "PRESENCE_");
  try {
    cache.remove(prefix + cleanId);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Tổng hợp danh sách mã nhân sự đang truy cập trực tuyến từ CacheService cho giao diện Nhân sự.
 * @param {*} cache - Tham số đầu vào `cache`.
 * @returns {Array<string>}
 */
function getOnlineVisibleUserIdsFromCache_(cache) {
  const activeCache = cache || getScriptCacheSafe_();
  if (!activeCache) return [];
  const secCfg = ODOMS_CONFIG.AUTH_SECURITY || {};
  const prefix = String(secCfg.PRESENCE_CACHE_PREFIX || "PRESENCE_");
  let cachedUsers = [];
  try {
    const rawUsers = activeCache.get(secCfg.USERS_CACHE_KEY);
    if (rawUsers) {
      const parsed = JSON.parse(rawUsers);
      if (Array.isArray(parsed)) cachedUsers = parsed;
    }
  } catch (e) {}
  if (!cachedUsers.length) return [];

  const activeIds = [];
  const keys = [];
  for (let i = 0; i < cachedUsers.length; i++) {
    const u = cachedUsers[i];
    if (!u || !u.id || u.isHiddenBackup) continue;
    if (String(u.status || "").trim().toUpperCase() !== "ACTIVE") continue;
    const uid = String(u.id).trim();
    if (!uid) continue;
    activeIds.push(uid);
    keys.push(prefix + uid);
  }
  if (!keys.length) return [];

  let valuesMap = null;
  try {
    if (typeof activeCache.getAll === "function") {
      valuesMap = activeCache.getAll(keys) || {};
    }
  } catch (e) {
    valuesMap = null;
  }

  const onlineIds = [];
  for (let i = 0; i < activeIds.length; i++) {
    const uid = activeIds[i];
    const k = keys[i];
    let val = null;
    if (valuesMap && typeof valuesMap === "object") {
      val = valuesMap[k];
    } else {
      try {
        val = activeCache.get(k);
      } catch (e) {}
    }
    if (val !== null && val !== undefined && String(val).trim() !== "") {
      onlineIds.push(uid);
    }
  }
  return onlineIds;
}

/**
 * Chuẩn hóa chuỗi thời hạn tạm khóa tài khoản về định dạng thống nhất DD/MM/YYYY HH:mm hoặc Cho đến khi mở lại.
 * @param {*} rawStr - Tham số đầu vào `rawStr`.
 * @returns {string}
 */
function normalizeSuspendUntilInput_(rawStr) {
  const s = String(rawStr || "").trim();
  if (!s || /^Cho đến khi mở lại$/i.test(s)) {
    return "Cho đến khi mở lại";
  }
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s*(?:lúc\s+)?(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/i);
  if (!m) return s;
  const dd = String(Number(m[1])).padStart(2, "0");
  const mm = String(Number(m[2])).padStart(2, "0");
  const yyyy = String(m[3]);
  if (m[4] !== undefined && m[5] !== undefined) {
    const hh = String(Number(m[4])).padStart(2, "0");
    const min = String(Number(m[5])).padStart(2, "0");
    return dd + "/" + mm + "/" + yyyy + " " + hh + ":" + min;
  }
  return dd + "/" + mm + "/" + yyyy;
}

/**
 * Phân tích mốc thời hạn tạm khóa sang timestamp millisecond để so sánh hết hạn.
 * @param {*} suspendUntilStr - Tham số đầu vào `suspendUntilStr`.
 * @returns {number|null}
 */
function parseSuspendUntilMs_(suspendUntilStr) {
  const raw = String(suspendUntilStr || "").trim();
  if (!raw) return null;
  if (/^(Cho đến khi mở lại|Từ chối duyệt khách)$/i.test(raw)) return null;
  const m = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s*(?:lúc\s+)?(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/i);
  if (!m) return null;
  const dd = Number(m[1]);
  const mm = Number(m[2]);
  const yyyy = Number(m[3]);
  const hasTime = m[4] !== undefined && m[5] !== undefined;
  const hh = hasTime ? Number(m[4]) : 23;
  const min = hasTime ? Number(m[5]) : 59;
  const sec = hasTime ? (m[6] !== undefined ? Number(m[6]) : 0) : 59;
  if (
    !isFinite(dd) ||
    !isFinite(mm) ||
    !isFinite(yyyy) ||
    dd < 1 ||
    dd > 31 ||
    mm < 1 ||
    mm > 12 ||
    yyyy < 2000 ||
    yyyy > 2100 ||
    hh < 0 ||
    hh > 23 ||
    min < 0 ||
    min > 59 ||
    sec < 0 ||
    sec > 59
  ) {
    return null;
  }
  const dt = new Date(yyyy, mm - 1, dd, hh, min, sec, 0);
  if (dt.getFullYear() !== yyyy || dt.getMonth() !== mm - 1 || dt.getDate() !== dd) {
    return null;
  }
  return dt.getTime();
}

/**
 * Kiểm tra tài khoản đang tạm khóa có thời hạn đã đến mốc tự động mở khóa lại hay chưa.
 * @param {*} userObj - Tham số đầu vào `userObj`.
 * @param {*} nowMsOpt - Tham số đầu vào `nowMsOpt`.
 * @returns {boolean}
 */
function isTemporarySuspensionExpired_(userObj, nowMsOpt) {
  if (!userObj) return false;
  if (String(userObj.status || "").trim().toUpperCase() !== "INACTIVE") return false;
  const gm = userObj.permissions && userObj.permissions.guestMeta;
  if (gm && String(gm.reviewStatus || "").trim().toUpperCase() === "REJECTED") {
    return false;
  }
  const untilMs = parseSuspendUntilMs_(userObj.suspendUntil);
  if (untilMs === null) return false;
  const nowMs = nowMsOpt !== undefined && nowMsOpt !== null && isFinite(Number(nowMsOpt)) ? Number(nowMsOpt) : Date.now();
  return untilMs <= nowMs;
}

/**
 * Tự động mở khóa tài khoản về trạng thái ACTIVE khi đã quá hạn tạm khóa và ghi nhận vào bảng NhatKy.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} userObj - Tham số đầu vào `userObj`.
 * @param {*} clientIpOpt - Tham số đầu vào `clientIpOpt`.
 * @returns {boolean}
 */
function autoUnlockExpiredSuspensionForUser_(ss, userObj, clientIpOpt) {
  if (!userObj || !userObj.id || !isTemporarySuspensionExpired_(userObj)) return false;
  const activeSs = getSpreadsheetLazy_(ss);
  userObj.status = "ACTIVE";
  userObj.suspendUntil = "";
  userObj.suspendReason = "";
  if (activeSs) {
    withShortSheetLock_(function () {
      const freshUsers = readAllInternalUsers_(activeSs);
      const target = freshUsers.find(function (u) {
        return u && u.id === userObj.id;
      });
      if (target) {
        target.status = "ACTIVE";
        target.suspendUntil = "";
        target.suspendReason = "";
        writeUsersSheet(activeSs, freshUsers);
      } else {
        invalidateUsersCache_();
      }
    });
    appendAuditLogRow_(activeSs, {
      username: "system",
      fullName: "Hệ thống",
      action: "Tự động mở khóa tài khoản do đã hết thời hạn tạm khóa: " + userObj.fullName + " (" + userObj.id + ")",
      ip: String(clientIpOpt || "Hệ thống ODOMS").trim() || "Hệ thống ODOMS",
      status: "SUCCESS",
      isHiddenBackup: false,
      isLoginEvent: false
    });
  }
  return true;
}

/**
 * Xử lý nhịp tim thời gian thực HEARTBEAT thuần CacheService (0ms mở Sheet), trả trạng thái phiên, dataVersion, idleTimeoutSec và danh sách trực tuyến.
 * @param {*} sessionToken - Tham số đầu vào `sessionToken`.
 * @returns {Object}
 */
function handleHeartbeatFast_(sessionToken) {
  const cleanTok = String(sessionToken || "").trim();
  const check = lookupValidSessionRecord_(null, cleanTok);
  if (!check.ok) {
    return {
      status: "SESSION_REVOKED",
      sessionValid: false,
      message: "Phiên làm việc đã kết thúc hoặc tài khoản bị từ chối quyền truy cập."
    };
  }
  const actor = check.actor;
  markUserPresenceOnline_(actor);
  const perms = normalizePermissionsBackend_(
    actor.permissions,
    actor.role,
    Boolean(actor.isRoot),
    Boolean(actor.isHiddenBackup)
  );
  const canManageStaff = Boolean(actor.isHiddenBackup || (perms && perms.staff && perms.staff.act));

  const cache = getScriptCacheSafe_();
  const secCfg = ODOMS_CONFIG.AUTH_SECURITY;
  const ttlSec = secCfg.DATA_VERSION_TTL_SEC || 21600;
  let dataVersion = "";
  let pendingGuestCount = canManageStaff ? null : 0;
  let liveIdleTimeoutSec = clampIdleTimeoutSec_(perms && perms.auth ? perms.auth.idleTimeoutSec : 300);
  let onlineUserIds = [];

  if (cache) {
    // Đọc trực tiếp idleTimeoutSec của đúng session.userId từ bộ đệm ODOMS_NHANSU_CACHE_V1 (0 mở SpreadsheetApp)
    try {
      const rawUsersCache = cache.get(secCfg.USERS_CACHE_KEY);
      if (rawUsersCache) {
        const cachedUsersList = JSON.parse(rawUsersCache);
        if (Array.isArray(cachedUsersList)) {
          const cachedSelf = cachedUsersList.find(function (u) {
            return u && u.id === actor.id;
          });
          if (cachedSelf && cachedSelf.permissions && cachedSelf.permissions.auth) {
            liveIdleTimeoutSec = clampIdleTimeoutSec_(cachedSelf.permissions.auth.idleTimeoutSec);
          }
        }
      }
    } catch (e) {}

    try {
      dataVersion = String(cache.get(secCfg.DATA_VERSION_CACHE_KEY) || "").trim();
      if (!dataVersion) {
        dataVersion = String(Date.now());
        cache.put(secCfg.DATA_VERSION_CACHE_KEY, dataVersion, ttlSec);
      }
      if (canManageStaff) {
        const rawPending = cache.get(secCfg.PENDING_GUESTS_CACHE_KEY);
        if (rawPending !== null && rawPending !== undefined && rawPending !== "") {
          const parsedPending = Number(rawPending);
          pendingGuestCount = isFinite(parsedPending) ? Math.max(0, Math.round(parsedPending)) : null;
        } else {
          pendingGuestCount = null;
        }
        onlineUserIds = getOnlineVisibleUserIdsFromCache_(cache);
        if (!actor.isHiddenBackup && actor.id && onlineUserIds.indexOf(actor.id) === -1) {
          onlineUserIds.push(actor.id);
        }
      }
    } catch (e) {
      if (!dataVersion) dataVersion = String(Date.now());
    }
  } else {
    dataVersion = String(Date.now());
  }

  return {
    status: "SUCCESS",
    sessionValid: true,
    dataVersion: dataVersion,
    pendingGuestCount: canManageStaff ? pendingGuestCount : 0,
    onlineUserIds: canManageStaff ? onlineUserIds : [],
    onlineCount: canManageStaff ? onlineUserIds.length : 0,
    idleTimeoutSec: liveIdleTimeoutSec,
    serverTime: formatNowVN()
  };
}

/**
 * Đọc danh sách đầy đủ tài khoản nội bộ từ trang tính NhanSu (tự kích hoạt autoEncrypt nếu có ô tạm).
 * @param {*} ss - Tham số đầu vào `ss`.
 * @returns {Array<Object>}
 */
function readAllInternalUsers_(ss) {
  const rows = readSheetObjects(ss, ODOMS_CONFIG.SHEETS.USERS);
  return rows.map(function (u) {
    return parseUserSheetRowBackend_(u);
  });
}

/**
 * Đọc danh sách tài khoản nội bộ ưu tiên từ CacheService (TTL 120s) trước khi truy cập SpreadsheetApp.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @returns {Array<Object>}
 */
function getCachedInternalUsers_(ss) {
  const cache = getScriptCacheSafe_();
  const secCfg = ODOMS_CONFIG.AUTH_SECURITY;
  if (cache) {
    try {
      const raw = cache.get(secCfg.USERS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {}
  }
  const activeSs = getSpreadsheetLazy_(ss);
  const users = readAllInternalUsers_(activeSs);
  if (cache && Array.isArray(users) && users.length > 0) {
    try {
      cache.put(secCfg.USERS_CACHE_KEY, JSON.stringify(users), secCfg.USERS_CACHE_TTL_SEC);
      cache.put(
        secCfg.PENDING_GUESTS_CACHE_KEY,
        String(countPendingGoogleGuests_(users)),
        secCfg.DATA_VERSION_TTL_SEC || 21600
      );
    } catch (e) {}
  }
  return users;
}

/**
 * Bọc thao tác ghi bảng tính trong khóa ngắn LockService.getScriptLock() chống xung đột ghi đồng thời.
 * @param {*} fn - Tham số đầu vào `fn`.
 * @returns {*}
 */
function withShortSheetLock_(fn) {
  const lock = LockService.getScriptLock();
  let hasLock = false;
  try {
    hasLock = lock.tryLock(10000);
  } catch (e) {}
  try {
    return fn();
  } finally {
    if (hasLock) {
      try {
        lock.releaseLock();
      } catch (e) {}
    }
  }
}

/**
 * Cập nhật cục bộ đúng ô ThietBiTinCay của 1 tài khoản trên bảng NhanSu mà không ghi lại toàn bảng.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} userId - Tham số đầu vào `userId`.
 * @param {*} activeDevices - Tham số đầu vào `activeDevices`.
 * @returns {boolean}
 */
function updateSingleUserTrustedDevicesCell_(ss, userId, activeDevices) {
  if (!userId) return false;
  const activeSs = getSpreadsheetLazy_(ss);
  if (!activeSs) return false;
  return withShortSheetLock_(function () {
    const sheet = activeSs.getSheetByName(ODOMS_CONFIG.SHEETS.USERS);
    if (!sheet || sheet.getLastRow() <= 1) return false;
    const headers = ODOMS_CONFIG.HEADERS.NhanSu;
    const idCol = headers.indexOf("MaNhanSu") + 1;
    const devCol = headers.indexOf("ThietBiTinCay") + 1;
    if (idCol <= 0 || devCol <= 0) return false;

    const lastRow = sheet.getLastRow();
    const idValues = sheet.getRange(2, idCol, lastRow - 1, 1).getValues();
    const targetIdStr = String(userId).trim();
    let matchedRowNum = -1;
    for (let i = 0; i < idValues.length; i++) {
      if (String(idValues[i][0] || "").trim() === targetIdStr) {
        matchedRowNum = i + 2;
        break;
      }
    }
    if (matchedRowNum === -1) return false;

    sheet.getRange(matchedRowNum, devCol).setValue(JSON.stringify(Array.isArray(activeDevices) ? activeDevices : []));
    invalidateUsersCache_();
    return true;
  });
}

/**
 * Cập nhật cục bộ các ô định danh và mật khẩu đã băm PBKDF2 của 1 tài khoản (phục vụ Lazy Migration).
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} userId - Tham số đầu vào `userId`.
 * @param {*} nextUserHash - Tham số đầu vào `nextUserHash`.
 * @param {*} nextAuthHash - Tham số đầu vào `nextAuthHash`.
 * @returns {boolean}
 */
function updateSingleUserAuthCells_(ss, userId, nextUserHash, nextAuthHash) {
  if (!userId) return false;
  const activeSs = getSpreadsheetLazy_(ss);
  if (!activeSs) return false;
  return withShortSheetLock_(function () {
    const sheet = activeSs.getSheetByName(ODOMS_CONFIG.SHEETS.USERS);
    if (!sheet || sheet.getLastRow() <= 1) return false;
    const headers = ODOMS_CONFIG.HEADERS.NhanSu;
    const idCol = headers.indexOf("MaNhanSu") + 1;
    const userCol = headers.indexOf("MaBamTaiKhoan") + 1;
    const authCol = headers.indexOf("MaBamDangNhap") + 1;
    if (idCol <= 0 || userCol <= 0 || authCol <= 0) return false;

    const lastRow = sheet.getLastRow();
    const idValues = sheet.getRange(2, idCol, lastRow - 1, 1).getValues();
    const targetIdStr = String(userId).trim();
    let matchedRowNum = -1;
    for (let i = 0; i < idValues.length; i++) {
      if (String(idValues[i][0] || "").trim() === targetIdStr) {
        matchedRowNum = i + 2;
        break;
      }
    }
    if (matchedRowNum === -1) return false;

    const userCell = sheet.getRange(matchedRowNum, userCol);
    try {
      userCell.setNumberFormat("@");
    } catch (fmtErr) {}
    userCell.setValue(String(nextUserHash || "").trim().toLowerCase());
    sheet.getRange(matchedRowNum, authCol).setValue(String(nextAuthHash || "").trim());

    invalidateUsersCache_();
    try {
      const freshUsers = readAllInternalUsers_(activeSs);
      const cache = getScriptCacheSafe_();
      if (cache && Array.isArray(freshUsers) && freshUsers.length > 0) {
        cache.put(
          ODOMS_CONFIG.AUTH_SECURITY.USERS_CACHE_KEY,
          JSON.stringify(freshUsers),
          ODOMS_CONFIG.AUTH_SECURITY.USERS_CACHE_TTL_SEC
        );
      }
    } catch (cacheErr) {}
    return true;
  });
}

/**
 * Quét hai cột TenDangNhapTam và MatKhauTam trên bảng NhanSu, tự động băm PBKDF2-HMAC-SHA-512 và xóa chữ rõ thành Đã mã hóa.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @returns {number}
 */
function autoEncryptTempCredentials_(ss) {
  const activeSs = getSpreadsheetLazy_(ss);
  if (!activeSs) return 0;
  const sheet = activeSs.getSheetByName(ODOMS_CONFIG.SHEETS.USERS);
  if (!sheet || sheet.getLastRow() <= 1) return 0;
  const expected = ODOMS_CONFIG.HEADERS.NhanSu;
  if (!hasExpectedHeaders(sheet, expected)) return 0;

  const users = readAllInternalUsers_(activeSs);
  let changedCount = 0;
  const encLabel = ODOMS_CONFIG.AUTH_SECURITY.TEMP_ENCRYPTED_LABEL;

  users.forEach(function (u, idx) {
    const tUser = String(u.tempUsername || "").trim().toLowerCase();
    const tPass = String(u.tempPassword || "").trim();
    const hasPlainUser = Boolean(tUser) && tUser !== encLabel.toLowerCase();
    const hasPlainPass = Boolean(tPass) && tPass !== encLabel;
    if (!hasPlainUser && !hasPlainPass) return;

    if (hasPlainUser) {
      if (u.isHiddenBackup) {
        u.userHash = sha256HexBackend_(tUser);
        u.tempUsername = encLabel;
      } else {
        u.userHash = tUser;
        u.tempUsername = "";
      }
    }
    if (hasPlainPass) {
      u.authHash = hashPasswordPbkdf2_(tPass);
      u.tempPassword = encLabel;
    }
    if (!u.id) {
      u.id = "USR-" + String(idx + 1).padStart(3, "0");
    }
    if (!u.avatar || u.avatar === "US") {
      u.avatar = generateAvatarInitialsBackend_(u.fullName);
    }
    if (!u.status) u.status = "ACTIVE";
    if (!u.createdAt) u.createdAt = formatNowVN();
    changedCount++;
  });

  if (changedCount > 0) {
    writeUsersSheet(activeSs, users);
    invalidateUsersCache_();
  }
  return changedCount;
}

/**
 * Hàm xử lý kích hoạt tự động mã hóa khi quản trị viên nhập tay mật khẩu tạm trực tiếp trên Google Sheets.
 * @param {*} e - Tham số đầu vào `e`.
 * @returns {void}
 */
function onEditAutoEncrypt_(e) {
  try {
    if (e && e.range && typeof e.range.getSheet === "function") {
      const sh = e.range.getSheet();
      if (sh && sh.getName() !== ODOMS_CONFIG.SHEETS.USERS) return;
    }
    invalidateUsersCache_();
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    autoEncryptTempCredentials_(ss);
    invalidateUsersCache_();
  } catch (err) {
    Logger.log("onEditAutoEncrypt_: " + err.toString());
  }
}

/**
 * Trigger đơn giản của Google Sheets tự động gọi onEditAutoEncrypt_ khi ô trên bảng NhanSu bị chỉnh sửa.
 * @param {*} e - Tham số đầu vào `e`.
 * @returns {void}
 */
function onEdit(e) {
  onEditAutoEncrypt_(e);
  try {
    const editedSheetName =
      e && e.range && typeof e.range.getSheet === "function" && e.range.getSheet()
        ? String(e.range.getSheet().getName() || "").trim()
        : "";
    if (editedSheetName === ODOMS_CONFIG.SHEETS.USERS) {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const freshUsers = readAllInternalUsers_(ss);
      const cache = getScriptCacheSafe_();
      if (cache && Array.isArray(freshUsers) && freshUsers.length > 0) {
        try {
          cache.put(
            ODOMS_CONFIG.AUTH_SECURITY.USERS_CACHE_KEY,
            JSON.stringify(freshUsers),
            ODOMS_CONFIG.AUTH_SECURITY.USERS_CACHE_TTL_SEC
          );
        } catch (cacheErr) {}
      }
      bumpDataVersionCache_(countPendingGoogleGuests_(freshUsers));
    } else {
      bumpDataVersionCache_();
    }
  } catch (err) {
    bumpDataVersionCache_();
  }
}

/**
 * Hàm nâng cấp bảo mật 1 lần chuẩn hóa bảng NhanSu 19 cột, giữ nguyên mật khẩu cũ của các tài khoản hiện có và chống tự khóa ngoài.
 * @returns {Object}
 */
function upgradeAuthSecurityV5() {
  const lock = LockService.getScriptLock();
  let hasLock = false;
  try {
    hasLock = lock.tryLock(ODOMS_CONFIG.LOCK_TIMEOUT_MS);
  } catch (e) {}

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    migrateLegacySheets(ss);
    migrateDatHangAddCarrierColumn(ss);

    const ownerEmail = getEffectiveOwnerEmail_();
    const oldUsersRaw = readSheetObjects(ss, ODOMS_CONFIG.SHEETS.USERS);
    const baseSeeds = getDefaultSeedUsersBackend_();
    const seedUserHashSet = {};
    const seedIdSet = {};
    baseSeeds.forEach(function (seedU) {
      seedUserHashSet[seedU.userHash] = true;
      seedIdSet[seedU.id] = true;
    });

    const oldAuthHashByUserHash = {};
    const extraUsers = [];
    const oldByUserHash = {};
    const oldById = {};
    const excludedUserHash = ODOMS_CONFIG.AUTH_SECURITY.LEGACY_EXCLUDED_USER_HASH;

    oldUsersRaw.forEach(function (r) {
      const legacyU = String(pickVal(r, ["TenDangNhap", "username"], "")).trim().toLowerCase();
      const legacyP = String(pickVal(r, ["MatKhau", "password"], "")).trim();
      const fullNameStr = String(pickVal(r, ["HoVaTen", "fullName"], "")).trim();
      const idStr = String(pickVal(r, ["MaNhanSu", "id"], "")).trim();
      if (isLegacyExcludedEntry_(legacyU, fullNameStr, "")) {
        return;
      }
      const legacyUHash = legacyU ? sha256HexBackend_(legacyU) : "";
      if (legacyU && legacyP) {
        oldAuthHashByUserHash[legacyUHash] = sha256HexBackend_(legacyU + ":" + legacyP);
      }
      if (legacyUHash && !seedUserHashSet[legacyUHash] && !(idStr && seedIdSet[idStr])) {
        const parsedExtra = parseUserSheetRowBackend_(r);
        if (!parsedExtra.id) parsedExtra.id = idStr || "USR-" + (11 + extraUsers.length);
        extraUsers.push(parsedExtra);
      } else if (!legacyU && idStr && !seedIdSet[idStr]) {
        extraUsers.push(parseUserSheetRowBackend_(r));
      }

      const p = parseUserSheetRowBackend_(r);
      const hasRawPerms = Boolean(String(pickVal(r, ["PhanQuyenChiTiet", "permissions"], "")).trim());
      if (p.userHash && p.userHash !== excludedUserHash) {
        oldByUserHash[p.userHash] = { profile: p, hasRawPerms: hasRawPerms };
      }
      if (p.id && p.userHash !== excludedUserHash) {
        oldById[p.id] = { profile: p, hasRawPerms: hasRawPerms };
      }
    });

    const upgradedUsers = baseSeeds.map(function (seedU) {
      const existingWrap = oldByUserHash[seedU.userHash] || oldById[seedU.id] || null;
      const existing = existingWrap ? existingWrap.profile : null;
      if (oldAuthHashByUserHash[seedU.userHash]) {
        seedU.authHash = oldAuthHashByUserHash[seedU.userHash];
      } else if (existing && existing.authHash && (existing.userHash === seedU.userHash || existing.id === seedU.id)) {
        if (existing.userHash) seedU.userHash = existing.userHash;
        seedU.authHash = existing.authHash;
      }
      if (existing) {
        if (existing.verifyChannel) seedU.verifyChannel = existing.verifyChannel;
        if (Array.isArray(existing.trustedDevices) && existing.trustedDevices.length > 0) {
          seedU.trustedDevices = existing.trustedDevices;
        }
        if (existingWrap.hasRawPerms && existing.permissions) {
          seedU.permissions = normalizePermissionsBackend_(
            existing.permissions,
            seedU.role,
            Boolean(seedU.isRoot),
            Boolean(seedU.isHiddenBackup)
          );
        }
        if (existing.status && !seedU.isRoot) seedU.status = existing.status;
      }
      // Chống tự khóa (lockout): tự điền email chủ sở hữu script nếu USR-001 hoặc USR-100 trống DiaChiNhanMa
      if ((seedU.id === "USR-001" || seedU.id === "USR-100") && !seedU.verifyChannel && ownerEmail) {
        seedU.verifyChannel = ownerEmail;
      }
      return seedU;
    }).concat(extraUsers);

    const userSheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.USERS) || ss.insertSheet(ODOMS_CONFIG.SHEETS.USERS);
    applySheetHeaderRow(userSheet, ODOMS_CONFIG.HEADERS.NhanSu);
    writeUsersSheet(ss, upgradedUsers);

    // Dọn sạch 1 lần toàn bộ lịch sử 40101 cũ & nâng cột DiaChiMang trên NhatKy
    const existingLogs = readSheetObjects(ss, ODOMS_CONFIG.SHEETS.LOGS).map(function (l) {
      return {
        id: String(pickVal(l, ["MaNhatKy", "id"], "")),
        time: String(pickVal(l, ["ThoiGianThucHien", "time"], "")),
        username: String(pickVal(l, ["TenDangNhap", "username"], "system")),
        fullName: String(pickVal(l, ["HoVaTen", "fullName"], "Hệ thống")),
        action: String(pickVal(l, ["NoiDungThaoTac", "action"], "")),
        ip: String(pickVal(l, ["DiaChiMang", "DiaChiIP", "ip"], "Sổ dữ liệu Google Sheets")),
        status: String(pickVal(l, ["KetQua", "status"], "SUCCESS"))
      };
    });
    const logSheet = ss.getSheetByName(ODOMS_CONFIG.SHEETS.LOGS) || ss.insertSheet(ODOMS_CONFIG.SHEETS.LOGS);
    applySheetHeaderRow(logSheet, ODOMS_CONFIG.HEADERS.NhatKy);
    const savedLogsCount = writeAuditLogsSheet(ss, existingLogs);

    return {
      status: "SUCCESS",
      action: "UPGRADE_AUTH_SECURITY_V5",
      usersCount: upgradedUsers.length,
      logsCount: savedLogsCount,
      ownerEmailInjected: Boolean(ownerEmail),
      message: "Đã nâng cấp bảo mật SHA-256 (19 cột NhanSu, 7 tài khoản chuẩn) và làm sạch trang tính NhatKy."
    };
  } finally {
    if (hasLock) {
      try {
        lock.releaseLock();
      } catch (e) {}
    }
  }
}

/**
 * Chèn 1 dòng nhật ký bảo mật/nghiệp vụ mới lên đầu bảng NhatKy (giữ giới hạn 100 dòng) kèm DiaChiMang.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} entry - Tham số đầu vào `entry`.
 * @returns {boolean}
 */
function appendAuditLogRow_(ss, entry) {
  if (!entry) return false;
  const isHidden = Boolean(entry.isHiddenBackup);
  const isLoginEvt = Boolean(entry.isLoginEvent);
  // Tuyệt đối không ghi sự kiện đăng nhập 40101 của USR-100 (tài khoản dự phòng ẩn) — kiểm tra trước khi mở Sheets
  if (isHidden && isLoginEvt) {
    return false;
  }
  const activeSs = getSpreadsheetLazy_(ss);
  if (!activeSs) return false;
  const sheet = activeSs.getSheetByName(ODOMS_CONFIG.SHEETS.LOGS);
  if (!sheet) return false;

  const newRowObj = {
    id: entry.id || "LOG-" + Date.now() + "-" + Math.floor(Math.random() * 100),
    time: entry.time || formatNowVN(),
    username: isHidden ? ODOMS_CONFIG.AUTH_SECURITY.HIDDEN_BACKUP_LOG_USERNAME : String(entry.username || "system"),
    fullName: isHidden ? ODOMS_CONFIG.AUTH_SECURITY.HIDDEN_BACKUP_DISPLAY_NAME : String(entry.fullName || "Hệ thống"),
    action: String(entry.action || ""),
    ip: String(entry.ip || "Không xác định"),
    status: String(entry.status || "SUCCESS"),
    isHiddenBackup: isHidden,
    isLoginEvent: isLoginEvt
  };

  return withShortSheetLock_(function () {
    const headers = ODOMS_CONFIG.HEADERS.NhatKy;
    // Fast-path trên Google Sheets thật: chèn 1 dòng vào hàng 2 + đặt lại định dạng chữ thường/nền mặc định
    if (typeof sheet.insertRowBefore === "function") {
      if (sheet.getLastRow() < 1) {
        applySheetHeaderRow(sheet, headers);
      }
      sheet.insertRowBefore(2);
      const rowValues = [
        newRowObj.id,
        newRowObj.time,
        newRowObj.username,
        newRowObj.fullName,
        newRowObj.action,
        newRowObj.ip,
        newRowObj.status
      ];
      const rowRange = sheet.getRange(2, 1, 1, headers.length);
      rowRange.setValues([rowValues]);
      try {
        rowRange.setFontWeight("normal").setBackground(null).setFontColor(null);
      } catch (fmtErr) {}
      try {
        const lastRow = sheet.getLastRow();
        if (lastRow > 101 && typeof sheet.deleteRows === "function") {
          sheet.deleteRows(102, lastRow - 101);
        }
      } catch (trimErr) {}
      return true;
    }

    // Fallback cho môi trường giả lập VM không có insertRowBefore
    const existing = readSheetObjects(activeSs, ODOMS_CONFIG.SHEETS.LOGS).map(function (l) {
      return {
        id: String(pickVal(l, ["MaNhatKy", "id"], "")),
        time: String(pickVal(l, ["ThoiGianThucHien", "time"], "")),
        username: String(pickVal(l, ["TenDangNhap", "username"], "system")),
        fullName: String(pickVal(l, ["HoVaTen", "fullName"], "Hệ thống")),
        action: String(pickVal(l, ["NoiDungThaoTac", "action"], "")),
        ip: String(pickVal(l, ["DiaChiMang", "DiaChiIP", "ip"], "Không xác định")),
        status: String(pickVal(l, ["KetQua", "status"], "SUCCESS"))
      };
    });
    existing.unshift(newRowObj);
    writeAuditLogsSheet(activeSs, existing);
    return true;
  });
}

/**
 * Đọc danh sách IP tĩnh văn phòng được tin cậy từ ScriptProperties (TRUSTED_OFFICE_IPS).
 * @returns {Array<string>}
 */
function getTrustedOfficeIps_() {
  const props = getScriptPropsSafe_();
  if (!props) return [];
  const raw = String(props.getProperty("TRUSTED_OFFICE_IPS") || "").trim();
  if (!raw) return [];
  return raw
    .split(/[\s,;]+/)
    .map(function (ip) {
      return ip.trim();
    })
    .filter(Boolean);
}

/**
 * Che ẩn một phần địa chỉ Email hoặc Telegram Chat ID trước khi trả về trình duyệt để bảo vệ thông tin cá nhân.
 * @param {*} channelStr - Tham số đầu vào `channelStr`.
 * @returns {string}
 */
function maskVerifyChannel_(channelStr) {
  const s = String(channelStr || "").trim();
  if (!s) return "";
  const atIdx = s.indexOf("@");
  if (atIdx > 0) {
    const local = s.slice(0, atIdx);
    const domain = s.slice(atIdx);
    const prefix = local.slice(0, Math.min(2, local.length));
    return prefix + "***" + domain;
  }
  if (s.length <= 4) return "***" + s;
  return s.slice(0, 2) + "****" + s.slice(-3);
}

/**
 * Mã hóa ký tự HTML đặc biệt khi dựng mẫu email xác thực OTP tránh lỗi hiển thị hoặc chèn mã.
 * @param {*} str - Tham số đầu vào `str`.
 * @returns {string}
 */
function escapeHtmlEmail_(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Gửi mã xác thực OTP 6 chữ số ra bên ngoài qua dịch vụ Gmail (MailApp.sendEmail) hoặc External API Telegram Bot (UrlFetchApp.fetch).
 * @param {*} channelStr - Tham số đầu vào `channelStr`.
 * @param {*} code6 - Tham số đầu vào `code6`.
 * @param {*} fullName - Tham số đầu vào `fullName`.
 * @param {*} clientIp - Tham số đầu vào `clientIp`.
 * @returns {Object}
 */
function sendSecurityOtpMessage_(channelStr, code6, fullName, clientIp) {
  const target = String(channelStr || "").trim();
  if (!target) {
    return {
      sent: false,
      reason: "MISSING_VERIFY_CHANNEL",
      message: "Tài khoản chưa khai báo địa chỉ nhận mã xác thực, vui lòng liên hệ Quản trị hệ thống."
    };
  }
  const safeName = String(fullName || "Nhân sự ODOMS").trim();
  const safeIp = String(clientIp || "Không xác định").trim();
  const bodyText =
    "Hệ thống ODOMS gửi mã xác thực 6 số cho tài khoản [" +
    safeName +
    "].\n\n" +
    "Mã xác thực bảo mật của bạn: " +
    code6 +
    "\nHiệu lực: 3 phút (180 giây)." +
    "\nĐịa chỉ mạng truy cập: " +
    safeIp +
    "\n\nTuyệt đối không chia sẻ mã xác thực với người khác. Nếu bạn không yêu cầu mã xác thực, hãy bỏ qua thư này hoặc đổi mật khẩu ngay.";

  if (target.indexOf("@") !== -1) {
    const htmlName = escapeHtmlEmail_(safeName);
    const htmlIp = escapeHtmlEmail_(safeIp);
    const htmlCode = escapeHtmlEmail_(code6);
    const htmlBody =
      '<div style="margin:0;padding:24px 12px;background-color:#EEF7FF;font-family:\'Segoe UI\',Arial,Helvetica,sans-serif;color:#0F172A;">' +
        '<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:520px;margin:0 auto;background-color:#FFFFFF;border:1px solid #CBD5E1;border-collapse:collapse;">' +
          '<tr>' +
            '<td style="padding:28px 28px 20px 28px;">' +
              '<p style="margin:0 0 6px 0;font-size:15px;line-height:1.5;color:#0F172A;">Chào mừng bạn đến với <strong>ODOMS</strong>,</p>' +
              '<p style="margin:0 0 20px 0;font-size:13.5px;line-height:1.5;color:#475569;">Tài khoản: <strong style="color:#0F172A;">' + htmlName + '</strong></p>' +
              '<p style="margin:0 0 10px 0;font-size:14px;font-weight:600;color:#334155;">Mã xác thực của bạn là</p>' +
              '<div style="margin:0 0 18px 0;padding:14px 18px;background-color:#F8FAFC;border:1px solid #CBD5E1;text-align:center;">' +
                '<span style="font-size:28px;letter-spacing:8px;font-weight:700;color:#0F172A;font-family:\'Segoe UI\',Arial,Helvetica,sans-serif;">' + htmlCode + '</span>' +
              '</div>' +
              '<p style="margin:0 0 6px 0;font-size:13.5px;line-height:1.55;color:#334155;">Mã xác thực này sẽ hết hạn sau <strong>3 phút (180 giây)</strong>.</p>' +
              '<p style="margin:0 0 18px 0;font-size:13.5px;line-height:1.55;color:#334155;">Địa chỉ mạng truy cập: <strong style="color:#0F172A;">' + htmlIp + '</strong></p>' +
              '<div style="padding:12px 14px;background-color:#FEF2F2;border:1px solid #FECACA;font-size:12.5px;line-height:1.55;color:#991B1B;">' +
                'Tuyệt đối không chia sẻ mã xác thực với người khác. Nếu bạn không yêu cầu mã xác thực, hãy bỏ qua thư này hoặc đổi mật khẩu ngay.' +
              '</div>' +
            '</td>' +
          '</tr>' +
          '<tr>' +
            '<td style="padding:16px 28px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;">' +
              '<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;">' +
                '<tr>' +
                  '<td width="46" valign="top" style="padding-right:12px;">' +
                    '<div style="width:36px;height:36px;line-height:36px;background-color:#1877FF;color:#FFFFFF;font-size:14px;font-weight:800;text-align:center;letter-spacing:0.5px;">OD</div>' +
                  '</td>' +
                  '<td valign="top">' +
                    '<div style="font-size:13px;font-weight:700;color:#0F172A;line-height:1.4;">ODOMS — Hệ thống Quản lý Đơn hàng Đa kênh Thông minh</div>' +
                    '<div style="font-size:12px;color:#475569;line-height:1.45;margin-top:2px;">186 An Dương Vương, Phường Bình Phú, TP.HCM</div>' +
                    '<div style="font-size:12px;color:#475569;line-height:1.45;">Hotline: 028 7777 6868</div>' +
                  '</td>' +
                '</tr>' +
              '</table>' +
            '</td>' +
          '</tr>' +
        '</table>' +
      '</div>';

    try {
      if (typeof MailApp !== "undefined" && MailApp && typeof MailApp.sendEmail === "function") {
        // [EXTERNAL API] Google MailApp.sendEmail — Gửi email chứa mã xác thực OTP 6 chữ số qua dịch vụ Gmail
        MailApp.sendEmail({
          to: target,
          name: "Hệ thống ODOMS",
          subject: "[ODOMS] Mã xác thực 6 số đăng nhập thiết bị mới",
          body: bodyText,
          htmlBody: htmlBody
        });
        return { sent: true, via: "EMAIL" };
      }
      return {
        sent: false,
        reason: "MAIL_SERVICE_UNAVAILABLE",
        message: "Dịch vụ gửi thư Gmail trên máy chủ hiện chưa sẵn sàng."
      };
    } catch (err) {
      return {
        sent: false,
        reason: "EMAIL_SEND_FAILED",
        message: "Không thể gửi mã xác thực qua hộp thư đã đăng ký. Vui lòng thử lại sau."
      };
    }
  }

  // Kênh Telegram Chat ID
  const props = getScriptPropsSafe_();
  const botToken = props ? String(props.getProperty("TELEGRAM_BOT_TOKEN") || "").trim() : "";
  if (!botToken) {
    return {
      sent: false,
      reason: "MISSING_TELEGRAM_BOT_TOKEN",
      message: "Chưa cấu hình kênh gửi tin nhắn bảo mật trên máy chủ."
    };
  }
  try {
    if (typeof UrlFetchApp !== "undefined" && UrlFetchApp && typeof UrlFetchApp.fetch === "function") {
      const apiUrl = "https://api.telegram.org/bot" + botToken + "/sendMessage";
      // [EXTERNAL API] POST https://api.telegram.org/bot<TOKEN>/sendMessage — Gửi mã OTP 6 chữ số qua Telegram Bot API
      const resp = UrlFetchApp.fetch(apiUrl, {
        method: "post",
        contentType: "application/json",
        payload: JSON.stringify({ chat_id: target, text: bodyText }),
        muteHttpExceptions: true
      });
      const code = typeof resp.getResponseCode === "function" ? resp.getResponseCode() : 200;
      if (code >= 200 && code < 300) {
        return { sent: true, via: "TELEGRAM" };
      }
    }
    return {
      sent: false,
      reason: "TELEGRAM_SEND_FAILED",
      message: "Không thể gửi mã xác thực qua tin nhắn. Vui lòng kiểm tra địa chỉ nhận mã."
    };
  } catch (err) {
    return {
      sent: false,
      reason: "TELEGRAM_SEND_ERROR",
      message: "Không thể kết nối dịch vụ gửi mã xác thực."
    };
  }
}

/**
 * Khởi tạo phiên làm việc phía máy chủ (sessionToken) lưu trong CacheService với thời hạn 6 giờ.
 * @param {*} user - Tham số đầu vào `user`.
 * @returns {string}
 */
function createServerSession_(user) {
  const cache = getScriptCacheSafe_();
  const token = generateRandomHexToken_(24);
  if (cache && user) {
    let minNextMs = Date.now();
    try {
      const revokedAtRaw = cache.get("REVOKED_AT_" + String(user.id || "").trim());
      const revokedMs = Number(revokedAtRaw || 0);
      if (isFinite(revokedMs) && revokedMs >= minNextMs) {
        minNextMs = revokedMs + 1;
      }
    } catch (e) {}
    const rec = {
      userId: user.id,
      fullName: user.isHiddenBackup ? ODOMS_CONFIG.AUTH_SECURITY.HIDDEN_BACKUP_DISPLAY_NAME : user.fullName,
      isRoot: Boolean(user.isRoot),
      isHiddenBackup: Boolean(user.isHiddenBackup),
      createdAt: minNextMs
    };
    try {
      cache.put("SESS_" + token, JSON.stringify(rec), ODOMS_CONFIG.AUTH_SECURITY.SERVER_SESSION_TTL_SEC);
    } catch (e) {}
  }
  return token;
}

/**
 * Đánh dấu mốc thu hồi phiên REVOKED_AT trên CacheService để vô hiệu hóa lập tức mọi phiên đang mở của tài khoản.
 * @param {*} userId - Tham số đầu vào `userId`.
 * @returns {void}
 */
function revokeAllServerSessionsForUser_(userId) {
  const cache = getScriptCacheSafe_();
  if (cache && userId) {
    try {
      cache.put("REVOKED_AT_" + String(userId).trim(), String(Date.now()), ODOMS_CONFIG.AUTH_SECURITY.SERVER_SESSION_TTL_SEC);
    } catch (e) {}
  }
  clearUserPresence_(userId);
}

/**
 * Kiểm tra hiệu lực sessionToken trên CacheService, đối chiếu mốc thu hồi và trả về hồ sơ nhân sự tương ứng.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} sessionToken - Tham số đầu vào `sessionToken`.
 * @returns {Object|null}
 */
function lookupValidSessionRecord_(ss, sessionToken) {
  const cleanTok = String(sessionToken || "").trim();
  const cache = getScriptCacheSafe_();
  if (!cleanTok || !cache) {
    return {
      ok: false,
      code: "MISSING_OR_EXPIRED",
      message: "Phiên làm việc đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại."
    };
  }
  const rawSess = cache.get("SESS_" + cleanTok);
  if (!rawSess) {
    return {
      ok: false,
      code: "EXPIRED",
      message: "Phiên làm việc đã kết thúc hoặc tài khoản bị từ chối quyền truy cập."
    };
  }
  let sessObj = null;
  try {
    sessObj = JSON.parse(rawSess);
  } catch (e) {}
  if (!sessObj || !sessObj.userId) {
    return { ok: false, code: "INVALID", message: "Phiên đăng nhập không hợp lệ." };
  }
  const revokedAtRaw = cache.get("REVOKED_AT_" + String(sessObj.userId).trim());
  if (revokedAtRaw && Number(sessObj.createdAt || 0) <= Number(revokedAtRaw)) {
    try {
      cache.remove("SESS_" + cleanTok);
    } catch (e) {}
    return {
      ok: false,
      code: "REVOKED",
      message: "Phiên làm việc đã kết thúc hoặc tài khoản bị từ chối quyền truy cập."
    };
  }
  const users = getCachedInternalUsers_(ss);
  const foundUser = users.find(function (u) {
    return u.id === sessObj.userId;
  });
  if (!foundUser || foundUser.status !== "ACTIVE") {
    try {
      cache.remove("SESS_" + cleanTok);
    } catch (e) {}
    return {
      ok: false,
      code: "INACTIVE",
      message: "Phiên làm việc đã kết thúc hoặc tài khoản bị từ chối quyền truy cập."
    };
  }
  return { ok: true, actor: foundUser };
}

/**
 * Xác thực nhanh sessionToken khi trình duyệt đính kèm trong các yêu cầu đọc/đồng bộ.
 * @param {*} sessionToken - Tham số đầu vào `sessionToken`.
 * @returns {Object}
 */
function validateClientSessionIfProvided_(sessionToken) {
  const cleanTok = String(sessionToken || "").trim();
  if (!cleanTok) {
    return { ok: true };
  }
  const check = lookupValidSessionRecord_(null, cleanTok);
  if (!check.ok) {
    return {
      ok: false,
      status: "SESSION_REVOKED",
      message: "Phiên làm việc đã kết thúc hoặc tài khoản bị từ chối quyền truy cập."
    };
  }
  return { ok: true, user: check.actor };
}

/**
 * Kiểm tra sessionToken bắt buộc và quyền thao tác phân hệ Nhân sự (staff.act) trước mọi thao tác trên cổng STAFF_*.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} sessionToken - Tham số đầu vào `sessionToken`.
 * @returns {Object}
 */
function verifyStaffAdminSession_(ss, sessionToken) {
  const check = lookupValidSessionRecord_(ss, sessionToken);
  if (!check.ok) {
    return { ok: false, message: check.message };
  }
  const actor = check.actor;
  const perms = normalizePermissionsBackend_(actor.permissions, actor.role, Boolean(actor.isRoot), Boolean(actor.isHiddenBackup));
  if (!actor.isHiddenBackup && !(perms.staff && perms.staff.act)) {
    return {
      ok: false,
      message: "Tài khoản không có quyền thao tác quản trị nhân sự."
    };
  }
  return { ok: true, actor: actor };
}

/**
 * Lọc bỏ các thiết bị tin cậy đã vượt quá thời hạn 30 ngày.
 * @param {*} devicesList - Tham số đầu vào `devicesList`.
 * @returns {Array<Object>}
 */
function pruneExpiredTrustedDevices_(devicesList) {
  const nowMs = Date.now();
  return (Array.isArray(devicesList) ? devicesList : []).filter(function (d) {
    if (!d || !d.deviceId) return false;
    if (d.expiresAt && Number(d.expiresAt) > 0 && Number(d.expiresAt) <= nowMs) {
      return false;
    }
    return true;
  });
}

/**
 * Xử lý cổng đăng nhập AUTH_LOGIN: chống dò mật khẩu (Rate Limit 5 lần/15 phút), kiểm tra PBKDF2/SHA-256 + Lazy Migration, kiểm tra IP tĩnh/thiết bị tin cậy hoặc phát mã OTP 6 số.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} payload - Tham số đầu vào `payload`.
 * @returns {Object}
 */
function handleAuthLogin_(ss, payload) {
  const p = payload || {};
  const rawUsername = String(p.username || "").trim().toLowerCase();
  const rawPassword = String(p.password !== undefined && p.password !== null ? p.password : "").trim();
  const legacyUserHash = String(p.userHash || "").trim().toLowerCase();
  const legacyAuthHash = String(p.authHash || "").trim().toLowerCase();
  const hasPlainCreds = Boolean(rawUsername && rawPassword);
  const hasLegacyCreds = Boolean(legacyUserHash && legacyAuthHash);
  const deviceId = String(p.deviceId || "").trim();
  const deviceName = String(p.deviceName || "Trình duyệt máy trạm").trim();
  const clientIp = String(p.clientIp || "Không xác định").trim() || "Không xác định";

  if (!hasPlainCreds && !hasLegacyCreds) {
    return {
      status: "INVALID_CREDENTIALS",
      message: "Vui lòng nhập đầy đủ Tên đăng nhập và Mật khẩu!"
    };
  }

  const cache = getScriptCacheSafe_();
  const rateKeyHash = legacyUserHash || sha256HexBackend_(rawUsername);
  const lockKey = "AUTH_LOCK_" + rateKeyHash;
  const failKey = "AUTH_FAIL_" + rateKeyHash;
  const secCfg = ODOMS_CONFIG.AUTH_SECURITY;

  if (cache) {
    const lockedUntilRaw = cache.get(lockKey);
    if (lockedUntilRaw && Number(lockedUntilRaw) > Date.now()) {
      const remSec = Math.max(1, Math.ceil((Number(lockedUntilRaw) - Date.now()) / 1000));
      const remMin = Math.ceil(remSec / 60);
      return {
        status: "RATE_LIMITED",
        retryAfterSec: remSec,
        message: "Bạn đã nhập sai quá 5 lần. Tài khoản tạm khóa đăng nhập trong " + remMin + " phút, vui lòng thử lại sau."
      };
    }
  }

  let users = getCachedInternalUsers_(ss);
  let matchedByUser = users.find(function (u) {
    return matchesUserLoginIdentifier_(u, rawUsername, legacyUserHash);
  });
  let verifyRes =
    matchedByUser && matchedByUser.authHash
      ? verifyPasswordAgainstRecord_(rawUsername, rawPassword, legacyAuthHash, matchedByUser.authHash)
      : { matched: false, needsUpgrade: false };
  let found = verifyRes.matched ? matchedByUser : null;

  // Chỉ quét dự phòng autoEncryptTempCredentials_ khi chưa khớp trên bộ đệm/bảng hiện tại
  if (!found) {
    const encryptedCount = autoEncryptTempCredentials_(ss);
    if (encryptedCount > 0) {
      users = getCachedInternalUsers_(ss);
      matchedByUser = users.find(function (u) {
        return matchesUserLoginIdentifier_(u, rawUsername, legacyUserHash);
      });
      verifyRes =
        matchedByUser && matchedByUser.authHash
          ? verifyPasswordAgainstRecord_(rawUsername, rawPassword, legacyAuthHash, matchedByUser.authHash)
          : { matched: false, needsUpgrade: false };
      found = verifyRes.matched ? matchedByUser : null;
    }
  }

  if (!found) {
    let failCount = 1;
    let lockedNow = false;
    if (cache) {
      try {
        const rawF = cache.get(failKey);
        const fObj = rawF ? JSON.parse(rawF) : { count: 0 };
        failCount = Number(fObj.count || 0) + 1;
        if (failCount >= secCfg.RATE_LIMIT_MAX_FAILS) {
          const untilMs = Date.now() + secCfg.RATE_LIMIT_LOCK_SEC * 1000;
          cache.put(lockKey, String(untilMs), secCfg.RATE_LIMIT_LOCK_SEC);
          cache.remove(failKey);
          lockedNow = true;
        } else {
          cache.put(failKey, JSON.stringify({ count: failCount }), secCfg.RATE_LIMIT_WINDOW_SEC);
        }
      } catch (e) {}
    }

    if (!matchedByUser || !matchedByUser.isHiddenBackup) {
      appendAuditLogRow_(ss, {
        username: matchedByUser ? matchedByUser.id : "Chưa xác thực",
        fullName: matchedByUser ? matchedByUser.fullName : "Không xác định",
        action: lockedNow
          ? "Tạm khóa đăng nhập 5 phút do nhập sai mật khẩu liên tiếp 5 lần"
          : "Đăng nhập thất bại (Sai tên đăng nhập hoặc mật khẩu)",
        ip: clientIp,
        status: "FAILED",
        isHiddenBackup: false,
        isLoginEvent: true
      });
    }

    if (lockedNow) {
      return {
        status: "RATE_LIMITED",
        retryAfterSec: secCfg.RATE_LIMIT_LOCK_SEC,
        message: "Bạn đã nhập sai quá 5 lần. Tài khoản tạm khóa đăng nhập trong 5 phút, vui lòng thử lại sau."
      };
    }
    return {
      status: "INVALID_CREDENTIALS",
      message: "Tên đăng nhập hoặc mật khẩu không chính xác! Vui lòng kiểm tra lại."
    };
  }

  if (found.status !== "ACTIVE") {
    autoUnlockExpiredSuspensionForUser_(ss, found, clientIp);
  }

  if (found.status !== "ACTIVE") {
    const isRejectedGuest = Boolean(found.permissions && found.permissions.guestMeta && found.permissions.guestMeta.reviewStatus === "REJECTED");
    if (isRejectedGuest) {
      return {
        status: "ACCOUNT_INACTIVE",
        message: "Tài khoản Google này đã bị từ chối quyền truy cập hệ thống. Vui lòng liên hệ Quản trị hệ thống."
      };
    }
    const suspendNotice = found.suspendUntil ? " (Tạm khóa đến: " + found.suspendUntil + ")" : "";
    return {
      status: "ACCOUNT_INACTIVE",
      message: "Tài khoản [" + found.fullName + "] hiện đang bị tạm khóa" + suspendNotice + "! Vui lòng liên hệ Quản trị hệ thống."
    };
  }

  if (cache) {
    try {
      cache.remove(failKey);
      cache.remove(lockKey);
    } catch (e) {}
  }

  // Tự nâng cấp ngầm (Lazy Migration) tài khoản SHA-256 cũ sang PBKDF2-HMAC-SHA-512 + tên đăng nhập rõ (trừ USR-100 ẩn)
  if (hasPlainCreds) {
    const needsPassUpgrade = Boolean(
      (verifyRes && verifyRes.needsUpgrade) ||
        String(found.authHash || "").indexOf(String(secCfg.PBKDF2_PREFIX || "pbkdf2_sha512") + "$") !== 0
    );
    const needsUserUpgrade = Boolean(!found.isHiddenBackup && isLegacySha256Hex_(found.userHash));
    if (needsPassUpgrade || needsUserUpgrade) {
      if (needsPassUpgrade) {
        found.authHash = hashPasswordPbkdf2_(rawPassword);
      }
      if (needsUserUpgrade) {
        found.userHash = rawUsername;
      }
      updateSingleUserAuthCells_(ss, found.id, found.userHash, found.authHash);
    }
  }

  // Kiểm tra mạng nội bộ tin cậy hoặc thiết bị đã lưu trong ThietBiTinCay
  const officeIps = getTrustedOfficeIps_();
  const isTrustedIp = clientIp !== "Không xác định" && officeIps.indexOf(clientIp) !== -1;
  const rawDevicesCount = Array.isArray(found.trustedDevices) ? found.trustedDevices.length : 0;
  const activeDevices = pruneExpiredTrustedDevices_(found.trustedDevices);
  const matchedDevice = deviceId
    ? activeDevices.find(function (d) {
        return String(d.deviceId) === deviceId;
      })
    : null;

  const isOtpExempt = Boolean(found.permissions && found.permissions.auth && found.permissions.auth.skipOtpVerify);

  if (isTrustedIp || matchedDevice || isOtpExempt) {
    if (matchedDevice && (matchedDevice.lastIp !== clientIp || activeDevices.length !== rawDevicesCount)) {
      matchedDevice.lastUsedAt = formatNowVN();
      matchedDevice.lastIp = clientIp;
      found.trustedDevices = activeDevices;
      updateSingleUserTrustedDevicesCell_(ss, found.id, activeDevices);
    } else if (!matchedDevice && activeDevices.length !== rawDevicesCount) {
      updateSingleUserTrustedDevicesCell_(ss, found.id, activeDevices);
    }
    const sessionToken = createServerSession_(found);
    markUserPresenceOnline_(found);
    const authMethod = isTrustedIp
      ? "OFFICE_IP"
      : matchedDevice
        ? "TRUSTED_DEVICE"
        : "OTP_EXEMPT";
    const loginAction = isTrustedIp
      ? "Đăng nhập thành công qua mạng nội bộ tin cậy"
      : matchedDevice
        ? "Đăng nhập thành công trên thiết bị đã xác thực"
        : "Đăng nhập thành công (tài khoản được miễn mã xác thực 6 số)";
    appendAuditLogRow_(ss, {
      username: found.id,
      fullName: found.fullName,
      action: loginAction,
      ip: clientIp,
      status: "SUCCESS",
      isHiddenBackup: Boolean(found.isHiddenBackup),
      isLoginEvent: true
    });
    return {
      status: "SUCCESS",
      sessionToken: sessionToken,
      user: sanitizeUserProfileForClient_(found),
      authMethod: authMethod,
      forceSandboxMode: Boolean(found.permissions && found.permissions.settings && found.permissions.settings.sandboxLocked),
      message: "Đăng nhập thành công."
    };
  }

  // Thiết bị / mạng lạ -> Kiểm tra địa chỉ nhận mã & gửi mã 6 số
  const verifyChannel = String(found.verifyChannel || "").trim();
  if (!verifyChannel) {
    if (!found.isHiddenBackup) {
      appendAuditLogRow_(ss, {
        username: found.id,
        fullName: found.fullName,
        action: "Cảnh báo truy cập từ thiết bị mới nhưng chưa khai báo địa chỉ nhận mã xác thực",
        ip: clientIp,
        status: "FAILED",
        isHiddenBackup: false,
        isLoginEvent: true
      });
    }
    return {
      status: "MISSING_VERIFY_CHANNEL",
      message: "Tài khoản chưa khai báo địa chỉ nhận mã xác thực, vui lòng liên hệ Quản trị hệ thống."
    };
  }

  const code6 = String(Math.floor(100000 + Math.random() * 900000));
  const sendRes = sendSecurityOtpMessage_(verifyChannel, code6, found.fullName, clientIp);
  if (!sendRes.sent) {
    return {
      status: "OTP_SEND_FAILED",
      reason: sendRes.reason,
      message: sendRes.message
    };
  }

  const challengeId = generateRandomHexToken_(16);
  const maskedCh = maskVerifyChannel_(verifyChannel);
  if (cache) {
    const otpRec = {
      userId: found.id,
      fullName: found.fullName,
      maskedChannel: maskedCh,
      isHiddenBackup: Boolean(found.isHiddenBackup),
      deviceId: deviceId,
      deviceName: deviceName,
      clientIp: clientIp,
      code: code6,
      attempts: 0,
      lastSentAt: Date.now()
    };
    try {
      cache.put("OTP_" + challengeId, JSON.stringify(otpRec), secCfg.OTP_TTL_SECONDS);
    } catch (e) {}
  }

  if (!found.isHiddenBackup) {
    appendAuditLogRow_(ss, {
      username: found.id,
      fullName: found.fullName,
      action: "Phát hiện đăng nhập từ thiết bị mới — đã gửi mã xác thực 6 số",
      ip: clientIp,
      status: "WARN",
      isHiddenBackup: false,
      isLoginEvent: true
    });
  }

  return {
    status: "OTP_REQUIRED",
    challengeId: challengeId,
    maskedChannel: maskedCh,
    expiresInSec: secCfg.OTP_TTL_SECONDS,
    resendCooldownSec: secCfg.OTP_RESEND_COOLDOWN_SEC,
    message: "Đã gửi mã xác thực 6 số đến " + maskedCh + "."
  };
}

// Fast-path xử lý thuần CacheService cho VERIFY mã 6 số & CONFIRM_TRUST(CANCEL/CANCEL_PENDING)
/**
 * Xử lý nhanh bước xác minh mã OTP 6 số (mode VERIFY) hoàn toàn trên CacheService không cần mở SpreadsheetApp.
 * @param {*} payload - Tham số đầu vào `payload`.
 * @returns {Object}
 */
function handleAuthVerifyOtpFast_(payload) {
  const p = payload || {};
  const mode = String(p.mode || "VERIFY").toUpperCase();
  const cache = getScriptCacheSafe_();
  const secCfg = ODOMS_CONFIG.AUTH_SECURITY;

  if (!cache) {
    return { status: "ERROR", message: "Bộ nhớ tạm máy chủ hiện không khả dụng." };
  }

  if (mode === "CONFIRM_TRUST") {
    const pendingToken = String(p.pendingTrustToken || "").trim();
    if (pendingToken) {
      try {
        cache.remove("TRUST_PENDING_" + pendingToken);
      } catch (e) {}
    }
    return {
      status: "TRUST_CANCELLED",
      message: "Đã hủy phiên xác nhận thiết bị và quay về màn hình đăng nhập."
    };
  }

  // mode === "VERIFY" thuần trên CacheService (0 SpreadsheetApp, 0 LockService)
  const challengeId = String(p.challengeId || "").trim();
  const otpKey = "OTP_" + challengeId;
  const rawOtp = challengeId ? cache.get(otpKey) : null;
  if (!rawOtp) {
    return {
      status: "OTP_EXPIRED",
      message: "Mã xác thực 6 số đã hết hạn hoặc không tồn tại. Vui lòng đăng nhập lại."
    };
  }
  let otpRec = null;
  try {
    otpRec = JSON.parse(rawOtp);
  } catch (e) {}
  if (!otpRec || !otpRec.userId) {
    return { status: "OTP_EXPIRED", message: "Phiên mã xác thực không hợp lệ." };
  }

  const inputCode = String(p.code || "").trim();
  if (!/^\d{6}$/.test(inputCode)) {
    return {
      status: "OTP_INVALID",
      message: "Mã xác thực phải gồm đúng 6 chữ số."
    };
  }
  if (inputCode !== String(otpRec.code)) {
    otpRec.attempts = Number(otpRec.attempts || 0) + 1;
    if (otpRec.attempts >= secCfg.OTP_MAX_ATTEMPTS) {
      try {
        cache.remove(otpKey);
      } catch (e) {}
      if (!otpRec.isHiddenBackup) {
        try {
          appendAuditLogRow_(null, {
            username: otpRec.userId,
            fullName: otpRec.fullName || otpRec.userId,
            action: "Nhập sai mã xác thực 6 số quá 5 lần — hủy phiên xác thực",
            ip: otpRec.clientIp || "Không xác định",
            status: "FAILED",
            isHiddenBackup: false,
            isLoginEvent: true
          });
        } catch (e) {}
      }
      return {
        status: "OTP_LOCKED",
        message: "Bạn đã nhập sai mã xác thực quá 5 lần. Vui lòng đăng nhập lại từ đầu."
      };
    }
    try {
      cache.put(otpKey, JSON.stringify(otpRec), secCfg.OTP_TTL_SECONDS);
    } catch (e) {}
    return {
      status: "OTP_INVALID",
      remainingAttempts: secCfg.OTP_MAX_ATTEMPTS - otpRec.attempts,
      message: "Mã xác thực 6 số không đúng (còn " + (secCfg.OTP_MAX_ATTEMPTS - otpRec.attempts) + " lần thử)."
    };
  }

  try {
    cache.remove(otpKey);
  } catch (e) {}
  const pendingTrustToken = generateRandomHexToken_(20);
  try {
    cache.put(
      "TRUST_PENDING_" + pendingTrustToken,
      JSON.stringify({
        userId: otpRec.userId,
        deviceId: otpRec.deviceId || "",
        deviceName: otpRec.deviceName || "Trình duyệt máy trạm",
        clientIp: otpRec.clientIp || "Không xác định"
      }),
      secCfg.PENDING_TRUST_TTL_SECONDS
    );
  } catch (e) {}

  return {
    status: "OTP_VERIFIED",
    pendingTrustToken: pendingTrustToken,
    maskedChannel: otpRec.maskedChannel || "",
    message: "Mã xác thực chính xác. Vui lòng chọn mức độ tin cậy cho thiết bị này."
  };
}

/**
 * Xử lý cổng AUTH_VERIFY_OTP (gửi lại mã RESEND, xác minh VERIFY và lưu quyết định tin cậy thiết bị CONFIRM_TRUST 30 ngày).
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} payload - Tham số đầu vào `payload`.
 * @returns {Object}
 */
function handleAuthVerifyOtp_(ss, payload) {
  const p = payload || {};
  const mode = String(p.mode || "VERIFY").toUpperCase();
  const cache = getScriptCacheSafe_();
  const secCfg = ODOMS_CONFIG.AUTH_SECURITY;

  if (!cache) {
    return { status: "ERROR", message: "Bộ nhớ tạm máy chủ hiện không khả dụng." };
  }

  if (mode === "VERIFY") {
    return handleAuthVerifyOtpFast_(p);
  }

  if (mode === "CONFIRM_TRUST") {
    const decision = String(p.decision || "DECLINE").toUpperCase();
    if (decision === "CANCEL" || decision === "CANCEL_PENDING") {
      return handleAuthVerifyOtpFast_(p);
    }

    const pendingToken = String(p.pendingTrustToken || "").trim();
    const deviceId = String(p.deviceId || "").trim();
    const deviceName = String(p.deviceName || "Trình duyệt máy trạm").trim();
    const clientIp = String(p.clientIp || "Không xác định").trim() || "Không xác định";

    if (!pendingToken) {
      return { status: "INVALID_PENDING_TRUST", message: "Phiên xác nhận thiết bị không hợp lệ hoặc đã hết hạn." };
    }
    const rawPending = cache.get("TRUST_PENDING_" + pendingToken);
    if (!rawPending) {
      return { status: "EXPIRED_PENDING_TRUST", message: "Phiên xác nhận thiết bị đã hết hạn. Vui lòng đăng nhập lại." };
    }
    let pend = null;
    try {
      pend = JSON.parse(rawPending);
    } catch (e) {}
    try {
      cache.remove("TRUST_PENDING_" + pendingToken);
    } catch (e) {}

    if (!pend || !pend.userId || (pend.deviceId && deviceId && pend.deviceId !== deviceId)) {
      return { status: "INVALID_PENDING_TRUST", message: "Thông tin thiết bị xác nhận không khớp. Vui lòng đăng nhập lại." };
    }

    const users = getCachedInternalUsers_(ss);
    const found = users.find(function (u) {
      return u.id === pend.userId;
    });
    if (!found || found.status !== "ACTIVE") {
      return { status: "ACCOUNT_INACTIVE", message: "Tài khoản không khả dụng hoặc đã bị tạm khóa." };
    }

    // Nhánh thứ 3 (DECLINE — Không tin cậy, chỉ phiên này): cấp sessionToken vào làm việc, KHÔNG lưu ThietBiTinCay
    if (decision === "DECLINE") {
      const sessionToken = createServerSession_(found);
      const declineAction = "Đăng nhập thành công phiên hiện tại (không lưu thiết bị tin cậy)";
      const declineIp = clientIp || pend.clientIp || "Không xác định";
      const declineLogId = "LOG-" + Date.now() + "-" + Math.floor(Math.random() * 100);
      const declineLogTime = formatNowVN();
      appendAuditLogRow_(ss, {
        id: declineLogId,
        time: declineLogTime,
        username: found.id,
        fullName: found.fullName,
        action: declineAction,
        ip: declineIp,
        status: "SUCCESS",
        isHiddenBackup: Boolean(found.isHiddenBackup),
        isLoginEvent: true
      });
      const clientAuditLogEntry = found.isHiddenBackup
        ? null
        : {
            id: declineLogId,
            time: declineLogTime,
            username: found.id,
            fullName: found.fullName,
            role: found.role,
            action: declineAction,
            ip: declineIp,
            status: "SUCCESS",
            isLoginEvent: true
          };
      return {
        status: "SUCCESS",
        sessionToken: sessionToken,
        user: sanitizeUserProfileForClient_(found),
        maskedChannel: maskVerifyChannel_(found.verifyChannel),
        rememberLogin: false,
        deviceTrusted: false,
        deviceTrustToken: "",
        trustExpiresAt: 0,
        auditLogEntry: clientAuditLogEntry,
        message: "Đăng nhập thành công cho phiên hiện tại."
      };
    }

    const rememberLogin = decision === "TRUST_AND_REMEMBER";
    let rawDeviceTrustToken = "";
    let expiresAtMs = 0;

    if (deviceId) {
      const activeList = pruneExpiredTrustedDevices_(found.trustedDevices).filter(function (d) {
        return String(d.deviceId) !== deviceId;
      });
      if (rememberLogin) {
        rawDeviceTrustToken = generateRandomHexToken_(24);
        expiresAtMs = Date.now() + secCfg.TRUST_DAYS * 24 * 60 * 60 * 1000;
      }
      activeList.push({
        deviceId: deviceId,
        deviceName: deviceName || pend.deviceName || "Trình duyệt máy trạm",
        trustedAt: formatNowVN(),
        lastUsedAt: formatNowVN(),
        lastIp: clientIp || pend.clientIp || "Không xác định",
        rememberLogin: rememberLogin,
        tokenHash: rememberLogin ? sha256HexBackend_(rawDeviceTrustToken) : "",
        expiresAt: expiresAtMs
      });
      found.trustedDevices = activeList;
      updateSingleUserTrustedDevicesCell_(ss, found.id, activeList);
    }

    const sessionToken = createServerSession_(found);
    markUserPresenceOnline_(found);
    appendAuditLogRow_(ss, {
      username: found.id,
      fullName: found.fullName,
      action: rememberLogin
        ? "Đăng nhập thành công và ghi nhớ thiết bị tin cậy (30 ngày)"
        : "Đăng nhập thành công và đánh dấu tin cậy thiết bị mới",
      ip: clientIp || pend.clientIp || "Không xác định",
      status: "SUCCESS",
      isHiddenBackup: Boolean(found.isHiddenBackup),
      isLoginEvent: true
    });

    return {
      status: "SUCCESS",
      sessionToken: sessionToken,
      user: sanitizeUserProfileForClient_(found),
      maskedChannel: maskVerifyChannel_(found.verifyChannel),
      rememberLogin: rememberLogin,
      deviceTrusted: true,
      deviceTrustToken: rawDeviceTrustToken,
      trustExpiresAt: expiresAtMs,
      message: "Xác thực thiết bị thành công."
    };
  }

  // mode === "RESEND"
  const challengeId = String(p.challengeId || "").trim();
  const otpKey = "OTP_" + challengeId;
  const rawOtp = challengeId ? cache.get(otpKey) : null;
  if (!rawOtp) {
    return {
      status: "OTP_EXPIRED",
      message: "Mã xác thực 6 số đã hết hạn hoặc không tồn tại. Vui lòng đăng nhập lại."
    };
  }
  let otpRec = null;
  try {
    otpRec = JSON.parse(rawOtp);
  } catch (e) {}
  if (!otpRec || !otpRec.userId) {
    return { status: "OTP_EXPIRED", message: "Phiên mã xác thực không hợp lệ." };
  }

  const users = getCachedInternalUsers_(ss);
  const found = users.find(function (u) {
    return u.id === otpRec.userId;
  });
  if (!found || found.status !== "ACTIVE") {
    try {
      cache.remove(otpKey);
    } catch (e) {}
    return { status: "ACCOUNT_INACTIVE", message: "Tài khoản đã bị tạm khóa hoặc không tồn tại." };
  }

  const elapsedSec = Math.floor((Date.now() - Number(otpRec.lastSentAt || 0)) / 1000);
  if (elapsedSec < secCfg.OTP_RESEND_COOLDOWN_SEC) {
    const waitSec = secCfg.OTP_RESEND_COOLDOWN_SEC - elapsedSec;
    return {
      status: "RESEND_COOLDOWN",
      waitSec: waitSec,
      message: "Vui lòng chờ " + waitSec + " giây trước khi gửi lại mã xác thực."
    };
  }
  const newCode = String(Math.floor(100000 + Math.random() * 900000));
  const sendRes = sendSecurityOtpMessage_(found.verifyChannel, newCode, found.fullName, otpRec.clientIp);
  if (!sendRes.sent) {
    return { status: "OTP_SEND_FAILED", message: sendRes.message };
  }
  otpRec.code = newCode;
  otpRec.attempts = 0;
  otpRec.lastSentAt = Date.now();
  try {
    cache.put(otpKey, JSON.stringify(otpRec), secCfg.OTP_TTL_SECONDS);
  } catch (e) {}
  return {
    status: "OTP_RESENT",
    maskedChannel: maskVerifyChannel_(found.verifyChannel),
    expiresInSec: secCfg.OTP_TTL_SECONDS,
    resendCooldownSec: secCfg.OTP_RESEND_COOLDOWN_SEC,
    message: "Đã gửi lại mã xác thực 6 số mới."
  };
}

/**
 * Xử lý cổng đăng nhập nhanh 1 chạm AUTH_TRUST_LOGIN bằng deviceTrustToken còn hiệu lực.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} payload - Tham số đầu vào `payload`.
 * @returns {Object}
 */
function handleAuthTrustLogin_(ss, payload) {
  const p = payload || {};
  const userId = String(p.userId || "").trim();
  const deviceId = String(p.deviceId || "").trim();
  const rawTrustToken = String(p.deviceTrustToken || "").trim();
  const clientIp = String(p.clientIp || "Không xác định").trim() || "Không xác định";

  if (!userId || !deviceId || !rawTrustToken) {
    return {
      status: "TRUST_INVALID",
      message: "Phiên ghi nhớ trên máy này không hợp lệ. Vui lòng đăng nhập lại."
    };
  }

  const users = getCachedInternalUsers_(ss);
  const found = users.find(function (u) {
    return u.id === userId;
  });
  if (found && found.status !== "ACTIVE") {
    autoUnlockExpiredSuspensionForUser_(ss, found, clientIp);
  }
  if (!found || found.status !== "ACTIVE") {
    return {
      status: "TRUST_REVOKED",
      message: "Tài khoản hiện không hoạt động hoặc đã bị tạm khóa. Vui lòng đăng nhập lại."
    };
  }

  const expectedHash = sha256HexBackend_(rawTrustToken);
  const rawDevicesCount = Array.isArray(found.trustedDevices) ? found.trustedDevices.length : 0;
  const activeDevices = pruneExpiredTrustedDevices_(found.trustedDevices);
  const matched = activeDevices.find(function (d) {
    return (
      String(d.deviceId) === deviceId &&
      d.rememberLogin === true &&
      String(d.tokenHash || "") === expectedHash
    );
  });

  if (!matched) {
    return {
      status: "TRUST_REVOKED",
      message: "Phiên ghi nhớ trên máy này đã hết hạn hoặc bị thu hồi. Vui lòng đăng nhập lại."
    };
  }

  if (matched.lastIp !== clientIp || activeDevices.length !== rawDevicesCount) {
    matched.lastUsedAt = formatNowVN();
    matched.lastIp = clientIp;
    found.trustedDevices = activeDevices;
    updateSingleUserTrustedDevicesCell_(ss, found.id, activeDevices);
  }

  const sessionToken = createServerSession_(found);
  markUserPresenceOnline_(found);
  appendAuditLogRow_(ss, {
    username: found.id,
    fullName: found.fullName,
    action: "Đăng nhập 1 chạm trên thiết bị đã ghi nhớ",
    ip: clientIp,
    status: "SUCCESS",
    isHiddenBackup: Boolean(found.isHiddenBackup),
    isLoginEvent: true
  });

  return {
    status: "SUCCESS",
    sessionToken: sessionToken,
    user: sanitizeUserProfileForClient_(found),
    maskedChannel: maskVerifyChannel_(found.verifyChannel),
    message: "Đăng nhập thành công."
  };
}

/**
 * Hoàn tất cấp phiên làm việc sau khi hộp thư Google khớp với một tài khoản hiện có trong bảng NhanSu.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} found - Tham số đầu vào `found`.
 * @param {*} clientIp - Tham số đầu vào `clientIp`.
 * @returns {Object}
 */
function completeGoogleMatchedUserLogin_(ss, found, clientIp) {
  if (found && found.status !== "ACTIVE") {
    autoUnlockExpiredSuspensionForUser_(ss, found, clientIp);
  }
  if (!found || found.status !== "ACTIVE") {
    const isRejectedGuest = Boolean(found && found.permissions && found.permissions.guestMeta && found.permissions.guestMeta.reviewStatus === "REJECTED");
    if (isRejectedGuest) {
      return {
        status: "ACCOUNT_INACTIVE",
        message: "Tài khoản Google này đã bị từ chối quyền truy cập hệ thống. Vui lòng liên hệ Quản trị hệ thống."
      };
    }
    const suspendNotice = found && found.suspendUntil ? " (Tạm khóa đến: " + found.suspendUntil + ")" : "";
    return {
      status: "ACCOUNT_INACTIVE",
      message: "Tài khoản [" + (found ? found.fullName : "Nhân sự") + "] hiện đang bị tạm khóa" + suspendNotice + "! Vui lòng liên hệ Quản trị hệ thống."
    };
  }
  const sessionToken = createServerSession_(found);
  markUserPresenceOnline_(found);
  if (!found.isHiddenBackup) {
    appendAuditLogRow_(ss, {
      username: found.id,
      fullName: found.fullName,
      action: "Đăng nhập thành công qua tài khoản Google",
      ip: clientIp,
      status: "SUCCESS",
      isHiddenBackup: false,
      isLoginEvent: true
    });
  }
  const forceSandbox = Boolean(
    !found.isHiddenBackup &&
      found.permissions &&
      found.permissions.settings &&
      found.permissions.settings.sandboxLocked
  );
  return {
    status: "SUCCESS",
    sessionToken: sessionToken,
    user: sanitizeUserProfileForClient_(found),
    authMethod: "GOOGLE",
    forceSandboxMode: forceSandbox,
    message: "Đăng nhập thành công."
  };
}

/**
 * Xử lý cổng AUTH_GOOGLE_LOGIN: gọi External API Google OAuth2 TokenInfo (https://oauth2.googleapis.com/tokeninfo) xác thực ID Token, đối chiếu tài khoản hoặc tạo mới hồ sơ Khách tham quan chờ duyệt.
 * @param {*} payload - Tham số đầu vào `payload`.
 * @returns {Object}
 */
function handleAuthGoogleLogin_(payload) {
  const p = payload || {};
  const idToken = String(p.idToken || "").trim();
  const clientIp = String(p.clientIp || "Không xác định").trim() || "Không xác định";

  if (!idToken) {
    return {
      status: "INVALID_GOOGLE_CREDENTIAL",
      message: "Thiếu thông tin xác thực từ tài khoản Google. Vui lòng thử lại."
    };
  }

  const props = getScriptPropsSafe_();
  const propClientId = props ? String(props.getProperty("GOOGLE_CLIENT_ID") || "").trim() : "";
  const expectedClientId = propClientId || String(ODOMS_CONFIG.AUTH_SECURITY.GOOGLE_CLIENT_ID || "").trim();
  if (!expectedClientId) {
    return {
      status: "GOOGLE_NOT_CONFIGURED",
      message: "Hệ thống chưa thiết lập mã kết nối đăng nhập Google trên máy chủ."
    };
  }

  if (typeof UrlFetchApp === "undefined" || !UrlFetchApp || typeof UrlFetchApp.fetch !== "function") {
    return {
      status: "GOOGLE_SERVICE_UNAVAILABLE",
      message: "Dịch vụ xác thực Google trên máy chủ hiện chưa sẵn sàng."
    };
  }

  let resp = null;
  try {
    resp = UrlFetchApp.fetch(
      // [EXTERNAL API] GET https://oauth2.googleapis.com/tokeninfo — Xác thực chữ ký, aud, iss và hạn dùng Google OAuth2 ID Token
      "https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken),
      { muteHttpExceptions: true }
    );
  } catch (fetchErr) {
    return {
      status: "GOOGLE_VERIFY_ERROR",
      message: "Không thể kết nối máy chủ Google để kiểm tra phiên đăng nhập. Vui lòng thử lại."
    };
  }

  const code = resp && typeof resp.getResponseCode === "function" ? Number(resp.getResponseCode()) : 0;
  const rawBody = resp && typeof resp.getContentText === "function" ? String(resp.getContentText() || "") : "";
  let info = null;
  try {
    info = rawBody ? JSON.parse(rawBody) : null;
  } catch (parseErr) {
    info = null;
  }

  if (code !== 200 || !info || typeof info !== "object") {
    return {
      status: "INVALID_GOOGLE_CREDENTIAL",
      message: "Thông tin xác thực Google không hợp lệ hoặc đã bị từ chối. Vui lòng thử lại."
    };
  }

  const aud = String(info.aud || "").trim();
  const iss = String(info.iss || "").trim();
  const emailVerified = info.email_verified === true || String(info.email_verified || "").toLowerCase() === "true";
  const googleEmail = String(info.email || "").trim().toLowerCase();

  if (aud !== expectedClientId || ["accounts.google.com", "https://accounts.google.com"].indexOf(iss) === -1 || !emailVerified || !googleEmail || googleEmail.indexOf("@") === -1) {
    return {
      status: "INVALID_GOOGLE_CREDENTIAL",
      message: "Chứng thực tài khoản Google không khớp cấu hình hoặc hộp thư chưa được xác minh."
    };
  }

  const expSec = Number(info.exp);
  if (!isFinite(expSec) || expSec <= 0 || expSec * 1000 <= Date.now()) {
    return {
      status: "GOOGLE_TOKEN_EXPIRED",
      message: "Phiên xác thực Google đã hết hạn. Vui lòng thử đăng nhập lại."
    };
  }

  const googleDisplayName = String(info.name || info.given_name || googleEmail.split("@")[0] || "Google").trim();
  const users = getCachedInternalUsers_(null);

  // Vòng 1: Tra cứu nhóm nhân sự thường (!isHiddenBackup)
  const matchesNormal = users.filter(function (u) {
    return !u.isHiddenBackup && String(u.verifyChannel || "").trim().toLowerCase() === googleEmail;
  });
  if (matchesNormal.length >= 2) {
    return {
      status: "GOOGLE_EMAIL_DUPLICATE",
      message: "Hộp thư Google này đang dùng chung cho nhiều tài khoản nhân sự. Vui lòng liên hệ Quản trị hệ thống."
    };
  }
  if (matchesNormal.length === 1) {
    return completeGoogleMatchedUserLogin_(null, matchesNormal[0], clientIp);
  }

  // Vòng 2: Tra cứu tài khoản dự phòng ẩn danh (USR-100) — giữ nguyên ẩn danh & 0 log đăng nhập 40101
  const matchesHidden = users.filter(function (u) {
    return u.isHiddenBackup === true && String(u.verifyChannel || "").trim().toLowerCase() === googleEmail;
  });
  if (matchesHidden.length >= 1) {
    return completeGoogleMatchedUserLogin_(null, matchesHidden[0], clientIp);
  }

  // Vòng 3: Chưa có hồ sơ nào khớp -> Kiểm tra lại dưới khóa ghi ngắn & tự tạo Khách tham quan Google N+1
  return withShortSheetLock_(function () {
    const ss = getSpreadsheetLazy_(null);
    if (!ss) {
      return { status: "ERROR", message: "Không thể truy cập dữ liệu nhân sự trên máy chủ." };
    }
    const freshUsers = readAllInternalUsers_(ss);

    const freshNormal = freshUsers.filter(function (u) {
      return !u.isHiddenBackup && String(u.verifyChannel || "").trim().toLowerCase() === googleEmail;
    });
    if (freshNormal.length >= 2) {
      return {
        status: "GOOGLE_EMAIL_DUPLICATE",
        message: "Hộp thư Google này đang dùng chung cho nhiều tài khoản nhân sự. Vui lòng liên hệ Quản trị hệ thống."
      };
    }
    if (freshNormal.length === 1) {
      return completeGoogleMatchedUserLogin_(ss, freshNormal[0], clientIp);
    }

    const freshHidden = freshUsers.filter(function (u) {
      return u.isHiddenBackup === true && String(u.verifyChannel || "").trim().toLowerCase() === googleEmail;
    });
    if (freshHidden.length >= 1) {
      return completeGoogleMatchedUserLogin_(ss, freshHidden[0], clientIp);
    }

    // Đếm riêng nhóm Khách tham quan đăng nhập qua Google (tách biệt với USR-007/USR-008 thủ công)
    let maxGuestNum = 0;
    const usedIds = {};
    let maxUsrNum = 0;
    freshUsers.forEach(function (u) {
      const uid = String(u.id || "").trim();
      if (uid) usedIds[uid] = true;
      const idMatch = uid.match(/^USR-(\d+)$/i);
      if (idMatch) {
        const idNum = Number(idMatch[1]);
        if (idNum < 100 && idNum > maxUsrNum) maxUsrNum = idNum;
      }
      const gm = u.permissions && u.permissions.guestMeta;
      if (gm && gm.isGoogleGuest) {
        const gNum = Number(gm.googleGuestNumber || 0);
        if (gNum > maxGuestNum) maxGuestNum = gNum;
      }
      const titleMatch = String(u.fullName || "").match(/^Khách tham quan\s+(\d+)\s*-\s*/i);
      if (titleMatch) {
        const gNum2 = Number(titleMatch[1] || 0);
        if (gNum2 > maxGuestNum) maxGuestNum = gNum2;
      }
    });

    const nextGuestNum = maxGuestNum + 1;
    let nextIdNum = maxUsrNum + 1;
    if (nextIdNum >= 100) nextIdNum = 9;
    while (nextIdNum < 100 && usedIds["USR-" + String(nextIdNum).padStart(3, "0")]) {
      nextIdNum++;
    }
    if (nextIdNum >= 100) {
      return {
        status: "USER_LIMIT_REACHED",
        message: "Danh sách mã nhân sự tạm thời đã đầy. Vui lòng liên hệ Quản trị hệ thống."
      };
    }

    const guestId = "USR-" + String(nextIdNum).padStart(3, "0");
    const newGuest = {
      id: guestId,
      userHash: sha256HexBackend_("google_guest_" + googleEmail),
      authHash: "",
      fullName: "Khách tham quan " + nextGuestNum + " - " + googleDisplayName,
      avatar: ("K" + nextGuestNum).slice(0, 3),
      role: "Khách tham quan",
      department: "Khách truy cập qua Google",
      shift: "Chỉ xem (Thử nghiệm)",
      status: "ACTIVE",
      isRoot: false,
      isHiddenBackup: false,
      verifyChannel: googleEmail,
      permissions: getGoogleGuestPermissionsBackend_(nextGuestNum, googleDisplayName),
      trustedDevices: [],
      tempUsername: ODOMS_CONFIG.AUTH_SECURITY.TEMP_ENCRYPTED_LABEL,
      tempPassword: "",
      suspendUntil: "",
      suspendReason: "",
      createdAt: formatNowVN()
    };

    freshUsers.push(newGuest);
    writeUsersSheet(ss, freshUsers);

    const maskedEmail = maskVerifyChannel_(googleEmail);
    appendAuditLogRow_(ss, {
      username: newGuest.id,
      fullName: newGuest.fullName,
      action: "Khách tham quan mới truy cập hệ thống qua tài khoản Google: " + newGuest.fullName + " (" + maskedEmail + ")",
      ip: clientIp,
      status: "SUCCESS",
      isHiddenBackup: false,
      isLoginEvent: true
    });

    const sessionToken = createServerSession_(newGuest);
    markUserPresenceOnline_(newGuest);
    return {
      status: "SUCCESS",
      sessionToken: sessionToken,
      user: sanitizeUserProfileForClient_(newGuest),
      authMethod: "GOOGLE",
      isNewGoogleGuest: true,
      forceSandboxMode: true,
      message: "Đăng nhập thành công với tài khoản Khách tham quan."
    };
  });
}

/**
 * Xử lý nhanh đăng xuất AUTH_LOGOUT thuần CacheService: xóa phiên và xóa cờ hiện diện trực tuyến.
 * @param {*} payload - Tham số đầu vào `payload`.
 * @returns {Object}
 */
function handleAuthLogoutFast_(payload) {
  const p = payload || {};
  const sessionToken = String(p.sessionToken || "").trim();
  const cache = getScriptCacheSafe_();
  if (sessionToken && cache) {
    try {
      const rawSess = cache.get("SESS_" + sessionToken);
      if (rawSess) {
        const sessObj = JSON.parse(rawSess);
        if (sessObj && sessObj.userId) {
          clearUserPresence_(sessObj.userId);
        }
      }
    } catch (e) {}
    try {
      cache.remove("SESS_" + sessionToken);
    } catch (e) {}
  }
  return { status: "SUCCESS", message: "Đã đăng xuất an toàn." };
}

/**
 * Hàm điều hướng gọi xử lý đăng xuất phiên làm việc hiện tại.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} payload - Tham số đầu vào `payload`.
 * @returns {Object}
 */
function handleAuthLogout_(ss, payload) {
  return handleAuthLogoutFast_(payload);
}

/**
 * Xử lý cổng STAFF_CREATE: kiểm tra phân cấp Quản trị hệ thống, chống trùng tên đăng nhập, băm mật khẩu PBKDF2 và thêm tài khoản vào NhanSu.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} payload - Tham số đầu vào `payload`.
 * @returns {Object}
 */
function handleStaffCreate_(ss, payload) {
  const p = payload || {};
  const authCheck = verifyStaffAdminSession_(ss, p.sessionToken);
  if (!authCheck.ok) {
    return { status: "UNAUTHORIZED", message: authCheck.message };
  }
  const actor = authCheck.actor;
  const actorIsSysAdmin = Boolean(actor.isHiddenBackup || isSystemAdminRole_(actor.role));
  const plainUsername = String(p.username || "").trim().toLowerCase();
  const plainPassword = String(p.password !== undefined && p.password !== null ? p.password : "").trim();
  const legacyUserHash = String(p.userHash || "").trim().toLowerCase();
  const legacyAuthHash = String(p.authHash || "").trim().toLowerCase();
  const storedUserCol = plainUsername || legacyUserHash;
  const storedAuthCol = plainPassword ? hashPasswordPbkdf2_(plainPassword) : legacyAuthHash;
  const fullName = String(p.fullName || "").trim();
  const role = String(p.role || "Chuyên viên Điều phối").trim();
  const department = String(p.department || "Phòng Vận hành Đa kênh").trim();
  const shift = String(p.shift || "Ca Hành chính (08:00 - 17:00)").trim();
  const verifyChannel = String(p.verifyChannel || "").trim();
  const clientIp = String(p.clientIp || "Không xác định").trim();

  if (!storedUserCol || !storedAuthCol || !fullName) {
    return { status: "INVALID_INPUT", message: "Vui lòng nhập đầy đủ Họ và tên, Tên đăng nhập và Mật khẩu." };
  }

  const users = readAllInternalUsers_(ss);
  const targetWillBeSysAdmin = isSystemAdminRole_(role);
  if (targetWillBeSysAdmin && countActiveVisibleSystemAdmins_(users) >= 2 && !actorIsSysAdmin) {
    return {
      status: "FORBIDDEN",
      message: "Chỉ tài khoản Quản trị hệ thống mới có quyền thao tác trên tài khoản Quản trị hệ thống."
    };
  }

  const dup = isDuplicateUsernameInList_(users, plainUsername, "", legacyUserHash);
  if (dup) {
    return {
      status: "DUPLICATE_USERNAME",
      message: "Tên đăng nhập này đã tồn tại trên hệ thống! Vui lòng chọn tên khác."
    };
  }

  let nextNum = 1;
  users.forEach(function (u) {
    const m = String(u.id || "").match(/^USR-(\d+)$/i);
    if (m) {
      const n = Number(m[1]);
      if (n < 100 && n >= nextNum) nextNum = n + 1;
    }
  });

  const createPerms = normalizePermissionsBackend_(p.permissions, role, targetWillBeSysAdmin, false);
  if (p.idleTimeoutSec !== undefined && p.idleTimeoutSec !== null && p.idleTimeoutSec !== "") {
    createPerms.auth.idleTimeoutSec = clampIdleTimeoutSec_(p.idleTimeoutSec);
  }
  const newUser = {
    id: "USR-" + String(nextNum).padStart(3, "0"),
    userHash: storedUserCol,
    authHash: storedAuthCol,
    fullName: fullName,
    avatar: generateAvatarInitialsBackend_(fullName),
    role: role,
    department: department,
    shift: shift,
    status: "ACTIVE",
    isRoot: targetWillBeSysAdmin,
    isHiddenBackup: false,
    verifyChannel: verifyChannel,
    permissions: createPerms,
    trustedDevices: [],
    tempUsername: "",
    tempPassword: ODOMS_CONFIG.AUTH_SECURITY.TEMP_ENCRYPTED_LABEL,
    suspendUntil: "",
    suspendReason: "",
    createdAt: formatNowVN()
  };

  users.push(newUser);
  writeUsersSheet(ss, users);

  appendAuditLogRow_(ss, {
    username: actor.id,
    fullName: actor.fullName,
    action: "Tạo mới tài khoản nhân sự: " + newUser.fullName + " (" + newUser.id + " - " + newUser.role + ")",
    ip: clientIp,
    status: "SUCCESS",
    isHiddenBackup: Boolean(actor.isHiddenBackup),
    isLoginEvent: false
  });

  return {
    status: "SUCCESS",
    user: sanitizeUserProfileForClient_(newUser),
    users: users.filter(function (u) { return !u.isHiddenBackup; }).map(sanitizeUserProfileForClient_),
    message: 'Đã thêm thành công tài khoản "' + newUser.fullName + '" (' + newUser.id + ")!"
  };
}

/**
 * Xử lý cổng STAFF_UPDATE_PROFILE: cập nhật hồ sơ/quyền, phê duyệt/từ chối khách Google, tạm khóa có thời hạn hoặc xóa nhân sự kèm chốt tối thiểu 2 Quản trị hệ thống.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} payload - Tham số đầu vào `payload`.
 * @returns {Object}
 */
function handleStaffUpdateProfile_(ss, payload) {
  const p = payload || {};
  const authCheck = verifyStaffAdminSession_(ss, p.sessionToken);
  if (!authCheck.ok) {
    return { status: "UNAUTHORIZED", message: authCheck.message };
  }
  const actor = authCheck.actor;
  const actorIsSysAdmin = Boolean(actor.isHiddenBackup || isSystemAdminRole_(actor.role));
  const targetId = String(p.targetUserId || "").trim();
  const operation = String(p.operation || "UPDATE").toUpperCase();
  const clientIp = String(p.clientIp || "Không xác định").trim();

  const users = readAllInternalUsers_(ss);
  const idx = users.findIndex(function (u) {
    return u.id === targetId;
  });
  if (idx === -1) {
    return { status: "NOT_FOUND", message: "Không tìm thấy tài khoản nhân sự cần cập nhật!" };
  }
  const target = users[idx];
  const targetIsSysAdmin = Boolean(target.isHiddenBackup || isSystemAdminRole_(target.role));
  const targetIsActiveVisibleSysAdmin = Boolean(
    !target.isHiddenBackup &&
      String(target.status || "").trim().toUpperCase() === "ACTIVE" &&
      isSystemAdminRole_(target.role)
  );

  if (targetIsSysAdmin && !actorIsSysAdmin) {
    return {
      status: "FORBIDDEN",
      message: "Chỉ tài khoản Quản trị hệ thống mới có quyền thao tác trên tài khoản Quản trị hệ thống."
    };
  }

  if (operation === "DELETE") {
    if (target.isHiddenBackup) {
      return { status: "FORBIDDEN", message: "Không thể xóa tài khoản Quản trị hệ thống!" };
    }
    if (target.id === actor.id) {
      return { status: "FORBIDDEN", message: "Không thể xóa tài khoản đang đăng nhập trong phiên hiện tại!" };
    }
    if (targetIsActiveVisibleSysAdmin && countActiveVisibleSystemAdmins_(users) <= 2) {
      return {
        status: "FORBIDDEN",
        message: "Hệ thống luôn cần tối thiểu 2 tài khoản Quản trị hệ thống đang hoạt động. Không thể xóa khi chỉ còn 2 tài khoản."
      };
    }
    users.splice(idx, 1);
    writeUsersSheet(ss, users);
    revokeAllServerSessionsForUser_(target.id);
    appendAuditLogRow_(ss, {
      username: actor.id,
      fullName: actor.fullName,
      action: "Xóa tài khoản nhân sự: " + target.fullName + " (" + target.id + ")",
      ip: clientIp,
      status: "SUCCESS",
      isHiddenBackup: Boolean(actor.isHiddenBackup),
      isLoginEvent: false
    });
    return {
      status: "SUCCESS",
      users: users.filter(function (u) { return !u.isHiddenBackup; }).map(sanitizeUserProfileForClient_),
      message: "Đã xóa tài khoản [" + target.fullName + "] khỏi danh sách nhân sự."
    };
  }

  if (operation === "TOGGLE_STATUS") {
    const nextStatus = String(p.status || "ACTIVE").toUpperCase() === "INACTIVE" ? "INACTIVE" : "ACTIVE";
    if (target.isHiddenBackup && nextStatus === "INACTIVE") {
      return { status: "FORBIDDEN", message: "Không thể tạm khóa tài khoản Quản trị hệ thống!" };
    }
    if (target.id === actor.id && nextStatus === "INACTIVE") {
      return { status: "FORBIDDEN", message: "Không thể tự tạm khóa tài khoản đang đăng nhập!" };
    }
    if (nextStatus === "INACTIVE" && targetIsActiveVisibleSysAdmin && countActiveVisibleSystemAdmins_(users) <= 2) {
      return {
        status: "FORBIDDEN",
        message: "Hệ thống luôn cần tối thiểu 2 tài khoản Quản trị hệ thống đang hoạt động. Không thể tạm khóa tài khoản này."
      };
    }
    if (nextStatus === "INACTIVE") {
      const normalizedUntil = normalizeSuspendUntilInput_(p.suspendUntil || "Cho đến khi mở lại");
      const parsedUntilMs = parseSuspendUntilMs_(normalizedUntil);
      if (parsedUntilMs !== null && parsedUntilMs <= Date.now()) {
        return {
          status: "INVALID_INPUT",
          message: "Thời điểm tạm khóa phải lớn hơn thời gian hiện tại."
        };
      }
      target.status = nextStatus;
      target.suspendUntil = normalizedUntil;
      target.suspendReason = String(p.suspendReason || "Tạm khóa bởi Quản trị hệ thống").trim();
      // Khóa tài khoản -> tự động thu hồi toàn bộ thiết bị tin cậy & phiên làm việc
      target.trustedDevices = [];
      revokeAllServerSessionsForUser_(target.id);
    } else {
      target.status = nextStatus;
      target.suspendUntil = "";
      target.suspendReason = "";
      const unlockPerms = normalizePermissionsBackend_(
        target.permissions,
        target.role,
        Boolean(target.isHiddenBackup || isSystemAdminRole_(target.role)),
        Boolean(target.isHiddenBackup)
      );
      if (unlockPerms.guestMeta && unlockPerms.guestMeta.reviewStatus === "REJECTED") {
        unlockPerms.guestMeta.reviewStatus = "APPROVED";
        unlockPerms.guestMeta.reviewedAt = formatNowVN();
        unlockPerms.guestMeta.reviewedBy = actor.id;
        target.permissions = unlockPerms;
      }
    }
    writeUsersSheet(ss, users);
    appendAuditLogRow_(ss, {
      username: actor.id,
      fullName: actor.fullName,
      action:
        nextStatus === "INACTIVE"
          ? "Tạm khóa tài khoản: " + target.fullName + " (" + target.id + ") đến: " + target.suspendUntil
          : "Mở khóa và kích hoạt lại tài khoản: " + target.fullName + " (" + target.id + ")",
      ip: clientIp,
      status: "SUCCESS",
      isHiddenBackup: Boolean(actor.isHiddenBackup),
      isLoginEvent: false
    });
    return {
      status: "SUCCESS",
      user: sanitizeUserProfileForClient_(target),
      users: users.filter(function (u) { return !u.isHiddenBackup; }).map(sanitizeUserProfileForClient_),
      message:
        nextStatus === "INACTIVE"
          ? "Đã tạm khóa tài khoản [" + target.fullName + "] và thu hồi phiên đăng nhập!"
          : "Đã mở khóa và kích hoạt lại tài khoản [" + target.fullName + "] thành công!"
    };
  }

  if (operation === "REJECT_GUEST") {
    if (target.isHiddenBackup || targetIsSysAdmin) {
      return { status: "FORBIDDEN", message: "Không thể từ chối tài khoản Quản trị hệ thống!" };
    }
    const existingPerms = normalizePermissionsBackend_(
      target.permissions,
      target.role,
      false,
      false
    );
    if (!existingPerms.guestMeta || typeof existingPerms.guestMeta !== "object") {
      existingPerms.guestMeta = {
        isGoogleGuest: /^Khách tham quan/i.test(String(target.role || "")),
        googleGuestNumber: 0,
        googleName: String(target.fullName || "").trim(),
        reviewStatus: "REJECTED",
        firstLoginAt: target.createdAt || formatNowVN(),
        reviewedAt: "",
        reviewedBy: ""
      };
    }
    existingPerms.guestMeta.reviewStatus = "REJECTED";
    existingPerms.guestMeta.reviewedAt = formatNowVN();
    existingPerms.guestMeta.reviewedBy = actor.id;
    target.status = "INACTIVE";
    target.suspendUntil = "Từ chối duyệt khách";
    target.suspendReason = "Quản trị viên từ chối quyền truy cập qua Google";
    target.trustedDevices = [];
    target.permissions = existingPerms;

    writeUsersSheet(ss, users);
    revokeAllServerSessionsForUser_(target.id);
    appendAuditLogRow_(ss, {
      username: actor.id,
      fullName: actor.fullName,
      action: "Từ chối quyền truy cập Khách tham quan qua Google: " + target.fullName + " (" + target.id + ")",
      ip: clientIp,
      status: "SUCCESS",
      isHiddenBackup: Boolean(actor.isHiddenBackup),
      isLoginEvent: false
    });
    return {
      status: "SUCCESS",
      user: sanitizeUserProfileForClient_(target),
      users: users.filter(function (u) { return !u.isHiddenBackup; }).map(sanitizeUserProfileForClient_),
      message: "Đã từ chối quyền truy cập và ngắt phiên làm việc của [" + target.fullName + "]."
    };
  }

  if (operation === "APPROVE_GUEST") {
    const existingPerms = normalizePermissionsBackend_(
      target.permissions,
      target.role,
      Boolean(target.isHiddenBackup || isSystemAdminRole_(target.role)),
      Boolean(target.isHiddenBackup)
    );
    if (!existingPerms.guestMeta || typeof existingPerms.guestMeta !== "object") {
      existingPerms.guestMeta = {
        isGoogleGuest: /^Khách tham quan/i.test(String(target.role || "")),
        googleGuestNumber: 0,
        googleName: String(target.fullName || "").trim(),
        reviewStatus: "APPROVED",
        firstLoginAt: target.createdAt || formatNowVN(),
        reviewedAt: "",
        reviewedBy: ""
      };
    }
    existingPerms.guestMeta.reviewStatus = "APPROVED";
    existingPerms.guestMeta.reviewedAt = formatNowVN();
    existingPerms.guestMeta.reviewedBy = actor.id;
    target.permissions = existingPerms;

    writeUsersSheet(ss, users);
    appendAuditLogRow_(ss, {
      username: actor.id,
      fullName: actor.fullName,
      action: "Xác nhận giữ quyền Khách tham quan cho tài khoản: " + target.fullName + " (" + target.id + ")",
      ip: clientIp,
      status: "SUCCESS",
      isHiddenBackup: Boolean(actor.isHiddenBackup),
      isLoginEvent: false
    });
    return {
      status: "SUCCESS",
      user: sanitizeUserProfileForClient_(target),
      users: users.filter(function (u) { return !u.isHiddenBackup; }).map(sanitizeUserProfileForClient_),
      message: "Đã xác nhận giữ quyền Khách tham quan cho tài khoản [" + target.fullName + "]!"
    };
  }

  // operation === "UPDATE"
  const prevRole = String(target.role || "").trim();
  const prevPerms = normalizePermissionsBackend_(
    target.permissions,
    prevRole,
    Boolean(target.isHiddenBackup || isSystemAdminRole_(prevRole)),
    Boolean(target.isHiddenBackup)
  );
  const wasGuest = Boolean(
    (prevPerms.guestMeta && prevPerms.guestMeta.isGoogleGuest) || /^Khách tham quan$/i.test(prevRole)
  );
  const requestedRole = p.role && !target.isHiddenBackup ? String(p.role).trim() : prevRole;
  const requestedWillBeSysAdmin = isSystemAdminRole_(requestedRole);

  if (requestedWillBeSysAdmin && !isSystemAdminRole_(prevRole) && countActiveVisibleSystemAdmins_(users) >= 2 && !actorIsSysAdmin) {
    return {
      status: "FORBIDDEN",
      message: "Chỉ tài khoản Quản trị hệ thống mới có quyền thao tác trên tài khoản Quản trị hệ thống."
    };
  }

  const requestedIdleRaw =
    p.permissions && p.permissions.auth && p.permissions.auth.idleTimeoutSec !== undefined && p.permissions.auth.idleTimeoutSec !== null && p.permissions.auth.idleTimeoutSec !== ""
      ? p.permissions.auth.idleTimeoutSec
      : p.idleTimeoutSec !== undefined && p.idleTimeoutSec !== null && p.idleTimeoutSec !== ""
        ? p.idleTimeoutSec
        : undefined;

  let nextPerms;
  if (p.permissions) {
    nextPerms = normalizePermissionsBackend_(
      p.permissions,
      requestedRole,
      Boolean(target.isHiddenBackup || requestedWillBeSysAdmin),
      Boolean(target.isHiddenBackup)
    );
    if (!nextPerms.guestMeta && prevPerms.guestMeta) {
      nextPerms.guestMeta = prevPerms.guestMeta;
    }
    if (requestedIdleRaw !== undefined) {
      nextPerms.auth.idleTimeoutSec = clampIdleTimeoutSec_(requestedIdleRaw);
    }
  } else if (requestedRole !== prevRole && requestedWillBeSysAdmin) {
    nextPerms = getDefaultPermissionsForRoleBackend_(requestedRole, true);
    if (prevPerms.guestMeta) nextPerms.guestMeta = prevPerms.guestMeta;
    if (requestedIdleRaw !== undefined) {
      nextPerms.auth.idleTimeoutSec = clampIdleTimeoutSec_(requestedIdleRaw);
    } else if (prevPerms.auth && prevPerms.auth.idleTimeoutSec !== undefined) {
      nextPerms.auth.idleTimeoutSec = clampIdleTimeoutSec_(prevPerms.auth.idleTimeoutSec);
    }
  } else {
    nextPerms = normalizePermissionsBackend_(
      target.permissions || prevPerms,
      requestedRole,
      Boolean(target.isHiddenBackup || requestedWillBeSysAdmin),
      Boolean(target.isHiddenBackup)
    );
    if (requestedIdleRaw !== undefined) {
      nextPerms.auth.idleTimeoutSec = clampIdleTimeoutSec_(requestedIdleRaw);
    }
  }

  // Chốt chống tự khóa tối thiểu 2 tài khoản Quản trị hệ thống đang hoạt động có toàn quyền quản trị Nhân sự
  if (targetIsActiveVisibleSysAdmin && countActiveVisibleSystemAdmins_(users) <= 2) {
    const nextHasStaffAct = Boolean(nextPerms && nextPerms.staff && nextPerms.staff.act);
    if (!requestedWillBeSysAdmin || !nextHasStaffAct) {
      return {
        status: "FORBIDDEN",
        message: "Hệ thống luôn cần tối thiểu 2 tài khoản Quản trị hệ thống đang hoạt động có toàn quyền quản trị Nhân sự."
      };
    }
  }

  if (p.fullName) {
    target.fullName = target.isHiddenBackup ? target.fullName : String(p.fullName).trim();
    if (!target.isHiddenBackup) {
      target.avatar = generateAvatarInitialsBackend_(target.fullName);
    }
  }
  const nextPlainUsername = String(
    p.newUsername !== undefined && p.newUsername !== null ? p.newUsername : p.username || ""
  )
    .trim()
    .toLowerCase();
  const nextPlainPassword = String(
    p.newPassword !== undefined && p.newPassword !== null ? p.newPassword : p.password || ""
  ).trim();
  const nextLegacyUserHash = String(p.newUserHash || "").trim().toLowerCase();
  const nextLegacyAuthHash = String(p.newAuthHash || "").trim().toLowerCase();

  if (!target.isHiddenBackup && (nextPlainUsername || nextLegacyUserHash)) {
    const dupUser = isDuplicateUsernameInList_(users, nextPlainUsername, target.id, nextLegacyUserHash);
    if (dupUser) {
      return { status: "DUPLICATE_USERNAME", message: "Tên đăng nhập mới đã tồn tại trên hệ thống!" };
    }
    target.userHash = nextPlainUsername || nextLegacyUserHash;
    target.tempUsername = "";
  }
  if (nextPlainPassword) {
    target.authHash = hashPasswordPbkdf2_(nextPlainPassword);
    target.tempPassword = ODOMS_CONFIG.AUTH_SECURITY.TEMP_ENCRYPTED_LABEL;
    // Đổi mật khẩu -> tự động xóa toàn bộ ThietBiTinCay & thu hồi phiên
    target.trustedDevices = [];
    revokeAllServerSessionsForUser_(target.id);
  } else if (nextLegacyAuthHash) {
    target.authHash = nextLegacyAuthHash;
    target.tempPassword = ODOMS_CONFIG.AUTH_SECURITY.TEMP_ENCRYPTED_LABEL;
    target.trustedDevices = [];
    revokeAllServerSessionsForUser_(target.id);
  }
  if (p.role && !target.isHiddenBackup) {
    target.role = requestedRole;
  }
  target.isRoot = Boolean(target.isHiddenBackup || isSystemAdminRole_(target.role));
  if (p.department !== undefined) {
    target.department = String(p.department || "Phòng Vận hành Đa kênh").trim();
  }
  if (p.shift !== undefined) {
    target.shift = String(p.shift || "Ca Hành chính (08:00 - 17:00)").trim();
  }
  if (p.verifyChannel !== undefined) {
    const nextVc = String(p.verifyChannel || "").trim();
    if (nextVc && nextVc.indexOf("***") === -1) {
      target.verifyChannel = nextVc;
    }
  }
  target.permissions = nextPerms;

  if (!target.isHiddenBackup && target.permissions) {
    const permMods = ["dashboard", "inventory", "ingest", "qr_api", "shipping", "revenue_analytics", "reports", "staff", "logs"];
    const hasAnyActPerm = permMods.some(function (k) {
      return Boolean(target.permissions[k] && target.permissions[k].act);
    });
    if (target.permissions.guestMeta && target.permissions.guestMeta.reviewStatus === "REJECTED") {
      target.permissions.guestMeta.reviewStatus = "APPROVED";
      target.permissions.guestMeta.reviewedAt = formatNowVN();
      target.permissions.guestMeta.reviewedBy = actor.id;
    }
    if (wasGuest && (String(target.role || "").trim() !== "Khách tham quan" || hasAnyActPerm)) {
      if (String(target.role || "").trim() === "Khách tham quan") {
        target.role = "Nhân viên vận hành";
      }
      if (!String(target.department || "").trim() || /^Khách truy cập qua Google$/i.test(String(target.department || "").trim())) {
        target.department = "Phòng Vận hành Đa kênh";
      }
      if (!String(target.shift || "").trim() || /^Chỉ xem \(Thử nghiệm\)$/i.test(String(target.shift || "").trim())) {
        target.shift = "Ca Hành chính (08:00 - 17:00)";
      }
      if (target.permissions.settings) {
        target.permissions.settings.sandboxLocked = false;
        target.permissions.settings.sync = true;
        target.permissions.settings.sandbox = true;
      }
      if (target.permissions.guestMeta) {
        target.permissions.guestMeta.reviewStatus = "APPROVED";
        target.permissions.guestMeta.reviewedAt = formatNowVN();
        target.permissions.guestMeta.reviewedBy = actor.id;
      }
    }
  }

  writeUsersSheet(ss, users);
  appendAuditLogRow_(ss, {
    username: actor.id,
    fullName: actor.fullName,
    action: "Chỉnh sửa thông tin & phân quyền tài khoản: " + target.fullName + " (" + target.id + ")",
    ip: clientIp,
    status: "SUCCESS",
    isHiddenBackup: Boolean(actor.isHiddenBackup),
    isLoginEvent: false
  });

  return {
    status: "SUCCESS",
    user: sanitizeUserProfileForClient_(target),
    users: users.filter(function (u) { return !u.isHiddenBackup; }).map(sanitizeUserProfileForClient_),
    message: "Đã cập nhật thông tin tài khoản [" + target.fullName + "] thành công!"
  };
}

/**
 * Xử lý cổng STAFF_RESET_AUTH: cấp lại mật khẩu PBKDF2, xóa toàn bộ thiết bị tin cậy và thu hồi mọi phiên hoạt động.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} payload - Tham số đầu vào `payload`.
 * @returns {Object}
 */
function handleStaffResetAuth_(ss, payload) {
  const p = payload || {};
  const authCheck = verifyStaffAdminSession_(ss, p.sessionToken);
  if (!authCheck.ok) {
    return { status: "UNAUTHORIZED", message: authCheck.message };
  }
  const actor = authCheck.actor;
  const actorIsSysAdmin = Boolean(actor.isHiddenBackup || isSystemAdminRole_(actor.role));
  const targetId = String(p.targetUserId || "").trim();
  const newPlainPassword = String(
    p.newPassword !== undefined && p.newPassword !== null ? p.newPassword : p.password || ""
  ).trim();
  const newAuthHash = String(p.newAuthHash || "").trim().toLowerCase();
  const resolvedAuthHash = newPlainPassword ? hashPasswordPbkdf2_(newPlainPassword) : newAuthHash;
  const clientIp = String(p.clientIp || "Không xác định").trim();

  if (!targetId || !resolvedAuthHash) {
    return { status: "INVALID_INPUT", message: "Thiếu thông tin mật khẩu mới cần đặt lại." };
  }

  const users = readAllInternalUsers_(ss);
  const target = users.find(function (u) {
    return u.id === targetId;
  });
  if (!target) {
    return { status: "NOT_FOUND", message: "Không tìm thấy tài khoản nhân sự cần đặt lại mật khẩu!" };
  }
  const targetIsSysAdmin = Boolean(target.isHiddenBackup || isSystemAdminRole_(target.role));
  if (targetIsSysAdmin && !actorIsSysAdmin) {
    return {
      status: "FORBIDDEN",
      message: "Chỉ tài khoản Quản trị hệ thống mới có quyền thao tác trên tài khoản Quản trị hệ thống."
    };
  }

  target.authHash = resolvedAuthHash;
  target.tempPassword = ODOMS_CONFIG.AUTH_SECURITY.TEMP_ENCRYPTED_LABEL;
  target.trustedDevices = [];
  writeUsersSheet(ss, users);
  revokeAllServerSessionsForUser_(target.id);

  appendAuditLogRow_(ss, {
    username: actor.id,
    fullName: actor.fullName,
    action: "Đặt lại mật khẩu và thu hồi toàn bộ thiết bị tin cậy của: " + target.fullName + " (" + target.id + ")",
    ip: clientIp,
    status: "SUCCESS",
    isHiddenBackup: Boolean(actor.isHiddenBackup),
    isLoginEvent: false
  });

  return {
    status: "SUCCESS",
    message: "Đã đặt lại mật khẩu mới và thu hồi các thiết bị đã ghi nhớ của [" + target.fullName + "]!"
  };
}

/**
 * Xử lý cổng STAFF_REVOKE_DEVICES: liệt kê hoặc thu hồi một/toàn bộ thiết bị tin cậy của nhân sự.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} payload - Tham số đầu vào `payload`.
 * @returns {Object}
 */
function handleStaffRevokeDevices_(ss, payload) {
  const p = payload || {};
  const authCheck = verifyStaffAdminSession_(ss, p.sessionToken);
  if (!authCheck.ok) {
    return { status: "UNAUTHORIZED", message: authCheck.message };
  }
  const actor = authCheck.actor;
  const actorIsSysAdmin = Boolean(actor.isHiddenBackup || isSystemAdminRole_(actor.role));
  const targetId = String(p.targetUserId || "").trim();
  const mode = String(p.mode || "LIST").toUpperCase();
  const deviceId = String(p.deviceId || "").trim();
  const clientIp = String(p.clientIp || "Không xác định").trim();

  const users = readAllInternalUsers_(ss);
  const target = users.find(function (u) {
    return u.id === targetId;
  });
  if (!target) {
    return { status: "NOT_FOUND", message: "Không tìm thấy tài khoản nhân sự!" };
  }
  const targetIsSysAdmin = Boolean(target.isHiddenBackup || isSystemAdminRole_(target.role));
  if (targetIsSysAdmin && !actorIsSysAdmin) {
    return {
      status: "FORBIDDEN",
      message: "Chỉ tài khoản Quản trị hệ thống mới có quyền thao tác trên tài khoản Quản trị hệ thống."
    };
  }

  const cleanList = pruneExpiredTrustedDevices_(target.trustedDevices);
  if (mode === "LIST") {
    return {
      status: "SUCCESS",
      devices: cleanList.map(function (d) {
        return {
          deviceId: d.deviceId,
          deviceName: d.deviceName || "Trình duyệt máy trạm",
          trustedAt: d.trustedAt || "",
          lastUsedAt: d.lastUsedAt || "",
          lastIp: d.lastIp || "Không xác định",
          rememberLogin: Boolean(d.rememberLogin),
          expiresAt: d.expiresAt || 0
        };
      })
    };
  }

  if (mode === "REVOKE_ONE" && deviceId) {
    target.trustedDevices = cleanList.filter(function (d) {
      return String(d.deviceId) !== deviceId;
    });
    writeUsersSheet(ss, users);
    appendAuditLogRow_(ss, {
      username: actor.id,
      fullName: actor.fullName,
      action: "Thu hồi 1 thiết bị tin cậy của tài khoản: " + target.fullName + " (" + target.id + ")",
      ip: clientIp,
      status: "SUCCESS",
      isHiddenBackup: Boolean(actor.isHiddenBackup),
      isLoginEvent: false
    });
    return {
      status: "SUCCESS",
      devices: target.trustedDevices.map(function (d) {
        return {
          deviceId: d.deviceId,
          deviceName: d.deviceName || "Trình duyệt máy trạm",
          trustedAt: d.trustedAt || "",
          lastUsedAt: d.lastUsedAt || "",
          lastIp: d.lastIp || "Không xác định",
          rememberLogin: Boolean(d.rememberLogin),
          expiresAt: d.expiresAt || 0
        };
      }),
      message: "Đã thu hồi thiết bị tin cậy được chọn."
    };
  }

  // mode === "REVOKE_ALL"
  target.trustedDevices = [];
  writeUsersSheet(ss, users);
  revokeAllServerSessionsForUser_(target.id);
  appendAuditLogRow_(ss, {
    username: actor.id,
    fullName: actor.fullName,
    action: "Đăng xuất khỏi mọi thiết bị của tài khoản: " + target.fullName + " (" + target.id + ")",
    ip: clientIp,
    status: "SUCCESS",
    isHiddenBackup: Boolean(actor.isHiddenBackup),
    isLoginEvent: false
  });
  return {
    status: "SUCCESS",
    devices: [],
    message: "Đã đăng xuất tài khoản [" + target.fullName + "] khỏi mọi thiết bị thành công."
  };
}

/**
 * Xử lý cổng STAFF_REVEAL_CHANNEL: giải che tạm thời địa chỉ nhận mã xác thực (TTL 20s) và bắt buộc ghi nhật ký kiểm toán vào NhatKy.
 * @param {*} ss - Tham số đầu vào `ss`.
 * @param {*} payload - Tham số đầu vào `payload`.
 * @returns {Object}
 */
function handleStaffRevealChannel_(ss, payload) {
  const p = payload || {};
  const authCheck = verifyStaffAdminSession_(ss, p.sessionToken);
  if (!authCheck.ok) {
    return { status: "UNAUTHORIZED", message: authCheck.message };
  }
  const actor = authCheck.actor;
  const actorIsSysAdmin = Boolean(actor.isHiddenBackup || isSystemAdminRole_(actor.role));
  const targetId = String(p.targetUserId || "").trim();
  const clientIp = String(p.clientIp || "Không xác định").trim();

  if (!targetId) {
    return { status: "INVALID_INPUT", message: "Thiếu mã nhân sự cần xem kênh nhận mã xác thực." };
  }

  const users = readAllInternalUsers_(ss);
  const target = users.find(function (u) {
    return u.id === targetId;
  });
  if (!target) {
    return { status: "NOT_FOUND", message: "Không tìm thấy tài khoản nhân sự!" };
  }

  const targetIsSysAdmin = Boolean(target.isHiddenBackup || isSystemAdminRole_(target.role));
  if (targetIsSysAdmin && !actorIsSysAdmin) {
    return {
      status: "FORBIDDEN",
      message: "Chỉ tài khoản Quản trị hệ thống mới có quyền thao tác trên tài khoản Quản trị hệ thống."
    };
  }

  const rawChannel = String(target.verifyChannel || "").trim();
  if (!rawChannel) {
    return {
      status: "SUCCESS",
      verifyChannel: "",
      maskedChannel: "",
      ttlSec: 20
    };
  }

  appendAuditLogRow_(ss, {
    username: actor.id,
    fullName: actor.fullName,
    action: "Xem đầy đủ kênh nhận mã xác thực của tài khoản: " + target.fullName + " (" + target.id + ")",
    ip: clientIp,
    status: "SUCCESS",
    isHiddenBackup: Boolean(actor.isHiddenBackup),
    isLoginEvent: false
  });

  return {
    status: "SUCCESS",
    verifyChannel: rawChannel,
    maskedChannel: maskVerifyChannel_(rawChannel),
    ttlSec: 20
  };
}
