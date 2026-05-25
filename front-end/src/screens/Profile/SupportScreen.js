import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Linking,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../style/Colors';
import AppHeader from '../../components/AppHeader';

const SupportScreen = () => {
  const navigation = useNavigation();
  
  // State để quản lý FAQ expand/collapse
  const [expandedFAQ, setExpandedFAQ] = useState(null);

  // Dữ liệu FAQ
  const faqData = [
    {
      id: 1,
      question: 'Làm thế nào để đặt hàng?',
      answer: 'Để đặt hàng, bạn thực hiện các bước sau:\n\n1. Đăng nhập vào tài khoản của bạn\n2. Tìm kiếm sản phẩm cần mua\n3. Thêm sản phẩm vào giỏ hàng\n4. Kiểm tra giỏ hàng và xác nhận đơn hàng\n5. Chọn phương thức thanh toán và hoàn tất'
    },
    {
      id: 2,
      question: 'Các phương thức thanh toán được hỗ trợ?',
      answer: 'Chúng tôi hỗ trợ các phương thức thanh toán sau:\n\n• Chuyển khoản ngân hàng: Chuyển khoản qua các ngân hàng liên kết\n• Tiền mặt: Thanh toán khi giao hàng (COD)\n• Công nợ: Thanh toán theo chu kỳ (dành cho khách hàng thân thiết)'
    },
    {
      id: 3,
      question: 'Thời gian giao hàng là bao lâu?',
      answer: 'Thời gian giao hàng phụ thuộc vào khu vực:\n\n• Nội thành TP.HCM: 1-2 ngày làm việc\n• Các tỉnh thành khác: 2-5 ngày làm việc\n• Vùng sâu vùng xa: 5-7 ngày làm việc\n\nĐối với đơn hàng khẩn cấp, vui lòng liên hệ hotline để được hỗ trợ giao hàng nhanh.'
    },
    {
      id: 4,
      question: 'Chính sách đổi trả hàng như thế nào?',
      answer: 'Điều kiện đổi trả:\n\n• Sản phẩm còn nguyên seal, chưa qua sử dụng\n• Trong vòng 7 ngày kể từ ngày nhận hàng\n• Có hóa đơn mua hàng đầy đủ\n• Sản phẩm bị lỗi do nhà sản xuất\n\nLưu ý: Một số sản phẩm đặc biệt không áp dụng đổi trả. Vui lòng liên hệ bộ phận CSKH để biết thêm chi tiết.'
    },
    {
      id: 5,
      question: 'Làm thế nào để đảm bảo sản phẩm chính hãng?',
      answer: 'Chúng tôi cam kết 100% sản phẩm chính hãng thông qua:\n\n• Nhập khẩu trực tiếp từ các nhà sản xuất uy tín\n• Có đầy đủ giấy tờ chứng nhận nguồn gốc xuất xứ\n• Hệ thống kiểm tra chất lượng nghiêm ngặt\n• Mã vạch và tem chống hàng giả trên mỗi sản phẩm\n\nNếu phát hiện hàng giả, chúng tôi sẽ bồi thường 200% giá trị đơn hàng.'
    },
  ];

  // Dữ liệu liên kết hữu ích
  const usefulLinks = [
    {
      id: 1,
      icon: 'book-outline',
      title: 'Hướng dẫn sử dụng',
      subtitle: 'Chi tiết cách sử dụng ứng dụng',
      action: () => handleLinkPress('Hướng dẫn sử dụng')
    },
    {
      id: 2,
      icon: 'shield-checkmark-outline',
      title: 'Chính sách bảo mật',
      subtitle: 'Chúng tôi bảo vệ thông tin của bạn',
      action: () => handleLinkPress('Chính sách bảo mật')
    },
    {
      id: 3,
      icon: 'swap-horizontal-outline',
      title: 'Chính sách đổi trả',
      subtitle: 'Điều kiện và quy trình đổi trả',
      action: () => handleLinkPress('Chính sách đổi trả')
    },
    {
      id: 4,
      icon: 'videocam-outline',
      title: 'Video hướng dẫn',
      subtitle: 'Xem video hướng dẫn chi tiết',
      action: () => handleLinkPress('Video hướng dẫn')
    },
  ];

  // Xử lý gọi điện thoại
  const handleCallPress = () => {
    const phoneNumber = '028.3815 1929';
    Alert.alert(
      'Gọi điện hỗ trợ',
      `Bạn có muốn gọi đến ${phoneNumber}?`,
      [
        {
          text: 'Hủy',
          style: 'cancel'
        },
        {
          text: 'Gọi',
          onPress: () => {
            Linking.openURL(`tel:${phoneNumber.replace('-', '')}`)
              .catch(err => {
                console.error('Lỗi khi gọi điện:', err);
                Alert.alert('Lỗi', 'Không thể thực hiện cuộc gọi');
              });
          }
        }
      ]
    );
  };

  // Xử lý gửi email
  const handleEmailPress = () => {
    const email = 'support@kimdo.com';
    Linking.openURL(`mailto:${email}`)
      .catch(err => {
        console.error('Lỗi khi mở email:', err);
        Alert.alert('Lỗi', 'Không thể mở ứng dụng email');
      });
  };

  // Xử lý toggle FAQ
  const toggleFAQ = (id) => {
    setExpandedFAQ(expandedFAQ === id ? null : id);
  };

  // Xử lý click vào liên kết hữu ích
  const handleLinkPress = (linkName) => {
    Alert.alert(
      linkName,
      'Chức năng đang được phát triển. Vui lòng thử lại sau.',
      [{ text: 'OK' }]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

      <AppHeader
        title="Hỗ trợ khách hàng"
        onBack={() => navigation.goBack()}
        showBack={true}
        backgroundColor={Colors.primary}
        titleColor="#FFF"
        height={60}
      />

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Section: Thông tin liên hệ */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Thông tin liên hệ</Text>
          
          <View style={styles.contactCard}>
            {/* Hotline */}
            <TouchableOpacity 
              style={styles.contactItem}
              onPress={handleCallPress}
              activeOpacity={0.7}
            >
              <View style={styles.contactIconContainer}>
                <Icon name="call" size={22} color={Colors.primary} />
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactLabel}>Hotline hỗ trợ</Text>
                <Text style={styles.contactValue}>028.3815 1929</Text>
              </View>
              <Icon name="chevron-forward" size={20} color="#CCC" />
            </TouchableOpacity>

            {/* Email */}
            <TouchableOpacity 
              style={styles.contactItem}
              onPress={handleEmailPress}
              activeOpacity={0.7}
            >
              <View style={styles.contactIconContainer}>
                <Icon name="mail" size={22} color={Colors.primary} />
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactLabel}>Email hỗ trợ</Text>
                <Text style={styles.contactValue}>dpkimdo@gmail.com</Text>
              </View>
              <Icon name="chevron-forward" size={20} color="#CCC" />
            </TouchableOpacity>

            {/* Fax */}
            <View style={styles.contactItem}>
              <View style={styles.contactIconContainer}>
                <Icon name="print" size={22} color={Colors.primary} />
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactLabel}>Fax</Text>
                <Text style={styles.contactValue}>028 3971 8443</Text>
              </View>
            </View>

            {/* Giờ làm việc */}
            {/* <View style={styles.contactItem}>
              <View style={styles.contactIconContainer}>
                <Icon name="time" size={22} color={Colors.primary} />
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactLabel}>Giờ làm việc</Text>
                <Text style={styles.contactValue}>Thứ 2 - Thứ 6: 8:00 - 17:30</Text>
                <Text style={styles.contactValue}>Thứ 7: 8:00 - 12:00</Text>
              </View>
            </View> */}
          </View>
        </View>

        {/* Section: Câu hỏi thường gặp */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Câu hỏi thường gặp (FAQ)</Text>
          
          <View style={styles.faqCard}>
            {faqData.map((item, index) => (
              <View key={item.id}>
                <TouchableOpacity 
                  style={styles.faqItem}
                  onPress={() => toggleFAQ(item.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.faqHeader}>
                    <View style={styles.faqIconContainer}>
                      <Icon 
                        name="help-circle" 
                        size={20} 
                        color={expandedFAQ === item.id ? Colors.primary : Colors.textLight} 
                      />
                    </View>
                    <Text style={[
                      styles.faqQuestion,
                      expandedFAQ === item.id && styles.faqQuestionActive
                    ]}>
                      {item.question}
                    </Text>
                    <Icon 
                      name={expandedFAQ === item.id ? 'chevron-up' : 'chevron-down'} 
                      size={20} 
                      color={Colors.textLight} 
                    />
                  </View>
                  
                  {expandedFAQ === item.id && (
                    <View style={styles.faqAnswerContainer}>
                      <Text style={styles.faqAnswer}>{item.answer}</Text>
                    </View>
                  )}
                </TouchableOpacity>
                
                {/* Divider - không hiển thị cho item cuối */}
                {index < faqData.length - 1 && <View style={styles.faqDivider} />}
              </View>
            ))}
          </View>
        </View>

        {/* Section: Liên kết hữu ích */}
        {/* <View style={styles.section}>
          <Text style={styles.sectionTitle}>Liên kết hữu ích</Text>
          
          <View style={styles.linksCard}>
            {usefulLinks.map((link, index) => (
              <View key={link.id}>
                <TouchableOpacity 
                  style={styles.linkItem}
                  onPress={link.action}
                  activeOpacity={0.7}
                >
                  <View style={styles.linkIconContainer}>
                    <Icon name={link.icon} size={22} color={Colors.primary} />
                  </View>
                  <View style={styles.linkInfo}>
                    <Text style={styles.linkTitle}>{link.title}</Text>
                    <Text style={styles.linkSubtitle}>{link.subtitle}</Text>
                  </View>
                  <Icon name="chevron-forward" size={20} color="#CCC" />
                </TouchableOpacity>
                
                
                {index < usefulLinks.length - 1 && <View style={styles.linkDivider} />}
              </View>
            ))}
          </View>
        </View> */}

        <View style={styles.bottomSpace} />
      </ScrollView>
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
  scrollContent: {
    paddingBottom: 20,
  },
  
  // Section
  section: {
    marginTop: 16,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },

  // Contact Card
  contactCard: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    paddingVertical: 8,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  contactIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryLight3,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  contactInfo: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 13,
    color: Colors.textLight,
    marginBottom: 2,
  },
  contactValue: {
    fontSize: 15,
    color: Colors.text,
    fontWeight: '500',
    marginTop: 2,
  },

  // FAQ Card
  faqCard: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    overflow: 'hidden',
  },
  faqItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  faqIconContainer: {
    marginRight: 10,
  },
  faqQuestion: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    fontWeight: '500',
    lineHeight: 20,
  },
  faqQuestionActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  faqAnswerContainer: {
    marginTop: 12,
    marginLeft: 30,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  faqAnswer: {
    fontSize: 14,
    color: Colors.textLight,
    lineHeight: 22,
  },
  faqDivider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginHorizontal: 16,
  },

  // Links Card
  linksCard: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    overflow: 'hidden',
  },
  linkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  linkIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryLight3,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  linkInfo: {
    flex: 1,
  },
  linkTitle: {
    fontSize: 15,
    color: Colors.text,
    fontWeight: '500',
    marginBottom: 2,
  },
  linkSubtitle: {
    fontSize: 13,
    color: Colors.textLight,
    marginTop: 2,
  },
  linkDivider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginHorizontal: 16,
  },

  bottomSpace: {
    height: 40,
  },
});

export default SupportScreen;
