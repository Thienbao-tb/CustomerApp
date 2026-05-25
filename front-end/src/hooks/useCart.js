// hooks/useCart.js
import { useContext } from 'react';
import { CartContext } from '../contexts/CartContext';

/**
 * Custom hook để sử dụng Cart Context
 * 
 * @returns {Object} Cart context value
 * 
 * @property {Object|null} cart - Cart data từ API
 * @property {boolean} loading - Loading state
 * @property {string|null} error - Error message
 * @property {boolean} refreshing - Refreshing state
 * 
 * @property {number} cartItemCount - Tổng số items trong giỏ
 * @property {number} cartTotal - Tổng giá trị giỏ hàng
 * @property {Array} cartItems - Danh sách items
 * @property {boolean} hasItems - Có items trong giỏ hay không
 * 
 * @property {number} selectedItemCount - Số lượng items được chọn
 * @property {number} selectedTotal - Tổng giá trị items được chọn
 * @property {Array} selectedItems - Danh sách items được chọn
 * @property {boolean} hasSelectedItems - Có items được chọn hay không
 * @property {boolean} allItemsSelected - Tất cả items có được chọn không
 * 
 * @property {Function} loadCart - Load cart từ API
 * @property {Function} onRefresh - Refresh cart
 * @property {Function} addToCart - Thêm sản phẩm vào giỏ
 * @property {Function} updateQuantity - Cập nhật số lượng
 * @property {Function} toggleItemSelection - Toggle selection 1 item
 * @property {Function} toggleAllSelection - Toggle selection tất cả
 * @property {Function} removeItem - Xóa 1 item
 * @property {Function} removeSelectedItems - Xóa items được chọn
 * @property {Function} clearCart - Xóa toàn bộ giỏ
 * @property {Function} mergeGuestCart - Merge guest cart
 * @property {Function} checkout - Checkout
 * @property {Function} validateCart - Validate cart
 */
const useCart = () => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }

  return context;
};

export default useCart;