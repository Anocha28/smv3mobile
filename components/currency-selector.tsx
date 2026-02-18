import { CURRENCIES, getCurrencyDisplay } from '@/constants/currencies';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
    FlatList,
    Modal,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface CurrencySelectorProps {
    value: string;
    onChange: (currency: string) => void;
    disabled?: boolean;
}

export default function CurrencySelector({ value, onChange, disabled }: CurrencySelectorProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const [modalVisible, setModalVisible] = useState(false);
    const [search, setSearch] = useState('');

    const filteredCurrencies = useMemo(() => {
        if (!search) return CURRENCIES;
        const searchLower = search.toLowerCase();
        return CURRENCIES.filter(
            (c) => c.code.toLowerCase().includes(searchLower) || c.name.toLowerCase().includes(searchLower)
        );
    }, [search]);

    if (disabled) {
        return (
            <View style={styles.section}>
                <Text style={styles.label}>Currency</Text>
                <View style={styles.disabledSelector}>
                    <Text style={styles.disabledSelectorText}>THB - Baht</Text>
                </View>
            </View>
        );
    }

    return (
        <>
            <View style={styles.section}>
                <Text style={styles.label}>Currency</Text>
                <TouchableOpacity
                    style={styles.selector}
                    onPress={() => setModalVisible(true)}
                >
                    <Text style={styles.selectorText}>
                        {getCurrencyDisplay(value)}
                    </Text>
                    <Ionicons
                        name="chevron-down"
                        size={20}
                        color={isDark ? '#999' : '#666'}
                    />
                </TouchableOpacity>
            </View>

            <Modal
                visible={modalVisible}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setModalVisible(false)}
            >
                <SafeAreaView style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Select Currency</Text>
                        <TouchableOpacity onPress={() => setModalVisible(false)}>
                            <Ionicons name="close" size={24} color={isDark ? '#fff' : '#000'} />
                        </TouchableOpacity>
                    </View>
                    <View style={styles.searchContainer}>
                        <Ionicons name="search" size={20} color={isDark ? '#666' : '#999'} />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Search currency..."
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
                        data={filteredCurrencies}
                        keyExtractor={(item) => item.code}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                style={[
                                    styles.currencyItem,
                                    value === item.code && styles.currencyItemActive,
                                ]}
                                onPress={() => {
                                    onChange(item.code);
                                    setModalVisible(false);
                                    setSearch('');
                                }}
                            >
                                <Text style={[
                                    styles.currencyCode,
                                    value === item.code && styles.currencyTextActive,
                                ]}>
                                    {item.code}
                                </Text>
                                <Text style={[
                                    styles.currencyName,
                                    value === item.code && styles.currencyTextActive,
                                ]}>
                                    {item.name}
                                </Text>
                                {value === item.code && (
                                    <Ionicons name="checkmark" size={20} color="#007AFF" />
                                )}
                            </TouchableOpacity>
                        )}
                        ItemSeparatorComponent={() => <View style={styles.separator} />}
                    />
                </SafeAreaView>
            </Modal>
        </>
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    section: {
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
    disabledSelector: {
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        borderRadius: 12,
        padding: 14,
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e0e0e0',
    },
    disabledSelectorText: {
        fontSize: 16,
        color: isDark ? '#666' : '#999',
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
    currencyItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        gap: 12,
    },
    currencyItemActive: {
        backgroundColor: isDark ? '#1c3a5c' : '#E3F2FF',
    },
    currencyCode: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
        width: 50,
    },
    currencyName: {
        flex: 1,
        fontSize: 15,
        color: isDark ? '#999' : '#666',
    },
    currencyTextActive: {
        color: isDark ? '#3b82f6' : '#007AFF',
    },
    separator: {
        height: 1,
        backgroundColor: isDark ? '#333' : '#e0e0e0',
    },
});
