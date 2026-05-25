import React, { useState, useCallback, useMemo, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
  Modal,
  ActivityIndicator,
  RefreshControl,
  Alert,
  TextInput,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import Colors from '../../style/Colors';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { AuthService } from '../../services/authService';
import { API_CONFIG } from '../../constant/ApiConfig';

const { width } = Dimensions.get('window');

// ============================================================================
// STATUS CONFIGURATIONS
// ============================================================================
const STATUS_CONFIGS = {
  pending: {
    label: 'Chờ xử lý',
    color: '#F59E0B',
    bgColor: '#FEF3C7',
    icon: 'time-outline',
  },
  delivering: {
    label: 'Đang giao',
    color: '#8B5CF6',
    bgColor: '#F3E8FF',
    icon: 'bicycle-outline',
  },
  completed: {
    label: 'Thành công',
    color: '#10B981',
    bgColor: '#D1FAE5',
    icon: 'checkmark-circle-outline',
  },
  delivery_failed: {
    label: 'Giao thất bại',
    color: '#EF4444',
    bgColor: '#FEE2E2',
    icon: 'close-circle-outline',
  },
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================
const formatDateTime = dateString => {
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

const formatCurrency = amount => {
  const num = parseFloat(amount) || 0;
  return num.toLocaleString('vi-VN') + 'đ';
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

// ============================================================================
// ORDER ITEM COMPONENT
// ============================================================================
const OrderItem = memo(({ order, onNavigateDetail }) => {
  const statusConfig = STATUS_CONFIGS[order.sale_status] || STATUS_CONFIGS.pending;
  const paymentStatusText = useMemo(
    () => getPaymentStatusText(order.payment_status),
    [order.payment_status]
  );

  const hasPromotions = order.has_product_promotions || order.has_batch_date_promotions || order.has_order_promotions;

  const handlePress = useCallback(() => {
    onNavigateDetail({
      order_type: order.order_type,
      id: order.id,
    });
  }, [order.order_type, order.id, onNavigateDetail]);

  return (
    <View style={styles.orderCard}>
      <TouchableOpacity onPress={handlePress} activeOpacity={0.7}>
        {/* Header */}
        <View style={styles.orderHeader}>
          <View style={styles.orderHeaderLeft}>
            <Icon name="storefront-outline" size={16} color="#6B7280" />
            <Text style={styles.orderShopName}>{order.warehouse_name || 'Kim Đô'}</Text>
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
              {order.status_label || statusConfig.label}
            </Text>
          </View>
        </View>

        {/* Content */}
        <View style={styles.orderContent}>
          <OrderInfoRow
            icon="cube-outline"
            label="Số lượng: "
            value={`${order.total_purchased_items} sản phẩm`}
          />
          <OrderInfoRow
            icon="calendar-outline"
            label="Thời gian: "
            value={formatDateTime(order.date)}
          />
          <OrderInfoRow
            icon="receipt-outline"
            label="Mã đơn hàng: "
            value={order.reference_no}
          />
          {paymentStatusText && (
            <OrderInfoRow
              icon="card-outline"
              label="Thanh toán: "
              value={paymentStatusText}
            />
          )}

          {/* Promotion Badges */}
          {hasPromotions && (
            <View style={styles.promotionBadgeRow}>
              {order.has_product_promotions && (
                <View style={styles.promotionBadgeSmall}>
                  <Icon name="pricetag" size={12} color="#F97316" />
                  <Text style={styles.promotionBadgeSmallText}>KM sản phẩm</Text>
                </View>
              )}
              {order.has_batch_date_promotions && (
                <View style={[styles.promotionBadgeSmall, styles.promotionBadgeBatchDate]}>
                  <Icon name="calendar" size={12} color="#0891B2" />
                  <Text style={[styles.promotionBadgeSmallText, { color: '#0891B2' }]}>KM lô date</Text>
                </View>
              )}
              {order.has_order_promotions && (
                <View style={[styles.promotionBadgeSmall, styles.promotionBadgeOrder]}>
                  <Icon name="gift" size={12} color="#7C3AED" />
                  <Text style={[styles.promotionBadgeSmallText, { color: '#7C3AED' }]}>KM hóa đơn</Text>
                </View>
              )}
            </View>
          )}

          {/* Gift Items Badge */}
          {order.total_gift_items > 0 && (
            <View style={styles.giftBadgeRow}>
              <Icon name="gift-outline" size={14} color="#10B981" />
              <Text style={styles.giftBadgeText}>
                +{order.total_gift_items} quà tặng
              </Text>
            </View>
          )}
        </View>

        {/* Footer */}
        <View style={styles.orderFooter}>
          <View style={styles.orderTotalWrapper}>
            <Text style={styles.orderTotalLabel}>Tổng cộng:</Text>
            <Text style={styles.orderTotalValue}>
              {formatCurrency(order.grand_total)}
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

      {/* Action Buttons for completed orders */}
      {/* {order.sale_status === 'completed' && (
        <View style={styles.orderActions}>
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
            <Icon name="refresh-outline" size={16} color="#FFF" />
            <Text style={styles.actionButtonPrimaryText}>Mua lại</Text>
          </TouchableOpacity>
        </View>
      )} */}
    </View>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.order.id === nextProps.order.id &&
    prevProps.order.sale_status === nextProps.order.sale_status
  );
});

// ============================================================================
// TAB CONFIGURATIONS
// ============================================================================
const TABS = [
  { key: 'all', label: 'Tất cả', status: '' },
  { key: 'pending', label: 'Đang xử lý', status: 'pending' },
  { key: 'delivering', label: 'Đang giao', status: 'delivering' },
  { key: 'completed', label: 'Hoàn thành', status: 'completed' },
  { key: 'delivery_failed', label: 'Thất bại', status: 'delivery_failed' },
];

// ============================================================================
// MAIN COMPONENT
// ============================================================================
const PurchaseHistoryScreen = () => {
  const navigation = useNavigation();
  const [selectedTab, setSelectedTab] = useState('all');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [searchText, setSearchText] = useState('');

  // API States
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pagination, setPagination] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);

  // ============================================================================
  // API FETCH
  // ============================================================================
  const fetchOrders = useCallback(async (page = 1, isRefresh = false, status = '', timeRange = '') => {
    try {
      if (page === 1) {
        isRefresh ? setRefreshing(true) : setLoading(true);
      } else {
        setLoadingMore(true);
      }

      const token = await AuthService.getAuthToken();
      if (!token) {
        Alert.alert('Lỗi', 'Vui lòng đăng nhập lại');
        navigation.replace('Login');
        return;
      }

      // Build URL with params
      let url = `${API_CONFIG.PURCHASE_HISTORY.LIST}?page=${page}`;
      if (status) {
        url += `&status=${status}`;
      }
      if (timeRange) {
        url += `&time_range=${timeRange}`;
      }

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        Alert.alert('Phiên đăng nhập hết hạn', 'Vui lòng đăng nhập lại');
        navigation.replace('Login');
        return;
      }

      const result = await response.json();

      if (result.success && result.data) {
        const newOrders = result.data.orders || [];

        if (page === 1) {
          setOrders(newOrders);
        } else {
          setOrders(prev => [...prev, ...newOrders]);
        }

        setPagination(result.data.pagination);
      } else {
        console.error('Failed to fetch orders:', result.message);
      }
    } catch (error) {
      console.error('Fetch orders error:', error);
      Alert.alert('Lỗi', 'Không thể tải danh sách đơn hàng');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [navigation]);

  // Get current tab status
  const getCurrentTabStatus = useCallback(() => {
    const tab = TABS.find(t => t.key === selectedTab);
    return tab?.status || '';
  }, [selectedTab]);

  // Get current time range
  const getCurrentTimeRange = useCallback(() => {
    if (selectedFilter === '3months') return '3_months';
    if (selectedFilter === '6months') return '6_months';
    return '';
  }, [selectedFilter]);

  // Load data when screen focuses
  useFocusEffect(
    useCallback(() => {
      fetchOrders(1, false, getCurrentTabStatus(), getCurrentTimeRange());
    }, [fetchOrders, getCurrentTabStatus, getCurrentTimeRange])
  );

  // ============================================================================
  // HANDLERS
  // ============================================================================
  const onRefresh = useCallback(() => {
    fetchOrders(1, true, getCurrentTabStatus(), getCurrentTimeRange());
  }, [fetchOrders, getCurrentTabStatus, getCurrentTimeRange]);

  const onLoadMore = useCallback(() => {
    if (loadingMore || !pagination) return;
    if (pagination.current_page < pagination.last_page) {
      fetchOrders(pagination.current_page + 1, false, getCurrentTabStatus(), getCurrentTimeRange());
    }
  }, [loadingMore, pagination, fetchOrders, getCurrentTabStatus, getCurrentTimeRange]);

  const handleTabChange = useCallback((tabKey) => {
    setSelectedTab(tabKey);
    const tab = TABS.find(t => t.key === tabKey);
    fetchOrders(1, false, tab?.status || '', getCurrentTimeRange());
  }, [fetchOrders, getCurrentTimeRange]);

  const handleFilterChange = useCallback((filterKey) => {
    setSelectedFilter(filterKey);
    setShowFilterModal(false);
    let timeRange = '';
    if (filterKey === '3months') timeRange = '3_months';
    if (filterKey === '6months') timeRange = '6_months';
    fetchOrders(1, false, getCurrentTabStatus(), timeRange);
  }, [fetchOrders, getCurrentTabStatus]);

  const handleNavigateDetail = useCallback(
    ({ order_type, id }) => {
      navigation.navigate('PurchaseHistoryDetail', {
        orderId: id,
        orderType: order_type,
      });
    },
    [navigation]
  );

  // ============================================================================
  // FILTER LOGIC (client-side search only, time filter handled by API)
  // ============================================================================
  const filteredOrders = useMemo(() => {
    let filtered = orders;

    // Filter by search text (client-side)
    if (searchText.trim()) {
      const searchLower = searchText.toLowerCase().trim();
      filtered = filtered.filter(
        order =>
          order.reference_no?.toLowerCase().includes(searchLower) ||
          order.customer_name?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  }, [orders, searchText]);

  // ============================================================================
  // RENDER CALLBACKS
  // ============================================================================
  const renderOrderItem = useCallback(
    ({ item }) => (
      <OrderItem
        order={item}
        onNavigateDetail={handleNavigateDetail}
      />
    ),
    [handleNavigateDetail]
  );

  const keyExtractor = useCallback(item => `${item.order_type}-${item.id}`, []);

  const renderFooter = useCallback(() => {
    if (!loadingMore) return null;
    return (
      <View style={styles.loadingFooter}>
        <ActivityIndicator size="small" color={Colors.primary} />
      </View>
    );
  }, [loadingMore]);

  const renderEmpty = useCallback(() => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconWrapper}>
        <Icon name="receipt-outline" size={60} color="#9CA3AF" />
      </View>
      <Text style={styles.emptyTitle}>Không có đơn hàng nào</Text>
      <Text style={styles.emptySubtitle}>
        Lịch sử mua hàng của bạn sẽ hiển thị ở đây
      </Text>
    </View>
  ), []);

  // ============================================================================
  // FILTER MODAL
  // ============================================================================
  const FilterModal = () => (
    <Modal
      visible={showFilterModal}
      transparent={true}
      animationType="fade"
      onRequestClose={() => setShowFilterModal(false)}
    >
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={() => setShowFilterModal(false)}
      >
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Lọc theo thời gian</Text>
            <TouchableOpacity onPress={() => setShowFilterModal(false)}>
              <Icon name="close" size={24} color="#111827" />
            </TouchableOpacity>
          </View>

          {[
            { key: 'all', label: 'Tất cả' },
            { key: '3months', label: '3 tháng gần đây' },
            { key: '6months', label: '6 tháng gần đây' },
          ].map(option => (
            <TouchableOpacity
              key={option.key}
              style={[
                styles.filterOption,
                selectedFilter === option.key && styles.filterOptionActive,
              ]}
              onPress={() => handleFilterChange(option.key)}
            >
              <Text
                style={[
                  styles.filterOptionText,
                  selectedFilter === option.key && styles.filterOptionTextActive,
                ]}
              >
                {option.label}
              </Text>
              {selectedFilter === option.key && (
                <Icon name="checkmark" size={20} color={Colors.primary} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      </TouchableOpacity>
    </Modal>
  );

  // ============================================================================
  // MAIN RENDER
  // ============================================================================
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      {/* Header */}
      <View style={styles.headerWrapper}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Lịch sử mua hàng</Text>
          <View style={styles.headerIconButton} />
        </View>

        {/* Search Box */}
        <View style={styles.searchBox}>
          <Icon name="search-outline" size={18} color="#9CA3AF" />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm theo mã đơn hàng..."
            placeholderTextColor="#9CA3AF"
            value={searchText}
            onChangeText={setSearchText}
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Icon name="close-circle" size={18} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabWrapper}>
        <FlatList
          horizontal
          data={TABS}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
          keyExtractor={item => item.key}
          renderItem={({ item: tab }) => (
            <TouchableOpacity
              style={[
                styles.tabItem,
                selectedTab === tab.key && styles.tabItemActive,
              ]}
              onPress={() => handleTabChange(tab.key)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.tabText,
                  selectedTab === tab.key && styles.tabTextActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          )}
          ListFooterComponent={
            <TouchableOpacity
              style={styles.filterButtonCompact}
              onPress={() => setShowFilterModal(true)}
            >
              <Icon name="funnel-outline" size={18} color={Colors.primary} />
            </TouchableOpacity>
          }
        />
      </View>

      {/* Order List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          renderItem={renderOrderItem}
          keyExtractor={keyExtractor}
          contentContainerStyle={styles.ordersList}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
          onEndReached={onLoadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={renderEmpty}
        />
      )}

      <FilterModal />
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
  // Header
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
  // Tabs
  tabWrapper: {
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    paddingHorizontal: 16,
    gap: 8,
  },
  tabItem: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
  },
  tabItemActive: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#FFF',
  },
  filterButtonCompact: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EBF5FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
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
    color: '#6B7280',
  },
  loadingFooter: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  // Empty
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 60,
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
  },
  // Orders List
  ordersList: {
    padding: 16,
    paddingBottom: 24,
  },
  // Order Card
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
  // Order Actions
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
  // Promotion Badges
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
  // Gift Badge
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
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    width: '80%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  filterOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#F3F4F6',
  },
  filterOptionActive: {
    backgroundColor: '#EBF5FF',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  filterOptionText: {
    fontSize: 15,
    color: '#374151',
  },
  filterOptionTextActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
});

export default PurchaseHistoryScreen;
