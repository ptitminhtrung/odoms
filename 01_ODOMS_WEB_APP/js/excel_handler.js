// ============================================================================
// BỘ XỬ LÝ NẠP & XUẤT FILE EXCEL (.xlsx / .csv) ĐA KÊNH CHO HỆ THỐNG ODOMS
// Thiết kế chuẩn RDBMS Serverless (Tham chiếu: rdbms-schema-truong-tien-v9.xlsx)
// Lưu trữ tại: S:\HTTT\01_ODOMS_WEB_APP\js\excel_handler.js
// ============================================================================

/**
 * Lớp tiện ích xử lý tệp bảng tính (Excel .xlsx/.xls & CSV): tự động ánh xạ tên cột đa sàn TMĐT (COLUMN_MAPPING), giải nén đọc file XLSX thuần JS/SheetJS và kết xuất báo cáo Excel nhiều trang tính có định dạng.
 */
class ExcelHandler {
  // Cấu trúc ánh xạ cột dữ liệu đơn hàng đa kênh và tồn kho (Chuẩn hóa OOP theo DKDT_OOP.md)
  static COLUMN_MAPPING = {
    ORDER_COLUMNS: {
      orderId: ["Mã đơn hàng", "Order ID", "orderNumber", "Ma_Don", "Order_ID", "Mã Đơn", "order_id"],
      channel: ["Sàn TMĐT", "Channel", "channel", "Kenh_Ban", "Kênh bán", "Nguồn đơn", "San_TMDT"],
      orderTime: ["Thời gian đặt hàng", "Created Time", "createTime", "Thoi_Gian_Dat", "Ngày đặt", "Order Time", "timestamp"],
      sku: ["Mã sản phẩm", "SKU phân loại", "Seller SKU", "sellerSku", "Ma_SKU", "SKU", "Mã SKU", "sku"],
      productName: ["Tên sản phẩm", "Product Name", "itemName", "Ten_SP", "Sản phẩm", "product_name"],
      unit: ["Đơn vị tính", "Unit", "Don_Vi_Tinh", "ĐVT", "unit"],
      quantity: ["Số lượng", "Quantity", "qty", "So_Luong", "SL", "quantity"],
      unitPrice: ["Đơn giá", "Unit Price", "unitPrice", "Don_Gia", "Giá bán", "price"],
      totalAmount: ["Thành tiền (VND)", "Thành tiền (VNĐ)", "Thành tiền (Formula)", "Thành tiền (Công thức)", "Thành tiền", "Total Amount", "Thanh_Tien"],
      customerName: ["Người Mua", "Recipient", "customerName", "Ten_Khach", "Khách hàng", "customer_name"],
      customerPhone: ["Số điện thoại", "Phone", "customerPhone", "SDT", "SĐT", "phone"],
      shippingAddress: ["Địa chỉ nhận hàng", "Shipping Address", "shippingAddress", "Dia_Chi", "Địa chỉ", "address"],
      platformStatus: ["Trạng thái đơn hàng", "Trạng thái", "Trang_Thai", "Order Status", "order_status", "status"],
      paymentMethod: ["Phương thức thanh toán", "Payment Method", "paymentMethod", "Hinh_Thuc_TT", "Thanh toán"],
      carrier: [
        "Đơn vị vận chuyển",
        "ĐVVC",
        "DonViVanChuyen",
        "Don_Vi_Van_Chuyen",
        "Shipping Provider",
        "shippingProvider",
        "Shipping Carrier",
        "shippingCarrier",
        "Carrier",
        "carrier"
      ]
    },
    INVENTORY_COLUMNS: {
      sku: "Mã sản phẩm",
      name: "Tên sản phẩm",
      physicalStock: "Tồn Vật Lý (Trong kho)",
      reservedStock: "Tổng Đang Giữ Chỗ",
      availableStock: "Tồn Khả Dụng (Đồng bộ 5 kênh)"
    }
  };

  /**
   * Khởi tạo thực thể ExcelHandler sao chép từ điển ánh xạ cột chuẩn COLUMN_MAPPING.
   */
  constructor() {
    this.columnMapping = ExcelHandler.COLUMN_MAPPING;
  }

  // Phương thức chuẩn OOP (Mục II.4 DKDT_OOP.md): Đọc dữ liệu từ file Excel/CSV
  /**
   * Đọc tệp đơn hàng Excel/CSV tải lên từ người dùng (giao diện chuẩn theo đặc tả OOP, chuyển tiếp sang parseUploadedFile).
   * @param {*} file - Tham số đầu vào `file`.
   * @param {*} callback - Tham số đầu vào `callback`.
   * @returns {void}
   */
  static parseWorkbook(file, callback) {
    return ExcelHandler.parseUploadedFile(file, callback);
  }

  // Kiểm tra một dòng mảng có phải là dòng tiêu đề cột (Header Row) của bảng đơn hàng hay không
  /**
   * Nhận diện dòng tiêu đề hợp lệ trong ma trận bảng tính dựa trên các từ khóa mã đơn, mã sản phẩm và khách hàng.
   * @param {*} rowArray - Tham số đầu vào `rowArray`.
   * @returns {boolean}
   */
  static isOrderHeaderRow(rowArray) {
    if (!Array.isArray(rowArray) || rowArray.length < 3) return false;
    const normalizedCells = rowArray.map((c) => String(c || "").trim().toLowerCase());
    const orderIdCandidates = ExcelHandler.COLUMN_MAPPING.ORDER_COLUMNS.orderId.map((k) => k.toLowerCase());
    const skuCandidates = ExcelHandler.COLUMN_MAPPING.ORDER_COLUMNS.sku.map((k) => k.toLowerCase());
    const hasOrderIdCol = normalizedCells.some((cell) => orderIdCandidates.includes(cell));
    const hasSkuCol = normalizedCells.some((cell) => skuCandidates.includes(cell));
    return hasOrderIdCol && hasSkuCol;
  }

  // Trích xuất các dòng đơn hàng từ ma trận 2 chiều của 1 Sheet (Hỗ trợ cả Header ở Dòng 1 hoặc Dòng 4 chuẩn rdbms-schema-truong-tien-v9)
  /**
   * Trích xuất danh sách bản ghi đơn hàng có cấu trúc từ ma trận ô 2 chiều của một trang tính.
   * @param {*} matrix - Tham số đầu vào `matrix`.
   * @param {*} sheetName - Tham số đầu vào `sheetName`.
   * @returns {Array<Object>}
   */
  static extractOrderRowsFromMatrix(matrix, sheetName = "") {
    const sNameLower = String(sheetName || "").toLowerCase();
    // Bỏ qua các sheet mục lục tổng quan hoặc bảng danh mục tồn kho
    if (
      sNameLower.includes("overview") ||
      sNameLower.includes("tong_quan") ||
      sNameLower.includes("ton_kho") ||
      sNameLower.includes("doi_chieu_ton_kho")
    ) {
      return [];
    }

    if (!Array.isArray(matrix) || matrix.length === 0) return [];

    // Tìm dòng Header thực sự trong 10 dòng đầu tiên (Dòng 1 hoặc Dòng 4 sau Banner tiêu đề)
    let headerRowIdx = -1;
    for (let r = 0; r < Math.min(matrix.length, 10); r++) {
      if (ExcelHandler.isOrderHeaderRow(matrix[r])) {
        headerRowIdx = r;
        break;
      }
    }

    if (headerRowIdx === -1) {
      return [];
    }

    const headers = matrix[headerRowIdx].map((h) => String(h || "").trim());
    const orderIdKeys = ExcelHandler.COLUMN_MAPPING.ORDER_COLUMNS.orderId;
    const rows = [];

    for (let r = headerRowIdx + 1; r < matrix.length; r++) {
      const rowCells = matrix[r];
      if (!Array.isArray(rowCells)) continue;

      const obj = {};
      let nonEmptyCount = 0;
      headers.forEach((h, colIdx) => {
        if (!h) return;
        const val = rowCells[colIdx] !== undefined && rowCells[colIdx] !== null ? rowCells[colIdx] : "";
        if (String(val).trim() !== "") nonEmptyCount++;
        obj[h] = val;
      });

      if (nonEmptyCount === 0) continue;

      // Kiểm tra giá trị cột Mã đơn hàng để loại bỏ dòng tổng cộng / chú thích cuối bảng
      let orderIdVal = "";
      for (const k of orderIdKeys) {
        if (obj[k] !== undefined && String(obj[k]).trim() !== "") {
          orderIdVal = String(obj[k]).trim();
          break;
        }
      }
      if (
        !orderIdVal ||
        orderIdVal.toUpperCase().startsWith("TỔNG") ||
        orderIdVal.toUpperCase().startsWith("TONG") ||
        orderIdVal.toUpperCase().startsWith("TOTAL") ||
        orderIdVal.startsWith("←")
      ) {
        continue;
      }

      rows.push(obj);
    }

    return rows;
  }

  // Trích xuất các dòng đơn hàng từ đối tượng Sheet của SheetJS
  /**
   * Chuyển đổi đối tượng Sheet của thư viện SheetJS sang ma trận và trích xuất các dòng đơn hàng hợp lệ.
   * @param {*} sheet - Tham số đầu vào `sheet`.
   * @param {*} sheetName - Tham số đầu vào `sheetName`.
   * @returns {Array<Object>}
   */
  static extractOrderRowsFromSheet(sheet, sheetName = "") {
    if (typeof XLSX === "undefined" || !sheet) return [];
    const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
    return ExcelHandler.extractOrderRowsFromMatrix(matrix, sheetName);
  }

  // Bộ đọc dự phòng cho file .xlsx không nén (STORE ZIP) khi chạy hoàn toàn Offline không có CDN SheetJS
  /**
   * Bộ giải mã dự phòng đọc trực tiếp tệp XLSX không nén (ZIP/XML) thuần JavaScript khi không tải được CDN SheetJS.
   * @param {*} arrayBuffer - Tham số đầu vào `arrayBuffer`.
   * @returns {Array<Object>}
   */
  static parseUncompressedXlsxBuffer(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const decoder = new TextDecoder("utf-8");
    const entries = {};
    let offset = 0;

    while (offset + 30 <= bytes.length) {
      const sig = view.getUint32(offset, true);
      if (sig !== 0x04034b50) break;
      const compression = view.getUint16(offset + 8, true);
      const compSize = view.getUint32(offset + 18, true);
      const nameLen = view.getUint16(offset + 26, true);
      const extraLen = view.getUint16(offset + 28, true);
      const nameBytes = bytes.subarray(offset + 30, offset + 30 + nameLen);
      const fileName = decoder.decode(nameBytes);
      const dataStart = offset + 30 + nameLen + extraLen;
      if (compression === 0 && dataStart + compSize <= bytes.length) {
        entries[fileName] = decoder.decode(bytes.subarray(dataStart, dataStart + compSize));
      }
      offset = dataStart + compSize;
    }

    const allRows = [];
    const seenOrderIds = new Set();
    const orderIdKeys = ExcelHandler.COLUMN_MAPPING.ORDER_COLUMNS.orderId;

    Object.keys(entries)
      .filter((p) => p.startsWith("xl/worksheets/sheet") && p.endsWith(".xml"))
      .forEach((sheetPath) => {
        const xmlText = entries[sheetPath];
        if (typeof DOMParser === "undefined") return;
        const doc = new DOMParser().parseFromString(xmlText, "application/xml");
        const rowNodes = Array.from(doc.getElementsByTagName("row"));
        const matrix = [];

        rowNodes.forEach((rNode) => {
          const rowArr = [];
          const cellNodes = Array.from(rNode.getElementsByTagName("c"));
          cellNodes.forEach((cNode) => {
            const ref = cNode.getAttribute("r") || "A1";
            const colLetters = ref.replace(/[0-9]/g, "");
            let colIdx = 0;
            for (let i = 0; i < colLetters.length; i++) {
              colIdx = colIdx * 26 + (colLetters.charCodeAt(i) - 64);
            }
            colIdx -= 1;

            const tNodes = cNode.getElementsByTagName("t");
            const vNodes = cNode.getElementsByTagName("v");
            let val = "";
            if (tNodes.length > 0) {
              val = tNodes[0].textContent || "";
            } else if (vNodes.length > 0) {
              const rawV = vNodes[0].textContent || "";
              val = isNaN(Number(rawV)) ? rawV : Number(rawV);
            }
            rowArr[colIdx] = val;
          });
          matrix.push(rowArr);
        });

        const sheetRows = ExcelHandler.extractOrderRowsFromMatrix(matrix, sheetPath);
        sheetRows.forEach((rowObj) => {
          let oid = "";
          for (const k of orderIdKeys) {
            if (rowObj[k] !== undefined && String(rowObj[k]).trim() !== "") {
              oid = String(rowObj[k]).trim().toUpperCase();
              break;
            }
          }
          if (oid && seenOrderIds.has(oid)) return;
          if (oid) seenOrderIds.add(oid);
          allRows.push(rowObj);
        });
      });

    return allRows;
  }

