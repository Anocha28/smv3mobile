import AgentSearchComponent from '@/components/agent-search';
import DatePickerModal from '@/components/date-picker-modal';
import ImageInput, { DraftImage } from '@/components/image-input';
import { DRAFT_LOCATIONS } from '@/constants/draft';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getUserData } from '@/lib/secureStorage';
import { showErrorToast, showSuccessToast } from '@/lib/toast';
import { Agent } from '@/store/api/agentApi';
import { useCreatePaymentMutation, useGetAccountingAccountsQuery } from '@/store/api/apiSlice';
import { useHeaderHeight } from '@react-navigation/elements';
import { Stack, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Other'];
const CURRENCIES = ['THB', 'MMK', 'USD'];

export default function AddBalanceScreen() {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);
    const headerHeight = useHeaderHeight();

    const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
    const [amountToPay, setAmountToPay] = useState('');
    const [currency, setCurrency] = useState(CURRENCIES[0]);
    const [exchangedAmount, setExchangedAmount] = useState('');
    const [exchangeRate, setExchangeRate] = useState('');
    const [method, setMethod] = useState(PAYMENT_METHODS[0]);
    const [otherMethod, setOtherMethod] = useState('');
    const [cashKeeper, setCashKeeper] = useState('');
    const [cashLocation, setCashLocation] = useState<string>(DRAFT_LOCATIONS[0]);
    const [customCashLocation, setCustomCashLocation] = useState('');
    const [receivedDate, setReceivedDate] = useState('');
    const [receivedTime, setReceivedTime] = useState('');
    const [slipId, setSlipId] = useState('');
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [selectedAccount, setSelectedAccount] = useState<string>('');
    const [showAccountModal, setShowAccountModal] = useState(false);
    const [securityDataState, setSecurityDataState] = useState({
        ip: '',
        city: '',
        region: '',
        country: '',
        latitude: '',
        longitude: '',
        timezone: '',
    });

    const { data: accountingAccounts = [], isLoading: accountsLoading, error: accountsError } = useGetAccountingAccountsQuery();

    // Load user data for default cash keeper
    React.useEffect(() => {
        const loadUser = async () => {
            const userData = await getUserData<{ name: string }>();
            if (userData?.name) {
                setCashKeeper(userData.name);
            }
        };
        loadUser();

        // Fetch security data (IP, Location, etc.)
        const fetchSecurityData = async () => {
            try {
                // Using ipwho.is as it's more reliable for free usage without key
                const response = await fetch('https://ipwho.is/');
                const data = await response.json();

                if (data.success === false) {
                    console.log('IP API Error:', data.message);
                    return;
                }

                setSecurityDataState({
                    ip: data.ip || '',
                    city: data.city || '',
                    region: data.region || '',
                    country: data.country || '',
                    latitude: data.latitude ? String(data.latitude) : '',
                    longitude: data.longitude ? String(data.longitude) : '',
                    timezone: data.timezone?.id || Intl.DateTimeFormat().resolvedOptions().timeZone || '',
                });
            } catch (error) {
                console.log('Failed to fetch security data:', error);
                // Fallback for timezone if API fails
                setSecurityDataState(prev => ({
                    ...prev,
                    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || ''
                }));
            }
        };
        fetchSecurityData();
    }, []);

    // Calculate exchanged amount when exchange rate or amount to pay changes
    React.useEffect(() => {
        if (currency === 'THB') {
            setExchangedAmount('');
            setExchangeRate('');
            return;
        }

        const amount = parseFloat(amountToPay);
        const rate = parseFloat(exchangeRate);

        if (!isNaN(amount) && !isNaN(rate) && rate !== 0) {
            let calculated = 0;
            if (currency === 'MMK') {
                // Rate is "THB per 100,000 MMK"
                calculated = (amount / rate) * 100000;
                setExchangedAmount(Math.round(calculated).toString()); // MMK usually doesn't use decimals
            } else {
                // Rate is "Target Currency per 1 THB"
                calculated = amount * rate;
                setExchangedAmount(calculated.toFixed(2));
            }
        }
    }, [amountToPay, exchangeRate, currency]);
    const [note, setNote] = useState('');
    const [images, setImages] = useState<DraftImage[]>([]);

    const [createPayment, { isLoading: isSubmitting }] = useCreatePaymentMutation();

    const handleSubmit = async () => {
        if (!selectedAgent) {
            showErrorToast('Error', 'Please select an agent');
            return;
        }

        if (!amountToPay) {
            showErrorToast('Error', 'Please enter an amount');
            return;
        }

        const finalMethod = method === 'Other' ? otherMethod : method;

        if (method === 'Other' && !otherMethod.trim()) {
            showErrorToast('Error', 'Please specify the payment method');
            return;
        }

        try {

            const securityData = {
                browser: "Gravity Mobile",
                device: Platform.OS === 'ios' ? 'iOS Device' : 'Android Device',
                os: `${Platform.OS} ${Platform.Version}`,
                ...securityDataState
            };

            const payload = {
                agentId: selectedAgent._id,
                amountToPay: parseFloat(amountToPay),
                paymentFor: 'Balance',
                currency,
                exchangedAmount: currency !== 'THB' ? parseFloat(exchangedAmount) : undefined,
                exchangeRate: currency !== 'THB' ? parseFloat(exchangeRate) : undefined,
                method: finalMethod,
                cashKeeper: finalMethod === 'Cash' ? cashKeeper : undefined,
                cashLocation: finalMethod === 'Cash' ? (cashLocation === 'Other' ? customCashLocation : cashLocation) : undefined,
                accountingAccountId: selectedAccount,
                note,
                receivedDate,
                receivedTime,
                slipId,
                imageList: images,
                securityData,
            };

            await createPayment(payload).unwrap();

            showSuccessToast('Success', 'Payment created successfully');
            router.navigate('/(tabs)');

        } catch (error: any) {
            console.error('Payment Error:', error);
            const errorMessage = error?.data?.message || 'Failed to add balance';
            showErrorToast('Error', errorMessage);
        }
    };

    return (
        <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={headerHeight}
        >
            <Stack.Screen options={{ title: 'Add Balance' }} />
            <ScrollView
                style={styles.container}
                contentContainerStyle={[styles.contentContainer, { paddingBottom: 100 }]} // Add extra padding
                keyboardShouldPersistTaps="handled"
            >
                {/* Agent Search */}
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Agent <Text style={styles.required}>*</Text></Text>
                    <AgentSearchComponent
                        onSelect={setSelectedAgent}
                        selectedAgentId={selectedAgent?._id}
                    />
                </View>

                {/* Amount Input */}
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Amount to Pay <Text style={styles.required}>*</Text></Text>
                    <TextInput
                        style={styles.input}
                        value={amountToPay}
                        onChangeText={setAmountToPay}
                        placeholder="0.00"
                        placeholderTextColor={isDark ? '#555' : '#aaa'}
                        keyboardType="decimal-pad"
                    />
                </View>


                {/* Method Selection */}
                <View style={[styles.inputGroup, styles.borderedSection]}>
                    <Text style={styles.label}>Payment Method</Text>
                    <View style={styles.methodContainer}>
                        {PAYMENT_METHODS.map((m) => (
                            <TouchableOpacity
                                key={m}
                                style={[
                                    styles.methodButton,
                                    method === m && styles.methodButtonActive
                                ]}
                                onPress={() => setMethod(m)}
                            >
                                <Text
                                    style={[
                                        styles.methodButtonText,
                                        method === m && styles.methodButtonTextActive
                                    ]}
                                >
                                    {m}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Cash Keeper Input (only if Cash) */}
                {method === 'Cash' && (
                    <>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Cash Keeper</Text>
                            <TextInput
                                style={styles.input}
                                value={cashKeeper}
                                onChangeText={setCashKeeper}
                                placeholder="Enter keeper name"
                                placeholderTextColor={isDark ? '#555' : '#aaa'}
                            />
                        </View>

                        <View style={[styles.inputGroup, styles.borderedSection]}>
                            <Text style={styles.label}>Cash Location</Text>
                            <View style={styles.methodContainer}>
                                {DRAFT_LOCATIONS.map((loc) => (
                                    <TouchableOpacity
                                        key={loc}
                                        style={[
                                            styles.methodButton,
                                            cashLocation === loc && styles.methodButtonActive
                                        ]}
                                        onPress={() => setCashLocation(loc)}
                                    >
                                        <Text
                                            style={[
                                                styles.methodButtonText,
                                                cashLocation === loc && styles.methodButtonTextActive
                                            ]}
                                        >
                                            {loc}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                            {cashLocation === 'Other' && (
                                <TextInput
                                    style={[styles.input, { marginTop: 10 }]}
                                    value={customCashLocation}
                                    onChangeText={setCustomCashLocation}
                                    placeholder="Enter location"
                                    placeholderTextColor={isDark ? '#555' : '#aaa'}
                                />
                            )}
                        </View>
                    </>
                )}


                {/* Other Method Input */}
                {method === 'Other' && (
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Specify Method <Text style={styles.required}>*</Text></Text>
                        <TextInput
                            style={styles.input}
                            value={otherMethod}
                            onChangeText={setOtherMethod}
                            placeholder="Enter method"
                            placeholderTextColor={isDark ? '#555' : '#aaa'}
                        />
                    </View>
                )}

                {/* Currency Selection */}
                <View style={[styles.inputGroup, styles.borderedSection]}>
                    <Text style={styles.label}>Currency</Text>
                    <View style={styles.methodContainer}>
                        {CURRENCIES.map((c) => (
                            <TouchableOpacity
                                key={c}
                                style={[
                                    styles.methodButton,
                                    currency === c && styles.methodButtonActive
                                ]}
                                onPress={() => setCurrency(c)}
                            >
                                <Text
                                    style={[
                                        styles.methodButtonText,
                                        currency === c && styles.methodButtonTextActive
                                    ]}
                                >
                                    {c}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Exchange Rate Inputs (only if not THB) */}
                {currency !== 'THB' && (
                    <View>
                        {exchangedAmount && (
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Exchanged Amount ({currency})</Text>
                                <TextInput
                                    style={styles.input}
                                    value={exchangedAmount}
                                    onChangeText={setExchangedAmount}
                                    placeholder="0.00"
                                    placeholderTextColor={isDark ? '#555' : '#aaa'}
                                    keyboardType="decimal-pad"
                                />
                            </View>
                        )}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>
                                {currency === 'MMK'
                                    ? 'Exchange Rate (THB for 100,000 MMK)'
                                    : `Exchange Rate (1 THB = ? ${currency})`}
                            </Text>
                            <TextInput
                                style={styles.input}
                                value={exchangeRate}
                                onChangeText={setExchangeRate}
                                placeholder="Enter rate"
                                placeholderTextColor={isDark ? '#555' : '#aaa'}
                                keyboardType="decimal-pad"
                            />
                        </View>
                    </View>
                )}
                {/* Received Date Input */}
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Received Date</Text>
                    <TouchableOpacity
                        style={[styles.input, { justifyContent: 'center' }]}
                        onPress={() => setShowDatePicker(true)}
                    >
                        <Text style={{ color: receivedDate ? (isDark ? '#fff' : '#1a1a1a') : (isDark ? '#555' : '#aaa') }}>
                            {receivedDate || 'Select Date (YYYY-MM-DD)'}
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* Received Time Input */}
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Received Time (HH:mm)</Text>
                    <View style={styles.timeInputContainer}>
                        <TextInput
                            style={[styles.input, styles.timeInput]}
                            placeholder="HH"
                            placeholderTextColor={isDark ? '#555' : '#aaa'}
                            keyboardType="number-pad"
                            maxLength={2}
                            value={receivedTime.split(':')[0] || ''}
                            onChangeText={(text) => {
                                const cleanText = text.replace(/[^0-9]/g, '');
                                if (cleanText.length > 2) return;

                                const num = parseInt(cleanText);
                                if (!isNaN(num) && num > 23) return;

                                const minutes = receivedTime.split(':')[1] || '';
                                setReceivedTime(`${cleanText}:${minutes}`);
                            }}
                        />
                        <Text style={styles.timeSeparator}>:</Text>
                        <TextInput
                            style={[styles.input, styles.timeInput]}
                            placeholder="mm"
                            placeholderTextColor={isDark ? '#555' : '#aaa'}
                            keyboardType="number-pad"
                            maxLength={2}
                            value={receivedTime.split(':')[1] || ''}
                            onChangeText={(text) => {
                                const cleanText = text.replace(/[^0-9]/g, '');
                                if (cleanText.length > 2) return;

                                const num = parseInt(cleanText);
                                if (!isNaN(num) && num > 59) return;

                                const hours = receivedTime.split(':')[0] || '';
                                setReceivedTime(`${hours}:${cleanText}`);
                            }}
                        />
                    </View>
                </View>

                {/* Slip ID Input */}
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Slip ID</Text>
                    <TextInput
                        style={styles.input}
                        value={slipId}
                        onChangeText={setSlipId}
                        placeholder="Enter Slip ID"
                        placeholderTextColor={isDark ? '#555' : '#aaa'}
                    />
                </View>

                {/* Accounting Account Selection */}
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Accounting Account</Text>
                    <TouchableOpacity
                        style={[styles.input, { justifyContent: 'center' }]}
                        onPress={() => setShowAccountModal(true)}
                    >
                        <Text style={{ color: selectedAccount ? (isDark ? '#fff' : '#1a1a1a') : (isDark ? '#555' : '#aaa') }}>
                            {selectedAccount
                                ? accountingAccounts.find(a => a._id === selectedAccount)?.displayName || 'Unknown Account'
                                : 'Select Account'}
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* Note Input */}
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Note</Text>
                    <TextInput
                        style={[styles.input, styles.textArea]}
                        value={note}
                        onChangeText={setNote}
                        placeholder="Add a note..."
                        placeholderTextColor={isDark ? '#555' : '#aaa'}
                        multiline
                        textAlignVertical="top"
                    />
                </View>

                {/* Images Input */}
                <View style={styles.inputGroup}>
                    <ImageInput images={images} onChange={setImages} />
                </View>

                {/* Submit Button */}
                <TouchableOpacity
                    style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
                    onPress={handleSubmit}
                    disabled={isSubmitting}
                >
                    {isSubmitting ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.submitButtonText}>Save Balance</Text>
                    )}
                </TouchableOpacity>

            </ScrollView>

            {/* Account Selection Modal */}
            <Modal
                visible={showAccountModal}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setShowAccountModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select Account</Text>
                            <TouchableOpacity onPress={() => setShowAccountModal(false)}>
                                <Text style={styles.modalClose}>Close</Text>
                            </TouchableOpacity>
                        </View>
                        {accountsLoading ? (
                            <ActivityIndicator style={{ marginTop: 20 }} />
                        ) : (
                            <FlatList
                                data={accountingAccounts}
                                keyExtractor={(item) => item._id}
                                renderItem={({ item }) => (
                                    <TouchableOpacity
                                        style={[
                                            styles.modalItem,
                                            selectedAccount === item._id && styles.modalItemSelected
                                        ]}
                                        onPress={() => {
                                            setSelectedAccount(item._id);
                                            setShowAccountModal(false);
                                        }}
                                    >
                                        <Text style={[
                                            styles.modalItemText,
                                            selectedAccount === item._id && styles.modalItemTextSelected
                                        ]}>
                                            {item.displayName}
                                        </Text>
                                        <Text style={[
                                            styles.modalItemSubtext,
                                            selectedAccount === item._id && styles.modalItemTextSelected
                                        ]}>
                                            {item.location}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            />
                        )}
                    </View>
                </View>
            </Modal>

            {/* Date Picker Modal */}
            <DatePickerModal
                visible={showDatePicker}
                onClose={() => setShowDatePicker(false)}
                onDateSelected={(date) => {
                    const formattedDetails = date.toISOString().split('T')[0];
                    setReceivedDate(formattedDetails);
                }}
                initialDate={receivedDate ? new Date(receivedDate) : undefined}
            />
        </KeyboardAvoidingView>
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#f8f9fa',
    },
    contentContainer: {
        padding: 16,
        paddingBottom: 40,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
        marginBottom: 8,
    },
    required: {
        color: '#FF3B30',
    },
    input: {
        height: 50,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 16,
        color: isDark ? '#fff' : '#1a1a1a',
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e1e1e1',
    },
    textArea: {
        height: 100,
        paddingTop: 12,
    },
    methodContainer: {
        flexDirection: 'row',
        gap: 10,
        flexWrap: 'wrap',
    },
    methodButton: {
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 20,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e1e1e1',
    },
    methodButtonActive: {
        backgroundColor: '#007AFF', // Primary color
        borderColor: '#007AFF',
    },
    methodButtonText: {
        fontSize: 14,
        fontWeight: '500',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    methodButtonTextActive: {
        color: '#fff',
    },
    submitButton: {
        backgroundColor: '#007AFF',
        height: 56,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 20,
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    submitButtonDisabled: {
        backgroundColor: '#007AFF80',
    },
    submitButtonText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#fff',
    },
    borderedSection: {
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e1e1e1',
        borderRadius: 12,
        padding: 16,
        backgroundColor: isDark ? '#1c1c1e' : '#fff', // Match input background
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        height: '70%',
        padding: 16,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#e1e1e1',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    modalClose: {
        fontSize: 16,
        color: '#007AFF',
        fontWeight: '600',
    },
    modalItem: {
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 12,
        marginBottom: 8,
        backgroundColor: isDark ? '#2c2c2e' : '#f5f5f5',
    },
    modalItemSelected: {
        backgroundColor: '#007AFF',
    },
    modalItemText: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    modalItemSubtext: {
        fontSize: 14,
        color: isDark ? '#aaa' : '#666',
        marginTop: 2,
    },
    modalItemTextSelected: {
        color: '#fff',
    },
    timeInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    timeInput: {
        flex: 1,
        textAlign: 'center',
    },
    timeSeparator: {
        fontSize: 24,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#1a1a1a',
    },
});
