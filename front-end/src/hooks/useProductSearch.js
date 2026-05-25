// hooks/useProductSearch.js - FIXED for offset-based pagination
import { useInfiniteQuery } from '@tanstack/react-query';
import { useState, useCallback, useMemo, useEffect } from 'react';
import productService from '../services/ProductService';

/**
 * Custom debounce hook
 */
export const useDebounce = (value, delay = 500) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    console.log('🔄 [DEBOUNCE] Input value changed:', value);
    
    const handler = setTimeout(() => {
      console.log('✅ [DEBOUNCE] Setting debounced value:', value);
      setDebouncedValue(value);
    }, delay);

    return () => {
      console.log('⏹️ [DEBOUNCE] Clearing timeout');
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

/**
 * Hook tối ưu cho search với React Query cache + infinite scroll
 * FIXED: Sử dụng offset-based pagination thay vì page number
 */
export const useProductSearch = (options = {}) => {
  const { debounceDelay = 500, perPage = 20 } = options;

  // Local states
  const [searchText, setSearchText] = useState('');
  const [searchHistory, setSearchHistory] = useState([]);
  
  // Debounce search text
  const debouncedSearch = useDebounce(searchText, debounceDelay);

  // Log khi debouncedSearch thay đổi
  useEffect(() => {
    console.log('🔍 [SEARCH] Debounced search changed:', debouncedSearch);
    console.log('🔍 [SEARCH] Search length:', debouncedSearch.trim().length);
    console.log('🔍 [SEARCH] Will query:', debouncedSearch.trim().length >= 2);
  }, [debouncedSearch]);

  // React Query - Infinite Query với cache
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useInfiniteQuery({
    queryKey: ['products', 'search', debouncedSearch],
    
    queryFn: async ({ pageParam = 1 }) => {
      console.log('📡 [API] Fetching products...');
      console.log('📡 [API] Search term:', debouncedSearch);
      console.log('📡 [API] Page:', pageParam);
      console.log('📡 [API] Per page:', perPage);
      console.log('📡 [API] Offset will be:', (pageParam - 1) * perPage);
      
      try {
        const response = await productService.searchProducts(
          debouncedSearch,
          pageParam,
          perPage
        );
        
        console.log('✅ [API] Response received:', {
          status: response.status,
          dataLength: response.data?.length || 0,
          pagination: response.pagination,
          offset: response.pagination?.offset,
          currentPage: response.pagination?.current_page
        });
        
        return response;
      } catch (err) {
        console.error('❌ [API] Error:', err);
        throw err;
      }
    },

    // ✅ FIX: Xác định page tiếp theo từ offset (dùng per_page thay vì limit)
    getNextPageParam: (lastPage) => {
      const pagination = lastPage.pagination;
      if (!pagination) return undefined;

      // ⚠️ FIX: API trả về per_page, không phải limit
      const { offset, per_page, total_records } = pagination;
      const limit = per_page || perPage; // Fallback to hook's perPage
      
      const nextOffset = offset + limit;
      
      // Có next page nếu nextOffset < total_records
      const hasNext = nextOffset < total_records;
      
      // Tính page number từ nextOffset
      const nextPage = hasNext ? Math.floor(nextOffset / limit) + 1 : undefined;
      
      
      return nextPage;
    },

    // Chỉ fetch khi có ít nhất 2 ký tự
    enabled: debouncedSearch.trim().length >= 2,

    // Cache settings
    staleTime: 5 * 60 * 1000, // 5 phút
    gcTime: 10 * 60 * 1000, // 10 phút (cacheTime renamed to gcTime in v5)

    refetchOnWindowFocus: false,
    refetchOnMount: false,

    onSuccess: (data) => {
      console.log('🎉 [QUERY] Success! Total pages:', data.pages.length);
    },
    onError: (error) => {
      console.error('💥 [QUERY] Error:', error);
    },
  });

  // Log query states
  useEffect(() => {
    console.log('📊 [QUERY STATE]', {
      isLoading,
      isFetching,
      isFetchingNextPage,
      isError,
      hasData: !!data,
      pagesCount: data?.pages?.length || 0
    });
  }, [isLoading, isFetching, isFetchingNextPage, isError, data]);

  // ✅ FIX: Flatten products và loại bỏ duplicate dựa trên product.id
  const products = useMemo(() => {
    if (!data?.pages) {
      console.log('📦 [PRODUCTS] No data yet');
      return [];
    }

    // Flatten tất cả products từ các pages
    const allProducts = data.pages.flatMap(page => page.data || []);
    
    // Loại bỏ duplicate dựa trên product.id
    const uniqueProducts = Array.from(
      new Map(allProducts.map(product => [product.id, product])).values()
    );
    
    console.log('📦 [PRODUCTS] Search results');
    console.log('📦 [PRODUCTS] Total from API:', allProducts.length);
    console.log('📦 [PRODUCTS] After dedup:', uniqueProducts.length);
    console.log('📦 [PRODUCTS] Duplicates removed:', allProducts.length - uniqueProducts.length);
    
    return uniqueProducts;
  }, [data]);

  // Pagination info từ page cuối
  const pagination = useMemo(() => {
    const lastPage = data?.pages[data.pages.length - 1]?.pagination ?? null;
    console.log('📄 [PAGINATION INFO]', lastPage);
    return lastPage;
  }, [data]);

  // Show results khi đang search
  const showResults = searchText.trim().length > 0;

  /**
   * Handle search text change
   */
  const handleSearchTextChange = useCallback((text) => {
    console.log('⌨️ [INPUT] Text changed:', text);
    setSearchText(text);
  }, []);

  /**
   * Handle search submit - add to history
   */
  const handleSearchSubmit = useCallback(() => {
    const term = searchText.trim();
    console.log('🔎 [SUBMIT] Search submitted:', term);
    
    if (term) {
      setSearchHistory(prev => {
        const filtered = prev.filter(
          item => item.toLowerCase() !== term.toLowerCase()
        );
        const newHistory = [term, ...filtered].slice(0, 10);
        console.log('📚 [HISTORY] Updated:', newHistory);
        return newHistory;
      });
    }
  }, [searchText]);

  /**
   * Search from history
   */
  const searchFromHistory = useCallback((term) => {
    console.log('🕐 [HISTORY] Search from history:', term);
    setSearchText(term);
  }, []);

  /**
   * Clear search
   */
  const clearSearch = useCallback(() => {
    console.log('🗑️ [CLEAR] Clearing search');
    setSearchText('');
  }, []);

  /**
   * Remove from history
   */
  const removeFromHistory = useCallback((index) => {
    console.log('🗑️ [HISTORY] Removing item at index:', index);
    setSearchHistory(prev => prev.filter((_, i) => i !== index));
  }, []);

  /**
   * Clear all history
   */
  const clearAllHistory = useCallback(() => {
    console.log('🗑️ [HISTORY] Clearing all history');
    setSearchHistory([]);
  }, []);

  /**
   * Load more products
   */
  const loadMore = useCallback(() => {
    console.log('⬇️ [LOAD MORE] Triggered');
    console.log('⬇️ [LOAD MORE] Has next page:', hasNextPage);
    console.log('⬇️ [LOAD MORE] Is fetching:', isFetchingNextPage);
    console.log('⬇️ [LOAD MORE] Current products:', products.length);
    
    if (hasNextPage && !isFetchingNextPage) {
      console.log('✅ [LOAD MORE] Fetching next page...');
      fetchNextPage();
    } else {
      console.log('⏹️ [LOAD MORE] Skipped');
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, products.length]);

  return {
    // Search states
    searchText,
    setSearchText,
    searchHistory,
    showResults,
    debouncedSearch,

    // Product data
    products,
    pagination,

    // Loading states
    isLoading,
    isFetching,
    isFetchingNextPage,
    isError,
    error,

    // Computed states
    hasMore: hasNextPage,
    isEmpty: products.length === 0 && !isLoading,
    totalProducts: pagination?.total_records || 0,

    // Methods
    handleSearchTextChange,
    handleSearchSubmit,
    searchFromHistory,
    clearSearch,
    removeFromHistory,
    clearAllHistory,
    loadMore,
    refetch,
  };
};