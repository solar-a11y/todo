// Apps Script 웹 앱 배포 후 발급받은 URL을 여기에 붙여넣으세요.
// 비워두면 시트 동기화 없이 localStorage만 사용합니다.
// 설정 방법: apps-script/SETUP.md 참고
export const SHEET_API_URL = ''

const JSONP_TIMEOUT_MS = 15 * 1000

export function isSheetSyncEnabled() {
  return SHEET_API_URL.length > 0
}

// JSONP 호출: <script> 태그를 주입해 CORS 제약 없이 Apps Script를 호출한다.
// 서버가 callback(<JSON>) 형태의 자바스크립트로 응답하면 전역 콜백이 받아서 resolve.
let jsonpCounter = 0
function jsonpRequest(params) {
  return new Promise((resolve, reject) => {
    const callbackName = `__todoSheetJsonp_${Date.now()}_${jsonpCounter++}`
    const script = document.createElement('script')

    const timer = setTimeout(() => {
      cleanup()
      reject(new Error('JSONP 요청 시간 초과'))
    }, JSONP_TIMEOUT_MS)

    function cleanup() {
      clearTimeout(timer)
      delete window[callbackName]
      script.remove()
    }

    window[callbackName] = (data) => {
      cleanup()
      resolve(data)
    }
    script.onerror = () => {
      cleanup()
      reject(new Error('JSONP 요청 실패 (URL 또는 배포 설정 확인)'))
    }

    const query = new URLSearchParams({ ...params, callback: callbackName })
    script.src = `${SHEET_API_URL}?${query.toString()}`
    document.body.appendChild(script)
  })
}

export async function fetchTodosFromSheet() {
  const data = await jsonpRequest({ action: 'list' })
  if (!data.ok) throw new Error(data.error || '시트 읽기 실패')
  return data.todos
}

export async function saveTodosToSheet(todos) {
  // JSONP는 GET만 가능하므로 저장 데이터도 쿼리 파라미터로 전달
  const data = await jsonpRequest({
    action: 'saveAll',
    todos: JSON.stringify(todos),
  })
  if (!data.ok) throw new Error(data.error || '시트 저장 실패')
  return data
}

// 로컬과 시트 데이터를 id 기준으로 병합. 같은 id면 updatedAt이 더 최근인 쪽을 사용
export function mergeTodos(local, remote) {
  const map = new Map()
  for (const todo of remote) map.set(todo.id, todo)
  for (const todo of local) {
    const other = map.get(todo.id)
    if (!other || (todo.updatedAt || '') >= (other.updatedAt || '')) {
      map.set(todo.id, todo)
    }
  }
  return [...map.values()]
}
