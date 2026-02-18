import { useColorScheme } from '@/hooks/use-color-scheme';
import { useGetDhlAccountListQuery } from '@/store/api/dhlAccountApi';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Modal,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface DhlAccountSelectorProps {
    payerAccount: string;
    onPayerAccountChange: (account: string) => void;
    shipperAccount: string;
    onShipperAccountChange: (account: string) => void;
}

export default function DhlAccountSelector({
    payerAccount,
    onPayerAccountChange,
    shipperAccount,
    onShipperAccountChange,
}: DhlAccountSelectorProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const { data: accounts, isLoading } = useGetDhlAccountListQuery();

    // Default account selection logic
    // Default account selection logic
    useEffect(() => {
        if (accounts && accounts.length > 0) {
            const defaultAccount = accounts.find((a) => a.isDefault);
            if (defaultAccount) {
                const formattedDefault = `${defaultAccount.account} - ${defaultAccount.name}`;
                if (!payerAccount) onPayerAccountChange(formattedDefault);
                if (!shipperAccount) onShipperAccountChange(formattedDefault);
            }
        }
    }, [accounts, payerAccount, shipperAccount, onPayerAccountChange, onShipperAccountChange]);

    // TODO: Add logic for allowCountryList, isAllowAllCountry, canShipOnly30KgPlus validation
    // when receiver and box details are available.

    const renderSelector = (
        label: string,
        value: string,
        onChange: (val: string) => void
    ) => {
        const [modalVisible, setModalVisible] = useState(false);
        const [search, setSearch] = useState('');

        const filteredAccounts = useMemo(() => {
            if (!accounts) return [];
            const term = search.toLowerCase();
            return accounts
                .map((a) => ({
                    ...a,
                    display: `${a.account} - ${a.name}`,
                }))
                .filter((a) => a.display.toLowerCase().includes(term));
        }, [accounts, search]);

        return (
            <View style={styles.fieldContainer}>
                <Text style={styles.label}>{label}</Text>
                <TouchableOpacity
                    style={styles.selector}
                    onPress={() => setModalVisible(true)}
                    disabled={isLoading}
                >
                    {isLoading ? (
                        <ActivityIndicator size="small" color={isDark ? '#fff' : '#000'} />
                    ) : (
                        <Text style={styles.selectorText}>
                            {value || 'Select Account'}
                        </Text>
                    )}
                    <Ionicons
                        name="chevron-down"
                        size={20}
                        color={isDark ? '#999' : '#666'}
                    />
                </TouchableOpacity>

                <Modal
                    visible={modalVisible}
                    animationType="slide"
                    presentationStyle="pageSheet"
                    onRequestClose={() => setModalVisible(false)}
                >
                    <SafeAreaView style={styles.modalContainer}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select {label}</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Ionicons name="close" size={24} color={isDark ? '#fff' : '#000'} />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.searchContainer}>
                            <Ionicons name="search" size={20} color={isDark ? '#666' : '#999'} />
                            <TextInput
                                style={styles.searchInput}
                                placeholder="Search account..."
                                placeholderTextColor={isDark ? '#666' : '#999'}
                                value={search}
                                onChangeText={setSearch}
                                autoCapitalize="none"
                            />
                            {search.length > 0 && (
                                <TouchableOpacity onPress={() => setSearch('')}>
                                    <Ionicons name="close-circle" size={20} color={isDark ? '#666' : '#999'} />
                                </TouchableOpacity>
                            )}
                        </View>
                        <FlatList
                            data={filteredAccounts}
                            keyExtractor={(item) => item._id}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={[
                                        styles.item,
                                        value === item.display && styles.itemActive,
                                    ]}
                                    onPress={() => {
                                        onChange(item.display);
                                        setModalVisible(false);
                                        setSearch('');
                                    }}
                                >
                                    <Text
                                        style={[
                                            styles.itemText,
                                            value === item.display && styles.itemTextActive,
                                        ]}
                                    >
                                        {item.display}
                                    </Text>
                                    {value === item.display && (
                                        <Ionicons name="checkmark" size={20} color="#007AFF" />
                                    )}
                                </TouchableOpacity>
                            )}
                            ItemSeparatorComponent={() => <View style={styles.separator} />}
                        />
                    </SafeAreaView>
                </Modal>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {renderSelector('Payer Account', payerAccount, onPayerAccountChange)}
            {renderSelector('Shipper Account', shipperAccount, onShipperAccountChange)}
        </View>
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        gap: 16,
    },
    fieldContainer: {
        gap: 8,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#999' : '#666',
        marginBottom: 4,
    },
    selector: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 14,
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e0e0e0',
    },
    selectorText: {
        fontSize: 16,
        color: isDark ? '#fff' : '#1a1a1a',
    },
    modalContainer: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#fff',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#e0e0e0',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: isDark ? '#1c1c1e' : '#f0f0f0',
        margin: 16,
        marginTop: 8,
        borderRadius: 10,
        paddingHorizontal: 12,
        gap: 8,
    },
    searchInput: {
        flex: 1,
        paddingVertical: 12,
        fontSize: 16,
        color: isDark ? '#fff' : '#1a1a1a',
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        paddingHorizontal: 16,
    },
    itemActive: {
        backgroundColor: isDark ? '#1c3a5c' : '#E3F2FF',
    },
    itemText: {
        fontSize: 16,
        color: isDark ? '#fff' : '#1a1a1a',
    },
    itemTextActive: {
        color: isDark ? '#3b82f6' : '#007AFF',
        fontWeight: '600',
    },
    separator: {
        height: 1,
        backgroundColor: isDark ? '#333' : '#e0e0e0',
    },
});