  // Đọc file người dùng chọn từ máy tính (.xlsx, .xls, .csv)
  /**
   * Đọc tệp .xlsx, .xls hoặc .csv tải lên trình duyệt bằng SheetJS (hoặc bộ đọc dự phòng) và trả mảng đơn hàng qua callback.
   * @param {*} file - Tham số đầu vào `file`.
   * @param {*} callback - Tham số đầu vào `callback`.
   * @returns {void}
   */
  static parseUploadedFile(file, callback) {
    const fileName = file.name.toLowerCase();

    if (fileName.endsWith(".xlsx") || fileName.endsWith(".xls")) {
      const reader = new FileReader();
      reader.onload = function (e) {
        try {
          if (typeof XLSX !== "undefined") {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: "array" });
            let allRows = [];
            const seenOrderIds = new Set();
            const orderIdKeys = ExcelHandler.COLUMN_MAPPING.ORDER_COLUMNS.orderId;

            workbook.SheetNames.forEach((sheetName) => {
              const sheet = workbook.Sheets[sheetName];
              const sheetRows = ExcelHandler.extractOrderRowsFromSheet(sheet, sheetName);
              sheetRows.forEach((rowObj) => {
                let oid = "";
                for (const k of orderIdKeys) {
                  if (rowObj[k] !== undefined && String(rowObj[k]).trim() !== "") {
                    oid = String(rowObj[k]).trim().toUpperCase();
                    break;
                  }
                }
                // Khử trùng lặp tự động khi file mẫu có cả Sheet gom chung (11 đơn) lẫn 4 Sheet sàn lẻ
                if (oid && seenOrderIds.has(oid)) {
                  return;
                }
                if (oid) {
                  seenOrderIds.add(oid);
                }
                allRows.push(rowObj);
              });
            });
            callback(null, allRows);
          } else {
            const fallbackRows = ExcelHandler.parseUncompressedXlsxBuffer(e.target.result);
            callback(null, fallbackRows);
          }
        } catch (err) {
          callback(err, null);
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      const reader = new FileReader();
      reader.onload = function (e) {
        try {
          const text = e.target.result;
          const rows = ExcelHandler.parseCSVText(text);
          callback(null, rows);
        } catch (err) {
          callback(err, null);
        }
      };
      reader.readAsText(file, "UTF-8");
    }
  }

  // Bộ đọc CSV nội bộ (hoạt động cả khi không có mạng Internet, hỗ trợ nhận diện dòng Header tự động)
  /**
   * Phân tích chuỗi văn bản CSV (hỗ trợ dấu ngoặc kép, dấu phẩy trong chuỗi và BOM UTF-8) thành mảng đối tượng dòng.
   * @param {*} csvText - Tham số đầu vào `csvText`.
   * @returns {Array<Object>}
   */
  static parseCSVText(csvText) {
    const cleanText = csvText.replace(/^\uFEFF/, "").trim();
    const lines = cleanText.split(/\r?\n/).filter((l) => l.trim() !== "");
    if (lines.length < 2) return [];

    const parseLine = (line) => {
      const result = [];
      let cur = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (ch === "," && !inQuotes) {
          result.push(cur.trim());
          cur = "";
        } else {
          cur += ch;
        }
      }
      result.push(cur.trim());
      return result;
    };

    const parsedMatrix = lines.map(parseLine);
    let headerIdx = 0;
    for (let i = 0; i < Math.min(parsedMatrix.length, 10); i++) {
      if (ExcelHandler.isOrderHeaderRow(parsedMatrix[i])) {
        headerIdx = i;
        break;
      }
    }

    const headers = parsedMatrix[headerIdx];
    const orderIdKeys = ExcelHandler.COLUMN_MAPPING.ORDER_COLUMNS.orderId;
    const rows = [];

