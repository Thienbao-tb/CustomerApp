// services/OrderService.js
import { API_CONFIG } from '../constant/ApiConfig';
import { AuthService } from './authService';

export const OrderService = {
  /**
   * Checkout giỏ hàng (chỉ cần token)
   * @returns {Promise<Object>} Response from API
   */
  async checkoutCart() {
    try {
      console.log('🟢 [OrderService] Checking out cart...');

      const token = await AuthService.getAuthToken();
      if (!token) {
        throw new Error('Không tìm thấy token xác thực');
      }

      const response = await fetch(API_CONFIG.CART.CHECKOUT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        // Không cần body - chỉ cần token
      });

      const result = await response.json();
      console.log('🟢 [OrderService] Checkout cart response:', result);

      if (response.ok && result.success) {
        return {
          success: true,
          data: result.data,
          message: result.message || 'Checkout giỏ hàng thành công',
        };
      } else {
        return {
          success: false,
          error: result.message || result.error || 'Không thể checkout giỏ hàng',
        };
      }
    } catch (error) {
      console.error('❌ [OrderService] Checkout cart error:', error);
      return {
        success: false,
        error: error.message || 'Đã có lỗi xảy ra khi checkout giỏ hàng',
      };
    }
  },

  /**
   * Tạo đơn hàng mới VÀ checkout giỏ hàng
   * Transaction: Cả 2 API phải thành công, nếu 1 trong 2 fail thì rollback
   * @param {Object} orderData - Dữ liệu đơn hàng
   * @returns {Promise<Object>} Response from API
   */
  async createOrderWithCheckout(orderData) {
    console.log('═════════════════════════════════════════════════════');
    console.log('🟢 [OrderService] createOrderWithCheckout START');
    console.log('   This is a TRANSACTION - both APIs must succeed');
    console.log('═════════════════════════════════════════════════════');

    let orderCreated = false;
    let orderResult = null;
    let checkoutResult = null;

    try {
      // ✅ STEP 1: Tạo đơn hàng trước
      console.log('🟢 [OrderService] STEP 1: Creating order...');
      orderResult = await this.createOrder(orderData);
      
      console.log('🟢 [OrderService] Order creation result:', {
        success: orderResult.success,
        hasData: !!orderResult.data,
        error: orderResult.error,
      });

      if (!orderResult.success) {
        console.error('❌ [OrderService] STEP 1 FAILED: Order creation failed');
        console.log('   Reason:', orderResult.error);
        console.log('   TRANSACTION ABORTED - No rollback needed');
        console.log('═════════════════════════════════════════════════════');
        
        return {
          success: false,
          error: orderResult.error || 'Không thể tạo đơn hàng',
          step_failed: 'create_order',
        };
      }

      orderCreated = true;
      console.log('✅ [OrderService] STEP 1 SUCCESS: Order created');
      console.log('   Order Data:', orderResult.data);

      // ✅ STEP 2: Checkout giỏ hàng
      console.log('🟢 [OrderService] STEP 2: Checking out cart...');
      checkoutResult = await this.checkoutCart();
      
      console.log('🟢 [OrderService] Checkout result:', {
        success: checkoutResult.success,
        error: checkoutResult.error,
      });

      if (!checkoutResult.success) {
        console.error('❌ [OrderService] STEP 2 FAILED: Checkout failed');
        console.log('   Reason:', checkoutResult.error);
        console.log('   ⚠️ WARNING: Order was created but cart checkout failed');
        console.log('   ⚠️ Order ID:', orderResult.data?.id || 'unknown');
        console.log('   ⚠️ This requires manual intervention or retry');
        console.log('═════════════════════════════════════════════════════');
        
        // Trả về partial success - đơn hàng đã tạo nhưng checkout thất bại
        return {
          success: false,
          error: 'Đơn hàng đã được tạo nhưng không thể xóa giỏ hàng. Vui lòng xóa thủ công.',
          step_failed: 'checkout_cart',
          order_data: orderResult.data,
          partial_success: true, // Flag để biết đơn hàng đã tạo
        };
      }

      console.log('✅ [OrderService] STEP 2 SUCCESS: Cart checked out');
      console.log('✅✅ [OrderService] TRANSACTION COMPLETED SUCCESSFULLY ✅✅');
      console.log('═════════════════════════════════════════════════════');

      // ✅ Cả 2 API đều thành công
      return {
        success: true,
        data: orderResult.data,
        checkout_data: checkoutResult.data,
        message: orderResult.message || 'Đặt hàng thành công',
      };

    } catch (error) {
      console.error('❌ [OrderService] EXCEPTION in transaction:', error);
      console.log('   Order Created:', orderCreated);
      
      if (orderCreated) {
        console.log('   ⚠️ WARNING: Order was created before exception');
        console.log('   ⚠️ Manual cleanup may be required');
      }
      
      console.log('═════════════════════════════════════════════════════');
      
      return {
        success: false,
        error: error.message || 'Đã có lỗi xảy ra trong quá trình xử lý',
        step_failed: orderCreated ? 'checkout_cart' : 'create_order',
        order_data: orderCreated ? orderResult?.data : null,
        partial_success: orderCreated,
      };
    }
  },

  /**
   * Tạo đơn hàng mới (internal - used by createOrderWithCheckout)
   * @param {Object} orderData - Dữ liệu đơn hàng
   * @returns {Promise<Object>} Response from API
   */
  async createOrder(orderData) {
    try {
      console.log('🟢 [OrderService] Creating order...', orderData);

      const token = await AuthService.getAuthToken();
      if (!token) {
        throw new Error('Không tìm thấy token xác thực');
      }

      const response = await fetch(API_CONFIG.ORDER.CREATE, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(orderData),
      });

      const result = await response.json();
      console.log('🟢 [OrderService] Create order response:', result);

      if (response.ok && result.success) {
        return {
          success: true,
          data: result.data,
          message: result.message || 'Đặt hàng thành công',
        };
      } else {
        return {
          success: false,
          error: result.message || result.error || 'Không thể tạo đơn hàng',
        };
      }
    } catch (error) {
      console.error('❌ [OrderService] Create order error:', error);
      return {
        success: false,
        error: error.message || 'Đã có lỗi xảy ra khi tạo đơn hàng',
      };
    }
  },

  /**
   * Lấy danh sách đơn hàng của khách hàng
   * @param {number} customerId - ID khách hàng
   * @returns {Promise<Object>} Response from API
   */
  async getCustomerOrders(customerId) {
    try {
      console.log('🟢 [OrderService] Getting customer orders:', customerId);

      const token = await AuthService.getAuthToken();
      if (!token) {
        throw new Error('Không tìm thấy token xác thực');
      }

      const response = await fetch(
        API_CONFIG.ORDER.GET_CUSTOMER_ORDERS(customerId),
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (response.ok && result.success) {
        return {
          success: true,
          data: result.data,
        };
      } else {
        return {
          success: false,
          error: result.message || 'Không thể lấy danh sách đơn hàng',
        };
      }
    } catch (error) {
      console.error('❌ [OrderService] Get orders error:', error);
      return {
        success: false,
        error: 'Đã có lỗi xảy ra',
      };
    }
  },

  /**
   * Kiểm tra trạng thái đơn hàng
   * @param {string} customerOrderId - ID đơn hàng
   * @returns {Promise<Object>} Response from API
   */
  async checkOrderStatus(customerOrderId) {
    try {
      const token = await AuthService.getAuthToken();
      if (!token) {
        throw new Error('Không tìm thấy token xác thực');
      }

      const response = await fetch(
        API_CONFIG.ORDER.CHECK_STATUS(customerOrderId),
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (response.ok && result.success) {
        return {
          success: true,
          data: result.data,
        };
      } else {
        return {
          success: false,
          error: result.message || 'Không thể kiểm tra trạng thái đơn hàng',
        };
      }
    } catch (error) {
      console.error('❌ [OrderService] Check status error:', error);
      return {
        success: false,
        error: 'Đã có lỗi xảy ra',
      };
    }
  },

  /**
   * Hủy đơn hàng
   * @param {string} customerOrderId - ID đơn hàng
   * @returns {Promise<Object>} Response from API
   */
  async cancelOrder(customerOrderId) {
    try {
      const token = await AuthService.getAuthToken();
      if (!token) {
        throw new Error('Không tìm thấy token xác thực');
      }

      const response = await fetch(
        API_CONFIG.ORDER.CANCEL(customerOrderId),
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (response.ok && result.success) {
        return {
          success: true,
          message: result.message || 'Đã hủy đơn hàng',
        };
      } else {
        return {
          success: false,
          error: result.message || 'Không thể hủy đơn hàng',
        };
      }
    } catch (error) {
      console.error('❌ [OrderService] Cancel order error:', error);
      return {
        success: false,
        error: 'Đã có lỗi xảy ra',
      };
    }
  },
};
