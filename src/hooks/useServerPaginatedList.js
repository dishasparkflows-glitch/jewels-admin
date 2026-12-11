import { useState, useEffect, useRef, useCallback } from 'react';
import toast from 'react-hot-toast';
import { useAdminPageSize } from '../utils/adminPagination';
import useDebounce from './useDebounce';

/**
 * Manages server-side paginated lists with search debouncing, status filter,
 * stats counters, row-size persistence, and stale-response cancellation.
 */
export default function useServerPaginatedList({
  fetcher,
  extraParams = null,
  errorMessage = 'Failed to load items',
  debounceMs = 300,
}) {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useAdminPageSize();
  const [serverTotal, setServerTotal] = useState(0);

  const debouncedSearch = useDebounce(search, debounceMs);
  const extraKey = extraParams ? JSON.stringify(extraParams) : '';
  const fetchSeqRef = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const fetchItems = useCallback(
    async (
      page = currentPage,
      limit = pageSize,
      searchTerm = debouncedSearch,
      status = statusFilter
    ) => {
      const seq = ++fetchSeqRef.current;
      try {
        setLoading(true);
        const parsedExtra = extraKey ? JSON.parse(extraKey) : {};
        const params = { ...parsedExtra, page, limit };
        const trimmedSearch = String(searchTerm || '').trim();
        if (trimmedSearch) params.search = trimmedSearch;
        if (status) params.status = status;

        const res = await fetcherRef.current(params);
        if (fetchSeqRef.current !== seq) return;

        const data = Array.isArray(res.data?.data) ? res.data.data : [];
        const totalDocs = Number(
          res.data?.pagination?.totalDocs ??
            res.data?.pagination?.totalItems ??
            data.length
        );
        const maxPage = Math.max(1, Math.ceil(totalDocs / limit));
        if (page > maxPage) {
          setCurrentPage(maxPage);
          return;
        }

        setItems(data);
        setServerTotal(totalDocs);
        const activeCount = data.filter((item) => item.status === 'active').length;
        setStats(
          res.data?.stats || {
            total: totalDocs,
            active: activeCount,
            inactive: Math.max(0, totalDocs - activeCount),
          }
        );
      } catch (err) {
        if (fetchSeqRef.current !== seq) return;
        toast.error(err.response?.data?.message || errorMessage);
      } finally {
        if (fetchSeqRef.current === seq) {
          setLoading(false);
        }
      }
    },
    [currentPage, pageSize, debouncedSearch, statusFilter, extraKey, errorMessage]
  );

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleSearchChange = useCallback((val) => {
    setSearch(val);
    setCurrentPage(1);
  }, []);

  const handleStatusChange = useCallback((nextStatus) => {
    setStatusFilter(nextStatus);
    setCurrentPage(1);
  }, []);

  const handlePageSizeChange = useCallback(
    (newSize) => {
      setPageSize(newSize);
      setCurrentPage(1);
    },
    [setPageSize]
  );

  const totalItems = serverTotal;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  return {
    items,
    setItems,
    stats,
    loading,
    search,
    statusFilter,
    currentPage,
    pageSize,
    totalItems,
    totalPages,
    setCurrentPage,
    handleSearchChange,
    handleStatusChange,
    handlePageSizeChange,
    fetchItems,
  };
}
