import { useEffect, useRef, useState } from 'react'
import TodoInput from './components/TodoInput.jsx'
import TodoList from './components/TodoList.jsx'
import NotificationPopup from './components/NotificationPopup.jsx'
import { isImminent } from './utils/deadline.js'
import {
  isSheetSyncEnabled,
  fetchTodosFromSheet,
  saveTodosToSheet,
  mergeTodos,
} from './utils/sheetApi.js'

const STORAGE_KEY = 'todo-app.todos'

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    // 이전 버전 데이터를 현재 모델(status + 타임스탬프)로 마이그레이션
    return JSON.parse(raw).map((todo) => ({
      id: todo.id,
      text: todo.text,
      status: todo.status ?? (todo.completed ? 'completed' : 'active'),
      deadline: todo.deadline ?? null,
      createdAt: todo.createdAt ?? null,
      completedAt: todo.completedAt ?? null,
      cancelledAt: todo.cancelledAt ?? null,
      updatedAt: todo.updatedAt ?? null,
    }))
  } catch {
    return []
  }
}

const SYNC_LABEL = {
  loading: '시트에서 불러오는 중…',
  saving: '시트에 저장 중…',
  synced: '구글 시트와 동기화됨',
  error: '시트 동기화 오류 — 로컬에만 저장됩니다',
}

export default function App() {
  const [todos, setTodos] = useState(loadTodos)
  const [now, setNow] = useState(() => Date.now())
  const [dismissedIds, setDismissedIds] = useState([])
  const [syncStatus, setSyncStatus] = useState(
    isSheetSyncEnabled() ? 'loading' : 'off',
  )
  const initialSyncDone = useRef(false)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
  }, [todos])

  // 시작 시 시트 데이터를 불러와 로컬과 병합
  useEffect(() => {
    if (!isSheetSyncEnabled()) return
    fetchTodosFromSheet()
      .then((remote) => {
        setTodos((local) => mergeTodos(local, remote))
        initialSyncDone.current = true
        setSyncStatus('synced')
      })
      .catch(() => setSyncStatus('error'))
  }, [])

  // 변경이 멈추고 800ms 후 시트에 자동 저장 (최초 병합 전에는 저장하지 않음)
  useEffect(() => {
    if (!isSheetSyncEnabled() || !initialSyncDone.current) return
    setSyncStatus('saving')
    const timer = setTimeout(() => {
      saveTodosToSheet(todos)
        .then(() => setSyncStatus('synced'))
        .catch(() => setSyncStatus('error'))
    }, 800)
    return () => clearTimeout(timer)
  }, [todos])

  // 분 단위 남은 시간 표기가 갱신되도록 30초마다 현재 시각을 갱신
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30 * 1000)
    return () => clearInterval(timer)
  }, [])

  function addTodo(text, deadline) {
    const trimmed = text.trim()
    if (!trimmed) return
    const nowIso = new Date().toISOString()
    setTodos((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        text: trimmed,
        status: 'active',
        deadline: deadline || null,
        createdAt: nowIso,
        completedAt: null,
        cancelledAt: null,
        updatedAt: nowIso,
      },
    ])
  }

  function completeTodo(id) {
    const nowIso = new Date().toISOString()
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id
          ? { ...todo, status: 'completed', completedAt: nowIso, updatedAt: nowIso }
          : todo,
      ),
    )
  }

  function cancelTodo(id) {
    const nowIso = new Date().toISOString()
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id
          ? { ...todo, status: 'cancelled', cancelledAt: nowIso, updatedAt: nowIso }
          : todo,
      ),
    )
  }

  function deleteTodo(id) {
    setTodos((prev) => prev.filter((todo) => todo.id !== id))
  }

  function editTodo(id, text) {
    const trimmed = text.trim()
    if (!trimmed) return
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id
          ? { ...todo, text: trimmed, updatedAt: new Date().toISOString() }
          : todo,
      ),
    )
  }

  const active = todos.filter((todo) => todo.status === 'active').length
  const imminent = todos.filter(
    (todo) => isImminent(todo, now) && !dismissedIds.includes(todo.id),
  )

  return (
    <div className="app">
      <h1>Todo</h1>
      {syncStatus !== 'off' && (
        <p className={`sync-status ${syncStatus}`}>{SYNC_LABEL[syncStatus]}</p>
      )}
      <TodoInput onAdd={addTodo} />
      <TodoList
        todos={todos}
        now={now}
        onComplete={completeTodo}
        onCancel={cancelTodo}
        onDelete={deleteTodo}
        onEdit={editTodo}
      />
      {todos.length > 0 && (
        <p className="summary">진행 중 {active}개 / 총 {todos.length}개</p>
      )}
      {imminent.length > 0 && (
        <NotificationPopup
          todos={imminent}
          now={now}
          onDismiss={() =>
            setDismissedIds((prev) => [...prev, ...imminent.map((t) => t.id)])
          }
        />
      )}
    </div>
  )
}
