import { HapticTab } from '@/components/haptic-tab';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useRole } from '@/hooks/use-role';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { isStaff, isStaffAdmin, isStaffNormal, isAgent, isSale, getRole } = useRole();

  // Determine tab bar background color based on role
  const getTabBarBackgroundColor = () => {
    const themeColors = Colors[colorScheme ?? 'light'];
    if (isAgent) return themeColors.tabBackgroundAgent;
    if (isSale) return themeColors.tabBackgroundSale;
    return themeColors.tabBackground;
  };

  // Determine Home icon based on role
  const getHomeIcon = () => {
    if (isAgent) return 'logo-octocat';
    if (isSale) return 'storefront';
    if (isStaffNormal) return 'person-circle';
    return 'logo-angular';
  };

  const tabIconSize = 30;

  // Tab visibility logic:
  // - Scan: Staff only (Admin and Normal)
  // - Billing: Agent and Sale only (replaces Scan for them)
  // - Payments: Staff Admin, Agent, Sale (hidden for Staff Normal)
  // - Data: Staff Normal only (hidden for Staff Admin, Agent, Sale)

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tabIconSelected,
        tabBarInactiveTintColor: Colors[colorScheme ?? 'light'].tabIconDefault,
        headerShown: true,
        tabBarButton: HapticTab,
        tabBarStyle: {
          backgroundColor: getTabBarBackgroundColor(),
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: getRole(),
          tabBarIcon: ({ color, size }) => <Ionicons name={getHomeIcon() as any} size={tabIconSize} color={color} />,
        }}
      />
      <Tabs.Screen
        name="shipments"
        options={{
          title: 'Shipments',
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Ionicons name="cube" size={tabIconSize} color={color} />,
        }}
      />
      {/* Staff only: Scan tab */}
      <Tabs.Screen
        name="scan"
        options={{
          headerShown: false,
          title: 'Scan',
          tabBarIcon: ({ color, size }) => <Ionicons name="scan" size={tabIconSize} color={color} />,
          href: isStaff ? undefined : null, // Hide for Agent and Sale
        }}
      />
      {/* Agent and Sale only: Billing tab (replaces Scan) */}
      <Tabs.Screen
        name="billing"
        options={{
          title: 'Billing',
          tabBarIcon: ({ color, size }) => <Ionicons name="receipt" size={tabIconSize} color={color} />,
          href: (isAgent || isSale) ? undefined : null, // Show only for Agent and Sale
        }}
      />
      {/* Staff Admin, Agent, Sale: Payments tab */}
      <Tabs.Screen
        name="payments"
        options={{
          title: 'Payments',
          tabBarIcon: ({ color, size }) => <Ionicons name="card" size={tabIconSize} color={color} />,
          href: (isStaffAdmin || isAgent || isSale) ? undefined : null, // Hide for Staff Normal
          headerShown: false,
        }}
      />
      {/* Staff Normal only: Data tab */}
      <Tabs.Screen
        name="data"
        options={{
          title: 'Data',
          tabBarIcon: ({ color, size }) => <Ionicons name="folder-open" size={size} color={color} />,
          href: isStaffNormal ? undefined : null, // Show only for Staff Normal
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => <Ionicons name="settings" size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}

