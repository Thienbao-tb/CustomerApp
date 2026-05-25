import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../style/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import AppHeader from '../../components/AppHeader';
import { useLogout } from '../../hooks/useLogout';
import { useCustomAlert } from '../../hooks/useCustomAlert';
import CustomAlert from '../../components/CustomAlert';

const ProfileScreen = () => {
  const navigation = useNavigation();

  // Sử dụng custom alert hook
  const { alertConfig, showAlert, hideAlert } = useCustomAlert();

  // Sử dụng logout hook với showAlert
  const { loading, handleLogout, handleLogoutAll } = useLogout(
    navigation,
    showAlert,
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      <AppHeader
        title="Tài khoản"
        onBack={() => navigation.goBack()}
        showBack={false}
        backgroundColor={Colors.primary}
        titleColor="#FFF"
        height={60}
      />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Section: Tài khoản */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Tài khoản</Text>
        </View>

        <View style={styles.menuSection}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('PersonalInfo')}
            disabled={loading}
          >
            <Icon
              name="person-circle-outline"
              size={22}
              color={Colors.primary}
            />
            <Text style={styles.menuItemText}>Thông tin cá nhân</Text>
            <Icon name="chevron-forward" size={20} color="#CCC" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('PurchaseHistory')}
            disabled={loading}
          >
            <Icon name="time-outline" size={22} color={Colors.primary} />
            <Text style={styles.menuItemText}>Lịch sử mua hàng</Text>
            <Icon name="chevron-forward" size={20} color="#CCC" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('ChangePassword')}
            disabled={loading}
          >
            <Icon name="key-outline" size={22} color={Colors.primary} />
            <Text style={styles.menuItemText}>Đổi mật khẩu</Text>
            <Icon name="chevron-forward" size={20} color="#CCC" />
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Tài chính & Khuyến mãi</Text>
        </View>

        <View style={styles.menuSection}>
          <TouchableOpacity
            onPress={() => navigation.navigate('InvoiceDashboard')}
            style={styles.menuItem}
            disabled={loading}
          >
            <Icon name="card-outline" size={22} color={Colors.primary} />
            <Text style={styles.menuItemText}>Công nợ & Hóa đơn</Text>
            <Icon name="chevron-forward" size={20} color="#CCC" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('PromotionText')}
            disabled={loading}
          >
            <Icon name="pricetag-outline" size={22} color={Colors.primary} />
            <Text style={styles.menuItemText}>Khuyến mãi</Text>
            <Icon name="chevron-forward" size={20} color="#CCC" />
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Thông báo & Hỗ trợ</Text>
        </View>
        <View style={styles.menuSection}>
          <TouchableOpacity
            onPress={() => navigation.navigate('NotificationSettings')}
            style={styles.menuItem}
            disabled={loading}
          >
            <Icon
              name="notifications-outline"
              size={22}
              color={Colors.primary}
            />
            <Text style={styles.menuItemText}>Cài đặt thông báo</Text>
            <Icon name="chevron-forward" size={20} color="#CCC" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('Support')}
            style={styles.menuItem}
            disabled={loading}
          >
            <Icon name="help-circle-outline" size={22} color={Colors.primary} />
            <Text style={styles.menuItemText}>Hỗ trợ khách hàng</Text>
            <Icon name="chevron-forward" size={20} color="#CCC" />
          </TouchableOpacity>
        </View>

        {/* LOGOUT - Thiết bị hiện tại */}
        <TouchableOpacity
          style={[
            styles.menuItemLogout,
            loading && styles.menuItemLogoutDisabled,
          ]}
          onPress={handleLogout}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#333" />
          ) : (
            <>
              <Icon
                name="log-out-outline"
                size={18}
                color="#333"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.logoutText}>Đăng xuất</Text>
            </>
          )}
        </TouchableOpacity>

        {/* LOGOUT ALL - Tất cả thiết bị (OPTIONAL) */}
        {/* Uncomment nếu muốn sử dụng tính năng đăng xuất tất cả thiết bị */}
        {/* <TouchableOpacity
          style={[
            styles.menuItemLogoutAll,
            loading && styles.menuItemLogoutDisabled,
          ]}
          onPress={handleLogoutAll}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#EF4444" />
          ) : (
            <>
              <Icon
                name="power-outline"
                size={18}
                color="#EF4444"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.logoutAllText}>Đăng xuất tất cả thiết bị</Text>
            </>
          )}
        </TouchableOpacity> */}

        <View style={styles.bottomSpace} />
      </ScrollView>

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

// ======================== STYLES ========================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    marginBottom: 86,
  },
  content: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
  menuSection: {
    paddingHorizontal: 16,
    marginHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 8,
    backgroundColor: '#FFF',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  menuItemText: {
    flex: 1,
    fontSize: 15,
    color: '#333',
    marginLeft: 12,
  },

  // LOGOUT
  menuItemLogout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginHorizontal: 16,
    borderRadius: 8,
    marginTop: 16,
  },
  menuItemLogoutDisabled: {
    opacity: 0.5,
  },
  logoutText: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },

  // LOGOUT ALL (optional)
  menuItemLogoutAll: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginHorizontal: 16,
    borderRadius: 8,
    marginTop: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  logoutAllText: {
    fontSize: 14,
    color: '#EF4444',
    fontWeight: '500',
  },

  bottomSpace: {
    height: 40,
  },
});

export default ProfileScreen;
