import { useColorScheme } from '@/hooks/use-color-scheme';
import {
    Address,
    useLazyGetPreviousReceiversQuery,
    useLazySearchReceiversQuery,
} from '@/store/api/apiSlice';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ReceiverAddressDetail {
    name: string;
    company: string;
    address: string;
    address2: string;
    address3: string;
    city: string;
    district: string;
    stateProvince: string;
    country: string;
    postalcode: string;
    countrycode: string;
    email: string;
    phone: string;
    phonecode: string;
}

interface ReceiverAddressSelectorProps {
    value: ReceiverAddressDetail | null;
    onChange: (detail: ReceiverAddressDetail | null) => void;
    onIdChange: (id: string) => void;
    shipCode: string;
    agentId?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function addressToDetail(a: Address): ReceiverAddressDetail {
    return {
        name: a.name || '',
        company: a.company || '',
        address: a.address || '',
        address2: a.address2 || '',
        address3: a.address3 || '',
        city: a.city || '',
        district: a.district || '',
        stateProvince: a.stateProvince || '',
        country: a.country || '',
        postalcode: a.postalcode || '',
        countrycode: a.countrycode || '',
        email: a.email || '',
        phone: a.phone || '',
        phonecode: a.phonecode || '',
    };
}

type Tab = 'previous' | 'search' | 'new';

// ─── Component ───────────────────────────────────────────────────────────────

export default function ReceiverAddressSelector({ value, onChange, onIdChange, shipCode, agentId }: ReceiverAddressSelectorProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);
    const router = useRouter();

    const [activeTab, setActiveTab] = useState<Tab>('search');

    // ── Previous Receivers ────────────────────────────────────────────────
    const [triggerPrevious, { data: previousData, isFetching: isLoadingPrevious }] = useLazyGetPreviousReceiversQuery();
    const [previousPage, setPreviousPage] = useState(1);

    useEffect(() => {
        if (activeTab === 'previous' && agentId) {
            triggerPrevious({ agentId, pageNum: previousPage, pageLimit: 20 });
        }
    }, [activeTab, agentId, previousPage]);

    // ── Search ────────────────────────────────────────────────────────────
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [searchPage, setSearchPage] = useState(1);

    useEffect(() => {
        const t = setTimeout(() => setDebouncedSearch(searchTerm), 500);
        return () => clearTimeout(t);
    }, [searchTerm]);

    const [triggerSearch, { data: searchData, isFetching: isSearching }] = useLazySearchReceiversQuery();

    useEffect(() => {
        if (activeTab === 'search' && debouncedSearch) {
            triggerSearch({
                searchKey: debouncedSearch,
                pageNum: searchPage,
                pageLimit: 20,
                shipCode,
            });
        }
    }, [debouncedSearch, searchPage, activeTab, shipCode]);

    const handleSearchSelect = useCallback((address: Address) => {
        onChange(addressToDetail(address));
        onIdChange(address._id || '');
    }, [onChange, onIdChange]);

    const handleChange = useCallback(() => {
        onChange(null);
        onIdChange('');
    }, [onChange, onIdChange]);

