import { useColorScheme } from '@/hooks/use-color-scheme';
import { useRole } from '@/hooks/use-role';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  getFilteredMenuGroups,
  getMenuColors,
  MenuGroup,
  MenuItem,
} from '@/config/menu-config';

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { isStaff, isAdmin, isAgent, isSale } = useRole();
  const styles = useMemo(() => getStyles(isDark), [isDark]);

  // Get filtered menu groups based on user role
  const visibleMenuGroups = useMemo(() => {
    return getFilteredMenuGroups({ isStaff, isAdmin, isAgent, isSale });
  }, [isStaff, isAdmin, isAgent, isSale]);

  const handleMenuPress = (item: MenuItem) => {
    router.push(item.route as never);
  };

  const renderMenuItem = (item: MenuItem) => {
    const menuColors = getMenuColors(item.color, isDark);
    return (
      <TouchableOpacity
        key={item.id}
        style={[styles.menuCard, { backgroundColor: menuColors.cardBg }]}
        onPress={() => handleMenuPress(item)}
        activeOpacity={0.7}
      >
        <View style={[styles.menuIconContainer, { backgroundColor: menuColors.iconBg }]}>
          <Ionicons name={item.icon} size={24} color={menuColors.iconColor} />
        </View>
        <View style={styles.menuTextContainer}>
          <Text style={styles.menuLabel}>{item.label}</Text>
          <Text style={styles.menuDescription} numberOfLines={1}>
            {item.description}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderMenuGroup = (group: MenuGroup) => {
    const groupColors = getMenuColors(group.color, isDark);
    return (
      <View key={group.id} style={styles.groupContainer}>
        {/* Group Header */}
        <View style={[styles.groupHeader, { backgroundColor: groupColors.headerBg }]}>
          <Ionicons name={group.icon} size={18} color={groupColors.iconBg} />
          <Text style={[styles.groupTitle, { color: groupColors.iconBg }]}>
            {group.title}
          </Text>
          <Text style={styles.groupCount}>{group.items.length}</Text>
        </View>

        {/* Menu Items */}
        <View style={styles.menuGrid}>
          {group.items.map(renderMenuItem)}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {visibleMenuGroups.map(renderMenuGroup)}
      </ScrollView>
    </View>
  );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: isDark ? '#000' : '#f8f9fa',
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 12,
    paddingBottom: 32,
    gap: 16,
  },
  groupContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: isDark ? '#1c1c1e' : '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.3 : 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  groupTitle: {
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  groupCount: {
    fontSize: 12,
    fontWeight: '600',
    color: isDark ? '#666' : '#999',
    backgroundColor: isDark ? '#333' : '#e0e0e0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  menuGrid: {
    padding: 8,
    gap: 8,
  },
  menuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 12,
  },
  menuIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuTextContainer: {
    flex: 1,
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: isDark ? '#fff' : '#1a1a1a',
    marginBottom: 2,
  },
  menuDescription: {
    fontSize: 12,
    color: isDark ? '#888' : '#666',
  },
});
