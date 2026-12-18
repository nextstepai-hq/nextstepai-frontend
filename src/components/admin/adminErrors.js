/** Message from a Laravel error response, including the first validation error if present. */
export const apiErrorMessage = (error, fallback) => {
  const data = error?.response?.data
  const firstFieldError = data?.errors && Object.values(data.errors).flat()[0]
  if (firstFieldError && data?.message && !data.message.includes(firstFieldError)) return firstFieldError
  return data?.message || firstFieldError || error?.message || fallback
}

export const formatDate = (value, withTime = false) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return withTime
    ? date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : date.toLocaleDateString(undefined, { dateStyle: 'medium' })
}

export const recordId = (item) => item?._id || item?.id
