const BOARD = "prompt-lab";
const TAB = "responses";
const HEADERS = ["id", "created_at", "board", "alias", "text"];
const MAX_ENTRIES = 1000;
const VISIBLE_ENTRIES = 25;

// Run once from the editor after setting SHEET_ID.
function initializeBoard() {
  const book = spreadsheet_();
  const sheet = book.getSheetByName(TAB) || book.insertSheet(TAB);
  if (!sheet.getLastRow()) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight("bold");
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(4, 130);
    sheet.setColumnWidth(5, 420);
  }
  return sheet.getName();
}

function doGet(event) {
  const params = event && event.parameter || {};
  if (params.action !== "list" || params.board !== BOARD) return json_({ok: false, error: "응답 보드를 확인해 주세요."});

  try {
    const sheet = sheet_();
    const total = Math.max(0, sheet.getLastRow() - 1);
    const limit = Math.min(total, VISIBLE_ENTRIES);
    const rows = limit ? sheet.getRange(total - limit + 2, 1, limit, HEADERS.length).getDisplayValues() : [];
    const entries = rows.reverse().map(row => ({id: row[0], time: row[1], alias: row[3], text: row[4]}));
    return json_({ok: true, total, entries});
  } catch (error) {
    console.error(error);
    return json_({ok: false, error: "응답을 불러오지 못했습니다."});
  }
}

function doPost(event) {
  const body = event && event.postData && event.postData.contents;
  if (typeof body !== "string" || body.length > 4096) return json_({ok: false, error: "답변을 확인해 주세요."});

  let input;
  try {
    input = JSON.parse(body);
  } catch (_) {
    return json_({ok: false, error: "답변을 확인해 주세요."});
  }

  if (!input || typeof input !== "object" || input.board !== BOARD ||
    typeof input.id !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(input.id)) {
    return json_({ok: false, error: "요청을 확인해 주세요."});
  }

  const alias = typeof input.alias === "string" ? input.alias.trim() : "";
  const text = typeof input.text === "string" ? input.text.trim() : "";
  if (alias.length > 24 || !text || text.length > 320) {
    return json_({ok: false, error: "별칭은 24자, 답변은 320자까지 입력할 수 있습니다."});
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(4000)) return json_({ok: false, error: "잠시 후 다시 보내 주세요."});
  try {
    const sheet = sheet_();
    const count = sheet.getLastRow() - 1;
    if (count > 0 && sheet.getRange(2, 1, count, 1).createTextFinder(input.id).matchEntireCell(true).findNext()) {
      return json_({ok: true});
    }
    if (count >= MAX_ENTRIES) return json_({ok: false, error: "이번 실습의 응답 접수가 마감됐습니다."});

    sheet.appendRow([input.id, new Date().toISOString(), BOARD, plainText_(alias), plainText_(text)]);
    SpreadsheetApp.flush();
    return json_({ok: true});
  } catch (error) {
    console.error(error);
    return json_({ok: false, error: "저장을 확인하지 못했습니다. 다시 시도해 주세요."});
  } finally {
    lock.releaseLock();
  }
}

function plainText_(text) {
  return text ? "'" + text : "";
}

function spreadsheet_() {
  const id = PropertiesService.getScriptProperties().getProperty("SHEET_ID");
  if (!id) throw new Error("Set SHEET_ID in script properties.");
  return SpreadsheetApp.openById(id);
}

function sheet_() {
  const sheet = spreadsheet_().getSheetByName(TAB);
  if (!sheet || !sheet.getLastRow()) throw new Error("Run initializeBoard first.");
  return sheet;
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
