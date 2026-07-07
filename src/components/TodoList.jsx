import TodoItem from './TodoItem.jsx'

export default function TodoList({
  todos,
  now,
  onComplete,
  onCancel,
  onDelete,
  onEdit,
}) {
  if (todos.length === 0) {
    return <p className="empty">할 일이 없습니다.</p>
  }

  return (
    <ul className="todo-list">
      {todos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          now={now}
          onComplete={onComplete}
          onCancel={onCancel}
          onDelete={onDelete}
          onEdit={onEdit}
        />
      ))}
    </ul>
  )
}
