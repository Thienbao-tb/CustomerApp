import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppHeader from '../../components/AppHeader';
import Colors from '../../style/Colors';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { AuthService } from '../../services/authService';
import { useCustomAlert } from '../../hooks/useCustomAlert';
import CustomAlert from '../../components/CustomAlert';

export default function OrderConfirmation() {
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [customerInfo, setCustomerInfo] = useState(null);
  const [userInfo, setUserInfo] = useState(null);

  const navigation = useNavigation();
  const route = useRoute();
  const { alertConfig, showAlert, hideAlert } = useCustomAlert();

  const { selectedItems = [], totalAmount = 0 } = route.params || {};

  console.log('🟧 [OrderConfirmation] Route Params:', {
    selectedItemsCount: selectedItems?.length || 0,
    totalAmount,
    hasParams: !!route.params,


  });

  useEffect(() => {
    console.log(
      '🟧 [OrderConfirmation] Component Mounted - Loading user data...',
    );
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      console.log('─────────────────────────────────────────────────────');
      console.log('🟧 [OrderConfirmation] loadUserData START');
      setLoading(true);

      console.log('🟧 [OrderConfirmation] Fetching user and customer info...');
      const [user, customer] = await Promise.all([
        AuthService.getUserInfo(),
        AuthService.getCustomerInfo(),
      ]);

      console.log('🟧 [OrderConfirmation] User Info:', {
        hasUser: !!user,
        userId: user?.id,
        username: user?.username,
        idCustomer: user?.id_customer,
      });

      console.log('🟧 [OrderConfirmation] Customer Info:', {
        hasCustomer: !!customer,
        customerId: customer?.id,
        customerName: customer?.name,
        customerCode: customer?.customer_code,
        warehouseId: customer?.warehouse_id,
        listNhanvien: customer?.list_nhanvien,
      });

      if (!user || !customer) {
        console.error('❌ [OrderConfirmation] Missing user or customer info');
        showAlert(
          'Lỗi',
          'Không thể tải thông tin người dùng. Vui lòng đăng nhập lại.',
          [
            {
              text: 'Đóng',
              onPress: () => navigation.goBack(),
            },
          ],
        );
        return;
      }

      setUserInfo(user);
      setCustomerInfo(customer);
      console.log('✅ [OrderConfirmation] User data loaded successfully');
      console.log('🟧 [OrderConfirmation] loadUserData END');
      console.log('─────────────────────────────────────────────────────');
    } catch (error) {
      console.error('❌ [OrderConfirmation] loadUserData error:', error);
      showAlert('Lỗi', 'Đã có lỗi xảy ra khi tải thông tin.', [
        { text: 'Đóng' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const formatPhone = phone => {
    if (!phone) return '';
    const cleaned = phone.replace(/\D/g, '');
    return cleaned.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3');
  };

  const getCity = customer => {
    if (customer?.city) return customer.city;
    if (customer?.address_new) {
      const addressParts = customer.address_new.split(',');
      return addressParts[addressParts.length - 1]?.trim() || '';
    }
    return '';
  };

  const calculateTotal = () => {
    const total = selectedItems.reduce((sum, item) => {
      return sum + (parseFloat(item.subtotal) || 0);
    }, 0);
    console.log('🟧 [OrderConfirmation] Calculated total:', total);
    return total;
  };

  const total = calculateTotal();

  const handleProceedToPayment = () => {
    console.log('═════════════════════════════════════════════════════');
    console.log('🟧 [OrderConfirmation] handleProceedToPayment START');
    console.log('   Selected Items Count:', selectedItems.length);
    console.log('   Total Amount:', total);
    console.log('   Note:', note);
    console.log('   Customer Info Present:', !!customerInfo);

    if (selectedItems.length === 0) {
      console.log('⚠️ [OrderConfirmation] No items selected');
      showAlert('Thông báo', 'Vui lòng chọn ít nhất một sản phẩm', [
        { text: 'Đóng' },
      ]);
      console.log(
        '🟧 [OrderConfirmation] handleProceedToPayment END (no items)',
      );
      console.log('═════════════════════════════════════════════════════');
      return;
    }

    const navigationParams = {
      selectedItems,
      totalAmount: total,
      note,
      customerInfo,
    };

    console.log('🟧 [OrderConfirmation] Navigation Params:', {
      itemsCount: navigationParams.selectedItems.length,
      totalAmount: navigationParams.totalAmount,
      note: navigationParams.note,
      customerInfo: {
        id: navigationParams.customerInfo?.id,
        name: navigationParams.customerInfo?.name,
        warehouse_id: navigationParams.customerInfo?.warehouse_id,
        list_nhanvien: navigationParams.customerInfo?.list_nhanvien,
      },
    });

    console.log('🟧 [OrderConfirmation] Selected Items Details:');
    selectedItems.forEach((item, index) => {
      console.log(`   Item ${index + 1}:`, {
        id: item.id,
        product_id: item.product_id,
        product_name: item.product_name,
        quantity: item.quantity,
        price: item.price,
        unit_name: item.unit_name,
        subtotal: item.subtotal,
      });
    });

    console.log('🟧 [OrderConfirmation] Navigating to PaymentMethod...');
    navigation.navigate('PaymentMethod', navigationParams);

    console.log('🟧 [OrderConfirmation] handleProceedToPayment END');
    console.log('═════════════════════════════════════════════════════');
  };

  if (loading) {
    console.log('🟧 [OrderConfirmation] Rendering LOADING STATE');
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader
          title="Xác nhận đơn hàng"
          onBack={() => {
            console.log('🟧 [OrderConfirmation] Back button pressed (loading)');
            navigation.goBack();
          }}
          showBack={true}
          backgroundColor={Colors.primary}
          titleColor="#FFF"
          height={60}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải thông tin...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!customerInfo) {
    console.log(
      '🟧 [OrderConfirmation] Rendering ERROR STATE (no customer info)',
    );
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader
          title="Xác nhận đơn hàng"
          onBack={() => {
            console.log('🟧 [OrderConfirmation] Back button pressed (error)');
            navigation.goBack();
          }}
          showBack={true}
          backgroundColor={Colors.primary}
          titleColor="#FFF"
          height={60}
        />
        <View style={styles.errorContainer}>
          <Icon name="alert-circle-outline" size={64} color="#ef4444" />
          <Text style={styles.errorText}>Không thể tải thông tin đơn hàng</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              console.log('🟧 [OrderConfirmation] Retry button pressed');
              loadUserData();
            }}
          >
            <Text style={styles.retryButtonText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  console.log('🟧 [OrderConfirmation] Rendering MAIN CONTENT');
  console.log('═══════════════════════════════════════════════════════');

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title="Xác nhận đơn hàng"
        onBack={() => {
          console.log('🟧 [OrderConfirmation] Back button pressed');
          navigation.goBack();
        }}
        showBack={true}
        backgroundColor={Colors.primary}
        titleColor="#FFF"
        height={60}
      />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Customer Info */}
        <View style={styles.section}>
          <Text style={styles.customerName}>
            {customerInfo.name || customerInfo.company || 'Khách hàng'}
          </Text>

          {getCity(customerInfo) && (
            <View style={styles.addressRow}>
              <Icon name="location" size={20} color={Colors.primary} />
              <Text style={styles.addressText}>{getCity(customerInfo)}</Text>
            </View>
          )}

          <Text style={styles.addressDetail}>
            Địa chỉ: {customerInfo.address_new || customerInfo.address || "Chưa cập nhật địa chỉ"}
          </Text>

          {customerInfo.phone && (
            <View style={styles.phoneRow}>
              <Text style={styles.phone}>
                Số điện thoại: {formatPhone(customerInfo.phone)}
              </Text>
            </View>
          )}

          {customerInfo.company &&
            customerInfo.company !== customerInfo.name && (
              <Text style={styles.companyText}>
                Công ty: {customerInfo.company}
              </Text>
            )}

          {customerInfo.vat_no && (
            <Text style={styles.vatText}>Mã số thuế: {customerInfo.vat_no}</Text>
          )}

          <TextInput
            style={styles.noteInput}
            placeholder="Thêm ghi chú cho đơn hàng..."
            value={note}
            onChangeText={text => {
              console.log('🟧 [OrderConfirmation] Note changed:', text);
              setNote(text);
            }}
            placeholderTextColor="#999"
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Product List */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Danh sách sản phẩm</Text>
            <Text style={styles.itemCount}>
              ({selectedItems.length} sản phẩm)
            </Text>
          </View>

          {selectedItems.length === 0 ? (
            <View style={styles.emptyProducts}>
              <Text style={styles.emptyText}>
                Không có sản phẩm nào được chọn
              </Text>
            </View>
          ) : (
            selectedItems.map((item, index) => {
              console.log(
                `🟧 [OrderConfirmation] Rendering product ${index + 1}:`,
                {
                  product_name: item.product_name,
                  quantity: item.quantity,
                  price: item.price,
                  subtotal: item.subtotal,
                },
              );

              return (
                <View
                  key={item.id || index}
                  style={[
                    styles.productItem,
                    index === selectedItems.length - 1 &&
                      styles.lastProductItem,
                  ]}
                >
                  <View style={styles.productInfo}>
                    <Text style={styles.productName}>
                      {item.product_name || 'Sản phẩm'}
                    </Text>

                    <View style={styles.productPriceRow}>
                      <View style={styles.priceGroup}>
                        <Text style={styles.productPrice}>
                          {parseFloat(item.price || 0).toLocaleString('vi-VN')}₫
                        </Text>
                        {item.unit_name && (
                          <Text style={styles.unitText}>/{item.unit_name}</Text>
                        )}
                      </View>

                      <Text style={styles.productQuantity}>
                        x{item.quantity} {item.unit_name || ''}
                      </Text>
                    </View>

                    <View style={styles.subtotalRow}>
                      <Text style={styles.subtotalLabel}>Thành tiền:</Text>
                      <Text style={styles.subtotalValue}>
                        {parseFloat(item.subtotal || 0).toLocaleString('vi-VN')}
                        ₫
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Payment Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Thông tin thanh toán</Text>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Tổng tiền hàng</Text>
            <Text style={styles.summaryValue}>
              {total.toLocaleString('vi-VN')}₫
            </Text>
          </View>
          <View style={styles.divider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Tổng thanh toán</Text>
            <View style={styles.totalRight}>
              <Text style={styles.finalTotal}>
                {total.toLocaleString('vi-VN')}₫
              </Text>
            </View>
          </View>

          {/* <Text style={styles.termsText}>
            Bằng việc tiến hành đặt mua hàng, bạn đồng ý với{' '}
            <Text style={styles.linkInline}>Điều khoản dịch vụ</Text> và đã xem{' '}
            <Text style={styles.linkInline}>
              Chính sách xử lý dữ liệu cá nhân của Kim Đô
            </Text>
          </Text> */}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Fixed Bottom Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.checkoutButton,
            selectedItems.length === 0 && styles.checkoutButtonDisabled,
          ]}
          onPress={handleProceedToPayment}
          disabled={selectedItems.length === 0}
        >
          <Text style={styles.checkoutButtonText}>Thanh toán</Text>
        </TouchableOpacity>
      </View>

      {/* Custom Alert - Must be rendered last with high zIndex */}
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
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollView: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 14, color: '#6b7280' },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  errorText: {
    fontSize: 16,
    color: '#374151',
    marginTop: 16,
    marginBottom: 24,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  section: {
    backgroundColor: '#fff',
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  customerName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 6,
  },
  addressText: { fontSize: 14, color: '#374151', flex: 1, fontWeight: '500' },
  addressDetail: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 10,
    lineHeight: 20,
  },
  phoneRow: { flexDirection: 'row', gap: 12, marginBottom: 10 },
  phone: { fontSize: 14, color: '#6b7280', fontWeight: '500' },
  companyText: { fontSize: 13, color: '#6b7280', marginBottom: 6 },
  vatText: { fontSize: 13, color: '#6b7280', marginBottom: 12 },
  noteInput: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#111827',
    minHeight: 80,
    textAlignVertical: 'top',
    marginTop: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  itemCount: { fontSize: 13, color: '#6b7280' },
  emptyProducts: { paddingVertical: 24, alignItems: 'center' },
  emptyText: { fontSize: 14, color: '#9ca3af' },
  productItem: {
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    marginBottom: 16,
  },
  lastProductItem: { borderBottomWidth: 0, marginBottom: 0, paddingBottom: 0 },
  productInfo: { flex: 1 },
  productName: {
    fontSize: 15,
    color: '#111827',
    fontWeight: '500',
    lineHeight: 20,
    marginBottom: 8,
  },
  productPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  priceGroup: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  productPrice: { fontSize: 15, fontWeight: '600', color: Colors.primary },
  unitText: { fontSize: 13, color: '#6b7280' },
  productQuantity: { fontSize: 13, color: '#6b7280', fontWeight: '500' },
  subtotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  subtotalLabel: { fontSize: 13, color: '#6b7280' },
  subtotalValue: { fontSize: 15, fontWeight: '700', color: '#111827' },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  summaryLabel: { fontSize: 14, color: '#6b7280' },
  summaryValue: { fontSize: 14, color: '#111827', fontWeight: '500' },
  divider: { height: 1, backgroundColor: '#e5e7eb', marginVertical: 12 },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  totalLabel: { fontSize: 16, fontWeight: '700', color: '#111827' },
  totalRight: { flexDirection: 'row', alignItems: 'center' },
  finalTotal: { fontSize: 20, fontWeight: 'bold', color: Colors.primary },
  termsText: { fontSize: 12, color: '#6b7280', lineHeight: 18, marginTop: 8 },
  linkInline: { color: Colors.primary, fontWeight: '500' },
  footer: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8,
  },
  checkoutButton: {
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  checkoutButtonDisabled: { backgroundColor: '#9ca3af' },
  checkoutButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  alertWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
});
