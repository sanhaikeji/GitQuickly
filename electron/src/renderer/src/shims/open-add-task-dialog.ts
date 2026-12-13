export function openAddTaskDialog(): Promise<void> {
  window.location.hash = '#/add'
  return Promise.resolve()
}