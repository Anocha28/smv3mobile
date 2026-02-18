import { useColorScheme } from '@/hooks/use-color-scheme';
import {
    Address,
    DefaultShipper,
    useGetDefaultShippersQuery,
    useLazySearchShippersQuery,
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

export interface ShipperAddressDetail {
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

interface ShipperAddressSelectorProps {
    value: ShipperAddressDetail | null;
    onChange: (detail: ShipperAddressDetail) => void;
    onIdChange: (id: string) => void;
    shipCode: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function defaultShipperToDetail(s: DefaultShipper): ShipperAddressDetail {
    return {
        name: s.name || '',
        company: s.company || '',
        address: s.address || '',
        address2: s.address2 || '',
        address3: s.address3 || '',
        city: s.city || '',
        district: s.district || '',
        stateProvince: s.stateProvince || '',
        country: s.country || '',
        postalcode: s.postalcode || '',
        countrycode: s.countrycode || '',
        email: s.email || '',
        phone: s.phone || '',
        phonecode: s.phonecode || '',
    };
}

function addressToDetail(a: Address): ShipperAddressDetail {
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

type Tab = 'default' | 'search' | 'new';

// ─── Component ───────────────────────────────────────────────────────────────

export default function ShipperAddressSelector({ value, onChange, onIdChange, shipCode }: ShipperAddressSelectorProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);
    const router = useRouter();

    const [activeTab, setActiveTab] = useState<Tab>('default');

    // ── Default shippers ──────────────────────────────────────────────────
    const { data: defaultShippers, isLoading: isLoadingDefaults } = useGetDefaultShippersQuery();

    // Auto-apply the isDefault shipper on first load
    useEffect(() => {
        if (defaultShippers && defaultShippers.length > 0 && !value) {
            const defaultOne = defaultShippers.find(s => s.isDefault);
            if (defaultOne) {
                onChange(defaultShipperToDetail(defaultOne));
                onIdChange(defaultOne.id || '');
            }
        }
    }, [defaultShippers]);

    // ── Search ────────────────────────────────────────────────────────────
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [searchPage, setSearchPage] = useState(1);

    useEffect(() => {
        const t = setTimeout(() => setDebouncedSearch(searchTerm), 500);
        return () => clearTimeout(t);
    }, [searchTerm]);

    const [triggerSearch, { data: searchData, isFetching: isSearching }] = useLazySearchShippersQuery();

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

    // ── "Change" resets selection ─────────────────────────────────────────
    const handleChange = useCallback(() => {
        // Keep the component but let user re-pick
        onChange(null as any); // parent will set value = null
        onIdChange('');
    }, [onChange, onIdChange]);

    // ── Render selected state ─────────────────────────────────────────────
    if (value) {
        return (
            <View style={styles.section}>
                <Text style={styles.sectionLabel}>
                    Shipper Address <Text style={{ color: '#FF3B30' }}>*</Text>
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

    // ── Loading defaults on mount ─────────────────────────────────────────
    if (isLoadingDefaults) {
        return (
            <View style={styles.section}>
                <Text style={styles.sectionLabel}>
                    Shipper Address <Text style={{ color: '#FF3B30' }}>*</Text>
                </Text>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color="#007AFF" />
                    <Text style={styles.loadingText}>Loading default shippers...</Text>
                </View>
            </View>
        );
    }

    // ── Selection UI ──────────────────────────────────────────────────────
    return (
        <View style={styles.section}>
            <Text style={styles.sectionLabel}>
                Shipper Address <Text style={{ color: '#FF3B30' }}>*</Text>
            </Text>

            {/* Tab buttons */}
            <View style={styles.tabRow}>
                {(['default', 'search', 'new'] as Tab[]).map(tab => (
                    <TouchableOpacity
                        key={tab}
                        style={[styles.tabButton, activeTab === tab && styles.tabButtonActive]}
                        onPress={() => {
                            if (tab === 'new') {
                                router.push('/data/create-address');
                            } else {
                                setActiveTab(tab);
                            }
                        }}
                    >
                        <Ionicons
                            name={tab === 'default' ? 'star' : tab === 'search' ? 'search' : 'add-circle'}
                            size={16}
                            color={activeTab === tab ? '#fff' : isDark ? '#999' : '#666'}
                            style={{ marginRight: 4 }}
                        />
                        <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                            {tab === 'default' ? 'Default' : tab === 'search' ? 'Search' : 'New'}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* ── Default Tab ────────────────────────────────────────────── */}
            {activeTab === 'default' && (
                <View style={styles.listContainer}>
                    {defaultShippers && defaultShippers.length > 0 ? (
                        defaultShippers.map((shipper, idx) => (
                            <TouchableOpacity
                                key={shipper.id || idx}
                                style={[
                                    styles.shipperItem,
                                    shipper.isDefault && styles.shipperItemDefault,
                                ]}
                                onPress={() => onChange(defaultShipperToDetail(shipper))}
                            >
                                <View style={styles.shipperItemInfo}>
                                    <View style={styles.shipperNameRow}>
                                        <Text style={styles.shipperName}>{shipper.name}</Text>
                                        {shipper.isDefault && (
                                            <View style={styles.defaultBadge}>
                                                <Text style={styles.defaultBadgeText}>Default</Text>
                                            </View>
                                        )}
                                    </View>
                                    {shipper.company ? (
                                        <Text style={styles.shipperMeta}>{shipper.company}</Text>
                                    ) : null}
                                    <Text style={styles.shipperMeta}>
                                        {[shipper.city, shipper.country].filter(Boolean).join(', ')}
                                    </Text>
                                </View>
                                <Ionicons name="chevron-forward" size={18} color={isDark ? '#555' : '#ccc'} />
                            </TouchableOpacity>
                        ))
                    ) : (
                        <Text style={styles.emptyText}>No default shippers found.</Text>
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
                            placeholder="Search shipper name, address..."
                            placeholderTextColor={isDark ? '#555' : '#aaa'}
                            autoCapitalize="none"
                        />
                        {isSearching && <ActivityIndicator size="small" color="#007AFF" style={{ marginLeft: 8 }} />}
                    </View>

                    {searchData && searchData.addressShipperList.length > 0 ? (
                        <ScrollView
                            style={styles.searchResults}
                            keyboardShouldPersistTaps="handled"
                            nestedScrollEnabled
                        >
                            {searchData.addressShipperList.map((addr) => (
                                <TouchableOpacity
                                    key={addr._id}
                                    style={styles.shipperItem}
                                    onPress={() => handleSearchSelect(addr)}
                                >
                                    <View style={styles.shipperItemInfo}>
                                        <Text style={styles.shipperName}>{addr.name}</Text>
                                        {addr.company ? <Text style={styles.shipperMeta}>{addr.company}</Text> : null}
                                        <Text style={styles.shipperMeta}>
                                            {[addr.address, addr.address2].filter(Boolean).join(', ')}
                                        </Text>
                                        <Text style={styles.shipperMeta}>
                                            {[addr.city, addr.stateProvince, addr.country].filter(Boolean).join(', ')}
                                        </Text>
                                        {addr.phone &&
                                            <Text style={styles.shipperMeta}>
                                                {[addr.phonecode, addr.phone].filter(Boolean).join(' ')}
                                            </Text>
                                        }
                                    </View>
                                    <Ionicons name="chevron-forward" size={18} color={isDark ? '#555' : '#ccc'} />
                                </TouchableOpacity>
                            ))}

                            {/* Pagination */}
                            {searchData.addressShipperPageTotal > 1 && (
                                <View style={styles.paginationRow}>
                                    <TouchableOpacity
                                        disabled={searchPage <= 1}
                                        onPress={() => setSearchPage(p => p - 1)}
                                        style={[styles.pageBtn, searchPage <= 1 && styles.pageBtnDisabled]}
                                    >
                                        <Text style={[styles.pageBtnText, searchPage <= 1 && styles.pageBtnTextDisabled]}>← Prev</Text>
                                    </TouchableOpacity>
                                    <Text style={styles.pageInfo}>
                                        {searchPage} / {searchData.addressShipperPageTotal}
                                    </Text>
                                    <TouchableOpacity
                                        disabled={searchPage >= searchData.addressShipperPageTotal}
                                        onPress={() => setSearchPage(p => p + 1)}
                                        style={[styles.pageBtn, searchPage >= searchData.addressShipperPageTotal && styles.pageBtnDisabled]}
                                    >
                                        <Text style={[styles.pageBtnText, searchPage >= searchData.addressShipperPageTotal && styles.pageBtnTextDisabled]}>Next →</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </ScrollView>
                    ) : debouncedSearch && !isSearching ? (
                        <Text style={styles.emptyText}>No shippers found for "{debouncedSearch}"</Text>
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

    // Loading
    loadingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 24,
        backgroundColor: isDark ? '#1c1c1e' : '#f8f9fa',
        borderRadius: 12,
        gap: 10,
    },
    loadingText: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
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
    tabText: {
        fontSize: 13,
        fontWeight: '600',
        color: isDark ? '#999' : '#666',
    },
    tabTextActive: {
        color: '#fff',
    },

    // List container
    listContainer: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e1e1e1',
        overflow: 'hidden',
    },

    // Shipper item
    shipperItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#2c2c2e' : '#f0f0f0',
    },
    shipperItemDefault: {
        backgroundColor: isDark ? '#0a2e14' : '#f0fdf4',
    },
    shipperItemInfo: {
        flex: 1,
    },
    shipperNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 2,
    },
    shipperName: {
        fontSize: 15,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    shipperMeta: {
        fontSize: 13,
        color: isDark ? '#999' : '#666',
        marginTop: 1,
    },
    defaultBadge: {
        backgroundColor: '#34C759',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    defaultBadgeText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#fff',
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
