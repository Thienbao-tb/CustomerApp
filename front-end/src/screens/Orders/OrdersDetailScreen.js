
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation, useRoute } from '@react-navigation/native';
import Colors from '../../style/Colors';
import { AuthService } from '../../services/authService';
import { API_CONFIG } from '../../constant/ApiConfig';
import CustomAlert from '../../components/CustomAlert';
import { useCustomAlert } from '../../hooks/useCustomAlert';

const MyOrdersDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { alertConfig, showAlert, hideAlert } = useCustomAlert();

  // THAY ĐỔI: Nhận order_type và id từ params thay vì toàn bộ object
  const { order_type, id } = route.params;

  console.log('=== ORDER DETAIL PARAMS ===');
  console.log('Order Type:', order_type);
  console.log('Order ID:', id);
  console.log('===========================');

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authToken, setAuthToken] = useState(null);
  const [canEdit, setCanEdit] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);

  // Load auth token
  useEffect(() => {
    loadAuthToken();
  }, []);

  const loadAuthToken = async () => {
    try {
      const token = await AuthService.getAuthToken();
      if (!token) {
        showAlert('Chưa đăng nhập', 'Vui lòng đăng nhập để xem đơn hàng', [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]);
        return;
      }
      setAuthToken(token);
    } catch (error) {
      console.error('Error loading auth token:', error);
      showAlert('Lỗi', 'Không thể xác thực. Vui lòng đăng nhập lại.');
    }
  };

  // THAY ĐỔI: Fetch order detail từ API
  useEffect(() => {
    if (authToken && order_type && id) {
      fetchOrderDetail();
    }
  }, [authToken, order_type, id]);

  const fetchOrderDetail = async () => {
    try {
      setLoading(true);

      const url = API_CONFIG.ORDER.DETAIL(order_type, id);
      console.log('Fetching order detail:', url);

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
      });

      if (response.status === 401) {
        showAlert('Phiên đăng nhập hết hạn', 'Vui lòng đăng nhập lại', [
          {
            text: 'Đăng nhập',
            onPress: async () => {
              await AuthService.logout();
              navigation.navigate('Login');
            },
          },
        ]);
        return;
      }

      const result = await response.json();
      console.log('Order detail response:', JSON.stringify(result, null, 2));

      if (result.success && result.data) {
        // Transform the API response to match the expected structure
        const transformedOrder = {
          ...result.data,
          // Format date
          date: result.data.date,
          // Calculate item count
          itemCount: result.data.order_type === 'erp'
            ? (result.data.total_purchased_items || 0)
            : (result.data.items?.length || 0),
          // Map status for ERP orders
          status: result.data.order_type === 'erp'
            ? (() => {
                const statusMap = {
                  pending: 'processing',
                  delivering: 'shipping',
                  completed: 'delivered',
                  failed: 'cancelled',
                  delivery_failed: 'cancelled',
                };
                return statusMap[result.data.sale_status] || 'processing';
              })()
            : result.data.sync_status === 'pending' ? 'draft' : 'new',
          // Use grand_total for ERP orders, otherwise calculate
          total: result.data.order_type === 'erp'
            ? parseFloat(result.data.grand_total || 0)
            : parseFloat(result.data.grand_total || result.data.total || 0),
          // Add camelCase aliases for customer fields
          customerName: result.data.customer_name,
          customerPhone: result.data.customer_phone,
          customerAddress: result.data.customer_address,
          warehouseName: result.data.warehouse_name,
        };

        setOrder(transformedOrder);
        setCanEdit(result.data.canEdit || false);
      } else {
        showAlert(
          'Lỗi',
          result.message || 'Không thể tải chi tiết đơn hàng',
          [
            {
              text: 'OK',
              onPress: () => navigation.goBack(),
            },
          ],
        );
      }
    } catch (error) {
      console.error('Error fetching order detail:', error);
      showAlert('Lỗi', 'Không thể kết nối đến server', [
        {
          text: 'OK',
          onPress: () => navigation.goBack(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Kiểm tra thời gian countdown và cập nhật canEdit
  useEffect(() => {
    if (order && order.status === 'draft' && order.scheduledSyncAt) {
      const updateTimer = () => {
        const now = new Date();
        const scheduledTime = new Date(order.scheduledSyncAt);
        const diffMs = scheduledTime - now;
        const diffMinutes = Math.floor(diffMs / 60000);
        const remaining = diffMinutes > 0 ? diffMinutes : 0;

        setTimeRemaining(remaining);

        const isCountdownExpired = scheduledTime <= now;
        setCanEdit(!isCountdownExpired);
      };

      updateTimer();
      const interval = setInterval(updateTimer, 60000);

      return () => clearInterval(interval);
    }
  }, [order]);

  const getOrderStatusConfig = status => {
    const configs = {
      draft: {
        label: 'Đơn tạm',
        color: '#8B5CF6',
        bgColor: '#F5F3FF',
        icon: 'document-text-outline',
      },
      new: {
        label: 'Đơn mới',
        color: '#3B82F6',
        bgColor: '#EFF6FF',
        icon: 'receipt-outline',
      },
      processing: {
        label: 'Đang xử lý',
        color: '#F59E0B',
        bgColor: '#FEF3C7',
        icon: 'time-outline',
      },
      shipping: {
        label: 'Đang giao',
        color: '#8B5CF6',
        bgColor: '#F3E8FF',
        icon: 'bicycle-outline',
      },
      delivered: {
        label: 'Thành công',
        color: '#10B981',
        bgColor: '#D1FAE5',
        icon: 'checkmark-circle-outline',
      },
      cancelled: {
        label: 'Thất bại',
        color: '#EF4444',
        bgColor: '#FEE2E2',
        icon: 'close-circle-outline',
      },
    };
    return configs[status] || configs.new;
  };

  const handleEditOrder = () => {
    if (!canEdit) {
      showAlert(
        'Không thể chỉnh sửa',
        'Đơn hàng đã hết thời gian chỉnh sửa và đang được xử lý.',
        [{ text: 'OK' }],
      );
      return;
    }

    showAlert('Chỉnh sửa đơn hàng', 'Bạn có muốn chỉnh sửa đơn hàng này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Chỉnh sửa',
        onPress: () => {
          navigation.navigate('OrdersEdit', { order });
        },
      },
    ]);
  };

  const handleCancelOrder = async () => {
    if (!authToken) {
      showAlert('Lỗi', 'Vui lòng đăng nhập lại');
      return;
    }

    showAlert('Hủy đơn hàng', 'Bạn có chắc chắn muốn hủy đơn hàng này?', [
      { text: 'Không', style: 'cancel' },
      {
        text: 'Hủy đơn',
        onPress: async () => {
          try {
            setLoading(true);

            const url = API_CONFIG.ORDER.CANCEL(order.id);
            console.log('Cancelling order:', url);

            const response = await fetch(url, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${authToken}`,
              },
            });

            const result = await response.json();

            if (response.status === 401) {
              showAlert('Phiên đăng nhập hết hạn', 'Vui lòng đăng nhập lại', [
                {
                  text: 'Đăng nhập',
                  onPress: async () => {
                    await AuthService.logout();
                    navigation.navigate('Login');
                  },
                },
              ]);
              return;
            }

            if (result.success) {
              showAlert('Thành công', 'Đơn hàng đã được hủy', [
                {
                  text: 'OK',
                  onPress: () => navigation.goBack(),
                },
              ]);
            } else {
              showAlert('Lỗi', result.message || 'Không thể hủy đơn hàng');
            }
          } catch (error) {
            console.error('Error canceling order:', error);
            showAlert('Lỗi', 'Không thể kết nối đến server');
          } finally {
            setLoading(false);
          }
        },
      },
    ]);
  };

  // Loading state
  if (loading || !order) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

        <View style={styles.headerWrapper}>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="chevron-back" size={22} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Chi tiết đơn hàng</Text>
          <View style={styles.headerIconButton} />
        </View>

        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải chi tiết đơn hàng...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const statusConfig = getOrderStatusConfig(order.status);

  // Tính tổng phụ - xử lý cho cả ERP và Customer orders
  const subtotal = order.purchased_items
    ? order.purchased_items.reduce((sum, item) => {
        const itemTotal =
          parseFloat(item.real_unit_price || item.unit_price || 0) *
          parseFloat(item.quantity || 0);
        return sum + itemTotal;
      }, 0)
    : order.items
    ? order.items.reduce((sum, item) => {
        const itemTotal = item.price * item.quantity;
        return sum + itemTotal;
      }, 0)
    : 0;

  const shipping = order.shipping
    ? parseFloat(order.shipping)
    : 0;
  const discount = order.total_discount
    ? parseFloat(order.total_discount)
    : 0;
  const tax = order.total_tax
    ? parseFloat(order.total_tax)
    : 0;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      <View style={styles.headerWrapper}>
        <TouchableOpacity
          style={styles.headerIconButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="chevron-back" size={22} color="#FFF" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Chi tiết đơn hàng</Text>

        <View style={styles.headerIconButton} />
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Trạng thái đơn hàng */}
        <View style={styles.statusCard}>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: statusConfig.bgColor },
            ]}
          >
            <Icon
              name={statusConfig.icon}
              size={24}
              color={statusConfig.color}
            />
            <Text style={[styles.statusText, { color: statusConfig.color }]}>
              {statusConfig.label}
            </Text>
          </View>

          <Text style={styles.statusDescription}>
            {order.status === 'draft' &&
              (canEdit
                ? 'Đơn hàng đang chờ xác nhận và có thể chỉnh sửa'
                : 'Đơn hàng đã hết thời gian chỉnh sửa và đang được xử lý')}
            {order.status === 'new' && 'Đơn hàng đã được tiếp nhận'}
            {order.status === 'processing' &&
              'Đơn hàng đang được xử lý và chuẩn bị'}
            {order.status === 'shipping' && 'Đơn hàng đang được giao đến bạn'}
            {order.status === 'delivered' && 'Đơn hàng đã được giao thành công'}
            {order.status === 'cancelled' && 'Đơn hàng đã bị hủy'}
          </Text>
        </View>

        {/* Thông tin đơn hàng */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Icon name="information-circle-outline" size={20} color="#111827" />
            <Text style={styles.sectionTitle}>Thông tin đơn hàng</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Mã đơn hàng:</Text>
            <Text style={styles.infoValue}>
              #{order.erp_reference_no || order.reference_no}
            </Text>
          </View>

          <View style={styles.infoDivider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Ngày tạo:</Text>
            <Text style={styles.infoValue}>{order.date}</Text>
          </View>

          <View style={styles.infoDivider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Số sản phẩm:</Text>
            <Text style={styles.infoValue}>{order.itemCount} sản phẩm</Text>
          </View>

          {order.status === 'draft' && (
            <>
              <View style={styles.infoDivider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Trạng thái:</Text>
                <View style={styles.infoStatusBadge}>
                  <Text style={styles.infoStatusText}>
                    {canEdit ? 'Có thể chỉnh sửa' : 'Không thể chỉnh sửa'}
                  </Text>
                </View>
              </View>
            </>
          )}

          {order.warehouseName && (
            <>
              <View style={styles.infoDivider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Kho hàng:</Text>
                <Text style={styles.infoValue}>{order.warehouseName}</Text>
              </View>
            </>
          )}
        </View>

        {/* Danh sách sản phẩm */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Icon name="cube-outline" size={20} color="#111827" />
            <Text style={styles.sectionTitle}>Sản phẩm đã đặt</Text>
          </View>

          {order.order_type === 'erp'
            ? (
                <>
                  {/* Render purchased items */}
                  {order.purchased_items?.map((item, index) => {
                    const hasPromotion =
                      (item.promotions &&
                        item.promotions.length > 0 &&
                        (parseFloat(item.item_discount) > 0 ||
                          item.promotions.some(p => p.gifts && p.gifts.length > 0))) ||
                      (item.batch_date_promotions &&
                        item.batch_date_promotions.length > 0);

                    return (
                      <View key={`purchased-${index}`}>
                        <View style={styles.productItemDetailed}>
                          <View style={styles.productHeader}>
                            <Text style={styles.productCode}>
                              {item.product_code}
                            </Text>
                            <Text style={styles.productNameDetail}>
                              {item.product_name}
                            </Text>
                          </View>

                          <View style={styles.productDetailsGrid}>
                            <View style={styles.productDetailRow}>
                              <Text style={styles.productDetailLabel}>
                                Số lượng:
                              </Text>
                              <Text style={styles.productDetailValue}>
                                {parseFloat(item.quantity)} {item.product_unit_code}
                              </Text>
                            </View>

                            <View style={styles.productDetailRow}>
                              <Text style={styles.productDetailLabel}>
                                Đơn giá:
                              </Text>
                              <Text style={styles.productDetailValue}>
                                {parseFloat(item.unit_price).toLocaleString(
                                  'vi-VN',
                                )}
                                đ
                              </Text>
                            </View>

                            {parseFloat(item.item_tax) > 0 && (
                              <View style={styles.productDetailRow}>
                                <Text style={styles.productDetailLabel}>Thuế:</Text>
                                <Text style={styles.productDetailValue}>
                                  {parseFloat(item.item_tax).toLocaleString(
                                    'vi-VN',
                                  )}
                                  đ
                                </Text>
                              </View>
                            )}

                            {parseFloat(item.item_discount) > 0 && (
                              <View style={styles.productDetailRow}>
                                <Text style={styles.productDetailLabel}>
                                  Chiết khấu:
                                </Text>
                                <Text
                                  style={[
                                    styles.productDetailValue,
                                    { color: '#10B981' },
                                  ]}
                                >
                                  -
                                  {parseFloat(item.item_discount).toLocaleString(
                                    'vi-VN',
                                  )}
                                  đ
                                </Text>
                              </View>
                            )}

                            <View style={styles.productDetailRow}>
                              <Text style={styles.productDetailLabelBold}>
                                Thành tiền:
                              </Text>
                              <Text style={styles.productDetailValueBold}>
                                {parseFloat(item.subtotal).toLocaleString('vi-VN')}đ
                              </Text>
                            </View>
                          </View>

                          {hasPromotion && (
                            <>
                              {/* Regular Product Promotions */}
                              {item.promotions && item.promotions.map((promo, promoIdx) => (
                                <View
                                  key={`promo-${promoIdx}`}
                                  style={styles.productPromotionBox}
                                >
                                  <Text style={styles.productPromotionTitle}>
                                    {promo.promotion_name} ({promo.promotion_code})
                                  </Text>

                                  {/* Hiển thị % chiết khấu từ summary_text */}
                                  {promo.summary_text && (
                                    <View style={styles.promotionDetailRow}>
                                      <Text style={styles.promotionBullet}>🏷️</Text>
                                      <Text style={styles.promotionDetailText}>
                                        Chiết khấu: {promo.summary_text}
                                      </Text>
                                    </View>
                                  )}

                                  {promo.gifts &&
                                    promo.gifts.length > 0 &&
                                    promo.gifts.map((gift, giftIdx) => (
                                      <View
                                        key={giftIdx}
                                        style={styles.promotionDetailRow}
                                      >
                                        <Text style={styles.promotionBullet}>🎁</Text>
                                        <Text style={styles.promotionDetailText}>
                                          {gift.product_name} x {parseFloat(gift.quantity)}
                                        </Text>
                                      </View>
                                    ))}
                                </View>
                              ))}

                              {/* Batch Date Promotions */}
                              {item.batch_date_promotions && item.batch_date_promotions.map((promo, promoIdx) => (
                                <View
                                  key={`batch-${promoIdx}`}
                                  style={styles.batchDatePromotionBox}
                                >
                                  <View style={styles.batchDatePromotionHeader}>
                                    <View style={styles.batchDatePromotionBadge}>
                                      <Icon name="calendar-outline" size={11} color="#0891B2" />
                                      <Text style={styles.batchDatePromotionBadgeText}>
                                        {promo.promotion_type_label || 'Khuyến mãi lô date'}
                                      </Text>
                                    </View>
                                  </View>
                                  <Text style={styles.batchDatePromotionTitle}>
                                    {promo.promotion_name} ({promo.promotion_code})
                                  </Text>

                                  {/* Hiển thị % chiết khấu từ summary_text */}
                                  {(promo.summary_text) && (
                                    <View style={styles.promotionDetailRow}>
                                      <Text style={styles.promotionBullet}>🏷️</Text>
                                      <Text style={styles.batchDatePromotionDetailText}>
                                        Chiết khấu: {promo.summary_text}
                                      </Text>
                                    </View>
                                  )}

                                  {promo.gifts &&
                                    promo.gifts.length > 0 &&
                                    promo.gifts.map((gift, giftIdx) => (
                                      <View
                                        key={giftIdx}
                                        style={styles.promotionDetailRow}
                                      >
                                        <Text style={styles.promotionBullet}>🎁</Text>
                                        <Text style={styles.batchDatePromotionDetailText}>
                                          {gift.product_name} x {parseFloat(gift.quantity)}
                                        </Text>
                                      </View>
                                    ))}
                                </View>
                              ))}
                            </>
                          )}
                        </View>

                        {index < order.purchased_items.length - 1 && (
                          <View style={styles.productDividerThick} />
                        )}
                      </View>
                    );
                  })}
                </>
              )
            : order.items.map((item, index) => (
                <View key={index}>
                  <View style={styles.productItem}>
                    <View style={styles.productLeft}>
                      <Text style={styles.productName}>{item.name}</Text>
                      <Text style={styles.productQuantity}>
                        Số lượng: x{item.quantity}
                      </Text>
                    </View>
                    <View style={styles.productRight}>
                      <Text style={styles.productPrice}>
                        {parseFloat(item.price).toLocaleString('vi-VN')}đ
                      </Text>
                      <Text style={styles.productSubtotal}>
                        ={' '}
                        {(
                          parseFloat(item.price) * parseFloat(item.quantity)
                        ).toLocaleString('vi-VN')}
                        đ
                      </Text>
                    </View>
                  </View>
                  {index < order.items.length - 1 && (
                    <View style={styles.productDivider} />
                  )}
                </View>
              ))}
        </View>

        {/* Khuyến mãi theo hóa đơn */}
        {order.order_type === 'erp' && order.order_promotions && order.order_promotions.length > 0 && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Icon name="pricetag-outline" size={20} color="#7C3AED" />
              <Text style={[styles.sectionTitle, { color: '#7C3AED' }]}>Khuyến mãi theo hóa đơn</Text>
            </View>

            {order.order_promotions.map((promo, promoIdx) => (
              <View key={promoIdx} style={styles.orderPromotionCard}>
                <View style={styles.orderPromotionHeader}>
                  <View style={styles.orderPromotionBadge}>
                    <Icon name="gift-outline" size={14} color="#7C3AED" />
                    <Text style={styles.orderPromotionBadgeText}>
                      {promo.promotion_type_label || 'Khuyến mãi hóa đơn'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.orderPromotionName}>
                  {promo.promotion_name}
                </Text>
                <Text style={styles.orderPromotionCode}>
                  Mã: {promo.promotion_code}
                </Text>

                {/* Thông tin chiết khấu */}
                {promo.summary_text && (
                  <View style={styles.orderPromotionDiscountRow}>
                    <Icon name="checkmark-circle" size={16} color="#10B981" />
                    <Text style={styles.orderPromotionDiscountText}>
                      Chiết khấu: {promo.summary_text}
                    </Text>
                  </View>
                )}

                {/* Quà tặng theo hóa đơn */}
                {promo.gifts && promo.gifts.length > 0 && (
                  <View style={styles.orderPromotionGiftsContainer}>
                    <Text style={styles.orderPromotionGiftsTitle}>Quà tặng:</Text>
                    {promo.gifts.map((gift, giftIdx) => (
                      <View key={giftIdx} style={styles.orderPromotionGiftItem}>
                        <Text style={styles.giftEmoji}>🎁</Text>
                        <Text style={styles.orderPromotionGiftText}>
                          {gift.product_name} x {parseFloat(gift.quantity)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Danh sách quà tặng */}
        {order.order_type === 'erp' && order.gift_items && order.gift_items.length > 0 && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Icon name="gift-outline" size={20} color="#10B981" />
              <Text style={[styles.sectionTitle, { color: '#10B981' }]}>Quà tặng nhận được</Text>
            </View>

            {order.gift_items.map((gift, index) => (
              <View key={index}>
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
                    <Text style={styles.giftItemQuantity}>x{parseFloat(gift.quantity)}</Text>
                    <Text style={styles.giftItemUnit}>{gift.product_unit_code}</Text>
                  </View>
                </View>
                {index < order.gift_items.length - 1 && (
                  <View style={styles.giftItemDivider} />
                )}
              </View>
            ))}
          </View>
        )}

        {/* Tổng kết đơn hàng */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Icon name="calculator-outline" size={20} color="#111827" />
            <Text style={styles.sectionTitle}>Tổng kết</Text>
          </View>

          {order.order_type === 'erp' && (
            <>
              {/* Tạm tính */}
              {/* <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Tạm tính:</Text>
                <Text style={styles.summaryValue}>
                  {parseFloat(order.total || 0).toLocaleString('vi-VN')}đ
                </Text>
              </View> */}

              {/* Chiết khấu sản phẩm */}
              {/* {order.total_product_discount > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>CK theo sản phẩm:</Text>
                  <Text style={[styles.summaryValue, { color: '#10B981' }]}>
                    -{parseFloat(order.total_product_discount).toLocaleString('vi-VN')}đ
                  </Text>
                </View>
              )} */}

              {/* Chiết khấu hóa đơn */}
              {/* {order.total_order_discount > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>CK theo hóa đơn:</Text>
                  <Text style={[styles.summaryValue, { color: '#10B981' }]}>
                    -{parseFloat(order.total_order_discount).toLocaleString('vi-VN')}đ
                  </Text>
                </View>
              )} */}

              {/* Thuế */}
              {/* {parseFloat(order.total_tax || 0) > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Thuế:</Text>
                  <Text style={styles.summaryValue}>
                    +{parseFloat(order.total_tax).toLocaleString('vi-VN')}đ
                  </Text>
                </View>
              )} */}

              <View style={styles.totalDivider} />
            </>
          )}

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Tổng cộng:</Text>
            <Text style={styles.totalValue}>
              {order.total.toLocaleString('vi-VN')}đ
            </Text>
          </View>
        </View>

        {/* Thông tin giao hàng */}
        {(order.customerName || order.customerAddress) && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Icon name="location-outline" size={20} color="#111827" />
              <Text style={styles.sectionTitle}>Địa chỉ giao hàng</Text>
            </View>

            {order.customerName && (
              <Text style={styles.addressName}>{order.customerName}</Text>
            )}
            {order.customerPhone && (
              <Text style={styles.addressPhone}>{order.customerPhone}</Text>
            )}
            {order.customerAddress && (
              <Text style={styles.addressDetail}>{order.customerAddress}</Text>
            )}
          </View>
        )}
      </ScrollView>

      {/* Action Buttons */}
      {(order.status === 'draft' ||
        order.status === 'delivered' ||
        order.status === 'shipping' ||
        order.status === 'new' ||
        order.status === 'processing') && (
        <View style={styles.actionBar}>
          {order.status === 'draft' && (
            <>
              <TouchableOpacity
                style={styles.actionButtonDanger}
                onPress={handleCancelOrder}
                disabled={loading}
              >
                <Icon name="trash-outline" size={18} color="#FFF" />
                <Text style={styles.actionButtonDangerText}>Hủy đơn</Text>
              </TouchableOpacity>
              {canEdit && (
                <TouchableOpacity
                  style={styles.actionButtonPrimary}
                  onPress={handleEditOrder}
                  disabled={loading}
                >
                  <Icon name="create-outline" size={18} color="#FFF" />
                  <Text style={styles.actionButtonPrimaryText}>Chỉnh sửa</Text>
                </TouchableOpacity>
              )}
            </>
          )}

          {order.status === 'delivered' && (
            <>
              {/* <TouchableOpacity
                onPress={() => Linking.openURL('tel:02838151929')}
                style={styles.actionButtonSecondary}
              >
                <Icon name="chatbubble-outline" size={18} color="#6B7280" />
                <Text style={styles.actionButtonSecondaryText}>Liên hệ</Text>
              </TouchableOpacity> */}
              {/* <TouchableOpacity
                onPress={() =>
                  showAlert(
                    'Thông báo',
                    'Chức năng đang phát triển',
                    [{ text: 'OK' }]
                  )
                }
                style={styles.actionButtonPrimary}
              >
                <Icon name="cart-outline" size={18} color="#FFF" />
                <Text style={styles.actionButtonPrimaryText}>Mua lại</Text>
              </TouchableOpacity> */}
            </>
          )}

          {order.status === 'shipping' && (
            <>
              <TouchableOpacity
                style={styles.actionButtonSecondary}
                onPress={() => Linking.openURL('tel:02838151929')}
              >
                <Icon name="chatbubble-outline" size={18} color="#6B7280" />
                <Text style={styles.actionButtonSecondaryText}>Liên hệ</Text>
              </TouchableOpacity>

              {/* <TouchableOpacity
                style={styles.actionButtonPrimary}
                onPress={() =>
                  showAlert(
                    'Thông báo',
                    'Chức năng đang phát triển',
                    [{ text: 'OK' }]
                  )
                }
              >
                <Icon name="location-outline" size={18} color="#FFF" />
                <Text style={styles.actionButtonPrimaryText}>
                  Theo dõi đơn hàng
                </Text>
              </TouchableOpacity> */}
            </>
          )}

          {(order.status === 'new' || order.status === 'processing') && (
            <>
              <TouchableOpacity
                onPress={() => Linking.openURL('tel:02838151929')}
                style={styles.actionButtonSecondary}
              >
                <Icon name="chatbubble-outline" size={18} color="#6B7280" />
                <Text style={styles.actionButtonSecondaryText}>Liên hệ</Text>
              </TouchableOpacity>
              {/* <TouchableOpacity
                style={styles.actionButtonDanger}
                onPress={handleCancelOrder}
                disabled={loading}
              >
                <Icon name="close-circle-outline" size={18} color="#FFF" />
                <Text style={styles.actionButtonDangerText}>Hủy đơn</Text>
              </TouchableOpacity> */}
            </>
          )}
        </View>
      )}

      {/* Custom Alert */}
      {alertConfig.visible && (
        <CustomAlert
          visible={alertConfig.visible}
          title={alertConfig.title}
          message={alertConfig.message}
          buttons={alertConfig.buttons}
          onDismiss={hideAlert}
        />
      )}
    </SafeAreaView>
  );
};

export default MyOrdersDetailScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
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
  draftAlertCard: {
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#E9D5FF',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  draftAlertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FAF5FF',
  },
  draftAlertIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5F3FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  draftAlertContent: {
    flex: 1,
  },
  draftAlertTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 4,
  },
  draftAlertTime: {
    fontSize: 20,
    fontWeight: '700',
    color: '#8B5CF6',
  },
  draftAlertDivider: {
    height: 1,
    backgroundColor: '#E9D5FF',
  },
  draftAlertInfo: {
    padding: 16,
  },
  draftAlertInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  draftAlertInfoText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  draftAlertDescription: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 18,
  },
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
  productItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  productLeft: {
    flex: 1,
    marginRight: 16,
  },
  productName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 6,
  },
  productQuantity: {
    fontSize: 12,
    color: '#6B7280',
  },
  productRight: {
    alignItems: 'flex-end',
  },
  productPrice: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 4,
  },
  productSubtotal: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  productDivider: {
    height: 1,
    backgroundColor: '#F9FAFB',
  },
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
  // Batch Date Promotion Styles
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
  // Order Promotion Styles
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
  // Gift Items Styles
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
  actionButtonDanger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    paddingVertical: 12,
    borderRadius: 8,
  },
  actionButtonDangerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
    marginLeft: 6,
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
});

