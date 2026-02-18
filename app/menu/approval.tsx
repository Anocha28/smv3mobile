import { useColorScheme } from '@/hooks/use-color-scheme';
import { Payment, useGetPaymentApprovalQuery } from '@/store/api/paymentApi';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import {
    ActivityIndicator,
    FlatList,
    RefreshControl,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

export default function ApprovalScreen() {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const { data: payments = [], isLoading, refetch } = useGetPaymentApprovalQuery();

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };



    const renderItem = ({ item }: { item: Payment }) => {
        const getPaymentForConfig = (type: string) => {
            if (type === 'Balance') return { bg: '#5856D6', color: '#fff' };
            if (type === 'Shipment') return { bg: '#FF9500', color: '#fff' };
            return { bg: isDark ? '#38383a' : '#e0e0e0', color: isDark ? '#ccc' : '#666' };
        };

        const paymentForConfig = getPaymentForConfig(item.paymentFor);

        return (
            <TouchableOpacity
                style={styles.card}
                onPress={() => {
                    // Navigate to detail page
                    router.push({
                        pathname: '/menu/payment-detail',
                        params: { id: item._id, paymentId: item.paymentId }
                    });
                }}
            >
                <View style={styles.cardHeader}>
                    <Text style={styles.paymentId}>{item.paymentId}</Text>
                    <Text style={styles.amount}>
                        {item.amountToPay.toLocaleString()}
                    </Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.label}>For:</Text>
                    <View style={{
                        backgroundColor: paymentForConfig.bg,
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                        borderRadius: 4,
                        alignSelf: 'flex-start',
                        justifyContent: 'center'
                    }}>
                        <Text style={{
                            color: paymentForConfig.color,
                            fontSize: 12,
                            fontWeight: '600'
                        }}>
                            {item.paymentFor}
                        </Text>
                    </View>
                </View>

                <View style={styles.row}>
                    <Text style={styles.label}>Agent:</Text>
                    <Text style={styles.value}>{item.agent.code} - {item.agent.name}</Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.label}>Sale:</Text>
                    <Text style={styles.value}>{item.sale.code}</Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.label}>Method:</Text>
                    <Text style={styles.value}>{item.method}</Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.label}>Created by:</Text>
                    <Text style={styles.value}>{item.creator.name}</Text>
                </View>

                <View style={styles.footer}>
                    <Text style={styles.date}>{formatDate(item.creator.date)}</Text>
                </View>
            </TouchableOpacity>
        );
    }

    return (
        <View style={styles.container}>
            {isLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" />
                </View>
            ) : (
                <FlatList
                    data={payments}
                    keyExtractor={(item) => item._id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={isLoading} onRefresh={refetch} />
                    }
                    ListEmptyComponent={
                        <View style={styles.center}>
                            <Text style={styles.emptyText}>No pending approvals</Text>
                        </View>
                    }
                />
            )}
        </View>
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#f8f9fa',
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    listContent: {
        padding: 16,
    },
    card: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#f0f0f0',
    },
    paymentId: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#007AFF',
    },
    amount: {
        fontSize: 16,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    row: {
        flexDirection: 'row',
        marginBottom: 8,
    },
    label: {
        width: 80,
        fontSize: 14,
        color: isDark ? '#aaa' : '#666',
    },
    value: {
        flex: 1,
        fontSize: 14,
        color: isDark ? '#fff' : '#1a1a1a',
        fontWeight: '500',
    },
    footer: {
        marginTop: 8,
        alignItems: 'flex-end',
    },
    date: {
        fontSize: 12,
        color: isDark ? '#666' : '#999',
    },
    emptyText: {
        fontSize: 16,
        color: isDark ? '#666' : '#999',
    },
});
