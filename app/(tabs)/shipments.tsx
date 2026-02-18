import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface MenuItem {
    id: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    route: string;
}

const menuItems: MenuItem[] = [
    { id: 'draft', label: 'DRAFT', icon: 'document-outline', route: '/shipments/draft' },
    { id: 'pre', label: 'PRE', icon: 'time-outline', route: '/shipments/pre' },
    { id: 'shipped', label: 'SHIPPED', icon: 'airplane-outline', route: '/shipments/shipped' },
    { id: 'status', label: 'STATUS', icon: 'stats-chart-outline', route: '/shipments/status' },
    { id: 'duty', label: 'DUTY', icon: 'receipt-outline', route: '/shipments/duty' },
    { id: 'sxd', label: 'SXD', icon: 'cube-outline', route: '/shipments/sxd' },
];

export default function ShipmentsScreen() {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const handleMenuPress = (item: MenuItem) => {
        router.push(item.route as any);
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Shipments</Text>
                    <Text style={styles.headerSubtitle}>
                        Manage all shipment types
                    </Text>
                </View>

                {/* Menu Grid */}
                <View style={styles.menuGrid}>
                    {menuItems.map((item) => (
                        <TouchableOpacity
                            key={item.id}
                            style={styles.menuCard}
                            onPress={() => handleMenuPress(item)}
                            activeOpacity={0.7}
                        >
                            <View style={styles.menuIconContainer}>
                                <Ionicons name={item.icon} size={32} color="#007AFF" />
                            </View>
                            <Text style={styles.menuLabel}>{item.label}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </ScrollView>
        </SafeAreaView>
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
        padding: 16,
        paddingBottom: 32,
        paddingTop: 16,
    },
    header: {
        marginBottom: 24,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    headerSubtitle: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
        marginTop: 4,
    },
    menuGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
    },
    menuCard: {
        width: '47%',
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 16,
        padding: 20,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: isDark ? 0.3 : 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    menuIconContainer: {
        width: 64,
        height: 64,
        borderRadius: 16,
        backgroundColor: isDark ? '#2c3e50' : '#E3F2FF',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    menuLabel: {
        fontSize: 16,
        fontWeight: '700',
        color: isDark ? '#fff' : '#1a1a1a',
        textAlign: 'center',
    },
});
