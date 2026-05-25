// screens/Auth/RegisterScreen.js
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  StatusBar,
  Image,
  ScrollView,
  Modal,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Logo from '../../assets/images/logo/kimdo.png';
import { useRegister } from '../../hooks/useRegister';
import CustomAlert from '../../components/CustomAlert';

const PRIMARY = '#2563EB';

/* ─── Reusable location picker modal ─── */
function LocationPickerModal({ visible, title, data, loading, onSelect, onClose }) {
  const [search, setSearch] = useState('');

  const filtered = data.filter(item =>
    item.ten.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={modal.overlay}>
        <View style={modal.sheet}>
          {/* Header */}
          <View style={modal.header}>
            <Text style={modal.title}>{title}</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Icon name="close" size={22} color="#374151" />
            </TouchableOpacity>
          </View>

          {/* Search */}
          <View style={modal.searchBox}>
            <Icon name="search-outline" size={18} color="#9CA3AF" />
            <TextInput
              style={modal.searchInput}
              placeholder="Tìm kiếm..."
              placeholderTextColor="#9CA3AF"
              value={search}
              onChangeText={setSearch}
            />
          </View>

          {/* List */}
          {loading ? (
            <ActivityIndicator style={{ marginTop: 32 }} color={PRIMARY} />
          ) : (
            <FlatList
              data={filtered}
              keyExtractor={item => String(item.id)}
              renderItem={({ item }) => (
                <TouchableOpacity style={modal.item} onPress={() => { setSearch(''); onSelect(item); }}>
                  <Text style={modal.itemText}>{item.ten}</Text>
                  <Icon name="chevron-forward-outline" size={16} color="#D1D5DB" />
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => <View style={modal.separator} />}
              ListEmptyComponent={
                <Text style={modal.emptyText}>Không tìm thấy kết quả</Text>
              }
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

/* ─── Main Screen ─── */
export default function RegisterScreen() {
  const navigation = useNavigation();
  const [secure, setSecure] = useState(true);
  const [secureConfirm, setSecureConfirm] = useState(true);

  const {
    fullName, setFullName,
    email, setEmail,
    phone, setPhone,
    password, setPassword,
    confirmPassword, setConfirmPassword,
    address, setAddress,
    saleCode, setSaleCode,
    provinces, wards,
    selectedProvince, selectedWard,
    loadingProvinces, loadingWards,
    provinceModalVisible, setProvinceModalVisible,
    wardModalVisible, setWardModalVisible,
    handleSelectProvince, handleSelectWard,
    handleRegister,
    loading,
    errors,
    alertConfig,
    hideAlert,
  } = useRegister(navigation);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* LOGO */}
        <View style={styles.logoWrapper}>
          <Image source={Logo} style={styles.logoImage} />
        </View>


        {/* FORM */}
        <View style={styles.form}>

          {/* Họ tên */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Họ và tên</Text>
            <View style={[styles.inputBox, errors.fullName && styles.inputBoxError]}>
              <Icon name="person-outline" size={20} color="#9CA3AF" />
              <TextInput
                style={styles.input}
                placeholder="Nhập họ và tên"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="words"
                value={fullName}
                onChangeText={setFullName}
                editable={!loading}
              />
            </View>
            {errors.fullName && <Text style={styles.errorText}>{errors.fullName}</Text>}
          </View>

          {/* Tỉnh / Thành phố */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Tỉnh / Thành phố</Text>
            <TouchableOpacity
              style={[styles.inputBox, errors.province && styles.inputBoxError]}
              activeOpacity={0.7}
              onPress={() => !loading && setProvinceModalVisible(true)}
            >
              <Icon name="location-outline" size={20} color="#9CA3AF" />
              <Text style={[styles.selectPlaceholder, selectedProvince && styles.selectValue]}>
                {selectedProvince ? selectedProvince.ten : 'Chọn tỉnh / thành phố'}
              </Text>
              {loadingProvinces
                ? <ActivityIndicator size="small" color="#9CA3AF" />
                : <Icon name="chevron-down-outline" size={18} color="#9CA3AF" />
              }
            </TouchableOpacity>
            {errors.province && <Text style={styles.errorText}>{errors.province}</Text>}
          </View>

          {/* Phường / Xã */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Phường / Xã</Text>
            <TouchableOpacity
              style={[styles.inputBox, !selectedProvince && styles.inputBoxDisabled, errors.ward && styles.inputBoxError]}
              activeOpacity={selectedProvince ? 0.7 : 1}
              onPress={() => selectedProvince && !loading && setWardModalVisible(true)}
            >
              <Icon name="map-outline" size={20} color="#9CA3AF" />
              <Text style={[styles.selectPlaceholder, selectedWard && styles.selectValue]}>
                {selectedWard ? selectedWard.ten : 'Chọn phường / xã'}
              </Text>
              {loadingWards
                ? <ActivityIndicator size="small" color="#9CA3AF" />
                : <Icon name="chevron-down-outline" size={18} color="#9CA3AF" />
              }
            </TouchableOpacity>
            {!selectedProvince
              ? <Text style={styles.hintText}>Vui lòng chọn tỉnh / thành phố trước</Text>
              : errors.ward && <Text style={styles.errorText}>{errors.ward}</Text>
            }
          </View>

          {/* Địa chỉ cụ thể */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Địa chỉ cụ thể</Text>
            <View style={[styles.inputBox, errors.address && styles.inputBoxError]}>
              <Icon name="home-outline" size={20} color="#9CA3AF" />
              <TextInput
                style={styles.input}
                placeholder="Số nhà, tên đường..."
                placeholderTextColor="#9CA3AF"
                value={address}
                onChangeText={setAddress}
                editable={!loading}
              />
            </View>
            {errors.address && <Text style={styles.errorText}>{errors.address}</Text>}
          </View>

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <View style={[styles.inputBox, errors.email && styles.inputBoxError]}>
              <Icon name="mail-outline" size={20} color="#9CA3AF" />
              <TextInput
                style={styles.input}
                placeholder="Nhập email"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                editable={!loading}
              />
            </View>
            {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
          </View>

          {/* Số điện thoại */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Số điện thoại</Text>
            <View style={[styles.inputBox, errors.phone && styles.inputBoxError]}>
              <Icon name="call-outline" size={20} color="#9CA3AF" />
              <TextInput
                style={styles.input}
                placeholder="Nhập số điện thoại"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                editable={!loading}
              />
            </View>
            {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}
          </View>

          {/* Mật khẩu */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Mật khẩu</Text>
            <View style={[styles.inputBox, errors.password && styles.inputBoxError]}>
              <Icon name="lock-closed-outline" size={20} color="#9CA3AF" />
              <TextInput
                style={styles.input}
                placeholder="Nhập mật khẩu"
                placeholderTextColor="#9CA3AF"
                secureTextEntry={secure}
                value={password}
                onChangeText={setPassword}
                editable={!loading}
              />
              <TouchableOpacity onPress={() => setSecure(v => !v)} disabled={loading}>
                <Icon name={secure ? 'eye-off-outline' : 'eye-outline'} size={20} color="#9CA3AF" />
              </TouchableOpacity>
            </View>
            {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
          </View>

          {/* Nhập lại mật khẩu */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nhập lại mật khẩu</Text>
            <View style={[styles.inputBox, errors.confirmPassword && styles.inputBoxError]}>
              <Icon name="lock-closed-outline" size={20} color="#9CA3AF" />
              <TextInput
                style={styles.input}
                placeholder="Xác nhận mật khẩu"
                placeholderTextColor="#9CA3AF"
                secureTextEntry={secureConfirm}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                editable={!loading}
              />
              <TouchableOpacity onPress={() => setSecureConfirm(v => !v)} disabled={loading}>
                <Icon name={secureConfirm ? 'eye-off-outline' : 'eye-outline'} size={20} color="#9CA3AF" />
              </TouchableOpacity>
            </View>
            {errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}
          </View>

          {/* Mã nhân viên sale */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              Mã nhân viên Sale{' '}
              <Text style={styles.optionalTag}>(không bắt buộc)</Text>
            </Text>
            <View style={styles.inputBox}>
              <Icon name="briefcase-outline" size={20} color="#9CA3AF" />
              <TextInput
                style={styles.input}
                placeholder="Nhập mã nhân viên (nếu có)"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="characters"
                value={saleCode}
                onChangeText={setSaleCode}
              />
            </View>
          </View>

          {/* Register Button */}
          <TouchableOpacity
            style={[styles.registerButton, loading && styles.registerButtonDisabled]}
            activeOpacity={0.8}
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color="#FFF" size="small" />
                <Text style={styles.registerText}> Đang đăng ký...</Text>
              </View>
            ) : (
              <Text style={styles.registerText}>Đăng ký</Text>
            )}
          </TouchableOpacity>

          {/* Login redirect */}
          <View style={styles.loginRow}>
            <Text style={styles.loginHint}>Đã có tài khoản? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')} disabled={loading}>
              <Text style={styles.loginLink}>Đăng nhập</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Province Picker Modal */}
      <LocationPickerModal
        visible={provinceModalVisible}
        title="Chọn tỉnh / thành phố"
        data={provinces}
        loading={loadingProvinces}
        onSelect={handleSelectProvince}
        onClose={() => setProvinceModalVisible(false)}
      />

      {/* Ward Picker Modal */}
      <LocationPickerModal
        visible={wardModalVisible}
        title="Chọn phường / xã"
        data={wards}
        loading={loadingWards}
        onSelect={handleSelectWard}
        onClose={() => setWardModalVisible(false)}
      />

      {/* Alert */}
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
}

/* ─── Styles ─── */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },

  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
  },

  logoWrapper: { alignItems: 'center', marginBottom: 16 },
  logoImage: { width: 110, height: 110, resizeMode: 'contain' },

  screenTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 4,
  },
  screenSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 28,
  },

  form: { marginBottom: 8 },
  inputGroup: { marginBottom: 16 },

  label: { fontSize: 14, color: '#4B5563', marginBottom: 6 },
  optionalTag: { fontSize: 12, color: '#9CA3AF', fontWeight: '400' },

  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 50,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  inputBoxDisabled: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
    opacity: 0.6,
  },
  input: { flex: 1, fontSize: 15, marginLeft: 8, color: '#111827' },
  selectPlaceholder: { flex: 1, fontSize: 15, marginLeft: 8, color: '#9CA3AF' },
  selectValue: { color: '#111827' },
  hintText: { fontSize: 12, color: '#9CA3AF', marginTop: 4, marginLeft: 4 },

  registerButton: {
    backgroundColor: PRIMARY,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    shadowColor: PRIMARY,
    shadowOpacity: 0.22,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  registerText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  registerButtonDisabled: { backgroundColor: '#93BBFD', shadowOpacity: 0, elevation: 0 },
  loadingContainer: { flexDirection: 'row', alignItems: 'center' },
  errorText: { fontSize: 12, color: '#EF4444', marginTop: 4, marginLeft: 4, fontWeight: '500' },
  inputBoxError: { borderColor: '#EF4444', borderWidth: 1.5, backgroundColor: '#FEF2F2' },

  loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  loginHint: { fontSize: 14, color: '#6B7280' },
  loginLink: { fontSize: 14, fontWeight: '600', color: PRIMARY },
});

/* ─── Modal styles ─── */
const modal = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '75%',
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  title: { fontSize: 16, fontWeight: '700', color: '#111827' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    marginLeft: 8,
    color: '#111827',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  itemText: { fontSize: 15, color: '#111827', flex: 1 },
  separator: { height: 1, backgroundColor: '#F3F4F6', marginHorizontal: 20 },
  emptyText: {
    textAlign: 'center',
    color: '#9CA3AF',
    fontSize: 14,
    marginTop: 32,
  },
});

