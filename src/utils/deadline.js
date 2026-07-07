const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

// 데드라인까지 남은 시간을 규칙에 따라 표기:
// 지남 → "기한 지남", 24시간 이내 → 시간·분 단위, 5일 이내 → N일, 그 이상 → 날짜
export function formatDeadline(deadline, now) {
  const diff = new Date(deadline).getTime() - now

  if (diff <= 0) {
    return { text: '기한 지남', urgency: 'overdue' }
  }

  if (diff < DAY) {
    const totalMinutes = Math.floor(diff / MINUTE)
    const hours = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60
    const text =
      hours > 0 ? `${hours}시간 ${minutes}분 남음` : `${minutes}분 남음`
    return { text, urgency: 'urgent' }
  }

  const days = Math.ceil(diff / DAY)
  if (days <= 5) {
    return { text: `${days}일 남음`, urgency: 'soon' }
  }

  const d = new Date(deadline)
  return {
    text: `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. 까지`,
    urgency: 'normal',
  }
}

export function formatDateTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. ${hh}:${mm}`
}

// 마감이 3시간 이내(지난 것 포함)로 다가온 진행 중 항목
export function isImminent(todo, now) {
  return (
    todo.status === 'active' &&
    todo.deadline &&
    new Date(todo.deadline).getTime() - now < 3 * HOUR
  )
}
