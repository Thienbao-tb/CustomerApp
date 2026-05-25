import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Modal,
  FlatList,
} from 'react-native';
import AppHeader from '../../components/AppHeader';
import { SafeAreaView } from 'react-native-safe-area-context';
import Colors from '../../style/Colors';
import { useNavigation } from '@react-navigation/native';
 
// Dữ liệu mẫu
const PROVINCES = [
  { id: 1, name: 'Cần Thơ' },
  { id: 2, name: 'Hồ Chí Minh' },
  { id: 3, name: 'Hà Nội' },
  { id: 4, name: 'Đà Nẵng' },
];

const WARDS = {
  1: [
    { id: 1, name: 'Phường Cái Khế' },
    { id: 2, name: 'Phường An Hòa' },
    { id: 3, name: 'Phường Hưng Thạnh' },
    { id: 4, name: 'Phường Lê Bình' },
    { id: 5, name: 'Phường Hưng Phú' },
  ],
  2: [
    { id: 6, name: 'Phường Bến Nghé' },
    { id: 7, name: 'Phường Bến Thành' },
  ],
};

export default function UpdateAddressScreen() {
  const navigation = useNavigation();
  
  const [province, setProvince] = useState({ id: 1, name: 'Cần Thơ' });
  const [ward, setWard] = useState({ id: 3, name: 'Phường Hưng Thạnh' });
  const [detailAddress, setDetailAddress] = useState('Nguyễn Văn Cừ');
  
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState(''); // 'province', 'ward'
  const [modalData, setModalData] = useState([]);

  const openModal = (type) => {
    setModalType(type);
    if (type === 'province') {
      setModalData(PROVINCES);
    } else if (type === 'ward') {
      setModalData(WARDS[province.id] || []);
    }
    setModalVisible(true);
  };

  const selectItem = (item) => {
    if (modalType === 'province') {
      setProvince(item);
      setWard({ id: null, name: '' });
    } else if (modalType === 'ward') {
      setWard(item);
    }
    setModalVisible(false);
  };

  const handleSave = () => {
    // Logic lưu địa chỉ
    const fullAddress = `${detailAddress}, ${ward.name}, ${province.name}`;
    console.log('Địa chỉ đầy đủ:', fullAddress);
    navigation.goBack();
  };

  const getFullAddress = () => {
    const parts = [];
    if (detailAddress) parts.push(detailAddress);
    if (ward.name) parts.push(ward.name);
    if (province.name) parts.push(province.name);
    return parts.join(', ');
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title="Cập nhật địa chỉ"
        onBack={() => navigation.goBack()}
        showBack={true}
        backgroundColor={Colors.primary}
        titleColor="#FFF"
        height={60}
      />

      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false}
      >
        {/* Address Selection */}
        <View style={styles.section}>
          {/* Province */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Tỉnh/Thành phố <Text style={styles.required}>*</Text></Text>
            <TouchableOpacity 
              style={styles.selectInput}
              onPress={() => openModal('province')}
            >
              <Text style={[styles.selectText, !province.name && styles.placeholderText]}>
                {province.name || 'Chọn Tỉnh/Thành phố'}
              </Text>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Ward */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Phường/Xã <Text style={styles.required}>*</Text></Text>
            <TouchableOpacity 
              style={[styles.selectInput, !province.id && styles.selectDisabled]}
              onPress={() => province.id && openModal('ward')}
              disabled={!province.id}
            >
              <Text style={[styles.selectText, !ward.name && styles.placeholderText]}>
                {ward.name || 'Chọn Phường/Xã'}
              </Text>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Detail Address */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Địa chỉ chi tiết <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={detailAddress}
              onChangeText={setDetailAddress}
              placeholder="Số nhà, tên đường..."
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>
        </View>

        {/* Full Address Preview */}
        {getFullAddress() && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Địa chỉ đầy đủ</Text>
            <View style={styles.addressPreview}>
              <Text style={styles.addressPreviewText}>{getFullAddress()}</Text>
            </View>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Footer Button */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.saveButton}
          onPress={handleSave}
        >
          <Text style={styles.saveButtonText}>Lưu địa chỉ</Text>
        </TouchableOpacity>
      </View>

      {/* Selection Modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setModalVisible(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {modalType === 'province' && 'Chọn Tỉnh/Thành phố'}
                {modalType === 'ward' && 'Chọn Phường/Xã'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={modalData}
              keyExtractor={(item) => item.id.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => selectItem(item)}
                >
                  <Text style={styles.modalItemText}>{item.name}</Text>
                  {((modalType === 'province' && province.id === item.id) ||
                    (modalType === 'ward' && ward.id === item.id)) && (
                    <Text style={styles.checkIcon}>✓</Text>
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
  },
  section: {
    backgroundColor: '#fff',
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 8,
  },
  required: {
    color: '#ef4444',
  },
  selectInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#fff',
  },
  selectDisabled: {
    backgroundColor: '#f9fafb',
    opacity: 0.6,
  },
  selectText: {
    fontSize: 14,
    color: '#111827',
    flex: 1,
  },
  placeholderText: {
    color: '#9ca3af',
  },
  chevron: {
    fontSize: 20,
    color: '#9ca3af',
    marginLeft: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#fff',
  },
  textArea: {
    minHeight: 80,
  },
  addressPreview: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  pinIcon: {
    fontSize: 16,
    marginRight: 8,
    marginTop: 2,
  },
  addressPreviewText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    flex: 1,
  },
  footer: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  saveButton: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  closeButton: {
    fontSize: 24,
    color: '#6b7280',
    paddingHorizontal: 8,
  },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modalItemText: {
    fontSize: 15,
    color: '#111827',
  },
  checkIcon: {
    fontSize: 18,
    color: '#2563eb',
    fontWeight: 'bold',
  },
});