export const formatDate = (date, format = 'default') => {
  const d = new Date(date)
  
  const formats = {
    default: d.toLocaleString('id-ID'),
    short: d.toLocaleDateString('id-ID'),
    time: d.toLocaleTimeString('id-ID'),
    relative: getRelativeTime(d),
  }
  
  return formats[format] || formats.default
}

const getRelativeTime = (date) => {
  const now = new Date()
  const diff = Math.floor((now - date) / 1000)
  
  if (diff < 60) return `${diff} detik yang lalu`
  if (diff < 3600) return `${Math.floor(diff / 60)} menit yang lalu`
  if (diff < 86400) return `${Math.floor(diff / 3600)} jam yang lalu`
  if (diff < 604800) return `${Math.floor(diff / 86400)} hari yang lalu`
  
  return date.toLocaleDateString('id-ID')
}

export const isOlderThan = (date, minutes) => {
  const now = new Date()
  const diff = (now - new Date(date)) / 60000
  return diff > minutes
}
