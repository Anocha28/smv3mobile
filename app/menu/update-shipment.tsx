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
import { ShipmentBox, ShipmentImage, ShipmentItem, useGetShipmentDetailQuery, useUpdateShipmentMutation } from '@/store/api/shipmentApi';
import { selectCurrentUser } from '@/store/slices/authSlice';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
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

export default function UpdateShipmentScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);
    const router = useRouter();
    const currentUser = useAppSelector(selectCurrentUser);
    const { isAgent, isAdmin, isStaff } = useRole();

    const { data: shipment, isLoading: isShipmentLoading } = useGetShipmentDetailQuery(id || '', {
        skip: !id
    });

    const [updateShipment, { isLoading: isUpdating }] = useUpdateShipmentMutation();

    // Form state
    const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
    const [agentRefNo, setAgentRefNo] = useState<string>('');
    const [shipCode, setShipCode] = useState<ShipCode>('International');
    const [customerType, setCustomerType] = useState<CustomerType>('Credit');
    const [packageType, setPackageType] = useState<PackageType>('Package');
    const [incoterm, setIncoterm] = useState<Incoterm>('DAP');
    const [courier, setCourier] = useState<Courier>('DHL');
    const [currency, setCurrency] = useState<string>('USD');
    const [tracking, setTracking] = useState<string>('');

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

    const [existingImages, setExistingImages] = useState<ShipmentImage[]>([]);
    const [newImages, setNewImages] = useState<DraftImage[]>([]);

    const [boxes, setBoxes] = useState<ShipmentBox[]>([]);
    const [shipmentItems, setShipmentItems] = useState<ShipmentItem[]>([]);
    const [charges, setCharges] = useState<ShipmentCharge[]>([]);

    // Shipper Name & Contact Name
    const [shipperName, setShipperName] = useState<string>('');
    const [contactName, setContactName] = useState<string>('');

    // Notes
    const [existingNotes, setExistingNotes] = useState<any[]>([]);
    const [noteContent, setNoteContent] = useState<string>('');
    const [noteShowLabel, setNoteShowLabel] = useState<boolean>(false);

    const [attachFiles, setAttachFiles] = useState<string[]>([]);

    // Populate form when shipment data is loaded
    useEffect(() => {
        if (shipment) {
            // General Data
            setAgentRefNo(shipment.agentRefNo || '');
            setShipCode((shipment.shipCode as ShipCode) || 'International');
            setCustomerType((shipment.customerType as CustomerType) || 'Credit');
            setPackageType((shipment.packageType as PackageType) || 'Package');
            setIncoterm((shipment.incoterm as Incoterm) || 'DAP');
            setCourier((shipment.courier as Courier) || 'DHL');
            setCurrency(shipment.currency || 'USD');
            setTracking(shipment.tracking || '');

            // Agent/Sale (display mostly, but needed for logic)
            if (shipment.agentDetail) {
                // We don't really set selectedAgent state because the component handles display differently
                // But we need to use it for logic if needed
            }

            // DHT Account
            if (shipment.dhlAccount) {
                setDhlAccount({
                    payerAccount: shipment.dhlAccount.payerAccount || '',
                    shipperAccount: shipment.dhlAccount.shipperAccount || '',
                });
            }

            // Cash info
            // The API type for ShipmentDetail doesn't explicitly show cashKeeper at root, but sometimes it returns it if it was saved that way.
            // Or it might be in payment object in some versions.
            // We'll safely cast or check. For now, if not in type, we use empty.
            // If the backend returns it at root (even if type definition is missing it), we can cast shipment as any.
            const rawShipment = shipment as any;
            if (rawShipment.cashKeeper) setCashKeeper(rawShipment.cashKeeper);
            if (rawShipment.payment?.cashKeeper) setCashKeeper(rawShipment.payment.cashKeeper); // Fallback check

            if (rawShipment.cashLocation) setCashLocation(rawShipment.cashLocation);

            // Addresses
            if (shipment.shipperAddressDetail) {
                setShipperAddressDetail(shipment.shipperAddressDetail as ShipperAddressDetail);
                setShipperId(shipment.shipperId || shipment.shipperAddressDetail.addressId || '');
            }
            if (shipment.receiverAddressDetail || shipment.receiverDetail) {
                setReceiverAddressDetail((shipment.receiverAddressDetail || shipment.receiverDetail) as ReceiverAddressDetail);
                setReceiverId(shipment.receiverId || (shipment.receiverAddressDetail || shipment.receiverDetail)?.addressId || '');
            }

            // User Inputs
            setShipperName(shipment.shipperName || '');
            setContactName(shipment.contactName || '');

            // Lists
            setBoxes(shipment.boxes || []);

            // Helper to map API charges to component format
            if (shipment.charges) {
                setCharges(shipment.charges.map(c => ({
                    ...c,
                    date: c.date ? new Date(c.date) : new Date(),
                    isCustom: !['Freight', 'Fuel Surcharge', 'Remote Area', 'Over Size', 'Over Weight', 'Special Handling', 'Insurance', 'Duty & Tax'].includes(c.name)
                })));
            }

            setShipmentItems(shipment.shipmentItemList || []);
            setAttachFiles(shipment.attachFileList || []);
            setExistingImages(shipment.imageList || []);
            setExistingNotes(shipment.notes || []);
        }
    }, [shipment]);

    // Check if shipment is locked (shipped)
    const isShipped = !!shipment?.shipmentTimeline?.shipped;

    const handleUpdateShipment = async () => {
        if (!id) return;

        // Validation
        if (!shipperAddressDetail) {
            Alert.alert('Error', 'Please select a shipper address');
            return;
        }
        if (!receiverAddressDetail) {
            Alert.alert('Error', 'Please select a receiver address');
            return;
        }

        // Prepare existing images for submission (keep only id, name, image)
        const keptExistingImages = existingImages.map(img => ({
            id: img.id,
            name: img.name,
            image: img.image
        }));

        // Combine images
        // API expects imageList to contain both old (with id, without file) and new (with file)
        const finalImageList = [
            ...keptExistingImages,
            ...newImages
        ];

        // Prepare notes
        // We include both existing notes (unmodified) and the new note if any
        // If we want to support removing/editing existing notes, we need more logic
        // The requirement says: "display existing note list... each existing note will have remove button"
        // So we submit the modified list of existing notes + new note

        const newNoteObj = noteContent.trim() ? {
            id: Math.floor(Math.random() * 900000 + 100000).toString(),
            user: currentUser?.name || 'unknown',
            content: noteContent.trim(),
            date: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).replace(/ /g, '/').toUpperCase(),
            showLabel: noteShowLabel,
        } : null;

        const allNotes = [...existingNotes];
        if (newNoteObj) {
            allNotes.push(newNoteObj);
        }

        // preserve original agent/sale details
        const agentDetail = shipment?.agentDetail || { agentId: '', name: '', code: '' };
        // Ensure saleDetail matches the expected type with bankAssociate
        const rawSaleDetail = shipment?.saleDetail || { saleId: '', name: '', code: '', bankAssociate: '' };
        const saleDetail = {
            ...rawSaleDetail,
            bankAssociate: (rawSaleDetail as any).bankAssociate || ''
        };

        const formData = {
            shipmentId: id,
            agentDetail,
            saleDetail,
            shipCode,
            customerType,
            packageType,
            incoterm,
            courier,
            currency,
            agentRefNo,
            tracking,
            ...(customerType === 'Cash' && { cashKeeper, cashLocation }),
            ...(courier === 'DHL' && { dhlAccount }),
            shipperAddressDetail,
            receiverAddressDetail,
            receiverId,
            shipperId,
            shipperName,
            contactName,
            imageList: finalImageList as any, // mix of ShipmentImage and NewShipmentImage
            boxes,
            charges,
            shipmentItemList: shipmentItems,
            attachFileList: attachFiles,
            notes: allNotes,
        };

        try {
            await updateShipment(formData).unwrap();
            Toast.show({
                type: 'success',
                text1: 'Shipment Updated',
                text2: 'The shipment details have been updated successfully.',
            });
            router.back();
        } catch (error: any) {
            console.error('Failed to update shipment:', error);
            const errorMessage = error?.data?.message || error?.message || 'Failed to update shipment';
            Alert.alert('Error', errorMessage);
        }
    };

    const handleRemoveExistingImage = (imageId: string) => {
        setExistingImages(prev => prev.filter(img => img.id !== imageId));
    };

    const handleRemoveNote = (noteId: string) => {
        setExistingNotes(prev => prev.filter(n => n.id !== noteId));
    };

    const handleToggleNoteLabel = (noteId: string, value: boolean) => {
        if (!isStaff) return;
        setExistingNotes(prev => prev.map(n =>
            n.id === noteId ? { ...n, showLabel: value } : n
        ));
    };

    const canDeleteNote = (noteUser: string) => {
        if (isAdmin) return true;
        if (currentUser?.name && noteUser === currentUser.name) return true;
        return false;
    };

    if (isShipmentLoading) {
        return (
            <View style={[styles.container, styles.center]}>
                <ActivityIndicator size="large" color="#007AFF" />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.contentContainer}
                keyboardShouldPersistTaps="handled"
            >
                {/* Agent Info (Read Only) */}
                <View style={styles.section}>
                    <Text style={styles.label}>Agent</Text>
                    <View style={styles.agentInfoCard}>
                        <Text style={styles.agentInfoName}>{shipment?.agentDetail?.name || 'Unknown Agent'}</Text>
                        <Text style={styles.agentInfoDetails}>
                            {shipment?.agentDetail?.code || '-'}
                        </Text>
                        <Text style={styles.agentInfoSale}>
                            Sale: {shipment?.saleDetail?.name || '-'}
                        </Text>
                    </View>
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
                    disabled={isShipped}
                />

                {/* Tracking Input */}
                <View style={styles.section}>
                    <Text style={styles.label}>Tracking Number</Text>
                    <TextInput
                        style={styles.textInput}
                        value={tracking}
                        onChangeText={setTracking}
                        placeholder="Enter tracking number"
                        placeholderTextColor={isDark ? '#666' : '#999'}
                    />
                </View>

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
                    disabled={shipCode === 'Domestic' || isShipped}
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
                    agentId={shipment?.agentDetail?.agentId}
                />

                {/* Shipper Name & Contact Name */}
                <ShipmentNameFields
                    agentName={shipment?.agentDetail?.name || ''}
                    shipperAddressName={shipperAddressDetail?.name || ''}
                    bankAssociate={(shipment?.saleDetail as any)?.bankAssociate || ''}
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
                    agentId={shipment?.agentDetail?.agentId}
                    currency={currency}
                />

                {/* Attach Files */}
                <ShipmentAttachFile
                    files={attachFiles}
                    onChange={setAttachFiles}
                />

                {/* Notes Section with Existing Notes */}
                <View style={styles.section}>
                    <Text style={styles.label}>Notes</Text>

                    {/* Existing Notes List */}
                    {existingNotes.length > 0 && (
                        <View style={styles.existingNotesContainer}>
                            {existingNotes.map((note, index) => (
                                <View key={note.id || index} style={styles.existingNoteItem}>
                                    <View style={styles.existingNoteHeader}>
                                        <Text style={styles.existingNoteUser}>{note.user}</Text>
                                        <Text style={styles.existingNoteDate}>{note.date}</Text>
                                    </View>
                                    <Text style={styles.existingNoteContent}>{note.content}</Text>

                                    <View style={styles.existingNoteActions}>
                                        <View style={styles.switchRow}>
                                            <Text style={styles.switchLabel}>Show Label</Text>
                                            <Switch
                                                value={note.showLabel}
                                                onValueChange={(val) => handleToggleNoteLabel(note.id, val)}
                                                disabled={!isStaff}
                                                trackColor={{ false: isDark ? '#3a3a3c' : '#e5e5ea', true: '#34C759' }}
                                                thumbColor="#fff"
                                                style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
                                            />
                                        </View>

                                        {canDeleteNote(note.user) && (
                                            <TouchableOpacity
                                                onPress={() => handleRemoveNote(note.id)}
                                                style={styles.deleteNoteButton}
                                            >
                                                <Text style={styles.deleteNoteText}>Remove</Text>
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                </View>
                            ))}
                        </View>
                    )}

                    {/* New Note Input */}
                    <ShipmentNote
                        content={noteContent}
                        onContentChange={setNoteContent}
                        showLabel={noteShowLabel}
                        onShowLabelChange={setNoteShowLabel}
                    />
                </View>

                {/* Images Input with Existing Images */}
                <View style={styles.attachmentsCard}>
                    <Text style={styles.label}>Images</Text>

                    {/* Existing Images Gallery */}
                    {existingImages.length > 0 && (
                        <View style={[styles.grid, { marginBottom: 12 }]}>
                            {existingImages.map((img) => (
                                <View key={img.id} style={styles.imageContainer}>
                                    <Image source={{ uri: img.image }} style={styles.thumbnail} />
                                    <TouchableOpacity
                                        style={styles.removeButton}
                                        onPress={() => handleRemoveExistingImage(img.id)}
                                    >
                                        <Ionicons name="close-circle" size={20} color="#FF3B30" />
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </View>
                    )}

                    <ImageInput images={newImages} onChange={setNewImages} />
                </View>

            </ScrollView>

            {/* Update Button */}
            <View style={styles.buttonContainer}>
                <TouchableOpacity
                    style={styles.createButton}
                    onPress={handleUpdateShipment}
                    disabled={isUpdating}
                >
                    {isUpdating ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.createButtonText}>Update Shipment</Text>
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
    center: {
        justifyContent: 'center',
        alignItems: 'center',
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
    textInput: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 14,
        fontSize: 16,
        color: isDark ? '#fff' : '#1a1a1a',
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e0e0e0',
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
    existingNotesContainer: {
        gap: 12,
        marginBottom: 12,
    },
    existingNoteItem: {
        backgroundColor: isDark ? '#2c2c2e' : '#fff',
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e1e1e1',
    },
    existingNoteHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    existingNoteUser: {
        fontSize: 12,
        fontWeight: '600',
        color: '#007AFF',
    },
    existingNoteDate: {
        fontSize: 12,
        color: isDark ? '#888' : '#888',
    },
    existingNoteContent: {
        fontSize: 14,
        color: isDark ? '#fff' : '#1a1a1a',
        marginBottom: 8,
    },
    existingNoteActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 4,
        borderTopWidth: 1,
        borderTopColor: isDark ? '#444' : '#eee',
        paddingTop: 8,
    },
    switchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    switchLabel: {
        fontSize: 12,
        color: isDark ? '#bbb' : '#666',
    },
    deleteNoteButton: {
        padding: 6,
    },
    deleteNoteText: {
        fontSize: 12,
        color: '#FF3B30',
        fontWeight: '600',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    imageContainer: {
        width: 100,
        height: 100,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        position: 'relative',
    },
    thumbnail: {
        width: '100%',
        height: '100%',
    },
    removeButton: {
        position: 'absolute',
        top: 4,
        right: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.8)',
        borderRadius: 10,
        zIndex: 1,
    },
});
