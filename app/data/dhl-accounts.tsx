import { useColorScheme } from '@/hooks/use-color-scheme';
import { DhlAccount, useCreateDhlAccountMutation, useDeleteDhlAccountMutation, useGetCountryListQuery, useGetDhlAccountListQuery, useUpdateDhlAccountMutation } from '@/store/api/apiSlice';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

export default function DhlAccountsScreen() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const { data: accounts, isLoading, refetch } = useGetDhlAccountListQuery();
    const { data: countries } = useGetCountryListQuery();

    const [createAccount, { isLoading: isCreating }] = useCreateDhlAccountMutation();
    const [updateAccount, { isLoading: isUpdating }] = useUpdateDhlAccountMutation();
    const [deleteAccount, { isLoading: isDeleting }] = useDeleteDhlAccountMutation();

    // Modal State
    const [modalVisible, setModalVisible] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    // Form State
    const [name, setName] = useState('');
    const [account, setAccount] = useState('');
    const [isAllowAllCountry, setIsAllowAllCountry] = useState(true);
    const [canShipOnly30KgPlus, setCanShipOnly30KgPlus] = useState(false);
    const [isDefault, setIsDefault] = useState(false);
    const [selectedCountries, setSelectedCountries] = useState<string[]>([]); // Array of country IDs or codes

    const resetForm = () => {
        setName('');
        setAccount('');
        setIsAllowAllCountry(true);
        setCanShipOnly30KgPlus(false);
        setIsDefault(false);
        setSelectedCountries([]);
        setIsEditing(false);
        setSelectedId(null);
    };

    const handleOpenCreate = () => {
        resetForm();
        setModalVisible(true);
    };

    const handleOpenEdit = (item: DhlAccount) => {
        setName(item.name);
        setAccount(item.account);
        setIsAllowAllCountry(item.isAllowAllCountry);
        setCanShipOnly30KgPlus(item.canShipOnly30KgPlus);
        setIsDefault(item.isDefault);
        setSelectedCountries(item.allowCountryList?.map(c => c.code) || []);
        setSelectedId(item._id);
        setIsEditing(true);
        setModalVisible(true);
    };

    const toggleCountrySelection = (code: string, name: string) => {
        if (selectedCountries.includes(code)) {
            setSelectedCountries(prev => prev.filter(c => c !== code));
        } else {
            setSelectedCountries(prev => [...prev, code]);
        }
    };

    const handleSubmit = async () => {
        if (!name || !account) {
            Toast.show({
                type: 'error',
                text1: 'Validation Error',
                text2: 'Name and Account Number are required.',
            });
            return;
        }

        if (account.length !== 9) {
            Toast.show({
                type: 'error',
                text1: 'Validation Error',
                text2: 'Account Number must be exactly 9 digits.',
            });
            return;
        }

        const allowCountryList = !isAllowAllCountry && countries
            ? countries.filter(c => selectedCountries.includes(c.countryCode)).map(c => ({ name: c.name, code: c.countryCode }))
            : [];

        const payload = {
            name,
            account,
            isAllowAllCountry,
            canShipOnly30KgPlus,
            isDefault,
            allowCountryList,
        };

        try {
            if (isEditing && selectedId) {
                await updateAccount({ id: selectedId, ...payload }).unwrap();
                Toast.show({ type: 'success', text1: 'Account Updated' });
            } else {
                await createAccount(payload).unwrap();
                Toast.show({ type: 'success', text1: 'Account Created' });
            }
            setModalVisible(false);
            resetForm();
        } catch (error: any) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: error?.data?.message || 'Failed to save account.',
            });
        }
    };

    const handleDelete = (id: string) => {
        Alert.alert(
            'Delete Account',
            'Are you sure you want to delete this account?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteAccount(id).unwrap();
                            Toast.show({ type: 'success', text1: 'Account Deleted' });
                        } catch (error: any) {
                            Toast.show({
                                type: 'error',
                                text1: 'Error',
                                text2: error?.data?.message || 'Failed to delete account.',
                            });
                        }
                    },
                },
            ]
        );
    };

    const renderItem = ({ item }: { item: DhlAccount }) => (
        <View style={styles.card}>
            <View style={styles.cardContent}>
                <View>
                    <Text style={styles.cardTitle}>{item.name}</Text>
                    <Text style={styles.accountNumber}>{item.account}</Text>
                </View>
                <View style={styles.tagsContainer}>
                    {item.isDefault && (
                        <View style={[styles.badge, styles.badgeDefault]}>
                            <Text style={styles.badgeText}>Default</Text>
                        </View>
                    )}
                    {!item.isAllowAllCountry && (
                        <View style={[styles.badge, styles.badgeRestricted]}>
                            <Text style={styles.badgeText}>Restricted</Text>
                        </View>
                    )}
                    {item.canShipOnly30KgPlus && (
                        <View style={[styles.badge, styles.badgeHeavy]}>
                            <Text style={styles.badgeText}>30kg+</Text>
                        </View>
                    )}
                </View>
            </View>
            <View style={styles.cardActions}>
                <TouchableOpacity onPress={() => handleOpenEdit(item)} style={styles.actionButton}>
                    <Ionicons name="create-outline" size={20} color="#007AFF" />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(item._id)} style={styles.actionButton}>
                    <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#007AFF" />
                </View>
            ) : (
                <FlatList
                    data={accounts}
                    renderItem={renderItem}
                    keyExtractor={(item) => item._id}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor="#007AFF" />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyText}>No accounts found.</Text>
                        </View>
                    }
                />
            )}

            <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleOpenCreate}
                style={styles.fab}
            >
                <Ionicons name="add" size={30} color="#fff" />
            </TouchableOpacity>

            <Modal
                visible={modalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContainer}>
                        <Text style={styles.modalTitle}>{isEditing ? 'Edit Account' : 'New Account'}</Text>

                        <ScrollView style={{ maxHeight: 500 }}>
                            <Text style={styles.label}>Name</Text>
                            <TextInput
                                style={styles.input}
                                value={name}
                                onChangeText={setName}
                                placeholder="Account Name"
                                placeholderTextColor="#999"
                            />

                            <Text style={styles.label}>Account Number (9 Digits)</Text>
                            <TextInput
                                style={styles.input}
                                value={account}
                                onChangeText={(text) => setAccount(text.replace(/[^0-9]/g, ''))}
                                placeholder="123456789"
                                placeholderTextColor="#999"
                                keyboardType="numeric"
                                maxLength={9}
                            />

                            <View style={styles.switchRow}>
                                <Text style={styles.label}>Default Account</Text>
                                <Switch
                                    value={isDefault}
                                    onValueChange={setIsDefault}
                                    trackColor={{ false: '#767577', true: '#007AFF' }}
                                    thumbColor={isDefault ? '#fff' : '#f4f3f4'}
                                />
                            </View>

                            <View style={styles.switchRow}>
                                <Text style={styles.label}>All Countries Allowed</Text>
                                <Switch
                                    value={isAllowAllCountry}
                                    onValueChange={setIsAllowAllCountry}
                                    trackColor={{ false: '#767577', true: '#34C759' }}
                                    thumbColor={isAllowAllCountry ? '#fff' : '#f4f3f4'}
                                />
                            </View>

                            {!isAllowAllCountry && (
                                <View style={styles.countryListContainer}>
                                    <Text style={styles.sectionLabel}>Select Allowed Countries:</Text>
                                    <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled={true}>
                                        {countries?.map((country) => (
                                            <TouchableOpacity
                                                key={country._id}
                                                style={[
                                                    styles.countryItem,
                                                    selectedCountries.includes(country.countryCode) && styles.countryItemSelected
                                                ]}
                                                onPress={() => toggleCountrySelection(country.countryCode, country.name)}
                                            >
                                                <Text style={[
                                                    styles.countryText,
                                                    selectedCountries.includes(country.countryCode) && styles.countryTextSelected
                                                ]}>
                                                    {country.name} ({country.countryCode})
                                                </Text>
                                                {selectedCountries.includes(country.countryCode) && (
                                                    <Ionicons name="checkmark-circle" size={20} color="#007AFF" />
                                                )}
                                            </TouchableOpacity>
                                        ))}
                                    </ScrollView>
                                </View>
                            )}

                            <View style={styles.switchRow}>
                                <Text style={styles.label}>Only 30kg+</Text>
                                <Switch
                                    value={canShipOnly30KgPlus}
                                    onValueChange={setCanShipOnly30KgPlus}
                                    trackColor={{ false: '#767577', true: '#34C759' }}
                                    thumbColor={canShipOnly30KgPlus ? '#fff' : '#f4f3f4'}
                                />
                            </View>
                        </ScrollView>

                        <View style={styles.modalButtons}>
                            <TouchableOpacity style={styles.cancelButton} onPress={() => setModalVisible(false)}>
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.saveButton}
                                onPress={handleSubmit}
                                disabled={isCreating || isUpdating}
                            >
                                {isCreating || isUpdating ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.saveButtonText}>Save</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#f5f5f5',
    },
    listContent: {
        padding: 16,
        paddingBottom: 100,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    fab: {
        position: 'absolute',
        bottom: 24,
        right: 24,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#007AFF',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 6,
    },
    card: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    cardContent: {
        flex: 1,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#333',
        marginBottom: 4,
    },
    accountNumber: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
        fontFamily: 'monospace',
    },
    tagsContainer: {
        flexDirection: 'row',
        marginTop: 8,
        gap: 8,
    },
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    badgeDefault: {
        backgroundColor: '#007AFF',
    },
    badgeRestricted: {
        backgroundColor: '#FF9500',
    },
    badgeHeavy: {
        backgroundColor: '#5856D6',
    },
    badgeText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#fff',
        textTransform: 'uppercase',
    },
    cardActions: {
        flexDirection: 'row',
        gap: 12,
    },
    actionButton: {
        padding: 8,
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 40,
    },
    emptyText: {
        fontSize: 16,
        color: isDark ? '#666' : '#999',
    },

    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContainer: {
        backgroundColor: isDark ? '#2c2c2e' : '#fff',
        borderRadius: 16,
        padding: 24,
        width: '100%',
        maxWidth: 400,
        maxHeight: '90%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#333',
        marginBottom: 20,
        textAlign: 'center',
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#ccc' : '#666',
        marginBottom: 8,
    },
    sectionLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#ccc' : '#666',
        marginBottom: 8,
        marginTop: 12,
    },
    input: {
        backgroundColor: isDark ? '#1c1c1e' : '#f5f5f5',
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        color: isDark ? '#fff' : '#333',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: isDark ? '#38383a' : '#e0e0e0',
    },
    switchRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
        paddingVertical: 8,
    },
    countryListContainer: {
        marginBottom: 16,
        backgroundColor: isDark ? '#1c1c1e' : '#f5f5f5',
        borderRadius: 8,
        padding: 8,
    },
    countryItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 6,
        marginBottom: 4,
    },
    countryItemSelected: {
        backgroundColor: isDark ? '#3a3a3c' : '#e3e3e3',
    },
    countryText: {
        fontSize: 14,
        color: isDark ? '#ccc' : '#333',
    },
    countryTextSelected: {
        fontWeight: '600',
        color: '#007AFF',
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 20,
    },
    cancelButton: {
        flex: 1,
        padding: 14,
        borderRadius: 8,
        backgroundColor: isDark ? '#38383a' : '#e0e0e0',
        alignItems: 'center',
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#333',
    },
    saveButton: {
        flex: 1,
        padding: 14,
        borderRadius: 8,
        backgroundColor: '#007AFF',
        alignItems: 'center',
    },
    saveButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
});
