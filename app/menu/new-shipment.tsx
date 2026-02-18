import AgentSearchComponent from '@/components/agent-search';
import CurrencySelector from '@/components/currency-selector';
import DhlAccountSelector from '@/components/dhl-account-selector';
import ImageInput, { DraftImage } from '@/components/image-input';
import ReceiverAddressSelector, { ReceiverAddressDetail } from '@/components/receiver-address-selector';
import ShipmentAttachFile from '@/components/shipment-attach-file';
import ShipmentBoxList from '@/components/shipment-box-list';
import ShipmentCharges, { ShipmentCharge } from '@/components/shipment-charges';
import ShipmentGeneralData, { Courier, CustomerType, Incoterm, PackageType, ShipCode } from '@/components/shipment-general-data';
import ShipmentItemList from '@/components/shipment-item-list';
import ShipmentNameFields from '@/components/shipment-name-fields';
import ShipmentNote from '@/components/shipment-note';
import ShipperAddressSelector, { ShipperAddressDetail } from '@/components/shipper-address-selector';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useRole } from '@/hooks/use-role';
import { useAppSelector } from '@/store';
import { Agent } from '@/store/api/agentApi';
import { ShipmentBox, ShipmentItem, useSaveShipmentMutation } from '@/store/api/shipmentApi';
import { selectCurrentUser } from '@/store/slices/authSlice';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function NewShipmentScreen() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);
    const router = useRouter();
    const currentUser = useAppSelector(selectCurrentUser);
    const { isAgent } = useRole();

    // Form state
    const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
    const [agentRefNo, setAgentRefNo] = useState<string>('');
    const [shipCode, setShipCode] = useState<ShipCode>('International');
    const [customerType, setCustomerType] = useState<CustomerType>('Credit');
    const [packageType, setPackageType] = useState<PackageType>('Package');
    const [incoterm, setIncoterm] = useState<Incoterm>('DAP');
    const [courier, setCourier] = useState<Courier>('DHL');
    const [currency, setCurrency] = useState<string>('USD');

    // DHL Account State
    const [dhlAccount, setDhlAccount] = useState<{ payerAccount: string; shipperAccount: string }>({
        payerAccount: '',
        shipperAccount: '',
    });

    // Cash-only fields
    const [cashKeeper, setCashKeeper] = useState<string>('');
    const [cashLocation, setCashLocation] = useState<string>('');

    // Shipper/Receiver IDs
    const [receiverId, setReceiverId] = useState<string>('');
    const [shipperId, setShipperId] = useState<string>('');

    // Shipper Address
    const [shipperAddressDetail, setShipperAddressDetail] = useState<ShipperAddressDetail | null>(null);

    // Receiver Address
    const [receiverAddressDetail, setReceiverAddressDetail] = useState<ReceiverAddressDetail | null>(null);

    const [images, setImages] = useState<DraftImage[]>([]);
    const [boxes, setBoxes] = useState<ShipmentBox[]>([]);
    const [shipmentItems, setShipmentItems] = useState<ShipmentItem[]>([]);
    const [charges, setCharges] = useState<ShipmentCharge[]>([]);

    // Shipper Name & Contact Name
    const [shipperName, setShipperName] = useState<string>('');
    const [contactName, setContactName] = useState<string>('');
    const [noteContent, setNoteContent] = useState<string>('');
    const [noteShowLabel, setNoteShowLabel] = useState<boolean>(false);
    const [attachFiles, setAttachFiles] = useState<string[]>([]);

    const [saveShipment, { isLoading: isSaving }] = useSaveShipmentMutation();

    // Reset courier and currency when shipCode changes
    useEffect(() => {
        if (shipCode === 'International') {
            setCourier('DHL');
            setCurrency('USD');
        } else {
            setCourier('FLASH');
            setCurrency('THB');
        }
    }, [shipCode]);

    // Set default cashKeeper to current user's name when switching to Cash
    useEffect(() => {
        if (customerType === 'Cash' && !cashKeeper && currentUser?.name) {
            setCashKeeper(currentUser.name);
        }
    }, [customerType, currentUser?.name]);

    const handleCreateShipment = async () => {

        // Validation
        if (!shipperAddressDetail) {
            Alert.alert('Error', 'Please select a shipper address');
            return;
        }
        if (!receiverAddressDetail) {
            Alert.alert('Error', 'Please select a receiver address');
            return;
        }

        // Build agentDetail and saleDetail based on user type
        let agentDetail = { agentId: '', name: '', code: '' };
        let saleDetail = { saleId: '', name: '', code: '', bankAssociate: '' };

        if (isAgent && currentUser) {
            agentDetail = {
                agentId: currentUser._id,
                name: currentUser.name,
                code: currentUser.code || '',
            };
            if (currentUser.sale) {
                saleDetail = {
                    saleId: currentUser.sale._id,
                    name: currentUser.sale.name,
                    code: currentUser.sale.code,
                    bankAssociate: currentUser.sale?.bankAssociate?.toString() || '',
                };
            }
        } else if (selectedAgent) {
            agentDetail = {
                agentId: selectedAgent._id,
                name: selectedAgent.name,
                code: selectedAgent.code,
            };
            saleDetail = {
                saleId: selectedAgent.sale._id,
                name: selectedAgent.sale.name,
                code: selectedAgent.sale.code,
                bankAssociate: selectedAgent.sale?.bankAssociate || '',
            };
        }

        const formData = {
            agentDetail,
            saleDetail,
            shipCode,
            customerType,
            packageType,
            incoterm,
            courier,
            currency,
            agentRefNo,
            ...(customerType === 'Cash' && { cashKeeper, cashLocation }),
            ...(courier === 'DHL' && { dhlAccount }),
            shipperAddressDetail,
            receiverAddressDetail,
            receiverId,
            shipperId,
            shipperName,
            contactName,
            imageList: images,
            boxes,
            charges,
            shipmentItemList: shipmentItems,
            attachFileList: attachFiles,
            notes: noteContent.trim()
                ? [{
                    id: Math.floor(Math.random() * 900000 + 100000).toString(),
                    user: currentUser?.name || 'unknown',
                    content: noteContent.trim(),
                    date: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).replace(/ /g, '/').toUpperCase(),
                    showLabel: noteShowLabel,
                }]
                : [],
        };

        // console.log('Creating shipment:', formData);

        try {
            const result = await saveShipment(formData).unwrap();
            // console.log('Shipment created:', result);

            // Navigate to shipment detail on success
            if (result && result._id) {
                router.replace({
                    pathname: '/shipment-detail',
                    params: { id: result._id }
                });
            }
        } catch (error: any) {
            console.error('Failed to create shipment:', error);
            // Display error in modal (Alert) and do not navigate
            const errorMessage = error?.data?.message || error?.message || 'Failed to create shipment';
            Alert.alert('Error', errorMessage);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.contentContainer}
                keyboardShouldPersistTaps="handled"
            >
                {/* Agent Section */}
                <View style={styles.section}>
                    <Text style={styles.label}>Agent <Text style={{ color: '#FF3B30' }}>*</Text></Text>
                    {isAgent && currentUser ? (
                        <View style={styles.agentInfoCard}>
                            <Text style={styles.agentInfoName}>{currentUser.name}</Text>
                            <Text style={styles.agentInfoDetails}>
                                {currentUser.code} | {currentUser.location}
                            </Text>
                            {currentUser.sale && (
                                <Text style={styles.agentInfoSale}>
                                    Sale: {currentUser.sale.name}
                                </Text>
                            )}
                            <Text style={styles.agentInfoBalance}>
                                Current Balance: {currentUser.balance?.amount?.toFixed(2) ?? '0.00'}
                            </Text>
                        </View>
                    ) : (
                        <AgentSearchComponent
                            onSelect={setSelectedAgent}
                            selectedAgentId={selectedAgent?._id}
                        />
                    )}
                </View>

                {/* General Data Section */}
                <ShipmentGeneralData
                    agentRefNo={agentRefNo}
                    onAgentRefNoChange={setAgentRefNo}
                    shipCode={shipCode}
                    onShipCodeChange={setShipCode}
                    courier={courier}
                    onCourierChange={setCourier}
                    customerType={customerType}
                    onCustomerTypeChange={setCustomerType}
                    cashKeeper={cashKeeper}
                    onCashKeeperChange={setCashKeeper}
                    cashLocation={cashLocation}
                    onCashLocationChange={setCashLocation}
                    packageType={packageType}
                    onPackageTypeChange={setPackageType}
                    incoterm={incoterm}
                    onIncotermChange={setIncoterm}
                />

                {/* DHL Account Selection */}
                {courier === 'DHL' && (
                    <DhlAccountSelector
                        payerAccount={dhlAccount.payerAccount}
                        onPayerAccountChange={(val) => setDhlAccount(prev => ({ ...prev, payerAccount: val }))}
                        shipperAccount={dhlAccount.shipperAccount}
                        onShipperAccountChange={(val) => setDhlAccount(prev => ({ ...prev, shipperAccount: val }))}
                    />
                )}

                {/* Currency Selection */}
                <CurrencySelector
                    value={currency}
                    onChange={setCurrency}
                    disabled={shipCode === 'Domestic'}
                />

                {/* Shipper Address Selection */}
                <ShipperAddressSelector
                    value={shipperAddressDetail}
                    onChange={setShipperAddressDetail}
                    onIdChange={setShipperId}
                    shipCode={shipCode}
                />

                {/* Receiver Address Selection */}
                <ReceiverAddressSelector
                    value={receiverAddressDetail}
                    onChange={setReceiverAddressDetail}
                    onIdChange={setReceiverId}
                    shipCode={shipCode}
                    agentId={isAgent ? currentUser?._id : selectedAgent?._id}
                />

                {/* Shipper Name & Contact Name */}
                <ShipmentNameFields
                    agentName={isAgent ? (currentUser?.name || '') : (selectedAgent?.name || '')}
                    shipperAddressName={shipperAddressDetail?.name || ''}
                    bankAssociate={isAgent ? (currentUser?.sale?.bankAssociate?.toString() || '') : (selectedAgent?.sale?.bankAssociate || '')}
                    shipperName={shipperName}
                    onShipperNameChange={setShipperName}
                    contactName={contactName}
                    onContactNameChange={setContactName}
                />

                {/* Box List */}
                <ShipmentBoxList boxes={boxes} onChange={setBoxes} />

                {/* Charges */}
                <ShipmentCharges charges={charges} onChange={setCharges} />

                {/* Item List */}
                <ShipmentItemList
                    items={shipmentItems}
                    onChange={setShipmentItems}
                    agentId={isAgent ? currentUser?._id : selectedAgent?._id}
                    currency={currency}
                />

                {/* Attach Files */}
                <ShipmentAttachFile
                    files={attachFiles}
                    onChange={setAttachFiles}
                />

                {/* Note */}
                <ShipmentNote
                    content={noteContent}
                    onContentChange={setNoteContent}
                    showLabel={noteShowLabel}
                    onShowLabelChange={setNoteShowLabel}
                />

                {/* Images Input */}
                <View style={styles.attachmentsCard}>
                    <Text style={styles.label}>Attachments</Text>
                    <ImageInput images={images} onChange={setImages} />
                </View>

            </ScrollView>

            {/* Create Button */}
            <View style={styles.buttonContainer}>
                <TouchableOpacity
                    style={styles.createButton}
                    onPress={handleCreateShipment}
                    disabled={isSaving}
                >
                    {isSaving ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.createButtonText}>Create Shipment</Text>
                    )}
                </TouchableOpacity>
            </View>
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
        gap: 20,
    },
    section: {
        gap: 8,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#999' : '#666',
        marginBottom: 4,
    },
    agentInfoCard: {
        backgroundColor: isDark ? '#1c1c1e' : '#f8f9fa',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#007AFF',
        padding: 16,
    },
    agentInfoName: {
        fontSize: 18,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
        marginBottom: 4,
    },
    agentInfoSale: {
        fontSize: 13,
        color: isDark ? '#888' : '#666',
        fontStyle: 'italic',
        marginBottom: 2,
    },
    agentInfoDetails: {
        fontSize: 14,
        color: isDark ? '#ccc' : '#444',
        marginBottom: 2,
    },
    agentInfoBalance: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#4ade80' : '#16a34a',
    },
    buttonContainer: {
        padding: 16,
        paddingBottom: 8,
        borderTopWidth: 1,
        borderTopColor: isDark ? '#333' : '#e0e0e0',
    },
    createButton: {
        backgroundColor: isDark ? '#3b82f6' : '#007AFF',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    createButtonText: {
        color: '#fff',
        fontSize: 17,
        fontWeight: '600',
    },
    attachmentsCard: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e1e1e1',
        padding: 16,
        gap: 8,
    },
});
