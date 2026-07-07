// Todo 앱 ↔ 구글 시트 연동용 Apps Script (JSONP 지원)
// 배포: 우측 상단 [배포] > [새 배포] > 유형 "웹 앱"
//   - 실행 계정: 나
//   - 액세스 권한: 모든 사용자
// 배포 후 발급되는 웹 앱 URL을 앱의 src/utils/sheetApi.js에 붙여넣으세요.
//
// API (모두 GET, callback 파라미터를 주면 JSONP로 응답):
//   ?action=list&callback=cb                     → cb({ok:true, todos:[...]})
//   ?action=saveAll&todos=<JSON문자열>&callback=cb → cb({ok:true, saved:N})

const SHEET_NAME = 'todos'
const HEADERS = [
  'id',
  'text',
  'status',
  'deadline',
  'created_at',
  'completed_at',
  'cancelled_at',
  'updated_at',
]

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet()
  let sheet = ss.getSheetByName(SHEET_NAME)
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME)
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
    sheet.setFrozenRows(1)
  }
  return sheet
}

// 시트가 ISO 문자열을 날짜 셀로 자동 변환해 버린 경우를 대비한 안전 변환
function cellToString_(value) {
  if (value === null || value === undefined || value === '') return null
  if (value instanceof Date) return value.toISOString()
  return String(value)
}

function readTodos_() {
  const sheet = getSheet_()
  const lastRow = sheet.getLastRow()
  const todos = []
  if (lastRow > 1) {
    const values = sheet
      .getRange(2, 1, lastRow - 1, HEADERS.length)
      .getValues()
    for (const row of values) {
      if (!row[0]) continue
      todos.push({
        id: String(row[0]),
        text: String(row[1]),
        status: String(row[2]),
        deadline: cellToString_(row[3]),
        createdAt: cellToString_(row[4]),
        completedAt: cellToString_(row[5]),
        cancelledAt: cellToString_(row[6]),
        updatedAt: cellToString_(row[7]),
      })
    }
  }
  return todos
}

function writeTodos_(todos) {
  const lock = LockService.getScriptLock()
  lock.waitLock(10 * 1000)
  try {
    const sheet = getSheet_()
    const lastRow = sheet.getLastRow()
    if (lastRow > 1) {
      sheet.getRange(2, 1, lastRow - 1, HEADERS.length).clearContent()
    }
    if (todos.length > 0) {
      const rows = todos.map(function (t) {
        return [
          t.id,
          t.text,
          t.status,
          t.deadline || '',
          t.createdAt || '',
          t.completedAt || '',
          t.cancelledAt || '',
          t.updatedAt || '',
        ]
      })
      const range = sheet.getRange(2, 1, rows.length, HEADERS.length)
      range.setNumberFormat('@') // 날짜 자동 변환 방지: 모든 셀을 일반 텍스트로
      range.setValues(rows)
    }
  } finally {
    lock.releaseLock()
  }
}

// callback 파라미터가 있으면 JSONP(JavaScript), 없으면 일반 JSON으로 응답
function output_(obj, callback) {
  const json = JSON.stringify(obj)
  // 콜백 이름은 안전한 문자만 허용 (스크립트 주입 방지)
  if (callback && /^[A-Za-z_$][A-Za-z0-9_$.]*$/.test(callback)) {
    return ContentService.createTextOutput(
      callback + '(' + json + ');',
    ).setMimeType(ContentService.MimeType.JAVASCRIPT)
  }
  return ContentService.createTextOutput(json).setMimeType(
    ContentService.MimeType.JSON,
  )
}

// GET: JSONP 진입점. action=list(기본) 조회, action=saveAll 저장
function doGet(e) {
  const params = (e && e.parameter) || {}
  let result
  try {
    const action = params.action || 'list'
    if (action === 'list') {
      result = { ok: true, todos: readTodos_() }
    } else if (action === 'saveAll') {
      const todos = JSON.parse(params.todos || '[]')
      writeTodos_(todos)
      result = { ok: true, saved: todos.length }
    } else {
      result = { ok: false, error: 'unknown action: ' + action }
    }
  } catch (err) {
    result = { ok: false, error: String(err) }
  }
  return output_(result, params.callback)
}

// POST도 함께 지원 (fetch로 호출하고 싶은 경우: Content-Type text/plain 사용)
function doPost(e) {
  let result
  try {
    const body = JSON.parse(e.postData.contents)
    if (body.action === 'saveAll') {
      const todos = body.todos || []
      writeTodos_(todos)
      result = { ok: true, saved: todos.length }
    } else {
      result = { ok: false, error: 'unknown action: ' + body.action }
    }
  } catch (err) {
    result = { ok: false, error: String(err) }
  }
  return output_(result, null)
}