    // ── Render selected state ─────────────────────────────────────────────
    if (value) {
        return (
            <View style={styles.section}>
                <Text style={styles.sectionLabel}>
                    Receiver Address <Text style={{ color: '#FF3B30' }}>*</Text>
                </Text>
                <View style={styles.selectedCard}>
                    <View style={styles.selectedInfo}>
                        <Text style={styles.selectedName}>{value.name}</Text>
                        {value.company ? <Text style={styles.selectedCompany}>{value.company}</Text> : null}
                        <Text style={styles.selectedAddress}>
                            {[value.address, value.address2, value.address3].filter(Boolean).join(', ')}
                        </Text>
                        <Text style={styles.selectedAddress}>
                            {[value.city, value.stateProvince, value.country, value.postalcode].filter(Boolean).join(', ')}
                        </Text>
                        <Text style={styles.selectedPhone}>
                            {value.phonecode} {value.phone}
                        </Text>
                    </View>
                    <TouchableOpacity onPress={handleChange} style={styles.changeButton}>
                        <Ionicons name="swap-horizontal" size={22} color="#007AFF" />
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    // ── Selection UI ──────────────────────────────────────────────────────
    return (
        <View style={styles.section}>
            <Text style={styles.sectionLabel}>
                Receiver Address <Text style={{ color: '#FF3B30' }}>*</Text>
            </Text>

            {/* Tab buttons */}
            <View style={styles.tabRow}>
                {(['previous', 'search', 'new'] as Tab[]).map(tab => {
                    const isDisabled = tab === 'previous' && !agentId;
                    return (
                        <TouchableOpacity
                            key={tab}
                            style={[
                                styles.tabButton,
                                activeTab === tab && styles.tabButtonActive,
                                isDisabled && styles.tabButtonDisabled,
                            ]}
                            onPress={() => {
                                if (isDisabled) return;
                                if (tab === 'new') {
                                    router.push('/data/create-address');
                                } else {
                                    setActiveTab(tab);
                                }
                            }}
                            activeOpacity={isDisabled ? 1 : 0.7}
                        >
                            <Ionicons
                                name={tab === 'previous' ? 'time' : tab === 'search' ? 'search' : 'add-circle'}
                                size={16}
                                color={
                                    isDisabled
                                        ? isDark ? '#444' : '#bbb'
                                        : activeTab === tab ? '#fff' : isDark ? '#999' : '#666'
                                }
                                style={{ marginRight: 4 }}
                            />
                            <Text style={[
                                styles.tabText,
                                activeTab === tab && styles.tabTextActive,
                                isDisabled && styles.tabTextDisabled,
                            ]}>
                                {tab === 'previous' ? 'Previous' : tab === 'search' ? 'Search' : 'New'}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            {/* ── Previous Tab ────────────────────────────────────────────── */}
            {activeTab === 'previous' && agentId && (
                <View style={styles.listContainer}>
                    {isLoadingPrevious ? (
                        <View style={styles.loadingRow}>
                            <ActivityIndicator size="small" color="#007AFF" />
                            <Text style={styles.loadingRowText}>Loading previous receivers...</Text>
                        </View>
                    ) : previousData && previousData.addressList.length > 0 ? (
                        <ScrollView
                            style={styles.searchResults}
                            keyboardShouldPersistTaps="handled"
                            nestedScrollEnabled
                        >
                            {previousData.addressList.map((addr) => (
                                <TouchableOpacity
                                    key={addr._id}
                                    style={styles.receiverItem}
                                    onPress={() => handleSearchSelect(addr)}
                                >
                                    <View style={styles.receiverItemInfo}>
                                        <Text style={styles.receiverName}>{addr.name}</Text>
                                        {addr.company ? <Text style={styles.receiverMeta}>{addr.company}</Text> : null}
                                        <Text style={styles.receiverMeta}>
                                            {[addr.address, addr.address2].filter(Boolean).join(', ')}
                                        </Text>
                                        <Text style={styles.receiverMeta}>
                                            {[addr.city, addr.stateProvince, addr.country].filter(Boolean).join(', ')}
                                        </Text>
                                        {addr.phone &&
                                            <Text style={styles.receiverMeta}>
                                                {[addr.phonecode, addr.phone].filter(Boolean).join('- ')}
                                            </Text>
                                        }
                                    </View>
                                    <Ionicons name="chevron-forward" size={18} color={isDark ? '#555' : '#ccc'} />
                                </TouchableOpacity>
                            ))}

                            {/* Pagination */}
                            {previousData.pageTotal > 1 && (
                                <View style={styles.paginationRow}>
                                    <TouchableOpacity
                                        disabled={previousPage <= 1}
                                        onPress={() => setPreviousPage(p => p - 1)}
                                        style={[styles.pageBtn, previousPage <= 1 && styles.pageBtnDisabled]}
                                    >
                                        <Text style={[styles.pageBtnText, previousPage <= 1 && styles.pageBtnTextDisabled]}>← Prev</Text>
                                    </TouchableOpacity>
                                    <Text style={styles.pageInfo}>
                                        {previousPage} / {previousData.pageTotal}
                                    </Text>
                                    <TouchableOpacity
                                        disabled={previousPage >= previousData.pageTotal}
                                        onPress={() => setPreviousPage(p => p + 1)}
                                        style={[styles.pageBtn, previousPage >= previousData.pageTotal && styles.pageBtnDisabled]}
                                    >
                                        <Text style={[styles.pageBtnText, previousPage >= previousData.pageTotal && styles.pageBtnTextDisabled]}>Next →</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </ScrollView>
                    ) : (
                        <Text style={styles.emptyText}>No previous receivers found.</Text>
                    )}
                </View>
            )}

            {/* ── Search Tab ─────────────────────────────────────────────── */}
            {activeTab === 'search' && (
                <View style={styles.listContainer}>
                    <View style={styles.searchBar}>
                        <Ionicons name="search" size={18} color={isDark ? '#999' : '#666'} style={{ marginRight: 8 }} />
                        <TextInput
                            style={styles.searchInput}
                            value={searchTerm}
                            onChangeText={(t) => { setSearchTerm(t); setSearchPage(1); }}
                            placeholder="Search receiver name, address..."
                            placeholderTextColor={isDark ? '#555' : '#aaa'}
                            autoCapitalize="none"
                        />
                        {isSearching && <ActivityIndicator size="small" color="#007AFF" style={{ marginLeft: 8 }} />}
                    </View>

                    {searchData && searchData.addressReceiverList.length > 0 ? (
                        <ScrollView
                            style={styles.searchResults}
                            keyboardShouldPersistTaps="handled"
                            nestedScrollEnabled
                        >
                            {searchData.addressReceiverList.map((addr) => (
                                <TouchableOpacity
                                    key={addr._id}
                                    style={styles.receiverItem}
                                    onPress={() => handleSearchSelect(addr)}
                                >
                                    <View style={styles.receiverItemInfo}>
                                        <Text style={styles.receiverName}>{addr.name}</Text>
                                        {addr.company ? <Text style={styles.receiverMeta}>{addr.company}</Text> : null}
                                        <Text style={styles.receiverMeta}>
                                            {[addr.address, addr.address2].filter(Boolean).join(', ')}
                                        </Text>
                                        <Text style={styles.receiverMeta}>
                                            {[addr.city, addr.stateProvince, addr.country].filter(Boolean).join(', ')}
                                        </Text>
                                        {addr.phone &&
                                            <Text style={styles.receiverMeta}>
                                                {[addr.phonecode, addr.phone].filter(Boolean).join('- ')}
                                            </Text>
                                        }
                                    </View>
                                    <Ionicons name="chevron-forward" size={18} color={isDark ? '#555' : '#ccc'} />
                                </TouchableOpacity>
                            ))}

                            {/* Pagination */}
                            {searchData.addressReceiverPageTotal > 1 && (
                                <View style={styles.paginationRow}>
                                    <TouchableOpacity
                                        disabled={searchPage <= 1}
                                        onPress={() => setSearchPage(p => p - 1)}
                                        style={[styles.pageBtn, searchPage <= 1 && styles.pageBtnDisabled]}
                                    >
                                        <Text style={[styles.pageBtnText, searchPage <= 1 && styles.pageBtnTextDisabled]}>← Prev</Text>
                                    </TouchableOpacity>
                                    <Text style={styles.pageInfo}>
                                        {searchPage} / {searchData.addressReceiverPageTotal}
                                    </Text>
                                    <TouchableOpacity
                                        disabled={searchPage >= searchData.addressReceiverPageTotal}
                                        onPress={() => setSearchPage(p => p + 1)}
                                        style={[styles.pageBtn, searchPage >= searchData.addressReceiverPageTotal && styles.pageBtnDisabled]}
                                    >
                                        <Text style={[styles.pageBtnText, searchPage >= searchData.addressReceiverPageTotal && styles.pageBtnTextDisabled]}>Next →</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </ScrollView>
                    ) : debouncedSearch && !isSearching ? (
                        <Text style={styles.emptyText}>No receivers found for "{debouncedSearch}"</Text>
                    ) : null}
                </View>
            )}
        </View>
    );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const getStyles = (isDark: boolean) => StyleSheet.create({
    section: {
        gap: 8,
    },
    sectionLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#999' : '#666',
        marginBottom: 4,
    },

    // Tabs
    tabRow: {
        flexDirection: 'row',
        gap: 8,
    },
    tabButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderRadius: 10,
        backgroundColor: isDark ? '#1c1c1e' : '#f0f0f0',
    },
    tabButtonActive: {
        backgroundColor: '#007AFF',
    },
    tabButtonDisabled: {
        backgroundColor: isDark ? '#111' : '#f7f7f7',
        opacity: 0.6,
    },
    tabText: {
        fontSize: 13,
        fontWeight: '600',
        color: isDark ? '#999' : '#666',
    },
    tabTextActive: {
        color: '#fff',
    },
    tabTextDisabled: {
        color: isDark ? '#444' : '#bbb',
    },

    // List container
    listContainer: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e1e1e1',
        overflow: 'hidden',
    },

    // Receiver item
    receiverItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#2c2c2e' : '#f0f0f0',
    },
    receiverItemInfo: {
        flex: 1,
    },
    receiverName: {
        fontSize: 15,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
        marginBottom: 2,
    },
    receiverMeta: {
        fontSize: 13,
        color: isDark ? '#999' : '#666',
        marginTop: 1,
    },
    emptyText: {
        textAlign: 'center',
        color: isDark ? '#666' : '#999',
        fontSize: 14,
        paddingVertical: 20,
    },

    // Search
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#2c2c2e' : '#f0f0f0',
    },
    searchInput: {
        flex: 1,
        fontSize: 15,
        color: isDark ? '#fff' : '#1a1a1a',
        height: 36,
    },
    searchResults: {
        maxHeight: 280,
    },

    // Loading row
    loadingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 20,
        gap: 10,
    },
    loadingRowText: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
    },

    // Pagination
    paginationRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 10,
        borderTopWidth: 1,
        borderTopColor: isDark ? '#2c2c2e' : '#f0f0f0',
    },
    pageBtn: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
        backgroundColor: '#007AFF',
    },
    pageBtnDisabled: {
        backgroundColor: isDark ? '#2c2c2e' : '#e0e0e0',
    },
    pageBtnText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#fff',
    },
    pageBtnTextDisabled: {
        color: isDark ? '#555' : '#999',
    },
    pageInfo: {
        fontSize: 13,
        color: isDark ? '#999' : '#666',
    },

    // Selected state
    selectedCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: isDark ? '#1c1c1e' : '#f8f9fa',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#34C759',
        padding: 14,
    },
    selectedInfo: {
        flex: 1,
    },
    selectedName: {
        fontSize: 16,
        fontWeight: '700',
        color: isDark ? '#fff' : '#1a1a1a',
        marginBottom: 2,
    },
    selectedCompany: {
        fontSize: 13,
        color: isDark ? '#aaa' : '#555',
        marginBottom: 2,
    },
    selectedAddress: {
        fontSize: 13,
        color: isDark ? '#999' : '#666',
        lineHeight: 18,
    },
    selectedPhone: {
        fontSize: 13,
        color: isDark ? '#888' : '#666',
        marginTop: 4,
    },
    changeButton: {
        padding: 8,
    },
});
