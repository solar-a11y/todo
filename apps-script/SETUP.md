# 구글 시트 연동 설정 방법

## 1. 스프레드시트 준비
1. https://sheets.new 에서 새 스프레드시트를 만듭니다 (이름 예: `Todo 데이터`).
2. 시트/헤더는 스크립트가 첫 실행 때 자동으로 만들어 주므로 따로 만들 필요 없습니다.

## 2. Apps Script 붙이기
1. 스프레드시트 메뉴에서 **확장 프로그램 > Apps Script**를 엽니다.
2. 기본으로 있는 `Code.gs` 내용을 전부 지우고, 이 폴더의 `Code.gs` 내용을 붙여넣습니다.
3. 저장(Ctrl+S)합니다.

## 3. 웹 앱으로 배포 (모든 사이트에서 호출 가능하게)
1. 우측 상단 **배포 > 새 배포**를 클릭합니다.
2. 톱니바퀴에서 유형을 **웹 앱**으로 선택합니다.
3. 다음과 같이 설정합니다:
   - **다음 사용자 인증 정보로 실행**: `나` (본인 계정)
   - **액세스 권한이 있는 사용자**: `모든 사용자` ← 이 설정이 있어야 어떤 사이트에서든 API 호출 가능
4. **배포**를 누르고 권한 승인 창이 뜨면 허용합니다.
   (경고 화면이 나오면 "고급 > 안전하지 않은 페이지로 이동"을 눌러 진행 — 본인이 만든 스크립트라 안전합니다.)
5. 발급된 **웹 앱 URL**(`https://script.google.com/macros/s/.../exec`)을 복사합니다.

## 4. 앱에 URL 연결
`src/utils/sheetApi.js` 파일을 열어 복사한 URL을 붙여넣습니다:

```js
export const SHEET_API_URL = 'https://script.google.com/macros/s/여기에_붙여넣기/exec'
```

앱을 새로고침하면 자동으로 시트와 동기화됩니다.

## 참고
- **코드를 수정한 경우**: 배포 > 배포 관리 > 연필 아이콘 > 버전 "새 버전"으로 다시 배포해야 반영됩니다.
- **보안**: URL을 아는 사람은 누구나 데이터를 읽고 쓸 수 있습니다. 민감한 내용은 저장하지 마세요.
- **동기화 방식**: 앱 시작 시 시트 데이터를 불러와 로컬과 병합(더 최근에 수정된 쪽 우선)하고, 이후 변경이 있을 때마다 자동으로 시트에 저장합니다.

## API 스펙 (JSONP — 모든 사이트에서 호출 가능)

모든 요청은 GET이며, `callback` 파라미터를 주면 `callback({...});` 형태의
자바스크립트로 응답합니다. `<script>` 태그로 불러오면 되므로 CORS 제약이 없습니다.
`callback`을 생략하면 일반 JSON으로 응답합니다.

전체 조회:
```
GET {웹 앱 URL}?action=list&callback=myCb
→ myCb({ "ok": true, "todos": [{ "id", "text", "status", "deadline", "createdAt", "completedAt", "cancelledAt", "updatedAt" }, ...] });
```

전체 저장 (기존 데이터를 통째로 교체):
```
GET {웹 앱 URL}?action=saveAll&todos={URL인코딩된 JSON 배열}&callback=myCb
→ myCb({ "ok": true, "saved": 5 });
```

다른 사이트에서 쓸 때의 최소 예제:
```html
<script>
  function myCb(data) { console.log(data.todos) }
</script>
<script src="{웹 앱 URL}?action=list&callback=myCb"></script>
```

참고:
- JSONP는 GET만 가능하므로 저장 데이터도 쿼리 파라미터로 전달합니다.
  브라우저 URL 길이 한도(약 8KB) 때문에 할 일이 수백 개 규모로 커지면
  POST 방식(`Content-Type: text/plain`으로 `{ action, todos }` 전송)을 사용하세요 — doPost도 함께 지원합니다.
- 콜백 이름은 영문/숫자/`_$.`만 허용됩니다 (스크립트 주입 방지).
