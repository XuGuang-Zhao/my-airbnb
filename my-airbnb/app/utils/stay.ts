export function dateLabel(value: string) {
  return value.slice(0, 10);
}

export function todayLabel() {
  return new Date().toISOString().slice(0, 10);
}
