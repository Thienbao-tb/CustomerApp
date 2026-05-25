import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../style/Colors';
import { AuthService } from '../../../../services/authService';
import { API_CONFIG } from '../../../../constant/ApiConfig';
const TodayTab = ({ navigation }) => {
  const [searchText, setSearchText] = useState('');
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch data from API
  const fetchInvoices = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      // Get auth token
      const token = await AuthService.getAuthToken();

      
      
      if (!token) {
        Alert.alert('Lỗi', 'Vui lòng đăng nhập lại');
        return;
      }

      // Call API
      const response = await fetch(API_CONFIG.DEBT.BYDAY, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });



      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      console.log('📦 API Response:', JSON.stringify(result, null, 2));
      
      // Check if response has success flag and data array
      if (!result.success) {
        console.warn('⚠️ API returned success: false');
        Alert.alert('Lỗi', 'Server trả về lỗi');
        return;
      }
      
      // Lấy array từ property "data" theo cấu trúc API getOrderByDay
      const orderData = result.data || [];
      
      console.log('📊 Order data count:', orderData.length);
      
      // Transform API data to match UI structure
      const transformedData = orderData.map((item, index) => {
        console.log(`📋 Item ${index}:`, {
          group_key: item.group_key,
          ngay: item.ngay,
          warehouse_name: item.warehouse_name,
          items_count: item.items?.length,
        });
        
        return {
          id: item.group_key || `${index + 1}`,
          date: formatDate(item.ngay),
          warehouse: item.warehouse_name || 'Không có kho',
          warehouseCode: item.warehouse_code || 'N/A',
          warehouseId: item.warehouse_id,
          totalProducts: item.items?.length || 0,
          muaHang: parseFloat(item.tien_mua) || 0,
          thanhToan: parseFloat(item.da_thanh_toan) || 0,
          conNo: parseFloat(item.chua_thanh_toan) || 0,
          rawDate: item.ngay,
          items: item.items || [],
        };
      });

      setInvoices(transformedData);
      console.log('✅ Fetched and transformed invoices:', transformedData.length);
      console.log('✅ Sample transformed data:', JSON.stringify(transformedData[0], null, 2));
      
    } catch (error) {
      console.error('❌ Error fetching invoices:', error);
      Alert.alert('Lỗi', 'Không thể tải dữ liệu. Vui lòng thử lại.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Format date from YYYY-MM-DD to DD/MM/YYYY
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const [year, month, day] = dateString.split('-');
    return `${day}/${month}/${year}`;
  };

  const formatCurrency = (amount) => {
    return Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  const handleInvoicePress = (invoice) => {
    console.log('🔗 Navigating to DailyTab with invoice:', JSON.stringify(invoice, null, 2));
    navigation.navigate('DailyTab', { invoice });
  };

  // Filter invoices based on search text
  const filteredInvoices = invoices.filter(invoice => {
    if (!searchText) return true;
    
    const searchLower = searchText.toLowerCase();
    return (
      invoice.date.includes(searchText) ||
      invoice.warehouse.toLowerCase().includes(searchLower) ||
      invoice.totalProducts.toString().includes(searchText)
    );
  });

  // Load data on mount
  useEffect(() => {
    fetchInvoices();
  }, []);

  // Loading state
  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>

      {/* No Data State */}
      {filteredInvoices.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Icon name="document-text-outline" size={64} color="#D1D5DB" />
          <Text style={styles.emptyText}>
            {searchText ? 'Không tìm thấy hóa đơn' : 'Chưa có dữ liệu'}
          </Text>
          {!searchText && (
            <TouchableOpacity 
              style={styles.retryButton}
              onPress={() => fetchInvoices()}
            >
              <Text style={styles.retryButtonText}>Thử lại</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        /* Invoice List */
        filteredInvoices.map((invoice, index) => (
          <TouchableOpacity 
            key={invoice.id} 
            style={styles.invoiceCard}
            onPress={() => handleInvoicePress(invoice)}
            activeOpacity={0.7}
          >
            <View style={styles.invoiceHeader}>
              <View style={styles.invoiceDateRow}>
                <View style={styles.dateIconWrapper}>
                  <Icon name="calendar" size={16} color={Colors.primary} />
                </View>
                <Text style={styles.invoiceDate}>{invoice.date}</Text>
              </View>
              <Icon name="chevron-forward" size={20} color="#9CA3AF" />
            </View>

            <View style={styles.warehouseRow}>
              <Icon name="location" size={16} color="#6B7280" />
              <Text style={styles.warehouseText}>{invoice.warehouse}</Text>
            </View>

            <View style={styles.productSummary}>
              <View style={styles.productBadge}>
                <Icon name="cube-outline" size={14} color={Colors.primary} />
                <Text style={styles.productBadgeText}>
                  {invoice.totalProducts} sản phẩm
                </Text>
              </View>
            </View>

            <View style={styles.invoiceFooter}>
              <View style={styles.invoiceTotal}>
                <Text style={styles.totalLabel}>Mua hàng</Text>
                <Text style={styles.totalValue}>{formatCurrency(invoice.muaHang)}đ</Text>
              </View>
              <View style={styles.invoiceTotal}>
                <Text style={styles.totalLabel}>Thanh toán</Text>
                <Text style={[styles.totalValue, styles.greenText]}>
                  {formatCurrency(invoice.thanhToan)}đ
                </Text>
              </View>
              <View style={styles.invoiceTotal}>
                <Text style={styles.totalLabel}>Còn nợ</Text>
                <Text style={[styles.totalValue, styles.redText]}>
                  {formatCurrency(invoice.conNo)}đ
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        ))
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  searchContainer: {
    backgroundColor: '#FFF',
    marginHorizontal: 12,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
    marginLeft: 8,
    padding: 0,
  },
  refreshButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 15,
    color: '#6B7280',
    fontWeight: '500',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  invoiceCard: {
    backgroundColor: '#FFF',
    marginHorizontal: 12,
    marginTop: 12,
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  invoiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  invoiceDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  invoiceDate: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  warehouseRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  warehouseText: {
    fontSize: 13,
    color: '#6B7280',
    marginLeft: 6,
    flex: 1,
    lineHeight: 18,
  },
  productSummary: {
    marginBottom: 12,
  },
  productBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  productBadgeText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600',
    marginLeft: 6,
  },
  invoiceFooter: {
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 12,
  },
  invoiceTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  totalLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  totalValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  greenText: {
    color: '#10B981',
  },
  redText: {
    color: '#EF4444',
  },
});

export default TodayTab;