// ============================================================================
// BỘ XỬ LÝ NGHIỆP VỤ LÕI ODOMS & QUẢN TRỊ TÀI KHOẢN (OMSEngine & UserAuthManager)
// Lưu trữ tại: S:\HTTT\01_ODOMS_WEB_APP\js\oms_engine.js
// ============================================================================

// ============================================================================
// HÀM BĂM SHA-256 THUẦN JAVASCRIPT (CHUẨN UTF-8, CHẠY ỔN ĐỊNH TRÊN file:///)
// ============================================================================
/**
 * Băm chuỗi UTF-8 theo thuật toán SHA-256 thuần JavaScript (hỗ trợ cả giao thức file:/// không cần crypto.subtle).
 * @param {*} inputStr - Tham số đầu vào `inputStr`.
 * @returns {string}
 */
window.odomsSha256Hex = function odomsSha256Hex(inputStr) {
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

  const rotr = (v, n) => (v >>> n) | (v << (32 - n));
  const W = new Array(64);
  for (let offset = 0; offset < bytes.length; offset += 64) {
    for (let t = 0; t < 16; t++) {
      const b = offset + t * 4;
      W[t] = ((bytes[b] << 24) | (bytes[b + 1] << 16) | (bytes[b + 2] << 8) | bytes[b + 3]) >>> 0;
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
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  return H.map((w) => ("00000000" + w.toString(16)).slice(-8)).join("");
};

// ============================================================================
// BẢNG QUYỀN CHI TIẾT CHUẨN 6 VAI TRÒ ODOMS
// ============================================================================
window.ODOMS_STANDARD_ROLES = [
  "Quản trị hệ thống",
  "Chuyên viên Vận hành",
  "Chuyên viên Điều phối",
  "Quản lý kho",
  "Nhân viên Vận đơn / Đóng gói",
  "Chuyên viên Giao nhận / Vận chuyển",
  "Chuyên viên Phân tích & Báo cáo"
];

/**
 * Kiểm tra chuỗi vai trò có thuộc cấp bậc Quản trị hệ thống hay không.
 * @param {*} role - Tham số đầu vào `role`.
 * @returns {boolean}
 */
window.isSystemAdminRole = function isSystemAdminRole(role) {
  return String(role || "").trim().toLowerCase() === "quản trị hệ thống";
};

window.ODOMS_PERM_MODULES = [
  { key: "dashboard", label: "Tổng Quan", defaultView: true },
  { key: "inventory", label: "Kho", defaultView: true },
  { key: "ingest", label: "Tiếp nhận / Gom đơn", defaultView: true },
  { key: "qr_api", label: "Vận đơn", defaultView: true },
  { key: "shipping", label: "Vận chuyển đơn", defaultView: true },
  { key: "revenue_analytics", label: "Doanh thu", defaultView: true },
  { key: "reports", label: "Báo cáo", defaultView: true },
  { key: "staff", label: "Nhân sự", defaultView: false },
  { key: "logs", label: "Nhật ký", defaultView: false }
];

/**
 * Giới hạn thời gian tự động đăng xuất khi không thao tác trong biên an toàn 5–300 giây.
 * @param {*} val - Tham số đầu vào `val`.
 * @returns {number}
 */
window.clampIdleTimeoutSec = function clampIdleTimeoutSec(val) {
  if (val === undefined || val === null || val === "") {
    return 300;
  }
  const num = Number(val);
  if (!Number.isFinite(num)) {
    return 300;
  }
  return Math.min(300, Math.max(5, Math.round(num)));
};

/**
 * Khởi tạo ma trận phân quyền mặc định (Xem | Thao tác) cho từng vai trò nghiệp vụ ODOMS.
 * @param {*} role - Tham số đầu vào `role`.
 * @param {*} isRoot - Tham số đầu vào `isRoot`.
 * @returns {Object}
 */
window.getDefaultPermissionsForRole = function getDefaultPermissionsForRole(role, isRoot = false) {
  const r = String(role || "").trim();
  if (window.isSystemAdminRole(r)) {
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
      auth: { skipOtpVerify: true, idleTimeoutSec: 300 }
    };
  }
  if (/^Chuyên viên Vận hành$/i.test(r)) {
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
      auth: { skipOtpVerify: false, idleTimeoutSec: 300 }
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
      auth: { skipOtpVerify: false, idleTimeoutSec: 300 }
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
    auth: { skipOtpVerify: false, idleTimeoutSec: 300 }
  };
};

/**
 * Tạo khung ma trận phân quyền tùy chỉnh trống cho tài khoản nhân sự mới.
 * @returns {Object}
 */
window.getEmptyCustomPermissions = function getEmptyCustomPermissions() {
  return {
    dashboard: { view: false, act: false },
    inventory: { view: false, act: false },
    ingest: { view: false, act: false },
    qr_api: { view: false, act: false },
    shipping: { view: false, act: false },
    revenue_analytics: { view: false, act: false },
    reports: { view: false, act: false },
    staff: { view: false, act: false },
    logs: { view: false, act: false },
    settings: { view: true, theme: true, sandbox: true, sandboxLocked: false, sync: false, cloudUrl: false, channels: false },
    auth: { skipOtpVerify: false, idleTimeoutSec: 300 }
  };
};

/**
 * Chuẩn hóa và hợp nhất đối tượng phân quyền chi tiết (9 phân hệ + 6 mục Cài đặt + cấu hình xác thực).
 * @param {*} raw - Tham số đầu vào `raw`.
 * @param {*} role - Tham số đầu vào `role`.
 * @param {*} isRoot - Tham số đầu vào `isRoot`.
 * @param {*} isHiddenBackup - Tham số đầu vào `isHiddenBackup`.
 * @returns {Object}
 */
window.normalizeUserPermissions = function normalizeUserPermissions(raw, role, isRoot = false, isHiddenBackup = false) {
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
  const effectiveRoot = Boolean(isHiddenBackup || window.isSystemAdminRole(role) || isRoot);
  const defaults = window.getDefaultPermissionsForRole(role, effectiveRoot);
  if (!parsed || typeof parsed !== "object") {
    return defaults;
  }
  const out = {};
  window.ODOMS_PERM_MODULES.forEach((m) => {
    const src = parsed[m.key];
    const def = defaults[m.key];
    if (src && typeof src === "object") {
      const act = Boolean(src.act);
      const view = act || Boolean(src.view);
      out[m.key] = { view, act };
    } else {
      out[m.key] = { view: Boolean(def.view), act: Boolean(def.act) };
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
    idleTimeoutSec: window.clampIdleTimeoutSec(aSrc.idleTimeoutSec !== undefined ? aSrc.idleTimeoutSec : aDef.idleTimeoutSec)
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
};

window.ODOMS_GOOGLE_CLIENT_ID = "781585084525-288a3ptcr5hrk0t06gcbd76udtt2d63n.apps.googleusercontent.com";

/**
 * Lớp quản lý định danh, xác thực đa tầng (SHA-256/PBKDF2, OTP 6 số, Google OAuth2, Thiết bị tin cậy 30 ngày), phân quyền RBAC và nhật ký truy cập phía trình duyệt.
 */
class UserAuthManager {
  /**
   * Khởi tạo trạng thái UserAuthManager, dọn dữ liệu chữ rõ cũ, nạp danh sách hồ sơ hiển thị và phiên đăng nhập hiện hành.
   */
  constructor() {
    this.STORAGE_USERS_KEY = "ODOMS_STAFF_PROFILES_V5";
    this.LEGACY_USERS_KEY = "ODOMS_USERS_V3";
    this.STORAGE_LOGS_KEY = "ODOMS_ACCESS_LOGS_V3";
    this.STORAGE_LOGS_CLEAN_FLAG = "ODOMS_LOGS_CLEANED_V5";
    this.SESSION_USER_KEY = "ODOMS_ACTIVE_SESSION_V3";
    this.DEVICE_ID_KEY = "ODOMS_DEVICE_ID_V5";
    this.TRUSTED_DEVICE_KEY = "ODOMS_TRUSTED_DEVICE_V5";
    this.IP_CACHE_KEY = "ODOMS_CLIENT_IP_CACHE_V1";
    this.IP_CACHE_TTL_MS = 10 * 60 * 1000;
    this.GOOGLE_CLIENT_ID = window.ODOMS_GOOGLE_CLIENT_ID;

    this.purgeLegacyPlaintextUsers();
    this.users = this.loadUsers();
    this.accessLogs = this.loadAccessLogs();
    this.currentUser = this.loadActiveSession();
    this.currentNetworkAddress = "Không xác định";
    this._ipLookupPromise = null;
  }

  /**
   * Xóa sạch các bản ghi tài khoản chữ rõ đời cũ còn sót trong LocalStorage để đảm bảo an toàn bảo mật trình duyệt.
   * @returns {void}
   */
  purgeLegacyPlaintextUsers() {
    try {
      if (localStorage.getItem(this.LEGACY_USERS_KEY) !== null) {
        localStorage.removeItem(this.LEGACY_USERS_KEY);
      }
      const legacySessionKey = ["ODOMS", "SESSION", "USER"].join("_");
      if (localStorage.getItem(legacySessionKey) !== null) {
        localStorage.removeItem(legacySessionKey);
      }
    } catch (e) {}
  }

  /**
   * Lấy hoặc khởi tạo mã định danh thiết bị (Device ID) bền vững trên trình duyệt phục vụ kiểm tra thiết bị tin cậy.
   * @returns {string}
   */
  getDeviceId() {
    try {
      let id = localStorage.getItem(this.DEVICE_ID_KEY);
      if (!id) {
        id = "DEV-" + window.odomsSha256Hex(Date.now() + ":" + Math.random()).slice(0, 16);
        localStorage.setItem(this.DEVICE_ID_KEY, id);
      }
      return id;
    } catch (e) {
      if (!this._fallbackDeviceId) {
        this._fallbackDeviceId = "DEV-" + window.odomsSha256Hex(String(Date.now())).slice(0, 16);
      }
      return this._fallbackDeviceId;
    }
  }

  /**
   * Đọc thông tin tên trình duyệt và hệ điều hành làm nhãn hiển thị cho thiết bị đăng nhập.
   * @returns {string}
   */
  getDeviceLabel() {
    try {
      const ua = (typeof navigator !== "undefined" && navigator.userAgent) || "";
      if (/Edg\//i.test(ua)) return "Trình duyệt Edge trên máy trạm";
      if (/Chrome\//i.test(ua)) return "Trình duyệt Chrome trên máy trạm";
      if (/Firefox\//i.test(ua)) return "Trình duyệt Firefox trên máy trạm";
      if (/Safari\//i.test(ua)) return "Trình duyệt Safari trên máy trạm";
    } catch (e) {}
    return "Trình duyệt máy trạm ODOMS";
  }

  /**
   * Đọc bản ghi thiết bị tin cậy (hạn 30 ngày) đang lưu trong LocalStorage phục vụ đăng nhập 1 chạm.
   * @returns {Object|null}
   */
  getTrustedDeviceRecord() {
    try {
      const raw = localStorage.getItem(this.TRUSTED_DEVICE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.userId || !parsed.deviceTrustToken) return null;
      if (parsed.expiresAt && Number(parsed.expiresAt) > 0 && Number(parsed.expiresAt) <= Date.now()) {
        localStorage.removeItem(this.TRUSTED_DEVICE_KEY);
        return null;
      }
      return parsed;
    } catch (e) {
      return null;
    }
  }

  /**
   * Lưu thông tin thiết bị tin cậy sau khi xác thực OTP thành công vào LocalStorage.
   * @param {*} rec - Tham số đầu vào `rec`.
   * @returns {void}
   */
  saveTrustedDeviceRecord(rec) {
    try {
      if (rec && rec.userId && rec.deviceTrustToken) {
        localStorage.setItem(
          this.TRUSTED_DEVICE_KEY,
          JSON.stringify({
            userId: rec.userId,
            fullName: rec.fullName || "Nhân sự ODOMS",
            avatar: rec.avatar || "NS",
            role: rec.role || "",
            maskedChannel: rec.maskedChannel || "",
            deviceId: this.getDeviceId(),
            deviceTrustToken: rec.deviceTrustToken,
            expiresAt: rec.expiresAt || Date.now() + 30 * 24 * 60 * 60 * 1000
          })
        );
      } else {
        localStorage.removeItem(this.TRUSTED_DEVICE_KEY);
      }
    } catch (e) {}
  }

  /**
   * Xóa bản ghi thiết bị tin cậy khỏi LocalStorage khi người dùng đổi tài khoản hoặc hủy ghi nhớ.
   * @returns {void}
   */
  clearTrustedDeviceRecord() {
    this.saveTrustedDeviceRecord(null);
  }

  /**
   * Làm sạch hồ sơ nhân sự phía trình duyệt, loại bỏ tuyệt đối trường nhạy cảm và chuẩn hóa ma trận phân quyền.
   * @param {*} u - Tham số đầu vào `u`.
   * @returns {Object}
   */
  sanitizeClientProfile(u) {
    if (!u || typeof u !== "object") return null;
    const isHidden = Boolean(u.isHiddenBackup);
    const roleStr = String(u.role || "Chuyên viên Điều phối").trim();
    const isRoot = Boolean(isHidden || window.isSystemAdminRole(roleStr));
    const fullName = isHidden ? "Quản trị hệ thống" : String(u.fullName || "").trim();
    const rawUsername = isHidden ? "" : String(u.username || "").trim().toLowerCase();
    const rawScheme = String(u.passwordScheme || "").trim().toUpperCase();
    const validScheme =
      rawScheme === "PBKDF2_SHA512" || rawScheme === "LEGACY_SHA256" || rawScheme === "GOOGLE_ONLY" ? rawScheme : "";
    return {
      id: String(u.id || "").trim(),
      username: rawUsername,
      usernameLegacyHashed: isHidden ? false : Boolean(u.usernameLegacyHashed),
      passwordScheme: validScheme,
      fullName,
      avatar: isHidden ? "AD" : String(u.avatar || this.generateAvatarInitials(fullName)),
      role: roleStr,
      department: String(u.department || "Phòng Vận hành Đa kênh").trim(),
      shift: String(u.shift || "Ca Hành chính (08:00 - 17:00)").trim(),
      status: String(u.status || "ACTIVE").toUpperCase(),
      isRoot,
      isHiddenBackup: isHidden,
      verifyChannelMasked: String(u.verifyChannelMasked || "").trim(),
      trustedDeviceCount: Number(u.trustedDeviceCount || 0),
      permissions: window.normalizeUserPermissions(u.permissions, roleStr, isRoot, isHidden),
      suspendUntil: String(u.suspendUntil || "").trim(),
      suspendReason: String(u.suspendReason || "").trim(),
      createdAt: String(u.createdAt || "").trim()
    };
  }

  /**
   * Tải danh sách hồ sơ nhân sự hiển thị từ LocalStorage hoặc khởi tạo dự phòng từ DEFAULT_OMS_STAFF_PROFILES.
   * @returns {Array<Object>}
   */
  loadUsers() {
    const fallbackDefaults = (window.DEFAULT_OMS_STAFF_PROFILES || window.DEFAULT_OMS_USERS || []).map((u) =>
      this.sanitizeClientProfile(u)
    );
    try {
      const raw = localStorage.getItem(this.STORAGE_USERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const clean = parsed
            .map((u) => this.sanitizeClientProfile(u))
            .filter((u) => u && u.id && !u.isHiddenBackup);
          if (clean.length >= 1) {
            return clean;
          }
        }
      }
    } catch (e) {
      console.warn("Bộ nhớ trình duyệt không khả dụng, dùng hồ sơ mặc định:", e);
    }
    this.saveUsers(fallbackDefaults, { skipCloudSync: true });
    return fallbackDefaults;
  }

  /**
   * Lưu danh sách hồ sơ nhân sự đã làm sạch vào LocalStorage.
   * @param {*} usersList - Tham số đầu vào `usersList`.
   * @returns {void}
   */
  saveUsers(usersList) {
    const clean = (Array.isArray(usersList) ? usersList : this.users || [])
      .map((u) => this.sanitizeClientProfile(u))
      .filter((u) => u && !u.isHiddenBackup);
    this.users = clean;
    if (window.cloudSync && window.cloudSync.isSandboxMode) {
      return;
    }
    try {
      localStorage.setItem(this.STORAGE_USERS_KEY, JSON.stringify(this.users));
    } catch (e) {}
  }

  /**
   * Lọc bỏ các bản ghi nhật ký cũ không hợp lệ hoặc trùng định dạng trước khi hiển thị.
   * @param {*} rawList - Tham số đầu vào `rawList`.
   * @returns {Array<Object>}
   */
  cleanLegacyAccessLogsList(rawList) {
    const legacyUserHash = "1db41e2d5e6c8278d36e6a04d5e6d110d4752083091f6044d0b55e3f14e3c177";
    const legacyNameHash = "28c8afadd5e215ee7bde9437696a3747d58408f43d86ee43783634279307df10";
    return (Array.isArray(rawList) ? rawList : []).filter((l) => {
      if (!l) return false;
      const uStr = String(l.username || "").trim().toLowerCase();
      const nStr = String(l.fullName || "").trim().toLowerCase();
      const aStr = String(l.action || "").trim().toLowerCase();
      if (
        (uStr && window.odomsSha256Hex(uStr) === legacyUserHash) ||
        (nStr && window.odomsSha256Hex(nStr) === legacyNameHash)
      ) {
        return false;
      }
      if (
        (l.isHiddenBackup === true || uStr === "sys-admin") &&
        (l.isLoginEvent === true || /đăng nhập|đăng xuất|xác thực phiên/i.test(aStr))
      ) {
        return false;
      }
      return true;
    });
  }

  /**
   * Tải danh sách nhật ký truy cập và thao tác bảo mật từ LocalStorage (tối đa 100 bản ghi).
   * @returns {Array<Object>}
   */
  loadAccessLogs() {
    try {
      const raw = localStorage.getItem(this.STORAGE_LOGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const cleaned = this.cleanLegacyAccessLogsList(parsed);
        if (!localStorage.getItem(this.STORAGE_LOGS_CLEAN_FLAG) || cleaned.length !== (parsed || []).length) {
          localStorage.setItem(this.STORAGE_LOGS_CLEAN_FLAG, "1");
          localStorage.setItem(this.STORAGE_LOGS_KEY, JSON.stringify(cleaned));
        }
        return cleaned;
      }
    } catch (e) {}
    const initialLogs = [
      {
        id: "LOG-INIT-1",
        time: this.formatNow(),
        username: "USR-001",
        fullName: "Đỗ Thị Thuỳ Dung",
        role: "Chuyên viên Vận hành",
        action: "Khởi tạo hệ thống ODOMS & Cấu hình tồn kho",
        ip: "Không xác định",
        status: "SUCCESS"
      }
    ];
    this.saveAccessLogs(initialLogs, { skipCloudSync: true });
    return initialLogs;
  }

  /**
   * Lưu danh sách nhật ký truy cập xuống LocalStorage và tùy chọn kích hoạt đồng bộ đám mây.
   * @param {*} logsList - Tham số đầu vào `logsList`.
   * @param {*} options - Tham số đầu vào `options`.
   * @returns {void}
   */
  saveAccessLogs(logsList, options = {}) {
    this.accessLogs = this.cleanLegacyAccessLogsList(logsList || this.accessLogs);
    const isSandbox = Boolean(window.cloudSync && window.cloudSync.isSandboxMode);
    if (isSandbox) {
      return;
    }
    try {
      localStorage.setItem(this.STORAGE_LOGS_KEY, JSON.stringify(this.accessLogs));
      if (!options.skipCloudSync && window.cloudSync && !window.cloudSync.isPulling) {
        window.cloudSync.scheduleCloudPush("AUDIT_LOGS_SYNC");
      }
    } catch (e) {}
  }

  /**
   * Khôi phục phiên đăng nhập hiện hành từ SessionStorage khi người dùng tải lại trang (F5).
   * @returns {Object|null}
   */
  loadActiveSession() {
    try {
      const raw = sessionStorage.getItem(this.SESSION_USER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const tok = String((parsed && parsed.sessionToken) || "").trim();
        if (parsed && parsed.id && tok) {
          const clean = this.sanitizeClientProfile(parsed);
          clean.sessionToken = tok;
          return clean;
        }
      }
    } catch (e) {}
    return null;
  }

  /**
   * Lưu hồ sơ phiên đăng nhập kèm sessionToken vào SessionStorage.
   * @param {*} user - Tham số đầu vào `user`.
   * @param {*} sessionToken - Tham số đầu vào `sessionToken`.
   * @returns {void}
   */
  saveActiveSession(user, sessionToken = "") {
    if (user && user.id) {
      const clean = this.sanitizeClientProfile(user);
      clean.sessionToken = String(sessionToken || user.sessionToken || "").trim();
      this.currentUser = clean;
      try {
        sessionStorage.setItem(this.SESSION_USER_KEY, JSON.stringify(clean));
      } catch (e) {}
    } else {
      this.currentUser = null;
      try {
        sessionStorage.removeItem(this.SESSION_USER_KEY);
      } catch (e) {}
    }
  }

  /**
   * Áp dụng phiên đăng nhập hợp lệ sau khi xác thực máy chủ thành công và cập nhật trạng thái người dùng hiện tại.
   * @param {*} userProfile - Tham số đầu vào `userProfile`.
   * @param {*} sessionToken - Tham số đầu vào `sessionToken`.
   * @returns {Object}
   */
  applyAuthenticatedSession(userProfile, sessionToken = "") {
    if (!userProfile || !userProfile.id) return null;
    this.saveActiveSession(userProfile, sessionToken);
    if (!userProfile.isHiddenBackup) {
      const idx = this.users.findIndex((u) => u.id === userProfile.id);
      const cleanProfile = this.sanitizeClientProfile(userProfile);
      if (idx >= 0) {
        this.users[idx] = cleanProfile;
      } else {
        this.users.push(cleanProfile);
      }
      this.saveUsers(this.users);
    }
    return this.currentUser;
  }

  // Lấy 2 chữ cái đầu của 2 từ cuối (đồng nhất cả khi tạo mới và chỉnh sửa)
  /**
   * Sinh ký hiệu viết tắt 2 chữ cái từ họ và tên nhân sự phục vụ hiển thị ảnh đại diện.
   * @param {*} fullName - Tham số đầu vào `fullName`.
   * @returns {string}
   */
  generateAvatarInitials(fullName) {
    if (!fullName) return "NS";
    const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return parts[0].substring(0, 2).toUpperCase();
    }
    const secondLast = parts[parts.length - 2][0] || "";
    const last = parts[parts.length - 1][0] || "";
    return (secondLast + last).toUpperCase();
  }

  /**
   * Định dạng mốc thời gian hiện tại theo chuẩn hiển thị tiếng Việt.
   * @returns {string}
   */
  formatNow() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  /**
   * Đọc địa chỉ IP công khai đã lưu đệm tạm trong SessionStorage để giảm độ trễ gọi API ngoài.
   * @returns {string}
   */
  getCachedClientNetworkAddress() {
    try {
      const raw = sessionStorage.getItem(this.IP_CACHE_KEY);
      if (!raw) return "";
      const parsed = JSON.parse(raw);
      const ipStr = String((parsed && parsed.ip) || "").trim();
      const fetchedAt = Number((parsed && parsed.fetchedAt) || 0);
      if (
        /^[\da-fA-F.:]{3,45}$/.test(ipStr) &&
        fetchedAt > 0 &&
        Date.now() - fetchedAt < this.IP_CACHE_TTL_MS
      ) {
        return ipStr;
      }
    } catch (e) {}
    return "";
  }

  /**
   * Lưu đệm địa chỉ IP công khai vừa tra cứu vào SessionStorage.
   * @param {*} ipStr - Tham số đầu vào `ipStr`.
   * @returns {void}
   */
  saveCachedClientNetworkAddress(ipStr) {
    const cleanIp = String(ipStr || "").trim();
    if (!/^[\da-fA-F.:]{3,45}$/.test(cleanIp)) return false;
    try {
      sessionStorage.setItem(
        this.IP_CACHE_KEY,
        JSON.stringify({ ip: cleanIp, fetchedAt: Date.now() })
      );
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * Tải trước địa chỉ IP công khai chạy nền ngay khi mở màn hình đăng nhập.
   * @returns {void}
   */
  prefetchClientNetworkAddress() {
    const cached = this.getCachedClientNetworkAddress();
    if (cached) {
      this.currentNetworkAddress = cached;
      return Promise.resolve(cached);
    }
    return this.fetchClientNetworkAddress(1500).catch(() => "Không xác định");
  }

  /**
   * Gọi External API (https://api.ipify.org?format=json) để lấy địa chỉ mạng công khai phục vụ ghi nhật ký và kiểm tra IP tĩnh.
   * @param {*} timeoutMs - Tham số đầu vào `timeoutMs`.
   * @param {*} forceRefresh - Tham số đầu vào `forceRefresh`.
   * @returns {Promise<string>}
   */
  async fetchClientNetworkAddress(timeoutMs = 1500, forceRefresh = false) {
    if (!forceRefresh) {
      const cached = this.getCachedClientNetworkAddress();
      if (cached) {
        this.currentNetworkAddress = cached;
        return cached;
      }
    }
    if (typeof fetch !== "function") {
      return "Không xác định";
    }
    if (this._ipLookupPromise) {
      return this._ipLookupPromise;
    }
    this._ipLookupPromise = (async () => {
      const ctrl = typeof AbortController === "function" ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
      try {
        // [EXTERNAL API] GET https://api.ipify.org?format=json — Tra cứu địa chỉ IP công khai của trình duyệt
        const resp = await fetch("https://api.ipify.org?format=json", {
          method: "GET",
          signal: ctrl ? ctrl.signal : undefined
        });
        if (!resp || !resp.ok) throw new Error("Lookup failed");
        const json = await resp.json();
        const ipStr = String((json && json.ip) || "").trim();
        if (/^[\da-fA-F.:]{3,45}$/.test(ipStr)) {
          this.currentNetworkAddress = ipStr;
          this.saveCachedClientNetworkAddress(ipStr);
          return ipStr;
        }
      } catch (e) {
        // Hết thời gian chờ 1.5 giây hoặc mất mạng -> gán "Không xác định" và tuyệt đối không lưu đệm
      } finally {
        if (timer) clearTimeout(timer);
        this._ipLookupPromise = null;
      }
      this.currentNetworkAddress = "Không xác định";
      return "Không xác định";
    })();
    return this._ipLookupPromise;
  }

  /**
   * Gửi yêu cầu HTTP POST (JSON) tới Google Apps Script Backend cho các cổng xác thực AUTH_* và quản trị nhân sự STAFF_*.
   * @param {*} payload - Tham số đầu vào `payload`.
   * @returns {Promise<Object>}
   */
  async postAuthOrStaffAction(payload) {
    const endpointUrl = window.cloudSync && window.cloudSync.endpointUrl;
    if (!endpointUrl) {
      return {
        status: "NETWORK_ERROR",
        message: "Không thể kết nối máy chủ xác thực, vui lòng kiểm tra đường truyền mạng."
      };
    }
    try {
      // [BACKEND API] Gọi HTTP REST tới Google Apps Script Web App (/exec) đồng bộ/xác thực với Google Sheets
      const response = await fetch(endpointUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
      const resJson = await response.json();
      if (
        resJson &&
        resJson.status === "SESSION_REVOKED" &&
        !String((payload && payload.action) || "").toUpperCase().startsWith("AUTH_")
      ) {
        if (window.AppUI && typeof window.AppUI.handleForcedSessionKickout === "function") {
          window.AppUI.handleForcedSessionKickout(resJson.message);
        } else {
          this.saveActiveSession(null);
        }
      }
      return resJson;
    } catch (err) {
      return {
        status: "NETWORK_ERROR",
        message: "Không thể kết nối máy chủ xác thực, vui lòng kiểm tra đường truyền mạng."
      };
    }
  }

  /**
   * Xác thực tài khoản đăng nhập từ xa qua cổng AUTH_LOGIN (gửi tên đăng nhập/mật khẩu băm SHA-256 và Device ID).
   * @param {*} username - Tham số đầu vào `username`.
   * @param {*} password - Tham số đầu vào `password`.
   * @returns {Promise<Object>}
   */
  async authenticateRemote(username, password) {
    const cleanUser = String(username || "").trim().toLowerCase();
    const cleanPass = String(password || "").trim();
    if (!cleanUser || !cleanPass) {
      return {
        status: "INVALID_CREDENTIALS",
        message: "Vui lòng nhập đầy đủ Tên đăng nhập và Mật khẩu!"
      };
    }
    const clientIp = await this.fetchClientNetworkAddress(1500);
    const res = await this.postAuthOrStaffAction({
      action: "AUTH_LOGIN",
      username: cleanUser,
      password: cleanPass,
      deviceId: this.getDeviceId(),
      deviceName: this.getDeviceLabel(),
      clientIp
    });

    if (res && res.status === "SUCCESS" && res.user) {
      this.applyAuthenticatedSession(res.user, res.sessionToken || "");
      if (!res.user.isHiddenBackup) {
        this.recordAccessLog(
          {
            username: res.user.id,
            fullName: res.user.fullName,
            role: res.user.role,
            action:
              res.authMethod === "OFFICE_IP"
                ? "Đăng nhập thành công qua mạng nội bộ tin cậy"
                : res.authMethod === "OTP_EXEMPT"
                  ? "Đăng nhập thành công (tài khoản được miễn mã xác thực 6 số)"
                  : "Đăng nhập thành công vào hệ thống ODOMS",
            ip: clientIp,
            status: "SUCCESS",
            isLoginEvent: true
          },
          { skipCloudSync: true }
        );
      }
    } else if (res && res.status === "INVALID_CREDENTIALS") {
      this.recordAccessLog(
        {
          username: "Chưa xác thực",
          fullName: "Không xác định",
          role: "Chưa xác thực",
          action: "Đăng nhập thất bại (Sai tên đăng nhập hoặc mật khẩu)",
          ip: clientIp,
          status: "FAILED",
          isLoginEvent: true
        },
        { skipCloudSync: true }
      );
    }
    return res;
  }

  /**
   * Gửi mã xác thực OTP 6 chữ số tới cổng AUTH_VERIFY_OTP (mode VERIFY) để xác minh thiết bị lạ.
   * @param {*} challengeId - Tham số đầu vào `challengeId`.
   * @param {*} code - Tham số đầu vào `code`.
   * @returns {Promise<Object>}
   */
  async verifyOtpRemote(challengeId, code) {
    return this.postAuthOrStaffAction({
      action: "AUTH_VERIFY_OTP",
      mode: "VERIFY",
      challengeId,
      code: String(code || "").trim()
    });
  }

  /**
   * Yêu cầu Backend phát hành và gửi lại mã OTP 6 chữ số mới qua Gmail/Telegram (tôn trọng độ trễ 60 giây).
   * @param {*} challengeId - Tham số đầu vào `challengeId`.
   * @returns {Promise<Object>}
   */
  async resendOtpRemote(challengeId) {
    return this.postAuthOrStaffAction({
      action: "AUTH_VERIFY_OTP",
      mode: "RESEND",
      challengeId
    });
  }

  /**
   * Gửi quyết định tin cậy thiết bị (DECLINE | TRUST_ONLY | TRUST_AND_REMEMBER) kèm pendingTrustToken lên cổng AUTH_VERIFY_OTP.
   * @param {*} pendingTrustToken - Tham số đầu vào `pendingTrustToken`.
   * @param {*} decision - Tham số đầu vào `decision`.
   * @returns {Promise<Object>}
   */
  async confirmTrustRemote(pendingTrustToken, decision) {
    const clientIp = this.currentNetworkAddress || "Không xác định";
    const res = await this.postAuthOrStaffAction({
      action: "AUTH_VERIFY_OTP",
      mode: "CONFIRM_TRUST",
      pendingTrustToken,
      decision,
      deviceId: this.getDeviceId(),
      deviceName: this.getDeviceLabel(),
      clientIp
    });
    if (res && res.status === "SUCCESS" && res.user) {
      this.applyAuthenticatedSession(res.user, res.sessionToken || "");
      if (decision === "TRUST_AND_REMEMBER" && res.deviceTrustToken) {
        this.saveTrustedDeviceRecord({
          userId: res.user.id,
          fullName: res.user.fullName,
          avatar: res.user.avatar,
          role: res.user.role,
          maskedChannel: res.maskedChannel || "",
          deviceTrustToken: res.deviceTrustToken,
          expiresAt: res.trustExpiresAt
        });
      }
      if (!res.user.isHiddenBackup) {
        if (res.auditLogEntry && typeof res.auditLogEntry === "object") {
          const srvLog = Object.assign(
            {
              id: res.auditLogEntry.id || "LOG-" + Date.now(),
              time: res.auditLogEntry.time || this.formatNow(),
              username: res.auditLogEntry.username || res.user.id,
              fullName: res.auditLogEntry.fullName || res.user.fullName,
              role: res.auditLogEntry.role || res.user.role,
              action: res.auditLogEntry.action || "Đăng nhập thành công phiên hiện tại (không lưu thiết bị tin cậy)",
              ip: res.auditLogEntry.ip || clientIp,
              status: res.auditLogEntry.status || "SUCCESS",
              isLoginEvent: true
            },
            res.auditLogEntry
          );
          if (!this.accessLogs.some((l) => l && l.id === srvLog.id)) {
            this.accessLogs.unshift(srvLog);
            if (this.accessLogs.length > 100) this.accessLogs.pop();
            this.saveAccessLogs(this.accessLogs, { skipCloudSync: true });
          }
        } else {
          const logAction =
            decision === "TRUST_AND_REMEMBER"
              ? "Đăng nhập thành công và ghi nhớ thiết bị tin cậy (30 ngày)"
              : decision === "DECLINE"
                ? "Đăng nhập thành công phiên hiện tại (không lưu thiết bị tin cậy)"
                : "Đăng nhập thành công và đánh dấu tin cậy thiết bị mới";
          this.recordAccessLog(
            {
              username: res.user.id,
              fullName: res.user.fullName,
              role: res.user.role,
              action: logAction,
              ip: clientIp,
              status: "SUCCESS",
              isLoginEvent: true
            },
            { skipCloudSync: true }
          );
        }
      }
    } else if (res && res.status === "TRUST_DECLINED") {
      this.clearTrustedDeviceRecord();
    }
    return res;
  }

  /**
   * Hủy mã chờ xác nhận thiết bị tin cậy trên máy chủ khi người dùng quay lại màn hình đăng nhập.
   * @param {*} pendingTrustToken - Tham số đầu vào `pendingTrustToken`.
   * @returns {void}
   */
  cancelPendingTrustRemote(pendingTrustToken) {
    const cleanTok = String(pendingTrustToken || "").trim();
    const endpointUrl = window.cloudSync && window.cloudSync.endpointUrl;
    if (!cleanTok || !endpointUrl || typeof fetch !== "function") return;
    fetch(endpointUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "AUTH_VERIFY_OTP",
        mode: "CONFIRM_TRUST",
        pendingTrustToken: cleanTok,
        decision: "CANCEL",
        deviceId: this.getDeviceId()
      })
    }).catch(() => {});
  }

  /**
   * Thực hiện đăng nhập nhanh 1 chạm bằng deviceTrustToken (còn hạn 30 ngày) qua cổng AUTH_TRUST_LOGIN.
   * @returns {Promise<Object>}
   */
  async trustLoginRemote() {
    const rec = this.getTrustedDeviceRecord();
    if (!rec) {
      return {
        status: "TRUST_INVALID",
        message: "Phiên ghi nhớ trên máy này không hợp lệ. Vui lòng đăng nhập lại."
      };
    }
    const clientIp = await this.fetchClientNetworkAddress(1500);
    const res = await this.postAuthOrStaffAction({
      action: "AUTH_TRUST_LOGIN",
      userId: rec.userId,
      deviceId: this.getDeviceId(),
      deviceTrustToken: rec.deviceTrustToken,
      clientIp
    });
    if (res && res.status === "SUCCESS" && res.user) {
      this.applyAuthenticatedSession(res.user, res.sessionToken || "");
      if (!res.user.isHiddenBackup) {
        this.recordAccessLog(
          {
            username: res.user.id,
            fullName: res.user.fullName,
            role: res.user.role,
            action: "Đăng nhập 1 chạm trên thiết bị đã ghi nhớ",
            ip: clientIp,
            status: "SUCCESS",
            isLoginEvent: true
          },
          { skipCloudSync: true }
        );
      }
    } else if (res && (res.status === "TRUST_REVOKED" || res.status === "TRUST_INVALID")) {
      this.clearTrustedDeviceRecord();
    }
    return res;
  }

  /**
   * Gửi Google ID Token (JWT) nhận từ Google Identity Services lên cổng AUTH_GOOGLE_LOGIN để xác thực phía máy chủ.
   * @param {*} credential - Tham số đầu vào `credential`.
   * @returns {Promise<Object>}
   */
  async authenticateWithGoogleRemote(credential) {
    const idToken = String(credential || "").trim();
    if (!idToken) {
      return {
        status: "INVALID_GOOGLE_CREDENTIAL",
        message: "Thiếu thông tin xác thực từ tài khoản Google. Vui lòng thử lại."
      };
    }
    const clientIp = await this.fetchClientNetworkAddress(1500);
    const res = await this.postAuthOrStaffAction({
      action: "AUTH_GOOGLE_LOGIN",
      idToken,
      clientIp
    });
    if (res && res.status === "SUCCESS" && res.user) {
      this.applyAuthenticatedSession(res.user, res.sessionToken || "");
      if (!res.user.isHiddenBackup) {
        this.recordAccessLog(
          {
            username: res.user.id,
            fullName: res.user.fullName,
            role: res.user.role,
            action: "Đăng nhập thành công qua tài khoản Google",
            ip: clientIp,
            status: "SUCCESS",
            isLoginEvent: true
          },
          { skipCloudSync: true }
        );
      }
    }
    return res;
  }

  /**
   * Gửi thông báo đăng xuất lên cổng AUTH_LOGOUT để thu hồi sessionToken và xóa trạng thái hiện diện trực tuyến.
   * @returns {void}
   */
  logoutRemote() {
    const user = this.currentUser;
    const token = user && user.sessionToken;
    const clientIp = this.currentNetworkAddress || "Không xác định";
    if (user && !user.isHiddenBackup) {
      this.recordAccessLog(
        {
          username: user.id,
          fullName: user.fullName,
          role: user.role,
          action: "Đăng xuất khỏi hệ thống ODOMS",
          ip: clientIp,
          status: "SUCCESS",
          isLoginEvent: true
        },
        { skipCloudSync: true }
      );
    }
    // Xóa tức thì phiên trên sessionStorage (giữ thẻ thiết bị tin cậy) để chuyển màn hình < 100ms
    this.saveActiveSession(null);

    try {
      if (
        typeof window !== "undefined" &&
        window.google &&
        window.google.accounts &&
        window.google.accounts.id &&
        typeof window.google.accounts.id.disableAutoSelect === "function"
      ) {
        window.google.accounts.id.disableAutoSelect();
      }
    } catch (e) {}

    const endpointUrl = window.cloudSync && window.cloudSync.endpointUrl;
    if (token && endpointUrl && typeof fetch === "function") {
      // Chạy ngầm không await và không gắn keepalive: true để an toàn trên file:/// với redirect 302 của Google
      fetch(endpointUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "AUTH_LOGOUT",
          sessionToken: token,
          clientIp
        })
      }).catch(() => {});
    }
  }

  /**
   * Đăng xuất phiên hiện tại trên trình duyệt, xóa SessionStorage và phát tín hiệu thu hồi phiên máy chủ.
   * @returns {void}
   */
  logout() {
    if (this.currentUser && !this.currentUser.isHiddenBackup) {
      this.recordAccessLog(
        {
          username: this.currentUser.id,
          fullName: this.currentUser.fullName,
          role: this.currentUser.role,
          action: "Đăng xuất khỏi hệ thống ODOMS",
          ip: this.currentNetworkAddress || "Không xác định",
          status: "SUCCESS",
          isLoginEvent: true
        },
        { skipCloudSync: true }
      );
    }
    this.saveActiveSession(null);
  }

  // Các cổng quản trị nhân sự tách riêng STAFF_* (luôn gửi sessionToken máy chủ cấp)
  /**
   * Gửi yêu cầu tạo mới tài khoản nhân sự kèm ma trận phân quyền chi tiết qua cổng bảo mật STAFF_CREATE.
   * @param {*} options - Tham số đầu vào `options`.
   * @returns {Promise<Object>}
   */
  async createStaffRemote({ fullName, username, password, role, department, shift, verifyChannel, permissions }) {
    const cleanName = String(fullName || "").trim();
    const cleanUsername = String(username || "").trim().toLowerCase();
    const cleanPassword = String(password || "").trim();
    if (!cleanName || !cleanUsername || !cleanPassword) {
      return { success: false, message: "Vui lòng nhập đầy đủ Họ và tên, Tên đăng nhập và Mật khẩu!" };
    }
    if (cleanUsername.length < 2) {
      return { success: false, message: "Tên đăng nhập phải có ít nhất 2 ký tự!" };
    }
    const sessionToken = this.currentUser && this.currentUser.sessionToken;
    const res = await this.postAuthOrStaffAction({
      action: "STAFF_CREATE",
      sessionToken,
      username: cleanUsername,
      password: cleanPassword,
      fullName: cleanName,
      role: role || "Chuyên viên Điều phối",
      department: department || "Phòng Vận hành Đa kênh",
      shift: shift || "Ca Hành chính (08:00 - 17:00)",
      verifyChannel: String(verifyChannel || "").trim(),
      permissions: window.normalizeUserPermissions(permissions, role, false),
      clientIp: this.currentNetworkAddress || "Không xác định"
    });
    if (res && res.status === "SUCCESS") {
      if (Array.isArray(res.users)) this.saveUsers(res.users);
      this.recordAccessLog(
        {
          username: this.currentUser ? this.currentUser.id : "system",
          fullName: this.currentUser ? this.currentUser.fullName : "Hệ thống",
          role: this.currentUser ? this.currentUser.role : "Quản trị hệ thống",
          action: `Tạo mới tài khoản nhân sự: ${cleanName} (${res.user ? res.user.id : ""})`,
          ip: this.currentNetworkAddress || "Không xác định",
          status: "SUCCESS"
        },
        { skipCloudSync: true }
      );
      return { success: true, user: res.user, message: res.message };
    }
    return { success: false, message: (res && res.message) || "Không thể tạo tài khoản nhân sự mới." };
  }

  /**
   * Cập nhật hồ sơ, vai trò, mật khẩu, tên đăng nhập hoặc ma trận phân quyền nhân sự qua cổng STAFF_UPDATE_PROFILE.
   * @param {*} targetUserId - Tham số đầu vào `targetUserId`.
   * @param {*} updatedData - Tham số đầu vào `updatedData`.
   * @returns {Promise<Object>}
   */
  async updateStaffProfileRemote(targetUserId, updatedData) {
    const sessionToken = this.currentUser && this.currentUser.sessionToken;
    const payload = {
      action: "STAFF_UPDATE_PROFILE",
      operation: "UPDATE",
      sessionToken,
      targetUserId,
      fullName: updatedData.fullName,
      role: updatedData.role,
      department: updatedData.department,
      shift: updatedData.shift,
      verifyChannel: updatedData.verifyChannel,
      permissions: updatedData.permissions,
      clientIp: this.currentNetworkAddress || "Không xác định"
    };
    const newUsername = String(updatedData.username || "").trim().toLowerCase();
    const newPassword = String(updatedData.password || "").trim();
    if (newUsername) {
      payload.newUsername = newUsername;
    }
    if (newPassword) {
      payload.newPassword = newPassword;
    }
    const res = await this.postAuthOrStaffAction(payload);
    if (res && res.status === "SUCCESS") {
      if (Array.isArray(res.users)) this.saveUsers(res.users);
      if (this.currentUser && this.currentUser.id === targetUserId && res.user) {
        this.saveActiveSession(res.user, this.currentUser.sessionToken);
        if (window.AppUI && typeof window.AppUI.refreshIdleTimeoutConfig === "function") {
          window.AppUI.refreshIdleTimeoutConfig();
        }
      }
      this.recordAccessLog(
        {
          username: this.currentUser ? this.currentUser.id : "system",
          fullName: this.currentUser ? this.currentUser.fullName : "Hệ thống",
          role: this.currentUser ? this.currentUser.role : "Quản trị hệ thống",
          action: `Chỉnh sửa thông tin tài khoản: ${res.user ? res.user.fullName : targetUserId} (${targetUserId})`,
          ip: this.currentNetworkAddress || "Không xác định",
          status: "SUCCESS"
        },
        { skipCloudSync: true }
      );
      return { success: true, user: res.user, message: res.message };
    }
    return { success: false, message: (res && res.message) || "Không thể cập nhật thông tin nhân sự." };
  }

  /**
   * Phê duyệt yêu cầu truy cập của tài khoản khách đăng nhập qua Google (operation APPROVE_GUEST).
   * @param {*} targetUserId - Tham số đầu vào `targetUserId`.
   * @returns {Promise<Object>}
   */
  async approveGuestRemote(targetUserId) {
    const cleanTargetId = String(targetUserId || "").trim();
    if (!cleanTargetId) {
      return { success: false, message: "Thiếu mã tài khoản Khách tham quan cần duyệt." };
    }
    const res = await this.postAuthOrStaffAction({
      action: "STAFF_UPDATE_PROFILE",
      operation: "APPROVE_GUEST",
      sessionToken: this.currentUser && this.currentUser.sessionToken,
      targetUserId: cleanTargetId,
      clientIp: this.currentNetworkAddress || "Không xác định"
    });
    if (res && res.status === "SUCCESS") {
      if (Array.isArray(res.users)) this.saveUsers(res.users);
      this.recordAccessLog(
        {
          username: this.currentUser ? this.currentUser.id : "system",
          fullName: this.currentUser ? this.currentUser.fullName : "Hệ thống",
          role: this.currentUser ? this.currentUser.role : "Quản trị hệ thống",
          action: `Xác nhận giữ quyền Khách tham quan cho tài khoản: ${res.user ? res.user.fullName : cleanTargetId} (${cleanTargetId})`,
          ip: this.currentNetworkAddress || "Không xác định",
          status: "SUCCESS"
        },
        { skipCloudSync: true }
      );
      return { success: true, user: res.user, users: this.users, message: res.message };
    }
    return { success: false, message: (res && res.message) || "Không thể duyệt tài khoản Khách tham quan." };
  }

  /**
   * Từ chối và khóa quyền truy cập đối với tài khoản khách đăng nhập qua Google (operation REJECT_GUEST).
   * @param {*} targetUserId - Tham số đầu vào `targetUserId`.
   * @returns {Promise<Object>}
   */
  async rejectGuestRemote(targetUserId) {
    const cleanTargetId = String(targetUserId || "").trim();
    if (!cleanTargetId) {
      return { success: false, message: "Thiếu mã tài khoản Khách tham quan cần từ chối." };
    }
    const res = await this.postAuthOrStaffAction({
      action: "STAFF_UPDATE_PROFILE",
      operation: "REJECT_GUEST",
      sessionToken: this.currentUser && this.currentUser.sessionToken,
      targetUserId: cleanTargetId,
      clientIp: this.currentNetworkAddress || "Không xác định"
    });
    if (res && res.status === "SUCCESS") {
      if (Array.isArray(res.users)) this.saveUsers(res.users);
      this.recordAccessLog(
        {
          username: this.currentUser ? this.currentUser.id : "system",
          fullName: this.currentUser ? this.currentUser.fullName : "Hệ thống",
          role: this.currentUser ? this.currentUser.role : "Quản trị hệ thống",
          action: `Từ chối quyền truy cập Khách tham quan qua Google: ${res.user ? res.user.fullName : cleanTargetId} (${cleanTargetId})`,
          ip: this.currentNetworkAddress || "Không xác định",
          status: "SUCCESS"
        },
        { skipCloudSync: true }
      );
      return { success: true, user: res.user, users: this.users, message: res.message };
    }
    return { success: false, message: (res && res.message) || "Không thể từ chối tài khoản Khách tham quan." };
  }

  /**
   * Đặt lại thông tin đăng nhập/mật khẩu nhân sự và tự động thu hồi toàn bộ thiết bị tin cậy qua cổng STAFF_RESET_AUTH.
   * @param {*} targetUserId - Tham số đầu vào `targetUserId`.
   * @param {*} rawUsernameOrPassword - Tham số đầu vào `rawUsernameOrPassword`.
   * @param {*} newPasswordOpt - Tham số đầu vào `newPasswordOpt`.
   * @returns {Promise<Object>}
   */
  async resetStaffAuthRemote(targetUserId, rawUsernameOrPassword, newPasswordOpt) {
    const cleanPass = String(newPasswordOpt !== undefined ? newPasswordOpt : rawUsernameOrPassword || "").trim();
    if (!cleanPass) {
      return { success: false, message: "Vui lòng nhập mật khẩu mới." };
    }
    const res = await this.postAuthOrStaffAction({
      action: "STAFF_RESET_AUTH",
      sessionToken: this.currentUser && this.currentUser.sessionToken,
      targetUserId,
      newPassword: cleanPass,
      clientIp: this.currentNetworkAddress || "Không xác định"
    });
    if (res && res.status === "SUCCESS") {
      if (this.currentUser && this.currentUser.id === targetUserId) {
        this.clearTrustedDeviceRecord();
      }
      return { success: true, message: res.message };
    }
    return { success: false, message: (res && res.message) || "Không thể đặt lại mật khẩu." };
  }

  /**
   * Kích hoạt lại hoặc tạm khóa tài khoản nhân sự (có thời hạn theo ngày giờ phút hoặc vô thời hạn).
   * @param {*} targetUserId - Tham số đầu vào `targetUserId`.
   * @param {*} targetStatus - Tham số đầu vào `targetStatus`.
   * @param {*} suspendUntil - Tham số đầu vào `suspendUntil`.
   * @param {*} suspendReason - Tham số đầu vào `suspendReason`.
   * @returns {Promise<Object>}
   */
  async toggleStaffStatusRemote(targetUserId, targetStatus, suspendUntil = "", suspendReason = "") {
    const res = await this.postAuthOrStaffAction({
      action: "STAFF_UPDATE_PROFILE",
      operation: "TOGGLE_STATUS",
      sessionToken: this.currentUser && this.currentUser.sessionToken,
      targetUserId,
      status: targetStatus,
      suspendUntil,
      suspendReason,
      clientIp: this.currentNetworkAddress || "Không xác định"
    });
    if (res && res.status === "SUCCESS") {
      if (Array.isArray(res.users)) this.saveUsers(res.users);
      this.recordAccessLog(
        {
          username: this.currentUser ? this.currentUser.id : "system",
          fullName: this.currentUser ? this.currentUser.fullName : "Hệ thống",
          role: this.currentUser ? this.currentUser.role : "Quản trị hệ thống",
          action: res.message || `Cập nhật trạng thái nhân sự ${targetUserId}`,
          ip: this.currentNetworkAddress || "Không xác định",
          status: "SUCCESS"
        },
        { skipCloudSync: true }
      );
      return { success: true, user: res.user, message: res.message };
    }
    return { success: false, message: (res && res.message) || "Không thể đổi trạng thái tài khoản." };
  }

  /**
   * Xóa tài khoản nhân sự khỏi hệ thống qua cổng STAFF_UPDATE_PROFILE (operation DELETE) sau khi kiểm tra quyền cấp bậc.
   * @param {*} targetUserId - Tham số đầu vào `targetUserId`.
   * @returns {Promise<Object>}
   */
  async deleteStaffRemote(targetUserId) {
    const targetUser = (this.users || []).find((u) => u.id === targetUserId);
    const res = await this.postAuthOrStaffAction({
      action: "STAFF_UPDATE_PROFILE",
      operation: "DELETE",
      sessionToken: this.currentUser && this.currentUser.sessionToken,
      targetUserId,
      clientIp: this.currentNetworkAddress || "Không xác định"
    });
    if (res && res.status === "SUCCESS") {
      if (Array.isArray(res.users)) this.saveUsers(res.users);
      this.recordAccessLog(
        {
          username: this.currentUser ? this.currentUser.id : "system",
          fullName: this.currentUser ? this.currentUser.fullName : "Hệ thống",
          role: this.currentUser ? this.currentUser.role : "Quản trị hệ thống",
          action: `Xóa tài khoản nhân sự: ${targetUser ? targetUser.fullName : targetUserId} (${targetUserId})`,
          ip: this.currentNetworkAddress || "Không xác định",
          status: "SUCCESS"
        },
        { skipCloudSync: true }
      );
      return { success: true, message: res.message };
    }
    return { success: false, message: (res && res.message) || "Không thể xóa tài khoản nhân sự." };
  }

  /**
   * Truy vấn danh sách các thiết bị đã xác thực tin cậy của một tài khoản nhân sự qua cổng STAFF_REVOKE_DEVICES (LIST).
   * @param {*} targetUserId - Tham số đầu vào `targetUserId`.
   * @returns {Promise<Object>}
   */
  async listStaffDevicesRemote(targetUserId) {
    const res = await this.postAuthOrStaffAction({
      action: "STAFF_REVOKE_DEVICES",
      mode: "LIST",
      sessionToken: this.currentUser && this.currentUser.sessionToken,
      targetUserId
    });
    if (res && res.status === "SUCCESS") {
      return { success: true, devices: Array.isArray(res.devices) ? res.devices : [] };
    }
    return { success: false, devices: [], message: (res && res.message) || "Không tải được danh sách thiết bị." };
  }

  /**
   * Thu hồi một thiết bị cụ thể hoặc đăng xuất toàn bộ thiết bị của nhân sự qua cổng STAFF_REVOKE_DEVICES.
   * @param {*} targetUserId - Tham số đầu vào `targetUserId`.
   * @param {*} mode - Tham số đầu vào `mode`.
   * @param {*} deviceId - Tham số đầu vào `deviceId`.
   * @returns {Promise<Object>}
   */
  async revokeStaffDevicesRemote(targetUserId, mode = "REVOKE_ALL", deviceId = "") {
    const res = await this.postAuthOrStaffAction({
      action: "STAFF_REVOKE_DEVICES",
      mode,
      sessionToken: this.currentUser && this.currentUser.sessionToken,
      targetUserId,
      deviceId,
      clientIp: this.currentNetworkAddress || "Không xác định"
    });
    if (res && res.status === "SUCCESS") {
      const curDev = this.getDeviceId();
      if (this.currentUser && this.currentUser.id === targetUserId && (mode === "REVOKE_ALL" || deviceId === curDev)) {
        this.clearTrustedDeviceRecord();
      }
      this.recordAccessLog(
        {
          username: this.currentUser ? this.currentUser.id : "system",
          fullName: this.currentUser ? this.currentUser.fullName : "Hệ thống",
          role: this.currentUser ? this.currentUser.role : "Quản trị hệ thống",
          action:
            mode === "REVOKE_ALL"
              ? `Đăng xuất khỏi mọi thiết bị của tài khoản (${targetUserId})`
              : `Thu hồi thiết bị tin cậy của tài khoản (${targetUserId})`,
          ip: this.currentNetworkAddress || "Không xác định",
          status: "SUCCESS"
        },
        { skipCloudSync: true }
      );
      return { success: true, devices: Array.isArray(res.devices) ? res.devices : [], message: res.message };
    }
    return { success: false, message: (res && res.message) || "Không thể thu hồi thiết bị." };
  }

  /**
   * Yêu cầu giải che tạm thời địa chỉ hộp thư/Telegram nhận mã xác thực (có ghi vết kiểm toán) qua cổng STAFF_REVEAL_CHANNEL.
   * @param {*} targetUserId - Tham số đầu vào `targetUserId`.
   * @returns {Promise<Object>}
   */
  async revealStaffVerifyChannelRemote(targetUserId) {
    const cleanTargetId = String(targetUserId || "").trim();
    if (!cleanTargetId) {
      return { success: false, message: "Thiếu mã nhân sự cần xem kênh nhận mã xác thực." };
    }
    const res = await this.postAuthOrStaffAction({
      action: "STAFF_REVEAL_CHANNEL",
      sessionToken: this.currentUser && this.currentUser.sessionToken,
      targetUserId: cleanTargetId,
      clientIp: this.currentNetworkAddress || "Không xác định"
    });
    if (res && res.status === "SUCCESS") {
      return {
        success: true,
        verifyChannel: String(res.verifyChannel || "").trim(),
        maskedChannel: String(res.maskedChannel || "").trim(),
        ttlSec: Number(res.ttlSec || 20)
      };
    }
    return {
      success: false,
      status: (res && res.status) || "ERROR",
      message: (res && res.message) || "Không thể hiển thị đầy đủ kênh nhận mã xác thực."
    };
  }

  // Giữ các hàm cập nhật hồ sơ cục bộ (có sửa lỗi sessionStorage + đồng nhất avatar + recordAccessLog khi xóa)
  /**
   * Cập nhật đồng bộ hồ sơ nhân sự trong bộ nhớ cục bộ và LocalStorage.
   * @param {*} targetIdOrKey - Tham số đầu vào `targetIdOrKey`.
   * @param {*} updatedData - Tham số đầu vào `updatedData`.
   * @returns {Object}
   */
  updateUser(targetIdOrKey, updatedData) {
    const keyStr = String(targetIdOrKey || "").trim();
    const userIndex = this.users.findIndex((u) => u.id === keyStr);
    if (userIndex === -1) {
      return { success: false, message: "Không tìm thấy tài khoản cần chỉnh sửa!" };
    }
    const user = this.users[userIndex];
    user.fullName = String(updatedData.fullName || user.fullName).trim();
    if (!user.isHiddenBackup) {
      user.role = updatedData.role || user.role;
    }
    user.isRoot = Boolean(user.isHiddenBackup || window.isSystemAdminRole(user.role));
    user.department = updatedData.department || user.department;
    user.shift = updatedData.shift || user.shift;
    if (updatedData.verifyChannel !== undefined) {
      user.verifyChannel = String(updatedData.verifyChannel || "").trim();
    }
    if (updatedData.permissions) {
      user.permissions = window.normalizeUserPermissions(
        updatedData.permissions,
        user.role,
        Boolean(user.isRoot),
        Boolean(user.isHiddenBackup)
      );
    }
    user.avatar = this.generateAvatarInitials(user.fullName);

    // Vá lỗi Cụm 1: cập nhật đúng khóa sessionStorage thay cho khóa lưu phiên cũ
    if (this.currentUser && this.currentUser.id === user.id) {
      this.saveActiveSession(user, this.currentUser.sessionToken);
    }
    this.saveUsers(this.users);
    this.recordAccessLog({
      username: this.currentUser ? this.currentUser.id : "system",
      fullName: this.currentUser ? this.currentUser.fullName : "Hệ thống",
      role: this.currentUser ? this.currentUser.role : "Quản trị hệ thống",
      action: `Chỉnh sửa thông tin tài khoản: ${user.fullName} (${user.id})`,
      status: "SUCCESS"
    });
    return {
      success: true,
      user,
      message: `Đã cập nhật thông tin tài khoản [${user.fullName}] thành công!`
    };
  }

  /**
   * Loại bỏ hồ sơ nhân sự khỏi bộ nhớ cục bộ sau khi máy chủ xác nhận xóa thành công.
   * @param {*} targetId - Tham số đầu vào `targetId`.
   * @returns {Object}
   */
  deleteUser(targetId) {
    const foundUser = this.users.find((u) => u.id === targetId);
    if (!foundUser) {
      return { success: false, message: "Không tìm thấy tài khoản nhân sự!" };
    }
    if (foundUser.isHiddenBackup) {
      return { success: false, message: "Không thể xóa tài khoản Quản trị hệ thống ODOMS!" };
    }
    if (this.currentUser && this.currentUser.id === foundUser.id) {
      return { success: false, message: "Không thể xóa tài khoản đang trong phiên đăng nhập hiện tại!" };
    }
    this.users = this.users.filter((u) => u.id !== foundUser.id);
    this.saveUsers(this.users);
    // Vá lỗi Cụm 1: bổ sung ghi nhận lịch sử khi xóa tài khoản
    this.recordAccessLog({
      username: this.currentUser ? this.currentUser.id : "system",
      fullName: this.currentUser ? this.currentUser.fullName : "Hệ thống",
      role: this.currentUser ? this.currentUser.role : "Quản trị hệ thống",
      action: `Xóa tài khoản nhân sự: ${foundUser.fullName} (${foundUser.id})`,
      status: "SUCCESS"
    });
    return {
      success: true,
      message: `Đã xóa tài khoản [${foundUser.fullName}] khỏi danh sách nhân sự.`
    };
  }

  /**
   * Ghi nhận một bản ghi nhật ký truy cập/nghiệp vụ mới kèm địa chỉ mạng và đồng bộ sang bộ lưu trữ.
   * @param {*} options1 - Tham số đầu vào `options1`.
   * @param {*} options - Tham số đầu vào `options`.
   * @returns {void}
   */
  recordAccessLog({ username, fullName, role, action, ip, status, isLoginEvent = false }, options = {}) {
    const active = this.currentUser;
    const isHidden = Boolean(
      (active && active.isHiddenBackup && (!username || username === active.id)) ||
        String(username || "").toUpperCase() === "SYS-ADMIN"
    );
    // Tuyệt đối không ghi sự kiện đăng nhập 40101 của tài khoản dự phòng ẩn
    if (isHidden && isLoginEvent) {
      return null;
    }
    const entry = {
      id: "LOG-" + Date.now() + "-" + Math.floor(Math.random() * 100),
      time: this.formatNow(),
      username: isHidden ? "SYS-ADMIN" : String(username || "system"),
      fullName: isHidden ? "Quản trị hệ thống" : String(fullName || "Hệ thống"),
      role: isHidden ? "Quản trị hệ thống" : String(role || "Nhân sự ODOMS"),
      action: String(action || ""),
      ip: String(ip || this.currentNetworkAddress || "Không xác định"),
      status: status || "SUCCESS",
      isHiddenBackup: isHidden,
      isLoginEvent: Boolean(isLoginEvent)
    };
    this.accessLogs.unshift(entry);
    if (this.accessLogs.length > 100) {
      this.accessLogs.pop();
    }
    this.saveAccessLogs(this.accessLogs, options);
    return entry;
  }
}

// ============================================================================
// BỘ XỬ LÝ NGHIỆP VỤ LÕI 4 BƯỚC PHÂN HỆ 1 (OMSEngine)
// ============================================================================
/**
 * Lớp lõi xử lý nghiệp vụ Quản lý Đơn hàng Đa kênh (chuẩn hóa đơn 5 kênh, kiểm tra hợp lệ, tính tồn khả dụng ATP chống bán vượt tồn theo FIFO, phân bổ lô xuất kho FEFO và hoàn tác 1 bước).
 */
class OMSEngine {
  /**
   * Khởi tạo cấu trúc tồn kho, đơn hàng, vận đơn, cấu hình 5 kênh bán và lịch sử hoàn tác của OMSEngine.
   */
  constructor() {
    this.inventory = [];
    this.orders = [];
    this.shipments = [];
    this.logs = [];
    this.channels = JSON.parse(JSON.stringify(window.CHANNELS_CONFIG));
    this.allocationMode = "FIFO_TIME"; // FIFO_TIME (Ai tới trước ưu tiên trước) | CHANNEL_PRIORITY
    this.baseInitialInventory = JSON.parse(JSON.stringify(window.INITIAL_INVENTORY));
    this.lastActionUndoRecord = null;
    this.actionHistoryDiffs = [];
    this._isSystemAutoTask = false;
    this.resetSystem();
  }

  /**
   * Khôi phục toàn bộ dữ liệu RAM (25 sản phẩm thời trang, lô hàng, cấu hình 5 kênh, vận đơn mẫu) về trạng thái chuẩn ban đầu.
   * @returns {void}
   */
  resetSystem() {
    const prevAuto = this._isSystemAutoTask === true;
    this._isSystemAutoTask = true;
    try {
      if (this.baseInitialInventory) {
        window.INITIAL_INVENTORY = JSON.parse(JSON.stringify(this.baseInitialInventory));
      }
      this.inventory = JSON.parse(JSON.stringify(window.INITIAL_INVENTORY));
      this.orders = [];
      this.shipments =
        window.SAMPLE_SHIPMENTS_DATA && window.SAMPLE_SHIPMENTS_DATA.length > 0
          ? JSON.parse(JSON.stringify(window.SAMPLE_SHIPMENTS_DATA)).map((s) => this.normalizeShipmentPhones(s))
          : [];
      this.logs = [];
      this.lastActionUndoRecord = null;
      this.channels = JSON.parse(JSON.stringify(window.CHANNELS_CONFIG));
      const skuCount = this.inventory.length;
      const totalPhysical = this.inventory.reduce((sum, item) => sum + Number(item.physicalStock || 0), 0);
      this.addLog(
        "info",
        `Khởi tạo Hệ thống ODOMS - Hệ thống quản lý đơn hàng đa kênh thông minh. Tồn kho sẵn sàng với ${skuCount} mã sản phẩm Thời trang (${totalPhysical} sản phẩm vật lý).`
      );
    } finally {
      this._isSystemAutoTask = prevAuto;
    }
  }

  // Chuẩn hóa số điện thoại Việt Nam dạng chuỗi văn bản: giữ nguyên số 0 ở đầu, tự động bù "0" nếu bị cắt còn 9 chữ số (bắt đầu bằng 3, 5, 7, 8, 9)
  /**
   * Chuẩn hóa số điện thoại Việt Nam về chuỗi văn bản chuẩn 10–11 chữ số bắt đầu bằng 0 (chống mất số 0 đầu).
   * @param {*} rawVal - Tham số đầu vào `rawVal`.
   * @returns {string}
   */
  normalizePhoneVN(rawVal) {
    if (rawVal === null || rawVal === undefined) return "";
    const str = String(rawVal).trim();
    if (!str) return "";
    const upper = str.toUpperCase();
    if (upper === "N/A" || upper === "NULL" || upper === "UNDEFINED") return "";
    const cleaned = str.replace(/^'+/, "").trim();
    const digits = cleaned.replace(/\D/g, "");
    if (!digits) return cleaned;
    if (digits.length === 11 && digits.startsWith("84") && /^[35789]/.test(digits.charAt(2))) {
      return "0" + digits.slice(2);
    }
    if (digits.length === 9 && /^[35789]/.test(digits.charAt(0))) {
      return "0" + digits;
    }
    if (digits.length === 10 && digits.startsWith("2")) {
      return "0" + digits;
    }
    if (digits.length === 10 && digits.startsWith("0")) {
      return digits;
    }
    if (
      (digits.length === 11 && digits.startsWith("02")) ||
      ((digits.length === 8 || digits.length === 10) && (digits.startsWith("1800") || digits.startsWith("1900")))
    ) {
      return digits;
    }
    return cleaned;
  }

  /**
   * Áp dụng chuẩn hóa số điện thoại 10 chữ số cho người nhận và bưu tá của đối tượng vận đơn.
   * @param {*} shipment - Tham số đầu vào `shipment`.
   * @returns {Object}
   */
  normalizeShipmentPhones(shipment) {
    if (!shipment || typeof shipment !== "object") return shipment;
    if (shipment.sender && typeof shipment.sender === "object") {
      shipment.sender.phone = this.normalizePhoneVN(shipment.sender.phone);
    }
    if (shipment.receiver && typeof shipment.receiver === "object") {
      shipment.receiver.phone = this.normalizePhoneVN(shipment.receiver.phone);
    }
    if (shipment.receiverPhone !== undefined) {
      shipment.receiverPhone = this.normalizePhoneVN(shipment.receiverPhone);
    }
    if (shipment.shipperPhone !== undefined) {
      shipment.shipperPhone = this.normalizePhoneVN(shipment.shipperPhone);
    }
    return shipment;
  }

  /**
   * Kiểm tra giá trị tên Đơn vị vận chuyển đã được gán thực tế (không rỗng và không phải nhãn mặc định chưa gán).
   * @param {*} val - Tham số đầu vào `val`.
   * @returns {boolean}
   */
  isAssignedCarrierValue(val) {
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

  // Cơ chế xác định ĐVVC chuẩn nghiệp vụ 3 tầng:
  // Tầng 1: Đối chiếu vận đơn thực tế trong bảng VanDon (shipments)
  // Tầng 2: Đọc trực tiếp từ trường ĐVVC gốc của Sàn TMĐT / tệp Excel / DatHang
  // Tầng 3: Đơn POS -> "Tại quầy"; Đơn Facebook / ngoài sàn chưa có vận đơn -> "Chưa gán ĐVVC"
  /**
   * Giải quyết Đơn vị vận chuyển theo quy tắc ưu tiên 3 tầng: Bảng VanDon -> Dữ liệu sàn/Excel -> Nguồn đơn (Tại quầy / Chưa gán ĐVVC).
   * @param {*} ord - Tham số đầu vào `ord`.
   * @param {*} shipmentsList - Tham số đầu vào `shipmentsList`.
   * @returns {string}
   */
  resolveOrderCarrier(ord, shipmentsList = null) {
    const order = ord || {};
    const list = Array.isArray(shipmentsList) ? shipmentsList : Array.isArray(this.shipments) ? this.shipments : [];
    const orderId = String(order.orderId || "").trim();
    const trackingCode = String(order.trackingCode || "").trim();
    const channelUpper = String(order.channel || "").trim().toUpperCase();

    const matchedShipment = list.find(
      (s) =>
        s &&
        ((orderId && String(s.orderId || "").trim() === orderId) ||
          (trackingCode && String(s.trackingCode || "").trim() === trackingCode))
    );
    if (matchedShipment && this.isAssignedCarrierValue(matchedShipment.carrier)) {
      return String(matchedShipment.carrier).trim();
    }

    if (this.isAssignedCarrierValue(order.carrier)) {
      return String(order.carrier).trim();
    }

    if (channelUpper === "POS" || channelUpper.includes("POS")) {
      return "Tại quầy";
    }
    return "Chưa gán ĐVVC";
  }

  /**
   * Đồng bộ lại cột Đơn vị vận chuyển cho toàn bộ danh sách đơn hàng dựa trên danh sách vận đơn hiện có.
   * @returns {void}
   */
  syncOrderCarriersFromShipments() {
    if (!Array.isArray(this.orders)) return;
    const list = Array.isArray(this.shipments) ? this.shipments : [];
    this.orders.forEach((ord) => {
      if (!ord) return;
      const ordId = String(ord.orderId || "").trim();
      const trk = String(ord.trackingCode || "").trim();
      const matched = list.find(
        (s) =>
          s &&
          ((ordId && String(s.orderId || "").trim() === ordId) ||
            (trk && String(s.trackingCode || "").trim() === trk))
      );
      if (matched && matched.trackingCode && !ord.trackingCode) {
        ord.trackingCode = String(matched.trackingCode).trim();
      }
      ord.carrier = this.resolveOrderCarrier(ord, list);
    });
  }

  /**
   * Chuyển đổi mã gói dịch vụ giao nhận sang nhãn hiển thị tiếng Việt.
   * @param {*} tierCode - Tham số đầu vào `tierCode`.
   * @returns {string}
   */
  getShippingTierLabel(tierCode) {
    const t = String(tierCode || "TIEU_CHUAN").toUpperCase();
    if (t === "HOA_TOC") return "⚡ Hỏa Tốc (2H)";
    if (t === "NHANH") return "🚀 Giao Nhanh (24H)";
    return "📦 Tiêu Chuẩn";
  }

  /**
   * Chuyển đổi mã trạng thái vận chuyển (PENDING_PICKUP, IN_TRANSIT, DELIVERED, FAILED_RETURNING) sang nhãn tiếng Việt.
   * @param {*} statusCode - Tham số đầu vào `statusCode`.
   * @returns {string}
   */
  getShipmentStatusLabel(statusCode) {
    const st = String(statusCode || "PENDING_PICKUP").toUpperCase();
    if (st === "IN_TRANSIT") return "🚚 Đang giao hàng";
    if (st === "DELIVERED") return "✅ Giao thành công";
    if (st === "FAILED_RETURNING") return "❌ Giao thất bại / Chờ chuyển hoàn";
    return "⏳ Chờ lấy hàng";
  }

  /**
   * Thêm mới hoặc cập nhật bản ghi vận đơn trong bộ nhớ, đồng thời liên kết mã vận đơn và ĐVVC ngược về đơn hàng gốc.
   * @param {*} shipmentData - Tham số đầu vào `shipmentData`.
   * @param {*} options - Tham số đầu vào `options`.
   * @returns {Object}
   */
  upsertShipment(shipmentData, options = {}) {
    if (!shipmentData) return null;
    if (!Array.isArray(this.shipments)) this.shipments = [];

    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const nowStr = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const timeOnly = nowStr.split(" ")[1];

    const trackingCode = String(shipmentData.trackingCode || "").trim();
    const orderId = String(shipmentData.orderId || "").trim();
    const channel = String(shipmentData.channel || "SHOPEE").trim().toUpperCase();
    const carrier = String(shipmentData.carrier || "").trim() || (channel === "POS" ? "Tại quầy" : "Chưa gán ĐVVC");
    const tierCode = String(shipmentData.shippingTier || "NHANH").trim().toUpperCase();
    const statusCode = String(shipmentData.status || "PENDING_PICKUP").trim().toUpperCase();
    const shippingFee = Number(shipmentData.shippingFee || 0);
    const isFreeship = shipmentData.isFreeship !== undefined ? Boolean(shipmentData.isFreeship) : shippingFee === 0;
    const warehouseCfg = window.ODOMS_WAREHOUSE_CONFIG || {
      shortName: "ODOMS Store — Kho Phường Bình Phú",
      hotline: "028.7777.6868",
      address: "186 An Dương Vương, Phường Bình Phú, TP.HCM"
    };

    const existingIdx = this.shipments.findIndex(
      (s) =>
        (trackingCode && String(s.trackingCode || "").trim() === trackingCode) ||
        (orderId && String(s.orderId || "").trim() === orderId)
    );
    const prev = existingIdx >= 0 ? this.shipments[existingIdx] : null;

    const receiverObj = shipmentData.receiver || {
      name: shipmentData.customerName || prev?.receiver?.name || "Khách hàng",
      phone: shipmentData.customerPhone || prev?.receiver?.phone || "N/A",
      address: shipmentData.address || shipmentData.shippingAddress || prev?.receiver?.address || "N/A"
    };

    const defaultTimeline = [
      {
        time: timeOnly,
        title: "Khởi tạo vận đơn & Đóng gói",
        desc: `Đã tạo mã vận đơn ${trackingCode} và bàn giao đơn vị vận chuyển ${carrier}.`,
        location: "Kho ODOMS Phường Bình Phú"
      }
    ];

    const record = {
      trackingCode: trackingCode || prev?.trackingCode || `VD-${channel.slice(0, 2)}-${Date.now()}`,
      orderId: orderId || prev?.orderId || "",
      channel,
      carrier,
      shippingTier: tierCode,
      shippingTierLabel: shipmentData.shippingTierLabel || this.getShippingTierLabel(tierCode),
      shippingFee,
      isFreeship,
      totalCod: Number(shipmentData.totalCod !== undefined ? shipmentData.totalCod : shipmentData.totalAmount || prev?.totalCod || 0),
      status: prev ? (shipmentData.status || prev.status) : statusCode,
      statusLabel: shipmentData.statusLabel || this.getShipmentStatusLabel(prev ? (shipmentData.status || prev.status) : statusCode),
      sender: shipmentData.sender || prev?.sender || {
        name: "ODOMS Store — Kho Phường Bình Phú",
        phone: this.normalizePhoneVN(warehouseCfg.hotline || "02877776868"),
        address: warehouseCfg.address || "186 An Dương Vương, Phường Bình Phú, TP.HCM"
      },
      receiver: {
        name: String(receiverObj.name || "").trim(),
        phone: this.normalizePhoneVN(receiverObj.phone || ""),
        address: String(receiverObj.address || "").trim()
      },
      itemsSummary:
        shipmentData.itemsSummary ||
        (shipmentData.productName ? `${shipmentData.productName} × ${shipmentData.quantity || 1}` : prev?.itemsSummary || ""),
      batchCode: String(shipmentData.batchCode || prev?.batchCode || "LO-2026-A1").trim(),
      handoverTime: shipmentData.handoverTime || prev?.handoverTime || nowStr,
      lastUpdateTime: shipmentData.lastUpdateTime || nowStr,
      currentLocation:
        shipmentData.currentLocation ||
        prev?.currentLocation ||
        `Đã tạo vận đơn (${carrier}) — Chờ bưu tá tới lấy tại 186 An Dương Vương, Phường Bình Phú, TP.HCM`,
      shipperName: shipmentData.shipperName || prev?.shipperName || `Đang điều phối bưu tá ${carrier}`,
      shipperPhone: this.normalizePhoneVN(shipmentData.shipperPhone || prev?.shipperPhone || "02877776868"),
      progressPercent: Number(shipmentData.progressPercent !== undefined ? shipmentData.progressPercent : prev?.progressPercent || 20),
      timeline: Array.isArray(shipmentData.timeline) && shipmentData.timeline.length > 0 ? shipmentData.timeline : prev?.timeline || defaultTimeline
    };

    if (existingIdx >= 0) {
      this.shipments[existingIdx] = record;
    } else {
      this.shipments.unshift(record);
    }

    // Tự động cập nhật ngay ĐVVC thật & Mã vận đơn vào đơn hàng tương ứng trong DatHang
    if (record.orderId && Array.isArray(this.orders)) {
      const matchedOrder = this.orders.find((o) => String(o.orderId || "").trim() === record.orderId);
      if (matchedOrder) {
        matchedOrder.trackingCode = record.trackingCode;
        if (this.isAssignedCarrierValue(record.carrier)) {
          matchedOrder.carrier = record.carrier;
        }
      }
    }

    this.syncOrderCarriersFromShipments();

    if (!options.silentPush && window.cloudSync && !window.cloudSync.isPulling) {
      window.cloudSync.scheduleCloudPush("SHIPMENT_SYNC");
    }

    return record;
  }

  /**
   * Loại bỏ ký tự biểu tượng màu khỏi chuỗi nội dung nhật ký để tuân thủ chuẩn hiển thị kỹ thuật phẳng.
   * @param {*} text - Tham số đầu vào `text`.
   * @returns {string}
   */
  stripLogEmojis(text) {
    return String(text || "")
      .replace(/[\uFE0E\uFE0F\u200D]/g, "")
      .replace(/\p{Extended_Pictographic}\s*/gu, "")
      .replace(/[✔✖●]\s*/g, "")
      .replace(/[ \t]{2,}/g, " ")
      .trim();
  }

  /**
   * Ghi nhận một dòng nhật ký xử lý nghiệp vụ vào bộ nhớ RAM của OMSEngine (tối đa 150 dòng gần nhất).
   * @param {*} type - Tham số đầu vào `type`.
   * @param {*} message - Tham số đầu vào `message`.
   * @returns {void}
   */
  addLog(type, message) {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} ${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;
    const cleanMessage = this.stripLogEmojis(message);
    const isSystemAuto = Boolean(
      this._isSystemAutoTask === true || (window.cloudSync && window.cloudSync.isPulling === true)
    );
    const activeUser =
      !isSystemAuto && window.userAuth && window.userAuth.currentUser ? window.userAuth.currentUser : null;
    const isHiddenActor = Boolean(activeUser && activeUser.isHiddenBackup);
    this.logs.unshift({
      id: Date.now() + Math.random(),
      time: timeStr,
      timestampMs: now.getTime(),
      type,
      message: cleanMessage,
      isBackground: isSystemAuto,
      actorUsername: isHiddenActor ? "SYS-ADMIN" : activeUser && activeUser.id ? String(activeUser.id) : "",
      actorName: isHiddenActor
        ? "Quản trị hệ thống"
        : activeUser && activeUser.fullName
        ? String(activeUser.fullName)
        : "Hệ thống tự động",
      actorRole: activeUser && activeUser.role ? String(activeUser.role) : "Hệ thống tự động"
    });
    if (this.logs.length > 150) {
      this.logs.pop();
    }
  }

  // Bước 1: Chuẩn hóa dữ liệu từ nhiều định dạng cột Excel của 5 sàn về cấu trúc chuẩn OMS (Canonical Order Schema)
  /**
   * Phân tích linh hoạt chuỗi ngày giờ đơn hàng đa định dạng từ 5 sàn TMĐT sang mốc millisecond chuẩn để xếp hàng FIFO.
   * @param {*} rawVal - Tham số đầu vào `rawVal`.
   * @returns {Object}
   */
  parseAndFormatOrderTime(rawVal) {
    const pad = (n) => String(n).padStart(2, "0");
    const fmtDateObj = (d) =>
      `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

    const str = String(rawVal || "").trim();
    if (str) {
      // 1. Định dạng DD/MM/YYYY HH:mm:ss hoặc DD-MM-YYYY HH:mm:ss
      const dmyMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
      if (dmyMatch) {
        const dd = Number(dmyMatch[1]);
        const mm = Number(dmyMatch[2]);
        const yyyy = Number(dmyMatch[3]);
        const hh = Number(dmyMatch[4] || 0);
        const min = Number(dmyMatch[5] || 0);
        const ss = Number(dmyMatch[6] || 0);
        const dt = new Date(yyyy, mm - 1, dd, hh, min, ss);
        if (!isNaN(dt.getTime())) {
          return { formatted: fmtDateObj(dt), timestampMs: dt.getTime() };
        }
      }

      // 2. Định dạng YYYY-MM-DD HH:mm:ss hoặc YYYY/MM/DD HH:mm:ss
      const ymdMatch = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
      if (ymdMatch && !str.endsWith("Z")) {
        const yyyy = Number(ymdMatch[1]);
        const mm = Number(ymdMatch[2]);
        const dd = Number(ymdMatch[3]);
        const hh = Number(ymdMatch[4] || 0);
        const min = Number(ymdMatch[5] || 0);
        const ss = Number(ymdMatch[6] || 0);
        const dt = new Date(yyyy, mm - 1, dd, hh, min, ss);
        if (!isNaN(dt.getTime())) {
          return { formatted: fmtDateObj(dt), timestampMs: dt.getTime() };
        }
      }

      // 3. Chuỗi JS Date từ Google Sheets ("Thu Oct 22 2026 08:15:10 GMT+0700...") hoặc ISO UTC
      const parsedDt = new Date(str);
      if (!isNaN(parsedDt.getTime())) {
        return { formatted: fmtDateObj(parsedDt), timestampMs: parsedDt.getTime() };
      }
    }

    const now = new Date();
    return { formatted: fmtDateObj(now), timestampMs: now.getTime() };
  }

  /**
   * Bước 1 của quy trình 4 bước: Chuẩn hóa dữ liệu đơn hàng thô từ 5 kênh bán (Shopee, TikTok, Lazada, Facebook, POS) về đối tượng Canonical Order thống nhất.
   * @param {*} rawRow - Tham số đầu vào `rawRow`.
   * @param {*} sourceHint - Tham số đầu vào `sourceHint`.
   * @returns {Object}
   */
  normalizeRawOrder(rawRow, sourceHint = "EXCEL_IMPORT") {
    const getField = (keys) => {
      for (const k of keys) {
        if (rawRow[k] !== undefined && rawRow[k] !== null && String(rawRow[k]).trim() !== "") {
          return String(rawRow[k]).trim();
        }
      }
      return "";
    };

    const orderId = getField([
      "Mã đơn hàng", "Order ID", "orderNumber", "Ma_Don", "Order_ID", "Mã Đơn", "order_id"
    ]);

    let channelRaw = getField([
      "Sàn TMĐT", "Channel", "channel", "Kenh_Ban", "Kênh bán", "Nguồn đơn", "San_TMDT"
    ]).toUpperCase();

    // Tự động suy luận sàn dựa vào tiền tố Mã đơn hoặc tên cột đặc trưng
    if (!channelRaw) {
      if (orderId.startsWith("SP") || rawRow["SKU phân loại"] !== undefined) channelRaw = "SHOPEE";
      else if (orderId.startsWith("TT") || rawRow["Seller SKU"] !== undefined) channelRaw = "TIKTOK";
      else if (orderId.startsWith("LZ") || rawRow["sellerSku"] !== undefined) channelRaw = "LAZADA";
      else if (orderId.startsWith("FB")) channelRaw = "FACEBOOK";
      else if (orderId.startsWith("POS")) channelRaw = "POS";
    }

    if (channelRaw.includes("SHOPEE")) channelRaw = "SHOPEE";
    else if (channelRaw.includes("TIKTOK") || channelRaw.includes("TIK TOK")) channelRaw = "TIKTOK";
    else if (channelRaw.includes("LAZADA")) channelRaw = "LAZADA";
    else if (channelRaw.includes("FACE") || channelRaw.includes("FB")) channelRaw = "FACEBOOK";
    else if (channelRaw.includes("POS") || channelRaw.includes("CỬA HÀNG") || channelRaw.includes("CUA HANG")) channelRaw = "POS";

    const rawOrderTime = getField([
      "Thời gian đặt hàng", "Created Time", "createTime", "Thoi_Gian_Dat", "Ngày đặt", "Order Time", "timestamp"
    ]);
    const parsedTimeObj = this.parseAndFormatOrderTime(rawOrderTime);
    const orderTime = parsedTimeObj.formatted;

    const sku = getField([
      "Mã sản phẩm", "SKU phân loại", "Seller SKU", "sellerSku", "Ma_SKU", "SKU", "Mã SKU", "sku"
    ]).toUpperCase();

    const productName = getField([
      "Tên sản phẩm", "Product Name", "itemName", "Ten_SP", "Sản phẩm", "product_name"
    ]);

    const qtyRaw = getField([
      "Số lượng", "Quantity", "qty", "So_Luong", "SL", "quantity"
    ]);
    const quantity = parseInt(qtyRaw, 10);

    const priceRaw = getField([
      "Đơn giá", "Unit Price", "unitPrice", "Don_Gia", "Giá bán", "price"
    ]);
    const unitPrice = parseFloat(String(priceRaw).replace(/[,.\s]/g, "")) || 0;

    const customerName = getField([
      "Người Mua", "Recipient", "customerName", "Ten_Khach", "Khách hàng", "customer_name"
    ]);

    const rawCustomerPhone = getField([
      "Số điện thoại", "Phone", "customerPhone", "SDT", "SĐT", "phone", "SoDienThoai"
    ]);
    const customerPhone = this.normalizePhoneVN(rawCustomerPhone);

    const shippingAddress = getField([
      "Địa chỉ nhận hàng", "Shipping Address", "shippingAddress", "Dia_Chi", "Địa chỉ", "address"
    ]);

    const rawStatus = getField([
      "Trạng thái đơn hàng", "Trạng thái", "Trang_Thai", "Trang Thai", "Trạng thái xử lý",
      "Order Status", "order_status", "OrderStatus", "status", "Status",
      "Tình trạng", "Tinh_Trang", "Tình trạng đơn hàng", "Order_Status"
    ]);

    let platformStatus = "CONFIRMED"; // CONFIRMED | UNCONFIRMED | CANCELLED
    const sLower = rawStatus.toLowerCase();

    if (sLower.includes("hủy") || sLower.includes("huy") || sLower.includes("cancel")) {
      platformStatus = "CANCELLED";
    } else if (
      sLower.includes("chưa") || sLower.includes("chờ") || sLower.includes("cho") ||
      sLower.includes("pending") || sLower.includes("unconfirmed") ||
      sLower.includes("unpaid") || sLower.includes("mới") || sLower.includes("moi")
    ) {
      platformStatus = "UNCONFIRMED";
    } else if (
      sLower.includes("xác nhận") || sLower.includes("xac nhan") ||
      sLower.includes("confirmed") || sLower.includes("thành công") ||
      sLower.includes("hoàn thành") || sLower.includes("to ship") ||
      sLower.includes("ready") || sLower.includes("allocated")
    ) {
      platformStatus = "CONFIRMED";
    } else if (!rawStatus) {
      if (orderId === "FB261122405") {
        platformStatus = "CANCELLED";
      } else if (
        orderId === "SP261122008" ||
        orderId === "TT261120107"
      ) {
        platformStatus = "UNCONFIRMED";
      } else {
        platformStatus = "CONFIRMED";
      }
    }

    let paymentMethod = getField([
      "Phương thức thanh toán", "Phương Thức Thanh Toán", "PHƯƠNG THỨC THANH TOÁN",
      "Payment Method", "paymentMethod", "payment_method",
      "Hình thức thanh toán", "Hinh_Thuc_TT", "Thanh_Toan", "PTTT", "Thanh toán"
    ]);

    if (!paymentMethod) {
      if (channelRaw === "POS") {
        paymentMethod = "Tiền mặt tại quầy";
      } else if (channelRaw === "SHOPEE") {
        paymentMethod = orderId === "SP260115002" ? "COD (Thanh toán khi nhận hàng)" : "Ví ShopeePay";
      } else if (channelRaw === "TIKTOK") {
        paymentMethod = orderId === "TT260214102" ? "Ví ZaloPay" : "COD (Thanh toán khi nhận hàng)";
      } else if (channelRaw === "LAZADA") {
        paymentMethod = orderId === "LZ261122201" ? "Thẻ Visa / Mastercard" : "COD (Thanh toán khi nhận hàng)";
      } else if (channelRaw === "FACEBOOK") {
        paymentMethod = orderId === "FB260225401" ? "Chuyển khoản VietQR" : "COD (Thu hộ khi giao)";
      } else {
        paymentMethod = "COD (Thanh toán khi nhận hàng)";
      }
    }

    const rawCarrier = getField([
      "Đơn vị vận chuyển",
      "ĐVVC",
      "DonViVanChuyen",
      "Don_Vi_Van_Chuyen",
      "Shipping Provider",
      "shippingProvider",
      "Shipping Carrier",
      "shippingCarrier",
      "Carrier",
      "carrier",
      "Logistics",
      "Shipping_Provider",
      "Nhà vận chuyển",
      "Đơn vị giao hàng"
    ]);

    let trackingCode = getField([
      "Mã vận đơn",
      "MaVanDon",
      "Tracking Code",
      "trackingCode",
      "tracking_code",
      "Waybill"
    ]);

    if (!trackingCode && orderId && Array.isArray(this.shipments)) {
      const matchedSh = this.shipments.find((s) => s && String(s.orderId || "").trim() === orderId);
      if (matchedSh && matchedSh.trackingCode) {
        trackingCode = String(matchedSh.trackingCode).trim();
      }
    }

    const resolvedCarrier = this.resolveOrderCarrier({
      orderId,
      channel: channelRaw || "UNKNOWN",
      carrier: rawCarrier,
      trackingCode
    });

    return {
      orderId,
      paymentMethod,
      platformStatus,
      channel: channelRaw || "UNKNOWN",
      orderTime,
      timestampMs: parsedTimeObj.timestampMs,
      sku,
      productName,
      quantity: isNaN(quantity) ? 0 : quantity,
      unitPrice,
      customerName: customerName || "Khách hàng Đa kênh",
      customerPhone: customerPhone || "N/A",
      shippingAddress: shippingAddress || "N/A",
      carrier: resolvedCarrier,
      trackingCode: trackingCode || "",
      sourceMethod: String(sourceHint || "").indexOf("NhanTuSanTMDT") === 0 || sourceHint === "WEBHOOK_API" ? "WEBHOOK_API" : "EXCEL_IMPORT", // EXCEL_IMPORT hoặc WEBHOOK_API
      status: "PENDING", // PENDING | ALLOCATED | BACKORDER | INVALID
      validationErrors: [],
      fifoRank: null,
      allocatedBatches: [],
      stockSnapshot: null,
      auditSteps: [
        {
          step: "Bước 1: Tiếp nhận đơn hàng từ kênh bán",
          time: orderTime,
          detail: `Tiếp nhận qua [${String(sourceHint || "").indexOf("NhanTuSanTMDT") === 0 || sourceHint === "WEBHOOK_API" ? "Đồng bộ trực tiếp từ kênh bán" : "Nhập từ Tệp Excel"}]. Ghi nhận nguồn đơn từ kênh [${(window.CHANNELS_CONFIG && window.CHANNELS_CONFIG[channelRaw] && window.CHANNELS_CONFIG[channelRaw].shortName) || channelRaw || "Chưa xác định"}] · ĐVVC: [${resolvedCarrier}].`
        }
      ]
    };
  }

  // Bước 2: Kiểm tra tính hợp lệ của đơn hàng (Order Validation)
  /**
   * Bước 2 của quy trình 4 bước: Kiểm tra tính hợp lệ của đơn hàng (trạng thái hủy, tồn tại mã SKU trong kho, số lượng > 0, đơn giá và điều kiện giao).
   * @param {*} order - Tham số đầu vào `order`.
   * @returns {boolean}
   */
  validateOrder(order) {
    const errors = [];
    const validChannels = ["SHOPEE", "TIKTOK", "LAZADA", "FACEBOOK", "POS"];

    if (!order.orderId) {
      errors.push("Thiếu Mã đơn hàng");
    }
    if (!validChannels.includes(order.channel)) {
      errors.push(`Kênh bán hàng không hợp lệ (${order.channel})`);
    }
    if (!order.sku) {
      errors.push("Thiếu Mã sản phẩm");
    } else {
      const invItem = this.inventory.find((i) => i.sku === order.sku);
      if (!invItem) {
        errors.push(`Mã sản phẩm [${order.sku}] không tồn tại trong Danh mục Kho nội bộ`);
      } else if (!order.productName) {
        order.productName = invItem.name;
      }
    }
    if (!order.quantity || order.quantity <= 0) {
      errors.push(`Số lượng đặt không hợp lệ (${order.quantity})`);
    }

    order.validationErrors = errors;

    if (errors.length > 0) {
      order.status = "INVALID";
      order.auditSteps.push({
        step: "Bước 2: Kiểm tra thông tin sản phẩm & khách hàng",
        status: "ERROR",
        detail: `Đơn hàng thiếu/sai thông tin: ${errors.join("; ")}. Hệ thống tạm giữ đơn để kiểm tra lại, chưa giữ hàng trong kho.`
      });
      this.addLog(
        "error",
        `[ĐƠN LỖI THÔNG TIN] Đơn ${order.orderId} (${order.channel}) cần kiểm tra lại: ${errors.join(", ")}`
      );
      return false;
    } else {
      const channelName =
        (window.CHANNELS_CONFIG && window.CHANNELS_CONFIG[order.channel] && window.CHANNELS_CONFIG[order.channel].shortName) ||
        order.channel;
      order.auditSteps.push({
        step: "Bước 2: Kiểm tra thông tin sản phẩm & khách hàng",
        status: "OK",
        detail: `Hợp lệ: Đã xác nhận kênh bán [${channelName}], mã sản phẩm [${order.sku}] khớp danh mục hàng hóa ODOMS, số lượng đặt [${order.quantity}].`
      });
      return true;
    }
  }

  // Nạp danh sách đơn (từ Excel hoặc API) và chạy toàn bộ chu trình 4 bước
  /**
   * Tiếp nhận lô đơn hàng mới (khử trùng lặp theo orderId), chạy chuẩn hóa/kiểm tra hợp lệ và kích hoạt tính lại toàn bộ giữ hàng tồn kho.
   * @param {*} rawRows - Tham số đầu vào `rawRows`.
   * @param {*} sourceHint - Tham số đầu vào `sourceHint`.
   * @returns {Object}
   */
  ingestAndProcessOrders(rawRows, sourceHint = "EXCEL_IMPORT") {
    let addedCount = 0;
    let duplicateCount = 0;
    let pausedSkippedCount = 0;
    const pausedChannels = new Set();

    for (const row of rawRows) {
      const normalized = this.normalizeRawOrder(row, sourceHint);
      if (!normalized.orderId) continue;

      const chCfg = this.channels && this.channels[normalized.channel];
      if (chCfg && chCfg.isConnected === false) {
        pausedSkippedCount++;
        pausedChannels.add(chCfg.shortName || normalized.channel);
        continue;
      }

      const exists = this.orders.some((o) => o.orderId === normalized.orderId);
      if (exists) {
        duplicateCount++;
        continue;
      }
      this.orders.push(normalized);
      addedCount++;
    }

    if (pausedSkippedCount > 0) {
      this.addLog(
        "warn",
        `[TẠM NGƯNG TIẾP NHẬN] Bỏ qua ${pausedSkippedCount} đơn hàng thuộc kênh đang Hủy kết nối (${Array.from(pausedChannels).join(", ")}).`
      );
    }

    if (duplicateCount > 0) {
      this.addLog("warn", `Bỏ qua ${duplicateCount} đơn hàng bị trùng mã đơn đã tồn tại trên hệ thống.`);
    }

    if (addedCount > 0) {
      this.addLog(
        "info",
        `Đã tiếp nhận ${addedCount} đơn hàng mới từ [${sourceHint === "WEBHOOK_API" ? "Tiếp nhận trực tiếp" : "Tệp Excel đa kênh"}]. Tiến hành kiểm tra và giữ hàng cho đơn...`
      );
      this.recalculateAllAllocations();
      if (
        window.cloudSync &&
        window.cloudSync.isSandboxMode &&
        !window.cloudSync.isPulling &&
        typeof window.cloudSync.recordSandboxChange === "function"
      ) {
        window.cloudSync.recordSandboxChange({
          actionType: "IMPORT_ORDERS",
          actionLabel: "Tiếp nhận đơn hàng",
          targetCode: `+${addedCount} đơn`,
          summary: `Tiếp nhận ${addedCount} đơn hàng mới`
        });
      }
    }

    return { addedCount, duplicateCount, pausedSkippedCount };
  }

  // Bước 3 & Bước 4: Thuật toán Đối chiếu tồn kho khả dụng (ATP) & Tự động giữ hàng theo ưu tiên FIFO & Lô FEFO
  /**
   * Bước 3 & 4 của quy trình 4 bước: Sắp xếp đơn hợp lệ theo thời gian đặt tăng dần (FIFO), tính tồn khả dụng (ATP = physicalStock - reservedStock) chặn bán vượt tồn (BACKORDER) và phân bổ lô xuất kho theo hạn sử dụng gần nhất (FEFO).
   * @returns {void}
   */
  recalculateAllAllocations() {
    this.inventory = JSON.parse(JSON.stringify(window.INITIAL_INVENTORY));

    for (const ord of this.orders) {
      ord.auditSteps = [ord.auditSteps[0]];
      ord.allocatedBatches = [];
      ord.fifoRank = null;
      ord.stockSnapshot = null;
    }

    const validOrders = [];
    for (const ord of this.orders) {
      if (ord.platformStatus === "CANCELLED") {
        ord.status = "CANCELLED";
        ord.auditSteps.push({
          step: "Bước 2: Kiểm tra trạng thái đơn từ kênh bán",
          status: "CANCELLED",
          detail: "Đơn hàng ở trạng thái [Đã hủy] trên kênh bán. Hệ thống ODOMS không giữ hàng cho đơn này."
        });
        continue;
      }
      const isValid = this.validateOrder(ord);
      if (isValid) {
        validOrders.push(ord);
      }
    }

    const channelPriorityWeight = { POS: 1, SHOPEE: 2, TIKTOK: 3, LAZADA: 4, FACEBOOK: 5 };

    validOrders.sort((a, b) => {
      if (this.allocationMode === "CHANNEL_PRIORITY") {
        const wA = channelPriorityWeight[a.channel] || 99;
        const wB = channelPriorityWeight[b.channel] || 99;
        if (wA !== wB) return wA - wB;
      }
      return a.timestampMs - b.timestampMs;
    });

    const skuRankCounter = {};

    for (const ord of validOrders) {
      skuRankCounter[ord.sku] = (skuRankCounter[ord.sku] || 0) + 1;
      ord.fifoRank = skuRankCounter[ord.sku];

      const inv = this.inventory.find((i) => i.sku === ord.sku);
      const beforeAvailable = inv.availableStock;

      if (ord.platformStatus === "UNCONFIRMED") {
        ord.status = "PENDING";
        ord.stockSnapshot = {
          before: beforeAvailable,
          requested: ord.quantity,
          after: beforeAvailable
        };
        const chName =
          (window.CHANNELS_CONFIG && window.CHANNELS_CONFIG[ord.channel] && window.CHANNELS_CONFIG[ord.channel].shortName) ||
          ord.channel;
        ord.auditSteps.push({
          step: "Bước 3: Chờ xác nhận đơn hàng",
          status: "WARN",
          detail: `Thứ tự ưu tiên #${ord.fifoRank} của mã ${ord.sku}. Đơn hàng đang ở trạng thái [Chờ xác nhận] — Hệ thống chưa giữ hàng cho đến khi bạn bấm "Xác nhận" để đồng bộ về kênh [${chName}].`
        });
        continue;
      }

      if (inv.availableStock >= ord.quantity) {
        let needQty = ord.quantity;
        const batchDetails = [];

        for (const batch of inv.batches) {
          if (needQty <= 0) break;
          if (batch.remainingQty > 0) {
            const take = Math.min(batch.remainingQty, needQty);
            batch.remainingQty -= take;
            needQty -= take;
            batchDetails.push({
              batchCode: batch.batchCode,
              qrCode: batch.qrCode || batch.batchCode,
              expiryDate: batch.expiryDate || batch.importDate,
              takenQty: take
            });
          }
        }

        inv.reservedStock += ord.quantity;
        inv.availableStock = inv.physicalStock - inv.reservedStock;
        inv.channelReserved[ord.channel] = (inv.channelReserved[ord.channel] || 0) + ord.quantity;

        ord.status = "ALLOCATED";
        ord.allocatedBatches = batchDetails;
        ord.stockSnapshot = {
          before: beforeAvailable,
          requested: ord.quantity,
          after: inv.availableStock
        };

        const batchText = batchDetails.map((b) => `${b.batchCode} (${b.takenQty} SP)`).join(" + ");

        const chName =
          (window.CHANNELS_CONFIG && window.CHANNELS_CONFIG[ord.channel] && window.CHANNELS_CONFIG[ord.channel].shortName) ||
          ord.channel;
        ord.auditSteps.push({
          step: "Bước 3: Kiểm tra số lượng sẵn sàng bán",
          status: "OK",
          detail: `Thứ tự ưu tiên: Đơn thứ #${ord.fifoRank} của mã ${ord.sku} (Đặt lúc ${ord.orderTime}). Sẵn sàng bán trước khi giữ: [${beforeAvailable}] >= Số lượng đặt: [${ord.quantity}] -> Đủ hàng để giữ cho đơn.`
        });

        ord.auditSteps.push({
          step: "Bước 4: Xác nhận giữ hàng đóng gói",
          status: "OK",
          detail: `Đã giữ [${ord.quantity}] sản phẩm riêng cho kênh [${chName}] từ lô: ${batchText}. Số lượng sẵn sàng bán còn lại: [${inv.availableStock}] (Đã đồng bộ lên bảng Theo dõi trạng thái các sàn).`
        });

        this.addLog(
          "success",
          `[Ưu tiên #${ord.fifoRank} - ĐÃ GIỮ HÀNG] Đơn ${ord.orderId} (${chName}) lúc ${ord.orderTime.split(" ")[1]}: Giữ ${ord.quantity} x ${ord.sku} (${batchText}). Sẵn sàng bán: ${beforeAvailable} ➔ ${inv.availableStock}.`
        );
      } else {
        ord.status = "BACKORDER";
        ord.stockSnapshot = {
          before: beforeAvailable,
          requested: ord.quantity,
          after: beforeAvailable
        };

        ord.auditSteps.push({
          step: "Bước 3: Kiểm tra số lượng sẵn sàng bán",
          status: "WARN",
          detail: `Thứ tự ưu tiên: Đơn thứ #${ord.fifoRank} của mã ${ord.sku} (Đặt lúc ${ord.orderTime}). Số lượng sẵn sàng bán hiện chỉ còn [${beforeAvailable}] < Số lượng đặt [${ord.quantity}] (Do các đơn đặt trước đã giữ hết hàng).`
        });

        ord.auditSteps.push({
          step: "Bước 4: Tạm dừng giữ hàng (Thiếu hàng trong kho)",
          status: "WARN",
          detail: `Hệ thống tạm dừng giữ hàng và chuyển đơn sang trạng thái [Thiếu hàng / Cần nhập thêm] để tránh nhận đơn vượt quá lượng hàng thực tế.`
        });

        this.addLog(
          "warn",
          `[CHẶN BÁN LỐ - ƯU TIÊN #${ord.fifoRank}] Đơn ${ord.orderId} (${ord.channel}) lúc ${ord.orderTime.split(" ")[1]} yêu cầu ${ord.quantity} x ${ord.sku} nhưng tồn khả dụng = ${beforeAvailable}. Đã chặn bán lố!`
        );
      }
    }

    this.syncOrderCarriersFromShipments();
    this.broadcastInventorySync();
    if (window.cloudSync && !window.cloudSync.isPulling) {
      window.cloudSync.scheduleCloudPush("ALLOCATION_SYNC");
    }
  }

  formatSyncDateTime(date = new Date()) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}-${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }

  /**
   * Bật hoặc tạm ngưng trạng thái kết nối đồng bộ của một trong 5 kênh bán hàng.
   * @param {*} chKey - Tham số đầu vào `chKey`.
   * @returns {Object|null}
   */
  toggleChannelConnection(chKey) {
    const ch = this.channels && this.channels[chKey];
    if (!ch) return null;

    const nextState = ch.isConnected === false;
    ch.isConnected = nextState;
    const nowStr = this.formatSyncDateTime();
    ch.lastSync = nowStr;
    ch.syncCount += 1;

    if (!nextState) {
      this.addLog(
        "warn",
        `[TẠM NGƯNG SÀN] Đã chuyển [${ch.shortName}] sang trạng thái "Hủy kết nối": đưa số lượng hàng bán trên sàn về 0 và tạm ngưng tiếp nhận đơn mới từ ${ch.shortName} (cập nhật lúc ${nowStr}).`
      );
    } else {
      const summaryStock = this.inventory.map((i) => `${i.sku}: ${i.availableStock}`).join(" | ");
      this.addLog(
        "sync",
        `[KẾT NỐI LẠI SÀN] Đã bật lại [${ch.shortName}] sang "Đang kết nối" — đồng bộ lại số lượng sẵn sàng bán thực tế lên ${ch.shortName} lúc ${nowStr}: [ ${summaryStock} ].`
      );
    }

    if (window.cloudSync && !window.cloudSync.isPulling) {
      window.cloudSync.scheduleCloudPush("CHANNEL_TOGGLE");
    }

    return { isConnected: nextState, channelName: ch.shortName, timestamp: nowStr };
  }

  /**
   * Cập nhật thống kê số lượng giữ chỗ và phát tín hiệu đồng bộ tồn khả dụng ra các kênh đang bật kết nối.
   * @returns {void}
   */
  broadcastInventorySync() {
    const nowStr = this.formatSyncDateTime();
    const activeNames = [];
    const pausedNames = [];

    Object.keys(this.channels).forEach((chKey) => {
      const ch = this.channels[chKey];
      if (ch.isConnected === false) {
        pausedNames.push(ch.shortName);
      } else {
        ch.lastSync = nowStr;
        ch.syncCount += 1;
        activeNames.push(ch.shortName);
      }
    });

    const summaryStock = this.inventory
      .map((i) => `${i.sku}: ${i.availableStock}`)
      .join(" | ");

    if (activeNames.length > 0) {
      this.addLog(
        "sync",
        `[ĐỒNG BỘ LƯỢNG HÀNG BÁN] Cập nhật số lượng sẵn sàng bán lên ${activeNames.join(", ")} lúc ${nowStr}: [ ${summaryStock} ].${
          pausedNames.length > 0 ? ` (Đang tạm ngưng: ${pausedNames.join(", ")})` : ""
        }`
      );
    }
  }

  /**
   * Nhập bổ sung tồn kho vật lý cho một mã SKU, tự động tạo lô hàng mới (Batch) và chạy lại thuật toán cấp hàng cho đơn đang chờ.
   * @param {*} sku - Tham số đầu vào `sku`.
   * @param {*} additionalQty - Tham số đầu vào `additionalQty`.
   * @returns {boolean}
   */
  restockSku(sku, additionalQty) {
    const invItem = window.INITIAL_INVENTORY.find((i) => i.sku === sku);
    if (!invItem || additionalQty <= 0) return;

    invItem.physicalStock += additionalQty;
    const sec = String(new Date().getSeconds()).padStart(2, "0");
    invItem.batches.push({
      batchCode: `LO-BOSUNG-${sec}`,
      qrCode: `OD-BS-${sec}`,
      importDate: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`,
      expiryDate: `${new Date().getFullYear() + 1}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`,
      initialQty: additionalQty,
      remainingQty: additionalQty
    });

    this.addLog(
      "info",
      `[NHẬP KHO BỔ SUNG] Đã nhập bù +${additionalQty} sản phẩm cho mã [${sku}]. Hệ thống tự động chạy lại phân bổ giữ hàng ưu tiên cho đơn đang chờ!`
    );
    this.recalculateAllAllocations();
  }

  /**
   * Thêm mới một mặt hàng SKU kèm lô hàng khởi tạo ban đầu vào danh mục tồn kho.
   * @param {*} options - Tham số đầu vào `options`.
   * @returns {Object}
   */
  addNewInventoryProduct({ sku, name, category, unit, price, initialQty, batchCode, expiryDate }) {
    const cleanSku = String(sku || "").trim().toUpperCase();
    const cleanName = String(name || "").trim();
    const cleanCategory = String(category || "").trim();
    const cleanUnit = String(unit || "Cái").trim() || "Cái";
    const cleanPrice = Math.round(Number(price) || 0);
    const cleanQty = parseInt(initialQty, 10) || 0;
    const cleanBatch = String(batchCode || "").trim().toUpperCase();

    if (!cleanCategory) {
      return { success: false, error: "Vui lòng nhập hoặc chọn Danh mục sản phẩm." };
    }
    if (!cleanSku) {
      return { success: false, error: "Vui lòng nhập Mã sản phẩm." };
    }
    if (!cleanName) {
      return { success: false, error: "Vui lòng nhập Tên sản phẩm." };
    }
    if (!cleanUnit) {
      return { success: false, error: "Vui lòng nhập Đơn vị tính." };
    }
    if (!Number.isFinite(cleanPrice) || cleanPrice <= 0) {
      return { success: false, error: "Đơn giá phải lớn hơn 0 VND." };
    }
    if (!Number.isFinite(cleanQty) || cleanQty < 1) {
      return { success: false, error: "Số lượng nhập đầu phải lớn hơn hoặc bằng 1." };
    }
    if (!cleanBatch) {
      return { success: false, error: "Vui lòng nhập Mã lô đầu tiên." };
    }

    const baseList = Array.isArray(window.INITIAL_INVENTORY) ? window.INITIAL_INVENTORY : [];
    if (baseList.some((i) => String(i.sku || "").trim().toUpperCase() === cleanSku)) {
      return { success: false, error: `Mã sản phẩm "${cleanSku}" đã tồn tại trong kho.` };
    }
    const batchExists = baseList.some(
      (i) =>
        Array.isArray(i.batches) &&
        i.batches.some((b) => String(b.batchCode || "").trim().toUpperCase() === cleanBatch)
    );
    if (batchExists) {
      return { success: false, error: `Mã lô "${cleanBatch}" đã tồn tại trong kho.` };
    }

    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const todayIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const defaultExpIso = `${now.getFullYear() + 1}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const cleanExpiry = String(expiryDate || "").trim() || defaultExpIso;
    const qrSuffix = cleanBatch.replace(/[^A-Z0-9]/g, "").slice(-6) || String(Date.now()).slice(-6);
    const cleanQr = `OD-${qrSuffix}`;

    const newItem = {
      sku: cleanSku,
      name: cleanName,
      category: cleanCategory,
      unit: cleanUnit,
      price: cleanPrice,
      maxCapacity: Math.max(40, cleanQty * 2),
      physicalStock: cleanQty,
      reservedStock: 0,
      availableStock: cleanQty,
      channelReserved: { SHOPEE: 0, TIKTOK: 0, LAZADA: 0, FACEBOOK: 0, POS: 0 },
      batches: [
        {
          batchCode: cleanBatch,
          qrCode: cleanQr,
          importDate: todayIso,
          expiryDate: cleanExpiry,
          initialQty: cleanQty,
          remainingQty: cleanQty
        }
      ]
    };

    window.INITIAL_INVENTORY.push(newItem);
    this.addLog(
      "info",
      `[THÊM SẢN PHẨM MỚI] Đã thêm ${cleanSku} — ${cleanName} (Danh mục: ${cleanCategory} · Đơn giá: ${cleanPrice.toLocaleString("vi-VN")} VND · Nhập đầu: ${cleanQty} ${cleanUnit} · Mã lô: ${cleanBatch}).`
    );
    this.recalculateAllAllocations();
    return { success: true, item: newItem };
  }

  /**
   * Cập nhật trạng thái xác nhận sàn (CONFIRMED / UNCONFIRMED) của một đơn hàng và tính lại phân bổ giữ hàng.
   * @param {*} orderId - Tham số đầu vào `orderId`.
   * @param {*} forceState - Tham số đầu vào `forceState`.
   * @returns {Object|null}
   */
  toggleOrderConfirmation(orderId, forceState) {
    const ord = this.orders.find((o) => o.orderId === orderId);
    if (!ord || ord.platformStatus === "CANCELLED" || ord.status === "INVALID") return null;

    const currentConfirmed = ord.platformStatus !== "UNCONFIRMED";
    const nextConfirmed = typeof forceState === "boolean" ? forceState : !currentConfirmed;
    ord.platformStatus = nextConfirmed ? "CONFIRMED" : "UNCONFIRMED";

    if (nextConfirmed) {
      this.addLog(
        "sync",
        `[XÁC NHẬN ĐƠN ➔ SÀN ${ord.channel}] Người dùng đã gạt Xác nhận đơn ${ord.orderId}. Đã gửi xác nhận về sàn ${ord.channel} và kích hoạt phân bổ giữ hàng!`
      );
    } else {
      this.addLog(
        "warn",
        `[CHỜ XÁC NHẬN] Đơn ${ord.orderId} (${ord.channel}) được chuyển về trạng thái "Chờ xác nhận". Đã giải phóng tồn kho tạm giữ để điều phối linh hoạt.`
      );
    }

    this.recalculateAllAllocations();
    return ord;
  }

  // Chuyển trạng thái vận đơn (Chờ lấy hàng / Đang giao hàng / Giao thành công / Giao thất bại)
  /**
   * Chuyển đổi trạng thái giao nhận vận đơn, cập nhật lịch sử hành trình, tiến độ phần trăm và trạng thái liên kết.
   * @param {*} trackingCode - Tham số đầu vào `trackingCode`.
   * @param {*} nextStatus - Tham số đầu vào `nextStatus`.
   * @param {*} options - Tham số đầu vào `options`.
   * @returns {Object|null}
   */
  updateShipmentStatus(trackingCode, nextStatus, options = {}) {
    const code = String(trackingCode || "").trim();
    if (!code || !Array.isArray(this.shipments)) return null;
    const shipment = this.shipments.find((s) => String(s.trackingCode || "").trim() === code);
    if (!shipment) return null;

    const validStatuses = ["PENDING_PICKUP", "IN_TRANSIT", "DELIVERED", "FAILED_RETURNING"];
    const targetStatus = validStatuses.includes(String(nextStatus || "").toUpperCase())
      ? String(nextStatus).toUpperCase()
      : "PENDING_PICKUP";

    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const nowStr = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const timeOnly = nowStr.split(" ")[1];

    const progressMap = {
      PENDING_PICKUP: 20,
      IN_TRANSIT: 65,
      DELIVERED: 100,
      FAILED_RETURNING: 50
    };
    const locationMap = {
      PENDING_PICKUP: `Đã đóng gói tại Kho Phường Bình Phú — Chờ bưu tá ${shipment.carrier} tới lấy`,
      IN_TRANSIT: `Bưu tá ${shipment.carrier} đang trên đường giao đến người nhận`,
      DELIVERED: `Đã giao hàng thành công cho ${shipment.receiver?.name || "người nhận"}`,
      FAILED_RETURNING: `Giao chưa thành công — Đang chờ xử lý chuyển hoàn về Kho Phường Bình Phú`
    };
    const titleMap = {
      PENDING_PICKUP: "Chờ bàn giao bưu tá lấy hàng",
      IN_TRANSIT: "Đang vận chuyển đến người nhận",
      DELIVERED: "Giao hàng thành công & Hoàn tất ký nhận điện tử",
      FAILED_RETURNING: "Giao thất bại / Chờ chuyển hoàn"
    };

    const prevStatus = shipment.status;
    shipment.status = targetStatus;
    shipment.statusLabel = this.getShipmentStatusLabel(targetStatus);
    shipment.progressPercent = progressMap[targetStatus] || 20;
    shipment.lastUpdateTime = nowStr;
    shipment.currentLocation = locationMap[targetStatus] || shipment.currentLocation;
    if (!Array.isArray(shipment.timeline)) shipment.timeline = [];
    shipment.timeline.push({
      time: timeOnly,
      title: titleMap[targetStatus] || "Cập nhật trạng thái vận đơn",
      desc: `Chuyển trạng thái vận đơn ${code} từ [${this.getShipmentStatusTextVi(prevStatus)}] sang [${this.getShipmentStatusTextVi(targetStatus)}].`,
      location: shipment.currentLocation
    });

    this.syncOrderCarriersFromShipments();
    this.addLog(
      "sync",
      `[VẬN ĐƠN] Đã chuyển trạng thái ${code} (${shipment.orderId}): ${this.getShipmentStatusTextVi(prevStatus)} → ${this.getShipmentStatusTextVi(targetStatus)}.`
    );

    if (!options.silentPush && window.cloudSync && !window.cloudSync.isPulling) {
      window.cloudSync.scheduleCloudPush("SHIPMENT_STATUS_SYNC");
    }
    return shipment;
  }

  /**
   * Trả về nhãn trạng thái xử lý đơn hàng bằng tiếng Việt phục vụ hiển thị và nhật ký đối chiếu.
   * @param {*} ord - Tham số đầu vào `ord`.
   * @returns {string}
   */
  getOrderStatusTextVi(ord) {
    if (!ord) return "Không xác định";
    if (ord.platformStatus === "CANCELLED" || ord.status === "CANCELLED") return "Đã hủy";
    if (ord.platformStatus === "UNCONFIRMED" || ord.status === "PENDING") return "Chờ xác nhận";
    if (ord.status === "ALLOCATED") return "Đã giữ hàng";
    if (ord.status === "BACKORDER") return "Thiếu tồn kho";
    if (ord.status === "INVALID") return "Đơn lỗi thông tin";
    return "Đang xử lý";
  }

  /**
   * Trả về nhãn trạng thái vận chuyển tiếng Việt tương ứng với mã trạng thái vận đơn.
   * @param {*} statusCode - Tham số đầu vào `statusCode`.
   * @returns {string}
   */
  getShipmentStatusTextVi(statusCode) {
    const st = String(statusCode || "PENDING_PICKUP").toUpperCase();
    if (st === "IN_TRANSIT") return "Đang giao hàng";
    if (st === "DELIVERED") return "Giao thành công";
    if (st === "FAILED_RETURNING") return "Giao thất bại / Chờ hoàn";
    return "Chờ lấy hàng";
  }

  // Tính dấu vân tay dữ liệu vận hành chuẩn hóa (đơn hàng, tồn kho/lô hàng, vận đơn, lịch sử vận đơn — bỏ qua trường thời gian hiển thị/UI tạm)
  /**
   * Tính dấu vân tay trạng thái vận hành (đơn hàng, tồn kho, lô hàng, vận đơn) để so sánh sai khác với bản gốc Google Sheets khi tắt Chế độ thử nghiệm.
   * @returns {string}
   */
  computeOperationalFingerprint() {
    const normStr = (v) => String(v === null || v === undefined ? "" : v).trim();
    const normNum = (v) => {
      const n = Number(v);
      return Number.isFinite(n) ? n : 0;
    };

    const shipmentsRaw = Array.isArray(this.shipments) ? this.shipments : [];

    const canonicalOrders = (Array.isArray(this.orders) ? this.orders : [])
      .map((o) => {
        const order = o || {};
        const allocBatches = (Array.isArray(order.allocatedBatches) ? order.allocatedBatches : [])
          .map((b) => ({
            batchCode: normStr(b && b.batchCode),
            qrCode: normStr(b && b.qrCode),
            expiryDate: normStr(b && b.expiryDate),
            takenQty: normNum(b && b.takenQty)
          }))
          .sort((a, b) => a.batchCode.localeCompare(b.batchCode));
        return {
          orderId: normStr(order.orderId),
          channel: normStr(order.channel).toUpperCase(),
          sku: normStr(order.sku).toUpperCase(),
          productName: normStr(order.productName),
          quantity: normNum(order.quantity),
          unitPrice: normNum(order.unitPrice),
          status: normStr(order.status).toUpperCase(),
          platformStatus: normStr(order.platformStatus).toUpperCase(),
          carrier: normStr(order.carrier) || this.resolveOrderCarrier(order, shipmentsRaw),
          trackingCode: normStr(order.trackingCode),
          paymentMethod: normStr(order.paymentMethod),
          customerName: normStr(order.customerName),
          customerPhone: this.normalizePhoneVN(order.customerPhone),
          shippingAddress: normStr(order.shippingAddress),
          orderTime: normStr(order.orderTime),
          allocatedBatches: allocBatches
        };
      })
      .sort((a, b) => a.orderId.localeCompare(b.orderId));

    const canonicalInventory = (Array.isArray(this.inventory) ? this.inventory : [])
      .map((it) => {
        const item = it || {};
        const batches = (Array.isArray(item.batches) ? item.batches : [])
          .map((b) => ({
            batchCode: normStr(b && b.batchCode),
            qrCode: normStr(b && b.qrCode),
            importDate: normStr(b && b.importDate),
            expiryDate: normStr(b && b.expiryDate),
            initialQty: normNum(b && b.initialQty !== undefined ? b.initialQty : b && b.remainingQty),
            remainingQty: normNum(b && b.remainingQty !== undefined ? b.remainingQty : b && b.initialQty)
          }))
          .sort((a, b) => a.batchCode.localeCompare(b.batchCode));
        return {
          sku: normStr(item.sku).toUpperCase(),
          name: normStr(item.name),
          category: normStr(item.category),
          unitPrice: normNum(item.unitPrice),
          physicalStock: normNum(item.physicalStock),
          reservedStock: normNum(item.reservedStock),
          availableStock: normNum(item.availableStock),
          batches
        };
      })
      .sort((a, b) => a.sku.localeCompare(b.sku));

    const canonicalShipments = shipmentsRaw
      .map((s) => {
        const sh = s || {};
        const timeline = (Array.isArray(sh.timeline) ? sh.timeline : []).map((t) => ({
          title: normStr(t && t.title),
          desc: normStr(t && t.desc),
          location: normStr(t && t.location)
        }));
        return {
          trackingCode: normStr(sh.trackingCode),
          orderId: normStr(sh.orderId),
          channel: normStr(sh.channel).toUpperCase(),
          carrier: normStr(sh.carrier),
          shippingTier: normStr(sh.shippingTier).toUpperCase(),
          status: normStr(sh.status).toUpperCase(),
          totalCod: normNum(sh.totalCod !== undefined ? sh.totalCod : sh.codAmount),
          shippingFee: normNum(sh.shippingFee),
          productName: normStr(sh.productName),
          quantity: normNum(sh.quantity),
          batchCode: normStr(sh.batchCode),
          receiverName: normStr((sh.receiver && sh.receiver.name) || sh.receiverName),
          receiverPhone: this.normalizePhoneVN((sh.receiver && sh.receiver.phone) || sh.receiverPhone),
          receiverAddress: normStr((sh.receiver && sh.receiver.address) || sh.receiverAddress),
          timeline
        };
      })
      .sort((a, b) => (a.trackingCode || a.orderId).localeCompare(b.trackingCode || b.orderId));

    const wbRaw = window.AppUI && Array.isArray(window.AppUI.waybillHistory) ? window.AppUI.waybillHistory : [];
    const canonicalWaybills = wbRaw
      .map((w) => {
        const wb = w || {};
        return {
          trackingCode: normStr(wb.trackingCode),
          orderId: normStr(wb.orderId),
          channel: normStr(wb.channel).toUpperCase(),
          carrier: normStr(wb.carrier),
          customerName: normStr(wb.customerName || (wb.receiver && wb.receiver.name)),
          customerPhone: this.normalizePhoneVN(wb.customerPhone || (wb.receiver && wb.receiver.phone)),
          address: normStr(wb.address || (wb.receiver && wb.receiver.address)),
          productName: normStr(wb.productName),
          quantity: normNum(wb.quantity),
          totalAmount: normNum(wb.totalAmount !== undefined ? wb.totalAmount : wb.codAmount),
          batchCode: normStr(wb.batchCode)
        };
      })
      .sort((a, b) => (a.trackingCode || a.orderId).localeCompare(b.trackingCode || b.orderId));

    return JSON.stringify({
      orders: canonicalOrders,
      inventory: canonicalInventory,
      shipments: canonicalShipments,
      waybillHistory: canonicalWaybills
    });
  }

  // Chụp bản lưu sâu trạng thái vận hành ngay trước thao tác để hỗ trợ Hoàn tác 1 bước
  /**
   * Chụp bản sao trạng thái nghiệp vụ trước khi thao tác để phục vụ cơ chế Đối chiếu Trước → Sau và Hoàn tác 1 bước.
   * @returns {Object}
   */
  captureOperationalSnapshot() {
    return {
      initialInventory: JSON.parse(JSON.stringify(window.INITIAL_INVENTORY || [])),
      baseInitialInventory: JSON.parse(JSON.stringify(this.baseInitialInventory || window.INITIAL_INVENTORY || [])),
      inventory: JSON.parse(JSON.stringify(this.inventory || [])),
      orders: JSON.parse(JSON.stringify(this.orders || [])),
      shipments: JSON.parse(JSON.stringify(this.shipments || [])),
      waybillHistory:
        window.AppUI && Array.isArray(window.AppUI.waybillHistory)
          ? JSON.parse(JSON.stringify(window.AppUI.waybillHistory))
          : []
    };
  }

  // Xóa sạch trạng thái hoàn tác và lịch sử snapshot tạm trong RAM khi chuyển phiên / đăng xuất
  /**
   * Xóa bản ghi thao tác có thể hoàn tác hiện tại.
   * @returns {void}
   */
  clearReversibleAction() {
    this.lastActionUndoRecord = null;
    this.actionHistoryDiffs = [];
  }

  // Suy luận phân hệ phát sinh hành động cho kiểm soát phân quyền Thanh Hoàn tác
  /**
   * Xác định mã phân hệ nguồn gắn với thao tác vừa ghi nhận để hiển thị thanh hoàn tác đúng ngữ cảnh.
   * @param {*} actionType - Tham số đầu vào `actionType`.
   * @param {*} explicitModuleKey - Tham số đầu vào `explicitModuleKey`.
   * @param {*} sourceTab - Tham số đầu vào `sourceTab`.
   * @returns {string}
   */
  resolveReversibleModuleKey(actionType, explicitModuleKey = "", sourceTab = "") {
    const norm = (k) => {
      const raw = String(k || "").trim();
      if (raw === "fifo") return "shipping";
      if (raw === "backorder") return "ingest";
      return raw;
    };
    const explicit = norm(explicitModuleKey);
    if (explicit) return explicit;
    const tabFallback = norm(
      sourceTab || (typeof window !== "undefined" && window.AppUI && window.AppUI.currentMenuTab) || ""
    );
    switch (String(actionType || "").toUpperCase()) {
      case "CREATE_WAYBILL":
      case "UPDATE_WAYBILL":
        return "qr_api";
      case "RESTOCK":
      case "ADD_PRODUCT":
        return "inventory";
      case "UPDATE_SHIPMENT_STATUS":
        return "shipping";
      case "APPROVE_ORDER":
      case "UNCONFIRM_ORDER":
      case "BATCH_APPROVE_ORDERS":
        return tabFallback || "ingest";
      case "CANCEL_ORDER":
        return tabFallback || "dashboard";
      default:
        return tabFallback || "dashboard";
    }
  }

  // Lưu bản đối chiếu Trước → Sau và kích hoạt trạng thái có thể Hoàn tác 1 bước
  recordReversibleAction({
    actionType,
    actionLabel,
    targetCode,
    beforeSummary,
    afterSummary,
    beforeSnapshot,
    moduleKey,
    sourceTab,
    actorUserId,
    actorUsername
  }) {
    if (!beforeSnapshot) return null;
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const timeStr = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const cleanBefore = String(beforeSummary || "Trạng thái trước").trim();
    const cleanAfter = String(afterSummary || "Trạng thái sau").trim();
    const cleanTarget = String(targetCode || "").trim();
    const cleanLabel = String(actionLabel || "Thao tác nghiệp vụ").trim();

    const curUser = (typeof window !== "undefined" && window.userAuth && window.userAuth.currentUser) || null;
    const resolvedActorUserId = String(actorUserId || (curUser && (curUser.id || curUser.username)) || "").trim();
    const resolvedActorUsername = String(actorUsername || (curUser && (curUser.username || curUser.id)) || "").trim();
    const resolvedModuleKey = this.resolveReversibleModuleKey(actionType, moduleKey, sourceTab);

    const record = {
      id: "ACT-" + Date.now() + "-" + Math.floor(Math.random() * 100),
      time: timeStr,
      actionType: actionType || "OPERATIONAL_ACTION",
      actionLabel: cleanLabel,
      targetCode: cleanTarget,
      beforeSummary: cleanBefore,
      afterSummary: cleanAfter,
      diffText: `${cleanBefore} → ${cleanAfter}`,
      undoDiffText: `Từ [${cleanAfter}] → Về [${cleanBefore}]`,
      actorUserId: resolvedActorUserId,
      actorUsername: resolvedActorUsername,
      moduleKey: resolvedModuleKey,
      snapshot: beforeSnapshot
    };

    this.lastActionUndoRecord = record;
    this.actionHistoryDiffs.unshift({
      id: record.id,
      time: record.time,
      actionType: record.actionType,
      actionLabel: record.actionLabel,
      targetCode: record.targetCode,
      beforeSummary: record.beforeSummary,
      afterSummary: record.afterSummary,
      diffText: record.diffText
    });
    if (this.actionHistoryDiffs.length > 50) {
      this.actionHistoryDiffs.pop();
    }

    this.addLog(
      "info",
      `[ĐỐI CHIẾU TRƯỚC → SAU · ${cleanLabel}] ${cleanTarget ? cleanTarget + ": " : ""}${cleanBefore} → ${cleanAfter}`
    );

    if (
      window.cloudSync &&
      window.cloudSync.isSandboxMode &&
      typeof window.cloudSync.recordSandboxChange === "function"
    ) {
      window.cloudSync.recordSandboxChange({
        actionType: record.actionType,
        actionLabel: cleanLabel,
        targetCode: cleanTarget,
        summary: record.diffText
      });
    }
    return record;
  }

  // Hoàn tác chính xác 1 bước vừa làm + ghi nhận ngay vào Nhật ký Hệ thống (chỉ phát tối đa 1 lệnh SYNC_ALL khi tắt Chế độ thử nghiệm)
  /**
   * Thực thi hoàn tác 1 bước về bản chụp trạng thái trước đó, ghi nhật ký kiểm toán và phát đúng 1 nhịp đồng bộ.
   * @param {*} actorUser - Tham số đầu vào `actorUser`.
   * @returns {Object}
   */
  undoLastAction(actorUser = null) {
    const rec = this.lastActionUndoRecord;
    if (!rec || !rec.snapshot) {
      return {
        success: false,
        message: "Chưa có thao tác nghiệp vụ gần nhất để hoàn tác."
      };
    }

    // Tiêu thụ bản hoàn tác (hoàn tác đúng 1 bước)
    this.lastActionUndoRecord = null;
    const snap = rec.snapshot;

    if (Array.isArray(snap.initialInventory)) {
      window.INITIAL_INVENTORY = JSON.parse(JSON.stringify(snap.initialInventory));
    }
    if (Array.isArray(snap.baseInitialInventory)) {
      this.baseInitialInventory = JSON.parse(JSON.stringify(snap.baseInitialInventory));
    }
    this.inventory = JSON.parse(JSON.stringify(snap.inventory || []));
    this.orders = JSON.parse(JSON.stringify(snap.orders || []));
    this.shipments = JSON.parse(JSON.stringify(snap.shipments || []));

    if (window.AppUI) {
      window.AppUI.shipments = this.shipments;
      if (Array.isArray(snap.waybillHistory)) {
        window.AppUI.waybillHistory = JSON.parse(JSON.stringify(snap.waybillHistory));
      }
    }

    this.syncOrderCarriersFromShipments();

    const actor =
      actorUser ||
      (window.userAuth && window.userAuth.currentUser) ||
      (window.userAuth && Array.isArray(window.userAuth.users) && window.userAuth.users[0]) || {
        id: "system",
        fullName: "Hệ thống ODOMS",
        role: "Quản trị hệ thống"
      };
    const isHiddenActor = Boolean(actor.isHiddenBackup);
    const actorDisplayName = isHiddenActor ? "Quản trị hệ thống" : actor.fullName || "Hệ thống ODOMS";

    const undoActionText = `Hoàn tác [${rec.actionLabel}${rec.targetCode ? " — " + rec.targetCode : ""}]: Từ [${rec.afterSummary}] → Về [${rec.beforeSummary}]`;

    // Ghi dòng hoàn tác vào Nhật ký Hệ thống trong bộ nhớ mà KHÔNG phát riêng lệnh SYNC_USERS (tránh 2 POST chồng nhau)
    let logEntry = null;
    if (window.userAuth && typeof window.userAuth.recordAccessLog === "function") {
      logEntry = window.userAuth.recordAccessLog(
        {
          username: isHiddenActor ? "SYS-ADMIN" : actor.id || "system",
          fullName: actorDisplayName,
          role: actor.role || "Quản trị hệ thống",
          action: undoActionText,
          status: "SUCCESS"
        },
        { skipCloudSync: true }
      );
    }

    this.addLog(
      "warn",
      `[HOÀN TÁC 1 BƯỚC · ${rec.actionLabel}] ${rec.targetCode ? rec.targetCode + ": " : ""}Từ [${rec.afterSummary}] → Về [${rec.beforeSummary}] (Thực hiện bởi ${actorDisplayName}).`
    );

    const isSandbox = Boolean(window.cloudSync && window.cloudSync.isSandboxMode);
    let syncedToSheets = false;

    if (window.cloudSync && !window.cloudSync.isPulling) {
      if (isSandbox) {
        // Chế độ thử nghiệm đang bật: chỉ ghi nhận cục bộ trong phiên trình duyệt, 0 POST lên Google Sheets
        if (typeof window.cloudSync.recordSandboxChange === "function") {
          window.cloudSync.recordSandboxChange({
            actionType: "UNDO_LAST_ACTION",
            actionLabel: `Hoàn tác ${rec.actionLabel}`,
            targetCode: rec.targetCode,
            summary: rec.undoDiffText
          });
        }
        window.cloudSync.notifyUI();
      } else {
        // Chế độ thử nghiệm đang tắt: phát duy nhất 1 lệnh đồng bộ toàn bộ 6 trang tính (gồm trạng thái đã khôi phục & dòng mới trong NhatKy)
        window.cloudSync.scheduleCloudPush("UNDO_RESTORE_SYNC");
        syncedToSheets = true;
      }
    }

    return {
      success: true,
      record: rec,
      logEntry,
      syncedToSheets,
      isSandbox,
      message: `Đã hoàn tác ${rec.actionLabel}${rec.targetCode ? " (" + rec.targetCode + ")" : ""}: Từ [${rec.afterSummary}] → Về [${rec.beforeSummary}].`
    };
  }
}

window.userAuth = new UserAuthManager();
window.omsEngine = new OMSEngine();
window.normalizePhoneVN = (val) => window.omsEngine.normalizePhoneVN(val);

// ============================================================================
// BỘ ĐỒNG BỘ DỮ LIỆU 2 CHIỀU GIỮA THIẾT BỊ & SỔ GOOGLE SHEETS (6 TRANG TÍNH)
// ============================================================================
/**
 * Lớp trung gian lưu trữ lai (Hybrid Persistence) quản lý đồng bộ hai chiều giữa bộ nhớ trình duyệt (LocalStorage), đa tab trình duyệt và Backend Google Apps Script / Google Sheets.
 */
class CloudSyncAdapter {
  /**
   * Khởi tạo cấu hình đồng bộ CloudSyncAdapter, tự di trú URL Web App cũ, dọn bộ đệm legacy và thiết lập cờ bảo vệ chống ghi đè khi khởi động.
   */
  constructor() {
    this.DATASET_VERSION = "FASHION_2026_V4";
    this.MIN_FASHION_SKU_COUNT = 25;
    this.STORAGE_CONFIG_KEY = "ODOMS_CLOUD_CONFIG_V4";
    this.LEGACY_CONFIG_KEY = "ODOMS_CLOUD_CONFIG_V3";
    this.STORAGE_ENGINE_STATE_KEY = "ODOMS_ENGINE_STATE_V4";
    this.LEGACY_ENGINE_STATE_KEY = "ODOMS_ENGINE_STATE_V3";
    this.DEFAULT_ENDPOINT_URL = "https://script.google.com/macros/s/AKfycbzGbewh_ryStexjHWkYPrcc4fxNz7QITcubagebGuYHY6rqi7dnPS5dMHSCGxjpWJkX/exec";
    this.DEPRECATED_ENDPOINT_URLS = [
      "https://script.google.com/macros/s/AKfycbz6rZY-zx9nslSBnilGuggzeXFGbAe_3IwaQazglnCoh9lwZ7rrB6IDaAIAdqrfegUb/exec",
      "https://script.google.com/macros/s/AKfycbzErN8aA0OQhr00e1WC66cI3ubhbsEyp7djA_Y3338XZlAwZOny4OuH7_0V9L7ZWVVc/exec"
    ];
    // Danh sách đen (blocklist) duy nhất để phát hiện & thanh lọc bộ dữ liệu cũ (4 nhóm mã phi thời trang & 11 đơn tháng 10)
    this.LEGACY_BLOCKED_SKUS = [
      "SP-TAI-NGHE-02",
      "SP-BALO-LAP-03",
      "SP-BALO-LAP-04",
      "SP-BINH-NHIET-04",
      "SP-BINH-NHIET-05",
      "SP-BAN-PHIM-03",
      "SP-BAN-PHIM-05"
    ];
    this.LEGACY_BLOCKED_ORDER_PREFIXES = [
      "SP261022",
      "TT261022",
      "LZ261022",
      "POS261022",
      "FB261022"
    ];
    this.isPulling = false;
    this._initialPullSettled = false;
    this.isSandboxMode = false;
    this.cloudBaselineFingerprint = null;
    this.sandboxPendingChanges = [];
    this.pushDebounceTimer = null;
    this.userPushDebounceTimer = null;
    this.lastKnownDataVersion = "";
    this.lastPendingGuestCount = null;
    this._heartbeatInFlight = false;

    this.purgeLegacyStorageCache();
    const savedCfg = this.loadConfig();
    this.endpointUrl = savedCfg.endpointUrl || this.DEFAULT_ENDPOINT_URL;
    this.secretToken = savedCfg.secretToken || "ODOMS_SECURE_TOKEN_2026";
    this.autoSync = savedCfg.autoSync !== false;
    this.lastSyncTime = this.sanitizeLastSyncLabel(savedCfg.lastSyncTime || "Chưa đồng bộ");
    this.syncStatus = this.endpointUrl ? "CLOUD_READY" : "LOCAL_READY";

    this.initCrossTabSync();
  }

  // Thanh lọc tức thì bộ nhớ tạm V3 cũ hoặc nhãn "(Lưu trên máy)" của bản cũ
  /**
   * Dọn dẹp các khóa lưu trữ phiên bản cũ (V3) hoặc bản chụp chứa mã sản phẩm cũ khỏi LocalStorage.
   * @returns {void}
   */
  purgeLegacyStorageCache() {
    try {
      if (localStorage.getItem(this.LEGACY_ENGINE_STATE_KEY) !== null) {
        localStorage.removeItem(this.LEGACY_ENGINE_STATE_KEY);
      }
      const legacyCfgRaw = localStorage.getItem(this.LEGACY_CONFIG_KEY);
      if (legacyCfgRaw) {
        try {
          const legacyCfg = JSON.parse(legacyCfgRaw);
          if (legacyCfg && !localStorage.getItem(this.STORAGE_CONFIG_KEY)) {
            const legacyUrl = String(legacyCfg.endpointUrl || "").trim();
            const resolvedLegacyUrl =
              !legacyUrl || (this.DEPRECATED_ENDPOINT_URLS || []).includes(legacyUrl)
                ? this.DEFAULT_ENDPOINT_URL
                : legacyUrl;
            const migratedCfg = {
              endpointUrl: resolvedLegacyUrl,
              secretToken: legacyCfg.secretToken || "ODOMS_SECURE_TOKEN_2026",
              autoSync: legacyCfg.autoSync !== false,
              lastSyncTime: "Chưa đồng bộ"
            };
            localStorage.setItem(this.STORAGE_CONFIG_KEY, JSON.stringify(migratedCfg));
          }
        } catch (e) {
          // Ignore parse error
        }
        localStorage.removeItem(this.LEGACY_CONFIG_KEY);
      }
    } catch (e) {
      // Ignore storage error
    }
  }

  // Kiểm định xem bản chụp trong bộ nhớ thiết bị có chứa dữ liệu cũ (5 mã cũ / đơn 261022 / khác FASHION_2026_V4) không
  /**
   * Kiểm tra bản chụp dữ liệu LocalStorage có chứa mã sản phẩm cũ hoặc cấu trúc hỏng cần loại bỏ hay không.
   * @param {*} parsed - Tham số đầu vào `parsed`.
   * @returns {boolean}
   */
  isLegacyOrCorruptedSnapshot(parsed) {
    if (!parsed || typeof parsed !== "object") return true;
    if (parsed.datasetVersion !== this.DATASET_VERSION) return true;
    if (!Array.isArray(parsed.inventory) || parsed.inventory.length < this.MIN_FASHION_SKU_COUNT) return true;
    if (!Array.isArray(parsed.orders)) return true;

    const blockedSkus = this.LEGACY_BLOCKED_SKUS || [];
    const blockedPrefixes = this.LEGACY_BLOCKED_ORDER_PREFIXES || [];

    const checkInvList = [
      ...parsed.inventory,
      ...(Array.isArray(parsed.initialInventory) ? parsed.initialInventory : [])
    ];
    for (let i = 0; i < checkInvList.length; i++) {
      const sku = String((checkInvList[i] && checkInvList[i].sku) || "").trim().toUpperCase();
      if (blockedSkus.includes(sku)) return true;
    }

    let invalidCount = 0;
    for (let j = 0; j < parsed.orders.length; j++) {
      const ord = parsed.orders[j] || {};
      const ordId = String(ord.orderId || "").trim().toUpperCase();
      const ordSku = String(ord.sku || "").trim().toUpperCase();
      if (blockedSkus.includes(ordSku)) return true;
      if (ordId.includes("261022") || blockedPrefixes.some((p) => ordId.startsWith(p))) {
        return true;
      }
      if (String(ord.status || "").toUpperCase() === "INVALID") {
        invalidCount++;
      }
    }
    if (invalidCount > 3) return true;

    return false;
  }

  /**
   * Làm sạch chuỗi nhãn thời điểm đồng bộ gần nhất trước khi hiển thị lên giao diện Cài đặt.
   * @param {*} rawLabel - Tham số đầu vào `rawLabel`.
   * @returns {string}
   */
  sanitizeLastSyncLabel(rawLabel) {
    const s = String(rawLabel || "Chưa đồng bộ");
    return s
      .replace(/\(LocalStorage\)/gi, "(Lưu trên máy)")
      .replace(/\(Local\)/gi, "(Lưu trên máy)")
      .replace(/\(Lưu dự phòng Local\)/gi, "(Tạm lưu trên máy)")
      .replace(/\(Tải từ Cloud\)/gi, "(Đã tải từ Google Sheets)")
      .replace(/\(Google Sheets\)/gi, "(Đã gửi Google Sheets)");
  }

  /**
   * Định dạng thời gian đồng bộ hiện tại theo chuẩn DD/MM/YYYY HH:mm:ss.
   * @returns {string}
   */
  formatNow() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  /**
   * Nạp cấu hình đường dẫn Web App, khóa bảo mật và trạng thái Chế độ thử nghiệm từ LocalStorage.
   * @returns {Object}
   */
  loadConfig() {
    const defaultUrl = this.DEFAULT_ENDPOINT_URL;
    try {
      const raw = localStorage.getItem(this.STORAGE_CONFIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          const curUrl = String(parsed.endpointUrl || "").trim();
          const isDeprecated = Boolean(curUrl && (this.DEPRECATED_ENDPOINT_URLS || []).includes(curUrl));
          if (!curUrl || isDeprecated) {
            parsed.endpointUrl = defaultUrl;
            if (isDeprecated) {
              localStorage.setItem(this.STORAGE_CONFIG_KEY, JSON.stringify(parsed));
            }
          }
          return parsed;
        }
      }
    } catch (e) {
      // Ignore
    }
    return {
      endpointUrl: defaultUrl,
      secretToken: "ODOMS_SECURE_TOKEN_2026",
      autoSync: true,
      lastSyncTime: "Chưa đồng bộ"
    };
  }

  /**
   * Cập nhật và lưu cấu hình đồng bộ xuống LocalStorage.
   * @param {*} partial - Tham số đầu vào `partial`.
   * @returns {void}
   */
  saveConfig(partial = {}) {
    if (partial.endpointUrl !== undefined) {
      this.endpointUrl = String(partial.endpointUrl || "").trim();
    }
    if (partial.secretToken !== undefined) {
      this.secretToken = String(partial.secretToken || "ODOMS_SECURE_TOKEN_2026").trim();
    }
    if (partial.autoSync !== undefined) {
      this.autoSync = Boolean(partial.autoSync);
    }
    if (partial.lastSyncTime !== undefined) {
      this.lastSyncTime = this.sanitizeLastSyncLabel(partial.lastSyncTime);
    }

    try {
      localStorage.setItem(
        this.STORAGE_CONFIG_KEY,
        JSON.stringify({
          endpointUrl: this.endpointUrl,
          secretToken: this.secretToken,
          autoSync: this.autoSync,
          lastSyncTime: this.lastSyncTime
        })
      );
    } catch (e) {
      // Ignore
    }
    this.notifyUI();
  }

  /**
   * Ủy quyền tính dấu vân tay dữ liệu nghiệp vụ từ OMSEngine để đối soát với mốc Google Sheets.
   * @returns {string}
   */
  computeOperationalFingerprint() {
    if (window.omsEngine && typeof window.omsEngine.computeOperationalFingerprint === "function") {
      return window.omsEngine.computeOperationalFingerprint();
    }
    return "";
  }

  /**
   * Ghi nhận dấu vân tay trạng thái chuẩn mới nhất sau mỗi lần tải về (PULL_ALL) hoặc đẩy lên (SYNC_ALL) thành công.
   * @returns {void}
   */
  updateCloudBaselineFingerprint() {
    this.cloudBaselineFingerprint = this.computeOperationalFingerprint();
    return this.cloudBaselineFingerprint;
  }

  /**
   * Ghi nhận một thay đổi phát sinh trong Chế độ thử nghiệm (Sandbox) mà không gửi dữ liệu lên Google Sheets.
   * @param {*} options - Tham số đầu vào `options`.
   * @returns {void}
   */
  recordSandboxChange({ actionType, actionLabel, targetCode, summary } = {}) {
    if (!this.isSandboxMode) return;
    if (!Array.isArray(this.sandboxPendingChanges)) {
      this.sandboxPendingChanges = [];
    }
    this.sandboxPendingChanges.push({
      time: this.formatNow(),
      actionType: actionType || "OPERATIONAL_ACTION",
      actionLabel: String(actionLabel || "Thao tác nghiệp vụ").trim(),
      targetCode: String(targetCode || "").trim(),
      summary: String(summary || "").trim()
    });
  }

  /**
   * Xóa hàng đợi thay đổi thử nghiệm sau khi đã đồng bộ hoặc hủy thay đổi.
   * @returns {void}
   */
  clearSandboxPendingChanges() {
    this.sandboxPendingChanges = [];
  }

  // Bật / Tắt Chế độ thử nghiệm: không tự động kéo xóa hay đẩy Google Sheets; chỉ ghi Nhật ký Nghiệp vụ & cảnh báo khi có thay đổi thực khác bản gốc Google Sheets
  /**
   * Bật hoặc tắt Chế độ thử nghiệm (Sandbox Mode), tự động đối chiếu dấu vân tay với bản gốc Google Sheets khi tắt.
   * @param {*} enabled - Tham số đầu vào `enabled`.
   * @param {*} options - Tham số đầu vào `options`.
   * @returns {Object}
   */
  setSandboxMode(enabled, options = {}) {
    const nextState = Boolean(enabled);
    const silent = Boolean(options && options.silent);
    if (this.pushDebounceTimer) {
      clearTimeout(this.pushDebounceTimer);
      this.pushDebounceTimer = null;
    }
    if (this.userPushDebounceTimer) {
      clearTimeout(this.userPushDebounceTimer);
      this.userPushDebounceTimer = null;
    }

    if (nextState) {
      if (this.cloudBaselineFingerprint === null) {
        this.updateCloudBaselineFingerprint();
      }
      this.sandboxPendingChanges = [];
      this.isSandboxMode = true;
      if (!silent) {
        this.notifyUI();
      }
      return {
        isSandboxMode: true,
        pendingCount: 0,
        hasNetDiffFromSheet: false,
        shouldWarn: false,
        summaryText: ""
      };
    }

    this.isSandboxMode = false;
    const pendingChanges = Array.isArray(this.sandboxPendingChanges) ? this.sandboxPendingChanges.slice() : [];
    const currentFp = this.computeOperationalFingerprint();
    const hasNetDiffFromSheet =
      this.cloudBaselineFingerprint !== null && currentFp !== this.cloudBaselineFingerprint;
    const shouldWarn = pendingChanges.length >= 1 && hasNetDiffFromSheet === true;

    let summaryText = "";
    if (shouldWarn) {
      const shortItems = pendingChanges.slice(-3).map((ch) =>
        ch.targetCode ? `${ch.actionLabel} (${ch.targetCode})` : ch.actionLabel
      );
      const extra = pendingChanges.length > 3 ? ", ..." : "";
      summaryText = `${shortItems.join("; ")}${extra}`;
      if (!silent && window.omsEngine) {
        window.omsEngine.addLog(
          "warn",
          `[ĐÃ TẮT CHẾ ĐỘ THỬ NGHIỆM] Có ${pendingChanges.length} thay đổi chưa được đồng bộ lên Google Sheets: ${summaryText}.`
        );
      }
    } else {
      this.sandboxPendingChanges = [];
    }

    if (!silent) {
      this.notifyUI();
    }
    return {
      isSandboxMode: false,
      pendingCount: shouldWarn ? pendingChanges.length : 0,
      hasNetDiffFromSheet,
      shouldWarn,
      summaryText
    };
  }

  // 1. Lưu tức thì toàn bộ 6 bảng dữ liệu vào bộ nhớ trình duyệt trên máy
  /**
   * Lưu tức thời toàn bộ trạng thái đơn hàng, tồn kho, lô hàng, vận đơn và cấu hình kênh xuống LocalStorage (0ms).
   * @returns {void}
   */
  saveLocalStateSnapshot() {
    if (!window.omsEngine) return;
    if (this.isSandboxMode) return;
    try {
      if (typeof window.omsEngine.syncOrderCarriersFromShipments === "function") {
        window.omsEngine.syncOrderCarriersFromShipments();
      }
      const snapshot = {
        datasetVersion: this.DATASET_VERSION,
        updatedAt: this.formatNow(),
        allocationMode: window.omsEngine.allocationMode,
        initialInventory: window.INITIAL_INVENTORY,
        inventory: window.omsEngine.inventory,
        orders: window.omsEngine.orders,
        shipments: Array.isArray(window.omsEngine.shipments) ? window.omsEngine.shipments : []
      };
      if (this.isLegacyOrCorruptedSnapshot(snapshot)) {
        return;
      }
      localStorage.setItem(this.STORAGE_ENGINE_STATE_KEY, JSON.stringify(snapshot));
    } catch (e) {
      console.warn("Không thể lưu dữ liệu tạm trên thiết bị:", e);
    }
  }

  // 2. Khôi phục toàn bộ dữ liệu (bao gồm bảng Vận đơn) từ bộ nhớ thiết bị
  /**
   * Khôi phục trạng thái vận hành từ bản chụp LocalStorage hợp lệ khi khởi động ứng dụng.
   * @returns {boolean}
   */
  restoreLocalStateSnapshot() {
    if (!window.omsEngine) return false;
    try {
      this.purgeLegacyStorageCache();
      const raw = localStorage.getItem(this.STORAGE_ENGINE_STATE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (this.isLegacyOrCorruptedSnapshot(parsed)) {
        localStorage.removeItem(this.STORAGE_ENGINE_STATE_KEY);
        return false;
      }
      this.isPulling = true;
      if (Array.isArray(parsed.initialInventory) && parsed.initialInventory.length >= this.MIN_FASHION_SKU_COUNT) {
        window.INITIAL_INVENTORY = parsed.initialInventory;
        window.omsEngine.baseInitialInventory = JSON.parse(JSON.stringify(parsed.initialInventory));
      }
      if (Array.isArray(parsed.shipments)) {
        window.omsEngine.shipments = parsed.shipments.map((s) => window.omsEngine.normalizeShipmentPhones(s));
        if (window.AppUI) {
          window.AppUI.shipments = window.omsEngine.shipments;
        }
      }
      window.omsEngine.allocationMode = parsed.allocationMode || "FIFO_TIME";
      window.omsEngine.inventory = parsed.inventory;
      window.omsEngine.orders = parsed.orders.map((ord) => {
        if (ord && ord.orderTime && typeof window.omsEngine.parseAndFormatOrderTime === "function") {
          const pt = window.omsEngine.parseAndFormatOrderTime(ord.orderTime);
          ord.orderTime = pt.formatted;
          ord.timestampMs = pt.timestampMs;
        }
        if (ord && ord.customerPhone !== undefined && typeof window.omsEngine.normalizePhoneVN === "function") {
          ord.customerPhone = window.omsEngine.normalizePhoneVN(ord.customerPhone);
        }
        return ord;
      });
      if (typeof window.omsEngine.syncOrderCarriersFromShipments === "function") {
        window.omsEngine.syncOrderCarriersFromShipments();
      }
      this.isPulling = false;
      return true;
    } catch (e) {
      this.isPulling = false;
      return false;
    }
  }

  // 3. Đặt lịch tự động cập nhật sang Google Sheets
  /**
   * Lập lịch đẩy dữ liệu lên Google Sheets có gom nhóm (debounce 350ms) kèm chốt chặn isPulling và chế độ thử nghiệm.
   * @param {*} reason - Tham số đầu vào `reason`.
   * @returns {void}
   */
  scheduleCloudPush(reason = "AUTO_SYNC") {
    if (this.isSandboxMode) {
      if (this.pushDebounceTimer) {
        clearTimeout(this.pushDebounceTimer);
        this.pushDebounceTimer = null;
      }
      if (this.userPushDebounceTimer) {
        clearTimeout(this.userPushDebounceTimer);
        this.userPushDebounceTimer = null;
      }
      this.notifyUI();
      return;
    }

    this.saveLocalStateSnapshot();

    if (!this.autoSync || !this.endpointUrl) {
      this.syncStatus = "LOCAL_READY";
      this.saveConfig({ lastSyncTime: `${this.formatNow()} (Lưu trên máy)` });
      this.notifyUI();
      return;
    }

    // Chốt chặn 1: Tuyệt đối không cho phép bất kỳ lệnh đẩy nào lên Google Sheets khi chưa PULL_ALL thành công lần đầu
    if (!this._initialPullSettled) {
      return;
    }

    // Chốt chặn 2: Khi chỉ phát sinh đăng nhập / đăng xuất / quản lý nhân sự (AUDIT_LOGS_SYNC / USERS_RBAC_SYNC)
    // chỉ đẩy riêng bảng Nhân sự & Nhật ký (action: SYNC_USERS), tuyệt đối không gọi SYNC_ALL ghi đè Đặt hàng & Tồn kho
    if (reason === "AUDIT_LOGS_SYNC" || reason === "USERS_RBAC_SYNC") {
      if (this.userPushDebounceTimer) {
        clearTimeout(this.userPushDebounceTimer);
      }
      this.userPushDebounceTimer = setTimeout(() => {
        this.pushUsersAndLogsOnly(reason);
      }, 350);
      return;
    }

    this.saveConfig({ lastSyncTime: `${this.formatNow()} (Lưu trên máy)` });

    if (this.pushDebounceTimer) {
      clearTimeout(this.pushDebounceTimer);
    }
    this.pushDebounceTimer = setTimeout(() => {
      this.pushStateToCloud(reason, true);
    }, 350);
  }

  /**
   * Trích xuất mã phiên làm việc (sessionToken) hiện tại từ UserAuthManager để đính kèm yêu cầu API.
   * @returns {string}
   */
  getActiveSessionToken() {
    return (
      (window.userAuth && window.userAuth.currentUser && String(window.userAuth.currentUser.sessionToken || "").trim()) ||
      ""
    );
  }

  /**
   * Xử lý phản hồi thu hồi phiên (UNAUTHORIZED/SESSION_REVOKED) từ máy chủ và kích hoạt đăng xuất an toàn.
   * @param {*} message - Tham số đầu vào `message`.
   * @returns {void}
   */
  handleSessionRevokedResponse(message) {
    const msg = String(message || "Phiên làm việc đã kết thúc hoặc tài khoản bị từ chối quyền truy cập.").trim();
    if (window.AppUI && typeof window.AppUI.handleForcedSessionKickout === "function") {
      window.AppUI.handleForcedSessionKickout(msg);
    } else if (window.userAuth && typeof window.userAuth.saveActiveSession === "function") {
      window.userAuth.saveActiveSession(null);
    }
    return {
      success: false,
      mode: "SESSION_REVOKED",
      status: "SESSION_REVOKED",
      message: msg
    };
  }

  // 3b. Gửi riêng Nhật ký hoạt động (tuyệt đối không chạm vào DatHang, TonKho, LuuKho, VanDon và không ghi đè NhanSu)
  /**
   * Gửi yêu cầu HTTP POST (action AUDIT_LOGS_SYNC) đồng bộ riêng nhật ký vận hành lên bảng NhatKy mà không ghi đè dữ liệu nghiệp vụ khác.
   * @param {*} reason - Tham số đầu vào `reason`.
   * @returns {Promise<Object>}
   */
  async pushUsersAndLogsOnly(reason = "AUDIT_LOGS_SYNC") {
    if (this.isSandboxMode) {
      return {
        success: false,
        blocked: true,
        mode: "SANDBOX_BLOCKED",
        message: "Đang bật Chế độ thử nghiệm — đã chặn gửi dữ liệu lên Google Sheets."
      };
    }
    if (!this.endpointUrl || !this._initialPullSettled) return { success: false, mode: "SKIPPED_BEFORE_PULL" };
    const sessionToken = this.getActiveSessionToken();
    const payload = {
      action: "AUDIT_LOGS_SYNC",
      reason,
      datasetVersion: this.DATASET_VERSION,
      secret_token: this.secretToken,
      auditLogs: window.userAuth ? window.userAuth.accessLogs : []
    };
    if (sessionToken) payload.sessionToken = sessionToken;
    try {
      // [BACKEND API] Gọi HTTP REST tới Google Apps Script Web App (/exec) đồng bộ/xác thực với Google Sheets
      const response = await fetch(this.endpointUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
      const resJson = await response.json();
      if (resJson && resJson.status === "SESSION_REVOKED") {
        return this.handleSessionRevokedResponse(resJson.message);
      }
      return {
        success: Boolean(resJson && resJson.status === "SUCCESS"),
        mode: "CLOUD_LOGS_ONLY"
      };
    } catch (e) {
      return { success: false, mode: "FALLBACK_LOCAL" };
    }
  }

  // 4. Gửi 5 bảng nghiệp vụ (DatHang, TonKho, LuuKho, VanDon, NhatKy) lên Google Sheets — bảo vệ tuyệt đối NhanSu
  /**
   * Gửi yêu cầu HTTP POST (action SYNC_ALL) đồng bộ 5 bảng nghiệp vụ (DatHang, TonKho, LuuKho, VanDon, NhatKy) lên Google Apps Script (tách biệt hoàn toàn bảng NhanSu).
   * @param {*} reason - Tham số đầu vào `reason`.
   * @param {*} silent - Tham số đầu vào `silent`.
   * @returns {Promise<Object>}
   */
  async pushStateToCloud(reason = "MANUAL_PUSH", silent = false) {
    if (this.isSandboxMode) {
      this.notifyUI();
      return {
        success: false,
        blocked: true,
        mode: "SANDBOX_BLOCKED",
        message: "Đang bật Chế độ thử nghiệm — đã chặn gửi dữ liệu lên Google Sheets."
      };
    }
    if (window.omsEngine && typeof window.omsEngine.syncOrderCarriersFromShipments === "function") {
      window.omsEngine.syncOrderCarriersFromShipments();
    }
    this.saveLocalStateSnapshot();

    if (!this.endpointUrl) {
      this.syncStatus = "LOCAL_READY";
      this.saveConfig({ lastSyncTime: `${this.formatNow()} (Lưu trên máy)` });
      if (!silent && window.omsEngine) {
        window.omsEngine.addLog(
          "info",
          `[LƯU TRÊN MÁY] Đã lưu dữ liệu vận hành trên thiết bị hiện tại. Hãy dán đường dẫn Sổ Google Sheets trong mục Cài đặt để bật đồng bộ 2 chiều.`
        );
      }
      this.notifyUI();
      return {
        success: true,
        mode: "LOCAL_ONLY",
        message: "Đã lưu dữ liệu trực tiếp trên máy này (chưa nhập đường dẫn kết nối Sổ Google Sheets)."
      };
    }

    // Khóa cứng: Nếu chưa từng tải thành công từ Google Sheets (_initialPullSettled !== true), tự động chuyển sang kéo dữ liệu về trước, cấm ghi đè!
    if (!this._initialPullSettled) {
      if (!silent) {
        return this.pullStateFromCloud(false);
      }
      return {
        success: false,
        mode: "BLOCKED_UNTIL_PULL_SETTLED",
        message: "Hệ thống đang ưu tiên tải dữ liệu chuẩn từ Sổ Google Sheets trước để bảo vệ chống ghi đè."
      };
    }

    const candidateCheck = {
      datasetVersion: this.DATASET_VERSION,
      initialInventory: window.INITIAL_INVENTORY,
      inventory: window.omsEngine ? window.omsEngine.inventory : [],
      orders: window.omsEngine ? window.omsEngine.orders : []
    };
    if (this.isLegacyOrCorruptedSnapshot(candidateCheck)) {
      return {
        success: false,
        mode: "BLOCKED_LEGACY_PAYLOAD",
        message: "Đã chặn đẩy dữ liệu lên Google Sheets do phát hiện dữ liệu không khớp bộ Thời trang 2026 (25 mã sản phẩm)."
      };
    }

    this.syncStatus = "SYNCING";
    this.notifyUI();

    const shipmentsList = (
      window.omsEngine && Array.isArray(window.omsEngine.shipments)
        ? window.omsEngine.shipments
        : window.AppUI && Array.isArray(window.AppUI.shipments)
        ? window.AppUI.shipments
        : []
    ).map((s) => (window.omsEngine ? window.omsEngine.normalizeShipmentPhones({ ...s }) : s));

    const ordersList = (window.omsEngine ? window.omsEngine.orders : []).map((o) => ({
      ...o,
      customerPhone: window.omsEngine ? window.omsEngine.normalizePhoneVN(o.customerPhone) : o.customerPhone
    }));

    const activeTok = this.getActiveSessionToken();
    const payload = {
      action: "SYNC_ALL",
      datasetVersion: this.DATASET_VERSION,
      reason,
      secret_token: this.secretToken,
      orders: ordersList,
      inventory: window.omsEngine ? window.omsEngine.inventory : [],
      shipments: shipmentsList,
      auditLogs: window.userAuth ? window.userAuth.accessLogs : []
    };
    if (activeTok) payload.sessionToken = activeTok;

    try {
      // [BACKEND API] Gọi HTTP REST tới Google Apps Script Web App (/exec) đồng bộ/xác thực với Google Sheets
      const response = await fetch(this.endpointUrl, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(payload)
      });

      const resJson = await response.json();
      if (resJson && resJson.status === "SESSION_REVOKED") {
        this.syncStatus = "CLOUD_READY";
        this.notifyUI();
        return this.handleSessionRevokedResponse(resJson.message);
      }
      if (resJson && resJson.status === "SUCCESS") {
        if (resJson.dataVersion) {
          this.lastKnownDataVersion = String(resJson.dataVersion).trim();
        }
        this.syncStatus = "CLOUD_CONNECTED";
        this.updateCloudBaselineFingerprint();
        this.clearSandboxPendingChanges();
        if (window.AppUI && typeof window.AppUI.dismissSandboxUnsyncedBanner === "function") {
          window.AppUI.dismissSandboxUnsyncedBanner();
        }
        this.saveConfig({ lastSyncTime: `${this.formatNow()} (Đã gửi Google Sheets)` });
        if (window.omsEngine) {
          window.omsEngine.addLog(
            "sync",
            `[ĐỒNG BỘ GOOGLE SHEETS] Đã gửi thành công 5 bảng nghiệp vụ lên Sổ Google Sheets (${payload.orders.length} đơn hàng, ${payload.inventory.length} sản phẩm, ${payload.shipments.length} vận đơn).`
          );
        }
        this.notifyUI();
        return {
          success: true,
          mode: "CLOUD",
          message:
            resJson.message ||
            "Đã đồng bộ 5 bảng nghiệp vụ (Đặt hàng, Tồn kho, Lưu kho, Vận đơn, Nhật ký) lên Sổ Google Sheets thành công.",
          details: resJson.details
        };
      } else {
        throw new Error((resJson && resJson.message) || "Không nhận được phản hồi hợp lệ từ Sổ Google Sheets");
      }
    } catch (err) {
      this.syncStatus = "CLOUD_ERROR";
      this.saveConfig({ lastSyncTime: `${this.formatNow()} (Tạm lưu trên máy)` });
      if (window.omsEngine && !silent) {
        window.omsEngine.addLog(
          "warn",
          `[TẠM LƯU TRÊN MÁY] Chưa thể kết nối tới Sổ Google Sheets lúc này. Toàn bộ dữ liệu vận hành vẫn được giữ an toàn trên máy.`
        );
      }
      this.notifyUI();
      return {
        success: false,
        mode: "FALLBACK_LOCAL",
        message: "Chưa kết nối được Sổ Google Sheets — toàn bộ dữ liệu vẫn được lưu an toàn trên máy. Vui lòng kiểm tra đường dẫn liên kết hoặc kết nối mạng và thử lại."
      };
    }
  }

  // Chuẩn hóa hồ sơ nhân sự sạch tải về từ Google Sheets (0 chữ rõ, lọc ẩn tài khoản dự phòng)
  /**
   * Chuẩn hóa danh sách hồ sơ nhân sự tải từ máy chủ, bảo đảm không tồn tại dữ liệu nhạy cảm phía trình duyệt.
   * @param {*} pulledUsers - Tham số đầu vào `pulledUsers`.
   * @returns {Array<Object>}
   */
  sanitizePulledStaffProfiles(pulledUsers) {
    const list = Array.isArray(pulledUsers) ? pulledUsers : [];
    const auth = window.userAuth;
    return list
      .filter((u) => u && !u.isHiddenBackup)
      .map((u) => (auth ? auth.sanitizeClientProfile(u) : u))
      .filter(Boolean);
  }

  // Nhịp kiểm tra nền siêu nhẹ (POST thuần CacheService phía máy chủ, 0 khóa ghi, không đưa sessionToken lên URL)
  /**
   * Gửi nhịp tim định kỳ (POST action HEARTBEAT) tới Backend (thuần CacheService) để kiểm tra hiệu lực phiên, phiên bản dữ liệu, khách chờ duyệt và danh sách người dùng trực tuyến.
   * @returns {Promise<Object>}
   */
  async sendHeartbeat() {
    if (!this.endpointUrl || typeof fetch !== "function") {
      return { status: "SKIPPED" };
    }
    const activeTok = this.getActiveSessionToken();
    if (!activeTok) {
      return { status: "SKIPPED" };
    }
    try {
      // [BACKEND API] Gọi HTTP REST tới Google Apps Script Web App (/exec) đồng bộ/xác thực với Google Sheets
      const response = await fetch(this.endpointUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "HEARTBEAT",
          sessionToken: activeTok
        })
      });
      const resJson = await response.json();
      if (resJson && resJson.status === "SUCCESS" && Array.isArray(resJson.onlineUserIds)) {
        this.liveOnlineUserIds = resJson.onlineUserIds
          .map((id) => String(id || "").trim())
          .filter(Boolean);
      }
      if (
        resJson &&
        resJson.status === "SUCCESS" &&
        resJson.idleTimeoutSec !== undefined &&
        resJson.idleTimeoutSec !== null &&
        window.userAuth &&
        window.userAuth.currentUser &&
        window.userAuth.currentUser.permissions
      ) {
        const nextIdleSec =
          typeof window.clampIdleTimeoutSec === "function"
            ? window.clampIdleTimeoutSec(resJson.idleTimeoutSec)
            : Math.min(300, Math.max(5, Math.round(Number(resJson.idleTimeoutSec) || 300)));
        const curAuth = window.userAuth.currentUser.permissions.auth || { skipOtpVerify: false, idleTimeoutSec: 300 };
        if (Number(curAuth.idleTimeoutSec || 300) !== nextIdleSec) {
          window.userAuth.currentUser.permissions.auth = Object.assign({}, curAuth, { idleTimeoutSec: nextIdleSec });
          window.userAuth.saveActiveSession(window.userAuth.currentUser, window.userAuth.currentUser.sessionToken);
          if (window.AppUI && typeof window.AppUI.refreshIdleTimeoutConfig === "function") {
            window.AppUI.refreshIdleTimeoutConfig();
          }
        }
      }
      return resJson && typeof resJson === "object" ? resJson : { status: "NETWORK_ERROR" };
    } catch (err) {
      return { status: "NETWORK_ERROR" };
    }
  }

  // Chỉ tải làm mới danh sách nhân sự/khách chờ duyệt mà không đóng hộp thoại đang mở và không ghi đè dữ liệu thử nghiệm
  /**
   * Tải ngầm danh sách nhân sự cập nhật mới nhất từ máy chủ mà không làm gián đoạn giao diện đang thao tác.
   * @returns {Promise<Object>}
   */
  async pullStaffUsersSilent() {
    if (!this.endpointUrl || typeof fetch !== "function" || !window.userAuth) {
      return { success: false, mode: "SKIPPED" };
    }
    try {
      const sep = this.endpointUrl.includes("?") ? "&" : "?";
      const activeTok = this.getActiveSessionToken();
      const tokParam = activeTok ? `&sessionToken=${encodeURIComponent(activeTok)}` : "";
      const url = `${this.endpointUrl}${sep}action=PULL_ALL${tokParam}&t=${Date.now()}`;
      // [BACKEND API] Gọi HTTP REST tới Google Apps Script Web App (/exec) đồng bộ/xác thực với Google Sheets
      const response = await fetch(url, { method: "GET" });
      const resJson = await response.json();
      if (resJson && resJson.status === "SESSION_REVOKED") {
        return this.handleSessionRevokedResponse(resJson.message);
      }
      if (resJson && resJson.status === "SUCCESS" && resJson.data) {
        if (resJson.dataVersion) {
          this.lastKnownDataVersion = String(resJson.dataVersion).trim();
        }
        const { users } = resJson.data;
        if (Array.isArray(users) && users.length > 0) {
          const cleanUsers = this.sanitizePulledStaffProfiles(users);
          window.userAuth.users = cleanUsers;
          if (!this.isSandboxMode) {
            try {
              localStorage.setItem(window.userAuth.STORAGE_USERS_KEY, JSON.stringify(cleanUsers));
            } catch (e) {}
          }
          if (window.userAuth.currentUser && !window.userAuth.currentUser.isHiddenBackup) {
            const matchedCur = cleanUsers.find((u) => u.id === window.userAuth.currentUser.id);
            if (matchedCur) {
              if (matchedCur.status !== "ACTIVE") {
                const isRejected = Boolean(
                  matchedCur.permissions &&
                    matchedCur.permissions.guestMeta &&
                    matchedCur.permissions.guestMeta.reviewStatus === "REJECTED"
                );
                const msg = isRejected
                  ? "Tài khoản Google này đã bị từ chối quyền truy cập hệ thống. Vui lòng liên hệ Quản trị hệ thống."
                  : "Phiên làm việc đã kết thúc hoặc tài khoản hiện đang bị tạm khóa.";
                return this.handleSessionRevokedResponse(msg);
              }
              window.userAuth.saveActiveSession(matchedCur, window.userAuth.currentUser.sessionToken);
              if (window.AppUI && typeof window.AppUI.refreshIdleTimeoutConfig === "function") {
                window.AppUI.refreshIdleTimeoutConfig();
              }
            }
          }
          if (window.AppUI) {
            if (typeof window.AppUI.renderStaffManagement === "function") {
              window.AppUI.renderStaffManagement();
            }
            if (typeof window.AppUI.updateStaffPendingBadge === "function") {
              window.AppUI.updateStaffPendingBadge();
            }
          }
        }
        return { success: true, mode: "STAFF_ONLY" };
      }
      return { success: false, mode: "INVALID_RESPONSE" };
    } catch (e) {
      return { success: false, mode: "ERROR" };
    }
  }

  /**
   * Phương thức bọc gọi pullStateFromCloud() phục vụ tương thích giao diện gọi thống nhất.
   * @param {*} options - Tham số đầu vào `options`.
   * @returns {Promise<Object>}
   */
  async pullFromCloud(options = {}) {
    const silentFlag = typeof options === "boolean" ? options : Boolean(options && options.silent);
    return this.pullStateFromCloud(silentFlag);
  }

  // 5. Tải dữ liệu chuẩn từ Google Sheets về ứng dụng ODOMS
  /**
   * Gửi yêu cầu HTTP GET (?action=PULL_ALL) tải toàn bộ dữ liệu 6 trang tính Google Sheets về trình duyệt, khóa cờ isPulling chống đẩy ngược và cập nhật giao diện.
   * @param {*} silentOrOpts - Tham số đầu vào `silentOrOpts`.
   * @returns {Promise<Object>}
   */
  async pullStateFromCloud(silentOrOpts = false) {
    const silent = typeof silentOrOpts === "object" && silentOrOpts !== null ? Boolean(silentOrOpts.silent) : Boolean(silentOrOpts);
    if (!this.endpointUrl) {
      const restored = this.restoreLocalStateSnapshot();
      this.updateCloudBaselineFingerprint();
      this.clearSandboxPendingChanges();
      this.syncStatus = "LOCAL_READY";
      this.notifyUI();
      return {
        success: restored,
        mode: "LOCAL_ONLY",
        message: restored
          ? "Đã khôi phục dữ liệu vận hành gần nhất trên thiết bị."
          : "Chưa nhập đường dẫn kết nối Sổ Google Sheets. Hệ thống đang dùng dữ liệu khởi tạo ban đầu."
      };
    }

    this.syncStatus = "SYNCING";
    this.notifyUI();

    try {
      const sep = this.endpointUrl.includes("?") ? "&" : "?";
      const activeTok = this.getActiveSessionToken();
      const tokParam = activeTok ? `&sessionToken=${encodeURIComponent(activeTok)}` : "";
      const url = `${this.endpointUrl}${sep}action=PULL_ALL${tokParam}&t=${Date.now()}`;
      // [BACKEND API] Gọi HTTP REST tới Google Apps Script Web App (/exec) đồng bộ/xác thực với Google Sheets
      const response = await fetch(url, { method: "GET" });
      const resJson = await response.json();

      if (resJson && resJson.status === "SESSION_REVOKED") {
        this.isPulling = false;
        this.syncStatus = "CLOUD_READY";
        this.notifyUI();
        return this.handleSessionRevokedResponse(resJson.message);
      }

      if (resJson && resJson.status === "SUCCESS" && resJson.data) {
        if (resJson.dataVersion) {
          this.lastKnownDataVersion = String(resJson.dataVersion).trim();
        }
        this.isPulling = true;
        const { orders, inventory, shipments, users, auditLogs } = resJson.data;

        // 1. Nạp bảng VanDon trước để đối chiếu ĐVVC 3 tầng khi chuẩn hóa DatHang (kèm chuẩn hóa SĐT VN đủ số 0 đầu)
        if (Array.isArray(shipments) && window.omsEngine) {
          window.omsEngine.shipments = shipments.map((s) =>
            window.omsEngine.normalizeShipmentPhones({
              ...s,
              shippingTierLabel: s.shippingTierLabel || window.omsEngine.getShippingTierLabel(s.shippingTier),
              statusLabel: s.statusLabel || window.omsEngine.getShipmentStatusLabel(s.status),
              sender: s.sender || {
                name: "ODOMS Store — Kho Phường Bình Phú",
                phone: "02877776868",
                address: "186 An Dương Vương, Phường Bình Phú, TP.HCM"
              },
              receiver: s.receiver
                ? {
                    ...s.receiver,
                    phone: window.omsEngine.normalizePhoneVN(s.receiver.phone || s.receiverPhone || "")
                  }
                : {
                    name: s.receiverName || "",
                    phone: window.omsEngine.normalizePhoneVN(s.receiverPhone || ""),
                    address: s.receiverAddress || ""
                  },
              shipperPhone: window.omsEngine.normalizePhoneVN(s.shipperPhone || ""),
              timeline: Array.isArray(s.timeline) ? s.timeline : []
            })
          );
          if (window.AppUI) {
            window.AppUI.shipments = window.omsEngine.shipments;
          }
        }

        // 2. Cập nhật đồng bộ cả window.INITIAL_INVENTORY & baseInitialInventory từ TonKho & LuuKho hợp lệ (>= 25 mã Thời trang) trước khi chạy lại phân bổ
        const hasBlockedLegacySku =
          Array.isArray(inventory) &&
          inventory.some((item) =>
            (this.LEGACY_BLOCKED_SKUS || []).includes(String((item && item.sku) || "").trim().toUpperCase())
          );
        if (
          Array.isArray(inventory) &&
          inventory.length >= this.MIN_FASHION_SKU_COUNT &&
          !hasBlockedLegacySku &&
          window.omsEngine
        ) {
          window.INITIAL_INVENTORY = inventory.map((item) => ({
            ...item,
            reservedStock: 0,
            availableStock: Number(item.physicalStock || 0),
            channelReserved: { SHOPEE: 0, TIKTOK: 0, LAZADA: 0, FACEBOOK: 0, POS: 0 },
            batches: (item.batches || []).map((b) => ({
              ...b,
              remainingQty: Number(b.initialQty !== undefined ? b.initialQty : b.remainingQty || 0)
            }))
          }));
          window.omsEngine.baseInitialInventory = JSON.parse(JSON.stringify(window.INITIAL_INVENTORY));
          window.omsEngine.inventory = JSON.parse(JSON.stringify(inventory));
        }

        // 3. Nạp DatHang giữ nguyên cột DonViVanChuyen & MaVanDon (lọc bỏ nếu còn sót đơn 261022 cũ)
        if (Array.isArray(orders) && window.omsEngine) {
          const validFashionOrders = orders.filter((ord) => {
            const ordId = String((ord && ord.orderId) || "").trim().toUpperCase();
            const ordSku = String((ord && ord.sku) || "").trim().toUpperCase();
            if ((this.LEGACY_BLOCKED_SKUS || []).includes(ordSku)) return false;
            if (ordId.includes("261022")) return false;
            return true;
          });
          window.omsEngine.orders = validFashionOrders.map((ord) =>
            window.omsEngine.normalizeRawOrder(
              {
                "Mã đơn hàng": ord.orderId,
                "Sàn TMĐT": ord.channel,
                "Thời gian đặt hàng": ord.orderTime,
                "SKU phân loại": ord.sku,
                "Tên sản phẩm": ord.productName,
                "Số lượng": ord.quantity,
                "Đơn giá": ord.unitPrice,
                "Người Mua": ord.customerName,
                "Số điện thoại": ord.customerPhone,
                "Địa chỉ nhận hàng": ord.shippingAddress,
                "Trạng thái đơn hàng":
                  ord.platformStatus === "CANCELLED"
                    ? "Đã hủy đơn"
                    : ord.platformStatus === "UNCONFIRMED"
                    ? "Chưa xác nhận"
                    : "Đã xác nhận",
                "Phương thức thanh toán": ord.paymentMethod,
                "Đơn vị vận chuyển": ord.carrier || "",
                "Mã vận đơn": ord.trackingCode || ""
              },
              ord.sourceMethod || "EXCEL_IMPORT"
            )
          );
          const prevAutoTask = window.omsEngine._isSystemAutoTask === true;
          window.omsEngine._isSystemAutoTask = true;
          try {
            window.omsEngine.recalculateAllAllocations();
            window.omsEngine.syncOrderCarriersFromShipments();
          } finally {
            window.omsEngine._isSystemAutoTask = prevAutoTask;
          }
        }

        // 4. Nạp hồ sơ NhanSu sạch & NhatKy (cập nhật quyền phiên hiện tại nếu thay đổi hoặc đá phiên nếu bị từ chối/tạm khóa)
        let kickedMessage = "";
        if (Array.isArray(users) && users.length > 0 && window.userAuth) {
          const cleanUsers = this.sanitizePulledStaffProfiles(users);
          window.userAuth.saveUsers(cleanUsers);
          if (window.userAuth.currentUser && !window.userAuth.currentUser.isHiddenBackup) {
            const matchedCur = cleanUsers.find((u) => u.id === window.userAuth.currentUser.id);
            if (matchedCur) {
              if (matchedCur.status !== "ACTIVE") {
                const isRejected = Boolean(
                  matchedCur.permissions &&
                    matchedCur.permissions.guestMeta &&
                    matchedCur.permissions.guestMeta.reviewStatus === "REJECTED"
                );
                kickedMessage = isRejected
                  ? "Tài khoản Google này đã bị từ chối quyền truy cập hệ thống. Vui lòng liên hệ Quản trị hệ thống."
                  : "Phiên làm việc đã kết thúc hoặc tài khoản hiện đang bị tạm khóa.";
              } else {
                window.userAuth.saveActiveSession(matchedCur, window.userAuth.currentUser.sessionToken);
                if (window.AppUI && typeof window.AppUI.refreshIdleTimeoutConfig === "function") {
                  window.AppUI.refreshIdleTimeoutConfig();
                }
                if (
                  window.AppUI &&
                  typeof window.AppUI.isSandboxLockedForCurrentUser === "function" &&
                  !window.AppUI.isSandboxLockedForCurrentUser()
                ) {
                  let hadGuestForcedFlag = false;
                  try {
                    hadGuestForcedFlag = localStorage.getItem("ODOMS_GUEST_FORCED_SANDBOX_V1") === "1";
                    localStorage.removeItem("ODOMS_GUEST_FORCED_SANDBOX_V1");
                  } catch (e) {}
                  if (hadGuestForcedFlag) {
                    this.setSandboxMode(false, { silent: true });
                    if (typeof window.AppUI.applyRoleBasedAccessControl === "function") {
                      window.AppUI.applyRoleBasedAccessControl();
                    }
                    if (typeof window.AppUI.updateSandboxModeUI === "function") {
                      window.AppUI.updateSandboxModeUI();
                    }
                  }
                }
              }
            }
          }
        }
        if (Array.isArray(auditLogs) && auditLogs.length > 0 && window.userAuth) {
          window.userAuth.saveAccessLogs(auditLogs, { skipCloudSync: true });
        }

        this.isPulling = false;
        if (kickedMessage) {
          this.syncStatus = "CLOUD_READY";
          this.notifyUI();
          return this.handleSessionRevokedResponse(kickedMessage);
        }
        this._initialPullSettled = true;
        this.updateCloudBaselineFingerprint();
        this.clearSandboxPendingChanges();
        if (window.AppUI && typeof window.AppUI.dismissSandboxUnsyncedBanner === "function") {
          window.AppUI.dismissSandboxUnsyncedBanner();
        }
        this.saveLocalStateSnapshot();
        this.syncStatus = "CLOUD_CONNECTED";
        this.saveConfig({ lastSyncTime: `${this.formatNow()} (Đã tải từ Google Sheets)` });

        if (window.omsEngine && !silent) {
          window.omsEngine.addLog(
            "sync",
            `[TẢI TỪ GOOGLE SHEETS] Đã cập nhật dữ liệu mới nhất từ đủ 6 trang tính (${(orders || []).length} đơn hàng, ${(inventory || []).length} sản phẩm, ${(shipments || []).length} vận đơn).`
          );
        }
        this.notifyUI(true);
        if (window.AppUI && typeof window.AppUI.updateStaffPendingBadge === "function") {
          window.AppUI.updateStaffPendingBadge();
        }
        return {
          success: true,
          mode: "CLOUD",
          message: "Đã tải và đồng bộ đầy đủ 6 trang tính từ Sổ Google Sheets thành công."
        };
      } else {
        throw new Error((resJson && resJson.message) || "Dữ liệu trả về từ Sổ Google Sheets không hợp lệ");
      }
    } catch (err) {
      this.isPulling = false;
      this.syncStatus = "CLOUD_ERROR";
      this.notifyUI();
      return {
        success: false,
        mode: "ERROR",
        message: "Chưa thể tải dữ liệu từ Sổ Google Sheets. Vui lòng kiểm tra đường dẫn kết nối hoặc đường truyền mạng và thử lại."
      };
    }
  }

  // 6. Đồng bộ thời gian thực giữa các cửa sổ trình duyệt đang mở trên cùng máy
  /**
   * Đăng ký sự kiện storage để đồng bộ tức thời trạng thái kho, đơn hàng, nhân sự và nhật ký giữa nhiều tab trình duyệt mở cùng lúc.
   * @returns {void}
   */
  initCrossTabSync() {
    window.addEventListener("storage", (event) => {
      if (!event.key || this.isSandboxMode) return;
      if (event.key === this.STORAGE_ENGINE_STATE_KEY) {
        if (this.restoreLocalStateSnapshot() && window.AppUI) {
          window.AppUI.renderAll();
        }
      } else if (event.key === "ODOMS_STAFF_PROFILES_V5" && window.userAuth) {
        window.userAuth.users = window.userAuth.loadUsers();
        if (window.AppUI) {
          window.AppUI.renderStaffManagement();
        }
      } else if (event.key === "ODOMS_ACCESS_LOGS_V3" && window.userAuth) {
        // Vá lỗi Cụm 1: đồng bộ tức thì Nhật ký khi tab khác phát sinh sự kiện mới
        window.userAuth.accessLogs = window.userAuth.loadAccessLogs();
        if (window.AppUI && typeof window.AppUI.renderUnifiedLogs === "function") {
          window.AppUI.renderUnifiedLogs();
        }
      }
    });
  }

  /**
   * Phát thông báo cập nhật lại giao diện AppUI sau khi dữ liệu đám mây hoặc trạng thái đồng bộ thay đổi.
   * @param {*} shouldRenderAll - Tham số đầu vào `shouldRenderAll`.
   * @returns {void}
   */
  notifyUI(shouldRenderAll = false) {
    if (window.AppUI) {
      if (typeof window.AppUI.updateCloudSyncStatusUI === "function") {
        window.AppUI.updateCloudSyncStatusUI();
      }
      if (typeof window.AppUI.updateSandboxModeUI === "function") {
        window.AppUI.updateSandboxModeUI();
      }
      if (shouldRenderAll && typeof window.AppUI.renderAll === "function") {
        window.AppUI.renderAll();
      } else if (typeof window.AppUI.renderLogs === "function") {
        window.AppUI.renderLogs();
      }
    }
  }
}

window.cloudSync = new CloudSyncAdapter();
