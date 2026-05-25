import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Modal,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import Colors from '../../style/Colors';
import { useFeedback } from '../../hooks/useFeedback';
import { TopicToSubjectMap } from '../../models/FeedbackModel';
import { useCustomAlert } from '../../hooks/useCustomAlert';
import CustomAlert from '../../components/CustomAlert';

const FeedbackScreen = () => {
  const navigation = useNavigation();
  const { loading, submitFeedback } = useFeedback();
  const { alertConfig, showAlert, hideAlert } = useCustomAlert();

  const [selectedTopic, setSelectedTopic] = useState(null);
  const [showTopicModal, setShowTopicModal] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);

  // Danh sách chủ đề
  const topics = [
    { id: 1, label: 'Chất lượng sản phẩm', icon: 'star-outline' },
    { id: 2, label: 'Dịch vụ khách hàng', icon: 'people-outline' },
    { id: 3, label: 'Giao hàng', icon: 'bicycle-outline' },
    { id: 4, label: 'Giá cả', icon: 'pricetag-outline' },
    { id: 5, label: 'Website/Ứng dụng', icon: 'phone-portrait-outline' },
    { id: 6, label: 'Khác', icon: 'ellipsis-horizontal-outline' },
  ];

  const handleSelectTopic = topic => {
    setSelectedTopic(topic);
    setShowTopicModal(false);
  };

  const handleSubmit = async () => {
    // Validation
    if (!selectedTopic) {
      showAlert('Thông báo', 'Vui lòng chọn chủ đề góp ý', [
        { text: 'OK' }
      ]);
      return;
    }

    if (!feedbackText.trim()) {
      showAlert('Thông báo', 'Vui lòng nhập nội dung góp ý', [
        { text: 'OK' }
      ]);
      return;
    }

    // Gọi API
    const result = await submitFeedback({
      subject: TopicToSubjectMap[selectedTopic.id] || selectedTopic.label,
      content: feedbackText.trim(),
      isAnonymous: isAnonymous,
    });

    // Xử lý kết quả
    if (result.success) {
      showAlert(
        'Thành công',
        result.message ||
          (isAnonymous
            ? 'Góp ý ẩn danh của bạn đã được gửi thành công!'
            : 'Cảm ơn bạn đã gửi góp ý! Chúng tôi sẽ xem xét và phản hồi sớm nhất.'),
        [
          {
            text: 'OK',
            onPress: () => {
              // Reset form
              setSelectedTopic(null);
              setFeedbackText('');
              setIsAnonymous(false);
              // Quay lại màn hình trước
              navigation.navigate('MainTabs');
            },
          },
        ],
      );
    } else {
      showAlert(
        'Lỗi',
        result.message || 'Không thể gửi góp ý. Vui lòng thử lại sau.',
        [{ text: 'Đóng' }],
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      {/* HEADER */}
      <View style={styles.headerWrapper}>
        <TouchableOpacity
          style={styles.headerIconButton}
          onPress={() => navigation.goBack()}
          disabled={loading}
        >
          <Icon name="chevron-back" size={22} color="#FFF" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Góp ý</Text>

        <View style={styles.headerIconButton} />
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Banner */}
        <View style={styles.bannerCard}>
          <View style={styles.bannerIconWrapper}>
            <Icon name="chatbubbles" size={32} color={Colors.primary} />
          </View>
          <Text style={styles.bannerTitle}>Ý kiến của bạn rất quan trọng!</Text>
          <Text style={styles.bannerSubtitle}>
            Chúng tôi luôn lắng nghe và cải thiện để phục vụ bạn tốt hơn
          </Text>
        </View>

        {/* Form */}
        <View style={styles.formCard}>
          {/* Chọn chủ đề */}
          <View style={styles.formGroup}>
            <Text style={styles.formLabel}>
              Chủ đề <Text style={styles.required}>*</Text>
            </Text>
            <TouchableOpacity
              style={styles.selectButton}
              onPress={() => setShowTopicModal(true)}
              disabled={loading}
            >
              {selectedTopic ? (
                <View style={styles.selectedTopicContent}>
                  <Icon
                    name={selectedTopic.icon}
                    size={20}
                    color="#6B7280"
                    style={styles.selectedTopicIcon}
                  />
                  <Text style={styles.selectedTopicText}>
                    {selectedTopic.label}
                  </Text>
                </View>
              ) : (
                <Text style={styles.selectPlaceholder}>Chọn chủ đề góp ý</Text>
              )}
              <Icon name="chevron-down" size={20} color="#9CA3AF" />
            </TouchableOpacity>
          </View>

          {/* Nội dung góp ý */}
          <View style={styles.formGroup}>
            <Text style={styles.formLabel}>
              Nội dung góp ý <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.textareaWrapper}>
              <TextInput
                style={styles.textarea}
                placeholder="Chia sẻ ý kiến, đề xuất hoặc phản hồi của bạn..."
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={8}
                textAlignVertical="top"
                value={feedbackText}
                onChangeText={setFeedbackText}
                maxLength={500}
                editable={!loading}
              />
            </View>
            <Text style={styles.charCount}>{feedbackText.length}/500</Text>
          </View>

          {/* Gửi ẩn danh */}
          {/* <View style={styles.anonymousSection}>
            <View style={styles.anonymousLeft}>
              <View style={styles.anonymousIconWrapper}>
                <Icon name="eye-off-outline" size={20} color={Colors.primary} />
              </View>
              <View style={styles.anonymousTextWrapper}>
                <Text style={styles.anonymousTitle}>Gửi ẩn danh</Text>
                <Text style={styles.anonymousSubtitle}>
                  Thông tin của bạn sẽ được ẩn đi
                </Text>
              </View>
            </View>
            <Switch
              value={isAnonymous}
              onValueChange={setIsAnonymous}
              trackColor={{ false: '#E5E7EB', true: Colors.primary + '40' }}
              thumbColor={isAnonymous ? Colors.primary : '#F3F4F6'}
              ios_backgroundColor="#E5E7EB"
              disabled={loading}
            />
          </View> */}

          {/* Note */}
          {!isAnonymous && (
            <View style={styles.noteBox}>
              <Icon
                name="information-circle-outline"
                size={18}
                color="#6B7280"
              />
              <Text style={styles.noteText}>
                Chúng tôi sẽ sử dụng thông tin tài khoản của bạn để liên hệ phản
                hồi
              </Text>
            </View>
          )}

          {isAnonymous && (
            <View style={[styles.noteBox, styles.anonymousNote]}>
              <Icon name="shield-checkmark-outline" size={18} color="#10B981" />
              <Text style={[styles.noteText, { color: '#059669' }]}>
                Góp ý của bạn sẽ được gửi ẩn danh. Chúng tôi không thể liên hệ
                lại.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Submit Button */}
      <View style={styles.actionBar}>
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          activeOpacity={0.8}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <>
              <Icon
                name={isAnonymous ? 'eye-off' : 'paper-plane'}
                size={18}
                color="#FFF"
              />
              <Text style={styles.submitButtonText}>
                {isAnonymous ? 'Gửi ẩn danh' : 'Gửi góp ý'}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Modal chọn chủ đề */}
      <Modal
        visible={showTopicModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowTopicModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowTopicModal(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chọn chủ đề</Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowTopicModal(false)}
              >
                <Icon name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.topicList}>
              {topics.map(topic => (
                <TouchableOpacity
                  key={topic.id}
                  style={[
                    styles.topicItem,
                    selectedTopic?.id === topic.id && styles.topicItemActive,
                  ]}
                  onPress={() => handleSelectTopic(topic)}
                  activeOpacity={0.7}
                >
                  <Icon
                    name={topic.icon}
                    size={22}
                    color="#6B7280"
                    style={styles.topicItemIcon}
                  />
                  <Text style={styles.topicLabel}>{topic.label}</Text>
                  {selectedTopic?.id === topic.id && (
                    <Icon
                      name="checkmark-circle"
                      size={22}
                      color={Colors.primary}
                    />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Custom Alert */}
      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        buttons={alertConfig.buttons}
        onDismiss={hideAlert}
      />
    </SafeAreaView>
  );
};

export default FeedbackScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },

  // HEADER
  headerWrapper: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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

  // SCROLL VIEW
  scrollView: {
    flex: 1,
  },

  // BANNER
  bannerCard: {
    backgroundColor: '#FFF',
    margin: 16,
    marginBottom: 12,
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  bannerIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  bannerSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },

  // FORM
  formCard: {
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  required: {
    color: '#EF4444',
  },

  // SELECT BUTTON
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  selectPlaceholder: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  selectedTopicContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  selectedTopicIcon: {
    marginRight: 10,
  },
  selectedTopicText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },

  // TEXTAREA
  textareaWrapper: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
  },
  textarea: {
    fontSize: 14,
    color: '#111827',
    minHeight: 140,
    maxHeight: 200,
  },
  charCount: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'right',
    marginTop: 4,
  },

  // ANONYMOUS SECTION
  anonymousSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  anonymousLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  anonymousIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  anonymousTextWrapper: {
    flex: 1,
  },
  anonymousTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  anonymousSubtitle: {
    fontSize: 12,
    color: '#6B7280',
  },

  // NOTE BOX
  noteBox: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 12,
  },
  anonymousNote: {
    backgroundColor: '#D1FAE5',
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 18,
    marginLeft: 8,
  },

  // ACTION BAR
  actionBar: {
    backgroundColor: '#FFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 5,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 8,
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFF',
    marginLeft: 8,
  },

  // MODAL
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

  // TOPIC LIST
  topicList: {
    paddingHorizontal: 16,
  },
  topicItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginTop: 8,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
  },
  topicItemActive: {
    backgroundColor: Colors.primary + '10',
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  topicItemIcon: {
    marginRight: 12,
  },
  topicLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
});
