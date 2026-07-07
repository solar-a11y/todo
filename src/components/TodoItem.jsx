import { useState } from 'react'
import { formatDeadline, formatDateTime } from '../utils/deadline.js'

export default function TodoItem({
  todo,
  now,
  onComplete,
  onCancel,
  onDelete,
  onEdit,
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(todo.text)

  function handleEditSubmit(e) {
    e.preventDefault()
    onEdit(todo.id, draft)
    setIsEditing(false)
  }

  if (isEditing) {
    return (
      <li className="todo-item">
        <form className="todo-edit-form" onSubmit={handleEditSubmit}>
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            autoFocus
            onBlur={handleEditSubmit}
          />
        </form>
      </li>
    )
  }

  if (todo.status !== 'active') {
    const isCompleted = todo.status === 'completed'
    return (
      <li className={`todo-item ${todo.status}`}>
        <span className={`status-badge ${todo.status}`}>
          {isCompleted ? '완료' : '취소'}
        </span>
        <div className="todo-body">
          <span className="todo-text">{todo.text}</span>
          <span className="status-time">
            {isCompleted ? '완료' : '취소'} 시각:{' '}
            {formatDateTime(isCompleted ? todo.completedAt : todo.cancelledAt) ||
              '기록 없음'}
          </span>
        </div>
        <button
          type="button"
          className="delete-btn"
          onClick={() => onDelete(todo.id)}
        >
          삭제
        </button>
      </li>
    )
  }

  const deadlineInfo = todo.deadline ? formatDeadline(todo.deadline, now) : null

  return (
    <li className="todo-item">
      <div className="todo-body">
        <span className="todo-text" onDoubleClick={() => setIsEditing(true)}>
          {todo.text}
        </span>
        {deadlineInfo && (
          <span className={`deadline-badge ${deadlineInfo.urgency}`}>
            {deadlineInfo.text}
          </span>
        )}
      </div>
      <button
        type="button"
        className="complete-btn"
        onClick={() => onComplete(todo.id)}
      >
        완료
      </button>
      <button
        type="button"
        className="cancel-btn"
        onClick={() => onCancel(todo.id)}
      >
        취소
      </button>
      <button
        type="button"
        className="edit-btn"
        onClick={() => setIsEditing(true)}
      >
        수정
      </button>
      <button
        type="button"
        className="delete-btn"
        onClick={() => onDelete(todo.id)}
      >
        삭제
      </button>
    </li>
  )
}
