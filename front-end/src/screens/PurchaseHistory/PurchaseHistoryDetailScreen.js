import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  Linking,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import Colors from '../../style/Colors';
import { AuthService } from '../../services/authService';
import { API_CONFIG } from '../../constant/ApiConfig';

// ============================================================================
// STATUS CONFIGURATIONS
// ============================================================================
const STATUS_CONFIGS = {
  pending: {
    label: 'Chờ xử lý',
    color: '#F59E0B',
    bgColor: '#FEF3C7',
    icon: 'time-outline',
    description: 'Đơn hàng đang chờ xử lý',
  },
  delivering: {
    label: 'Đang giao',
    color: '#8B5CF6',
    bgColor: '#F3E8FF',
    icon: 'bicycle-outline',
    description: 'Đơn hàng đang được giao',
  },
  completed: {
    label: 'Hoàn thành',
    color: '#10B981',
    bgColor: '#D1FAE5',
    icon: 'checkmark-circle-outline',
    description: 'Đơn hàng đã giao thành công',
  },
  delivery_failed: {
    label: 'Giao thất bại',
    color: '#EF4444',
    bgColor: '#FEE2E2',
    icon: 'close-circle-outline',
    description: 'Đơn hàng giao không thành công',
  },
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================
const formatCurrency = (amount) => {
  const num = parseFloat(amount) || 0;
  return num.toLocaleString('vi-VN') + 'đ';
};

const formatDateTime = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const dateStr = date.toLocaleDateString('vi-VN');
  const timeStr = date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${dateStr} ${timeStr}`;
};

const getPaymentStatusText = (status) => {
  const map = {
    chuathanhtoan: 'Chưa thanh toán',
    paid: 'Đã thanh toán',
    partial: 'Thanh toán một phần',
  };
  return map[status] || 'Chưa xác định';
};

const decodeHtml = (html) => {
  if (!html) return '';
  return html
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&sol;/g, '/')
    .replace(/&agrave;/g, 'à')
    .replace(/<[^>]*>/g, '');
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================
const PurchaseHistoryDetailScreen = ({ route, navigation }) => {
  const { orderId } = route.params;
  
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrderDetail();
  }, [orderId]);

  const fetchOrderDetail = async () => {
    try {
      setLoading(true);
      
      const token = await AuthService.getAuthToken();
      if (!token) {
        Alert.alert('Lỗi', 'Vui lòng đăng nhập lại');
        navigation.replace('Login');
        return;
      }

      const response = await fetch(
        API_CONFIG.PURCHASE_HISTORY.DETAIL(orderId),
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        Alert.alert('Phiên đăng nhập hết hạn', 'Vui lòng đăng nhập lại');
        navigation.replace('Login');
        return;
      }

      const result = await response.json();

      if (result.success && result.data) {
        setOrder(result.data);
      } else {
        Alert.alert('Lỗi', result.message || 'Không thể tải chi tiết đơn hàng');
        navigation.goBack();
      }
    } catch (error) {
      console.error('Fetch order detail error:', error);
      Alert.alert('Lỗi', 'Không thể tải chi tiết đơn hàng');
    } finally {
      setLoading(false);
    }
  };

  const getStatusConfig = (saleStatus) => {
    return STATUS_CONFIGS[saleStatus] || STATUS_CONFIGS.pending;
  };

  const handleCallSales = () => {
    if (order?.sales_phone) {
      Linking.openURL(`tel:${order.sales_phone}`);
    } else {
      Alert.alert('Thông báo', 'Không có thông tin liên hệ');
    }
  };

  // Loading state
  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
        <View style={styles.headerWrapper}>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Chi tiết đơn hàng</Text>
          <View style={styles.headerIconButton} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Empty state
  if (!order) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
        <View style={styles.headerWrapper}>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Chi tiết đơn hàng</Text>
          <View style={styles.headerIconButton} />
        </View>
        <View style={styles.loadingContainer}>
          <Icon name="alert-circle-outline" size={60} color="#EF4444" />
          <Text style={styles.loadingText}>Không tìm thấy đơn hàng</Text>
        </View>
      </SafeAreaView>
    );
  }

  const statusConfig = getStatusConfig(order.sale_status);
  
  // Calculate subtotal from purchased_items
  const subtotal = (order.purchased_items || []).reduce((sum, item) => {
    return sum + (parseFloat(item.unit_price) * parseFloat(item.quantity));
  }, 0);

  const hasPromotions = order.has_product_promotions || order.has_batch_date_promotions || order.has_order_promotions;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
      
      {/* Header */}
      <View style={styles.headerWrapper}>
        <TouchableOpacity
          style={styles.headerIconButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chi tiết đơn hàng</Text>
        <View style={styles.headerIconButton} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Status Card */}
        <View style={styles.statusCard}>
          <View style={[styles.statusBadge, { backgroundColor: statusConfig.bgColor }]}>
            <Icon name={statusConfig.icon} size={20} color={statusConfig.color} />
            <Text style={[styles.statusText, { color: statusConfig.color }]}>
              {order.status_label || statusConfig.label}
            </Text>
          </View>
          <Text style={styles.statusDescription}>{statusConfig.description}</Text>
        </View>

        {/* Order Info Section */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Icon name="receipt-outline" size={20} color={Colors.primary} />
            <Text style={styles.sectionTitle}>Thông tin đơn hàng</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Mã đơn hàng</Text>
            <Text style={styles.infoValue}>{order.reference_no}</Text>
          </View>
          <View style={styles.infoDivider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Thời gian đặt</Text>
            <Text style={styles.infoValue}>{formatDateTime(order.date)}</Text>
          </View>
          <View style={styles.infoDivider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Trạng thái</Text>
            <View style={styles.infoStatusBadge}>
              <Text style={styles.infoStatusText}>
                {order.status_label || statusConfig.label}
              </Text>
            </View>
          </View>
          <View style={styles.infoDivider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Thanh toán</Text>
            <Text style={styles.infoValue}>{getPaymentStatusText(order.payment_status)}</Text>
          </View>
        </View>

        {/* Customer Info Section */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Icon name="location-outline" size={20} color={Colors.primary} />
            <Text style={styles.sectionTitle}>Thông tin giao hàng</Text>
          </View>

          <Text style={styles.addressName}>{order.customer_name}</Text>
          {order.customer_phone && (
            <Text style={styles.addressPhone}>{order.customer_phone}</Text>
          )}
          <Text style={styles.addressDetail}>{order.customer_address}</Text>
        </View>

        {/* Sales Info Section */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Icon name="person-outline" size={20} color={Colors.primary} />
            <Text style={styles.sectionTitle}>Thông tin bán hàng</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Nhân viên</Text>
            <Text style={styles.infoValue}>{order.sales_name || 'N/A'}</Text>
          </View>
          {order.sales_phone && (
            <>
              <View style={styles.infoDivider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>SĐT</Text>
                <TouchableOpacity onPress={handleCallSales}>
                  <Text style={[styles.infoValue, { color: Colors.primary }]}>
                    {order.sales_phone}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Kho xuất</Text>
            <Text style={styles.infoValue}>{order.warehouse_name}</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Công ty</Text>
            <Text style={styles.infoValue}>{order.biller_name}</Text>
          </View>
        </View>

        {/* Products Section */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Icon name="cube-outline" size={20} color={Colors.primary} />
            <Text style={styles.sectionTitle}>
              Sản phẩm ({order.total_purchased_items || order.purchased_items?.length || 0})
            </Text>
          </View>

          {(order.purchased_items || []).map((item, index) => (
            <View key={item.id || index}>
              {index > 0 && <View style={styles.productDividerThick} />}
              
              <View style={styles.productItemDetailed}>
                {/* Product Header */}
                <View style={styles.productHeader}>
                  <Text style={styles.productCode}>{item.product_code}</Text>
                  <Text style={styles.productNameDetail}>{item.product_name}</Text>
                </View>

                {/* Product Details Grid */}
                <View style={styles.productDetailsGrid}>
                  <View style={styles.productDetailRow}>
                    <Text style={styles.productDetailLabel}>Đơn giá:</Text>
                    <Text style={styles.productDetailValue}>{formatCurrency(item.unit_price)}</Text>
                  </View>
                  <View style={styles.productDetailRow}>
                    <Text style={styles.productDetailLabel}>Số lượng:</Text>
                    <Text style={styles.productDetailValue}>
                      {parseInt(item.quantity)} {item.product_unit_code}
                    </Text>
                  </View>
                  {parseFloat(item.item_discount) > 0 && (
                    <View style={styles.productDetailRow}>
                      <Text style={styles.productDetailLabel}>Giảm giá:</Text>
                      <Text style={[styles.productDetailValue, { color: '#EF4444' }]}>
                        -{formatCurrency(item.item_discount)}
                      </Text>
                    </View>
                  )}
                  <View style={styles.productDetailRow}>
                    <Text style={styles.productDetailLabel}>Thuế:</Text>
                    <Text style={styles.productDetailValue}>{formatCurrency(item.item_tax)}</Text>
                  </View>
                  <View style={styles.productDetailRow}>
                    <Text style={styles.productDetailLabelBold}>Thành tiền:</Text>
                    <Text style={styles.productDetailValueBold}>{formatCurrency(item.subtotal)}</Text>
                  </View>
                </View>

                {/* Product Promotions */}
                {item.promotions && item.promotions.length > 0 && item.promotions.map((promo, pIndex) => (
                  <View key={pIndex} style={styles.productPromotionBox}>
                    <Text style={styles.productPromotionTitle}>
                      🎁 {promo.promotion_name}
                    </Text>
                    <View style={styles.promotionDetailRow}>
                      <Text style={styles.promotionBullet}>•</Text>
                      <Text style={styles.promotionDetailText}>
                        Mã: {promo.promotion_code}
                      </Text>
                    </View>
                    <View style={styles.promotionDetailRow}>
                      <Text style={styles.promotionBullet}>•</Text>
                      <Text style={styles.promotionDetailText}>
                        Giảm: {promo.discount_text}
                      </Text>
                    </View>
                    {promo.gifts && promo.gifts.length > 0 && (
                      <View style={styles.giftBadge}>
                        <Icon name="gift" size={12} color="#10B981" />
                        <Text style={styles.giftBadgeText}>
                          Tặng: {promo.gifts.map(g => `${g.quantity} ${g.product_name}`).join(', ')}
                        </Text>
                      </View>
                    )}
                  </View>
                ))}

                {/* Batch Date Promotions */}
                {item.batch_date_promotions && item.batch_date_promotions.length > 0 && item.batch_date_promotions.map((promo, pIndex) => (
                  <View key={pIndex} style={styles.batchDatePromotionBox}>
                    <View style={styles.batchDatePromotionHeader}>
                      <View style={styles.batchDatePromotionBadge}>
                        <Icon name="calendar" size={10} color="#0891B2" />
                        <Text style={styles.batchDatePromotionBadgeText}>Lô date</Text>
                      </View>
                    </View>
                    <Text style={styles.batchDatePromotionTitle}>
                      {promo.promotion_name}
                    </Text>
                    <View style={styles.promotionDetailRow}>
                      <Text style={styles.promotionBullet}>•</Text>
                      <Text style={styles.batchDatePromotionDetailText}>
                        Giảm: {promo.discount_text}
                      </Text>
                    </View>
                    {promo.gifts && promo.gifts.length > 0 && (
                      <View style={styles.giftBadge}>
                        <Icon name="gift" size={12} color="#10B981" />
                        <Text style={styles.giftBadgeText}>
                          Tặng: {promo.gifts.map(g => `${g.quantity} ${g.product_name}`).join(', ')}
                        </Text>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>

        {/* Order Promotions Section */}
        {order.order_promotions && order.order_promotions.length > 0 && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Icon name="gift-outline" size={20} color="#7C3AED" />
              <Text style={styles.sectionTitle}>Khuyến mãi hóa đơn</Text>
            </View>

            {order.order_promotions.map((promo, index) => (
              <View key={index} style={styles.orderPromotionCard}>
                <View style={styles.orderPromotionHeader}>
                  <View style={styles.orderPromotionBadge}>
                    <Icon name="gift" size={12} color="#7C3AED" />
                    <Text style={styles.orderPromotionBadgeText}>KM hóa đơn</Text>
                  </View>
                </View>
                <Text style={styles.orderPromotionName}>{promo.promotion_name}</Text>
                <Text style={styles.orderPromotionCode}>Mã: {promo.promotion_code}</Text>
                
                {parseFloat(promo.discount_total) > 0 && (
                  <View style={styles.orderPromotionDiscountRow}>
                    <Icon name="pricetag" size={14} color="#10B981" />
                    <Text style={styles.orderPromotionDiscountText}>
                      Giảm: {promo.discount_text}
                    </Text>
                  </View>
                )}

                {promo.gifts && promo.gifts.length > 0 && (
                  <View style={styles.orderPromotionGiftsContainer}>
                    <Text style={styles.orderPromotionGiftsTitle}>Quà tặng:</Text>
                    {promo.gifts.map((gift, gIndex) => (
                      <View key={gIndex} style={styles.orderPromotionGiftItem}>
                        <Text style={styles.giftEmoji}>🎁</Text>
                        <Text style={styles.orderPromotionGiftText}>
                          {gift.quantity}x {gift.product_name}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Gift Items Section */}
        {order.gift_items && order.gift_items.length > 0 && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Icon name="gift-outline" size={20} color="#10B981" />
              <Text style={styles.sectionTitle}>Quà tặng ({order.total_gift_items || order.gift_items.length})</Text>
            </View>

            <View style={styles.giftSectionHeader}>
              <Icon name="gift" size={16} color="#10B981" />
              <Text style={styles.giftSectionTitle}>Danh sách quà tặng</Text>
            </View>

            {order.gift_items.map((gift, index) => (
              <View key={index}>
                {index > 0 && <View style={styles.giftItemDivider} />}
                <View style={styles.giftItemRow}>
                  <View style={styles.giftItemLeft}>
                    <View style={styles.giftIconWrapper}>
                      <Text style={styles.giftEmojiLarge}>🎁</Text>
                    </View>
                    <View style={styles.giftItemInfo}>
                      <Text style={styles.giftItemCode}>{gift.product_code}</Text>
                      <Text style={styles.giftItemName}>{gift.product_name}</Text>
                    </View>
                  </View>
                  <View style={styles.giftItemRight}>
                    <Text style={styles.giftItemQuantity}>x{gift.quantity}</Text>
                    <Text style={styles.giftItemUnit}>{gift.product_unit_code}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Note Section */}
        {order.note && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Icon name="document-text-outline" size={20} color={Colors.primary} />
              <Text style={styles.sectionTitle}>Ghi chú</Text>
            </View>
            <Text style={styles.noteText}>{decodeHtml(order.note)}</Text>
          </View>
        )}

        {/* Summary Section */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Icon name="calculator-outline" size={20} color={Colors.primary} />
            <Text style={styles.sectionTitle}>Tổng kết đơn hàng</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Tạm tính ({order.total_purchased_items} sản phẩm)</Text>
            <Text style={styles.summaryValue}>{formatCurrency(subtotal)}</Text>
          </View>

          {parseFloat(order.total_product_discount) > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Giảm giá sản phẩm</Text>
              <Text style={[styles.summaryValue, { color: '#EF4444' }]}>
                -{formatCurrency(order.total_product_discount)}
              </Text>
            </View>
          )}

          {parseFloat(order.total_batch_date_discount) > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Giảm giá lô date</Text>
              <Text style={[styles.summaryValue, { color: '#EF4444' }]}>
                -{formatCurrency(order.total_batch_date_discount)}
              </Text>
            </View>
          )}

          {parseFloat(order.total_order_discount) > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Giảm giá hóa đơn</Text>
              <Text style={[styles.summaryValue, { color: '#EF4444' }]}>
                -{formatCurrency(order.total_order_discount)}
              </Text>
            </View>
          )}

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Thuế</Text>
            <Text style={styles.summaryValue}>{formatCurrency(order.total_tax)}</Text>
          </View>

          {parseFloat(order.shipping) > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Phí vận chuyển</Text>
              <Text style={styles.summaryValue}>{formatCurrency(order.shipping)}</Text>
            </View>
          )}

          <View style={styles.totalDivider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Tổng thanh toán</Text>
            <Text style={styles.totalValue}>{formatCurrency(order.grand_total)}</Text>
          </View>

          <View style={[styles.summaryRow, { marginTop: 12 }]}>
            <Text style={styles.summaryLabel}>Đã thanh toán</Text>
            <Text style={[styles.summaryValue, { color: '#10B981' }]}>
              {formatCurrency(order.paid)}
            </Text>
          </View>

          {parseFloat(order.grand_total) - parseFloat(order.paid) > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Còn lại</Text>
              <Text style={[styles.summaryValue, { color: '#EF4444' }]}>
                {formatCurrency(parseFloat(order.grand_total) - parseFloat(order.paid))}
              </Text>
            </View>
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Action Bar */}
      {/* <View style={styles.actionBar}>
        <TouchableOpacity
          style={styles.actionButtonSecondary}
          onPress={handleCallSales}
        >
          <Icon name="call-outline" size={18} color="#6B7280" />
          <Text style={styles.actionButtonSecondaryText}>Liên hệ</Text>
        </TouchableOpacity>

        {order.sale_status === 'completed' && (
          <TouchableOpacity
            style={styles.actionButtonPrimary}
            onPress={() =>
              Alert.alert(
                'Thông báo',
                'Chức năng đang phát triển',
                [{ text: 'OK' }],
                { cancelable: true }
              )
            }
          >
            <Icon name="refresh-outline" size={18} color="#FFF" />
            <Text style={styles.actionButtonPrimaryText}>Mua lại</Text>
          </TouchableOpacity>
        )}
      </View> */}
    </SafeAreaView>
  );
};

// ============================================================================
// STYLES
// ============================================================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  headerWrapper: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerIconButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '600',
    color: '#FFF',
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  // Status Card
  statusCard: {
    backgroundColor: '#FFF',
    margin: 16,
    marginBottom: 12,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
    marginBottom: 12,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
  statusDescription: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
  },
  // Section Card
  sectionCard: {
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  // Info Rows
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  infoStatusBadge: {
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  infoStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8B5CF6',
  },
  infoDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 12,
  },
  // Address
  addressName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
  },
  addressPhone: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 8,
  },
  addressDetail: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 20,
  },
  // Products
  productDividerThick: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 12,
  },
  productItemDetailed: {
    paddingVertical: 8,
  },
  productHeader: {
    marginBottom: 8,
  },
  productCode: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 2,
  },
  productNameDetail: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  productDetailsGrid: {
    backgroundColor: '#F9FAFB',
    padding: 10,
    borderRadius: 6,
    gap: 6,
  },
  productDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productDetailLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  productDetailValue: {
    fontSize: 13,
    fontWeight: '500',
    color: '#111827',
  },
  productDetailLabelBold: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  productDetailValueBold: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
  },
  // Product Promotions
  productPromotionBox: {
    marginTop: 8,
    backgroundColor: '#FFF7ED',
    borderLeftWidth: 3,
    borderLeftColor: '#F97316',
    padding: 10,
    borderRadius: 6,
  },
  productPromotionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#EA580C',
    marginBottom: 6,
  },
  promotionDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 3,
  },
  promotionBullet: {
    fontSize: 13,
    marginRight: 5,
  },
  promotionDetailText: {
    fontSize: 12,
    color: '#9A3412',
    flex: 1,
  },
  giftBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 6,
  },
  giftBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#10B981',
    marginLeft: 4,
  },
  // Batch Date Promotions
  batchDatePromotionBox: {
    marginTop: 8,
    backgroundColor: '#ECFEFF',
    borderLeftWidth: 3,
    borderLeftColor: '#06B6D4',
    padding: 10,
    borderRadius: 6,
  },
  batchDatePromotionHeader: {
    marginBottom: 6,
  },
  batchDatePromotionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#CFFAFE',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  batchDatePromotionBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#0891B2',
    marginLeft: 4,
  },
  batchDatePromotionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0E7490',
    marginBottom: 6,
  },
  batchDatePromotionDetailText: {
    fontSize: 12,
    color: '#155E75',
    flex: 1,
  },
  // Order Promotions
  orderPromotionCard: {
    backgroundColor: '#FAF5FF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E9D5FF',
  },
  orderPromotionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderPromotionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  orderPromotionBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#7C3AED',
    marginLeft: 4,
  },
  orderPromotionName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  orderPromotionCode: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
  },
  orderPromotionDiscountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderPromotionDiscountText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#10B981',
    marginLeft: 6,
  },
  orderPromotionGiftsContainer: {
    backgroundColor: '#FFF',
    borderRadius: 6,
    padding: 10,
    marginTop: 4,
  },
  orderPromotionGiftsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 6,
  },
  orderPromotionGiftItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  giftEmoji: {
    fontSize: 14,
    marginRight: 6,
  },
  orderPromotionGiftText: {
    fontSize: 13,
    color: '#111827',
    flex: 1,
  },
  // Gift Section
  giftSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: '#ECFDF5',
    borderRadius: 6,
    marginBottom: 8,
  },
  giftSectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#10B981',
    marginLeft: 8,
  },
  giftItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  giftItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  giftIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ECFDF5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  giftEmojiLarge: {
    fontSize: 18,
  },
  giftItemInfo: {
    flex: 1,
  },
  giftItemCode: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 2,
  },
  giftItemName: {
    fontSize: 13,
    fontWeight: '500',
    color: '#111827',
  },
  giftItemRight: {
    alignItems: 'flex-end',
  },
  giftItemQuantity: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
  giftItemUnit: {
    fontSize: 11,
    color: '#6B7280',
  },
  giftItemDivider: {
    height: 1,
    backgroundColor: '#ECFDF5',
  },
  // Note
  noteText: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 20,
  },
  // Summary
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '500',
    color: '#111827',
  },
  totalDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 16,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primary,
  },
  // Action Bar
  actionBar: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 5,
  },
  actionButtonPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: 8,
  },
  actionButtonPrimaryText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
    marginLeft: 6,
  },
  actionButtonSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    paddingVertical: 12,
    borderRadius: 8,
  },
  actionButtonSecondaryText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 6,
  },
});

export default PurchaseHistoryDetailScreen;
