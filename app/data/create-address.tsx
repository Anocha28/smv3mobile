
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
    CreateAddressRequest,
    ThaiAddressCity,
    ThaiAddressDistrict,
    ThaiAddressProvince,
    useCreateAddressMutation,
    useGetCountryListQuery,
    useGetThaiAddressDataQuery,
    useLazyValidateAddressQuery,
} from '@/store/api/apiSlice';
import { Country } from '@/store/api/countryApi';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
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
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

export default function CreateAddressScreen() {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    // Mutations and Queries
    const [createAddress, { isLoading: isCreating }] = useCreateAddressMutation();
    const { data: countryList } = useGetCountryListQuery();
    const [validateAddress, { isFetching: isValidating }] = useLazyValidateAddressQuery();
    const { data: thaiAddressData } = useGetThaiAddressDataQuery();

    // Form State
    const [typeCode, setTypeCode] = useState<'Receiver' | 'Shipper'>('Receiver');
    const [shipCode, setShipCode] = useState<'International' | 'Domestic'>('International');

    // Common Fields
    const [name, setName] = useState('');
    const [company, setCompany] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [address, setAddress] = useState('');
    const [address2, setAddress2] = useState('');
    const [address3, setAddress3] = useState('');

    // Country Selection
    const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
    const [showCountryModal, setShowCountryModal] = useState(false);
    const [countrySearch, setCountrySearch] = useState('');

    // International Logic
    const [postalCode, setPostalCode] = useState('');
    const [city, setCity] = useState('');
    const [stateProvince, setStateProvince] = useState('');
    const [district, setDistrict] = useState('');
    const [validatedCities, setValidatedCities] = useState<string[]>([]);
    const [showCityModal, setShowCityModal] = useState(false);

    // Domestic Logic
    const [selectedProvince, setSelectedProvince] = useState<ThaiAddressProvince | null>(null);
    const [selectedCity, setSelectedCity] = useState<ThaiAddressCity | null>(null); // "Amphoe"
    const [selectedDistrict, setSelectedDistrict] = useState<ThaiAddressDistrict | null>(null); // "Tambon"

    // Pickers visibility
    const [showProvincePicker, setShowProvincePicker] = useState(false);
    const [showCityPicker, setShowCityPicker] = useState(false);
    const [showDistrictPicker, setShowDistrictPicker] = useState(false);

    const handleCreateAddress = async () => {
        if (!name || !phone || !address || !selectedCountry) {
            Toast.show({
                type: 'error',
                text1: 'Missing Fields',
                text2: 'Please fill in all required fields.',
            });
            return;
        }

        if (shipCode === 'International') {
            if (!city || !postalCode) {
                Toast.show({
                    type: 'error',
                    text1: 'Missing Fields',
                    text2: 'City and Postal Code are required.',
                });
                return;
            }
        } else {
            if (!selectedProvince || !selectedCity || !selectedDistrict) {
                Toast.show({
                    type: 'error',
                    text1: 'Missing Fields',
                    text2: 'Please complete the address selection.',
                });
                return;
            }
        }

        try {
            const payload: CreateAddressRequest = {
                name,
                company,
                phone,
                email,
                address,
                address2,
                address3,
                typeCode,
                shipCode,
                country: selectedCountry.name,
                countrycode: selectedCountry.countryCode,
                phonecode: selectedCountry.phoneCode,

                // International specific
                city: shipCode === 'International' ? city : selectedCity!.name,
                stateProvince: shipCode === 'International' ? stateProvince : selectedProvince!.name,
                district: shipCode === 'International' ? district : selectedDistrict!.name,
                postalcode: shipCode === 'International' ? postalCode : selectedDistrict!.postal.toString(),
            };

            await createAddress(payload).unwrap();
            Toast.show({
                type: 'success',
                text1: 'Success',
                text2: 'Address created successfully',
            });
            router.back();
        } catch (error: any) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: error?.data?.message || 'Failed to create address',
            });
        }
    };

    const handleValidatePostal = async () => {
        if (!selectedCountry || !postalCode) return;

        try {
            const cities = await validateAddress({
                countryCode: selectedCountry.countryCode,
                postalCode
            }).unwrap();

            if (cities && cities.length > 0) {
                setValidatedCities(cities);
                if (cities.length === 1) {
                    setCity(cities[0]);
                } else {
                    setShowCityModal(true);
                }
            } else {
                Toast.show({
                    type: 'error',
                    text1: 'Invalid Postal Code',
                    text2: 'No cities found for this postal code.',
                });
            }
        } catch (err) {
            Toast.show({
                type: 'error',
                text1: 'Validation Failed',
                text2: 'Could not validate postal code.',
            });
        }
    };

    const filteredCountries = countryList?.filter(c =>
        c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
        c.countryCode.toLowerCase().includes(countrySearch.toLowerCase())
    ) || [];

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            <Stack.Screen options={{ headerShown: false }} />
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={isDark ? '#fff' : '#000'} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Create Address</Text>
                <View style={{ width: 40 }} />
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.scrollContent}>

                    {/* Header Types */}
                    <View style={styles.typeSelector}>
                        <TouchableOpacity
                            style={[styles.typeButton, typeCode === 'Receiver' && styles.typeButtonActiveReceiver]}
                            onPress={() => setTypeCode('Receiver')}
                        >
                            <Text style={[styles.typeButtonText, typeCode === 'Receiver' && styles.typeTextActive]}>Receiver</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.typeButton, typeCode === 'Shipper' && styles.typeButtonActiveShipper]}
                            onPress={() => setTypeCode('Shipper')}
                        >
                            <Text style={[styles.typeButtonText, typeCode === 'Shipper' && styles.typeTextActive]}>Shipper</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.shipCodeSelector}>
                        <TouchableOpacity
                            style={[styles.shipButton, shipCode === 'International' && styles.shipButtonActive]}
                            onPress={() => {
                                setShipCode('International');
                                setSelectedCountry(null); // Reset country when switching
                            }}
                        >
                            <Text style={[styles.shipButtonText, shipCode === 'International' && styles.shipTextActive]}>International</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.shipButton, shipCode === 'Domestic' && styles.shipButtonActive]}
                            onPress={() => {
                                setShipCode('Domestic');
                                // Auto-select Thailand for Domestic
                                const thailand = countryList?.find(c => c.countryCode === 'TH');
                                if (thailand) setSelectedCountry(thailand);
                            }}
                        >
                            <Text style={[styles.shipButtonText, shipCode === 'Domestic' && styles.shipTextActive]}>Domestic</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Country Selection (Only for International, Auto-filled for Domestic) */}
                    {shipCode === 'International' && (
                        <View style={styles.formGroup}>
                            <Text style={styles.label}>Country *</Text>
                            <TouchableOpacity
                                style={styles.dropdown}
                                onPress={() => setShowCountryModal(true)}
                            >
                                <Text style={[styles.dropdownText, !selectedCountry && styles.placeholderText]}>
                                    {selectedCountry ? selectedCountry.name : 'Select Country'}
                                </Text>
                                <Ionicons name="chevron-down" size={20} color={isDark ? '#ccc' : '#666'} />
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Show form only if country is selected */}
                    {selectedCountry && (
                        <>
                            <View style={styles.sectionTitleContainer}>
                                <Text style={styles.sectionTitle}>Contact Info</Text>
                            </View>

                            <View style={styles.row}>
                                <View style={[styles.formGroup, { flex: 1 }]}>
                                    <Text style={styles.label}>Name *</Text>
                                    <TextInput
                                        style={styles.input}
                                        value={name}
                                        onChangeText={(text) => {
                                            const upper = text.toUpperCase();
                                            setName(upper);
                                            setCompany(upper);
                                        }}
                                        placeholder="Full Name"
                                        placeholderTextColor={isDark ? '#666' : '#999'}
                                    />
                                </View>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Company</Text>
                                <TextInput
                                    style={styles.input}
                                    value={company}
                                    onChangeText={(text) => setCompany(text.toUpperCase())}
                                    placeholder="Company Name (Optional)"
                                    placeholderTextColor={isDark ? '#666' : '#999'}
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Phone ({selectedCountry.phoneCode}) *</Text>
                                <TextInput
                                    style={styles.input}
                                    value={phone}
                                    onChangeText={setPhone}
                                    keyboardType="phone-pad"
                                    placeholder="Mobile Number"
                                    placeholderTextColor={isDark ? '#666' : '#999'}
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Email</Text>
                                <TextInput
                                    style={styles.input}
                                    value={email}
                                    onChangeText={setEmail}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    placeholder="Email Address (Optional)"
                                    placeholderTextColor={isDark ? '#666' : '#999'}
                                />
                            </View>

                            <View style={styles.sectionTitleContainer}>
                                <Text style={styles.sectionTitle}>Address Details</Text>
                            </View>

                            {/* International Logic */}
                            {shipCode === 'International' && (
                                <>
                                    <View style={styles.formGroup}>
                                        <Text style={styles.label}>Postal Code *</Text>
                                        <View style={styles.inputWithAction}>
                                            <TextInput
                                                style={[styles.input, { flex: 1 }]}
                                                value={postalCode}
                                                onChangeText={setPostalCode}
                                                keyboardType="numeric"
                                                placeholder="Zip Code"
                                                placeholderTextColor={isDark ? '#666' : '#999'}
                                            />
                                            <TouchableOpacity
                                                style={styles.actionButton}
                                                onPress={handleValidatePostal}
                                                disabled={isValidating || !postalCode}
                                            >
                                                {isValidating ? (
                                                    <ActivityIndicator color="#fff" size="small" />
                                                ) : (
                                                    <Text style={styles.actionButtonText}>Get City List</Text>
                                                )}
                                            </TouchableOpacity>
                                        </View>
                                    </View>

                                    <View style={styles.formGroup}>
                                        <Text style={styles.label}>City *</Text>
                                        <TextInput
                                            style={styles.input}
                                            value={city}
                                            onChangeText={setCity}
                                            placeholder="City Name"
                                            placeholderTextColor={isDark ? '#666' : '#999'}
                                        />
                                    </View>

                                    <View style={styles.formGroup}>
                                        <Text style={styles.label}>State / Province</Text>
                                        <TextInput
                                            style={styles.input}
                                            value={stateProvince}
                                            onChangeText={setStateProvince}
                                            placeholder="State"
                                            placeholderTextColor={isDark ? '#666' : '#999'}
                                        />
                                    </View>

                                    <View style={styles.formGroup}>
                                        <Text style={styles.label}>District</Text>
                                        <TextInput
                                            style={styles.input}
                                            value={district}
                                            onChangeText={setDistrict}
                                            placeholder="District"
                                            placeholderTextColor={isDark ? '#666' : '#999'}
                                        />
                                    </View>
                                </>
                            )}

                            {/* Domestic Logic */}
                            {shipCode === 'Domestic' && (
                                <>
                                    <View style={styles.formGroup}>
                                        <Text style={styles.label}>Province *</Text>
                                        <TouchableOpacity
                                            style={styles.dropdown}
                                            onPress={() => setShowProvincePicker(true)}
                                        >
                                            <Text style={[styles.dropdownText, !selectedProvince && styles.placeholderText]}>
                                                {selectedProvince ? selectedProvince.name : 'Select Province'}
                                            </Text>
                                            <Ionicons name="chevron-down" size={20} color={isDark ? '#ccc' : '#666'} />
                                        </TouchableOpacity>
                                    </View>

                                    <View style={styles.formGroup}>
                                        <Text style={styles.label}>City (Amphoe) *</Text>
                                        <TouchableOpacity
                                            style={[styles.dropdown, !selectedProvince && styles.disabledInput]}
                                            onPress={() => selectedProvince && setShowCityPicker(true)}
                                            disabled={!selectedProvince}
                                        >
                                            <Text style={[styles.dropdownText, !selectedCity && styles.placeholderText]}>
                                                {selectedCity ? selectedCity.name : 'Select City'}
                                            </Text>
                                            <Ionicons name="chevron-down" size={20} color={isDark ? '#ccc' : '#666'} />
                                        </TouchableOpacity>
                                    </View>

                                    <View style={styles.formGroup}>
                                        <Text style={styles.label}>District (Tambon) *</Text>
                                        <TouchableOpacity
                                            style={[styles.dropdown, !selectedCity && styles.disabledInput]}
                                            onPress={() => selectedCity && setShowDistrictPicker(true)}
                                            disabled={!selectedCity}
                                        >
                                            <Text style={[styles.dropdownText, !selectedDistrict && styles.placeholderText]}>
                                                {selectedDistrict ? selectedDistrict.name : 'Select District'}
                                            </Text>
                                            <Ionicons name="chevron-down" size={20} color={isDark ? '#ccc' : '#666'} />
                                        </TouchableOpacity>
                                    </View>

                                    <View style={styles.formGroup}>
                                        <Text style={styles.label}>Postal Code</Text>
                                        <View style={[styles.input, styles.disabledInput]}>
                                            <Text style={styles.inputText}>
                                                {selectedDistrict ? selectedDistrict.postal : '-'}
                                            </Text>
                                        </View>
                                    </View>
                                </>
                            )}

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Address *</Text>
                                <TextInput
                                    style={styles.input}
                                    value={address}
                                    onChangeText={setAddress}
                                    maxLength={45}
                                    placeholder="Street address, P.O. box"
                                    placeholderTextColor={isDark ? '#666' : '#999'}
                                />
                            </View>
                            <View style={styles.formGroup}>
                                <TextInput
                                    style={styles.input}
                                    value={address2}
                                    onChangeText={setAddress2}
                                    maxLength={45}
                                    placeholder="Apartment, suite, unit, etc. (optional)"
                                    placeholderTextColor={isDark ? '#666' : '#999'}
                                />
                            </View>
                            <View style={styles.formGroup}>
                                <TextInput
                                    style={styles.input}
                                    value={address3}
                                    onChangeText={setAddress3}
                                    maxLength={45}
                                    placeholder="Other details (optional)"
                                    placeholderTextColor={isDark ? '#666' : '#999'}
                                />
                            </View>

                            <TouchableOpacity
                                style={styles.submitButton}
                                onPress={handleCreateAddress}
                                disabled={isCreating}
                            >
                                {isCreating ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.submitButtonText}>Create Address</Text>
                                )}
                            </TouchableOpacity>
                            <View style={{ height: 40 }} />
                        </>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Country Modal */}
            <Modal visible={showCountryModal} animationType="slide" presentationStyle="pageSheet">
                <View style={[styles.modalContainer, { backgroundColor: isDark ? '#1c1c1e' : '#fff' }]}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Select Country</Text>
                        <TouchableOpacity onPress={() => setShowCountryModal(false)}>
                            <Text style={styles.closeText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search country..."
                        placeholderTextColor={isDark ? '#666' : '#999'}
                        value={countrySearch}
                        onChangeText={setCountrySearch}
                    />
                    <ScrollView>
                        {filteredCountries.map((country) => (
                            <TouchableOpacity
                                key={country._id}
                                style={styles.modalItem}
                                onPress={() => {
                                    setSelectedCountry(country);
                                    setShowCountryModal(false);
                                    // Reset other fields
                                    setCity('');
                                    setPostalCode('');
                                    setValidatedCities([]);
                                }}
                            >
                                <Text style={styles.modalItemText}>{country.name} ({country.countryCode})</Text>
                                <Text style={styles.modalItemSubText}>{country.phoneCode}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>
            </Modal>

            {/* City Modal (International) */}
            <Modal visible={showCityModal} animationType="fade" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Select City</Text>
                        <ScrollView style={{ maxHeight: 300 }}>
                            {validatedCities.map((c, index) => (
                                <TouchableOpacity
                                    key={index}
                                    style={styles.modalOption}
                                    onPress={() => {
                                        setCity(c);
                                        setShowCityModal(false);
                                    }}
                                >
                                    <Text style={styles.modalOptionText}>{c}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                        <TouchableOpacity
                            style={styles.modalCancelButton}
                            onPress={() => setShowCityModal(false)}
                        >
                            <Text style={styles.modalCancelText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Domestic Pickers (Simplified as Modals for now) */}
            {/* Province Picker */}
            <Modal visible={showProvincePicker} animationType="slide" presentationStyle="pageSheet">
                <View style={[styles.modalContainer, { backgroundColor: isDark ? '#1c1c1e' : '#fff' }]}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Select Province</Text>
                        <TouchableOpacity onPress={() => setShowProvincePicker(false)}>
                            <Text style={styles.closeText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                    <ScrollView>
                        {thaiAddressData?.map((province, index) => (
                            <TouchableOpacity
                                key={index}
                                style={styles.modalItem}
                                onPress={() => {
                                    setSelectedProvince(province);
                                    setSelectedCity(null);
                                    setSelectedDistrict(null);
                                    setShowProvincePicker(false);
                                }}
                            >
                                <Text style={styles.modalItemText}>{province.name}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>
            </Modal>

            {/* City Picker */}
            <Modal visible={showCityPicker} animationType="slide" presentationStyle="pageSheet">
                <View style={[styles.modalContainer, { backgroundColor: isDark ? '#1c1c1e' : '#fff' }]}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Select City (Amphoe)</Text>
                        <TouchableOpacity onPress={() => setShowCityPicker(false)}>
                            <Text style={styles.closeText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                    <ScrollView>
                        {selectedProvince?.cities.map((city, index) => (
                            <TouchableOpacity
                                key={index}
                                style={styles.modalItem}
                                onPress={() => {
                                    setSelectedCity(city);
                                    setSelectedDistrict(null);
                                    setShowCityPicker(false);
                                }}
                            >
                                <Text style={styles.modalItemText}>{city.name}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>
            </Modal>

            {/* District Picker */}
            <Modal visible={showDistrictPicker} animationType="slide" presentationStyle="pageSheet">
                <View style={[styles.modalContainer, { backgroundColor: isDark ? '#1c1c1e' : '#fff' }]}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Select District (Tambon)</Text>
                        <TouchableOpacity onPress={() => setShowDistrictPicker(false)}>
                            <Text style={styles.closeText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                    <ScrollView>
                        {selectedCity?.districts.map((d, index) => (
                            <TouchableOpacity
                                key={index}
                                style={styles.modalItem}
                                onPress={() => {
                                    setSelectedDistrict(d);
                                    setShowDistrictPicker(false);
                                }}
                            >
                                <Text style={styles.modalItemText}>{d.name}</Text>
                                <Text style={styles.modalItemSubText}>{d.postal}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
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
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#e0e0e0',
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#000',
    },
    backButton: {
        padding: 8,
        marginLeft: -8,
    },
    scrollContent: {
        padding: 16,
    },
    // Selector Styles
    typeSelector: {
        flexDirection: 'row',
        marginBottom: 12,
        gap: 12,
    },
    typeButton: {
        flex: 1,
        padding: 12,
        borderRadius: 8,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderWidth: 2,
        borderColor: 'transparent',
        alignItems: 'center',
    },
    typeButtonActiveReceiver: {
        borderColor: '#34C759',
        backgroundColor: isDark ? '#0a2e14' : '#e8f8ec',
    },
    typeButtonActiveShipper: {
        borderColor: '#FF9500',
        backgroundColor: isDark ? '#331e00' : '#fff5e5',
    },
    typeButtonText: {
        fontWeight: '600',
        color: isDark ? '#999' : '#666',
    },
    typeTextActive: {
        color: isDark ? '#fff' : '#000',
        fontWeight: 'bold',
    },

    shipCodeSelector: {
        flexDirection: 'row',
        marginBottom: 24,
        backgroundColor: isDark ? '#1c1c1e' : '#e0e0e0',
        borderRadius: 8,
        padding: 2,
    },
    shipButton: {
        flex: 1,
        paddingVertical: 8,
        borderRadius: 6,
        alignItems: 'center',
    },
    shipButtonActive: {
        backgroundColor: isDark ? '#3a3a3c' : '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 1,
    },
    shipButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#999' : '#666',
    },
    shipTextActive: {
        color: isDark ? '#fff' : '#000',
    },

    // Form Styles
    sectionTitleContainer: {
        marginBottom: 12,
        marginTop: 8,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#e0e0e0',
        paddingBottom: 4,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: isDark ? '#ccc' : '#444',
    },
    row: {
        flexDirection: 'row',
        gap: 12,
    },
    formGroup: {
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        color: isDark ? '#ccc' : '#333',
        marginBottom: 8,
    },
    input: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#ddd',
        paddingHorizontal: 12,
        paddingVertical: 12,
        fontSize: 16,
        color: isDark ? '#fff' : '#000',
    },
    disabledInput: {
        backgroundColor: isDark ? '#111' : '#f0f0f0',
        borderColor: isDark ? '#222' : '#ddd',
    },
    inputText: {
        fontSize: 16,
        color: isDark ? '#fff' : '#000',
    },
    placeholderText: {
        color: isDark ? '#666' : '#999',
    },
    dropdown: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#ddd',
        paddingHorizontal: 12,
        paddingVertical: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    dropdownText: {
        fontSize: 16,
        color: isDark ? '#fff' : '#000',
    },
    inputWithAction: {
        flexDirection: 'row',
        gap: 8,
    },
    actionButton: {
        backgroundColor: '#007AFF',
        paddingHorizontal: 16,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    actionButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 14,
    },
    submitButton: {
        backgroundColor: '#007AFF',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 8,
    },
    submitButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },

    // Modal Styles
    modalContainer: {
        flex: 1,
        padding: 16,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
        paddingTop: 16,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#000',
    },
    closeText: {
        fontSize: 16,
        color: '#007AFF',
    },
    searchInput: {
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        color: isDark ? '#fff' : '#000',
        marginBottom: 16,
    },
    modalItem: {
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#f0f0f0',
    },
    modalItemText: {
        fontSize: 16,
        color: isDark ? '#fff' : '#000',
    },
    modalItemSubText: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
        marginTop: 4,
    },

    // Alert Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    modalContent: {
        backgroundColor: isDark ? '#2c2c2e' : '#fff',
        borderRadius: 16,
        padding: 20,
        width: '100%',
        maxWidth: 340,
        maxHeight: '60%',
    },
    modalOption: {
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#f0f0f0',
    },
    modalOptionText: {
        fontSize: 16,
        color: isDark ? '#fff' : '#000',
        textAlign: 'center',
    },
    modalCancelButton: {
        marginTop: 16,
        paddingVertical: 12,
        backgroundColor: isDark ? '#3a3a3c' : '#f0f0f0',
        borderRadius: 8,
        alignItems: 'center',
    },
    modalCancelText: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#333',
    },
});
