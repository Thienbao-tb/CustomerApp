import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../style/Colors';
import { AuthService } from '../../../../services/authService';
import { API_CONFIG } from '../../../../constant/ApiConfig';
const OrderTab = ({ navigation }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState({
    total: 0,
    paid: 0,
    remaining: 0,
  });

  // Fetch orders from API
  const fetchOrders = async () => {
    try {
      setLoading(true);

      // Lấy token
      const authToken = await AuthService.getAuthToken();
      if (!authToken) {
        console.error('Chưa đăng nhập');
        return;
      }

      // Gọi API
      const response = await fetch(API_CONFIG.DEBT.ORDER, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
      });

      const jsonData = await response.json();

      if (jsonData.success && jsonData.data) {
        // API trả về { data: { total_orders, orders: [...] } }
        const ordersData = jsonData.data.orders || [];
        setOrders(ordersData);
        calculateSummary(ordersData);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  // Pull to refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchOrders();
    setRefreshing(false);
  }, []);

  // Calculate summary
  const calculateSummary = ordersList => {
    const total = ordersList.reduce(
      (sum, order) => sum + parseFloat(order.grand_total || 0),
      0,
    );
    const paid = ordersList.reduce(
      (sum, order) => sum + parseFloat(order.paid || 0),
      0,
    );
    const remaining = ordersList.reduce(
      (sum, order) => sum + parseFloat(order.debt || 0),
      0,
    );

    setSummary({
      total,
      paid,
      remaining,
    });
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const formatCurrency = amount => {
    return parseFloat(amount)
      .toFixed(0)
      .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };

  const formatDate = dateString => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}:00`;
  };

  const getPaymentStatus = status => {
    switch (status) {
      case 'paid':
      case 'dathanhtoan':
        return {
          text: 'Đã thanh toán',
          color: '#10B981',
          icon: 'checkmark-circle',
        };
      case 'chuathanhtoan':
        return { text: 'Chưa thanh toán', color: '#F59E0B', icon: 'time' };
      case 'thanhtoanmotphan':
        return { text: 'Thanh toán một phần', color: '#3B82F6', icon: 'card' };
      default:
        return {
          text: 'Không xác định',
          color: '#6B7280',
          icon: 'help-circle',
        };
    }
  };

  const getOrderStatus = status => {
    if (!status) return { text: 'Chờ xử lý', color: '#F59E0B', icon: 'time' };

    switch (status) {
      case 'completed':
        return {
          text: 'Hoàn thành',
          color: '#10B981',
          icon: 'checkmark-circle',
        };
      case 'delivering':
        return { text: 'Đang giao', color: '#3B82F6', icon: 'car' };
      case 'pending':
        return { text: 'Chờ xử lý', color: '#F59E0B', icon: 'time' };
      case 'cancelled':
        return { text: 'Đã hủy', color: '#EF4444', icon: 'close-circle' };
      default:
        return { text: 'Chờ xử lý', color: '#F59E0B', icon: 'time' };
    }
  };

  const renderOrderItem = ({ item }) => {
    const paymentStatus = getPaymentStatus(item.payment_status);
    const orderStatus = getOrderStatus(item.sale_status);
    const isPaid =
      item.payment_status === 'paid' || item.payment_status === 'dathanhtoan';
    const remaining = parseFloat(item.debt || 0);

    // Format products list
    const productsText = (item.items || [])
      .map(
        product =>
          `${product.product_name} (${Number(
            product.quantity,
          )} x ${formatCurrency(product.unit_price)})`,
      )
      .join('\n');

    return (
      <TouchableOpacity
        style={styles.orderCard}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('OrderDetail', { order: item })}
      >
        {/* Header */}
        <View style={styles.orderHeader}>
          <View style={styles.orderHeaderLeft}>
            <Text style={styles.orderCode}>{item.reference_no}</Text>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: orderStatus.color + '20' },
              ]}
            >
              <Icon
                name={orderStatus.icon}
                size={12}
                color={orderStatus.color}
              />
              <Text style={[styles.statusText, { color: orderStatus.color }]}>
                {orderStatus.text}
              </Text>
            </View>
          </View>
          <Text style={styles.orderDate}>{formatDate(item.order_date)}</Text>
        </View>

        {/* Info */}
        <View style={styles.orderInfo}>
          <View style={styles.infoRow}>
            <Icon name="location-outline" size={14} color="#6B7280" />
            <Text style={styles.infoText}>
              {item.warehouse_name || 'Không có kho'}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Icon name="cube-outline" size={14} color="#6B7280" />
            <Text style={styles.infoText}>{productsText}</Text>
          </View>
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Footer - Money Info */}
        <View style={styles.orderFooter}>
          <View style={styles.moneyRow}>
            <Text style={styles.moneyLabel}>Tổng cộng:</Text>
            <Text style={styles.moneyValue}>
              {formatCurrency(item.grand_total)}
            </Text>
          </View>
          <View style={styles.moneyRow}>
            <Text style={styles.moneyLabel}>Đã thanh toán:</Text>
            <Text style={[styles.moneyValue, styles.paidValue]}>
              {formatCurrency(item.paid)}
            </Text>
          </View>
          <View style={styles.moneyRow}>
            <Text style={styles.moneyLabel}>Dư nợ:</Text>
            <Text
              style={[
                styles.moneyValue,
                isPaid ? styles.successValue : styles.debtValue,
              ]}
            >
              {formatCurrency(remaining)}
            </Text>
          </View>
        </View>

        {/* Action Button */}
        <View style={[styles.actionButton, isPaid && styles.actionButtonPaid]}>
          <Icon
            name={paymentStatus.icon}
            size={16}
            color={paymentStatus.color}
          />
          <Text
            style={[styles.actionButtonText, { color: paymentStatus.color }]}
          >
            {paymentStatus.text}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Đang tải đơn hàng...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={orders}
        renderItem={renderOrderItem}
        keyExtractor={item => item.order_id.toString()}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[Colors.primary]}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="receipt-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyText}>Chưa có đơn hàng nào</Text>
          </View>
        }
      />

      {/* Summary Footer */}
      {orders.length > 0 && (
        <View style={styles.summaryFooter}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Tổng cộng:</Text>
            <Text style={styles.summaryValue}>
              {formatCurrency(summary.total)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Đã thanh toán:</Text>
            <Text style={[styles.summaryValue, styles.paidSummary]}>
              {formatCurrency(summary.paid)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Còn lại:</Text>
            <Text style={[styles.summaryValue, styles.debtSummary]}>
              {formatCurrency(summary.remaining)}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  listContent: {
    padding: 12,
    paddingBottom: 120,
  },
  orderCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  orderCode: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  orderDate: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  orderInfo: {
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#374151',
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 12,
  },
  orderFooter: {
    gap: 6,
    marginBottom: 12,
  },
  moneyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  moneyLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  moneyValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  paidValue: {
    color: '#10B981',
  },
  debtValue: {
    color: '#EF4444',
  },
  successValue: {
    color: '#10B981',
  },
  actionButton: {
    backgroundColor: '#FEF3C7',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F59E0B',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  actionButtonPaid: {
    backgroundColor: '#D1FAE5',
    borderColor: '#10B981',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  summaryFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFF',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  paidSummary: {
    color: '#10B981',
  },
  debtSummary: {
    color: '#EF4444',
  },
});

export default OrderTab;
