import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface MenuItem {
    id: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    description: string;
}

const menuItems: MenuItem[] = [
    { id: 'invoices', label: 'Invoices', icon: 'receipt-outline', description: 'View all invoices' },
    { id: 'statements', label: 'Statements', icon: 'document-text-outline', description: 'Monthly statements' },
    { id: 'balance', label: 'Balance', icon: 'wallet-outline', description: 'Current balance' },
    { id: 'transactions', label: 'Transactions', icon: 'swap-horizontal-outline', description: 'Transaction history' },
];

export default function BillingScreen() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const handleMenuPress = (item: MenuItem) => {
        // TODO: Navigate to individual billing screens when implemented
        Alert.alert(item.label, `${item.description}\n\nThis screen is coming soon.`);
    };

    return (
        <View style={styles.container}>
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
                {/* Header */}
                {/* <View style={styles.header}>
                    <Text style={styles.headerTitle}>Billing</Text>
                    <Text style={styles.headerSubtitle}>
                        Manage invoices, statements, and balance
                    </Text>
                </View> */}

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
                                <Ionicons name={item.icon} size={28} color="#007AFF" />
                            </View>
                            <Text style={styles.menuLabel}>{item.label}</Text>
                            <Text style={styles.menuDescription} numberOfLines={1}>
                                {item.description}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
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
        padding: 16,
        paddingBottom: 32,
    },
    header: {
        marginBottom: 20,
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
        gap: 12,
    },
    menuCard: {
        width: '47%',
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 16,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: isDark ? 0.3 : 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    menuIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: isDark ? '#2c3e50' : '#E3F2FF',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    menuLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
        marginBottom: 4,
    },
    menuDescription: {
        fontSize: 12,
        color: isDark ? '#666' : '#999',
    },
});
