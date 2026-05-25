import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../style/Colors';
import AppHeader from '../../components/AppHeader';
import useCart from '../../hooks/useCart';
import { useCustomAlert } from '../../hooks/useCustomAlert';
import CustomAlert from '../../components/CustomAlert';

const CartScreen = ({ navigation }) => {
  console.log('🔵 [CartScreen] Render started');

  const {
    cartItems,
    selectedItemCount,
    selectedTotal,
    allItemsSelected,
    hasSelectedItems,
    loading,
    refreshing,
    onRefresh,
    updateQuantity,
    removeItem,
    toggleItemSelection,
    toggleAllSelection,
  } = useCart();

  const { alertConfig, showAlert, hideAlert } = useCustomAlert();

  console.log('🔵 [CartScreen] Cart data:', {
    cartItems: cartItems,
    selectedItemCount,
    selectedTotal,
    allItemsSelected,
    hasSelectedItems,
    loading,
  });

  const [isFooterExpanded, setIsFooterExpanded] = useState(false);
  const [updatingItems, setUpdatingItems] = useState({});
  const [togglingItems, setTogglingItems] = useState({});
  const updateTimeoutRef = useRef({});
  const lastUpdateTimeRef = useRef({});

  const MIN_UPDATE_INTERVAL = 300;

  useEffect(() => {
    console.log('🔵 [CartScreen] Mounted');
    return () => {
      console.log('🔵 [CartScreen] Unmounted - Cleaning timeouts');
      Object.values(updateTimeoutRef.current).forEach(timeoutId => {
        if (timeoutId) clearTimeout(timeoutId);
      });
    };
  }, []);

  const handleToggleSelection = async (itemId, currentValue) => {
    console.log('🔵 [CartScreen] Toggle selection:', { itemId, currentValue });
    
    if (togglingItems[itemId]) {
      console.log('⏱️ Toggle throttled - already processing');
      return;
    }

    setTogglingItems(prev => ({ ...prev, [itemId]: true }));

    try {
      const result = await toggleItemSelection(itemId, !currentValue);
      console.log('🔵 [CartScreen] Toggle result:', result);
      
      if (!result.success) {
        showAlert('Lỗi', 'Không thể cập nhật', [
          { text: 'Đóng' }
        ]);
      }
      
    } catch (error) {
      console.error('❌ [CartScreen] Toggle selection error:', error);
      showAlert('Lỗi', 'Đã có lỗi xảy ra', [
        { text: 'Đóng' }
      ]);
    } finally {
      setTogglingItems(prev => {
        const newState = { ...prev };
        delete newState[itemId];
        return newState;
      });
    }
  };

  const handleToggleSelectAll = async () => {
    console.log('🔵 [CartScreen] Toggle all selection');
    
    if (togglingItems['all']) {
      console.log('⏱️ Toggle all throttled - already processing');
      return;
    }

    setTogglingItems(prev => ({ ...prev, all: true }));

    try {
      const result = await toggleAllSelection(!allItemsSelected);
      console.log('🔵 [CartScreen] Toggle all result:', result);
      
      if (!result.success) {
        showAlert('Lỗi', 'Không thể cập nhật', [
          { text: 'Đóng' }
        ]);
      }
    } catch (error) {
      console.error('❌ [CartScreen] Toggle all selection error:', error);
      showAlert('Lỗi', 'Đã có lỗi xảy ra', [
        { text: 'Đóng' }
      ]);
    } finally {
      setTogglingItems(prev => {
        const newState = { ...prev };
        delete newState.all;
        return newState;
      });
    }
  };

  const handleUpdateQuantity = async (itemId, currentQuantity, delta) => {
    const newQuantity = currentQuantity + delta;
    console.log('🔵 [CartScreen] Update quantity:', { itemId, currentQuantity, delta, newQuantity });
    
    if (newQuantity < 1) {
      return; // Không cho giảm xuống dưới 1
    }

    const now = Date.now();
    const lastUpdate = lastUpdateTimeRef.current[itemId] || 0;
    
    if (now - lastUpdate < MIN_UPDATE_INTERVAL) {
      console.log('⏱️ Update throttled - too fast');
      return;
    }

    setUpdatingItems(prev => ({ ...prev, [itemId]: true }));
    lastUpdateTimeRef.current[itemId] = now;

    if (updateTimeoutRef.current[itemId]) {
      clearTimeout(updateTimeoutRef.current[itemId]);
    }

    updateTimeoutRef.current[itemId] = setTimeout(async () => {
      try {
        const result = await updateQuantity(itemId, newQuantity);
        console.log('🔵 [CartScreen] Update quantity result:', result);
        if (!result.success) {
          showAlert('Lỗi', 'Không thể cập nhật số lượng', [
            { text: 'Đóng' }
          ]);
        }
      } catch (error) {
        console.error('❌ [CartScreen] Update quantity error:', error);
        showAlert('Lỗi', 'Đã có lỗi xảy ra khi cập nhật', [
          { text: 'Đóng' }
        ]);
      } finally {
        setUpdatingItems(prev => {
          const newState = { ...prev };
          delete newState[itemId];
          return newState;
        });
        delete updateTimeoutRef.current[itemId];
      }
    }, 300);
  };

  const handleRemoveItem = itemId => {
    console.log('🔵 [CartScreen] Remove item:', itemId);
    showAlert(
      'Xóa sản phẩm',
      'Bạn có chắc muốn xóa sản phẩm này khỏi giỏ hàng?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          // style: 'destructive',
          onPress: async () => {
            const result = await removeItem(itemId);
            console.log('🔵 [CartScreen] Remove item result:', result);
            if (!result.success) {
              showAlert('Lỗi', 'Không thể xóa sản phẩm', [
                { text: 'Đóng' }
              ]);
            }
          },
        },
      ],
    );
  };

  const handleCheckout = () => {
    console.log('🔵 [CartScreen] Checkout clicked');
    
    if (!hasSelectedItems) {
      showAlert('Thông báo', 'Vui lòng chọn sản phẩm để thanh toán', [
        { text: 'OK' }
      ]);
      return;
    }

    const selectedCartItems = cartItems.filter(item => item.is_selected);
    console.log('🔵 [CartScreen] Selected items for checkout:', selectedCartItems.length);
    
    navigation.navigate('OrderConfirmation', {
      selectedItems: selectedCartItems,
      totalAmount: selectedTotal,
    });
  };

  // Loading state
  if (loading && cartItems.length === 0) {
    console.log('🔵 [CartScreen] Rendering loading state');
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
        <AppHeader
          title="Giỏ hàng"
          onBack={() => navigation.goBack()}
          showBack={true}
          backgroundColor={Colors.primary}
          titleColor="#FFF"
          height={60}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải giỏ hàng...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Empty cart
  if (cartItems.length === 0) {
    console.log('🔵 [CartScreen] Rendering empty state');
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
        <AppHeader
          title="Giỏ hàng"
          onBack={() => navigation.goBack()}
          showBack={true}
          backgroundColor={Colors.primary}
          titleColor="#FFF"
          height={60}
        />
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconContainer}>
            <Icon name="cart-outline" size={72} color="#60a5fa" />
          </View>
          <Text style={styles.emptyTitle}>Giỏ hàng trống</Text>
          <Text style={styles.emptySubtitle}>
            Hãy thêm một vài sản phẩm để bắt đầu đơn hàng.
          </Text>
          <TouchableOpacity
            style={styles.shopNowButton}
            onPress={() => navigation.navigate('MainTabs')}
          >
            <Text style={styles.shopNowText}>Khám phá ngay</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Main cart view
  console.log('🔵 [CartScreen] Rendering main cart view with', cartItems.length, 'items');

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
      <AppHeader
        title="Giỏ hàng"
        onBack={() => navigation.goBack()}
        showBack={true}
        backgroundColor={Colors.primary}
        titleColor="#FFF"
        height={60}
      />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentInner}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Select All */}
        <View style={styles.selectAllCard}>
          <TouchableOpacity
            style={styles.selectAllButton}
            onPress={handleToggleSelectAll}
            disabled={togglingItems['all']}
          >
            <View style={[styles.checkbox, allItemsSelected && styles.checkboxActive]}>
              {togglingItems['all'] ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                allItemsSelected && <Icon name="checkmark" size={14} color="#FFF" />
              )}
            </View>
            <Text style={styles.selectAllText}>
              Chọn tất cả ({cartItems.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('MainTabs')}>
            <Text style={styles.linkText}>Tiếp tục mua sắm</Text>
          </TouchableOpacity>
        </View>

        {/* Cart Items */}
        {cartItems.map((item, index) => {
          console.log(`🔵 [CartScreen] Rendering item ${index}:`, {
            id: item.id,
            product_name: item.product_name,
            price: item.price,
            quantity: item.quantity,
            unit_name: item.unit_name,
            is_selected: item.is_selected,
            subtotal: item.subtotal,
          });

          // ✅ CRITICAL: Validate all values before rendering
          const itemId = item.id;
          const productName = item.product_name || 'Sản phẩm';
          const price = parseFloat(item.price || 0);
          const quantity = parseInt(item.quantity || 0);
          const unitName = item.unit_name || '';
          const isSelected = Boolean(item.is_selected);
          const subtotal = parseFloat(item.subtotal || 0);

          console.log(`🔵 [CartScreen] Item ${index} validated:`, {
            itemId,
            productName,
            price,
            quantity,
            unitName,
            isSelected,
            subtotal,
          });

          return (
            <View key={itemId} style={styles.cartCard}>
              <View style={styles.cartItemRow}>
                <TouchableOpacity
                  style={styles.checkboxContainer}
                  onPress={() => handleToggleSelection(itemId, isSelected)}
                  disabled={togglingItems[itemId]}
                >
                  <View
                    style={[
                      styles.checkbox,
                      isSelected && styles.checkboxActive,
                    ]}
                  >
                    {togglingItems[itemId] ? (
                      <ActivityIndicator size="small" color="#FFF" />
                    ) : (
                      isSelected && (
                        <Icon name="checkmark" size={14} color="#FFF" />
                      )
                    )}
                  </View>
                </TouchableOpacity>

                {/* Product Info */}
                <View style={styles.productInfo}>
                  <View style={styles.productNameRow}>
                    <Text style={styles.productName} numberOfLines={2}>
                      {productName}
                    </Text>
                    {/* Delete Button - Nhỏ gọn, góc phải */}
                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => handleRemoveItem(itemId)}
                      disabled={loading}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Icon name="trash-outline" size={16} color="#9ca3af" />
                    </TouchableOpacity>
                  </View>

                  {/* Price & Unit */}
                  <View style={styles.priceRow}>
                    <View style={styles.priceWithUnit}>
                      <Text style={styles.price}>
                        {price.toLocaleString('vi-VN')}đ
                      </Text>
                      {unitName ? (
                        <>
                          <Text style={styles.unitDivider}>/</Text>
                          <Text style={styles.unitText}>{unitName}</Text>
                        </>
                      ) : null}
                    </View>
                  </View>

                  {/* Quantity & Subtotal */}
                  <View style={styles.quantityRow}>
                    <View style={styles.quantityControl}>
                      <TouchableOpacity
                        style={[
                          styles.quantityButton,
                          (updatingItems[itemId] || loading || quantity <= 1) && styles.quantityButtonDisabled
                        ]}
                        onPress={() => handleUpdateQuantity(itemId, quantity, -1)}
                        disabled={updatingItems[itemId] || loading || quantity <= 1}
                      >
                        {updatingItems[itemId] ? (
                          <ActivityIndicator size="small" color="#6b7280" />
                        ) : (
                          <Icon
                            name="remove"
                            size={18}
                            color={quantity <= 1 ? '#d1d5db' : '#4b5563'}
                          />
                        )}
                      </TouchableOpacity>
                      <Text style={styles.quantity}>
                        {quantity}
                        {unitName ? (
                          <Text style={styles.quantityUnit}> {unitName}</Text>
                        ) : null}
                      </Text>
                      <TouchableOpacity
                        style={[
                          styles.quantityButton,
                          (updatingItems[itemId] || loading) && styles.quantityButtonDisabled
                        ]}
                        onPress={() => handleUpdateQuantity(itemId, quantity, 1)}
                        disabled={updatingItems[itemId] || loading}
                      >
                        {updatingItems[itemId] ? (
                          <ActivityIndicator size="small" color="#6b7280" />
                        ) : (
                          <Icon name="add" size={18} color="#4b5563" />
                        )}
                      </TouchableOpacity>
                    </View>

                    <View style={styles.subtotalContainer}>
                      <Text style={styles.subtotalLabel}>Tổng: </Text>
                      <Text style={styles.subtotalValue}>
                        {subtotal.toLocaleString('vi-VN')}đ
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          );
        })}

        {/* Notice */}
        <View style={styles.noticeCard}>
          <Text style={styles.noticeText}>
            Bằng việc đặt mua hàng, bạn đồng ý với{' '}
            <Text style={styles.noticeLink}>Điều khoản dịch vụ</Text> và{' '}
            <Text style={styles.noticeLink}>Chính sách bảo mật</Text> của Kim Đô.
          </Text>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.footerCard}>
          {/* Expanded Details */}
          {isFooterExpanded && (
            <View style={styles.footerDetail}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>
                  Tổng tiền ({selectedItemCount} sản phẩm)
                </Text>
                <Text style={styles.detailValue}>
                  {selectedTotal.toLocaleString('vi-VN')}đ
                </Text>
              </View>

              <View style={[styles.detailRow, { marginTop: 6 }]}>
                <Text style={styles.detailLabelStrong}>Thành tiền</Text>
                <Text style={styles.detailTotalBlue}>
                  {selectedTotal.toLocaleString('vi-VN')}đ
                </Text>
              </View>
            </View>
          )}

          {/* Summary Row */}
          <View style={styles.footerSummaryRow}>
            <View style={styles.footerPriceBlock}>
              <Text style={styles.summaryLabel}>Thành tiền</Text>
              <View style={styles.summaryPriceRow}>
                <Text style={styles.summaryTotalBlue}>
                  {selectedTotal.toLocaleString('vi-VN')}đ
                </Text>
                <TouchableOpacity
                  style={styles.arrowToggle}
                  onPress={() => setIsFooterExpanded(prev => !prev)}
                >
                  <Icon
                    name={
                      isFooterExpanded
                        ? 'chevron-up-outline'
                        : 'chevron-down-outline'
                    }
                    size={16}
                    color="#6B7280"
                  />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.checkoutButton,
                (!hasSelectedItems || loading) && styles.checkoutButtonDisabled,
              ]}
              disabled={!hasSelectedItems || loading}
              onPress={handleCheckout}
            >
              <Text style={styles.checkoutText}>
                {loading ? 'Đang xử lý...' : 'Mua hàng'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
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
};


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  content: {
    flex: 1,
  },
  contentInner: {
    paddingHorizontal: 12,
    paddingTop: 10,
  },

  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
  },

  // Empty State
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyIconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  shopNowButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 999,
  },
  shopNowText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },

  // Select All
  selectAllCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  selectAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#d1d5db',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  checkboxActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  selectAllText: {
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  linkText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '500',
  },

  // Cart Item
  cartCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cartItemRow: {
    flexDirection: 'row',
  },
  checkboxContainer: {
    justifyContent: 'flex-start',
    paddingTop: 6,
    marginRight: 12,
  },
  productInfo: {
    flex: 1,
  },
  productNameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  productName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: '#111827',
    lineHeight: 20,
    marginRight: 8,
  },
  // Delete Button - Nhỏ gọn, không phô trương
  deleteButton: {
    padding: 4,
    opacity: 0.6,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  priceWithUnit: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  price: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.primary,
  },
  unitDivider: {
    fontSize: 14,
    color: '#9ca3af',
    marginHorizontal: 3,
  },
  unitText: {
    fontSize: 13,
    color: '#6b7280',
    fontWeight: '500',
  },

  quantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
  },
  quantityButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityButtonDisabled: {
    opacity: 0.5,
  },
  quantity: {
    minWidth: 36,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  quantityUnit: {
    fontSize: 11,
    fontWeight: '400',
    color: '#6b7280',
  },
  subtotalContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  subtotalLabel: {
    fontSize: 13,
    color: '#6b7280',
  },
  subtotalValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },

  // Notice
  noticeCard: {
    backgroundColor: '#e5f2ff',
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  noticeText: {
    fontSize: 12,
    color: '#4b5563',
    lineHeight: 18,
  },
  noticeLink: {
    color: Colors.primary,
    fontWeight: '600',
  },
  bottomSpace: {
    height: 180,
  },

  // Footer
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  footerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
  },

  // Footer Detail
  footerDetail: {
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  detailLabel: {
    fontSize: 13,
    color: '#4b5563',
  },
  detailLabelStrong: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 13,
    color: '#111827',
  },
  detailTotalBlue: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primary,
  },

  // Summary Row
  footerSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 4,
  },
  footerPriceBlock: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 2,
  },
  summaryPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryTotalBlue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primary,
  },
  arrowToggle: {
    paddingHorizontal: 4,
    paddingVertical: 4,
    marginLeft: 4,
  },

  checkoutButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
    marginLeft: 8,
  },
  checkoutButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  checkoutText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
});

export default CartScreen;