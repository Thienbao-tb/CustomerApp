import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

// Component đếm ngược thời gian - Optimized version
const CountdownTimer = ({ scheduledSyncAt, onExpire }) => {
  const [timeRemaining, setTimeRemaining] = useState({ minutes: 0, seconds: 0 });
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    if (!scheduledSyncAt) return;

    const calculateTimeRemaining = () => {
      const now = new Date();
      const scheduledTime = new Date(scheduledSyncAt);
      const diffMs = scheduledTime - now;

      if (diffMs <= 0) {
        if (!isExpired) {
          setIsExpired(true);
          setTimeRemaining({ minutes: 0, seconds: 0 });
          // Gọi callback để thông báo cho component cha
          if (onExpire) {
            onExpire();
          }
        }
        return;
      }

      const totalSeconds = Math.floor(diffMs / 1000);
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;

      setTimeRemaining({ minutes, seconds });
      setIsExpired(false);
    };

    // Tính toán ngay lập tức
    calculateTimeRemaining();

    // Cập nhật mỗi giây
    const interval = setInterval(calculateTimeRemaining, 1000);

    // Cleanup
    return () => clearInterval(interval);
  }, [scheduledSyncAt, isExpired, onExpire]);

  // Format số thành 2 chữ số (01, 02, ... 09, 10, 11)
  const formatNumber = (num) => {
    return num.toString().padStart(2, '0');
  };

  if (isExpired) {
    return (
      <View style={styles.draftNoticeContainer}>
        <View style={styles.draftNoticeIconWrapper}>
          <Icon name="checkmark-circle-outline" size={16} color="#10B981" />
        </View>
        <View style={styles.draftNoticeTextWrapper}>
          <Text style={styles.draftNoticeTitle}>
            Đơn hàng đã được gửi đi xử lý
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.draftNoticeContainer}>
      <View style={styles.draftNoticeIconWrapper}>
        <Icon name="time-outline" size={16} color="#7C3AED" />
      </View>
      <View style={styles.draftNoticeTextWrapper}>
        <Text style={styles.draftNoticeTitle}>
          Còn{' '}
          <Text style={styles.countdownText}>
            {formatNumber(timeRemaining.minutes)}:{formatNumber(timeRemaining.seconds)}
          </Text>
          {' '}để chỉnh sửa
        </Text>
        <Text style={styles.draftNoticeSubtitle}>
          Sau thời gian này đơn hàng sẽ được gửi về bộ phận điều phối để xử lý
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  draftNoticeContainer: {
    flexDirection: 'row',
    backgroundColor: '#F5F3FF',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
    marginBottom: 8,
    alignItems: 'flex-start',
  },
  draftNoticeIconWrapper: {
    marginRight: 8,
    marginTop: 2,
  },
  draftNoticeTextWrapper: {
    flex: 1,
  },
  draftNoticeTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  countdownText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#7C3AED',
  },
  draftNoticeSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
});

export default CountdownTimer;