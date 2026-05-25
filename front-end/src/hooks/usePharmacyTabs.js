// // hooks/usePharmacyTabs.js - FINAL VERSION với React Query
// import { useState, useCallback, useMemo } from 'react';
// import { useProductList } from './useProductList';

// /**
//  * Hook quản lý tabs cho PharmacyApp
//  * Sử dụng React Query cache để tự động lưu data mỗi tab
//  * 
//  * @param {Array} tabs - Danh sách tabs config
//  * @returns {Object} Tab state và methods
//  */
// export const usePharmacyTabs = (tabs) => {
//   // State lưu tab hiện tại
//   const [activeTabKey, setActiveTabKey] = useState(tabs[0]?.key);
//   const [activeCategoryId, setActiveCategoryId] = useState(tabs[0]?.categoryId);

//   console.log('🏷️ [TABS] Active tab:', activeTabKey, 'Category:', activeCategoryId);

//   // Sử dụng useProductList cho tab hiện tại
//   // React Query sẽ tự động cache data theo categoryId
//   const {
//     products,
//     pagination,
//     isLoading,
//     isFetching,
//     isFetchingNextPage,
//     isError,
//     error,
//     isEmpty,
//     hasMore,
//     totalProducts,
//     loaded,
//     loadMore,
//     refresh,
//   } = useProductList({
//     categoryId: activeCategoryId,
//     perPage: 10, // ⚠️ IMPORTANT: 30 items/page, không phải 10
//     enabled: !!activeCategoryId,
//   });

//   /**
//    * Switch sang tab khác
//    * React Query tự động:
//    * - Load data nếu chưa có cache
//    * - Dùng cache nếu đã load trước đó
//    * - Background refetch nếu data stale
//    */
//   const switchTab = useCallback((tabKey, categoryId) => {
//     console.log('🔄 [SWITCH TAB] From:', activeTabKey, 'To:', tabKey);
//     console.log('🔄 [SWITCH TAB] Category ID:', categoryId);
    
//     setActiveTabKey(tabKey);
//     setActiveCategoryId(categoryId);
    
//     // React Query tự động xử lý cache
//   }, [activeTabKey]);

//   /**
//    * Refresh tab hiện tại (Pull to refresh)
//    */
//   const refreshCurrentTab = useCallback(() => {
//     console.log('🔄 [REFRESH] Current tab:', activeTabKey, 'Category:', activeCategoryId);
//     return refresh();
//   }, [refresh, activeTabKey, activeCategoryId]);

//   // Data của tab hiện tại
//   const currentTabData = useMemo(() => ({
//     products,
//     pagination,
//     loading: isLoading,
//     fetching: isFetching,
//     fetchingMore: isFetchingNextPage,
//     error: isError ? (error?.message || 'Có lỗi xảy ra') : null,
//     isEmpty,
//     hasMore,
//     totalProducts,
//     loaded,
//   }), [
//     products,
//     pagination,
//     isLoading,
//     isFetching,
//     isFetchingNextPage,
//     isError,
//     error,
//     isEmpty,
//     hasMore,
//     totalProducts,
//     loaded,
//   ]);

//   return {
//     // Tab state
//     activeTab: activeTabKey,
//     activeCategoryId,
    
//     // Current tab data
//     currentTabData,
    
//     // Methods
//     switchTab,
//     refreshCurrentTab,
//     loadMore,
//   };
// };

// export default usePharmacyTabs;





// hooks/usePharmacyTabs.js - FINAL VERSION với Sort Support
import { useState, useCallback, useMemo } from 'react';
import { useProductList } from './useProductList';

/**
 * Hook quản lý tabs cho PharmacyApp
 * Hỗ trợ sort và cache tự động với React Query
 */
export const usePharmacyTabs = (tabs) => {
  const [activeTabKey, setActiveTabKey] = useState(tabs[0]?.key);
  const [activeCategoryId, setActiveCategoryId] = useState(tabs[0]?.categoryId);
  const [sortBy, setSortBy] = useState(null); // null | 'price_asc' | 'price_desc'

  console.log('🏷️ [TABS] Active tab:', activeTabKey, 'Category:', activeCategoryId, 'Sort:', sortBy);

  // ✅ useProductList với sortBy parameter
  const {
    products,
    pagination,
    isLoading,
    isFetching,
    isFetchingNextPage,
    isError,
    error,
    isEmpty,
    hasMore,
    totalProducts,
    loaded,
    loadMore,
    refresh,
  } = useProductList({
    categoryId: activeCategoryId,
    perPage: 30,
    sortBy: sortBy, // ✅ Truyền sortBy vào
    enabled: !!activeCategoryId,
  });

  /**
   * Switch sang tab khác - reset sort
   */
  const switchTab = useCallback((tabKey, categoryId) => {
    console.log('🔄 [SWITCH TAB] From:', activeTabKey, 'To:', tabKey);
    
    setActiveTabKey(tabKey);
    setActiveCategoryId(categoryId);
    setSortBy(null); // ✅ Reset sort khi đổi tab
  }, [activeTabKey]);

  /**
   * Refresh tab hiện tại
   */
  const refreshCurrentTab = useCallback(() => {
    console.log('🔄 [REFRESH] Tab:', activeTabKey, 'Category:', activeCategoryId);
    return refresh();
  }, [refresh, activeTabKey, activeCategoryId]);

  const currentTabData = useMemo(() => ({
    products,
    pagination,
    loading: isLoading,
    fetching: isFetching,
    fetchingMore: isFetchingNextPage,
    error: isError ? (error?.message || 'Có lỗi xảy ra') : null,
    isEmpty,
    hasMore,
    totalProducts,
    loaded,
  }), [
    products,
    pagination,
    isLoading,
    isFetching,
    isFetchingNextPage,
    isError,
    error,
    isEmpty,
    hasMore,
    totalProducts,
    loaded,
  ]);

  return {
    activeTab: activeTabKey,
    activeCategoryId,
    currentTabData,
    
    // ✅ Methods
    switchTab,
    refreshCurrentTab,
    loadMore,
    setSortBy, // ✅ Export setSortBy để component gọi
  };
};

export default usePharmacyTabs;