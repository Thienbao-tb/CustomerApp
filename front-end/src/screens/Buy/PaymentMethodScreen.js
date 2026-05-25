import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppHeader from '../../components/AppHeader';
import Colors from '../../style/Colors';
import { OrderService } from '../../services/OrderService';
import { AuthService } from '../../services/authService';
import useCart from '../../hooks/useCart';
import { useCustomAlert } from '../../hooks/useCustomAlert';
import CustomAlert from '../../components/CustomAlert';

const paymentMethods = [
  {
    id: 'cash',
    icon: '💵',
    title: 'Thanh toán tiền mặt khi nhận hàng',
  },
  {
    id: 'transfer',
    icon: '📱',
    title: 'Thanh toán bằng chuyển khoản',
  },
  // {
  //   id: 'credit',
  //   icon: '🧾',
  //   title: 'Thanh toán công nợ (trả sau)',
  // },
];

const MIN_ORDER_AMOUNT = 1000000;

export default function PaymentMethodScreen({ navigation, route }) {
  const [selectedMethod, setSelectedMethod] = useState('cash');
  const [loading, setLoading] = useState(false);

  // ✅ Get cart context để refresh cart sau khi đặt hàng thành công
  const { refreshCart } = useCart();

  // ✅ Custom Alert Hook
  const { alertConfig, showAlert, hideAlert } = useCustomAlert();

  // ✅ Lấy dữ liệu từ OrderConfirmation
  const { selectedItems = [], totalAmount = 0, note = '', customerInfo = null } = route.params || {};

  console.log('🔵 [PaymentMethod] Params:', {
    itemCount: selectedItems.length,
    totalAmount,
    note,
    customerInfo,
  });

  /**
   * Xử lý đặt hàng
   */
  const handleConfirmOrder = async () => {
    console.log('═════════════════════════════════════════════════════');
    console.log('🟨 [PaymentMethod] handleConfirmOrder START');
    console.log('   Selected Method:', selectedMethod);
    console.log('   Customer Info Present:', !!customerInfo);
    console.log('   Selected Items Count:', selectedItems.length);

    if (!customerInfo) {
      console.error('❌ [PaymentMethod] No customer info');
      showAlert('Lỗi', 'Không tìm thấy thông tin khách hàng', [
        { text: 'Đóng' }
      ]);
      console.log('🟨 [PaymentMethod] handleConfirmOrder END (no customer)');
      console.log('═════════════════════════════════════════════════════');
      return;
    }

    if (selectedItems.length === 0) {
      console.error('❌ [PaymentMethod] No items in cart');
      showAlert('Lỗi', 'Giỏ hàng trống', [
        { text: 'Đóng' }
      ]);
      console.log('🟨 [PaymentMethod] handleConfirmOrder END (no items)');
      console.log('═════════════════════════════════════════════════════');
      return;
    }

    if (Number(totalAmount) < MIN_ORDER_AMOUNT) {
      console.warn('⚠️ [PaymentMethod] Total amount below minimum order value');
      showAlert(
        'Điều kiện đặt hàng',
        <Text style={styles.minOrderAlertText}>
          Quý khách vui lòng đặt thêm cho đủ số tiền 1.000.000đ để được giao hàng{' '}
          <Text style={styles.minOrderAlertHighlight}>miễn phí.</Text>
        </Text>,
        [{ text: 'Đóng' }]
      );
      console.log('🟨 [PaymentMethod] handleConfirmOrder END (below minimum amount)');
      console.log('═════════════════════════════════════════════════════');
      return;
    }

    try {
      setLoading(true);
      console.log('🟨 [PaymentMethod] Loading state set to true');

      // ✅ Lấy thông tin user để lấy id_customer
      console.log('🟨 [PaymentMethod] Fetching user info from AuthService...');
      const userInfo = await AuthService.getUserInfo();
      
      console.log('🟨 [PaymentMethod] User Info:', {
        hasUserInfo: !!userInfo,
        userId: userInfo?.id,
        username: userInfo?.username,
        idCustomer: userInfo?.id_customer,
        type: userInfo?.type,
      });

      if (!userInfo || !userInfo.id_customer) {
        console.error('❌ [PaymentMethod] Missing user info or id_customer');
        showAlert('Lỗi', 'Không tìm thấy thông tin tài khoản', [
          { text: 'Đóng' }
        ]);
        setLoading(false);
        console.log('🟨 [PaymentMethod] handleConfirmOrder END (no user)');
        console.log('═════════════════════════════════════════════════════');
        return;
      }

      // ✅ Parse list_nhanvien để lấy sales_user_id đầu tiên
      console.log('🟨 [PaymentMethod] Parsing list_nhanvien...');
      console.log('   Raw list_nhanvien:', customerInfo.list_nhanvien);
        

      
      let salesUserId = null;
      try {
        const listNhanVien = JSON.parse(customerInfo.list_nhanvien || '[]');
        console.log('🟨 [PaymentMethod] Parsed list_nhanvien:', listNhanVien);
        salesUserId = listNhanVien[0] || null;
        console.log('🟨 [PaymentMethod] Sales User ID:', salesUserId);
      } catch (e) {
        console.warn('⚠️ [PaymentMethod] Cannot parse list_nhanvien:', e);
        console.log('   Will use null for sales_user_id');
      }

      // ✅ Chuẩn bị dữ liệu đơn hàng theo format API
      console.log('🟨 [PaymentMethod] Preparing order data...');
      const orderData = {
        warehouse_id: customerInfo.warehouse_id || 1,
        customer_id: userInfo.id_customer,
        sales_user_id: salesUserId,
        note: note || '',
        payment_method: selectedMethod,
        products: selectedItems.map(item => ({
          product_id: item.product_id,
          product_code: item.product_code,
          product_name: item.product_name,
          product_unit_code: item.unit_name,
          quantity: item.quantity,
          unit_price: parseFloat(item.price || 0),
        })),
      };
      console.log('🟨 [PaymentMethod] Order Data:', {
        warehouse_id: orderData.warehouse_id,
        customer_id: orderData.customer_id,
        sales_user_id: orderData.sales_user_id,
        note: orderData.note,
        payment_method: orderData.payment_method,
        productCount: orderData.products.length,
      });

       // Test error logging

      console.log('🟨 [PaymentMethod] Products Detail:');
      orderData.products.forEach((product, index) => {
        console.log(`   Product ${index + 1}:`, product);
      });

      // ✅ Gọi API tạo đơn hàng VÀ checkout giỏ hàng (TRANSACTION)
      console.log('🟨 [PaymentMethod] Calling OrderService.createOrderWithCheckout (TRANSACTION)...');
      console.log('   This will execute 2 APIs:');
      console.log('   1. Create Order');
      console.log('   2. Checkout Cart');
      const result = await OrderService.createOrderWithCheckout(orderData);
      
      console.log('🟨 [PaymentMethod] Transaction Response:', {
        success: result.success,
        hasData: !!result.data,
        message: result.message,
        error: result.error,
        step_failed: result.step_failed,
        partial_success: result.partial_success,
      });

      if (result.data) {
        console.log('🟨 [PaymentMethod] Response Data:', result.data);
      }

      if (result.success) {
        console.log('✅✅ [PaymentMethod] TRANSACTION SUCCESSFUL ✅✅');
        console.log('   ✅ Order created');
        console.log('   ✅ Cart checked out');
        
        // ✅ CHỈ REFRESH CART - KHÔNG XÓA GÌ CẢ
        console.log('🟨 [PaymentMethod] Refreshing cart to update badge...');
        await refreshCart();
        console.log('✅ [PaymentMethod] Cart refreshed - badge updated');

        // ✅ Hiển thị thông báo thành công với CustomAlert
        console.log('🟨 [PaymentMethod] Showing success alert...');
        showAlert(
  'Đặt hàng thành công! 🎉',
  result.message || 'Đơn hàng của bạn đã được ghi nhận',
  [
    {
      text: 'Về trang chủ',
      style: 'cancel',
      onPress: () => {
        console.log('🟨 [PaymentMethod] Navigate to MainTabs');
        // Pop tất cả màn hình checkout để về MainTabs
        navigation.popToTop(); // Hoặc navigation.pop(3) nếu có 3 màn hình
        
        // Sau đó navigate về tab Home
        navigation.navigate('MainTabs', {
          screen: 'Home'
        });
      },
    },
    {
      text: 'Xem đơn hàng',
      onPress: () => {
        console.log('🟨 [PaymentMethod] Navigate to OrderHistory');
        navigation.getParent()?.goBack();
        
        navigation.navigate('MainTabs', {
          screen: 'Orders'
        });
      },
    },
  ]
);
      } else if (result.partial_success) {
        // ⚠️ Partial Success: Đơn hàng đã tạo nhưng checkout thất bại
        console.warn('⚠️⚠️ [PaymentMethod] PARTIAL SUCCESS ⚠️⚠️');
        console.warn('   ✅ Order created');
        console.warn('   ❌ Cart checkout failed');
        console.warn('   Step failed:', result.step_failed);
        console.warn('   Order data:', result.order_data);
        
        // Vẫn refresh cart để cập nhật UI
        console.log('🟨 [PaymentMethod] Refreshing cart (partial success)...');
        await refreshCart();
        
        showAlert(
          'Đặt hàng thành công! ⚠️',
          'Đơn hàng đã được tạo thành công.\n\nLưu ý: Giỏ hàng có thể chưa được cập nhật. Vui lòng kiểm tra lại.',
          [
            {
              text: 'Về trang chủ',
              style: 'cancel',
              onPress: () => {
                console.log('🟨 [PaymentMethod] Navigate to MainTabs (partial)');
                navigation.navigate('MainTabs');
              },
            },
            {
              text: 'Xem đơn hàng',
              onPress: () => {
                console.log('🟨 [PaymentMethod] Navigate to OrderHistory (partial)');
                navigation.navigate('OrderHistory');
              },
            },
          ]
        );
      } else {
        // ❌ Hoàn toàn thất bại
        console.error('❌❌ [PaymentMethod] TRANSACTION FAILED ❌❌');
        console.error('   Step failed:', result.step_failed);
        console.error('   Error:', result.error);
        
        let errorMessage = result.error || 'Đã có lỗi xảy ra. Vui lòng thử lại.';
        let alertTitle = 'Đặt hàng thất bại';
        
        // Custom message based on which step failed
        if (result.step_failed === 'create_order') {
          console.error('   Failed at: Order Creation');
          errorMessage = `Không thể tạo đơn hàng.\n\n${result.error}`;
        } else if (result.step_failed === 'checkout_cart') {
          console.error('   Failed at: Cart Checkout');
          errorMessage = `Lỗi khi xử lý giỏ hàng.\n\n${result.error}`;
        }
        
        showAlert(
          alertTitle,
          errorMessage,
          [
            {
              text: 'Đóng',
              style: 'cancel',
              onPress: () => {
                console.log('🟨 [PaymentMethod] User cancelled retry');
              },
            },
            {
              text: 'Thử lại',
              onPress: () => {
                console.log('🟨 [PaymentMethod] Retry transaction');
                handleConfirmOrder();
              },
            },
          ]
        );
      }
    } catch (error) {
      console.error('❌ [PaymentMethod] Exception occurred:', error);
      console.error('   Error message:', error.message);
      console.error('   Error stack:', error.stack);
      showAlert('Lỗi', 'Đã có lỗi xảy ra. Vui lòng thử lại.', [
        { text: 'Đóng' }
      ]);
    } finally {
      setLoading(false);
      console.log('🟨 [PaymentMethod] Loading state set to false');
      console.log('🟨 [PaymentMethod] handleConfirmOrder END');
      console.log('═════════════════════════════════════════════════════');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title="Chọn phương thức thanh toán"
        onBack={() => {
          console.log('🟨 [PaymentMethod] Back button pressed');
          navigation.goBack();
        }}
        showBack={true}
        backgroundColor={Colors.primary}
        titleColor="#FFF"
        height={60}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ✅ Hiển thị thông tin đơn hàng */}
        <View style={styles.orderSummary}>
          <Text style={styles.summaryTitle}>Thông tin đơn hàng</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Số lượng sản phẩm:</Text>
            <Text style={styles.summaryValue}>{selectedItems.length}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Tổng tiền:</Text>
            <Text style={styles.summaryTotal}>
              {totalAmount.toLocaleString('vi-VN')}₫
            </Text>
          </View>
          {note ? (
            <View style={[styles.summaryRow, { marginTop: 8 }]}>
              <Text style={styles.summaryLabel}>Ghi chú:</Text>
              <Text style={styles.summaryNote}>{note}</Text>
            </View>
          ) : null}
        </View>

        {/* ✅ Danh sách phương thức thanh toán */}
        <View style={styles.paymentList}>
          {paymentMethods.map(method => {
            const isSelected = selectedMethod === method.id;
            return (
              <TouchableOpacity
                key={method.id}
                style={[
                  styles.paymentItem,
                  isSelected && styles.paymentItemSelected,
                ]}
                onPress={() => {
                  console.log('🟨 [PaymentMethod] Payment method selected:', method.id);
                  setSelectedMethod(method.id);
                }}
                activeOpacity={0.8}
                disabled={loading}
              >
                <View style={styles.radioWrapper}>
                  {isSelected ? (
                    <View style={styles.radioSelectedOuter}>
                      <View style={styles.radioSelectedInner} />
                    </View>
                  ) : (
                    <View style={styles.radioUnselected} />
                  )}
                </View>

                <View style={styles.iconContainer}>
                  <Text style={styles.iconText}>{method.icon}</Text>
                </View>

                <View style={styles.textWrapper}>
                  <Text
                    style={[
                      styles.paymentTitle,
                      isSelected && styles.paymentTitleSelected,
                    ]}
                    numberOfLines={2}
                  >
                    {method.title}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>

      {/* ✅ Fixed Bottom Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.checkoutButton,
            loading && styles.checkoutButtonDisabled,
          ]}
          onPress={() => {
            console.log('🟨 [PaymentMethod] Confirm order button pressed');
            handleConfirmOrder();
          }}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.checkoutButtonText}>Xác nhận đặt hàng</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* ✅ Custom Alert - Must be rendered last with high zIndex */}
      {alertConfig.visible && (
        <View style={styles.alertWrapper}>
          <CustomAlert
            visible={alertConfig.visible}
            title={alertConfig.title}
            message={alertConfig.message}
            buttons={alertConfig.buttons}
            onDismiss={hideAlert}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 12,
    paddingTop: 8,
  },

  // ✅ Order Summary
  orderSummary: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  summaryValue: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
  },
  summaryTotal: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
  },
  summaryNote: {
    fontSize: 13,
    color: '#374151',
    flex: 1,
    marginLeft: 8,
    fontStyle: 'italic',
  },

  // Payment List
  paymentList: {
    paddingBottom: 12,
  },
  paymentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  paymentItemSelected: {
    borderColor: Colors.primary,
    backgroundColor: '#eff6ff',
  },

  // Radio
  radioWrapper: {
    marginRight: 10,
  },
  radioSelectedOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioSelectedInner: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: Colors.primary,
  },
  radioUnselected: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#d1d5db',
  },

  // Icon
  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  iconText: {
    fontSize: 22,
  },

  textWrapper: {
    flex: 1,
  },
  paymentTitle: {
    fontSize: 14,
    color: '#111827',
    lineHeight: 20,
  },
  paymentTitleSelected: {
    fontWeight: '600',
  },

  // Footer
  footer: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  checkoutButton: {
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  checkoutButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  checkoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  minOrderAlertText: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },
  minOrderAlertHighlight: {
    color: Colors.primary,
    fontWeight: '700',
  },
});