    for (let i = headerIdx + 1; i < parsedMatrix.length; i++) {
      const cols = parsedMatrix[i];
      // Bỏ qua các dòng trống toàn dấu phẩy (ví dụ: ,,,,,,,,,,,)
      const hasAnyValue = cols.some((c) => String(c || "").trim() !== "");
      if (!hasAnyValue) continue;

      const obj = {};
      headers.forEach((h, idx) => {
        if (!h) return;
        obj[h] = cols[idx] !== undefined ? cols[idx] : "";
      });

      let oid = "";
      for (const k of orderIdKeys) {
        if (obj[k] !== undefined && String(obj[k]).trim() !== "") {
          oid = String(obj[k]).trim();
          break;
        }
      }
      if (!oid || oid.toUpperCase().startsWith("TỔNG") || oid.toUpperCase().startsWith("TOTAL")) {
        continue;
      }

      rows.push(obj);
    }
    return rows;
  }

  // Chuyển mảng đối tượng thành chuỗi CSV có BOM UTF-8 (Mở trực tiếp bằng Microsoft Excel chuẩn tiếng Việt)
  /**
   * Chuyển đổi mảng đối tượng dữ liệu sang chuỗi CSV kèm ký tự UTF-8 BOM để mở đúng tiếng Việt trên Microsoft Excel.
   * @param {*} rows - Tham số đầu vào `rows`.
   * @returns {string}
   */
  static toCSVWithBOM(rows) {
    if (!rows || rows.length === 0) return "\uFEFF";
    const headers = Object.keys(rows[0]);
    const escapeCell = (val) => {
      const str = val === null || val === undefined ? "" : String(val);
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return '"' + str.replace(/"/g, '""') + '"';
      }
      return str;
    };
    const headerLine = headers.map(escapeCell).join(",");
    const dataLines = rows.map((r) => headers.map((h) => escapeCell(r[h])).join(","));
    return "\uFEFF" + [headerLine, ...dataLines].join("\r\n");
  }

  // Tải xuống file dữ liệu đơn lẻ
  /**
   * Đóng gói mảng dữ liệu thành tệp Excel (.xlsx) hoặc CSV dự phòng và kích hoạt tải xuống trình duyệt.
   * @param {*} rows - Tham số đầu vào `rows`.
   * @param {*} baseFileName - Tham số đầu vào `baseFileName`.
   * @param {*} sheetName - Tham số đầu vào `sheetName`.
   * @returns {void}
   */
  static downloadDataset(rows, baseFileName, sheetName = "Data") {
    if (typeof XLSX !== "undefined") {
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
      XLSX.writeFile(wb, `${baseFileName}.xlsx`);
    } else {
      const csvContent = ExcelHandler.toCSVWithBOM(rows);
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      ExcelHandler.triggerBlobDownload(blob, `${baseFileName}.csv`);
    }
  }

  /**
   * Tạo đường dẫn Object URL tạm thời từ Blob và tự động kích hoạt tải tệp về máy người dùng.
   * @param {*} blob - Tham số đầu vào `blob`.
   * @param {*} fileName - Tham số đầu vào `fileName`.
   * @returns {void}
   */
  static triggerBlobDownload(blob, fileName) {
    if (typeof URL === "undefined" || typeof document === "undefined" || !document.body) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  // ==========================================================================
  // BỘ KHỞI TẠO FILE EXCEL (.XLSX) ĐỊNH DẠNG CAO CẤP CHUẨN RDBMS SERVERLESS
  // Tham chiếu 100% bảng màu, font chữ & bố cục của rdbms-schema-truong-tien-v9.xlsx
  // ==========================================================================

  /**
   * Mã hóa các ký tự đặc biệt XML (&, <, >, ", ') để bảo đảm tính hợp lệ khi dựng tệp SpreadsheetML (.xlsx).
   * @param {*} str - Tham số đầu vào `str`.
   * @returns {string}
   */
  static escapeXml(str) {
    return String(str === null || str === undefined ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  /**
   * Chuyển đổi chỉ số cột 0-based sang ký hiệu cột Excel (A, B, ..., Z, AA, ...).
   * @param {*} colIdx0 - Tham số đầu vào `colIdx0`.
   * @returns {string}
   */
  static colIndexToLetter(colIdx0) {
    let n = colIdx0 + 1;
    let s = "";
    while (n > 0) {
      const m = (n - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  // Đóng gói danh sách file XML thành chuẩn ZIP (.xlsx) không nén (Store) — Tương thích 100% Excel & SheetJS
  /**
   * Đóng gói danh sách tệp XML OpenXML thành khối lưu trữ nhị phân ZIP (.xlsx) chuẩn CRC-32 thuần JavaScript.
   * @param {*} filesList - Tham số đầu vào `filesList`.
   * @returns {Blob}
   */
  static buildZipArchiveBlob(filesList) {
    const encoder = new TextEncoder();
    const crcTable = (() => {
      const table = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) {
          c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[n] = c >>> 0;
      }
      return table;
    })();

    const crc32 = (bytes) => {
      let c = 0xffffffff;
      for (let i = 0; i < bytes.length; i++) {
        c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
      }
      return (c ^ 0xffffffff) >>> 0;
    };

    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const item of filesList) {
      const nameBytes = encoder.encode(item.path);
      const dataBytes = encoder.encode(item.content);
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      // Local File Header (30 bytes + filename)
      const lfh = new Uint8Array(30 + nameBytes.length);
      const lfhView = new DataView(lfh.buffer);
      lfhView.setUint32(0, 0x04034b50, true); // Signature
      lfhView.setUint16(4, 20, true); // Version needed
      lfhView.setUint16(6, 0x0800, true); // UTF-8 flag
      lfhView.setUint16(8, 0, true); // Store (0)
      lfhView.setUint16(10, 0x4800, true); // Mod time
      lfhView.setUint16(12, 0x5d61, true); // Mod date
      lfhView.setUint32(14, crc, true);
      lfhView.setUint32(18, size, true);
      lfhView.setUint32(22, size, true);
      lfhView.setUint16(26, nameBytes.length, true);
      lfhView.setUint16(28, 0, true);
      lfh.set(nameBytes, 30);

      localParts.push(lfh, dataBytes);

      // Central Directory Header (46 bytes + filename)
      const cdh = new Uint8Array(46 + nameBytes.length);
      const cdhView = new DataView(cdh.buffer);
      cdhView.setUint32(0, 0x02014b50, true);
      cdhView.setUint16(4, 20, true);
      cdhView.setUint16(6, 20, true);
      cdhView.setUint16(8, 0x0800, true);
      cdhView.setUint16(10, 0, true);
      cdhView.setUint16(12, 0x4800, true);
      cdhView.setUint16(14, 0x5d61, true);
      cdhView.setUint32(16, crc, true);
      cdhView.setUint32(20, size, true);
      cdhView.setUint32(24, size, true);
      cdhView.setUint16(28, nameBytes.length, true);
      cdhView.setUint16(30, 0, true);
      cdhView.setUint16(32, 0, true);
      cdhView.setUint16(34, 0, true);
      cdhView.setUint16(36, 0, true);
      cdhView.setUint32(38, 0, true);
      cdhView.setUint32(42, offset, true);
      cdh.set(nameBytes, 46);

      centralParts.push(cdh);
      offset += lfh.length + size;
    }

    let centralSize = 0;
    centralParts.forEach((p) => {
      centralSize += p.length;
    });

    const eocd = new Uint8Array(22);
    const eocdView = new DataView(eocd.buffer);
    eocdView.setUint32(0, 0x06054b50, true);
    eocdView.setUint16(4, 0, true);
    eocdView.setUint16(6, 0, true);
    eocdView.setUint16(8, filesList.length, true);
    eocdView.setUint16(10, filesList.length, true);
    eocdView.setUint32(12, centralSize, true);
    eocdView.setUint32(16, offset, true);
    eocdView.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    });
  }

  // Bảng Style chuẩn của rdbms-schema-truong-tien-v9.xlsx:
  // - XF 0: Mặc định (Calibri 11pt)
  // - XF 1: Tiêu đề lớn Dòng 1 (Times New Roman 16pt, Bold, Navy #1F4E79)
  // - XF 2: Phụ đề Dòng 2 (Times New Roman 11pt, Italic, #333333)
  // - XF 3: Khung mô tả Dòng 4 tại tbl_Overview (Times New Roman 11pt, WrapText, Vertical Center)
  // - XF 4: Tiêu đề Mục (Section Title) 12pt Bold Navy #1F4E79
  // - XF 5: Header Bảng Dòng 4 (Nền Navy #1F4E79, Chữ Trắng 11pt Bold, Căn giữa, Viền Medium/Thin)
  // - XF 6: Khóa chính PK - Căn trái/giữa (Nền Vàng nhạt #FFE699, Times New Roman 11pt Bold, Viền Thin)
  // - XF 7: Khóa chính PK - Text thường (Nền Vàng nhạt #FFE699, Times New Roman 11pt, Viền Thin)
  // - XF 8: Khóa ngoại FK / Sàn / SKU - Căn giữa (Nền Xanh lá nhạt #C6E0B4, Times New Roman 11pt Bold, Viền Thin)
  // - XF 9: Khóa ngoại FK - Căn trái (Nền Xanh lá nhạt #C6E0B4, Times New Roman 11pt, Viền Thin)
  // - XF 10: Dữ liệu Trắng - Căn trái (Nền Trắng, Times New Roman 11pt, Viền Thin, WrapText)
  // - XF 11: Dữ liệu Zebra - Căn trái (Nền Xám xanh #F2F5F8, Times New Roman 11pt, Viền Thin, WrapText)
  // - XF 12: Dữ liệu Trắng - Căn giữa (Nền Trắng, Times New Roman 11pt, Viền Thin)
  // - XF 13: Dữ liệu Zebra - Căn giữa (Nền Xám xanh #F2F5F8, Times New Roman 11pt, Viền Thin)
  // - XF 14: Tiền tệ/Số lượng Trắng - Căn phải (#,##0, Nền Trắng, Times New Roman 11pt, Viền Thin)
  // - XF 15: Tiền tệ/Số lượng Zebra - Căn phải (#,##0, Nền Xám xanh #F2F5F8, Times New Roman 11pt, Viền Thin)
  // - XF 16: Trường Công thức (Formula) - Căn phải (#,##0, Nền Xanh cỏ nhạt #E2EFDA, Times New Roman 11pt Bold, Viền Thin)
  // - XF 17: Trường Công thức (Formula) - Căn giữa (Nền Xanh cỏ nhạt #E2EFDA, Times New Roman 11pt Bold, Viền Thin)
  // - XF 18: Link điều hướng Trắng (Chữ Xanh #0563C1 Bold Underline, Nền Trắng, Viền Thin)
  // - XF 19: Link điều hướng Zebra (Chữ Xanh #0563C1 Bold Underline, Nền #F2F5F8, Viền Thin)
  // - XF 20: Chữ Đậm Trắng - Căn trái (Nền Trắng, Times New Roman 11pt Bold, Viền Thin)
  // - XF 21: Chữ Đậm Zebra - Căn trái (Nền #F2F5F8, Times New Roman 11pt Bold, Viền Thin)
  /**
   * Sinh nội dung xl/styles.xml định nghĩa bảng màu, phông chữ, viền ô và định dạng số VND cho workbook Excel xuất ra.
   * @returns {string}
   */
  static buildStylesXml() {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2">
    <numFmt numFmtId="164" formatCode="#,##0"/>
    <numFmt numFmtId="165" formatCode="dd/mm/yyyy hh:mm:ss"/>
  </numFmts>
  <fonts count="8">
    <font><sz val="11"/><color rgb="FF000000"/><name val="Times New Roman"/></font>
    <font><b/><sz val="16"/><color rgb="FF1F4E79"/><name val="Times New Roman"/></font>
    <font><i/><sz val="11"/><color rgb="FF1E293B"/><name val="Times New Roman"/></font>
    <font><b/><sz val="12"/><color rgb="FF1F4E79"/><name val="Times New Roman"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Times New Roman"/></font>
    <font><b/><sz val="11"/><color rgb="FF000000"/><name val="Times New Roman"/></font>
    <font><b/><u/><sz val="11"/><color rgb="FF0563C1"/><name val="Times New Roman"/></font>
    <font><b/><sz val="11"/><color rgb="FF14532D"/><name val="Times New Roman"/></font>
  </fonts>
  <fills count="7">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="lightGray"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1F4E79"/><bgColor rgb="FF1F4E79"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFE699"/><bgColor rgb="FFFFE699"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF2F5F8"/><bgColor rgb="FFF2F5F8"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFC6E0B4"/><bgColor rgb="FFC6E0B4"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE2EFDA"/><bgColor rgb="FFE2EFDA"/></patternFill></fill>
  </fills>
  <borders count="3">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD9D9D9"/></left>
      <right style="thin"><color rgb="FFD9D9D9"/></right>
      <top style="medium"><color rgb="FF1F4E79"/></top>
      <bottom style="medium"><color rgb="FF1F4E79"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FFD9D9D9"/></left>
      <right style="thin"><color rgb="FFD9D9D9"/></right>
      <top style="thin"><color rgb="FFD9D9D9"/></top>
      <bottom style="thin"><color rgb="FFD9D9D9"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="22">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="4" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="5" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="5" fillId="5" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="5" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="4" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="7" fillId="6" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="7" fillId="6" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="6" fillId="0" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="6" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="0" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="5" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
  </cellXfs>
  <cellStyles count="1">
    <cellStyle xfId="0" name="Normal" builtinId="0"/>
  </cellStyles>
  <dxfs count="0"/>
</styleSheet>`;
  }

  // Tạo XML cho một Worksheet từ cấu trúc { cols, rows, hyperlinks }
  /**
   * Sinh nội dung XML của một trang tính Excel hoàn chỉnh kèm độ rộng cột, vùng gộp ô (mergeCells) và siêu liên kết.
   * @param {*} options - Tham số đầu vào `options`.
   * @returns {string}
   */
  static buildWorksheetXml({ cols, rows, hyperlinks = [], showGridLines = false }) {
    const colsXml = cols
      .map((w, idx) => `<col customWidth="1" min="${idx + 1}" max="${idx + 1}" width="${w}"/>`)
      .join("");

    const rowsXml = rows
      .map((rObj) => {
        const htAttr = rObj.ht ? ` ht="${rObj.ht}" customHeight="1"` : "";
        const cellsXml = (rObj.cells || [])
          .map((cell) => {
            if (!cell || cell.skip) return "";
            const ref = `${ExcelHandler.colIndexToLetter(cell.col)}${rObj.r}`;
            const sAttr = cell.s !== undefined ? ` s="${cell.s}"` : "";
            if (cell.f !== undefined) {
              const vTag = cell.v !== undefined ? `<v>${ExcelHandler.escapeXml(cell.v)}</v>` : "";
              return `<c r="${ref}"${sAttr}><f>${ExcelHandler.escapeXml(cell.f)}</f>${vTag}</c>`;
            }
            if (cell.t === "n") {
              return `<c r="${ref}"${sAttr}><v>${Number(cell.v) || 0}</v></c>`;
            }
            const textVal = ExcelHandler.escapeXml(cell.v !== undefined ? cell.v : "");
            return `<c r="${ref}"${sAttr} t="inlineStr"><is><t xml:space="preserve">${textVal}</t></is></c>`;
          })
          .join("");
        return `<row r="${rObj.r}"${htAttr}>${cellsXml}</row>`;
      })
      .join("");

    const hyperlinksXml =
      hyperlinks.length > 0
        ? `<hyperlinks>${hyperlinks
            .map(
              (h) =>
                `<hyperlink ref="${h.ref}" location="${ExcelHandler.escapeXml(h.location)}" display="${ExcelHandler.escapeXml(h.display)}"/>`
            )
            .join("")}</hyperlinks>`
        : "";

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheetPr><pageSetUpPr/></sheetPr>
  <sheetViews><sheetView showGridLines="${showGridLines ? 1 : 0}" workbookViewId="0"/></sheetViews>
  <sheetFormatPr customHeight="1" defaultColWidth="14.43" defaultRowHeight="18.0"/>
  <cols>${colsXml}</cols>
  <sheetData>${rowsXml}</sheetData>
  ${hyperlinksXml}
  <printOptions/>
  <pageMargins bottom="0.75" footer="0.3" header="0.3" left="0.7" right="0.7" top="0.75"/>
  <pageSetup orientation="landscape"/>
</worksheet>`;
  }

  // Xây dựng Sheet 1: tbl_Overview (Trang Tổng quan & Mục lục điều hướng chuẩn rdbms-schema-truong-tien-v9.xlsx)
  /**
   * Xây dựng đặc tả trang tính Tổng quan cho bộ tệp dữ liệu mẫu đa kênh.
   * @returns {Object}
   */
  static buildOverviewSheetSpec() {
    const cols = [34, 30, 68, 48];
    const rows = [
      {
        r: 1,
        ht: 26,
        cells: [
          {
            col: 0,
            s: 1,
            v: "HỆ THỐNG QUẢN LÝ ĐƠN HÀNG ĐA KÊNH THÔNG MINH (ODOMS) - SỔ DỮ LIỆU MẪU CHUẨN HÓA"
          }
        ]
      },
      {
        r: 2,
        ht: 19,
        cells: [
          {
            col: 0,
            s: 2,
            v: "Phiên bản 3.0: Tích hợp Gom đơn 5 Kênh TMĐT (Shopee, TikTok Shop, Lazada, Facebook, POS), Đối chiếu Tồn khả dụng & Phân bổ Lô hàng gần hạn"
          }
        ]
      },
      {
        r: 4,
        ht: 66,
        cells: [
          {
            col: 0,
            s: 3,
            v: "Sổ dữ liệu mẫu ODOMS này được thiết kế đồng bộ theo cấu trúc bảng liên kết chuẩn hóa nhằm kiểm thử toàn diện:\n1. Tiếp nhận & Chuẩn hóa đơn hàng đa kênh từ 5 nguồn bán hàng trực tuyến và tại quầy POS.\n2. Kiểm tra tính hợp lệ, tính toán Tồn kho khả dụng (Tồn khả dụng = Tồn vật lý - Đang giữ chỗ), ưu tiên giữ hàng trước–sau / xuất lô gần hạn và tự động chặn bán vượt tồn."
          }
        ]
      },
      {
        r: 6,
        ht: 22,
        cells: [{ col: 0, s: 4, v: "CHÚ GIẢI KÝ HIỆU & MÀU SẮC THIẾT KẾ" }]
      },
      {
        r: 7,
        ht: 24,
        cells: [
          { col: 0, s: 5, v: "Màu sắc đại diện" },
          { col: 1, s: 5, v: "Phân loại trường dữ liệu" },
          { col: 2, s: 5, v: "Vai trò nghiệp vụ trong hệ thống ODOMS" }
        ]
      },
      {
        r: 8,
        ht: 22,
        cells: [
          { col: 0, s: 7, v: "Màu Vàng nhạt (#FFE699)" },
          { col: 1, s: 20, v: "Mã định danh chính" },
          {
            col: 2,
            s: 10,
            v: "Chứa giá trị duy nhất định danh cho từng đơn hàng hoặc mặt hàng (Mã đơn hàng, Mã sản phẩm)."
          }
        ]
      },
      {
        r: 9,
        ht: 22,
        cells: [
          { col: 0, s: 9, v: "Màu Xanh lá nhạt (#C6E0B4)" },
          { col: 1, s: 20, v: "Mã tham chiếu liên kết" },
          {
            col: 2,
            s: 10,
            v: "Cột liên kết Kênh bán hàng (SHOPEE, TIKTOK, LAZADA, POS, FACEBOOK) và ánh xạ Mã sản phẩm về danh mục kho trung tâm."
          }
        ]
      },
      {
        r: 10,
        ht: 22,
        cells: [
          { col: 0, s: 10, v: "Màu Trắng / Xám nhạt (#F2F5F8)" },
          { col: 1, s: 20, v: "Trường Nhập dữ liệu gốc" },
          {
            col: 2,
            s: 10,
            v: "Thông tin thời gian đặt hàng (đến từng giây phục vụ xếp thứ tự ưu tiên giữ hàng), số lượng đặt, đơn giá, khách hàng, SĐT, địa chỉ, trạng thái & thanh toán."
          }
        ]
      },
      {
        r: 11,
        ht: 22,
        cells: [
          { col: 0, s: 17, v: "Màu Xanh cỏ nhạt (#E2EFDA)" },
          { col: 1, s: 20, v: "Trường Tự động tính toán (Công thức)" },
          {
            col: 2,
            s: 10,
            v: "Cột tự động tính toán bằng công thức Excel thời gian thực (Thành tiền = Số lượng × Đơn giá, Tồn khả dụng = Tồn vật lý - Giữ chỗ)."
          }
        ]
      },
      {
        r: 14,
        ht: 22,
        cells: [{ col: 0, s: 4, v: "DANH MỤC CÁC BẢNG DỮ LIỆU LIÊN KẾT (MỤC LỤC)" }]
      },
      {
        r: 15,
        ht: 24,
        cells: [
          { col: 0, s: 5, v: "Nhấn để chuyển Trang tính" },
          { col: 1, s: 5, v: "Tên bảng cơ sở" },
          { col: 2, s: 5, v: "Vai trò nghiệp vụ trong hệ thống ODOMS" },
          { col: 3, s: 5, v: "Mối quan hệ liên kết & Quy mô dữ liệu" }
        ]
      }
    ];

    const totalSampleOrders = (window.UNIFIED_SAMPLE_DATASET || []).length;
    const totalInvSkus = (window.INITIAL_INVENTORY || []).length;
    const totalInvUnits = (window.INITIAL_INVENTORY || []).reduce((s, i) => s + Number(i.physicalStock || 0), 0);
    const shopeeCount = ((window.SAMPLE_EXCEL_DATASETS && window.SAMPLE_EXCEL_DATASETS.SHOPEE) || []).length;

    const tocEntries = [
      {
        sheet: "1_Bang_Gom_Chung_5_Kenh",
        desc: `Bảng tổng hợp toàn bộ ${totalSampleOrders} đơn hàng Thời trang từ 5 kênh bán hàng giai đoạn 01/2026 - 22/11/2026.`,
        rel: "Hợp nhất từ 5 kênh (Shopee, TikTok Shop, Lazada, POS, Facebook) — Đủ 15 cột thông tin nghiệp vụ kèm ĐVVC"
      },
      {
        sheet: "2_Mau_Don_Shopee",
        desc: `Bảng dữ liệu đơn hàng Thời trang xuất từ kênh Shopee (${shopeeCount} đơn hàng từ 01/2026 - 22/11/2026).`,
        rel: "Liên kết kênh SHOPEE & đối chiếu tồn kho các mã SP-AO-POLO-01, SP-AO-THUN-02, SP-QUAN-JEANS-06, SP-SET-BLAZER-14..."
      },
      {
        sheet: "3_Mau_Don_TikTokShop",
        desc: "Bảng dữ liệu đơn hàng Thời trang xuất từ kênh TikTok Shop (tiêu đề tiếng Anh kèm cột Shipping Provider).",
        rel: "Liên kết kênh TIKTOK & tự động đối chiếu tên cột tiếng Anh sang chuẩn nội bộ ODOMS"
      },
      {
        sheet: "4_Mau_Don_Lazada",
        desc: "Bảng dữ liệu đơn hàng Thời trang xuất từ kênh Lazada (kèm cột shippingProvider).",
        rel: "Liên kết kênh LAZADA & kiểm tra kịch bản chặn nhận vượt tồn kho đơn LZ261122201"
      },
      {
        sheet: "5_Mau_Don_FB_POS",
        desc: "Bảng dữ liệu đơn hàng Thời trang từ Facebook Livestream/Fanpage và Cửa hàng vật lý POS.",
        rel: "Bao gồm đơn ưu tiên tại quầy POS (POS261122301), đơn Facebook chưa gán ĐVVC và đơn hủy sai mã (FB261122405)"
      },
      {
        sheet: "6_Danh_Muc_Ton_Kho_FEFO",
        desc: `Danh mục ${totalInvSkus} mã sản phẩm Thời trang (5 nhóm hàng), tổng tồn vật lý ${totalInvUnits} sản phẩm và danh sách lô nhập kho.`,
        rel: "Bảng danh mục gốc cung cấp tồn kho thực tế và hạn sử dụng từng lô hàng cho bước kiểm tra & giữ hàng"
      }
    ];

    const hyperlinks = [];
    tocEntries.forEach((item, idx) => {
      const rowNum = 16 + idx;
      const isZebra = idx % 2 === 1;
      const linkText = `Mở bảng ${item.sheet} →`;
      rows.push({
        r: rowNum,
        ht: 21,
        cells: [
          { col: 0, s: isZebra ? 19 : 18, v: linkText },
          { col: 1, s: isZebra ? 21 : 20, v: item.sheet },
          { col: 2, s: isZebra ? 11 : 10, v: item.desc },
          { col: 3, s: isZebra ? 11 : 10, v: item.rel }
        ]
      });
      hyperlinks.push({
        ref: `A${rowNum}`,
        location: `'${item.sheet}'!A1`,
        display: linkText
      });
    });

    return ExcelHandler.buildWorksheetXml({ cols, rows, hyperlinks, showGridLines: false });
  }

  // Xây dựng Sheet Đơn hàng chuẩn hóa hoặc theo từng sàn (Header ở Dòng 4, Dữ liệu từ Dòng 5 giống rdbms-schema-truong-tien-v9.xlsx)
  /**
   * Xây dựng đặc tả trang tính danh sách đơn hàng có tiêu đề, phụ đề và định dạng cột chuẩn tiếng Việt.
   * @param {*} options - Tham số đầu vào `options`.
   * @returns {Object}
   */
  static buildOrderSheetSpec({ title, subtitle, columnsSpec, dataRows }) {
    const cols = columnsSpec.map((c) => c.width || 18);
    const lastColIdx = columnsSpec.length - 1;
    const backLinkCol = Math.min(lastColIdx, 12);
    const backLinkRef = `${ExcelHandler.colIndexToLetter(backLinkCol)}2`;

    const rows = [
      {
        r: 1,
        ht: 25,
        cells: [{ col: 0, s: 1, v: title }]
      },
      {
        r: 2,
        ht: 19,
        cells: [
          { col: 0, s: 2, v: subtitle },
          { col: backLinkCol, s: 18, v: "← Quay về tbl_Overview" }
        ]
      },
      {
        r: 4,
        ht: 25,
        cells: columnsSpec.map((colDef, cIdx) => ({
          col: cIdx,
          s: 5,
          v: colDef.header
        }))
      }
    ];

    const hyperlinks = [
      {
        ref: backLinkRef,
        location: "tbl_Overview!A1",
        display: "← Quay về tbl_Overview"
      }
    ];

    dataRows.forEach((record, rIdx) => {
      const excelRowNum = 5 + rIdx;
      const isZebra = rIdx % 2 === 1;

      const cells = columnsSpec.map((colDef, cIdx) => {
        if (colDef.type === "formula_total") {
          const qtyColLetter = ExcelHandler.colIndexToLetter(colDef.qtyColIdx);
          const priceColLetter = ExcelHandler.colIndexToLetter(colDef.priceColIdx);
          const qtyVal = Number(record[columnsSpec[colDef.qtyColIdx].key]) || 0;
          const priceVal = Number(record[columnsSpec[colDef.priceColIdx].key]) || 0;
          return {
            col: cIdx,
            s: 16,
            f: `${qtyColLetter}${excelRowNum}*${priceColLetter}${excelRowNum}`,
            v: qtyVal * priceVal
          };
        }

        const rawVal = record[colDef.key] !== undefined ? record[colDef.key] : "";

        if (colDef.role === "pk") {
          return { col: cIdx, s: 6, v: rawVal };
        }
        if (colDef.role === "fk_center") {
          return { col: cIdx, s: 8, v: rawVal };
        }
        if (colDef.role === "fk_left") {
          return { col: cIdx, s: 9, v: rawVal };
        }
        if (colDef.type === "number") {
          return {
            col: cIdx,
            s: isZebra ? 13 : 12,
            t: "n",
            v: Number(rawVal) || 0
          };
        }
        if (colDef.type === "currency") {
          return {
            col: cIdx,
            s: isZebra ? 15 : 14,
            t: "n",
            v: Number(rawVal) || 0
          };
        }
        if (colDef.align === "center") {
          return { col: cIdx, s: isZebra ? 13 : 12, v: rawVal };
        }
        return { col: cIdx, s: isZebra ? 11 : 10, v: rawVal };
      });

      rows.push({
        r: excelRowNum,
        ht: 21,
        cells
      });
    });

    return ExcelHandler.buildWorksheetXml({ cols, rows, hyperlinks, showGridLines: false });
  }

  // Xây dựng Sheet 6: Danh mục Tồn kho Thời trang & Lô hàng xuất theo hạn dùng
  /**
   * Xây dựng đặc tả trang tính tồn kho và chi tiết lô hàng phân bổ FEFO cho tệp mẫu.
   * @returns {Object}
   */
  static buildInventoryFefoSheetSpec() {
    const invList = window.INITIAL_INVENTORY || [];
    const totalPhysical = invList.reduce((sum, item) => sum + Number(item.physicalStock || 0), 0);
    const cols = [18, 42, 20, 14, 16, 16, 22, 16, 24, 38];
    const rows = [
      {
        r: 1,
        ht: 25,
        cells: [
          {
            col: 0,
            s: 1,
            v: `BẢNG DỮ LIỆU: 6_DANH_MUC_TON_KHO_FEFO - DANH MỤC ${invList.length} SẢN PHẨM THỜI TRANG, TỒN KHO & LÔ HÀNG`
          }
        ]
      },
      {
        r: 2,
        ht: 19,
        cells: [
          {
            col: 0,
            s: 2,
            v: `Bảng danh mục gốc lưu trữ tồn kho thực tế (${invList.length} mã Thời trang · ${totalPhysical} sản phẩm vật lý) và danh sách lô hàng xuất theo thứ tự hết hạn trước — xuất trước.`
          },
          { col: 9, s: 18, v: "← Quay về tbl_Overview" }
        ]
      },
      {
        r: 4,
        ht: 25,
        cells: [
          { col: 0, s: 5, v: "Mã sản phẩm" },
          { col: 1, s: 5, v: "Tên sản phẩm Thời trang" },
          { col: 2, s: 5, v: "Danh mục" },
          { col: 3, s: 5, v: "Đơn vị tính" },
          { col: 4, s: 5, v: "Tồn kho thực tế" },
          { col: 5, s: 5, v: "Đang giữ cho đơn" },
          { col: 6, s: 5, v: "Sẵn sàng bán (Công thức)" },
          { col: 7, s: 5, v: "Đơn Giá Bán (VND)" },
          { col: 8, s: 5, v: "Giá Trị Tồn Kho (Công thức)" },
          { col: 9, s: 5, v: "Danh sách Lô hàng & Mã QR định danh" }
        ]
      }
    ];

    invList.forEach((item, idx) => {
      const rNum = 5 + idx;
      const isZebra = idx % 2 === 1;
      const batchSummary = (item.batches || [])
        .map((b) => `${b.batchCode} (QR: ${b.qrCode} | HSD: ${b.expiryDate} | SL: ${b.initialQty})`)
        .join("; ");

      rows.push({
        r: rNum,
        ht: 22,
        cells: [
          { col: 0, s: 6, v: item.sku },
          { col: 1, s: isZebra ? 21 : 20, v: item.name },
          { col: 2, s: isZebra ? 13 : 12, v: item.category },
          { col: 3, s: isZebra ? 13 : 12, v: item.unit },
          { col: 4, s: isZebra ? 13 : 12, t: "n", v: item.physicalStock },
          { col: 5, s: isZebra ? 13 : 12, t: "n", v: item.reservedStock },
          {
            col: 6,
            s: 17,
            f: `E${rNum}-F${rNum}`,
            v: item.physicalStock - item.reservedStock
          },
          { col: 7, s: isZebra ? 15 : 14, t: "n", v: item.price },
          {
            col: 8,
            s: 16,
            f: `E${rNum}*H${rNum}`,
            v: item.physicalStock * item.price
          },
          { col: 9, s: 9, v: batchSummary }
        ]
      });
    });

    const hyperlinks = [
      {
        ref: "J2",
        location: "tbl_Overview!A1",
        display: "← Quay về tbl_Overview"
      }
    ];

    return ExcelHandler.buildWorksheetXml({ cols, rows, hyperlinks, showGridLines: false });
  }

  // Tạo trọn bộ Workbook OOXML (.xlsx) có đầy đủ định dạng như rdbms-schema-truong-tien-v9.xlsx
  /**
   * Tổng hợp toàn bộ cấu trúc OpenXML (Content_Types, rels, workbook, styles, worksheets) thành Blob .xlsx hoàn chỉnh.
   * @param {*} sheetsConfig - Tham số đầu vào `sheetsConfig`.
   * @returns {Blob}
   */
  static createStyledWorkbookBlob(sheetsConfig) {
    const files = [];

    // 1. [Content_Types].xml
    const sheetOverrides = sheetsConfig
      .map(
        (_, i) =>
          `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
      )
      .join("");

    files.push({
      path: "[Content_Types].xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheetOverrides}
</Types>`
    });

    // 2. _rels/.rels
    files.push({
      path: "_rels/.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
    });

    // 3. xl/workbook.xml
    const sheetsTags = sheetsConfig
      .map(
        (s, i) =>
          `<sheet state="visible" name="${ExcelHandler.escapeXml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 2}"/>`
      )
      .join("");

    files.push({
      path: "xl/workbook.xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <workbookPr/>
  <sheets>${sheetsTags}</sheets>
  <definedNames/>
  <calcPr fullCalcOnLoad="1"/>
</workbook>`
    });

    // 4. xl/_rels/workbook.xml.rels
    const sheetRels = sheetsConfig
      .map(
        (_, i) =>
          `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
      )
      .join("");

    files.push({
      path: "xl/_rels/workbook.xml.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  ${sheetRels}
</Relationships>`
    });

    // 5. xl/styles.xml
    files.push({
      path: "xl/styles.xml",
      content: ExcelHandler.buildStylesXml()
    });

    // 6. xl/worksheets/sheet1..N.xml
    sheetsConfig.forEach((s, i) => {
      files.push({
        path: `xl/worksheets/sheet${i + 1}.xml`,
        content: s.xml
      });
    });

    return ExcelHandler.buildZipArchiveBlob(files);
  }

  // Tải file Excel mẫu Bo_Du_Lieu_Don_Hang_Da_Kenh_OMS_Mau.xlsx (Đầy đủ thông số & định dạng chuẩn rdbms-schema-truong-tien-v9.xlsx)
  /**
   * Khởi tạo và tải xuống bộ tệp Excel mẫu đa kênh 5 sàn (Shopee, TikTok, Lazada, Facebook, POS) phục vụ kiểm thử nạp đơn.
   * @returns {void}
   */
  static downloadAllSampleExcelWorkbook() {
    const unitMap = {};
    (window.INITIAL_INVENTORY || []).forEach((item) => {
      unitMap[item.sku] = item.unit || "Cái";
    });

    const statusLabelMap = {
      CONFIRMED: "Đã xác nhận",
      UNCONFIRMED: "Chưa xác nhận",
      CANCELLED: "Đã hủy đơn"
    };

    // Chuẩn hóa đầy đủ đơn hàng Thời trang cho Sheet 1 (1_Bang_Gom_Chung_5_Kenh) gồm đủ 15 cột có ĐVVC
    const unifiedRows = (window.UNIFIED_SAMPLE_DATASET || []).map((r) => {
      const norm = window.omsEngine.normalizeRawOrder(r);
      return {
        "Mã đơn hàng": norm.orderId,
        "Sàn TMĐT": norm.channel,
        "Thời gian đặt hàng": norm.orderTime,
        "Mã sản phẩm": norm.sku,
        "Tên sản phẩm": norm.productName,
        "Đơn vị tính": unitMap[norm.sku] || "Cái",
        "Số lượng": norm.quantity,
        "Đơn giá": norm.unitPrice,
        "Người Mua": norm.customerName,
        "Số điện thoại": norm.customerPhone,
        "Địa chỉ nhận hàng": norm.shippingAddress,
        "Trạng thái đơn hàng": statusLabelMap[norm.platformStatus] || "Đã xác nhận",
        "Phương thức thanh toán": norm.paymentMethod,
        "Đơn vị vận chuyển": norm.carrier || "Chưa gán ĐVVC"
      };
    });

    const unifiedColumns = [
      { header: "Mã đơn hàng", key: "Mã đơn hàng", width: 17, role: "pk" },
      { header: "Sàn TMĐT", key: "Sàn TMĐT", width: 14, role: "fk_center" },
      { header: "Thời gian đặt hàng", key: "Thời gian đặt hàng", width: 21, align: "center" },
      { header: "Mã sản phẩm", key: "Mã sản phẩm", width: 20, role: "fk_center" },
      { header: "Tên sản phẩm", key: "Tên sản phẩm", width: 44 },
      { header: "Đơn vị tính", key: "Đơn vị tính", width: 13, align: "center" },
      { header: "Số lượng", key: "Số lượng", width: 12, type: "number" },
      { header: "Đơn giá", key: "Đơn giá", width: 15, type: "currency" },
      { header: "Thành tiền (VND)", type: "formula_total", qtyColIdx: 6, priceColIdx: 7, width: 20 },
      { header: "Người Mua", key: "Người Mua", width: 30 },
      { header: "Số điện thoại", key: "Số điện thoại", width: 15, align: "center" },
      { header: "Địa chỉ nhận hàng", key: "Địa chỉ nhận hàng", width: 46 },
      { header: "Trạng thái đơn hàng", key: "Trạng thái đơn hàng", width: 19, align: "center" },
      { header: "Phương thức thanh toán", key: "Phương thức thanh toán", width: 28 },
      { header: "Đơn vị vận chuyển", key: "Đơn vị vận chuyển", width: 24, align: "center" }
    ];

    const shopeeColumns = [
      { header: "Mã đơn hàng", key: "Mã đơn hàng", width: 17, role: "pk" },
      { header: "Sàn TMĐT", key: "Sàn TMĐT", width: 14, role: "fk_center" },
      { header: "Thời gian đặt hàng", key: "Thời gian đặt hàng", width: 21, align: "center" },
      { header: "Mã sản phẩm", key: "SKU phân loại", width: 20, role: "fk_center" },
      { header: "Tên sản phẩm", key: "Tên sản phẩm", width: 44 },
      { header: "Số lượng", key: "Số lượng", width: 12, type: "number" },
      { header: "Đơn giá", key: "Đơn giá", width: 15, type: "currency" },
      { header: "Thành tiền (VND)", type: "formula_total", qtyColIdx: 5, priceColIdx: 6, width: 20 },
      { header: "Người Mua", key: "Người Mua", width: 24 },
      { header: "Số điện thoại", key: "Số điện thoại", width: 15, align: "center" },
      { header: "Địa chỉ nhận hàng", key: "Địa chỉ nhận hàng", width: 44 },
      { header: "Trạng thái đơn hàng", key: "Trạng thái đơn hàng", width: 19, align: "center" },
      { header: "Phương thức thanh toán", key: "Phương thức thanh toán", width: 28 },
      { header: "Đơn vị vận chuyển", key: "Đơn vị vận chuyển", width: 24, align: "center" }
    ];

    const tiktokColumns = [
      { header: "Order ID", key: "Order ID", width: 17, role: "pk" },
      { header: "Channel", key: "Channel", width: 14, role: "fk_center" },
      { header: "Created Time", key: "Created Time", width: 21, align: "center" },
      { header: "Seller SKU", key: "Seller SKU", width: 20, role: "fk_center" },
      { header: "Product Name", key: "Product Name", width: 44 },
      { header: "Quantity", key: "Quantity", width: 12, type: "number" },
      { header: "Unit Price", key: "Unit Price", width: 15, type: "currency" },
      { header: "Total Amount", type: "formula_total", qtyColIdx: 5, priceColIdx: 6, width: 21 },
      { header: "Recipient", key: "Recipient", width: 24 },
      { header: "Phone", key: "Phone", width: 15, align: "center" },
      { header: "Shipping Address", key: "Shipping Address", width: 44 },
      { header: "Order Status", key: "Order Status", width: 19, align: "center" },
      { header: "Payment Method", key: "Payment Method", width: 28 },
      { header: "Shipping Provider", key: "Shipping Provider", width: 24, align: "center" }
    ];

    const lazadaColumns = [
      { header: "orderNumber", key: "orderNumber", width: 17, role: "pk" },
      { header: "channel", key: "channel", width: 14, role: "fk_center" },
      { header: "createTime", key: "createTime", width: 21, align: "center" },
      { header: "sellerSku", key: "sellerSku", width: 20, role: "fk_center" },
      { header: "itemName", key: "itemName", width: 44 },
      { header: "qty", key: "qty", width: 12, type: "number" },
      { header: "unitPrice", key: "unitPrice", width: 15, type: "currency" },
      { header: "totalAmount", type: "formula_total", qtyColIdx: 5, priceColIdx: 6, width: 21 },
      { header: "customerName", key: "customerName", width: 24 },
      { header: "customerPhone", key: "customerPhone", width: 15, align: "center" },
      { header: "shippingAddress", key: "shippingAddress", width: 44 },
      { header: "order_status", key: "order_status", width: 19, align: "center" },
      { header: "paymentMethod", key: "paymentMethod", width: 28 },
      { header: "shippingProvider", key: "shippingProvider", width: 24, align: "center" }
    ];

    const fbPosColumns = [
      { header: "Ma_Don", key: "Ma_Don", width: 17, role: "pk" },
      { header: "Kenh_Ban", key: "Kenh_Ban", width: 14, role: "fk_center" },
      { header: "Thoi_Gian_Dat", key: "Thoi_Gian_Dat", width: 21, align: "center" },
      { header: "Ma_SKU", key: "Ma_SKU", width: 20, role: "fk_center" },
      { header: "Ten_SP", key: "Ten_SP", width: 44 },
      { header: "So_Luong", key: "So_Luong", width: 12, type: "number" },
      { header: "Don_Gia", key: "Don_Gia", width: 15, type: "currency" },
      { header: "Thanh_Tien", type: "formula_total", qtyColIdx: 5, priceColIdx: 6, width: 20 },
      { header: "Ten_Khach", key: "Ten_Khach", width: 32 },
      { header: "SDT", key: "SDT", width: 15, align: "center" },
      { header: "Dia_Chi", key: "Dia_Chi", width: 48 },
      { header: "Trang_Thai", key: "Trang_Thai", width: 19, align: "center" },
      { header: "Hinh_Thuc_TT", key: "Hinh_Thuc_TT", width: 26 },
      { header: "Don_Vi_Van_Chuyen", key: "Don_Vi_Van_Chuyen", width: 24, align: "center" }
    ];

    const shopeeRows = window.SAMPLE_EXCEL_DATASETS.SHOPEE || [];
    const tiktokRows = window.SAMPLE_EXCEL_DATASETS.TIKTOK || [];
    const lazadaRows = window.SAMPLE_EXCEL_DATASETS.LAZADA || [];
    const fbPosRows = window.SAMPLE_EXCEL_DATASETS.FACEBOOK_POS || [];

    const sheetsConfig = [
      {
        name: "tbl_Overview",
        xml: ExcelHandler.buildOverviewSheetSpec()
      },
      {
        name: "1_Bang_Gom_Chung_5_Kenh",
        xml: ExcelHandler.buildOrderSheetSpec({
          title: `BẢNG DỮ LIỆU: 1_BANG_GOM_CHUNG_5_KENH - BẢNG GOM ĐƠN HÀNG ĐA KÊNH THỜI TRANG TỔNG HỢP (${unifiedRows.length} ĐƠN)`,
          subtitle: `Tổng hợp toàn bộ ${unifiedRows.length} đơn hàng Thời trang từ 5 kênh (Shopee, TikTok Shop, Lazada, POS, Facebook) giai đoạn 01/2026 - 22/11/2026 với đủ 15 cột thông tin nghiệp vụ.`,
          columnsSpec: unifiedColumns,
          dataRows: unifiedRows
        })
      },
      {
        name: "2_Mau_Don_Shopee",
        xml: ExcelHandler.buildOrderSheetSpec({
          title: `BẢNG DỮ LIỆU: 2_MAU_DON_SHOPEE - ĐƠN HÀNG THỜI TRANG TỪ KÊNH SHOPEE (${shopeeRows.length} ĐƠN)`,
          subtitle: `Dữ liệu đơn hàng Thời trang xuất từ kênh Shopee (${shopeeRows.length} đơn giai đoạn 01/2026 - 22/11/2026, kèm cột Đơn vị vận chuyển).`,
          columnsSpec: shopeeColumns,
          dataRows: shopeeRows
        })
      },
      {
        name: "3_Mau_Don_TikTokShop",
        xml: ExcelHandler.buildOrderSheetSpec({
          title: `BẢNG DỮ LIỆU: 3_MAU_DON_TIKTOKSHOP - ĐƠN HÀNG THỜI TRANG TỪ TIKTOK SHOP (${tiktokRows.length} ĐƠN)`,
          subtitle: `Dữ liệu đơn hàng Thời trang từ TikTok Shop (${tiktokRows.length} đơn giai đoạn 02/2026 - 22/11/2026, tiêu đề cột chuẩn sàn kèm Shipping Provider).`,
          columnsSpec: tiktokColumns,
          dataRows: tiktokRows
        })
      },
      {
        name: "4_Mau_Don_Lazada",
        xml: ExcelHandler.buildOrderSheetSpec({
          title: `BẢNG DỮ LIỆU: 4_MAU_DON_LAZADA - ĐƠN HÀNG THỜI TRANG TỪ KÊNH LAZADA (${lazadaRows.length} ĐƠN)`,
          subtitle: `Dữ liệu đơn hàng Thời trang từ kênh Lazada (${lazadaRows.length} đơn giai đoạn 03/2026 - 22/11/2026). Minh họa kịch bản đơn LZ261122201 đặt trễ bị chặn vượt tồn kho.`,
          columnsSpec: lazadaColumns,
          dataRows: lazadaRows
        })
      },
      {
        name: "5_Mau_Don_FB_POS",
        xml: ExcelHandler.buildOrderSheetSpec({
          title: `BẢNG DỮ LIỆU: 5_MAU_DON_FB_POS - ĐƠN HÀNG THỜI TRANG FACEBOOK & CỬA HÀNG POS (${fbPosRows.length} ĐƠN)`,
          subtitle: `Bao gồm đơn tại quầy POS Phường Bình Phú (POS261122301), đơn Facebook chưa gán ĐVVC (FB261118404) và đơn hủy sai mã sản phẩm (FB261122405).`,
          columnsSpec: fbPosColumns,
          dataRows: fbPosRows
        })
      },
      {
        name: "6_Danh_Muc_Ton_Kho_FEFO",
        xml: ExcelHandler.buildInventoryFefoSheetSpec()
      }
    ];

    const blob = ExcelHandler.createStyledWorkbookBlob(sheetsConfig);
    ExcelHandler.triggerBlobDownload(blob, "Bo_Du_Lieu_Don_Hang_Da_Kenh_OMS_Mau.xlsx");
  }

  // Khóa phân quyền xuất báo cáo Excel theo ngữ cảnh phân hệ hiện tại (chỉ chặn khi phiên đang đăng nhập không có quyền Thao tác)
  /**
   * Kiểm tra quyền Thao tác (act) trên phân hệ tương ứng trước khi cho phép xuất tệp báo cáo Excel.
   * @param {*} modKey - Tham số đầu vào `modKey`.
   * @returns {boolean}
   */
  static guardExportPermission(modKey) {
    const appUI = window.AppUI || null;
    const auth = window.userAuth || null;
    if (
      appUI &&
      auth &&
      auth.currentUser &&
      typeof appUI.guardModuleAction === "function"
    ) {
      return appUI.guardModuleAction(modKey, "Xuất báo cáo Excel");
    }
    return true;
  }

  // Phương thức xuất báo cáo theo đúng ngữ cảnh tab hiện tại trên giao diện
  /**
   * Điều hướng xuất báo cáo Excel phù hợp theo tab chức năng hiện đang mở trên thanh điều hướng.
   * @returns {void}
   */
  static exportContextReport() {
    const activeTab = (window.AppUI && window.AppUI.currentMenuTab) || "dashboard";
    const modKey = activeTab === "fifo" ? "shipping" : activeTab === "backorder" ? "ingest" : activeTab;
    if (!ExcelHandler.guardExportPermission(modKey)) {
      return null;
    }
    if (activeTab === "dashboard") {
      return ExcelHandler.exportDashboardOrdersReport();
    }
    if (activeTab === "ingest") {
      return ExcelHandler.exportOrdersStatusReport();
    }
    if (activeTab === "qr_api") {
      return ExcelHandler.exportWaybillsReport();
    }
    if (activeTab === "shipping" || activeTab === "fifo") {
      return ExcelHandler.exportShippingReport();
    }
    return ExcelHandler.exportAllocatedReport();
  }

  // Khóa thời gian thực <= Date.now() phòng vệ hai lớp cho mọi danh sách đơn hàng xuất Excel
  /**
   * Khóa dữ liệu đơn hàng xuất báo cáo ở mốc thời gian thực <= Date.now() để đảm bảo tính trung thực số liệu.
   * @param {*} ordersList - Tham số đầu vào `ordersList`.
   * @returns {Array<Object>}
   */
  static clampOrdersUpToNow(ordersList) {
    const appUI = window.AppUI || null;
    const nowMs = Date.now();
    return (Array.isArray(ordersList) ? ordersList : []).filter((ord) => {
      if (!ord) return false;
      let ts = null;
      if (appUI && typeof appUI.getOrderTimestampMs === "function") {
        ts = appUI.getOrderTimestampMs(ord);
      } else if (Number.isFinite(Number(ord.timestampMs)) && Number(ord.timestampMs) > 0) {
        ts = Number(ord.timestampMs);
      } else if (ord.orderTime) {
        const raw = String(ord.orderTime).trim();
        const dmy = raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
        if (dmy) {
          ts = new Date(
            Number(dmy[3]),
            Number(dmy[2]) - 1,
            Number(dmy[1]),
            Number(dmy[4] || 0),
            Number(dmy[5] || 0),
            Number(dmy[6] || 0)
          ).getTime();
        } else {
          const parsed = Date.parse(raw.replace(" ", "T"));
          if (!isNaN(parsed)) ts = parsed;
        }
      }
      return ts === null || ts <= nowMs;
    });
  }

  // Ánh xạ tên thân thiện 5 kênh bán hàng thuần Việt (0 mã in hoa kỹ thuật)
  /**
   * Ánh xạ mã kênh bán (SHOPEE, TIKTOK, LAZADA, FACEBOOK, POS) sang tên hiển thị tiếng Việt chuẩn.
   * @param {*} chKey - Tham số đầu vào `chKey`.
   * @returns {string}
   */
  static resolveChannelNameVi(chKey) {
    const key = String(chKey || "").trim().toUpperCase();
    const map = {
      SHOPEE: "Shopee",
      TIKTOK: "TikTok Shop",
      LAZADA: "Lazada",
      FACEBOOK: "Facebook",
      POS: "Cửa hàng POS"
    };
    return map[key] || key || "Khác";
  }

  // Tạo trang tính dữ liệu thuần dùng cho chế độ ngoại tuyến khi chưa nạp thư viện SheetJS
  /**
   * Sinh cấu trúc XML trang tính báo cáo gọn nhẹ có định dạng tiêu đề bảng rõ ràng.
   * @param {*} rowsList - Tham số đầu vào `rowsList`.
   * @returns {string}
   */
  static buildPlainReportSheetXml(rowsList) {
    const safeRows = Array.isArray(rowsList) ? rowsList : [];
    const headers = safeRows.length > 0 ? Object.keys(safeRows[0]) : ["Thông báo"];
    const cols = headers.map((h) => Math.min(42, Math.max(14, String(h).length + 5)));
    const xmlRows = [
      {
        r: 1,
        ht: 24,
        cells: headers.map((h, idx) => ({ col: idx, s: 5, v: h }))
      }
    ];
    safeRows.forEach((rec, rIdx) => {
      const isZebra = rIdx % 2 === 1;
      xmlRows.push({
        r: rIdx + 2,
        ht: 20,
        cells: headers.map((h, cIdx) => {
          const val = rec[h];
          if (typeof val === "number" && Number.isFinite(val)) {
            return { col: cIdx, s: isZebra ? 15 : 14, t: "n", v: val };
          }
          return { col: cIdx, s: isZebra ? 11 : 10, v: val !== undefined && val !== null ? String(val) : "" };
        })
      });
    });
    return ExcelHandler.buildWorksheetXml({ cols, rows: xmlRows, showGridLines: true });
  }

  // Xuất toàn bộ danh sách đơn hàng màn hình Tổng quan theo đúng bộ lọc hiện tại (<= Date.now(), không cắt 10 dòng phân trang)
  /**
   * Xuất báo cáo tổng quan đơn hàng đa kênh từ màn hình Tổng quan ra tệp Excel.
   * @returns {void}
   */
  static exportDashboardOrdersReport() {
    if (!ExcelHandler.guardExportPermission("dashboard")) return null;
    const engine = window.omsEngine;
    const appUI = window.AppUI || null;
    if (!engine && !appUI) return { sheetName: "Don_Hang_Tong_Quan", rows: [] };

    let filteredOrders = [];
    let validShipments = [];
    if (appUI && typeof appUI.getUrgentOrdersFilteredList === "function") {
      const res = appUI.getUrgentOrdersFilteredList();
      filteredOrders = ExcelHandler.clampOrdersUpToNow(res && res.filtered);
      validShipments =
        typeof appUI.getValidShipmentsUpToNow === "function" ? appUI.getValidShipmentsUpToNow(filteredOrders) : [];
    } else {
      const baseOrders =
        appUI && typeof appUI.getValidOrdersUpToNow === "function"
          ? appUI.getValidOrdersUpToNow()
          : ExcelHandler.clampOrdersUpToNow(engine && engine.orders);
      filteredOrders = ExcelHandler.clampOrdersUpToNow(baseOrders);
      validShipments =
        appUI && typeof appUI.getValidShipmentsUpToNow === "function" ? appUI.getValidShipmentsUpToNow(filteredOrders) : [];
    }

    const shMap = new Map();
    validShipments.forEach((s) => {
      if (s && s.orderId) shMap.set(String(s.orderId).trim(), s);
    });

    const rows = filteredOrders.map((o) => {
      const matchedSh = shMap.get(String(o.orderId || "").trim()) || null;
      const carrier =
        appUI && typeof appUI.resolveOrderCarrier === "function"
          ? appUI.resolveOrderCarrier(o)
          : engine && typeof engine.resolveOrderCarrier === "function"
          ? engine.resolveOrderCarrier(o)
          : o.carrier || "Chưa gán ĐVVC";
      const statusLabel =
        appUI && typeof appUI.resolveOrderDisplayStatus === "function"
          ? appUI.resolveOrderDisplayStatus(o, matchedSh).label
          : o.status === "ALLOCATED"
          ? "Đã giữ hàng"
          : o.status === "BACKORDER"
          ? "Thiếu tồn kho"
          : o.status === "CANCELLED" || o.status === "INVALID"
          ? "Đã hủy"
          : "Chờ xác nhận";
      const qty = Number(o.quantity) || 0;
      const unitPrice = Number(o.unitPrice) || 0;
      const totalMoney = qty * unitPrice;
      const pmText = String(o.paymentMethod || "Thanh toán khi nhận hàng").trim();
      const isCod = pmText.toUpperCase().includes("COD") || pmText.toLowerCase().includes("thu hộ") || pmText.toLowerCase().includes("khi nhận hàng");

      return {
        "Mã đơn hàng": o.orderId || "",
        "Kênh bán hàng": ExcelHandler.resolveChannelNameVi(o.channel),
        "Thời gian đặt hàng": o.orderTime || "",
        "Khách hàng": o.customerName || "",
        "Số điện thoại": o.customerPhone || "",
        "Địa chỉ giao hàng": String(o.shippingAddress || o.customerAddress || "").trim(),
        "Mã sản phẩm": o.sku || "",
        "Tên sản phẩm": o.productName || "",
        "Số lượng": qty,
        "Đơn giá (VND)": unitPrice,
        "Thành tiền (VND)": totalMoney,
        "Đơn vị vận chuyển": carrier,
        "Mã vận đơn": String(o.trackingCode || (matchedSh && matchedSh.trackingCode) || "").trim() || "Chưa cấp mã vận đơn",
        "Trạng thái xử lý": statusLabel,
        "Thanh toán": pmText,
        "Tiền thu hộ (VND)": isCod ? totalMoney : 0
      };
    });

    const baseFileName = "Bao_Cao_Don_Hang_Tong_Quan_ODOMS";
    if (typeof XLSX !== "undefined" && XLSX && XLSX.utils && typeof XLSX.writeFile === "function") {
      ExcelHandler.downloadDataset(rows, baseFileName, "Don_Hang_Tong_Quan");
    } else if (typeof Blob !== "undefined" && typeof document !== "undefined" && document.body) {
      const blob = ExcelHandler.createStyledWorkbookBlob([
        { name: "Don_Hang_Tong_Quan", xml: ExcelHandler.buildPlainReportSheetXml(rows) }
      ]);
      ExcelHandler.triggerBlobDownload(blob, `${baseFileName}.xlsx`);
    }

    return {
      fileName: `${baseFileName}.xlsx`,
      sheetName: "Don_Hang_Tong_Quan",
      rows
    };
  }

  // Xuất toàn bộ danh sách Vận chuyển đơn hàng hợp lệ (<= Date.now()) khớp bộ lọc tab Vận chuyển (không bị cắt 10 dòng phân trang)
  /**
   * Xuất danh sách vận chuyển, đơn vị giao nhận, trạng thái và tiền thu hộ COD ra tệp Excel.
   * @returns {void}
   */
  static exportShippingReport() {
    if (!ExcelHandler.guardExportPermission("shipping")) return null;
    const engine = window.omsEngine;
    const appUI = window.AppUI || null;
    if (!engine && !appUI) return [];

    let filteredShipments = [];
    if (appUI && typeof appUI.getFilteredShippingList === "function") {
      const res = appUI.getFilteredShippingList();
      filteredShipments = Array.isArray(res && res.list) ? res.list : [];
    } else if (appUI && typeof appUI.getValidShipmentsUpToNow === "function") {
      filteredShipments = appUI.getValidShipmentsUpToNow();
    } else if (engine && Array.isArray(engine.shipments)) {
      filteredShipments = engine.shipments;
    }

    const channelsCfg = window.CHANNELS_CONFIG || {};
    const resolveTierVi = (tierCode) => {
      if (appUI && typeof appUI.getShippingTierPlainLabel === "function") {
        return appUI.getShippingTierPlainLabel(tierCode);
      }
      const t = String(tierCode || "").toUpperCase();
      if (t === "HOA_TOC") return "Hỏa tốc 2H";
      if (t === "NHANH") return "Giao nhanh 24H";
      return "Tiêu chuẩn";
    };
    const resolveStatusVi = (st) => {
      if (appUI && typeof appUI.getWaybillStatusBadgeMeta === "function") {
        return appUI.getWaybillStatusBadgeMeta(st).label;
      }
      const code = String(st || "PENDING_PICKUP").toUpperCase();
      if (code === "IN_TRANSIT") return "Đang giao hàng";
      if (code === "DELIVERED") return "Giao thành công";
      if (code === "FAILED_RETURNING") return "Giao thất bại";
      return "Chờ lấy hàng";
    };

    const rows = filteredShipments.map((s) => {
      const chKey = String(s.channel || "").trim().toUpperCase();
      const chName = (channelsCfg[chKey] && channelsCfg[chKey].shortName) || chKey || "";
      const feeVal = s.isFreeship ? 0 : Number(s.shippingFee) || 0;
      const codVal = Number(s.totalCod) || 0;

      return {
        "Mã vận đơn": s.trackingCode || "",
        "Mã đơn gốc": s.orderId || "",
        "Kênh bán": chName,
        "Đơn vị vận chuyển": s.carrier || "",
        "Hình thức giao": resolveTierVi(s.shippingTier),
        "Người nhận": (s.receiver && s.receiver.name) || "",
        "Số điện thoại": (s.receiver && s.receiver.phone) || "",
        "Địa chỉ giao hàng": (s.receiver && s.receiver.address) || "",
        "Phí vận chuyển (VND)": feeVal,
        "Thu hộ (VND)": codVal,
        "Trạng thái hành trình": resolveStatusVi(s.status),
        "Thời gian bàn giao": s.handoverTime || "",
        "Cập nhật gần nhất": s.lastUpdateTime || ""
      };
    });

    ExcelHandler.downloadDataset(
      rows,
      "Bao_Cao_Van_Chuyen_Don_Hang_ODOMS",
      "Van_Chuyen_Don_Hang"
    );
    return rows;
  }

  // Xuất toàn bộ danh sách Vận đơn hợp lệ (<= Date.now()) khớp bộ lọc tab Vận đơn (không bị cắt 10 dòng phân trang)
  /**
   * Xuất sổ lịch sử phiếu vận đơn và mã theo dõi đã phát hành ra tệp Excel.
   * @returns {void}
   */
  static exportWaybillsReport() {
    if (!ExcelHandler.guardExportPermission("qr_api")) return null;
    const engine = window.omsEngine;
    const appUI = window.AppUI || null;
    if (!engine && !appUI) return [];

    let filteredWaybills = [];
    if (appUI && typeof appUI.getFilteredWaybillRecords === "function") {
      const res = appUI.getFilteredWaybillRecords();
      filteredWaybills = Array.isArray(res && res.list) ? res.list : [];
    } else {
      const baseShipments =
        appUI && typeof appUI.getValidShipmentsUpToNow === "function"
          ? appUI.getValidShipmentsUpToNow()
          : engine && Array.isArray(engine.shipments)
          ? engine.shipments
          : [];
      filteredWaybills = baseShipments.map((s) => ({
        trackingCode: s.trackingCode || "",
        orderId: s.orderId || "",
        channel: s.channel || "",
        channelName: s.channel || "",
        carrier: s.carrier || "",
        shippingTierText:
          String(s.shippingTier || "").toUpperCase() === "HOA_TOC"
            ? "Hỏa tốc 2H"
            : String(s.shippingTier || "").toUpperCase() === "NHANH"
            ? "Giao nhanh 24H"
            : "Tiêu chuẩn",
        customerName: (s.receiver && s.receiver.name) || s.customerName || "",
        customerPhone: (s.receiver && s.receiver.phone) || s.customerPhone || "",
        address: (s.receiver && s.receiver.address) || s.address || "",
        sku: s.sku || "",
        productName: s.productName || s.itemsSummary || "",
        quantity: Number(s.quantity) || 1,
        batchCode: s.batchCode || "",
        totalAmount: Number(s.totalCod !== undefined ? s.totalCod : s.totalAmount || 0) || 0,
        status: s.status || "PENDING_PICKUP",
        createdAt: s.handoverTime || s.lastUpdateTime || ""
      }));
    }

    const resolveStatusVi = (st) => {
      if (appUI && typeof appUI.getWaybillStatusBadgeMeta === "function") {
        return appUI.getWaybillStatusBadgeMeta(st).label;
      }
      const code = String(st || "ISSUED").toUpperCase();
      if (code === "PENDING_PICKUP") return "Chờ lấy hàng";
      if (code === "IN_TRANSIT") return "Đang giao hàng";
      if (code === "DELIVERED") return "Giao thành công";
      if (code === "FAILED_RETURNING") return "Giao thất bại";
      return "Đã cấp mã";
    };

    const channelsCfg = window.CHANNELS_CONFIG || {};
    const rows = filteredWaybills.map((item) => {
      const chName =
        item.channelName ||
        (channelsCfg[item.channel] && channelsCfg[item.channel].shortName) ||
        item.channel ||
        "";
      const prodText = item.sku
        ? `${item.sku} × ${item.quantity || 1}${item.productName ? ` — ${item.productName}` : ""}`
        : item.productName || "";

      return {
        "Mã vận đơn": item.trackingCode || "",
        "Mã đơn hàng": item.orderId || "",
        "Kênh bán": chName,
        "Đơn vị vận chuyển": item.carrier || "",
        "Hình thức giao": item.shippingTierText || "Tiêu chuẩn",
        "Người nhận": item.customerName || "",
        "Số điện thoại": item.customerPhone || "",
        "Địa chỉ nhận hàng": item.address || "",
        "Sản phẩm": prodText,
        "Mã lô xuất": item.batchCode || "",
        "Thu hộ (VND)": Number(item.totalAmount) || 0,
        "Trạng thái": resolveStatusVi(item.status),
        "Thời gian tạo": item.createdAt || ""
      };
    });

    ExcelHandler.downloadDataset(
      rows,
      "Bao_Cao_Danh_Sach_Van_Don_ODOMS",
      "Danh_Sach_Van_Don"
    );
    return rows;
  }

  // Phương thức chuẩn OOP (Mục II.4 DKDT_OOP.md): Xuất báo cáo tổng hợp ra file Excel
  /**
   * Phương thức tĩnh chuẩn theo biểu đồ lớp OOP, gọi exportAllocatedReport() để xuất báo cáo tổng hợp 3 trang tính.
   * @returns {void}
   */
  static exportReportToExcel() {
    return ExcelHandler.exportContextReport();
  }

  // Xuất tình trạng Bảng Điều Phối Đơn Hàng Đa Kênh ra Excel (dành riêng cho tab Tiếp nhận / Gom đơn)
  /**
   * Xuất báo cáo chi tiết trạng thái điều phối đơn hàng đa kênh từ màn hình Tiếp nhận / Gom đơn.
   * @returns {void}
   */
  static exportOrdersStatusReport() {
    if (!ExcelHandler.guardExportPermission("ingest")) return null;
    const engine = window.omsEngine;
    if (!engine) return;
    const channelsCfg = window.CHANNELS_CONFIG || {};
    const appUI = window.AppUI || null;

    let filteredOrders = [];
    if (appUI && typeof appUI.getFilteredIngestOrders === "function") {
      const res = appUI.getFilteredIngestOrders();
      filteredOrders = Array.isArray(res && res.list) ? res.list : [];
    } else {
      const baseOrders =
        appUI && typeof appUI.getValidOrdersUpToNow === "function"
          ? appUI.getValidOrdersUpToNow()
          : Array.isArray(engine.orders)
          ? engine.orders
          : [];
      filteredOrders = [...baseOrders];
      if (appUI) {
        const sortMode = appUI.orderSortMode || "NEWEST_FIRST";
        filteredOrders.sort((a, b) =>
          sortMode === "OLDEST_FIRST"
            ? (Number(a.timestampMs) || 0) - (Number(b.timestampMs) || 0)
            : (Number(b.timestampMs) || 0) - (Number(a.timestampMs) || 0)
        );

        if (appUI.ordersQuickMode === "URGENT") {
          filteredOrders = filteredOrders.filter((o) => {
            const ps = o.platformStatus || (o.status === "CANCELLED" || o.status === "INVALID" ? "CANCELLED" : "CONFIRMED");
            return ps !== "CANCELLED" && o.status !== "CANCELLED" && o.status !== "INVALID" && (o.status === "BACKORDER" || ps === "UNCONFIRMED");
          });
        }
        if (appUI.currentChannelFilter && appUI.currentChannelFilter !== "ALL") {
          filteredOrders = filteredOrders.filter((o) => o.channel === appUI.currentChannelFilter);
        }
        if (appUI.currentStatusFilter && appUI.currentStatusFilter !== "ALL") {
          filteredOrders = filteredOrders.filter((o) => {
            const ps = o.platformStatus || (o.status === "CANCELLED" || o.status === "INVALID" ? "CANCELLED" : "CONFIRMED");
            return ps === appUI.currentStatusFilter || o.status === appUI.currentStatusFilter;
          });
        }
        if (appUI.searchQuery) {
          const q = String(appUI.searchQuery).trim().toLowerCase();
          if (q) {
            filteredOrders = filteredOrders.filter(
              (o) =>
                String(o.orderId || "").toLowerCase().includes(q) ||
                String(o.sku || "").toLowerCase().includes(q) ||
                String(o.customerName || "").toLowerCase().includes(q) ||
                String(o.productName || "").toLowerCase().includes(q)
            );
          }
        }
      }
    }

    const shipmentByOrderId = new Map();
    const clampedShipments =
      appUI && typeof appUI.getValidShipmentsUpToNow === "function"
        ? appUI.getValidShipmentsUpToNow(filteredOrders)
        : Array.isArray(engine.shipments)
        ? engine.shipments
        : [];
    clampedShipments.forEach((s) => {
      if (s && s.orderId) {
        shipmentByOrderId.set(String(s.orderId).trim(), s);
      }
    });

    const rows = filteredOrders.map((o) => {
      const channelName = (channelsCfg[o.channel] && channelsCfg[o.channel].shortName) || o.channel || "";
      let holdStatusText = "Đang kiểm tra";
      if (o.status === "ALLOCATED") holdStatusText = "Đã giữ hàng";
      else if (o.status === "BACKORDER") holdStatusText = "Thiếu hàng (Cần nhập thêm)";
      else if (o.status === "PENDING") holdStatusText = "Chờ xác nhận";
      else if (o.status === "CANCELLED") holdStatusText = "Đã hủy đơn";
      else if (o.status === "INVALID") holdStatusText = "Đơn lỗi thông tin";

      const platformStatusText =
        o.platformStatus === "CONFIRMED"
          ? "Đã xác nhận"
          : o.platformStatus === "UNCONFIRMED"
          ? "Chờ xác nhận"
          : "Đã hủy";

      const sourceText =
        String(o.sourceMethod || "").indexOf("NhanTuSanTMDT") === 0 || o.sourceMethod === "WEBHOOK_API"
          ? "Tiếp nhận trực tiếp"
          : "Tệp Excel";

      const isCod =
        (o.paymentMethod || "").toUpperCase().includes("COD") ||
        (o.paymentMethod || "").toLowerCase().includes("thu hộ");

      const matchedShipment = shipmentByOrderId.get(String(o.orderId || "").trim());
      const resolvedCarrier =
        appUI && typeof appUI.resolveOrderCarrier === "function"
          ? appUI.resolveOrderCarrier(o)
          : typeof engine.resolveOrderCarrier === "function"
          ? engine.resolveOrderCarrier(o)
          : o.carrier || "Chưa gán ĐVVC";
      const trackingCode = String(o.trackingCode || (matchedShipment && matchedShipment.trackingCode) || "").trim() || "Chưa cấp mã vận đơn";
      const shippingAddress = String(o.shippingAddress || o.customerAddress || "").trim();

      return {
        "Thứ tự ưu tiên": o.fifoRank ? `#${o.fifoRank}` : "-",
        "Mã đơn hàng": o.orderId,
        "Kênh bán": channelName,
        "Thời gian đặt": o.orderTime,
        "Hình thức nhận đơn": sourceText,
        "Sản phẩm": o.productName,
        "Mã sản phẩm": o.sku,
        "Số lượng": o.quantity,
        "Tình trạng giữ hàng": holdStatusText,
        "Trạng thái đơn": platformStatusText,
        "Đơn vị vận chuyển": resolvedCarrier,
        "Mã vận đơn": trackingCode,
        "Thanh toán": o.paymentMethod || "COD (Thanh toán khi nhận hàng)",
        "Tiền thu hộ COD (VND)": isCod ? (o.quantity || 0) * (o.unitPrice || 0) : 0,
        "Khách hàng": o.customerName || "",
        "Số điện thoại": o.customerPhone || "",
        "Địa chỉ nhận hàng": shippingAddress
      };
    });

    ExcelHandler.downloadDataset(
      rows,
      "Bao_Cao_Tinh_Trang_Dieu_Phoi_Don_Hang_Da_Kenh",
      "Bang_Dieu_Phoi_Don_Hang"
    );
  }

  // Xuất trọn bộ Đối chiếu 3 trang tính (Doi_Chieu_5_Kenh, Chi_Tiet_Don_Hang, Ton_Kho_Thoi_Trang) — khóa 100% <= Date.now()
  /**
   * Xuất báo cáo tổng hợp phân hệ Báo cáo gồm 3 trang tính (Tổng hợp Doanh thu, Chi tiết Đơn hàng, Đối soát Tồn kho & Lô FEFO) khóa mốc <= Date.now().
   * @returns {void}
   */
  static exportAllocatedReport() {
    const appUI = window.AppUI || null;
    const curTab = (appUI && appUI.currentMenuTab) || "reports";
    const guardMod = curTab === "inventory" || curTab === "revenue_analytics" || curTab === "reports" ? curTab : "reports";
    if (!ExcelHandler.guardExportPermission(guardMod)) return null;
    const engine = window.omsEngine;
    if (!engine && !appUI) {
      return {
        fileName: "Bao_Cao_Doi_Chieu_Tong_Hop_ODOMS.xlsx",
        sheetNames: ["Doi_Chieu_5_Kenh", "Chi_Tiet_Don_Hang", "Ton_Kho_Thoi_Trang"],
        sheets: { Doi_Chieu_5_Kenh: [], Chi_Tiet_Don_Hang: [], Ton_Kho_Thoi_Trang: [] }
      };
    }

    const activeTab = appUI && appUI.currentMenuTab;
    const nowDt = new Date(Date.now());
    const pad2 = (n) => String(n).padStart(2, "0");
    const todayVn = `${pad2(nowDt.getDate())}/${pad2(nowDt.getMonth() + 1)}/${nowDt.getFullYear()}`;

    let orders = [];
    let shipments = [];
    let effectiveInv = [];
    let periodLabel = `Tất cả thời gian (đến ${todayVn})`;
    let channelFilter = "ALL";

    if (activeTab === "reports" && appUI && typeof appUI.getReportsActiveFilterContext === "function") {
      const repCtx = appUI.getReportsActiveFilterContext();
      orders = ExcelHandler.clampOrdersUpToNow(repCtx.orders);
      shipments = Array.isArray(repCtx.shipments) ? repCtx.shipments : [];
      effectiveInv = Array.isArray(repCtx.inventory) ? repCtx.inventory : [];
      periodLabel = repCtx.periodLabel || periodLabel;
      channelFilter = repCtx.channelVal || "ALL";
    } else if (activeTab === "revenue_analytics" && appUI && typeof appUI.getRevenueActiveFilterContext === "function") {
      const revCtx = appUI.getRevenueActiveFilterContext();
      channelFilter = String(appUI.activePieChannel || "ALL").trim().toUpperCase() || "ALL";
      const periodOrders = ExcelHandler.clampOrdersUpToNow(revCtx.orders);
      orders =
        channelFilter === "ALL"
          ? periodOrders
          : periodOrders.filter((o) => String(o.channel || "").trim().toUpperCase() === channelFilter);
      shipments =
        typeof appUI.getValidShipmentsUpToNow === "function" ? appUI.getValidShipmentsUpToNow(orders) : [];
      if (channelFilter !== "ALL") {
        shipments = shipments.filter((s) => String((s && s.channel) || "").trim().toUpperCase() === channelFilter);
      }
      effectiveInv =
        typeof appUI.getEffectiveInventoryAtNow === "function"
          ? appUI.getEffectiveInventoryAtNow()
          : Array.isArray(engine && engine.inventory)
          ? engine.inventory
          : [];
      periodLabel = revCtx.periodLabel || periodLabel;
    } else {
      const baseOrders =
        appUI && typeof appUI.getValidOrdersUpToNow === "function"
          ? appUI.getValidOrdersUpToNow()
          : ExcelHandler.clampOrdersUpToNow(engine && engine.orders);
      orders = ExcelHandler.clampOrdersUpToNow(baseOrders);
      shipments =
        appUI && typeof appUI.getValidShipmentsUpToNow === "function" ? appUI.getValidShipmentsUpToNow(orders) : [];
      effectiveInv =
        appUI && typeof appUI.getEffectiveInventoryAtNow === "function"
          ? appUI.getEffectiveInventoryAtNow()
          : Array.isArray(engine && engine.inventory)
          ? engine.inventory
          : [];
    }

    const fmtPctVi = (v) =>
      appUI && typeof appUI.formatRevPercentVi === "function"
        ? appUI.formatRevPercentVi(v)
        : Number(v || 0).toFixed(1).replace(".", ",");

    const classifyOrder = (o) => {
      if (appUI && typeof appUI.classifyReportOrder === "function") {
        return appUI.classifyReportOrder(o);
      }
      const isCancelled = Boolean(o && (o.status === "CANCELLED" || o.status === "INVALID" || o.platformStatus === "CANCELLED"));
      const isAllocated = Boolean(o && !isCancelled && o.status === "ALLOCATED");
      const isWaiting = Boolean(o && !isCancelled && !isAllocated);
      const qty = Number(o && o.quantity) || 0;
      const revenue = isAllocated ? qty * (Number(o && o.unitPrice) || 0) : 0;
      return { isAllocated, isWaiting, isCancelled, qty, revenue };
    };

    // 1. Trang tính 1: Doi_Chieu_5_Kenh
    const allChannels = ["SHOPEE", "TIKTOK", "LAZADA", "FACEBOOK", "POS"];
    const activeChannels =
      channelFilter !== "ALL" && allChannels.includes(channelFilter) ? [channelFilter] : allChannels;

    let sumReceived = 0;
    let sumAllocated = 0;
    let sumWaiting = 0;
    let sumCancelled = 0;
    let sumAllocUnits = 0;
    let sumRevenue = 0;
    let sumShipments = 0;
    let sumDelivered = 0;
    let sumCod = 0;

    const channelSummaryRows = activeChannels.map((ch) => {
      const chOrders = orders.filter((o) => String(o.channel || "").trim().toUpperCase() === ch);
      let allocated = 0;
      let waiting = 0;
      let cancelled = 0;
      let allocUnits = 0;
      let revenue = 0;

      chOrders.forEach((o) => {
        const cls = classifyOrder(o);
        if (cls.isAllocated) {
          allocated += 1;
          allocUnits += cls.qty;
          revenue += cls.revenue;
        } else if (cls.isCancelled) {
          cancelled += 1;
        } else {
          waiting += 1;
        }
      });

      const received = chOrders.length;
      const holdRate = received > 0 ? (allocated / received) * 100 : 0;
      const chShips = shipments.filter((s) => String((s && s.channel) || "").trim().toUpperCase() === ch);
      const delivered = chShips.filter((s) => s && s.status === "DELIVERED").length;
      const codTotal = chShips.reduce((s, sh) => s + (Number(sh && sh.totalCod) || 0), 0);

      sumReceived += received;
      sumAllocated += allocated;
      sumWaiting += waiting;
      sumCancelled += cancelled;
      sumAllocUnits += allocUnits;
      sumRevenue += revenue;
      sumShipments += chShips.length;
      sumDelivered += delivered;
      sumCod += codTotal;

      return {
        "Kênh bán hàng": ExcelHandler.resolveChannelNameVi(ch),
        "Kỳ đối chiếu": periodLabel,
        "Đơn tiếp nhận": received,
        "Đã giữ hàng": allocated,
        "Thiếu tồn / Chờ": waiting,
        "Đã hủy": cancelled,
        "Sản phẩm đã giữ": allocUnits,
        "Giá trị đơn đã giữ (VND)": revenue,
        "Tỷ lệ giữ hàng (%)": received > 0 ? `${fmtPctVi(holdRate)}%` : "0,0%",
        "Số vận đơn": chShips.length,
        "Đã giao thành công": delivered,
        "Tổng thu hộ (VND)": codTotal
      };
    });

    const totalHoldRate = sumReceived > 0 ? (sumAllocated / sumReceived) * 100 : 0;
    channelSummaryRows.push({
      "Kênh bán hàng": "TỔNG CỘNG",
      "Kỳ đối chiếu": periodLabel,
      "Đơn tiếp nhận": sumReceived,
      "Đã giữ hàng": sumAllocated,
      "Thiếu tồn / Chờ": sumWaiting,
      "Đã hủy": sumCancelled,
      "Sản phẩm đã giữ": sumAllocUnits,
      "Giá trị đơn đã giữ (VND)": sumRevenue,
      "Tỷ lệ giữ hàng (%)": sumReceived > 0 ? `${fmtPctVi(totalHoldRate)}%` : "0,0%",
      "Số vận đơn": sumShipments,
      "Đã giao thành công": sumDelivered,
      "Tổng thu hộ (VND)": sumCod
    });

    // 2. Trang tính 2: Chi_Tiet_Don_Hang (100% đã khóa <= Date.now())
    const shipmentByOrder = new Map();
    shipments.forEach((s) => {
      if (s && s.orderId) shipmentByOrder.set(String(s.orderId).trim(), s);
    });

    const orderReportRows = orders.map((o) => {
      const matchedSh = shipmentByOrder.get(String(o.orderId || "").trim()) || null;
      const carrier =
        appUI && typeof appUI.resolveOrderCarrier === "function"
          ? appUI.resolveOrderCarrier(o)
          : engine && typeof engine.resolveOrderCarrier === "function"
          ? engine.resolveOrderCarrier(o)
          : o.carrier || "Chưa gán ĐVVC";
      const cls = classifyOrder(o);
      const holdStatusText = cls.isAllocated
        ? "Đã giữ hàng"
        : cls.isCancelled
        ? "Đã hủy"
        : o.status === "BACKORDER"
        ? "Thiếu tồn kho"
        : "Chờ xác nhận";
      const platformStatusText =
        o.platformStatus === "CONFIRMED"
          ? "Đã xác nhận"
          : o.platformStatus === "UNCONFIRMED"
          ? "Chờ xác nhận"
          : "Đã hủy";
      const sourceText =
        String(o.sourceMethod || "").indexOf("NhanTuSanTMDT") === 0 || o.sourceMethod === "WEBHOOK_API"
          ? "Tiếp nhận trực tiếp"
          : "Nhập từ tệp Excel";
      const qty = Number(o.quantity) || 0;
      const unitPrice = Number(o.unitPrice) || 0;
      const totalAmount = qty * unitPrice;
      const pmRaw = String(o.paymentMethod || "Thanh toán khi nhận hàng").trim();
      const isCod =
        pmRaw.toUpperCase().includes("COD") ||
        pmRaw.toLowerCase().includes("thu hộ") ||
        pmRaw.toLowerCase().includes("khi nhận hàng");

      return {
        "Thứ tự ưu tiên": o.fifoRank ? `Ưu tiên #${o.fifoRank}` : "—",
        "Mã đơn hàng": o.orderId || "",
        "Kênh bán hàng": ExcelHandler.resolveChannelNameVi(o.channel),
        "Thời gian đặt hàng": o.orderTime || "",
        "Hình thức tiếp nhận": sourceText,
        "Mã sản phẩm": o.sku || "",
        "Tên sản phẩm": o.productName || "",
        "Số lượng": qty,
        "Đơn giá (VND)": unitPrice,
        "Thành tiền (VND)": totalAmount,
        "Tình trạng giữ hàng": holdStatusText,
        "Trạng thái đơn": platformStatusText,
        "Đơn vị vận chuyển": carrier,
        "Mã vận đơn": String(o.trackingCode || (matchedSh && matchedSh.trackingCode) || "").trim() || "Chưa cấp mã vận đơn",
        "Phương thức thanh toán": pmRaw,
        "Tiền thu hộ (VND)": isCod ? totalAmount : 0,
        "Khách hàng": o.customerName || "",
        "Số điện thoại": o.customerPhone || "",
        "Địa chỉ giao hàng": String(o.shippingAddress || o.customerAddress || "").trim()
      };
    });

    // 3. Trang tính 3: Ton_Kho_Thoi_Trang (100% tồn kho hiệu dụng <= Date.now())
    const inventoryReportRows = effectiveInv.map((inv) => {
      const phys = Math.max(0, Number(inv.effectivePhysicalStock ?? inv.physicalStock) || 0);
      const resv = Math.max(0, Number(inv.effectiveReservedStock ?? inv.reservedStock) || 0);
      const avail =
        appUI && typeof appUI.getSkuAvailableStock === "function"
          ? appUI.getSkuAvailableStock(inv)
          : Math.max(0, phys - resv);
      const unitPrice = Number(inv.unitPrice ?? inv.price ?? 0) || 0;
      const chMap = inv.effectiveChannelReserved || inv.channelReserved || {};
      const statusText = avail === 0 ? "Hết hàng" : avail <= 10 ? "Sắp hết" : "Ổn định";

      return {
        "Mã sản phẩm": inv.sku || "",
        "Tên sản phẩm": inv.name || "",
        "Danh mục": inv.category || "Thời trang",
        "Đơn vị tính": inv.unit || "Cái",
        "Số lô": Array.isArray(inv.batches) ? inv.batches.length : 0,
        "Tổng tồn kho": phys,
        "Đang giữ đơn": resv,
        "Có thể bán": avail,
        "Đơn giá (VND)": unitPrice,
        "Giá trị tồn kho (VND)": phys * unitPrice,
        "Tình trạng": statusText,
        "Giữ cho Shopee": Number(chMap.SHOPEE) || 0,
        "Giữ cho TikTok Shop": Number(chMap.TIKTOK) || 0,
        "Giữ cho Lazada": Number(chMap.LAZADA) || 0,
        "Giữ cho Facebook": Number(chMap.FACEBOOK) || 0,
        "Giữ cho Cửa hàng POS": Number(chMap.POS) || 0
      };
    });

    const baseFileName = "Bao_Cao_Doi_Chieu_Tong_Hop_ODOMS";
    const sheetNames = ["Doi_Chieu_5_Kenh", "Chi_Tiet_Don_Hang", "Ton_Kho_Thoi_Trang"];

    if (typeof XLSX !== "undefined" && XLSX && XLSX.utils && typeof XLSX.writeFile === "function") {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(channelSummaryRows), sheetNames[0]);
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(orderReportRows), sheetNames[1]);
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(inventoryReportRows), sheetNames[2]);
      XLSX.writeFile(wb, `${baseFileName}.xlsx`);
    } else if (typeof Blob !== "undefined" && typeof document !== "undefined" && document.body) {
      const blob = ExcelHandler.createStyledWorkbookBlob([
        { name: sheetNames[0], xml: ExcelHandler.buildPlainReportSheetXml(channelSummaryRows) },
        { name: sheetNames[1], xml: ExcelHandler.buildPlainReportSheetXml(orderReportRows) },
        { name: sheetNames[2], xml: ExcelHandler.buildPlainReportSheetXml(inventoryReportRows) }
      ]);
      ExcelHandler.triggerBlobDownload(blob, `${baseFileName}.xlsx`);
    }

    return {
      fileName: `${baseFileName}.xlsx`,
      periodLabel,
      channelFilter,
      sheetNames,
      sheets: {
        Doi_Chieu_5_Kenh: channelSummaryRows,
        Chi_Tiet_Don_Hang: orderReportRows,
        Ton_Kho_Thoi_Trang: inventoryReportRows
      }
    };
  }

  // Hỗ trợ gọi qua instance (nếu khởi tạo bằng từ khóa new ExcelHandler())
  /**
   * Đọc tệp đơn hàng Excel/CSV tải lên từ người dùng (giao diện chuẩn theo đặc tả OOP, chuyển tiếp sang parseUploadedFile).
   * @param {*} file - Tham số đầu vào `file`.
   * @param {*} callback - Tham số đầu vào `callback`.
   * @returns {void}
   */
  parseWorkbook(file, callback) {
    return ExcelHandler.parseWorkbook(file, callback);
  }

  /**
   * Phương thức tĩnh chuẩn theo biểu đồ lớp OOP, gọi exportAllocatedReport() để xuất báo cáo tổng hợp 3 trang tính.
   * @returns {void}
   */
  exportReportToExcel() {
    return ExcelHandler.exportReportToExcel();
  }
}

window.ExcelHandler = ExcelHandler;
window.excelHandler = new ExcelHandler();
