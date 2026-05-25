import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../style/Colors';
 
const AppHeader = ({
  title,
  onBack,
  showBack = true,
  leftIcon = 'chevron-back',
  rightNode = null,
  backgroundColor = Colors.primary,
  titleColor = '#FFF',
  height = 56,
}) => {
  return (
    <View style={[styles.header, { backgroundColor, height }]}>
      <View style={styles.side}>
        {showBack ? (
          <TouchableOpacity style={styles.touchArea} onPress={onBack}>
            <Icon name={leftIcon} size={22} color={titleColor} />
          </TouchableOpacity>
        ) : (
          <View style={styles.touchArea} />
        )}
      </View>

      <View style={styles.center}>
        <Text style={[styles.title, { color: titleColor }]} numberOfLines={1}>
          {title}
        </Text>
      </View>

      <View style={styles.side}>
        {rightNode ? (
          <View style={styles.rightWrapper}>{rightNode}</View>
        ) : (
          <View style={styles.touchArea} />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  side: {
    width: 56,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  touchArea: {
    width: 56,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  rightWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});

export default AppHeader;
