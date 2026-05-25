import { useCallback, useEffect, useState } from 'react';
import { PromotionService } from '../services/PromotionService';

export function usePromotions(initialParams = {}) {
  const [promotions, setPromotions] = useState([]);

  const [loading, setLoading] = useState(false);      // load lần đầu
  const [refreshing, setRefreshing] = useState(false); // pull to refresh
  const [error, setError] = useState(null);

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [params, setParams] = useState(initialParams);

  /**
   * Load danh sách khuyến mãi
   */
  const fetchPromotions = useCallback(
    async ({ refresh = false } = {}) => {
      try {
        refresh ? setRefreshing(true) : setLoading(true);
        setError(null);

        const currentPage = refresh ? 1 : page;

        const res = await PromotionService.getPromotions({
          page: currentPage,
          ...params,
        });

        const newPromotions = res.promotions || [];

        setPromotions(prev =>
          refresh ? newPromotions : [...prev, ...newPromotions]
        );

        // pagination
        if (res.pagination) {
          setHasMore(
            res.pagination.page < res.pagination.total_pages
          );
          if (refresh) {
            setPage(2); // Reset về page 2 sau khi refresh
          } else {
            setPage(currentPage + 1);
          }
        } else {
          setHasMore(false);
        }
      } catch (err) {
        console.error('usePromotions fetch error:', err);
        setError(err?.message || 'Không thể tải khuyến mãi');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, params]
  );

  /**
   * Update params và reset pagination
   */
  const updateParams = useCallback((newParams) => {
    setParams(newParams);
    setPage(1);
    setHasMore(true);
  }, []);

  /**
   * Load lần đầu khi mount hoặc khi params thay đổi
   */
  useEffect(() => {
    setPromotions([]);
    setPage(1);
    setHasMore(true);
    fetchPromotions({ refresh: true });
  }, [params]);

  /**
   * Lọc promotions theo type
   */
  const getPromotionsByType = useCallback((type) => {
    return promotions.filter(promo => promo.type.value === type);
  }, [promotions]);

  /**
   * Lọc promotions đang active
   */
  const getActivePromotions = useCallback(() => {
    return promotions.filter(promo => 
      promo.isActive() && promo.date_range.isCurrentlyActive()
    );
  }, [promotions]);

  /**
   * Tìm promotion theo ID
   */
  const getPromotionById = useCallback((id) => {
    return promotions.find(promo => promo.id === id);
  }, [promotions]);

  return {
    // Data
    promotions,
    
    // States
    loading,
    refreshing,
    error,
    hasMore,

    // Actions
    fetchMore: () => {
      if (!loading && !refreshing && hasMore) {
        fetchPromotions();
      }
    },
    refresh: () => {
      setPage(1);
      fetchPromotions({ refresh: true });
    },
    updateParams,

    // Helper methods
    getPromotionsByType,
    getActivePromotions,
    getPromotionById,
  };
}

/**
 * Hook riêng cho product promotions
 */
export function useProductPromotions(productId = null) {
  const initialParams = productId 
    ? { type: 'product', product_id: productId }
    : { type: 'product' };

  return usePromotions(initialParams);
}

/**
 * Hook riêng cho total promotions
 */
export function useTotalPromotions() {
  return usePromotions({ type: 'total' });
}

/**
 * Hook để lấy chi tiết promotion
 */
export function usePromotionDetail(promotionId) {
  const [promotion, setPromotion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchPromotion = useCallback(async () => {
    if (!promotionId) return;

    try {
      setLoading(true);
      setError(null);
      const data = await PromotionService.getPromotionById(promotionId);
      setPromotion(data);
    } catch (err) {
      console.error('usePromotionDetail fetch error:', err);
      setError(err?.message || 'Không thể tải chi tiết khuyến mãi');
    } finally {
      setLoading(false);
    }
  }, [promotionId]);

  useEffect(() => {
    fetchPromotion();
  }, [fetchPromotion]);

  return {
    promotion,
    loading,
    error,
    refresh: fetchPromotion,
  };
}