import { formatDeadline, formatDateTime } from '../utils/deadline.js'

const MAIL_TO = 'solar@kookmin.ac.kr'

export default function NotificationPopup({ todos, now, onDismiss }) {
  function sendMail() {
    const subject = encodeURIComponent('[Todo 알림] 마감 임박 할 일')
    const body = encodeURIComponent(
      todos
        .map(
          (todo) =>
            `- ${todo.text}: ${formatDeadline(todo.deadline, now).text} (마감: ${formatDateTime(todo.deadline)})`,
        )
        .join('\n'),
    )
    window.location.href = `mailto:${MAIL_TO}?subject=${subject}&body=${body}`
  }

  return (
    <div className="popup-overlay" onClick={onDismiss}>
      <div className="popup" onClick={(e) => e.stopPropagation()}>
        <h2>⏰ 마감 임박 알림</h2>
        <ul className="popup-list">
          {todos.map((todo) => (
            <li key={todo.id}>
              <strong>{todo.text}</strong>
              <span className="popup-deadline">
                {formatDeadline(todo.deadline, now).text} · 마감{' '}
                {formatDateTime(todo.deadline)}
              </span>
            </li>
          ))}
        </ul>
        <div className="popup-actions">
          <button type="button" className="mail-btn" onClick={sendMail}>
            메일로 보내기
          </button>
          <button type="button" className="close-btn" onClick={onDismiss}>
            닫기
          </button>
        </div>
      </div>
    </div>
  )
}
