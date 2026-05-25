import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, StatusBar, ActivityIndicator, Alert, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../style/Colors';
import AppHeader from '../../components/AppHeader';
import { AuthService } from '../../services/authService';
import { API_CONFIG } from '../../constant/ApiConfig';
// Import các tab components
import TodayTab from './Tabs/Daily/TodayTab';
import InvoiceTab from './Tabs/Invoice/InvoiceTab';
import OrderTab from './Tabs/Order/OrderTab';
import PaymentTab from './Tabs/Payment/PaymentTab';

const DebtInvoiceDashboard = ({ navigation }) => {
  const [selectedTab, setSelectedTab] = useState('today');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // State cho dữ liệu từ API
  const [debtData, setDebtData] = useState({
    tong_tien_mua: 0,
    tong_da_thanh_toan: 0,
    tong_cong_no: 0,
    tong_don_hang: 0,
    don_da_thanh_toan: 0,
    don_chua_thanh_toan: 0
  });

  // Danh sách filter options
  const filterOptions = [
    { key: 'today', label: 'Theo ngày', icon: 'calendar-outline', description: 'Xem chi tiết theo từng ngày' },
    { key: 'invoice', label: 'Hóa đơn công nợ', icon: 'receipt-outline', description: 'Danh sách hóa đơn chưa thanh toán' },
    { key: 'order', label: 'Đơn hàng', icon: 'cart-outline', description: 'Tất cả đơn hàng đã đặt' },
    // { key: 'payment', label: 'Thanh toán', icon: 'card-outline', description: 'Lịch sử các khoản thanh toán' }
  ];

  const currentFilter = filterOptions.find(opt => opt.key === selectedTab);

  useEffect(() => {
    fetchDebtData();
  }, []);

  const fetchDebtData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const authToken = await AuthService.getAuthToken();
      
      if (!authToken) {
        setError('Vui lòng đăng nhập để xem thông tin');
        setLoading(false);
        
        setTimeout(() => {
          Alert.alert(
            'Chưa đăng nhập',
            'Bạn cần đăng nhập để xem thông tin công nợ',
            [
              {
                text: 'Đăng nhập',
                onPress: () => navigation.navigate('Login')
              },
              {
                text: 'Hủy',
                style: 'cancel',
                onPress: () => navigation.goBack()
              }
            ]
          );
        }, 100);
        return;
      }

      console.log('🟢 [DebtDashboard] Fetching debt data with token...');
      
      const response = await fetch(API_CONFIG.DEBT.DASHBOARD, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          setError('Phiên đăng nhập hết hạn');
          Alert.alert(
            'Phiên đăng nhập hết hạn',
            'Vui lòng đăng nhập lại',
            [
              {
                text: 'Đăng nhập',
                onPress: async () => {
                  await AuthService.logout();
                  navigation.navigate('Login');
                }
              }
            ]
          );
          return;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success && result.data) {
        setDebtData({
          tong_tien_mua: result.data.raw_values.tong_tien_mua,
          tong_da_thanh_toan: result.data.raw_values.tong_da_thanh_toan,
          tong_cong_no: result.data.raw_values.tong_cong_no,
          tong_don_hang: result.data.tong_don_hang,
          don_da_thanh_toan: result.data.don_da_thanh_toan,
          don_chua_thanh_toan: result.data.don_chua_thanh_toan
        });
        console.log('✅ [DebtDashboard] Data loaded successfully');
      } else {
        throw new Error(result.message || 'Không thể tải dữ liệu');
      }
    } catch (err) {
      console.error('❌ [DebtDashboard] Error fetching debt data:', err);
      setError(err.message || 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  // Dữ liệu tổng quan (gộp tất cả)
  const overviewData = [
    {
      icon: 'cash-outline',
      value: debtData.tong_tien_mua,
      label: 'Tiền mua',
      iconColor: Colors.primary,
      iconBg: '#E3F2FD',
      textColor: Colors.text
    },
    {
      icon: 'checkmark-circle-outline',
      value: debtData.tong_da_thanh_toan,
      label: 'Tổng thanh toán',
      iconColor: '#10B981',
      iconBg: '#D1FAE5',
      textColor: Colors.text
    },
    {
      icon: 'alert-circle-outline',
      value: debtData.tong_cong_no,
      label: 'Tổng công nợ',
      iconColor: '#EF4444',
      iconBg: '#FEE2E2',
      textColor: Colors.text
    },
    {
      icon: 'cart-outline',
      value: debtData.tong_don_hang,
      label: 'Tổng mua',
      iconColor: '#8B5CF6',
      iconBg: '#F3E5F5',
      textColor: Colors.text,
      isNumber: true
    }
  ];

  const formatCurrency = (amount) => {
    return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  const getDynamicFontSize = () => {
    const values = overviewData
      .filter(item => !item.isNumber)
      .map(item => item.value);
    
    const maxLength = Math.max(
      ...values.map(value => formatCurrency(value).length)
    );
    
    if (maxLength <= 6) return 16;
    if (maxLength <= 9) return 14;
    if (maxLength <= 13) return 12;
    return 10;
  };

  const renderTabContent = () => {
    switch (selectedTab) {
      case 'today':
        return <TodayTab navigation={navigation} />;
      case 'invoice':
        return <InvoiceTab />;
      case 'order':
        return <OrderTab />;
      case 'payment':
        return <PaymentTab />;
      default:
        return <TodayTab navigation={navigation} />;
    }
  };

  const handleSelectFilter = (key) => {
    setSelectedTab(key);
    setShowFilterModal(false);
  };

  const dynamicFontSize = getDynamicFontSize();

  // Loading state
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
        <AppHeader
          title="Công nợ & Hóa đơn"
          onBack={() => navigation.goBack()}
          showBack={true}
          backgroundColor={Colors.primary}
          titleColor="#FFF"
          height={60}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error state
  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
        <AppHeader
          title="Công nợ & Hóa đơn"
          onBack={() => navigation.goBack()}
          showBack={true}
          backgroundColor={Colors.primary}
          titleColor="#FFF"
          height={60}
        />
        <View style={styles.errorContainer}>
          <Icon name="alert-circle-outline" size={48} color="#fa603d" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchDebtData}>
            <Text style={styles.retryButtonText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      {/* Header */}
      <AppHeader
        title="Công nợ & Hóa đơn"
        onBack={() => navigation.goBack()}
        showBack={true}
        backgroundColor={Colors.primary}
        titleColor="#FFF"
        height={60}
      />

      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Tổng quan */}
        <View style={styles.overviewContainer}>
          <View style={styles.overviewHeader}>
            <Icon name="stats-chart" size={22} color={Colors.primary} />
            <Text style={styles.overviewTitle}>Tổng quan</Text>
          </View>
          
          <View style={styles.cardGrid}>
            {overviewData.map((item, index) => (
              <View key={index} style={styles.summaryCard}>
                <View style={[styles.cardIconWrapper, { backgroundColor: item.iconBg }]}>
                  <Icon name={item.icon} size={20} color={item.iconColor} />
                </View>
                <Text 
                  style={[
                    styles.cardValue, 
                    { 
                      fontSize: item.isNumber ? 16 : dynamicFontSize,
                      color: item.textColor 
                    }
                  ]} 
                  numberOfLines={1}
                >
                  {item.isNumber ? item.value : formatCurrency(item.value)}
                </Text>
                <Text style={[styles.cardLabel, { color: Colors.textLight }]} numberOfLines={2}>
                  {item.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Filter Selector */}
        <View style={styles.filterContainer}>
          <View style={styles.filterHeader}>
            <Text style={styles.filterHeaderText}>Xem chi tiết</Text>
          </View>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowFilterModal(true)}
            activeOpacity={0.7}
          >
            <View style={styles.filterButtonLeft}>
              <Icon name={currentFilter.icon} size={20} color={Colors.primary} />
              <View style={styles.filterButtonTextWrapper}>
                <Text style={styles.filterButtonLabel}>Đang xem</Text>
                <Text style={styles.filterButtonText}>{currentFilter.label}</Text>
              </View>
            </View>
            <Icon name="chevron-down" size={20} color="#9CA3AF" />
          </TouchableOpacity>
        </View>

        {/* Render nội dung tab được chọn */}
        {renderTabContent()}
      </ScrollView>

      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        transparent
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
              <Text style={styles.modalTitle}>Chọn loại xem</Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowFilterModal(false)}
              >
                <Icon name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.filterList}>
              {filterOptions.map((option) => (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.filterItem,
                    selectedTab === option.key && styles.filterItemActive,
                  ]}
                  onPress={() => handleSelectFilter(option.key)}
                  activeOpacity={0.7}
                >
                  <View style={[
                    styles.filterItemIconWrapper,
                    selectedTab === option.key && styles.filterItemIconWrapperActive
                  ]}>
                    <Icon
                      name={option.icon}
                      size={22}
                      color={selectedTab === option.key ? Colors.primary : '#6B7280'}
                    />
                  </View>
                  <View style={styles.filterItemTextWrapper}>
                    <Text style={[
                      styles.filterItemLabel,
                      selectedTab === option.key && styles.filterItemLabelActive
                    ]}>
                      {option.label}
                    </Text>
                    <Text style={styles.filterItemDescription}>
                      {option.description}
                    </Text>
                  </View>
                  {selectedTab === option.key && (
                    <Icon
                      name="checkmark-circle"
                      size={24}
                      color={Colors.primary}
                    />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 24,
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    color: '#374151',
    textAlign: 'center',
    fontWeight: '500',
  },
  retryButton: {
    marginTop: 20,
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '600',
  },
  overviewContainer: {
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F5F5F5',
  },
  overviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  overviewTitle: {
    marginLeft: 8,
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
  },
  cardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  summaryCard: {
    width: '48%',
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    minHeight: 110,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardValue: {
    fontWeight: '700',
    marginBottom: 4,
    textAlign: 'center',
  },
  cardLabel: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 15,
    fontWeight: '500',
  },
  filterContainer: {
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F5F5F5',
  },
  filterHeader: {
    marginBottom: 12,
  },
  filterHeaderText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
  },
  filterButtonLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  filterButtonTextWrapper: {
    marginLeft: 12,
    flex: 1,
  },
  filterButtonLabel: {
    fontSize: 11,
    color: '#9CA3AF',
    marginBottom: 2,
  },
  filterButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
  
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  modalCloseButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterList: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  filterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginTop: 8,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterItemActive: {
    backgroundColor: Colors.primary + '10',
    borderColor: Colors.primary,
  },
  filterItemIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  filterItemIconWrapperActive: {
    backgroundColor: Colors.primary + '15',
  },
  filterItemTextWrapper: {
    flex: 1,
  },
  filterItemLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  filterItemLabelActive: {
    color: Colors.primary,
  },
  filterItemDescription: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
});

export default DebtInvoiceDashboard