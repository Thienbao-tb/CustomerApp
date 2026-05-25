import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../style/Colors';
 
const PaymentTab = () => {
  const [payments] = useState([
    {
      id: '1',
      date: '10/12/2025 14:08:00',
      paymentCode: 'PAY/0049',
      orderCode: 'BH/0367',
      employee: 'Dược Kim Đô',
      paymentMethod: 'Tiền mặt',
      amount: 28500,
      note: 'Thu Bổn Hạng'
    },
    {
      id: '2',
      date: '10/12/2025 00:53:00',
      paymentCode: 'BH/0331',
      orderCode: 'BH/0366',
      employee: 'Dược Kim Đô',
      paymentMethod: 'Tiền mặt',
      amount: 525000,
      note: 'Thu Bổn Hạng'
    },
    {
      id: '3',
      date: '10/12/2025 00:52:00',
      paymentCode: 'BH/0330',
      orderCode: 'BH/0365',
      employee: 'Dược Kim Đô',
      paymentMethod: 'Chuyển khoản',
      amount: 0,
      note: 'Thu Bổn Hạng'
    },
    {
      id: '4',
      date: '09/12/2025 15:30:00',
      paymentCode: 'PAY/0048',
      orderCode: 'BH/0364',
      employee: 'Nguyễn Văn A',
      paymentMethod: 'Tiền mặt',
      amount: 150000,
      note: ''
    },
    {
      id: '5',
      date: '09/12/2025 10:20:00',
      paymentCode: 'PAY/0047',
      orderCode: 'BH/0363',
      employee: 'Trần Thị B',
      paymentMethod: 'Chuyển khoản',
      amount: 300000,
      note: 'Thanh toán đợt 1'
    },
  ]);

  const [expandedItems, setExpandedItems] = useState({});

  const formatCurrency = (amount) => {
    return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  const toggleExpand = (id) => {
    setExpandedItems(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const getPaymentMethodIcon = (method) => {
    switch (method) {
      case 'Tiền mặt':
        return 'cash-outline';
      case 'Chuyển khoản':
        return 'card-outline';
      default:
        return 'wallet-outline';
    }
  };

  const getPaymentMethodColor = (method) => {
    switch (method) {
      case 'Tiền mặt':
        return '#10B981';
      case 'Chuyển khoản':
        return '#3B82F6';
      default:
        return '#6B7280';
    }
  };

  // Tính tổng
  const totalAmount = payments.reduce((sum, item) => sum + item.amount, 0);

  const renderPaymentItem = ({ item }) => {
    const isExpanded = expandedItems[item.id];

    return (
      <TouchableOpacity 
        style={styles.paymentCard}
        onPress={() => toggleExpand(item.id)}
        activeOpacity={0.7}
      >
        {/* Compact View */}
        <View style={styles.compactView}>
          <View style={styles.leftSection}>
            <View style={styles.codeRow}>
              <Icon name="receipt" size={16} color={Colors.primary} />
              <Text style={styles.paymentCode}>{item.paymentCode}</Text>
            </View>
            <View style={styles.dateRow}>
              <Icon name="calendar-outline" size={12} color="#9CA3AF" />
              <Text style={styles.dateText}>{item.date}</Text>
            </View>
          </View>
          
          <View style={styles.rightSection}>
            <View style={[
              styles.methodBadge, 
              { backgroundColor: getPaymentMethodColor(item.paymentMethod) + '20' }
            ]}>
              <Icon 
                name={getPaymentMethodIcon(item.paymentMethod)} 
                size={12} 
                color={getPaymentMethodColor(item.paymentMethod)} 
              />
              <Text style={[
                styles.methodText,
                { color: getPaymentMethodColor(item.paymentMethod) }
              ]}>
                {item.paymentMethod}
              </Text>
            </View>
            <Text style={[styles.amountValue, item.amount === 0 && styles.zeroAmount]}>
              {formatCurrency(item.amount)}đ
            </Text>
          </View>

          <Icon 
            name={isExpanded ? "chevron-up" : "chevron-down"} 
            size={20} 
            color="#9CA3AF" 
            style={styles.expandIcon}
          />
        </View>

        {/* Expanded Details */}
        {isExpanded && (
          <View style={styles.expandedView}>
            <View style={styles.divider} />
            
            <View style={styles.detailRow}>
              <Icon name="document-text-outline" size={14} color="#6B7280" />
              <Text style={styles.detailLabel}>Hóa đơn:</Text>
              <Text style={styles.detailValue}>{item.orderCode}</Text>
            </View>

            <View style={styles.detailRow}>
              <Icon name="person-outline" size={14} color="#6B7280" />
              <Text style={styles.detailLabel}>Nhân viên:</Text>
              <Text style={styles.detailValue}>{item.employee}</Text>
            </View>

            {item.note && (
              <View style={styles.detailRow}>
                <Icon name="chatbox-outline" size={14} color="#6B7280" />
                <Text style={styles.detailLabel}>Ghi chú:</Text>
                <Text style={styles.detailValue}>{item.note}</Text>
              </View>
            )}

            <View style={styles.detailRow}>
              <Icon name="cash-outline" size={14} color="#6B7280" />
              <Text style={styles.detailLabel}>Số tiền:</Text>
              <Text style={[styles.detailValue, styles.detailTotal]}>
                {formatCurrency(item.amount)}đ
              </Text>
            </View>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header Info */}
      <View style={styles.headerInfo}>
        <View style={styles.headerItem}>
          <Icon name="receipt" size={18} color={Colors.primary} />
          <Text style={styles.headerLabel}>Tổng giao dịch: </Text>
          <Text style={styles.headerValue}>{payments.length}</Text>
        </View>
        <View style={styles.headerItem}>
          <Icon name="checkmark-circle" size={18} color="#10B981" />
          <Text style={styles.headerLabel}>Đã thanh toán</Text>
        </View>
      </View>

      <FlatList
        data={payments}
        renderItem={renderPaymentItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      {/* Summary Footer */}
      <View style={styles.summaryFooter}>
        <View style={styles.summaryContent}>
          <View style={styles.summaryIcon}>
            <Icon name="wallet" size={24} color={Colors.primary} />
          </View>
          <View style={styles.summaryInfo}>
            <Text style={styles.summaryLabel}>Tổng thanh toán</Text>
            <Text style={styles.summaryValue}>{formatCurrency(totalAmount)}đ</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  headerInfo: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    marginHorizontal: 12,
    marginTop: 12,
    marginBottom: 8,
    padding: 12,
    borderRadius: 10,
    justifyContent: 'space-around',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  headerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  headerValue: {
    fontSize: 15,
    color: '#111827',
    fontWeight: '700',
  },
  listContent: {
    padding: 12,
    paddingBottom: 100,
  },
  paymentCard: {
    backgroundColor: '#FFF',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  compactView: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  leftSection: {
    flex: 1,
    gap: 4,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  paymentCode: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  rightSection: {
    alignItems: 'flex-end',
    gap: 4,
  },
  methodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  methodText: {
    fontSize: 11,
    fontWeight: '600',
  },
  amountValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#10B981',
  },
  zeroAmount: {
    color: '#9CA3AF',
  },
  expandIcon: {
    marginLeft: 4,
  },
  expandedView: {
    marginTop: 12,
    gap: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginBottom: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingVertical: 2,
  },
  detailLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    width: 80,
  },
  detailValue: {
    flex: 1,
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },
  detailTotal: {
    fontWeight: '700',
    color: '#10B981',
  },
  summaryFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFF',
    padding: 16,
    borderTopWidth: 2,
    borderTopColor: Colors.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  summaryContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryInfo: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
    marginBottom: 2,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#10B981',
  },
});

export default PaymentTab;