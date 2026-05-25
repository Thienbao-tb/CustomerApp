import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import Colors from '../../style/Colors';
import AppHeader from '../../components/AppHeader';
import { AuthService } from '../../services/authService';

const PersonalInfoScreen = () => {
  const navigation = useNavigation();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userInfo, setUserInfo] = useState(null);
  const [customerInfo, setCustomerInfo] = useState(null);

  // Load dữ liệu khi component mount
  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      setLoading(true);
      
      // Lấy dữ liệu từ AsyncStorage
      const user = await AuthService.getUserInfo();
      const customer = await AuthService.getCustomerInfo();
      
      console.log('User Info:', user);
      console.log('Customer Info:', customer);
      
      setUserInfo(user);
      setCustomerInfo(customer);
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Hàm refresh user info (pull-to-refresh)
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      console.log('🔄 [PersonalInfoScreen] Refreshing user info...');
      const refreshResult = await AuthService.refreshUserInfo();
      
      console.log('[PersonalInfoScreen] Refresh result:', refreshResult);
      
      // Nếu cần đăng nhập lại (token hết hạn, account bị khóa...)
      if (refreshResult.needReLogin) {
        console.log('⚠️ [PersonalInfoScreen] Need re-login:', refreshResult.message);
        setRefreshing(false);
        
        // Show alert và navigate về Login
        Alert.alert(
          'Phiên đăng nhập hết hạn',
          refreshResult.message || 'Vui lòng đăng nhập lại',
          [
            {
              text: 'Đồng ý',
              onPress: () => navigation.replace('Login'),
            },
          ],
          { cancelable: false }
        );
        return;
      }
      
      // ✅ Refresh thành công hoặc dùng cache -> load lại data
      await loadUserData();
      
      console.log('✅ [PersonalInfoScreen] Refresh completed successfully');
    } catch (error) {
      console.error('❌ [PersonalInfoScreen] Error during refresh:', error);
    } finally {
      setRefreshing(false);
    }
  };

  // Hiển thị loading
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
        <AppHeader
          title="Thông tin cá nhân"
          onBack={() => navigation.goBack()}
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

  // Hiển thị thông tin
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      <AppHeader
        title="Thông tin cá nhân"
        onBack={() => navigation.goBack()}
        showBack={true}
        backgroundColor={Colors.primary}
        titleColor="#FFF"
        height={60}
      />
      
      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Card thông tin chính */}
        <View style={styles.topCard}>
          <View style={styles.avatar}>
            <Icon name="person" size={32} color="#FFF" />
          </View>
          <View style={styles.topInfo}>
            <Text style={styles.nameText}>
              {customerInfo?.name || 'Chưa cập nhật'}
            </Text>
          </View>
        </View>

        {/* Thông tin cơ bản */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Thông tin cơ bản</Text>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Mã khách hàng</Text>
            <View style={styles.infoRight}>
              <Text style={styles.infoValue}>
                {customerInfo?.customer_code || 'Chưa có'}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Tên công ty</Text>
            <View style={styles.infoRight}>
              <Text style={styles.infoValue}>
                {customerInfo?.company || 'Chưa cập nhật'}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Mã số thuế</Text>
            <View style={styles.infoRight}>
              <Text style={styles.infoValue}>
                {customerInfo?.vat_no || 'Chưa có'}
              </Text>
            </View>
          </View>


          {/* <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Nhóm khách hàng</Text>
            <View style={styles.infoRight}>
              <Text style={styles.infoValue}>
                {customerInfo?.groupName || 'Chưa phân loại'}
              </Text>
            </View>
          </View> */}
        </View>

        {/* Thông tin liên hệ */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Liên hệ</Text>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Số điện thoại</Text>
            <View style={styles.infoRight}>
              <Text style={styles.infoValue}>
                {customerInfo?.phone || 'Chưa có'}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Email</Text>
            <View style={styles.infoRight}>
              <Text style={styles.infoValue}>
                {customerInfo?.email || 'Chưa có'}
              </Text>
            </View>
          </View>
        </View>

        {/* Địa chỉ */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Địa chỉ</Text>
        </View>

        <View style={styles.addressCard}>
          <View style={styles.addressRow}>
            <Icon
              name="location-outline"
              size={18}
              color={Colors.primary}
              style={{ marginRight: 8 }}
            />
            <Text style={styles.addressText}>
              {customerInfo?.address_new || customerInfo?.address || 'Chưa cập nhật địa chỉ'}
              {customerInfo?.city ? `, ${customerInfo.city}` : ''}
            </Text>
          </View>
        </View>

        {/* Thông tin VAT (nếu có) */}
        {customerInfo?.vatAddress && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Thông tin xuất VAT</Text>
            </View>

            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Tên mua VAT</Text>
                <View style={styles.infoRight}>
                  <Text style={styles.infoValue}>
                    {customerInfo.nameBuyVat || 'Chưa có'}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Địa chỉ VAT</Text>
                <View style={styles.infoRight}>
                  <Text style={styles.infoValue}>
                    {customerInfo.vatAddress}
                  </Text>
                </View>
              </View>
            </View>
          </>
        )}

        {/* Thông tin tài khoản */}
        {customerInfo?.bankAccount && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Thông tin ngân hàng</Text>
            </View>

            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Tài khoản ngân hàng</Text>
                <View style={styles.infoRight}>
                  <Text style={styles.infoValue}>
                    {customerInfo.bankAccount}
                  </Text>
                </View>
              </View>
            </View>
          </>
        )}

        {/* Ghi chú (nếu có) */}
        {/* {customerInfo?.ghichu && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Ghi chú</Text>
            </View>

            <View style={styles.addressCard}>
              <Text style={styles.noteText}>{customerInfo.ghichu}</Text>
            </View>
          </>
        )} */}

        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  content: {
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
  topCard: {
  flexDirection: 'row',
  alignItems: 'center',  // Giữ nguyên
  backgroundColor: '#FFF',
  marginHorizontal: 16,
  marginTop: 12,
  borderRadius: 8,
  paddingHorizontal: 16,
  paddingVertical: 12,
},
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topInfo: {
    marginLeft: 12,
    flex: 1,              // Thêm dòng này
    justifyContent: 'center',  // Thêm dòng này để căn giữa nội dung
  },
  nameText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    // lineHeight: 24,     // Có thể thêm để text cân đối hơn
  },
  subText: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4B5563',
  },
  infoCard: {
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  infoLabel: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  infoRight: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 2,
  },
  infoValue: {
    fontSize: 14,
    color: '#111827',
    textAlign: 'right',
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
  },
  addressCard: {
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  addressText: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
    lineHeight: 20,
  },
  noteText: {
    fontSize: 14,
    color: '#111827',
    lineHeight: 20,
  },
  bottomSpace: {
    height: 40,
  },
});

export default PersonalInfoScreen;