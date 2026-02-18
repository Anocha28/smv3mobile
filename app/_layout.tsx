import { ThemeProvider } from '@/contexts/theme-context';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Dimensions, View } from 'react-native';
import 'react-native-reanimated';
import { Provider } from 'react-redux';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { store, useAppDispatch, useAppSelector } from '@/store';
import {
  hydrateApiUrl,
  selectIsApiSettingsHydrated,
} from '@/store/slices/apiSettingsSlice';
import {
  hydrateAuth,
  selectIsAuthenticated,
  selectIsHydrated,
} from '@/store/slices/authSlice';
import Toast, { BaseToast, ErrorToast, InfoToast } from 'react-native-toast-message';

const { width: screenWidth } = Dimensions.get('window');

// Toast theme colors for light/dark mode
const toastColors = {
  light: {
    success: { background: '#E8F5E9', border: '#4CAF50', text: '#1B5E20', subtext: '#388E3C' },
    error: { background: '#FFEBEE', border: '#F44336', text: '#B71C1C', subtext: '#D32F2F' },
    info: { background: '#E3F2FD', border: '#2196F3', text: '#0D47A1', subtext: '#1976D2' },
  },
  dark: {
    success: { background: '#1B3D1F', border: '#4CAF50', text: '#A5D6A7', subtext: '#81C784' },
    error: { background: '#3D1B1B', border: '#F44336', text: '#EF9A9A', subtext: '#E57373' },
    info: { background: '#1B2D3D', border: '#2196F3', text: '#90CAF9', subtext: '#64B5F6' },
  },
};

const getToastConfig = (colorScheme: 'light' | 'dark') => {
  const colors = toastColors[colorScheme];

  return {
    success: (props: any) => (
      <BaseToast
        {...props}
        style={{
          width: screenWidth * 0.95,
          borderLeftColor: colors.success.border,
          backgroundColor: colors.success.background,
        }}
        text1Style={{ fontSize: 18, fontWeight: 'bold', color: colors.success.text }}
        text2Style={{ fontSize: 16, color: colors.success.subtext }}
      />
    ),
    error: (props: any) => (
      <ErrorToast
        {...props}
        style={{
          width: screenWidth * 0.95,
          borderLeftColor: colors.error.border,
          backgroundColor: colors.error.background,
        }}
        text1Style={{ fontSize: 18, fontWeight: 'bold', color: colors.error.text }}
        text2Style={{ fontSize: 16, color: colors.error.subtext }}
      />
    ),
    info: (props: any) => (
      <InfoToast
        {...props}
        style={{
          width: screenWidth * 0.95,
          borderLeftColor: colors.info.border,
          backgroundColor: colors.info.background,
        }}
        text1Style={{ fontSize: 18, fontWeight: 'bold', color: colors.info.text }}
        text2Style={{ fontSize: 16, color: colors.info.subtext }}
      />
    ),
  };
};

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isAuthHydrated = useAppSelector(selectIsHydrated);
  const isApiSettingsHydrated = useAppSelector(selectIsApiSettingsHydrated);
  const segments = useSegments();
  const router = useRouter();

  // Combined hydration check
  const isHydrated = isAuthHydrated && isApiSettingsHydrated;

  // Hydrate auth and API settings from secure storage on app start
  useEffect(() => {
    dispatch(hydrateAuth());
    dispatch(hydrateApiUrl());
  }, [dispatch]);

  // Handle navigation after hydration
  useEffect(() => {
    if (!isHydrated) return;

    const inAuthGroup = segments[0] === '(tabs)';
    const inShipmentsGroup = segments[0] === 'shipments';
    const inMenuGroup = segments[0] === 'menu';
    const inDataGroup = segments[0] === 'data';
    const inUsersGroup = segments[0] === 'users';

    if (!isAuthenticated && inAuthGroup) {
      router.replace('/login');
    } else if (isAuthenticated && !inAuthGroup && segments[0] !== 'shipment-detail' && !inShipmentsGroup && !inMenuGroup && !inDataGroup && !inUsersGroup) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, segments, isHydrated]);

  // Show loading while hydrating
  if (!isHydrated) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <NavigationThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="shipments" options={{ headerShown: false }} />
        <Stack.Screen name="menu" options={{ headerShown: false }} />
        <Stack.Screen name="data" options={{ headerShown: false }} />
        <Stack.Screen name="users" options={{ headerShown: false }} />
        <Stack.Screen
          name="shipment-detail"
          options={{
            title: 'Shipment Detail',
            headerBackTitle: 'Back',
          }}
        />
      </Stack>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Toast config={getToastConfig(colorScheme ?? 'light')} />
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <Provider store={store}>
        <RootLayoutNav />
      </Provider>
    </ThemeProvider>
  );
}

