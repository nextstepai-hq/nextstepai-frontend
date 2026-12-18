import { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'

/**
 * Loads a paginated admin list ({ data, total, page, pages }).
 * Search is debounced; `extraParams` (e.g. status) reloads from page 1.
 */
const usePagedList = (fetcher, { label, extraParams = {}, perPage = 20 } = {}) => {
  const [rows, setRows] = useState([])
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const extraKey = JSON.stringify(extraParams)
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 350)
    return () => window.clearTimeout(id)
  }, [search])

  useEffect(() => { setPage(1) }, [extraKey])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = { per_page: perPage, page, ...JSON.parse(extraKey) }
      if (debouncedSearch) params.search = debouncedSearch
      const { data } = await fetcherRef.current(params)
      setRows(Array.isArray(data?.data) ? data.data : [])
      setTotal(data?.total || 0)
      setPages(data?.pages || 1)
    } catch (err) {
      const message = err.response?.data?.message || `Failed to load ${label || 'records'}`
      setError(message)
      setRows([])
      setTotal(0)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [page, debouncedSearch, extraKey, perPage, label])

  useEffect(() => { load() }, [load])

  return { rows, page, pages, total, search, setSearch, setPage, loading, error, reload: load }
}

export default usePagedList
