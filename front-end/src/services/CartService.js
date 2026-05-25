// services/CartService.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_CONFIG } from '../constant/ApiConfig';

const AUTH_TOKEN_KEY = 'auth_token';

const CartService = {
  async getAuthToken() {
    try {
      return await AsyncStorage.getItem(AUTH_TOKEN_KEY);
    } catch (error) {
      console.error('CartService.getAuthToken error:', error);
      return null;
    }
  },

  async getHeaders() {
    const token = await this.getAuthToken();
    return {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  },

  async handleResponse(response) {
    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        console.warn('CartService: Token expired or invalid');
      }
      throw new Error(data.message || 'Request failed');
    }

    return data;
  },

  async getCart() {
    try {
      const headers = await this.getHeaders();

      const response = await fetch(API_CONFIG.CART.GET_CART, {
        method: 'GET',
        headers,
      });

      const data = await this.handleResponse(response);

      return {
        success: true,
        data: data.data,
      };
    } catch (error) {
      console.error('CartService.getCart error:', error);
      return {
        success: false,
        error: error.message || 'Không thể lấy giỏ hàng',
      };
    }
  },

  async getCartCount() {
    try {
      const headers = await this.getHeaders();

      const response = await fetch(API_CONFIG.CART.GET_COUNT, {
        method: 'GET',
        headers,
      });

      const data = await this.handleResponse(response);

      return {
        success: true,
        count: data.data.count || 0,
      };
    } catch (error) {
      console.error('CartService.getCartCount error:', error);
      return {
        success: false,
        count: 0,
        error: error.message || 'Không thể lấy số lượng',
      };
    }
  },

  async addItem(product, quantity = 1) {
    try {
      const headers = await this.getHeaders();

      const activePrice = product.promoPrice || product.price;

      const payload = {
        product_id: product.id,
        product_code: product.code, 
        product_name: product.name,
        quantity: quantity,
        price: parseFloat(activePrice),
        unit_name: product.unitName || product.unit || null,
      };

      console.log('📦 [ADD TO CART] Payload:', payload);

      const response = await fetch(API_CONFIG.CART.ADD_ITEM, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      const data = await this.handleResponse(response);

      return {
        success: true,
        message: data.message || 'Đã thêm vào giỏ hàng',
      };
    } catch (error) {
      console.error('CartService.addItem error:', error);
      return {
        success: false,
        error: error.message || 'Không thể thêm vào giỏ hàng',
      };
    }
  },

  // ✅ Đổi PUT → POST
  async updateItem(itemId, quantity) {
    try {
      const headers = await this.getHeaders();

      const response = await fetch(API_CONFIG.CART.UPDATE_ITEM(itemId), {
        method: 'POST', // ✅ Đã đổi từ PUT → POST
        headers,
        body: JSON.stringify({
          quantity: quantity,
        }),
      });

      const data = await this.handleResponse(response);

      return {
        success: true,
        message: data.message || 'Đã cập nhật',
      };
    } catch (error) {
      console.error('CartService.updateItem error:', error);
      return {
        success: false,
        error: error.message || 'Không thể cập nhật số lượng',
      };
    }
  },

  // ✅ Đổi PATCH → POST
  async updateItems(items) {
    try {
      const headers = await this.getHeaders();

      const response = await fetch(API_CONFIG.CART.UPDATE_ITEMS_BULK, {
        method: 'POST', // ✅ Đã đổi từ PATCH → POST
        headers,
        body: JSON.stringify({
          items: items,
        }),
      });

      const data = await this.handleResponse(response);

      return {
        success: true,
        message: data.message || 'Đã cập nhật',
      };
    } catch (error) {
      console.error('CartService.updateItems error:', error);
      return {
        success: false,
        error: error.message || 'Không thể cập nhật',
      };
    }
  },

  // ✅ Đổi PATCH → POST
  async toggleItemSelection(itemId, isSelected) {
    try {
      const headers = await this.getHeaders();

      const response = await fetch(API_CONFIG.CART.TOGGLE_ITEM_SELECTION(itemId), {
        method: 'POST', // ✅ Đã đổi từ PATCH → POST
        headers,
        body: JSON.stringify({
          is_selected: isSelected,
        }),
      });

      const data = await this.handleResponse(response);

      return {
        success: true,
        message: data.message || 'Đã cập nhật',
      };
    } catch (error) {
      console.error('CartService.toggleItemSelection error:', error);
      return {
        success: false,
        error: error.message || 'Không thể cập nhật',
      };
    }
  },

  // ✅ Đổi PATCH → POST
  async toggleAllSelection(isSelected) {
    try {
      const headers = await this.getHeaders();

      const response = await fetch(API_CONFIG.CART.TOGGLE_ALL_SELECTION, {
        method: 'POST', // ✅ Đã đổi từ PATCH → POST
        headers,
        body: JSON.stringify({
          is_selected: isSelected,
        }),
      });

      const data = await this.handleResponse(response);

      return {
        success: true,
        message: data.message || 'Đã cập nhật',
      };
    } catch (error) {
      console.error('CartService.toggleAllSelection error:', error);
      return {
        success: false,
        error: error.message || 'Không thể cập nhật',
      };
    }
  },

  // ✅ Đổi DELETE → POST
  async removeItem(itemId) {
    try {
      const headers = await this.getHeaders();

      const response = await fetch(API_CONFIG.CART.REMOVE_ITEM(itemId), {
        method: 'POST', // ✅ Đã đổi từ DELETE → POST
        headers,
      });

      const data = await this.handleResponse(response);

      return {
        success: true,
        message: data.message || 'Đã xóa sản phẩm',
      };
    } catch (error) {
      console.error('CartService.removeItem error:', error);
      return {
        success: false,
        error: error.message || 'Không thể xóa sản phẩm',
      };
    }
  },

  async removeItems(itemIds) {
    try {
      const headers = await this.getHeaders();

      const response = await fetch(API_CONFIG.CART.REMOVE_ITEMS_BULK, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          item_ids: itemIds,
        }),
      });

      const data = await this.handleResponse(response);

      return {
        success: true,
        message: data.message || 'Đã xóa các sản phẩm',
        deleted_count: data.deleted_count || 0,
      };
    } catch (error) {
      console.error('CartService.removeItems error:', error);
      return {
        success: false,
        error: error.message || 'Không thể xóa các sản phẩm',
      };
    }
  },

  // ✅ Đổi DELETE → POST
  async clearCart() {
    try {
      const headers = await this.getHeaders();

      const response = await fetch(API_CONFIG.CART.CLEAR_CART, {
        method: 'POST', // ✅ Đã đổi từ DELETE → POST
        headers,
      });

      const data = await this.handleResponse(response);

      return {
        success: true,
        message: data.message || 'Đã xóa giỏ hàng',
      };
    } catch (error) {
      console.error('CartService.clearCart error:', error);
      return {
        success: false,
        error: error.message || 'Không thể xóa giỏ hàng',
      };
    }
  },

  async mergeCart(guestCartItems) {
    try {
      const headers = await this.getHeaders();

      const response = await fetch(API_CONFIG.CART.MERGE_CART, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          guest_cart_items: guestCartItems,
        }),
      });

      const data = await this.handleResponse(response);

      return {
        success: true,
        message: data.message || 'Đã gộp giỏ hàng',
      };
    } catch (error) {
      console.error('CartService.mergeCart error:', error);
      return {
        success: false,
        error: error.message || 'Không thể gộp giỏ hàng',
      };
    }
  },

  async validateCart() {
    try {
      const headers = await this.getHeaders();

      const response = await fetch(API_CONFIG.CART.VALIDATE_CART, {
        method: 'GET',
        headers,
      });

      const data = await this.handleResponse(response);

      return {
        success: true,
        valid: data.valid,
        invalidItems: data.invalid_items || [],
        message: data.message,
      };
    } catch (error) {
      console.error('CartService.validateCart error:', error);
      return {
        success: false,
        valid: false,
        error: error.message || 'Không thể kiểm tra giỏ hàng',
      };
    }
  },

  async checkout(checkoutData) {
    try {
      const headers = await this.getHeaders();

      const response = await fetch(API_CONFIG.CART.CHECKOUT, {
        method: 'POST',
        headers,
        body: JSON.stringify(checkoutData),
      });

      const data = await this.handleResponse(response);

      return {
        success: true,
        cartId: data.data.cart_id,
        message: data.message || 'Đặt hàng thành công',
      };
    } catch (error) {
      console.error('CartService.checkout error:', error);
      return {
        success: false,
        error: error.message || 'Thanh toán thất bại',
      };
    }
  },
};

export default CartService;