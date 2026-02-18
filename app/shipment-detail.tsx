import DocumentViewer from '@/components/document-viewer';
import ImageViewer from '@/components/image-viewer';
import ShipmentBill from '@/components/shipment-bill';
import ShipmentDhlInvoice from '@/components/shipment-dhl-invoice';
import ShipmentDomesticLabel from '@/components/shipment-domestic-label';
import ShipmentReport from '@/components/shipment-report';
import ShipmentSmLabel from '@/components/shipment-sm-label';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useRole } from '@/hooks/use-role';
import { getCourierColor, useDeleteShipmentMutation, useGetShipmentDetailQuery } from '@/store/api/apiSlice';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ShipmentDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string; shipmentId: string }>();
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);
    const [deleteShipment, { isLoading: isDeleting }] = useDeleteShipmentMutation();

    const handleDeleteShipment = () => {
        if (!shipment) return;

        Alert.alert(
            'Delete Shipment',
            'Are you sure you want to delete this shipment? This action cannot be undone.',
            [
                {
                    text: 'Cancel',
                    style: 'cancel',
                },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteShipment(shipment._id).unwrap();
                            // Toast.show({
                            //     type: 'success',
                            //     text1: 'Success',
                            //     text2: 'Shipment deleted successfully',
                            // });
                            router.back();
                        } catch (error) {
                            console.error('Failed to delete shipment', error);
                            Alert.alert('Error', 'Failed to delete shipment');
                        }
                    },
                },
            ]
        );
    };

    const { isAdmin, isStaff, isAgent } = useRole();

    const [imageViewerVisible, setImageViewerVisible] = useState(false);
    const [boxesModalVisible, setBoxesModalVisible] = useState(false);
    const [itemsModalVisible, setItemsModalVisible] = useState(false);
    const [dutyModalVisible, setDutyModalVisible] = useState(false);
    const [returnsModalVisible, setReturnsModalVisible] = useState(false);
    const [selectedDocument, setSelectedDocument] = useState<{ name: string; content: string } | null>(null);
    const [smLabelVisible, setSmLabelVisible] = useState(false);
    const [dhlInvoiceVisible, setDhlInvoiceVisible] = useState(false);
    const [packingListVisible, setPackingListVisible] = useState(false);
    const [shipmentReportVisible, setShipmentReportVisible] = useState(false);
    const [shipmentBillVisible, setShipmentBillVisible] = useState(false);
    const [shipmentDomesticLabelVisible, setShipmentDomesticLabelVisible] = useState(false);

    const { data: shipment, isLoading, error } = useGetShipmentDetailQuery(id);

    // Format date helper
    const formatDate = (dateString?: string) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    // Format currency
    const formatAmount = (amount: number, currency?: string) => {
        return `${amount?.toLocaleString() || 0} ${currency || 'THB'}`;
    };

    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>Loading shipment details...</Text>
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.errorContainer}>
                <Text style={styles.errorTitle}>Error Loading Shipment</Text>
                <Text style={styles.errorText}>
                    {(error as any)?.data?.message || 'Something went wrong'}
                </Text>
            </View>
        );
    }

    if (!shipment) {
        return (
            <View style={styles.errorContainer}>
                <Text style={styles.errorTitle}>Shipment Not Found</Text>
            </View>
        );
    }

    // Use the correct field names from API response
    const receiver = shipment.receiverAddressDetail || shipment.receiverDetail;
    const shipper = shipment.shipperAddressDetail;
    const agent = shipment.agentDetail || shipment.agent;
    const sale = shipment.saleDetail || shipment.sale;



    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
            {/* Header Card */}
            <View style={styles.headerCard}>
                <View style={styles.headerTopRow}>
                    <View>
                        <Text style={styles.headerLabel}>Shipment ID</Text>
                        <Text style={styles.shipmentId}>{shipment.shipmentId}</Text>
                    </View>
                    <View style={[styles.courierBadge, { backgroundColor: getCourierColor(shipment.courier).background }]}>
                        <Text style={[styles.courierText, { color: getCourierColor(shipment.courier).text }]}>
                            {shipment.courier}
                        </Text>
                    </View>
                </View>

                <View style={styles.headerDivider} />

                <View>
                    <Text style={styles.headerLabel}>Tracking Number</Text>
                    <View style={styles.trackingRow}>
                        <Text style={styles.trackingNumber} selectable>
                            {shipment.tracking || 'No tracking number'}
                        </Text>
                        {shipment.tracking && (
                            <TouchableOpacity style={styles.copyButton}>
                                <Ionicons name="copy-outline" size={16} color="#007AFF" />
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </View>

            {/* Shipment Info */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Shipment Info</Text>
                <View style={styles.card}>
                    {agent && (
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Agent</Text>
                            <Text style={styles.infoValue}>{agent.name} ({agent.code})</Text>
                        </View>
                    )}
                    {sale && (
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Sale</Text>
                            <Text style={styles.infoValue}>{sale.name} ({sale.code})</Text>
                        </View>
                    )}
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Boxes</Text>
                        <Text style={styles.infoValue}>{shipment.totalBoxQty}</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Box Weight</Text>
                        <Text style={styles.infoValue}>{shipment.weightData.boxTotalWeight} kg</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Item Weight</Text>
                        <Text style={styles.infoValue}>{shipment.weightData.itemTotalWeight} kg</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Incoterm</Text>
                        <Text style={styles.infoValue}>{shipment.incoterm}</Text>
                    </View>
                    {shipment.customerType && (
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Customer Type</Text>
                            <Text style={styles.infoValue}>{shipment.customerType}</Text>
                        </View>
                    )}
                    {shipment.currency && (
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Currency</Text>
                            <Text style={styles.infoValue}>{shipment.currency}</Text>
                        </View>
                    )}
                </View>
            </View>

            {/* Receiver Details */}
            {receiver && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Receiver</Text>
                    <View style={styles.card}>
                        <Text style={styles.receiverName}>{receiver.name}</Text>
                        {receiver.company && (
                            <Text style={styles.receiverCompany}>{receiver.company}</Text>
                        )}
                        <Text style={styles.receiverAddress}>
                            {receiver.address}
                            {receiver.address2 && `\n${receiver.address2}`}
                            {receiver.address3 && `\n${receiver.address3}`}
                        </Text>
                        <Text style={styles.receiverLocation}>
                            {receiver.city}, {receiver.stateProvince} {receiver.postalcode}
                        </Text>
                        <Text style={styles.receiverCountry}>{receiver.country}</Text>
                        <View style={styles.contactRow}>
                            <Text style={styles.contactLabel}>Phone:</Text>
                            <Text style={styles.contactValue}>{receiver.phone}</Text>
                        </View>
                        {receiver.email && (
                            <View style={styles.contactRow}>
                                <Text style={styles.contactLabel}>Email:</Text>
                                <Text style={styles.contactValue}>{receiver.email}</Text>
                            </View>
                        )}
                    </View>
                </View>
            )}

            {/* Shipper Details */}
            {shipper && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Shipper</Text>
                    <View style={styles.card}>
                        <Text style={styles.receiverName}>{shipper.name}</Text>
                        {shipper.company && (
                            <Text style={styles.receiverCompany}>{shipper.company}</Text>
                        )}
                        <Text style={styles.receiverAddress}>
                            {shipper.address}
                            {shipper.address2 && `\n${shipper.address2}`}
                        </Text>
                        <Text style={styles.receiverLocation}>
                            {shipper.city}, {shipper.stateProvince} {shipper.postalcode}
                        </Text>
                        <Text style={styles.receiverCountry}>{shipper.country}</Text>
                    </View>
                </View>
            )}

            {/* Documents */}
            {((shipment.documents && shipment.documents.length > 0) || (shipment.boxes && shipment.boxes.length > 0) || (shipment.shipmentItemList && shipment.shipmentItemList.length > 0)) && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Documents</Text>
                    <View style={styles.card}>
                        {/* SM Label row */}
                        {shipment.boxes && shipment.boxes.length > 0 && (
                            <TouchableOpacity
                                style={styles.documentRow}
                                onPress={() => setSmLabelVisible(true)}
                                activeOpacity={0.7}
                            >
                                <View style={styles.documentLeft}>
                                    <Ionicons name="pricetag-outline" size={22} color="#FF9500" />
                                    <Text style={styles.documentName} numberOfLines={1}>
                                        SM Label ({shipment.boxes.length} Label{shipment.boxes.length > 1 ? 's' : ''})
                                    </Text>
                                </View>
                                <Ionicons name="open-outline" size={18} color="#007AFF" />
                            </TouchableOpacity>
                        )}
                        {/* Restricted Items - Hidden for Agents */}
                        {!isAgent && (
                            <>
                                {/* DHL Invoice row */}
                                {shipment.shipmentItemList && shipment.shipmentItemList.length > 0 && shipment.courier === 'DHL' && (
                                    <TouchableOpacity
                                        style={styles.documentRow}
                                        onPress={() => setDhlInvoiceVisible(true)}
                                        activeOpacity={0.7}
                                    >
                                        <View style={styles.documentLeft}>
                                            <Ionicons name="receipt-outline" size={22} color="#5856D6" />
                                            <Text style={styles.documentName} numberOfLines={1}>
                                                DHL Invoice
                                            </Text>
                                        </View>
                                        <Ionicons name="open-outline" size={18} color="#007AFF" />
                                    </TouchableOpacity>
                                )}
                                {/* Packing List Row */}
                                {shipment.shipmentItemList && shipment.shipmentItemList.length > 0 && shipment.courier !== 'DHL' && (
                                    <TouchableOpacity
                                        style={styles.documentRow}
                                        onPress={() => setPackingListVisible(true)}
                                        activeOpacity={0.7}
                                    >
                                        <View style={styles.documentLeft}>
                                            <Ionicons name="clipboard-sharp" size={22} color="#56bcd6ff" />
                                            <Text style={styles.documentName} numberOfLines={1}>
                                                Packing List
                                            </Text>
                                        </View>
                                        <Ionicons name="open-outline" size={18} color="#007AFF" />
                                    </TouchableOpacity>
                                )}
                            </>
                        )}
                        {/* Shipment Bill Row */}
                        <TouchableOpacity
                            style={styles.documentRow}
                            onPress={() => setShipmentBillVisible(true)}
                            activeOpacity={0.7}
                        >
                            <View style={styles.documentLeft}>
                                <Ionicons name="reader-sharp" size={22} color="#AF52DE" />
                                <Text style={styles.documentName} numberOfLines={1}>
                                    Bill
                                </Text>
                            </View>
                            <Ionicons name="open-outline" size={18} color="#007AFF" />
                        </TouchableOpacity>
                        {/* Shipment Domestic Label Row */}
                        {!isAgent && (
                            <TouchableOpacity
                                style={styles.documentRow}
                                onPress={() => setShipmentDomesticLabelVisible(true)}
                                activeOpacity={0.7}
                            >
                                <View style={styles.documentLeft}>
                                    <Ionicons name="barcode-outline" size={22} color="#bd0e94ff" />
                                    <Text style={styles.documentName} numberOfLines={1}>
                                        Domestic Label
                                    </Text>
                                </View>
                                <Ionicons name="open-outline" size={18} color="#007AFF" />
                            </TouchableOpacity>
                        )}
                        {/* Shipment Report Row */}
                        <TouchableOpacity
                            style={styles.documentRow}
                            onPress={() => setShipmentReportVisible(true)}
                            activeOpacity={0.7}
                        >
                            <View style={styles.documentLeft}>
                                <Ionicons name="document-text-outline" size={22} color="#34C759" />
                                <Text style={styles.documentName} numberOfLines={1}>
                                    Report
                                </Text>
                            </View>
                            <Ionicons name="open-outline" size={18} color="#007AFF" />
                        </TouchableOpacity>
                        {/* Other documents */}
                        {!isAgent && (
                            <>
                                {shipment.documents?.map((doc, index) => (
                                    <TouchableOpacity
                                        key={doc.id || `doc-${index}`}
                                        style={styles.documentRow}
                                        onPress={() => setSelectedDocument(doc)}
                                        activeOpacity={0.7}
                                    >
                                        <View style={styles.documentLeft}>
                                            <Ionicons name="document-text-outline" size={22} color="#FF3B30" />
                                            <Text style={styles.documentName} numberOfLines={1}>{doc.name}</Text>
                                        </View>
                                        <Ionicons name="open-outline" size={18} color="#007AFF" />
                                    </TouchableOpacity>
                                ))}
                            </>
                        )}
                    </View>
                </View>
            )}

            {/* Document Viewer */}
            {selectedDocument && (
                <DocumentViewer
                    visible={!!selectedDocument}
                    onClose={() => setSelectedDocument(null)}
                    url={selectedDocument.content}
                    title={selectedDocument.name}
                />
            )}

            {/* SM Label Modal */}
            {shipment.boxes && shipment.boxes.length > 0 && (
                <ShipmentSmLabel
                    visible={smLabelVisible}
                    onClose={() => setSmLabelVisible(false)}
                    shipment={shipment}
                />
            )}

            {/* DHL Invoice Modal */}
            {shipment.shipmentItemList && shipment.shipmentItemList.length > 0 && shipment.courier === 'DHL' && (
                <ShipmentDhlInvoice
                    visible={dhlInvoiceVisible}
                    onClose={() => setDhlInvoiceVisible(false)}
                    shipment={shipment}
                    isVplus={shipment?.charges.some(x => x.name === 'Fish Product')}
                    isPackingList={false}
                />
            )}

            {/* Packing List Modal */}
            {shipment.shipmentItemList && shipment.shipmentItemList.length > 0 && shipment.courier !== 'DHL' && (
                <ShipmentDhlInvoice
                    visible={packingListVisible}
                    onClose={() => setPackingListVisible(false)}
                    shipment={shipment}
                    isVplus={shipment?.charges.some(x => x.name === 'Fish Product')}
                    isPackingList={true}
                />
            )}

            {/* Shipment Report Modal */}
            <ShipmentReport
                visible={shipmentReportVisible}
                onClose={() => setShipmentReportVisible(false)}
                shipment={shipment}
            />

            {/* Shipment Bill Modal */}
            <ShipmentBill
                visible={shipmentBillVisible}
                onClose={() => setShipmentBillVisible(false)}
                shipment={shipment}
            />

            {/* Shipment Domestic Label Modal */}
            <ShipmentDomesticLabel
                visible={shipmentDomesticLabelVisible}
                onClose={() => setShipmentDomesticLabelVisible(false)}
                shipment={shipment}
            />

            {/* Images Menu */}
            {shipment.imageList && shipment.imageList.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Images</Text>
                    <TouchableOpacity
                        style={styles.card}
                        onPress={() => setImageViewerVisible(true)}
                        activeOpacity={0.7}
                    >
                        <View style={styles.imageMenuRow}>
                            <View style={styles.imageMenuLeft}>
                                <Ionicons name="images-outline" size={24} color="#007AFF" />
                                <Text style={styles.imageMenuText}>
                                    {shipment.imageList.length} {shipment.imageList.length === 1 ? 'Image' : 'Images'}
                                </Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color="#8E8E93" />
                        </View>
                    </TouchableOpacity>
                </View>
            )}

            {/* Image Viewer */}
            {shipment.imageList && shipment.imageList.length > 0 && (
                <ImageViewer
                    images={shipment.imageList}
                    initialIndex={0}
                    visible={imageViewerVisible}
                    onClose={() => setImageViewerVisible(false)}
                />
            )}

            {/* Boxes Menu */}
            {shipment.boxes && shipment.boxes.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Boxes</Text>
                    <TouchableOpacity
                        style={styles.card}
                        onPress={() => setBoxesModalVisible(true)}
                        activeOpacity={0.7}
                    >
                        <View style={styles.imageMenuRow}>
                            <View style={styles.imageMenuLeft}>
                                <Ionicons name="cube-outline" size={24} color="#007AFF" />
                                <Text style={styles.imageMenuText}>
                                    {shipment.boxes.length} {shipment.boxes.length === 1 ? 'Box' : 'Boxes'}
                                </Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color="#8E8E93" />
                        </View>
                    </TouchableOpacity>
                </View>
            )}

            {/* Items Menu */}
            {shipment.shipmentItemList && shipment.shipmentItemList.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Items</Text>
                    <TouchableOpacity
                        style={styles.card}
                        onPress={() => setItemsModalVisible(true)}
                        activeOpacity={0.7}
                    >
                        <View style={styles.imageMenuRow}>
                            <View style={styles.imageMenuLeft}>
                                <Ionicons name="list-outline" size={24} color="#007AFF" />
                                <Text style={styles.imageMenuText}>
                                    {shipment.shipmentItemList.length} {shipment.shipmentItemList.length === 1 ? 'Item' : 'Items'}
                                </Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color="#8E8E93" />
                        </View>
                    </TouchableOpacity>
                </View>
            )}

            {/* Duty & Fees Menu (Admin Only) */}
            {isAdmin && shipment.dutyAndFees && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Duty & Fees</Text>
                    <TouchableOpacity
                        style={styles.card}
                        onPress={() => setDutyModalVisible(true)}
                        activeOpacity={0.7}
                    >
                        <View style={styles.imageMenuRow}>
                            <View style={styles.imageMenuLeft}>
                                <Ionicons name="cash-outline" size={24} color="#34C759" />
                                <Text style={styles.imageMenuText}>
                                    Duty Status: {shipment.dutyAndFees.dutyPaid ? 'Paid' : 'Unpaid'}
                                </Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color="#8E8E93" />
                        </View>
                    </TouchableOpacity>
                </View>
            )}



            {/* Boxes Modal */}
            <Modal
                visible={boxesModalVisible}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setBoxesModalVisible(false)}
            >
                <SafeAreaView style={styles.modalContainer} edges={['top']}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Boxes ({shipment.boxes?.length || 0})</Text>
                        <TouchableOpacity onPress={() => setBoxesModalVisible(false)}>
                            <Ionicons name="close" size={28} color={isDark ? '#fff' : '#1a1a1a'} />
                        </TouchableOpacity>
                    </View>
                    <FlatList
                        data={shipment?.boxes || []}
                        keyExtractor={(item) => item.id}
                        contentContainerStyle={styles.modalListContent}
                        renderItem={({ item: box }: { item: import('@/store/api/shipmentApi').ShipmentBox }) => (
                            <View style={styles.modalCard}>
                                <View style={styles.boxHeader}>
                                    <Text style={styles.boxName}>{box.name}</Text>
                                    <Text style={styles.boxWeight}>{box.weight} kg</Text>
                                </View>
                                <Text style={styles.boxDimensions}>
                                    {box.length} x {box.width} x {box.height} cm
                                </Text>
                                {box.dmWeight && (
                                    <Text style={styles.boxDmWeight}>Volumetric: {box.dmWeight} kg</Text>
                                )}
                            </View>
                        )}
                    />
                </SafeAreaView>
            </Modal>

            {/* Items Modal */}
            <Modal
                visible={itemsModalVisible}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setItemsModalVisible(false)}
            >
                <SafeAreaView style={styles.modalContainer} edges={['top']}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Items ({shipment.shipmentItemList?.length || 0})</Text>
                        <TouchableOpacity onPress={() => setItemsModalVisible(false)}>
                            <Ionicons name="close" size={28} color={isDark ? '#fff' : '#1a1a1a'} />
                        </TouchableOpacity>
                    </View>
                    <FlatList
                        data={shipment.shipmentItemList}
                        keyExtractor={(item) => item._id}
                        contentContainerStyle={styles.modalListContent}
                        renderItem={({ item }: { item: import('@/store/api/shipmentApi').ShipmentItem }) => (
                            <View style={styles.modalCard}>
                                <View style={styles.itemHeader}>
                                    <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
                                    <Text style={styles.itemPrice}>${item.price}</Text>
                                </View>
                                <View style={styles.itemDetails}>
                                    <Text style={styles.itemQty}>Qty: {item.qty}</Text>
                                    <Text style={styles.itemWeight}>{item.weight} kg</Text>
                                </View>
                                {item.brandName && (
                                    <Text style={styles.itemBrand}>{item.brandName}</Text>
                                )}
                                {item.remark && (
                                    <Text style={styles.itemRemark}>{item.remark}</Text>
                                )}
                            </View>
                        )}
                    />
                </SafeAreaView>
            </Modal>

            {/* Returns Modal */}
            <Modal
                visible={returnsModalVisible}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setReturnsModalVisible(false)}
            >
                <SafeAreaView style={styles.modalContainer} edges={['top']}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Return History ({shipment.returnedData?.length || 0})</Text>
                        <TouchableOpacity onPress={() => setReturnsModalVisible(false)}>
                            <Ionicons name="close" size={28} color={isDark ? '#fff' : '#1a1a1a'} />
                        </TouchableOpacity>
                    </View>
                    <FlatList
                        data={shipment.returnedData}
                        keyExtractor={(item, index) => item.tracking || `return-${index}`}
                        contentContainerStyle={styles.modalListContent}
                        renderItem={({ item: returnItem }: { item: any }) => (
                            <View style={[styles.modalCard, styles.returnCard]}>
                                <View style={styles.returnHeader}>
                                    <Ionicons name="arrow-undo" size={20} color="#FF9500" />
                                    <Text style={styles.returnTracking}>{returnItem.tracking}</Text>
                                </View>
                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Shipped</Text>
                                    <Text style={styles.infoValue}>{formatDate(returnItem.shippedDate)}</Text>
                                </View>
                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Returned</Text>
                                    <Text style={styles.infoValue}>{formatDate(returnItem.returnedDate)}</Text>
                                </View>
                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Weight</Text>
                                    <Text style={styles.infoValue}>{returnItem.weight} kg</Text>
                                </View>
                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Amount</Text>
                                    <Text style={styles.infoValue}>{formatAmount(returnItem.amount)}</Text>
                                </View>
                                {returnItem.point && (
                                    <View style={styles.infoRow}>
                                        <Text style={styles.infoLabel}>Point</Text>
                                        <Text style={styles.infoValue}>{returnItem.point}</Text>
                                    </View>
                                )}
                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Reason</Text>
                                    <Text style={styles.infoValue}>{returnItem.reason}</Text>
                                </View>
                                {returnItem.user && (
                                    <Text style={styles.returnBy}>by {returnItem.user}</Text>
                                )}
                            </View>
                        )}
                    />
                </SafeAreaView>
            </Modal>

            {/* Duty & Fees Modal */}
            <Modal
                visible={dutyModalVisible}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setDutyModalVisible(false)}
            >
                <SafeAreaView style={styles.modalContainer} edges={['top']}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Duty & Fees Detail</Text>
                        <TouchableOpacity onPress={() => setDutyModalVisible(false)}>
                            <Ionicons name="close" size={28} color={isDark ? '#fff' : '#1a1a1a'} />
                        </TouchableOpacity>
                    </View>
                    <ScrollView contentContainerStyle={styles.modalScrollContent}>
                        {shipment.dutyAndFees ? (
                            <View style={styles.dutyContainer}>
                                {/* Status Section */}
                                <View style={styles.section}>
                                    <Text style={styles.sectionTitle}>Status</Text>
                                    <View style={styles.card}>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Duty Applied</Text>
                                            <View style={styles.statusRow}>
                                                <Ionicons
                                                    name={shipment.dutyAndFees.dutyApplied ? "checkmark-circle" : "close-circle"}
                                                    size={20}
                                                    color={shipment.dutyAndFees.dutyApplied ? "#34C759" : "#ff3b30"}
                                                />
                                                <Text style={styles.infoValue}>{shipment.dutyAndFees.dutyApplied ? 'Yes' : 'No'}</Text>
                                            </View>
                                        </View>
                                        {shipment.dutyAndFees.dutyAppliedDate && (
                                            <View style={styles.infoRow}>
                                                <Text style={styles.infoLabel}>Applied Date</Text>
                                                <Text style={styles.infoValue}>{formatDate(shipment.dutyAndFees.dutyAppliedDate)}</Text>
                                            </View>
                                        )}

                                        <View style={styles.divider} />

                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Paid by Us</Text>
                                            <View style={styles.statusRow}>
                                                <Ionicons
                                                    name={shipment.dutyAndFees.dutyPaid ? "checkmark-circle" : "close-circle"}
                                                    size={20}
                                                    color={shipment.dutyAndFees.dutyPaid ? "#34C759" : "#ff3b30"}
                                                />
                                                <Text style={styles.infoValue}>{shipment.dutyAndFees.dutyPaid ? 'Yes' : 'No'}</Text>
                                            </View>
                                        </View>
                                        {shipment.dutyAndFees.dutyPaidDate && (
                                            <View style={styles.infoRow}>
                                                <Text style={styles.infoLabel}>Paid Date</Text>
                                                <Text style={styles.infoValue}>{formatDate(shipment.dutyAndFees.dutyPaidDate)}</Text>
                                            </View>
                                        )}
                                        {shipment.dutyAndFees.dutyPaidBy && (
                                            <View style={styles.infoRow}>
                                                <Text style={styles.infoLabel}>Paid By</Text>
                                                <Text style={styles.infoValue}>{shipment.dutyAndFees.dutyPaidBy}</Text>
                                            </View>
                                        )}

                                        <View style={styles.divider} />

                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Customer Paid</Text>
                                            <View style={styles.statusRow}>
                                                <Ionicons
                                                    name={shipment.dutyAndFees.customerPaid ? "checkmark-circle" : "close-circle"}
                                                    size={20}
                                                    color={shipment.dutyAndFees.customerPaid ? "#34C759" : "#ff3b30"}
                                                />
                                                <Text style={styles.infoValue}>{shipment.dutyAndFees.customerPaid ? 'Yes' : 'No'}</Text>
                                            </View>
                                        </View>
                                        {shipment.dutyAndFees.customerPaidDate && (
                                            <View style={styles.infoRow}>
                                                <Text style={styles.infoLabel}>Paid Date</Text>
                                                <Text style={styles.infoValue}>{formatDate(shipment.dutyAndFees.customerPaidDate)}</Text>
                                            </View>
                                        )}
                                        {shipment.dutyAndFees.customerPaidBy && (
                                            <View style={styles.infoRow}>
                                                <Text style={styles.infoLabel}>Paid By</Text>
                                                <Text style={styles.infoValue}>{shipment.dutyAndFees.customerPaidBy}</Text>
                                            </View>
                                        )}
                                    </View>
                                </View>

                                {/* Cost Breakdown (Internal) */}
                                <View style={styles.section}>
                                    <Text style={styles.sectionTitle}>Internal Costs</Text>
                                    <View style={styles.card}>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Duty Amount (USD)</Text>
                                            <Text style={styles.infoValue}>{formatAmount(shipment.dutyAndFees.dutyAmount || 0, 'USD')}</Text>
                                        </View>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Duty Amount (THB)</Text>
                                            <Text style={styles.infoValue}>{formatAmount(shipment.dutyAndFees.dutyAmountThb || 0, 'THB')}</Text>
                                        </View>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Request Amount (THB)</Text>
                                            <Text style={styles.infoValue}>{formatAmount(shipment.dutyAndFees.dutyAmountRequestThb || 0, 'THB')}</Text>
                                        </View>
                                    </View>
                                </View>

                                {/* Shipment Duty Breakdown */}
                                <View style={styles.section}>
                                    <Text style={styles.sectionTitle}>Duty Breakdown</Text>
                                    <View style={styles.card}>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Shipment Duty</Text>
                                            <Text style={styles.infoValue}>{formatAmount(shipment.dutyAndFees.totalShipmentDuty || 0)}</Text>
                                        </View>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Regulatory Charge</Text>
                                            <Text style={styles.infoValue}>{formatAmount(shipment.dutyAndFees.regulatoryCharge || 0)}</Text>
                                        </View>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>DHL Processing</Text>
                                            <Text style={styles.infoValue}>{formatAmount(shipment.dutyAndFees.dhlProcessingFee || 0)}</Text>
                                        </View>
                                        <View style={styles.divider} />
                                        <View style={styles.infoRow}>
                                            <Text style={styles.paymentTotalLabel}>Grand Total</Text>
                                            <Text style={styles.paymentTotalAmount}>{formatAmount(shipment.dutyAndFees.grandTotal || 0, 'USD')}</Text>
                                        </View>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Grand Total (THB)</Text>
                                            <Text style={[styles.paymentTotalAmount, { fontSize: 18 }]}>{formatAmount(shipment.dutyAndFees.grandTotalTHB || 0, 'THB')}</Text>
                                        </View>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Exchange Rate</Text>
                                            <Text style={styles.infoValue}>{shipment.dutyAndFees.exchangeRate}</Text>
                                        </View>
                                    </View>
                                </View>

                                {/* Images */}
                                {shipment.dutyAndFees.imageList && shipment.dutyAndFees.imageList.length > 0 && (
                                    <View style={styles.section}>
                                        <Text style={styles.sectionTitle}>Attachments ({shipment.dutyAndFees.imageList.length})</Text>
                                        <View style={styles.card}>
                                            {shipment.dutyAndFees.imageList.map((img, index) => (
                                                <View key={index} style={styles.infoRow}>
                                                    <Ionicons name="image-outline" size={20} color="#007AFF" />
                                                    <Text style={[styles.infoValue, { flex: 1, marginLeft: 8 }]}>{img.name}</Text>
                                                </View>
                                            ))}
                                        </View>
                                    </View>
                                )}
                            </View>
                        ) : (
                            <View style={styles.errorContainer}>
                                <Text style={styles.errorText}>No Duty & Fees information available</Text>
                            </View>
                        )}
                    </ScrollView>
                </SafeAreaView>
            </Modal>



            {/* DHL Account */}
            {shipment.dhlAccount && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>DHL Account</Text>
                    <View style={styles.card}>
                        {shipment.dhlAccount.payerAccount && (
                            <View style={styles.infoRow}>
                                <Text style={styles.infoLabel}>Payer</Text>
                                <Text style={styles.infoValue}>{shipment.dhlAccount.payerAccount}</Text>
                            </View>
                        )}
                        {shipment.dhlAccount.shipperAccount && (
                            <View style={styles.infoRow}>
                                <Text style={styles.infoLabel}>Shipper</Text>
                                <Text style={styles.infoValue}>{shipment.dhlAccount.shipperAccount}</Text>
                            </View>
                        )}
                    </View>
                </View>
            )}

            {/* Notes */}
            {shipment.notes && shipment.notes.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Notes ({shipment.notes.length})</Text>
                    <View style={styles.card}>
                        {shipment.notes.map((note: any, index: number) => (
                            <View key={note.id || index} style={index > 0 ? styles.noteDivider : undefined}>
                                <View style={styles.noteHeader}>
                                    <Text style={styles.noteUser}>{note.user}</Text>
                                    <Text style={styles.noteDate}>{note.date}</Text>
                                </View>
                                <Text style={styles.noteContent}>{note.content}</Text>
                            </View>
                        ))}
                    </View>
                </View>
            )}

            {/* Returned Data Menu */}
            {shipment.returnedData && shipment.returnedData.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Return History</Text>
                    <TouchableOpacity
                        style={styles.card}
                        onPress={() => setReturnsModalVisible(true)}
                        activeOpacity={0.7}
                    >
                        <View style={styles.imageMenuRow}>
                            <View style={styles.imageMenuLeft}>
                                <Ionicons name="arrow-undo-outline" size={24} color="#FF9500" />
                                <Text style={styles.imageMenuText}>
                                    {shipment.returnedData.length} {shipment.returnedData.length === 1 ? 'Return' : 'Returns'}
                                </Text>
                            </View>
                            <Ionicons name="chevron-forward" size={20} color="#8E8E93" />
                        </View>
                    </TouchableOpacity>
                </View>
            )}

            {/* Financials Section */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Financials</Text>
                <View style={styles.paymentSummaryCard}>
                    {/* Main Total & Status */}
                    <View style={styles.paymentHeader}>
                        <View>
                            <Text style={styles.paymentTotalLabel}>Total Amount</Text>
                            <Text style={styles.paymentTotalAmount}>
                                {formatAmount(shipment.totalAmount)}
                            </Text>
                        </View>
                        <View style={[
                            styles.paymentStatusBadge,
                            {
                                backgroundColor: shipment.payment?.flag === 'ok' ? 'rgba(52, 199, 89, 0.15)' :
                                    shipment.payment?.flag === '' ? 'rgba(142, 142, 147, 0.15)' : 'rgba(255, 59, 48, 0.15)'
                            }
                        ]}>
                            <Text style={[
                                styles.paymentStatusText,
                                {
                                    color: shipment.payment?.flag === 'ok' ? '#34C759' :
                                        shipment.payment?.flag === '' ? '#8E8E93' : '#FF3B30'
                                }
                            ]}>
                                {shipment.payment?.flag === 'ok' ? 'PAID' : shipment.payment?.flag === '' ? 'UNPAID' :
                                    shipment.payment?.flag?.toUpperCase() || 'UNKNOWN'}
                            </Text>
                        </View>
                    </View>

                    {shipment.payment?.amount > 0 && (
                        <View style={styles.paidAmountRow}>
                            <Text style={styles.paidAmountLabel}>Paid Amount</Text>
                            <Text style={styles.paidAmountValue}>
                                {formatAmount(shipment.payment.amount)}
                            </Text>
                        </View>
                    )}

                    <View style={styles.divider} />

                    {/* DHL Billing Data (Admin Only) */}
                    {isAdmin && shipment.dhlBillingData && (
                        <>
                            <View style={styles.sectionHeaderRow}>
                                <Text style={styles.subSectionTitle}>DHL Billing</Text>
                                {shipment.dhlBillingData.isBilled &&
                                    <View style={[styles.badge, { backgroundColor: '#34C759' }]}><Text style={styles.badgeText}>BILLED</Text></View>
                                }
                            </View>

                            {shipment.dhlBillingData.invoiceNo && (
                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Invoice No</Text>
                                    <Text style={styles.infoValue}>{shipment.dhlBillingData.invoiceNo}</Text>
                                </View>
                            )}
                            {shipment.dhlBillingData.weight && (
                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Billed Weight</Text>
                                    <Text style={styles.infoValue}>{shipment.dhlBillingData.weight} kg</Text>
                                </View>
                            )}
                            {shipment.dhlBillingData.totalAmount && (
                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Total Amount</Text>
                                    <Text style={styles.infoValue}>{formatAmount(shipment.dhlBillingData.totalAmount)}</Text>
                                </View>
                            )}
                            {shipment.dhlBillingData.chargesList?.map((charge, idx) => (
                                <View key={`dhl-charge-${idx}`} style={styles.infoRow}>
                                    <Text style={[styles.infoLabel, { paddingLeft: 8, fontSize: 11 }]}>- {charge.name}</Text>
                                    <Text style={[styles.infoValue, { fontSize: 12 }]}>{formatAmount(charge.amount)}</Text>
                                </View>
                            ))}
                            <View style={styles.divider} />
                        </>
                    )}

                    {/* Cost Breakdown */}
                    {shipment.costData && (
                        <>
                            <Text style={styles.subSectionTitle}>Cost Breakdown</Text>
                            {shipment.costData.usedRate && (
                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Rate Used</Text>
                                    <Text style={[styles.infoValue, { fontSize: 12 }]} numberOfLines={2}>
                                        {shipment.costData.usedRate}
                                    </Text>
                                </View>
                            )}
                            <View style={styles.infoRow}>
                                <Text style={styles.infoLabel}>Shipping Cost</Text>
                                <Text style={styles.infoValue}>
                                    {formatAmount(shipment.costData.shippingCost)}
                                </Text>
                            </View>
                            {(shipment.costData.agentDiscount || 0) > 0 && (
                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Agent Discount</Text>
                                    <Text style={[styles.infoValue, { color: '#34C759' }]}>
                                        -{formatAmount(shipment.costData.agentDiscount)}
                                    </Text>
                                </View>
                            )}
                            {(shipment.costData.countryDiscount || 0) > 0 && (
                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Country Discount</Text>
                                    <Text style={[styles.infoValue, { color: '#34C759' }]}>
                                        -{formatAmount(shipment.costData.countryDiscount)}
                                    </Text>
                                </View>
                            )}
                            <View style={styles.divider} />
                        </>
                    )}

                    {/* Additional Charges */}
                    {shipment.charges && shipment.charges.length > 0 && (
                        <>
                            <Text style={styles.subSectionTitle}>Additional Charges</Text>
                            {shipment.charges.map((charge: any, index: number) => (
                                <View key={index} style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>{charge.name}</Text>
                                    <Text style={styles.infoValue}>
                                        {formatAmount(charge.amount)}
                                    </Text>
                                </View>
                            ))}
                            <View style={styles.divider} />
                        </>
                    )}

                    {/* Pending Payments */}
                    {shipment.pendingPayment && shipment.pendingPayment.length > 0 && (
                        <>
                            <Text style={styles.subSectionTitle}>Pending Payments</Text>
                            {shipment.pendingPayment.map((pending: any, index: number) => (
                                <View key={index} style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>{pending.code || `Pending ${index + 1}`}</Text>
                                    <Text style={[styles.infoValue, { color: '#FF9500' }]}>
                                        {formatAmount(pending.amount)}
                                    </Text>
                                </View>
                            ))}
                            <View style={styles.divider} />
                        </>
                    )}

                    {/* Payment History Link/List */}
                    {shipment.payment?.paymentList && shipment.payment.paymentList.length > 0 && (
                        <View>
                            <Text style={styles.subSectionTitle}>Payment History ({shipment.payment.paymentList.length})</Text>
                            {shipment.payment.paymentList.map((payment: any, index: number) => (
                                <TouchableOpacity
                                    key={payment.id}
                                    style={[styles.paymentItem, { paddingHorizontal: 4, paddingVertical: 8, borderBottomWidth: 0 }]}
                                    onPress={() => router.push({
                                        pathname: '/menu/payment-detail',
                                        params: { id: payment.id }
                                    })}
                                    activeOpacity={0.7}
                                >
                                    <View style={styles.paymentItemLeft}>
                                        <View style={styles.paymentCodeRow}>
                                            <Ionicons name="receipt-outline" size={16} color="#007AFF" />
                                            <Text style={styles.paymentCode}>{payment.code}</Text>
                                        </View>
                                        <Text style={styles.paymentDate}>{formatDate(payment.date)}</Text>
                                    </View>
                                    <View style={styles.paymentItemRight}>
                                        <Text style={styles.paymentAmount}>
                                            {formatAmount(payment.amount)}
                                        </Text>
                                        <Ionicons name="chevron-forward" size={16} color="#8E8E93" />
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </View>
            </View>

            {/* Timeline */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Timeline</Text>
                <View style={styles.card}>
                    {shipment.shipmentTimeline.saved && (
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Saved</Text>
                            <Text style={styles.infoValue}>
                                {new Date(shipment.shipmentTimeline.saved.date).toLocaleDateString()} by {shipment.shipmentTimeline.saved.user}
                            </Text>
                        </View>
                    )}
                    {shipment.shipmentTimeline.updated && (
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Updated</Text>
                            <Text style={styles.infoValue}>
                                {new Date(shipment.shipmentTimeline.updated.date).toLocaleDateString()} by {shipment.shipmentTimeline.updated.user}
                            </Text>
                        </View>
                    )}
                    {shipment.shipmentTimeline.shipped && (
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Shipped</Text>
                            <Text style={styles.infoValue}>
                                {new Date(shipment.shipmentTimeline.shipped.date).toLocaleDateString()} by {shipment.shipmentTimeline.shipped.user}
                            </Text>
                        </View>
                    )}
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Scanned</Text>
                        <Text style={shipment.shipmentTimeline.scanned?.date ? styles.infoValue : styles.pendingValue}>
                            {shipment.shipmentTimeline.scanned?.date
                                ? `${new Date(shipment.shipmentTimeline.scanned.date).toLocaleDateString()} by ${shipment.shipmentTimeline.scanned.user}`
                                : 'Pending'}
                        </Text>
                    </View>
                    {shipment.shipmentTimeline.delivered && (
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Delivered</Text>
                            <Text style={styles.infoValue}>
                                {new Date(shipment.shipmentTimeline.delivered.date).toLocaleDateString()} by {shipment.shipmentTimeline.delivered.user}
                            </Text>
                        </View>
                    )}
                </View>
            </View>

            {/* Update Shipment Button - Only for Staff */}
            {isStaff && (
                <View style={styles.actionButtonContainer}>
                    <TouchableOpacity
                        style={styles.updateButton}
                        onPress={() => router.push({
                            pathname: '/menu/update-shipment',
                            params: { id: shipment._id }
                        })}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.updateButtonText}>Update Shipment</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.deleteButton,
                            (shipment.shipmentTimeline?.shipped || isDeleting) && styles.disabledButton
                        ]}
                        onPress={handleDeleteShipment}
                        activeOpacity={0.8}
                        disabled={!!shipment.shipmentTimeline?.shipped || isDeleting}
                    >
                        {isDeleting ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.deleteButtonText}>Delete Shipment</Text>
                        )}
                    </TouchableOpacity>
                </View>
            )}
        </ScrollView>
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#f5f5f5',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: isDark ? '#000' : '#f5f5f5',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
        color: isDark ? '#fff' : '#000',
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
        backgroundColor: isDark ? '#000' : '#f5f5f5',
    },
    errorTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#FF3B30',
        marginBottom: 8,
    },
    errorText: {
        fontSize: 16,
        color: isDark ? '#ccc' : '#666',
        textAlign: 'center',
        marginBottom: 20,
    },
    contentContainer: {
        padding: 16,
        paddingBottom: 40,
    },
    headerCard: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    headerTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    headerLabel: {
        fontSize: 12,
        color: isDark ? '#8E8E93' : '#888',
        marginBottom: 4,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    shipmentId: {
        fontSize: 20,
        fontWeight: 'bold',
        color: isDark ? '#FFFFFF' : '#000000',
    },
    courierBadge: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        backgroundColor: isDark ? '#333' : '#E5E5EA',
    },
    courierText: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#FFF' : '#000',
    },
    headerDivider: {
        height: 1,
        backgroundColor: isDark ? '#333' : '#F2F2F7',
        marginVertical: 12,
    },
    trackingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    trackingNumber: {
        fontSize: 16,
        color: '#007AFF',
        fontWeight: '500',
    },
    copyButton: {
        padding: 8,
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: isDark ? '#fff' : '#000',
        marginBottom: 12,
    },
    subSectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#ddd' : '#333',
        marginBottom: 8,
        marginTop: 8,
    },
    card: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    infoLabel: {
        fontSize: 14,
        color: isDark ? '#888' : '#666',
        flex: 1,
    },
    infoValue: {
        fontSize: 14,
        color: isDark ? '#fff' : '#000',
        fontWeight: '500',
        flex: 1,
        textAlign: 'right',
    },
    pendingValue: {
        fontSize: 14,
        color: '#FF9500', // Orange
        fontWeight: '500',
        flex: 1,
        textAlign: 'right',
        fontStyle: 'italic',
    },
    divider: {
        height: 1,
        backgroundColor: isDark ? '#333' : '#eee',
        marginVertical: 12,
    },
    receiverName: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#000',
        marginBottom: 4,
    },
    receiverCompany: {
        fontSize: 14,
        color: isDark ? '#ccc' : '#666',
        marginBottom: 4,
    },
    receiverAddress: {
        fontSize: 14,
        color: isDark ? '#aaa' : '#444',
        marginBottom: 2,
        lineHeight: 20,
    },
    receiverLocation: {
        fontSize: 14,
        color: isDark ? '#aaa' : '#444',
        marginBottom: 2,
    },
    receiverCountry: {
        fontSize: 14,
        fontWeight: '500',
        color: '#007AFF', // Highlight country
        marginBottom: 8,
    },
    contactRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    contactLabel: {
        fontSize: 14,
        color: isDark ? '#888' : '#666',
        marginRight: 8,
        width: 60,
    },
    contactValue: {
        fontSize: 14,
        color: isDark ? '#fff' : '#333',
        flex: 1,
    },
    documentItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#eee',
    },
    documentInfo: {
        flex: 1,
        marginLeft: 12,
    },
    documentName: {
        fontSize: 16,
        color: isDark ? '#fff' : '#000',
        marginBottom: 2,
    },
    documentDate: {
        fontSize: 12,
        color: isDark ? '#888' : '#666',
    },
    documentRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#F2F2F7',
    },
    documentLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    imageMenuRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#F2F2F7',
    },
    imageMenuLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    imageMenuButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    imageMenuText: { // used?
        fontSize: 16,
        color: isDark ? '#fff' : '#1a1a1a',
        marginLeft: 12,
        fontWeight: '500',
    },
    actionButtonContainer: {
        paddingHorizontal: 1,
        marginBottom: 20,
    },
    updateButton: {
        backgroundColor: '#007AFF',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    updateButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    deleteButton: {
        backgroundColor: '#FF3B30',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 12,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    disabledButton: {
        opacity: 0.5,
    },
    deleteButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    // Modal Styles
    modalContainer: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#f5f5f5',
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#e5e5ea',
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: isDark ? '#fff' : '#000',
    },
    modalListContent: {
        padding: 16,
    },
    modalScrollContent: {
        padding: 16,
    },
    modalCard: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    boxItem: {
        marginBottom: 16,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#eee',
    },
    boxHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    boxName: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#000',
    },
    boxWeight: {
        fontSize: 16,
        fontWeight: '600',
        color: '#007AFF',
    },
    boxDimensions: {
        fontSize: 14,
        color: isDark ? '#aaa' : '#666',
        marginBottom: 4,
    },
    boxDmWeight: {
        fontSize: 14,
        color: isDark ? '#aaa' : '#666',
        fontStyle: 'italic',
    },
    itemHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 8,
    },
    itemName: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#000',
        flex: 1,
        marginRight: 8,
    },
    itemPrice: {
        fontSize: 16,
        fontWeight: '600',
        color: '#34C759',
    },
    itemDetails: {
        marginTop: 4,
    },
    itemQty: {
        fontSize: 14,
        color: isDark ? '#ccc' : '#444',
        marginBottom: 2,
    },
    itemWeight: {
        fontSize: 14,
        color: isDark ? '#ccc' : '#444',
        marginBottom: 2,
    },
    itemBrand: {
        fontSize: 14,
        color: isDark ? '#aaa' : '#666',
        marginBottom: 2,
    },
    itemRemark: {
        fontSize: 14,
        color: isDark ? '#aaa' : '#666',
        fontStyle: 'italic',
        marginTop: 4,
    },
    returnCard: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderLeftWidth: 4,
        borderLeftColor: '#FF3B30',
    },
    returnHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    returnTracking: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#000',
    },
    returnBy: {
        fontSize: 12,
        color: isDark ? '#888' : '#666',
        textAlign: 'right',
        marginTop: 8,
    },
    dutyContainer: {
        flex: 1,
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
        marginLeft: 8,
    },
    badgeText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#fff',
    },
    paymentSummaryCard: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 24,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    paymentHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    paymentStatusBadge: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
    },
    paymentStatusText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
    },
    paymentTotalLabel: {
        fontSize: 14,
        color: isDark ? '#888' : '#666',
        marginBottom: 4,
    },
    paymentTotalAmount: {
        fontSize: 24,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#000',
    },
    paidAmountRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: isDark ? '#333' : '#f0f0f0',
    },
    paidAmountLabel: {
        fontSize: 14,
        color: isDark ? '#888' : '#666',
    },
    paidAmountValue: {
        fontSize: 16,
        fontWeight: '600',
        color: '#34C759',
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    paymentItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#f0f0f0',
    },
    paymentItemLeft: {
        flex: 1,
    },
    paymentCodeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    paymentCode: {
        fontSize: 16,
        fontWeight: '500',
        color: isDark ? '#fff' : '#000',
        marginRight: 8,
    },
    paymentDate: {
        fontSize: 12,
        color: isDark ? '#888' : '#666',
    },
    paymentItemRight: {
        alignItems: 'flex-end',
    },
    paymentAmount: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#000',
        marginBottom: 2,
    },
    noteDivider: {
        height: 1,
        backgroundColor: isDark ? '#333' : '#eee',
        marginVertical: 12,
    },
    noteHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    noteUser: {
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#000',
        fontSize: 14,
    },
    noteDate: {
        color: isDark ? '#888' : '#666',
        fontSize: 12,
    },
    noteContent: {
        fontSize: 14,
        color: isDark ? '#ddd' : '#333',
    },
});



