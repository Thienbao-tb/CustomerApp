import React, { createContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CartService from '../services/CartService';
import { AuthService } from '../services/authService';

export const CartContext = createContext();

const CART_CACHE_KEY = 'cart_cache';
const CART_USER_KEY = 'cart_user_id'; // ✅ NEW: Track user ID

export const CartProvider = ({ children }) => {

  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);

  useEffect(() => {
    initializeCart();
  }, []);

  // ✅ NEW: Initialize cart with proper cleanup
  const initializeCart = async () => {
    try {
      const isLoggedIn = await AuthService.isLoggedIn();
      
      if (isLoggedIn) {
        // Get current user info
        const userInfo = await AuthService.getUserInfo();
        const userId = userInfo?.id || userInfo?.user_id;
        
        
        
        // Check if user changed
        const cachedUserId = await AsyncStorage.getItem(CART_USER_KEY);
        
        if (cachedUserId && cachedUserId !== String(userId)) {
          // ✅ User changed - clear old cache
          await AsyncStorage.multiRemove([CART_CACHE_KEY, CART_USER_KEY]);
        }
        
        // Save current user
        if (userId) {
          await AsyncStorage.setItem(CART_USER_KEY, String(userId));
          setCurrentUserId(userId);
        }
        
        // Load cart with force refresh
        await loadCart(true, true); // showLoading=true, forceRefresh=true
      } else {
        // Clear everything when logged out
        await clearLocalCart();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // ✅ NEW: Clear local cart data
  const clearLocalCart = async () => {
    try {
      await AsyncStorage.multiRemove([CART_CACHE_KEY, CART_USER_KEY]);
      setCart(null);
      setCurrentUserId(null);
      setError(null);
    } catch (err) {
      console.error(err);
    }
  };

  // ✅ FIXED: Add forceRefresh parameter
  const loadCart = async (showLoading = true, forceRefresh = false) => {
    try {
      
      
      if (showLoading) setLoading(true);
      setError(null);

      // ✅ Check auth first
      const isLoggedIn = await AuthService.isLoggedIn();
      if (!isLoggedIn) {
        
        await clearLocalCart();
        return;
      }

      // ✅ Load from cache first (only if not force refresh)
      if (!forceRefresh) {
        try {
          const cached = await AsyncStorage.getItem(CART_CACHE_KEY);
          if (cached) {
            const cachedData = JSON.parse(cached);
            setCart(cachedData);
          }
        } catch (cacheErr) {
          console.error(cacheErr);
        }
      }

      // ✅ Fetch from server
      const result = await CartService.getCart();


      if (result.success && result.data) {
        // ✅ Valid data from server
        setCart(result.data);
        await AsyncStorage.setItem(CART_CACHE_KEY, JSON.stringify(result.data));
        console.log('✅ [CartContext] Cart loaded successfully');
      } else if (result.error) {
        // ✅ Handle errors
        if (result.error.includes('Unauthenticated') || 
            result.error.includes('401')) {
          console.log('🟡 [CartContext] Unauthenticated - clearing cart');
          await clearLocalCart();
        } else {
          console.error('❌ [CartContext] API error:', result.error);
          setError(result.error);
          
          // Keep cached data if available
          if (!cart) {
            try {
              const cached = await AsyncStorage.getItem(CART_CACHE_KEY);
              if (cached) {
                setCart(JSON.parse(cached));
                console.log('🟢 [CartContext] Using cached cart on error');
              }
            } catch (e) {}
          }
        }
      }
    } catch (err) {
      console.error('❌ [CartContext] loadCart error:', err);
      
      // Try to use cache on error
      if (!cart) {
        try {
          const cached = await AsyncStorage.getItem(CART_CACHE_KEY);
          if (cached) {
            setCart(JSON.parse(cached));
            console.log('🟢 [CartContext] Using cached cart on exception');
          }
        } catch (cacheErr) {
          console.error('❌ [CartContext] Cache error:', cacheErr);
        }
      }
      
      if (!err.message?.includes('Unauthenticated')) {
        setError('Không thể tải giỏ hàng');
      }
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  // ✅ NEW: Force refresh cart (call this after login)
  const refreshCart = useCallback(async () => {
    console.log('🔄 [CartContext] Force refresh cart');
    await loadCart(true, true);
  }, []);

  const onRefresh = async () => {
    console.log('🟢 [CartContext] Pull to refresh');
    setRefreshing(true);
    await loadCart(false, true); // forceRefresh=true
    setRefreshing(false);
  };

  const addToCart = async (product, quantity = 1) => {
    try {
      console.log('🟢 [CartContext] Adding to cart:', { product, quantity });
      setLoading(true);
      setError(null);

      const result = await CartService.addItem(product, quantity);
      console.log('🟢 [CartContext] Add result:', result);

      if (result.success) {
        await loadCart(false, true); // Force refresh after add
        return { success: true, message: result.message };
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      console.error('❌ [CartContext] addToCart error:', err);
      const errorMsg = 'Không thể thêm vào giỏ hàng';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    console.log('🟢 [CartContext] Updating quantity:', { itemId, quantity });
    const previousCart = cart;

    if (cart && cart.items) {
      const optimisticCart = {
        ...cart,
        items: cart.items.map(item =>
          item.id === itemId
            ? { ...item, quantity, subtotal: item.price * quantity }
            : item,
        ),
      };

      const newTotal = optimisticCart.items.reduce(
        (sum, item) => sum + parseFloat(item.subtotal || 0),
        0,
      );
      const newSelectedTotal = optimisticCart.items
        .filter(item => item.is_selected)
        .reduce((sum, item) => sum + parseFloat(item.subtotal || 0), 0);

      optimisticCart.cart = {
        ...optimisticCart.cart,
        total_price: newTotal,
      };
      optimisticCart.total_selected_price = newSelectedTotal;

      setCart(optimisticCart);
    }

    try {
      setError(null);
      const result = await CartService.updateItem(itemId, quantity);
      console.log('🟢 [CartContext] Update result:', result);

      if (result.success) {
        await loadCart(false, true);
        return { success: true };
      } else {
        setCart(previousCart);
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      console.error('❌ [CartContext] updateQuantity error:', err);
      setCart(previousCart);
      const errorMsg = 'Không thể cập nhật số lượng';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    }
  };

  const toggleItemSelection = async (itemId, isSelected) => {
    console.log('🟢 [CartContext] Toggle item selection:', { itemId, isSelected });
    const previousCart = cart;

    if (cart && cart.items) {
      const optimisticCart = {
        ...cart,
        items: cart.items.map(item =>
          item.id === itemId ? { ...item, is_selected: isSelected } : item,
        ),
      };

      const selectedItems = optimisticCart.items.filter(item => item.is_selected);
      optimisticCart.selected_item_count = selectedItems.length;
      optimisticCart.total_selected_price = selectedItems.reduce(
        (sum, item) => sum + parseFloat(item.subtotal || 0),
        0,
      );

      setCart(optimisticCart);
    }

    try {
      setError(null);
      const result = await CartService.toggleItemSelection(itemId, isSelected);
      console.log('🟢 [CartContext] Toggle result:', result);

      if (result.success) {
        await loadCart(false, true);
        return { success: true };
      } else {
        setCart(previousCart);
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      console.error('❌ [CartContext] toggleItemSelection error:', err);
      setCart(previousCart);
      const errorMsg = 'Không thể cập nhật';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    }
  };

  const toggleAllSelection = async (isSelected) => {
    console.log('🟢 [CartContext] Toggle all selection:', isSelected);
    const previousCart = cart;

    if (cart && cart.items) {
      const optimisticCart = {
        ...cart,
        items: cart.items.map(item => ({ ...item, is_selected: isSelected })),
      };

      if (isSelected) {
        optimisticCart.selected_item_count = optimisticCart.items.length;
        optimisticCart.total_selected_price = optimisticCart.items.reduce(
          (sum, item) => sum + parseFloat(item.subtotal || 0),
          0,
        );
      } else {
        optimisticCart.selected_item_count = 0;
        optimisticCart.total_selected_price = 0;
      }

      setCart(optimisticCart);
    }

    try {
      setError(null);
      const result = await CartService.toggleAllSelection(isSelected);
      console.log('🟢 [CartContext] Toggle all result:', result);

      if (result.success) {
        await loadCart(false, true);
        return { success: true };
      } else {
        setCart(previousCart);
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      console.error('❌ [CartContext] toggleAllSelection error:', err);
      setCart(previousCart);
      const errorMsg = 'Không thể cập nhật';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    }
  };

  const removeItem = async itemId => {
    console.log('🟢 [CartContext] Removing item:', itemId);
    const previousCart = cart;

    if (cart && cart.items) {
      const optimisticCart = {
        ...cart,
        items: cart.items.filter(item => item.id !== itemId),
      };
      optimisticCart.item_count = optimisticCart.items.length;

      const newTotal = optimisticCart.items.reduce(
        (sum, item) => sum + parseFloat(item.subtotal || 0),
        0,
      );
      const selectedItems = optimisticCart.items.filter(item => item.is_selected);
      const newSelectedTotal = selectedItems.reduce(
        (sum, item) => sum + parseFloat(item.subtotal || 0),
        0,
      );

      optimisticCart.cart = {
        ...optimisticCart.cart,
        total_price: newTotal,
      };
      optimisticCart.selected_item_count = selectedItems.length;
      optimisticCart.total_selected_price = newSelectedTotal;

      setCart(optimisticCart);
    }

    try {
      setError(null);
      const result = await CartService.removeItem(itemId);
      console.log('🟢 [CartContext] Remove result:', result);

      if (result.success) {
        await loadCart(false, true);
        return { success: true, message: result.message };
      } else {
        setCart(previousCart);
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      console.error('❌ [CartContext] removeItem error:', err);
      setCart(previousCart);
      const errorMsg = 'Không thể xóa sản phẩm';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    }
  };

  const removeSelectedItems = async () => {
    console.log('🟢 [CartContext] Removing selected items');
    
    if (!cart || !cart.items) {
      return { success: false, error: 'Giỏ hàng trống' };
    }

    const selectedItemIds = cart.items
      .filter(item => item.is_selected)
      .map(item => item.id);

    if (selectedItemIds.length === 0) {
      return { success: false, error: 'Chưa chọn sản phẩm nào' };
    }

    const previousCart = cart;

    const optimisticCart = {
      ...cart,
      items: cart.items.filter(item => !item.is_selected),
    };
    optimisticCart.item_count = optimisticCart.items.length;
    optimisticCart.selected_item_count = 0;
    optimisticCart.total_selected_price = 0;

    const newTotal = optimisticCart.items.reduce(
      (sum, item) => sum + parseFloat(item.subtotal || 0),
      0,
    );
    optimisticCart.cart = {
      ...optimisticCart.cart,
      total_price: newTotal,
    };

    setCart(optimisticCart);

    try {
      setError(null);
      const result = await CartService.removeItems(selectedItemIds);
      console.log('🟢 [CartContext] Remove selected result:', result);

      if (result.success) {
        await loadCart(false, true);
        return {
          success: true,
          message: `Đã xóa ${result.deleted_count || selectedItemIds.length} sản phẩm`,
        };
      } else {
        setCart(previousCart);
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      console.error('❌ [CartContext] removeSelectedItems error:', err);
      setCart(previousCart);
      const errorMsg = 'Không thể xóa sản phẩm';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    }
  };

  const clearCart = async () => {
    console.log('🟢 [CartContext] Clearing cart');
    try {
      setLoading(true);
      setError(null);

      const result = await CartService.clearCart();
      console.log('🟢 [CartContext] Clear result:', result);

      if (result.success) {
        setCart({
          cart: { total_price: 0 },
          items: [],
          item_count: 0,
          selected_item_count: 0,
          total_selected_price: 0,
        });
        await AsyncStorage.removeItem(CART_CACHE_KEY);
        return { success: true, message: result.message };
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      console.error('❌ [CartContext] clearCart error:', err);
      const errorMsg = 'Không thể xóa giỏ hàng';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setLoading(false);
    }
  };

  const mergeGuestCart = async () => {
    console.log('🟢 [CartContext] Merging guest cart');
    try {
      const guestCartStr = await AsyncStorage.getItem('guest_cart');
      if (!guestCartStr) return { success: true };

      const guestCart = JSON.parse(guestCartStr);
      if (!guestCart.items || guestCart.items.length === 0) {
        return { success: true };
      }

      setLoading(true);
      const result = await CartService.mergeCart(guestCart.items);
      console.log('🟢 [CartContext] Merge result:', result);

      if (result.success) {
        await AsyncStorage.removeItem('guest_cart');
        await loadCart(false, true);
        return { success: true, message: result.message };
      } else {
        return { success: false, error: result.error };
      }
    } catch (err) {
      console.error('❌ [CartContext] mergeGuestCart error:', err);
      return { success: false, error: 'Không thể gộp giỏ hàng' };
    } finally {
      setLoading(false);
    }
  };

  const checkout = async checkoutData => {
    console.log('🟢 [CartContext] Checkout:', checkoutData);
    try {
      setLoading(true);
      setError(null);

      const result = await CartService.checkout(checkoutData);
      console.log('🟢 [CartContext] Checkout result:', result);

      if (result.success) {
        await loadCart(false, true);
        return {
          success: true,
          cartId: result.cartId,
          message: result.message,
        };
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      console.error('❌ [CartContext] checkout error:', err);
      const errorMsg = 'Thanh toán thất bại';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setLoading(false);
    }
  };

  const validateCart = async () => {
    console.log('🟢 [CartContext] Validating cart');
    try {
      const result = await CartService.validateCart();
      console.log('🟢 [CartContext] Validate result:', result);
      return result;
    } catch (err) {
      console.error('❌ [CartContext] validateCart error:', err);
      return {
        success: false,
        valid: false,
        error: 'Không thể kiểm tra giỏ hàng',
      };
    }
  };

  // Computed values
  const cartItemCount = cart?.item_count || 0;
  const cartTotal = parseFloat(cart?.cart?.total_price || 0);
  const cartItems = cart?.items || [];
  const hasItems = cartItems.length > 0;

  const selectedItemCount = cart?.selected_item_count || 0;
  const selectedTotal = parseFloat(cart?.total_selected_price || 0);
  const selectedItems = cartItems.filter(item => item.is_selected);
  const hasSelectedItems = selectedItems.length > 0;
  const allItemsSelected = hasItems && selectedItemCount === cartItemCount;

  const value = {
    cart,
    loading,
    error,
    refreshing,
    currentUserId,
    
    cartItemCount,
    cartTotal,
    cartItems,
    hasItems,
    
    selectedItemCount,
    selectedTotal,
    selectedItems,
    hasSelectedItems,
    allItemsSelected,
    
    loadCart,
    refreshCart, // ✅ NEW: Expose force refresh
    onRefresh,
    addToCart,
    updateQuantity,
    removeItem,
    removeSelectedItems,
    clearCart,
    clearLocalCart, // ✅ NEW: Expose clear local
    mergeGuestCart,
    checkout,
    validateCart,
    
    toggleItemSelection,
    toggleAllSelection,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};