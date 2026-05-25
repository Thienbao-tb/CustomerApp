// // hooks/useProductList.js - OPTIMIZED: Giảm refetch + Cache aggressive
// import { useInfiniteQuery } from '@tanstack/react-query';
// import { useMemo, useCallback } from 'react';
// import productService from '../services/ProductService';

// /**
//  * Hook tối ưu cho Product List với React Query cache + infinite scroll
//  * OPTIMIZED: Aggressive cache, minimal refetch
//  */
// export const useProductList = (options = {}) => {
//   const { 
//     categoryId, 
//     perPage = 30,
//     enabled = true,
//   } = options;

//   console.log('🎯 [HOOK] Init - Category:', categoryId);

//   // React Query - Infinite Query với AGGRESSIVE CACHE
//   const {
//     data,
//     fetchNextPage,
//     hasNextPage,
//     isFetchingNextPage,
//     isLoading,
//     isFetching,
//     isError,
//     error,
//     refetch,
//   } = useInfiniteQuery({
//     queryKey: ['products', 'category', categoryId],
    
//     queryFn: async ({ pageParam = 1 }) => {
//       console.log('📡 [API] Fetching - Category:', categoryId, 'Page:', pageParam);
      
//       try {
//         const response = await productService.getProductsByCategory(
//           categoryId,
//           pageParam,
//           perPage
//         );
        
//         console.log('✅ [API] Success:', {
//           category: categoryId,
//           page: pageParam,
//           items: response.data?.length || 0,
//         });
        
//         return response;
//       } catch (err) {
//         console.error('❌ [API] Error:', err);
//         throw err;
//       }
//     },

//     getNextPageParam: (lastPage) => {
//       const pagination = lastPage.pagination;
//       if (!pagination) return undefined;

//       const { offset, per_page, total_records } = pagination;
//       const limit = per_page || perPage;
//       const nextOffset = offset + limit;
//       const hasNext = nextOffset < total_records;
//       const nextPage = hasNext ? Math.floor(nextOffset / limit) + 1 : undefined;
      
//       return nextPage;
//     },

//     enabled: !!categoryId && enabled,
    
//     // ✅ CACHE AGGRESSIVE - Giữ data lâu hơn
//     staleTime: 30 * 60 * 1000, // 30 phút (tăng từ 5 → 30)
//     gcTime: 60 * 60 * 1000, // 60 phút (tăng từ 15 → 60)
    
//     // ✅ DISABLE tất cả auto-refetch
//     refetchOnWindowFocus: false,
//     refetchOnMount: false,
//     refetchOnReconnect: false, // Tắt luôn reconnect refetch
    
//     // ✅ Chỉ refetch khi manual refresh
//     refetchInterval: false,
//   });

//   // Flatten products và loại bỏ duplicate
//   const products = useMemo(() => {
//     if (!data?.pages) return [];

//     const allProducts = data.pages.flatMap(page => page.data || []);
//     const uniqueProducts = Array.from(
//       new Map(allProducts.map(product => [product.id, product])).values()
//     );
    
//     return uniqueProducts;
//   }, [data]);

//   // Pagination info
//   const pagination = useMemo(() => {
//     return data?.pages[data.pages.length - 1]?.pagination ?? null;
//   }, [data]);

//   // Computed states
//   const isEmpty = products.length === 0 && !isLoading;
//   const totalProducts = pagination?.total_records || 0;

//   /**
//    * Load more products
//    */
//   const loadMore = useCallback(() => {
//     if (hasNextPage && !isFetchingNextPage) {
//       console.log('⬇️ [LOAD MORE] Category:', categoryId);
//       fetchNextPage();
//     }
//   }, [hasNextPage, isFetchingNextPage, fetchNextPage, categoryId]);

//   /**
//    * Manual refresh only
//    */
//   const refresh = useCallback(() => {
//     console.log('🔄 [REFRESH] Category:', categoryId);
//     return refetch();
//   }, [refetch, categoryId]);

//   return {
//     products,
//     pagination,
//     isLoading,
//     isFetching,
//     isFetchingNextPage,
//     isError,
//     error,
//     hasMore: hasNextPage,
//     isEmpty,
//     totalProducts,
//     loaded: !!data,
//     loadMore,
//     refresh,
//     refetch,
//   };
// };


// hooks/useProductList.js - Support sortBy
import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import ProductService from '../services/ProductService';

export const useProductList = ({ 
  categoryId, 
  perPage = 30,
  sortBy = null, // ✅ null | 'price_asc' | 'price_desc'
  enabled = true 
}) => {
  const queryKey = useMemo(() => 
    ['products', categoryId, sortBy], // ✅ Thêm sortBy vào query key
    [categoryId, sortBy]
  );

  const {
    data,
    isLoading,
    isFetching,
    isFetchingNextPage,
    isError,
    error,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey,
    queryFn: async ({ pageParam = 1 }) => {
      console.log('📡 [QUERY] Fetching page:', pageParam, 'Category:', categoryId, 'Sort:', sortBy);
      
      const response = await ProductService.getProductsByCategory(
        categoryId, 
        pageParam, 
        perPage,
        sortBy // ✅ Truyền sortBy vào service
      );
      
      return response;
    },
    getNextPageParam: (lastPage) => {
      if (!lastPage?.pagination) return undefined;
      
      const { current_page, total_pages } = lastPage.pagination;
      return current_page < total_pages ? current_page + 1 : undefined;
    },
    enabled: enabled && !!categoryId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  });

  const products = useMemo(() => {
    if (!data?.pages) return [];
    return data.pages.flatMap(page => page.data || []);
  }, [data]);

  const pagination = useMemo(() => 
    data?.pages?.[data.pages.length - 1]?.pagination || null,
    [data]
  );

  return {
    products,
    pagination,
    isLoading,
    isFetching,
    isFetchingNextPage,
    isError,
    error,
    isEmpty: !isLoading && products.length === 0,
    hasMore: hasNextPage,
    totalProducts: pagination?.total_records || 0,
    loaded: !isLoading && products.length > 0,
    loadMore: fetchNextPage,
    refresh: refetch,
  };
};