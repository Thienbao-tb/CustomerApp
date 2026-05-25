import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../style/Colors';

const formatCurrency = value => {
  const numericValue = Number.parseFloat(value ?? 0);
  const safeValue = Number.isFinite(numericValue) ? numericValue : 0;
  return `${safeValue.toLocaleString('vi-VN')}đ`;
};

const ProductPurchaseModal = React.memo(({
  visible,
  product,
  brandDisplay,
  unitDisplay,
  priceValue,
  subtotalValue,
  quantity,
  onClose,
  onDecrease,
  onIncrease,
  onChangeQuantity,
  onQuantityBlur,
  onQuantityFocus,
  onAddToCart,
  onBuyNow,
  isLoading,
}) => {
  const priceText = useMemo(() => formatCurrency(priceValue), [priceValue]);
  const subtotalText = useMemo(() => formatCurrency(subtotalValue), [subtotalValue]);

  if (!product) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 16 : 0}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            onPress={onClose}
            activeOpacity={1}
          />
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Chọn số lượng</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Icon name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <View style={styles.sheetDivider} />
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.sheetProductSection}>
                <Text style={styles.sheetProductName}>{product.name}</Text>
                <View style={styles.sheetProductInfo}>
                  <View style={styles.sheetInfoRow}>
                    <Text style={styles.sheetInfoLabel}>Mã sản phẩm:</Text>
                    <Text style={styles.sheetInfoValue}>{product.code || 'N/A'}</Text>
                  </View>
                  <View style={styles.sheetInfoRow}>
                    <Text style={styles.sheetInfoLabel}>NSX:</Text>
                    <Text style={styles.sheetInfoValue}>{brandDisplay || 'N/A'}</Text>
                  </View>
                  <View style={styles.sheetInfoRow}>
                    <Text style={styles.sheetInfoLabel}>Đơn vị:</Text>
                    <Text style={styles.sheetInfoValue}>{unitDisplay || 'N/A'}</Text>
                  </View>
                  <View style={styles.sheetInfoRow}>
                    <Text style={styles.sheetInfoLabel}>Giá:</Text>
                    <Text style={styles.sheetInfoValue}>{priceText}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.sheetDivider} />

              <View style={styles.sheetBlock}>
                <Text style={styles.sheetLabel}>Số lượng</Text>
                <View style={styles.qtyRow}>
                  <TouchableOpacity
                    style={styles.qtyButton}
                    onPress={onDecrease}
                    disabled={isLoading}
                  >
                    <Text style={styles.qtyButtonText}>−</Text>
                  </TouchableOpacity>
                  <TextInput
                    style={styles.qtyInput}
                    value={String(quantity)}
                    onChangeText={onChangeQuantity}
                    onBlur={onQuantityBlur}
                    onFocus={onQuantityFocus}
                    keyboardType="number-pad"
                    editable={!isLoading}
                    maxLength={5}
                  />
                  <TouchableOpacity
                    style={styles.qtyButton}
                    onPress={onIncrease}
                    disabled={isLoading}
                  >
                    <Text style={styles.qtyButtonText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.summaryColumn}>
                <View style={styles.summaryRowItem}>
                  <Text style={styles.summaryLabel}>Tạm tính</Text>
                  <Text style={styles.summaryPrice}>{subtotalText}</Text>
                </View>
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[styles.addToCartButton, isLoading && styles.buttonDisabled]}
                  onPress={onAddToCart}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color={Colors.primary} />
                  ) : (
                    <Text style={styles.addToCartText}>Thêm vào giỏ</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.buyNowButton, isLoading && styles.buttonDisabled]}
                  onPress={onBuyNow}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : (
                    <Text style={styles.buyNowText}>Mua ngay</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
});

const styles = StyleSheet.create({
  keyboardAvoidingContainer: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalBackdrop: {
    flex: 1,
  },
  bottomSheet: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 20,
    maxHeight: '80%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginTop: 8,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
  },
  closeButton: {
    position: 'absolute',
    right: 0,
    padding: 4,
  },
  sheetProductSection: {
    paddingBottom: 0,
  },
  sheetProductInfo: {
    flex: 1,
  },
  sheetProductName: {
    fontSize: 17,
    color: '#111827',
    fontWeight: '800',
    marginBottom: 8,
  },
  sheetInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sheetInfoLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  sheetInfoValue: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
    marginLeft: 12,
  },
  sheetDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 16,
  },
  sheetBlock: {
    marginBottom: 16,
  },
  sheetLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 8,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  qtyButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyButtonText: {
    fontSize: 18,
    color: '#111827',
  },
  qtyInput: {
    minWidth: 50,
    height: 32,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    paddingVertical: 0,
    paddingHorizontal: 8,
  },
  summaryColumn: {
    marginBottom: 16,
    gap: 6,
  },
  summaryRowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  summaryPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  addToCartButton: {
    flex: 1,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.primary,
    paddingVertical: 12,
    alignItems: 'center',
  },
  addToCartText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
  },
  buyNowButton: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    alignItems: 'center',
  },
  buyNowText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});

export default ProductPurchaseModal;