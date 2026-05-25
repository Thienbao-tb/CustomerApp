
import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
  memo,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  TextInput,
  Animated,
  Dimensions,
  FlatList,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Colors from '../../style/Colors';
import { AuthService } from '../../services/authService';
import { API_CONFIG } from '../../constant/ApiConfig';
import CountdownTimer from '../../components/CountdownTimer ';
import CustomAlert from '../../components/CustomAlert';
import { useCustomAlert } from '../../hooks/useCustomAlert';

const { width } = Dimensions.get('window');
const TAB_WIDTH = width / 3.5;

const STATUS_CONFIGS = {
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

const TAB_MAP = {
  all: 'all',
  draft: 'temp',
  new: 'new',
  processing: 'processing',
  shipping: 'delivering',
  delivered: 'completed',
  cancelled: 'failed',
};

const TABS = [
  { key: 'draft', label: 'Đơn tạm' },
  { key: 'new', label: 'Đơn mới' },
  { key: 'processing', label: 'Đang xử lý' },
  { key: 'shipping', label: 'Đang giao' },
  { key: 'delivered', label: 'Thành công' },
  { key: 'cancelled', label: 'Thất bại' },
];

const formatDateTime = dateString => {
  const date = new Date(dateString);
  const dateStr = date.toLocaleDateString('vi-VN');
  const timeStr = date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${dateStr} ${timeStr}`;
};

const getPaymentStatusText = status => {
  const map = {
    chuathanhtoan: 'Chưa thanh toán',
    paid: 'Đã thanh toán',
    partial: 'Thanh toán một phần',
  };
  return map[status] || 'Chưa xác định';
};

// ============================================================================
// MEMOIZED ORDER ITEM COMPONENT
// ============================================================================

const OrderItem = memo(
  ({
    order,
    statusConfig,
    expiredOrderIds,
    cancellingOrderId,
    onNavigateDetail,
    onCancelDraft,
    onEditOrder,
    onCountdownExpire,
    showAlert,
  }) => {
    const isCancelling = cancellingOrderId === order.id;

    // Tính toán expired status
    const isCountdownExpired = useMemo(() => {
      if (expiredOrderIds.has(order.id)) return true;
      if (!order.scheduledSyncAt) return false;
      return new Date(order.scheduledSyncAt) <= new Date();
    }, [expiredOrderIds, order.id, order.scheduledSyncAt]);

    const canEditNow =
      order.status === 'draft' && !isCountdownExpired && order.canEdit;

    // Memoize payment status text
    const paymentStatusText = useMemo(() => {
      if (!order.paymentStatus) return null;
      return getPaymentStatusText(order.paymentStatus);
    }, [order.paymentStatus]);

    // Callbacks
    const handlePress = useCallback(() => {
      // Chỉ truyền order_type và id thay vì toàn bộ object
      onNavigateDetail({
        order_type: order.orderType,
        id: order.rawId,
      });
    }, [order.orderType, order.rawId, onNavigateDetail]);

    const handleCancel = useCallback(() => {
      onCancelDraft(order.rawId);
    }, [order.rawId, onCancelDraft]);

    const handleEdit = useCallback(() => {
      onEditOrder(order);
    }, [order, onEditOrder]);

    const handleExpire = useCallback(() => {
      onCountdownExpire(order.id);
    }, [order.id, onCountdownExpire]);

    return (
      <View style={styles.orderCard}>
        <TouchableOpacity onPress={handlePress} activeOpacity={0.7}>
          <View style={styles.orderHeader}>
            <View style={styles.orderHeaderLeft}>
              <Icon name="storefront-outline" size={16} color="#6B7280" />
              <Text style={styles.orderShopName}>Kim Đô</Text>
            </View>
            <View
              style={[
                styles.orderStatusBadge,
                { backgroundColor: statusConfig.bgColor },
              ]}
            >
              <Icon
                name={statusConfig.icon}
                size={14}
                color={statusConfig.color}
              />
              <Text
                style={[styles.orderStatusText, { color: statusConfig.color }]}
              >
                {statusConfig.label}
              </Text>
            </View>
          </View>

          {order.status === 'draft' && order.scheduledSyncAt && (
            <CountdownTimer
              scheduledSyncAt={order.scheduledSyncAt}
              onExpire={handleExpire}
            />
          )}

          <View style={styles.orderContent}>
            <OrderInfoRow
              icon="cube-outline"
              label="Số lượng: "
              value={`${order.itemCount} sản phẩm`}
            />
            <OrderInfoRow
              icon="calendar-outline"
              label="Thời gian: "
              value={order.date}
            />
            <OrderInfoRow
              icon="receipt-outline"
              label="Mã đơn hàng: "
              value={order.reference_no}
            />

            {paymentStatusText &&
              order.status !== 'draft' &&
              order.status !== 'new' && (
                <OrderInfoRow
                  icon="card-outline"
                  label="Thanh toán: "
                  value={paymentStatusText}
                />
              )}

            {/* Hiển thị badge khuyến mãi */}
            {order.hasPromotions && (
              <View style={styles.promotionBadgeRow}>
                {order.hasProductPromotions && (
                  <View style={styles.promotionBadgeSmall}>
                    <Icon name="pricetag" size={12} color="#F97316" />
                    <Text style={styles.promotionBadgeSmallText}>KM sản phẩm</Text>
                  </View>
                )}
                {order.hasBatchDatePromotions && (
                  <View style={[styles.promotionBadgeSmall, styles.promotionBadgeBatchDate]}>
                    <Icon name="calendar" size={12} color="#0891B2" />
                    <Text style={[styles.promotionBadgeSmallText, { color: '#0891B2' }]}>KM lô date</Text>
                  </View>
                )}
                {order.hasOrderPromotions && (
                  <View style={[styles.promotionBadgeSmall, styles.promotionBadgeOrder]}>
                    <Icon name="gift" size={12} color="#7C3AED" />
                    <Text style={[styles.promotionBadgeSmallText, { color: '#7C3AED' }]}>KM hóa đơn</Text>
                  </View>
                )}
              </View>
            )}

            {/* Hiển thị số quà tặng */}
            {order.totalGiftItems > 0 && (
              <View style={styles.giftBadgeRow}>
                <Icon name="gift-outline" size={14} color="#10B981" />
                <Text style={styles.giftBadgeText}>
                  +{order.totalGiftItems} quà tặng
                </Text>
              </View>
            )}
          </View>

          <View style={styles.orderFooter}>
            <View style={styles.orderTotalWrapper}>
              <Text style={styles.orderTotalLabel}>Tổng cộng:</Text>
              <Text style={styles.orderTotalValue}>
                {order.total.toLocaleString('vi-VN')}đ
              </Text>
            </View>
            <TouchableOpacity
              style={styles.viewDetailButton}
              onPress={handlePress}
            >
              <Text style={styles.viewDetailText}>Xem chi tiết</Text>
              <Icon name="chevron-forward" size={16} color={Colors.primary} />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>

        {order.status === 'draft' && (
          <View style={styles.orderActions}>
            <TouchableOpacity
              style={styles.actionButtonSecondary}
              onPress={handleCancel}
              disabled={isCancelling}
            >
              {isCancelling ? (
                <ActivityIndicator size="small" color="#6B7280" />
              ) : (
                <>
                  <Icon name="close-circle-outline" size={16} color="#6B7280" />
                  <Text style={styles.actionButtonSecondaryText}>Hủy đơn</Text>
                </>
              )}
            </TouchableOpacity>

            {canEditNow && (
              <TouchableOpacity
                style={styles.actionButtonSecondary}
                onPress={handleEdit}
              >
                <Icon name="create-outline" size={16} color="#6B7280" />
                <Text style={styles.actionButtonSecondaryText}>Chỉnh sửa</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {(order.status === 'delivered' ||
          order.status === 'shipping' ||
          order.status === 'new' ||
          order.status === 'processing') && (
          <OrderActionButtons status={order.status} showAlert={showAlert} />
        )}
      </View>
    );
  },
  (prevProps, nextProps) => {
    return (
      prevProps.order.id === nextProps.order.id &&
      prevProps.order.status === nextProps.order.status &&
      prevProps.cancellingOrderId === nextProps.cancellingOrderId &&
      prevProps.expiredOrderIds === nextProps.expiredOrderIds
    );
  },
);

// ============================================================================
// MICRO COMPONENTS (memoized)
// ============================================================================

const OrderInfoRow = memo(({ icon, label, value }) => (
  <View style={styles.orderInfoRow}>
    <View style={styles.orderInfoLeft}>
      <Icon name={icon} size={16} color="#6B7280" />
      <Text style={styles.orderInfoLabel}>{label}</Text>
    </View>
    <Text style={styles.orderInfoValue}>{value}</Text>
  </View>
));

const OrderActionButtons = memo(({ status, showAlert }) => {
  // if (status === 'delivered') {
  //   return (
  //     <View style={styles.orderActions}>
  //       <TouchableOpacity
  //         onPress={() =>
  //           showAlert(
  //             'Thông báo',
  //             'Chức năng đang phát triển',
  //             [{ text: 'OK' }]
  //           )
  //         }
  //         style={styles.actionButtonPrimary}
  //       >
  //         <Icon name="cart-outline" size={16} color="#FFF" />
  //         <Text style={styles.actionButtonPrimaryText}>Mua lại</Text>
  //       </TouchableOpacity>
  //     </View>
  //   );
  // }

  if (status === 'shipping') {
    return (
      <View style={styles.orderActions}>
        <TouchableOpacity
          onPress={() =>
            showAlert(
              'Thông báo',
              'Chức năng đang phát triển',
              [{ text: 'OK' }]
            )
          }
          style={styles.actionButtonPrimary}
        >
          <Icon name="navigate-outline" size={16} color="#FFF" />
          <Text style={styles.actionButtonPrimaryText}>Theo dõi</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (status === 'new' || status === 'processing') {
    return (
      <View style={styles.orderActions}>
        <TouchableOpacity
          onPress={() => Linking.openURL('tel:02838151929')}
          style={styles.actionButtonPrimary}
        >
          <Icon name="chatbubble-outline" size={16} color="#FFF" />
          <Text style={styles.actionButtonPrimaryText}>Liên hệ</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return null;
});

const TabItem = memo(({ tab, isActive, onPress, width }) => (
  <TouchableOpacity
    style={[styles.tabItem, { width }]}
    onPress={onPress}
    activeOpacity={0.8}
  >
    <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
      {tab.label}
    </Text>
  </TouchableOpacity>
));

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const MyOrdersScreen = () => {
  const navigation = useNavigation();
  const { alertConfig, showAlert, hideAlert } = useCustomAlert();
  const [activeTab, setActiveTab] = useState('draft');
  const [searchText, setSearchText] = useState('');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [authToken, setAuthToken] = useState(null);
  const [cancellingOrderId, setCancellingOrderId] = useState(null);
  const [expiredOrderIds, setExpiredOrderIds] = useState(new Set());

  const scrollViewRef = useRef(null);
  const animatedValue = useRef(new Animated.Value(0)).current;
  const scrollX = useRef(new Animated.Value(0)).current;
  const abortControllerRef = useRef(null);

  // ============================================================================
  // MEMOIZED VALUES
  // ============================================================================

  const translateX = useMemo(
    () => Animated.subtract(animatedValue, scrollX),
    [animatedValue, scrollX],
  );

  // Transform orders - thêm rawId và orderType
  const transformedOrders = useMemo(() => {
    console.log('=== TRANSFORMING ORDERS ===');
    console.log('Raw orders count:', orders.length);

    const transformed = orders
      .map((order, index) => {
        console.log(`\n--- Transforming Order ${index + 1} ---`);
        console.log('Order Type:', order.order_type);

        if (order.order_type === 'customer') {
          const isCountdownExpired = order.scheduled_sync_at
            ? new Date(order.scheduled_sync_at) <= new Date()
            : false;

          const transformed = {
            id: order.id.toString(),
            rawId: order.id, // ID gốc để truyền sang màn hình chi tiết
            orderType: 'customer', // order_type để truyền sang màn hình chi tiết
            status: order.sync_status === 'pending' ? 'draft' : 'new',
            date: formatDateTime(order.created_at),
            total:
              order.items?.reduce((sum, item) => {
                return (
                  sum + parseFloat(item.quantity) * parseFloat(item.unit_price)
                );
              }, 0) || 0,
            itemCount: order.items?.length || 0,
            items:
              order.items?.map(item => ({
                name: `${item.product_name}`,
                quantity: parseFloat(item.quantity),
                price: parseFloat(item.unit_price),
              })) || [],
            scheduledSyncAt: order.scheduled_sync_at,
            canEdit: order.sync_status === 'pending' && !isCountdownExpired,
            rawData: order,
            reference_no:
              order.erp_reference_no || order.reference_no || order.id,
          };

          console.log(
            'Customer Order - ID:',
            transformed.rawId,
            'Type:',
            transformed.orderType,
          );

          return transformed;
        }

        if (order.order_type === 'erp') {
          const statusMap = {
            pending: 'processing',
            delivering: 'shipping',
            completed: 'delivered',
            failed: 'cancelled',
            delivery_failed: 'cancelled',
          };

          console.log('ERP Order sale_status:', order.sale_status);
          console.log('Mapped to status:', statusMap[order.sale_status] || 'processing (default)');

          const transformed = {
            id: order.reference_no || order.id.toString(),
            rawId: order.id, // ID gốc để truyền sang màn hình chi tiết
            orderType: 'erp', // order_type để truyền sang màn hình chi tiết
            reference_no: order.reference_no || order.id.toString(),
            status: statusMap[order.sale_status] || 'processing',
            date: formatDateTime(order.date || order.created_at),
            total: parseFloat(order.grand_total || 0),
            itemCount: order.total_purchased_items || 0,
            items:
              order.purchased_items?.map(item => ({
                name: item.product_name || `Product #${item.product_id}`,
                quantity: parseFloat(item.quantity || 0),
                price: parseFloat(item.real_unit_price || 0),
              })) || [],
            customerName: order.customer_name,
            customerPhone: order.customer_phone,
            customerAddress: order.customer_address,
            warehouseName: order.warehouse_name,
            paymentStatus: order.payment_status,
            deliveryStatus: order.delivery_status_text,
            // Thông tin khuyến mãi từ cấu trúc JSON mới
            hasProductPromotions: order.has_product_promotions || false,
            hasBatchDatePromotions: order.has_batch_date_promotions || false,
            hasOrderPromotions: order.has_order_promotions || false,
            hasPromotions: order.has_product_promotions || order.has_batch_date_promotions || order.has_order_promotions,
            totalProductDiscount: parseFloat(order.total_product_discount || 0),
            totalBatchDateDiscount: parseFloat(order.total_batch_date_discount || 0),
            totalOrderDiscount: parseFloat(order.total_order_discount || 0),
            // Sử dụng gift_items.length vì đã được gộp theo product_id (số loại quà tặng, không phải tổng số lượng)
            totalGiftItems: order.gift_items?.length || 0,
            rawData: order,
          };

          console.log(
            'ERP Order - ID:',
            transformed.rawId,
            'Type:',
            transformed.orderType,
          );

          return transformed;
        }

        console.log('Order không match điều kiện nào, trả về null');
        return null;
      })
      .filter(Boolean);

    console.log('\n=== TRANSFORMED RESULT ===');
    console.log('Transformed orders count:', transformed.length);

    return transformed;
  }, [orders]);

  // Filter orders
  const filteredOrders = useMemo(() => {
    if (!searchText) return transformedOrders;

    const search = searchText.toLowerCase();
    return transformedOrders.filter(order => {
      return (
        order.id.toLowerCase().includes(search) ||
        order.items.some(item => item.name.toLowerCase().includes(search))
      );
    });
  }, [transformedOrders, searchText]);

  const loadAuthToken = useCallback(async () => {
    try {
      const token = await AuthService.getAuthToken();
      if (!token) {
        showAlert('Chưa đăng nhập', 'Vui lòng đăng nhập để xem đơn hàng', [
          {
            text: 'Đăng nhập',
            onPress: () => navigation.navigate('Login'),
          },
        ]);
        return;
      }
      setAuthToken(token);
    } catch (error) {
      console.error('Error loading auth token:', error);
      showAlert('Lỗi', 'Không thể xác thực. Vui lòng đăng nhập lại.');
    }
  }, [navigation, showAlert]);

  const fetchOrders = useCallback(
    async (tab, page = 1, isRefresh = false) => {
      if (!authToken) return;

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      try {
        if (isRefresh) {
          setRefreshing(true);
          if (page === 1) {
            setOrders([]);
          }
        } else {
          setLoading(true);
        }

        const tabParam = TAB_MAP[tab] || 'all';
        const url = API_CONFIG.ORDER.LIST(tabParam, page);

        console.log('=== API DEBUG ===');
        console.log('Tab:', tab, '| Page:', page);
        console.log('API URL:', url);
        console.log('================');

        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          signal: abortControllerRef.current.signal,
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

        if (result.success) {
          const fetchedOrders = result.data.orders || [];
          const pagination = result.data.pagination || {};

          if (isRefresh || page === 1) {
            setOrders(fetchedOrders);
          } else {
            setOrders(prev => [...prev, ...fetchedOrders]);
          }

          setCurrentPage(pagination.current_page || 1);
          setTotalPages(pagination.last_page || 1);
        } else {
          showAlert('Lỗi', result.message || 'Không thể tải đơn hàng');
        }
      } catch (error) {
        if (error.name === 'AbortError') {
          console.log('Fetch aborted');
          return;
        }
        console.error('Error fetching orders:', error);
        showAlert('Lỗi', 'Không thể kết nối đến server');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [authToken, navigation, showAlert],
  );

  const handleCancelDraftOrder = useCallback(
    async orderId => {
      if (!authToken) {
        showAlert('Lỗi', 'Không thể xác thực. Vui lòng đăng nhập lại.');
        return;
      }

      showAlert(
        'Xác nhận hủy đơn',
        'Bạn có chắc chắn muốn hủy đơn hàng này không?',
        [
          { text: 'Không', style: 'cancel' },
          {
            text: 'Hủy đơn',
            onPress: async () => {
              try {
                setCancellingOrderId(orderId);

                const url = API_CONFIG.ORDER.CANCEL(orderId);
                const response = await fetch(url, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${authToken}`,
                  },
                });

                const result = await response.json();

                if (response.ok && result.success) {
                  showAlert('Thành công', 'Đơn hàng đã được hủy', [
                    {
                      text: 'OK',
                      onPress: () => fetchOrders(activeTab, 1, true),
                    },
                  ]);
                } else {
                  showAlert(
                    'Lỗi',
                    result.message ||
                      'Không thể hủy đơn hàng. Vui lòng thử lại.'
                  );
                }
              } catch (error) {
                console.error('Error cancelling draft order:', error);
                showAlert('Lỗi', 'Không thể kết nối đến server');
              } finally {
                setCancellingOrderId(null);
              }
            },
          },
        ]
      );
    },
    [authToken, activeTab, fetchOrders, showAlert],
  );

  const handleEditOrder = useCallback(
    order => {
      showAlert('Chỉnh sửa đơn hàng', 'Bạn có muốn chỉnh sửa đơn hàng này?', [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Chỉnh sửa',
          onPress: () => navigation.navigate('OrdersEdit', { order }),
        },
      ]);
    },
    [navigation, showAlert],
  );

  const handleCountdownExpire = useCallback(orderId => {
    setExpiredOrderIds(prev => {
      const newSet = new Set(prev);
      newSet.add(orderId);
      return newSet;
    });
  }, []);

  const handleTabPress = useCallback(
    (tabKey, index) => {
      setActiveTab(tabKey);
      Animated.spring(animatedValue, {
        toValue: index * TAB_WIDTH,
        useNativeDriver: false,
        friction: 8,
        tension: 40,
      }).start();

      if (scrollViewRef.current) {
        scrollViewRef.current.scrollTo({
          x: Math.max(0, (index - 1) * TAB_WIDTH),
          animated: true,
        });
      }
    },
    [animatedValue],
  );

  const handleRefresh = useCallback(() => {
    setExpiredOrderIds(new Set());
    fetchOrders(activeTab, 1, true);
  }, [activeTab, fetchOrders]);

  const handleLoadMore = useCallback(() => {
    if (!loading && currentPage < totalPages) {
      fetchOrders(activeTab, currentPage + 1, false);
    }
  }, [loading, currentPage, totalPages, activeTab, fetchOrders]);

  // THAY ĐỔI: Chỉ truyền order_type và id
  const handleNavigateDetail = useCallback(
    ({ order_type, id }) => {
      console.log('Navigating to detail with:', { order_type, id });
      navigation.navigate('OrdersDetail', {
        order_type,
        id,
      });
    },
    [navigation],
  );

  // ============================================================================
  // RENDER CALLBACKS
  // ============================================================================

  const renderOrderItem = useCallback(
    ({ item }) => {
      const statusConfig = STATUS_CONFIGS[item.status] || STATUS_CONFIGS.new;

      return (
        <OrderItem
          order={item}
          statusConfig={statusConfig}
          expiredOrderIds={expiredOrderIds}
          cancellingOrderId={cancellingOrderId}
          onNavigateDetail={handleNavigateDetail}
          onCancelDraft={handleCancelDraftOrder}
          onEditOrder={handleEditOrder}
          onCountdownExpire={handleCountdownExpire}
          showAlert={showAlert}
        />
      );
    },
    [
      expiredOrderIds,
      cancellingOrderId,
      handleNavigateDetail,
      handleCancelDraftOrder,
      handleEditOrder,
      handleCountdownExpire,
      showAlert,
    ],
  );

  const keyExtractor = useCallback(item => item.id, []);

  const renderFooter = useCallback(() => {
    if (!loading) return null;
    return (
      <View style={styles.loadingFooter}>
        <ActivityIndicator size="small" color={Colors.primary} />
      </View>
    );
  }, [loading]);

  // ============================================================================
  // EFFECTS
  // ============================================================================

  useEffect(() => {
    loadAuthToken();
  }, [loadAuthToken]);

  useFocusEffect(
    useCallback(() => {
      if (authToken) {
        setExpiredOrderIds(new Set());
        fetchOrders(activeTab, 1, true);
      }

      return () => {
        if (abortControllerRef.current) {
          abortControllerRef.current.abort();
        }
      };
    }, [authToken, activeTab, fetchOrders]),
  );

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      <View style={styles.headerWrapper}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Đơn của tôi</Text>
          <View style={styles.headerIconButton} />
        </View>
      </View>

      <View style={styles.tabWrapper}>
        <Animated.View
          style={[
            styles.animatedBackground,
            { width: TAB_WIDTH, transform: [{ translateX }] },
          ]}
        />
        <Animated.ScrollView
          ref={scrollViewRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: false },
          )}
        >
          <View style={styles.tabsRow}>
            {TABS.map((tab, index) => (
              <TabItem
                key={tab.key}
                tab={tab}
                isActive={activeTab === tab.key}
                onPress={() => handleTabPress(tab.key, index)}
                width={TAB_WIDTH}
              />
            ))}
          </View>
        </Animated.ScrollView>
      </View>

      {activeTab === 'draft' && (
        <View style={styles.tabNoticeContainer}>
          <Icon name="information-circle-outline" size={18} color="#7C3AED" />
          <Text style={styles.tabNoticeText}>
            Đơn hàng có thể chỉnh sửa trong thời gian chờ. Sau đó sẽ được gửi về
            điều phối xử lý.
          </Text>
        </View>
      )}

      {(loading || refreshing) && orders.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải đơn hàng...</Text>
        </View>
      ) : filteredOrders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconWrapper}>
            <Icon name="receipt-outline" size={48} color="#9CA3AF" />
          </View>
          <Text style={styles.emptyTitle}>
            {activeTab === 'draft'
              ? 'Bạn chưa có đơn tạm nào.'
              : 'Bạn chưa có đơn hàng nào.'}
          </Text>
          <Text style={styles.emptySubtitle}>
            Cùng khám phá hàng ngàn sản phẩm{'\n'} tại Công Ty TNHH Dược Kim Đô
            nhé!
          </Text>
          <TouchableOpacity style={styles.ctaButton} 
            onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })}
          >
            <Text style={styles.ctaButtonText}>Khám phá ngay</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          renderItem={renderOrderItem}
          keyExtractor={keyExtractor}
          contentContainerStyle={styles.ordersList}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={renderFooter}
          removeClippedSubviews={true}
          maxToRenderPerBatch={10}
          windowSize={21}
          initialNumToRender={10}
          updateCellsBatchingPeriod={50}
        />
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

export default MyOrdersScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
    marginBottom: 86,
  },
  headerWrapper: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    marginLeft: 6,
    paddingVertical: 4,
    color: '#111827',
  },
  tabWrapper: {
    position: 'relative',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#F3F4F6',
  },
  animatedBackground: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 44,
    backgroundColor: '#FFF',
    borderBottomWidth: 2,
    borderBottomColor: '#2563EB',
    zIndex: 0,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
  },
  tabItem: {
    justifyContent: 'center',
    alignItems: 'center',
    height: 44,
    paddingHorizontal: 6,
    zIndex: 1,
  },
  tabText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#2563EB',
  },
  tabNoticeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E9D5FF',
  },
  tabNoticeText: {
    flex: 1,
    fontSize: 12,
    color: '#7C3AED',
    marginLeft: 8,
    lineHeight: 18,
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
  loadingFooter: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyIconWrapper: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
  },
  ctaButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 10,
    borderRadius: 999,
  },
  ctaButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
  },
  ordersList: {
    padding: 16,
    paddingBottom: 24,
  },
  orderCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  orderHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderShopName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 6,
  },
  orderStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  orderStatusText: {
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 4,
  },
  orderContent: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
  },
  orderInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  orderInfoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  orderInfoLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginLeft: 8,
  },
  orderInfoValue: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '600',
    marginLeft: 12,
  },
  orderFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#F9FAFB',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  orderTotalWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderTotalLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginRight: 6,
  },
  orderTotalValue: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
  },
  viewDetailButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewDetailText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
    marginRight: 4,
  },
  orderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 8,
  },
  actionButtonPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  actionButtonPrimaryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFF',
    marginLeft: 4,
  },
  actionButtonSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  actionButtonSecondaryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 4,
  },
  // Promotion Badge Styles
  promotionBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  promotionBadgeSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  promotionBadgeOrder: {
    backgroundColor: '#FAF5FF',
  },
  promotionBadgeBatchDate: {
    backgroundColor: '#ECFEFF',
  },
  promotionBadgeSmallText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#F97316',
    marginLeft: 4,
  },
  giftBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  giftBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
    marginLeft: 4,
  },
});
