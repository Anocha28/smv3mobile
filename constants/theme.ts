/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';

const tintColorLight = '#0a7ea4';
const tintColorDark = '#fff';

// Consistent tab bar colors for both modes (works great with white icons on Android)
const tabBarColors = {
  background: '#303841',      // Deep indigo - rich & modern
  agentBackground: '#1D546D',  // Dark Teal for Agents
  saleBackground: '#562F00',   // Dark Pink/Magenta for Sales
  activeIcon: '#FFFFFF',      // White for active icons
  inactiveIcon: '#A5B4FC',    // Soft indigo-white for inactive icons
};

export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: tabBarColors.inactiveIcon,
    tabIconSelected: tabBarColors.activeIcon,
    tabBackground: tabBarColors.background,
    tabBackgroundAgent: tabBarColors.agentBackground,
    tabBackgroundSale: tabBarColors.saleBackground,
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: tabBarColors.inactiveIcon,
    tabIconSelected: tabBarColors.activeIcon,
    tabBackground: tabBarColors.background,
    tabBackgroundAgent: tabBarColors.agentBackground,
    tabBackgroundSale: tabBarColors.saleBackground,
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
