import { Ionicons } from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library';
import * as Print from 'expo-print';
import React, { useRef, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    useColorScheme,
    View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import { AddressDetail, ShipmentDetail } from '../store/api/shipmentApi';

// A4 ratio: 210mm x 297mm ≈ 1:1.414
const REPORT_WIDTH = 595; // points (A4 width at 72dpi)
const REPORT_HEIGHT = 842;

interface ShipmentDomesticLabelProps {
    visible: boolean;
    onClose: () => void;
    shipment: ShipmentDetail;
}

// Domestic Label Page Component
function DomesticLabelPage({ shipment }: { shipment: ShipmentDetail }) {
    const boxes = shipment.boxes || [];
    const shipperAddressDetail = shipment.shipperAddressDetail || ({} as AddressDetail);
    const receiverAddressDetail = shipment.receiverAddressDetail || ({} as AddressDetail);
    const shipmentId = shipment.shipmentId || shipment._id; // Fallback if shipmentId is missing? Usually present.
    const courier = shipment.courier || '';
    const tracking = shipment.tracking || '';

    // Logic for Sender Name/Company based on Courier
    const isDHL = courier === 'DHL';
    const senderName = isDHL ? (shipment.shipperName || '-') : (shipperAddressDetail.name || '-');
    const senderSub = isDHL ? (shipment.contactName || '-') : (shipperAddressDetail.company || '-');

    return (
        <View style={reportStyles.page}>
            {/* Header: Shipment ID and Courier */}
            <View style={reportStyles.headerRow}>
                <Text style={reportStyles.headerTitle}>SHIPPING LABEL {shipmentId}</Text>
                <Text style={reportStyles.headerTitle}>{courier}</Text>
            </View>

            {/* QR Code Section */}
            <View style={reportStyles.qrSection}>
                {tracking ? (
                    <QRCode value={tracking} size={100} />
                ) : null}
            </View>

            {/* From / To Section (Horizontal Layout) */}
            <View style={reportStyles.addressSection}>
                {/* FROM */}
                <View style={[reportStyles.addressCol, { borderRightWidth: 1, borderRightColor: '#000', paddingRight: 10 }]}>
                    <Text style={reportStyles.addressLabel}>FROM</Text>
                    <View style={{ flexDirection: 'row', marginBottom: 4 }}>
                        <Text style={reportStyles.addressText}>{senderName}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', marginBottom: 4 }}>
                        <Text style={reportStyles.addressText}>{senderSub}</Text>
                    </View>

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                        <Text style={reportStyles.addressText}>{shipperAddressDetail.address}, </Text>
                        {shipperAddressDetail.address2 ? <Text style={reportStyles.addressText}>{shipperAddressDetail.address2}, </Text> : null}
                        {shipperAddressDetail.address3 ? <Text style={reportStyles.addressText}>{shipperAddressDetail.address3}, </Text> : null}
                        {shipperAddressDetail.district ? <Text style={reportStyles.addressText}>{shipperAddressDetail.district}, </Text> : null}
                        {shipperAddressDetail.city ? <Text style={reportStyles.addressText}>{shipperAddressDetail.city}, </Text> : null}
                        {shipperAddressDetail.stateProvince ? <Text style={reportStyles.addressText}>{shipperAddressDetail.stateProvince}, </Text> : null}
                        {shipperAddressDetail.country ? <Text style={reportStyles.addressText}>{shipperAddressDetail.country}, </Text> : null}
                        {shipperAddressDetail.postalcode ? <Text style={reportStyles.addressText}>{shipperAddressDetail.postalcode}</Text> : null}
                    </View>

                    <View style={{ flexDirection: 'row', marginTop: 4 }}>
                        {shipperAddressDetail.phone ? <Text style={reportStyles.addressText}>{shipperAddressDetail.phone}</Text> : null}
                        {shipperAddressDetail.email ? <Text style={reportStyles.addressText}>, {shipperAddressDetail.email}</Text> : null}
                    </View>
                </View>

                {/* TO */}
                <View style={[reportStyles.addressCol, { paddingLeft: 10 }]}>
                    <Text style={reportStyles.addressLabel}>TO</Text>
                    <View style={{ flexDirection: 'row', marginBottom: 4 }}>
                        <Text style={reportStyles.addressText}>{receiverAddressDetail.name || '-'} / {receiverAddressDetail.company || '-'}</Text>
                    </View>

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                        <Text style={reportStyles.addressText}>{receiverAddressDetail.address}, </Text>
                        {receiverAddressDetail.address2 ? <Text style={reportStyles.addressText}>{receiverAddressDetail.address2}, </Text> : null}
                        {receiverAddressDetail.address3 ? <Text style={reportStyles.addressText}>{receiverAddressDetail.address3}, </Text> : null}
                        {receiverAddressDetail.district ? <Text style={reportStyles.addressText}>{receiverAddressDetail.district}, </Text> : null}
                        {receiverAddressDetail.city ? <Text style={reportStyles.addressText}>{receiverAddressDetail.city}, </Text> : null}
                        {receiverAddressDetail.stateProvince ? <Text style={reportStyles.addressText}>{receiverAddressDetail.stateProvince}, </Text> : null}
                        {receiverAddressDetail.country ? <Text style={reportStyles.addressText}>{receiverAddressDetail.country}, </Text> : null}
                        {receiverAddressDetail.postalcode ? <Text style={reportStyles.addressText}>{receiverAddressDetail.postalcode}</Text> : null}
                    </View>

                    <View style={{ flexDirection: 'row', marginTop: 4 }}>
                        {receiverAddressDetail.phone ? <Text style={reportStyles.addressText}>{receiverAddressDetail.phone}</Text> : null}
                        {receiverAddressDetail.email ? <Text style={reportStyles.addressText}>, {receiverAddressDetail.email}</Text> : null}
                    </View>
                </View>
            </View>

            {/* Boxes List */}
            <View style={reportStyles.boxesSection}>
                {boxes.map((box, bi) => (
                    <View key={bi} style={reportStyles.boxRow}>
                        <Text style={[reportStyles.boxText, { width: 100 }]}>BOX {bi + 1}</Text>
                        <Text style={[reportStyles.boxText, { width: 100 }]}>{box.id}</Text>
                        <Text style={[reportStyles.boxText, { width: 200 }]}>{box.length}x{box.width}x{box.height} cm</Text>
                        <Text style={[reportStyles.boxText, { width: 100 }]}>{box.weight} kg</Text>
                    </View>
                ))}
            </View>
        </View>
    );
}

export default function ShipmentDomesticLabel({
    visible,
    onClose,
    shipment
}: ShipmentDomesticLabelProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const [actionLoading, setActionLoading] = useState(false);
    const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const reportRef = useRef<View>(null);
    const screenWidth = Dimensions.get('window').width;
    const scale = Math.min((screenWidth - 32) / REPORT_WIDTH, 0.7);

    const handlePrint = async () => {
        setActionLoading(true);
        setStatusMessage(null);
        try {
            const boxes = shipment.boxes || [];
            const shipperAddressDetail = shipment.shipperAddressDetail || ({} as AddressDetail);
            const receiverAddressDetail = shipment.receiverAddressDetail || ({} as AddressDetail);
            const shipmentId = shipment.shipmentId || shipment._id;
            const courier = shipment.courier || '';
            const tracking = shipment.tracking || '';

            // Logic for Sender Name/Company based on Courier
            const isDHL = courier === 'DHL';
            const senderName = isDHL ? (shipment.shipperName || '-') : (shipperAddressDetail.name || '-');
            const senderSub = isDHL ? (shipment.contactName || '-') : (shipperAddressDetail.company || '-');

            // Generate Boxes HTML
            const boxesHtml = boxes.map((box, bi) => `
                <div style="display: flex; font-family: 'Courier New', monospace;">
                    <div style="width: 100px;">BOX ${bi + 1}</div>
                    <div style="width: 100px;">${box.id}</div>
                    <div style="width: 200px;">${box.length}x${box.width}x${box.height} cm</div>
                    <div style="width: 100px;">${box.weight} kg</div>
                </div>
            `).join('');

            // Helper to join address parts
            const joinAddress = (detail: AddressDetail) => {
                const parts = [
                    detail.address,
                    detail.address2,
                    detail.address3,
                    detail.district,
                    detail.city,
                    detail.stateProvince,
                    detail.country,
                    detail.postalcode
                ].filter(Boolean);
                return parts.join(', ');
            };

            const shipperAddressStr = joinAddress(shipperAddressDetail);
            const receiverAddressStr = joinAddress(receiverAddressDetail);


            const html = `
            <html>
            <head>
                <style>
                    @page { size: A4; margin: 12mm; }
                    body { font-family: Arial, sans-serif; font-size: 13px; color: #000; margin: 0; padding: 12px; }
                    .flex { display: flex; }
                    .justify-between { justify-content: space-between; }
                    .border-bottom { border-bottom: 1px solid #000; }
                    .border-end { border-right: 1px solid #000; }
                    .text-2xl { font-size: 24px; }
                    .font-semibold { font-weight: 600; }
                    .my-5 { margin-top: 20px; margin-bottom: 20px; }
                    .mb-5 { margin-bottom: 20px; }
                    .pt-2 { padding-top: 8px; }
                    .pe-3 { padding-right: 12px; }
                    .ps-3 { padding-left: 12px; }
                    .border-y { border-top: 1px solid #000; border-bottom: 1px solid #000; }
                    .justify-end { justify-content: flex-end; }
                    .w-full { width: 100%; }
                </style>
            </head>
            <body>
                <div style="min-height: 10in; background-color: white; padding: 12px;">
                    <div class="flex justify-between border-bottom text-2xl" style="padding-bottom: 8px;">
                        <div>SHIPPING LABEL ${shipmentId}</div>
                        <div>${courier}</div>
                    </div>

                    <div class="flex justify-end my-5" style="min-height: 100px;">
                        ${tracking ? `<img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(tracking)}" style="width:100px; height:100px;" />` : ''}
                    </div>

                    <div class="flex border-y mb-5" style="padding-bottom: 20px;">
                        <div style="flex: 1; padding-top: 8px; padding-right: 12px;" class="border-end">
                            <div class="flex">
                                <span class="font-semibold pe-3">FROM - </span>
                                <span>${senderName} / ${senderSub}</span>
                            </div>
                            <div style="margin-top: 4px;">${shipperAddressStr}</div>
                            <div class="flex" style="margin-top: 4px;">
                                ${shipperAddressDetail.phone ? `<span>${shipperAddressDetail.phone}</span>` : ''}
                                ${shipperAddressDetail.email ? `<span>, ${shipperAddressDetail.email}</span>` : ''}
                            </div>
                        </div>

                        <div style="flex: 1; padding-top: 8px; padding-left: 12px;">
                            <div class="flex">
                                <span class="font-semibold pe-3">TO - </span>
                                <span>${receiverAddressDetail.name || '-'} / ${receiverAddressDetail.company || '-'}</span>
                            </div>
                            <div style="margin-top: 4px;">${receiverAddressStr}</div>
                            <div class="flex" style="margin-top: 4px;">
                                ${receiverAddressDetail.phone ? `<span>${receiverAddressDetail.phone}</span>` : ''}
                                ${receiverAddressDetail.email ? `<span>, ${receiverAddressDetail.email}</span>` : ''}
                            </div>
                        </div>
                    </div>

                    <div class="border-bottom" style="padding-left: 12px; padding-bottom: 20px;">
                        ${boxesHtml}
                    </div>
                </div>
            </body>
            </html>`;

            await Print.printAsync({ html });
        } catch (error) {
            console.error('Print error:', error);
            setStatusMessage({ type: 'error', text: 'Failed to print label.' });
        } finally {
            setActionLoading(false);
        }
    };

    const handleSave = async () => {
        setActionLoading(true);
        setStatusMessage(null);
        try {
            const { status } = await MediaLibrary.requestPermissionsAsync(true);
            if (status !== 'granted') {
                setStatusMessage({ type: 'error', text: 'Permission required to save images.' });
                setActionLoading(false);
                return;
            }

            if (reportRef.current) {
                const uri = await captureRef(reportRef, {
                    format: 'png',
                    quality: 1,
                });
                await MediaLibrary.saveToLibraryAsync(uri);
                setStatusMessage({ type: 'success', text: 'Label saved to gallery!' });
                setTimeout(() => setStatusMessage(null), 3000);
            }
        } catch (error) {
            console.error('Save error:', error);
            setStatusMessage({ type: 'error', text: 'Failed to save label.' });
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="fullScreen"
            onRequestClose={onClose}
        >
            <SafeAreaView style={[styles.container, isDark && styles.containerDark]} edges={['top']}>
                {/* Header */}
                <View style={[styles.header, isDark && styles.headerDark]}>
                    <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                        <Ionicons name="close" size={28} color={isDark ? '#fff' : '#000'} />
                    </TouchableOpacity>
                    <Text style={[styles.title, isDark && styles.titleDark]}>
                        Domestic Label
                    </Text>
                    <View style={styles.closeButton} />
                </View>

                {/* Content */}
                <ScrollView
                    style={styles.scroll}
                    contentContainerStyle={styles.scrollContent}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                >
                    <ScrollView contentContainerStyle={{ alignItems: 'center', paddingVertical: 16 }}>
                        <View style={[styles.reportWrapper, { transform: [{ scale }] }]}>
                            <View ref={reportRef} collapsable={false}>
                                <DomesticLabelPage shipment={shipment} />
                            </View>
                        </View>
                    </ScrollView>
                </ScrollView>

                {/* Loading Overlay */}
                {actionLoading && (
                    <View style={styles.actionLoadingOverlay}>
                        <ActivityIndicator size="large" color="#fff" />
                    </View>
                )}

                {/* Status Message */}
                {statusMessage && (
                    <View style={[styles.statusBar, statusMessage.type === 'success' ? styles.statusSuccess : styles.statusError]}>
                        <Ionicons
                            name={statusMessage.type === 'success' ? 'checkmark-circle' : 'alert-circle'}
                            size={18}
                            color="#fff"
                        />
                        <Text style={styles.statusText}>{statusMessage.text}</Text>
                    </View>
                )}

                {/* Action Bar */}
                <View style={[styles.actionBar, isDark && styles.actionBarDark]}>
                    <TouchableOpacity style={styles.actionButton} onPress={handleSave} disabled={actionLoading}>
                        <Ionicons name="save-outline" size={24} color="#007AFF" />
                        <Text style={styles.actionText}>Save</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionButton} onPress={handlePrint} disabled={actionLoading}>
                        <Ionicons name="print-outline" size={24} color="#007AFF" />
                        <Text style={styles.actionText}>Print</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        </Modal>
    );
}

const reportStyles = StyleSheet.create({
    page: {
        width: REPORT_WIDTH,
        minHeight: REPORT_HEIGHT,
        padding: 24,
        backgroundColor: '#fff',
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        paddingBottom: 4,
        marginBottom: 8,
    },
    headerTitle: {
        fontSize: 24,
        color: '#000',
    },
    qrSection: {
        alignItems: 'flex-end',
        marginVertical: 20,
    },
    addressSection: {
        flexDirection: 'row',
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: '#000',
        paddingVertical: 12,
        marginBottom: 20,
    },
    addressCol: {
        flex: 1,
    },
    addressLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#000',
        textDecorationLine: 'underline',
        marginBottom: 4,
    },
    addressText: {
        fontSize: 14,
        color: '#000',
    },
    boxesSection: {
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        paddingLeft: 12,
        paddingBottom: 20,
    },
    boxRow: {
        flexDirection: 'row',
        marginBottom: 4,
    },
    boxText: {
        fontSize: 13,
        fontFamily: 'Courier',
        color: '#000',
    },
});

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f2f2f7',
    },
    containerDark: {
        backgroundColor: '#000',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
        backgroundColor: '#fff',
    },
    headerDark: {
        backgroundColor: '#1c1c1e',
        borderBottomColor: '#333',
    },
    closeButton: {
        width: 40,
        alignItems: 'center',
    },
    title: {
        fontSize: 17,
        fontWeight: '600',
        color: '#000',
    },
    titleDark: {
        color: '#fff',
    },
    scroll: {
        flex: 1,
    },
    scrollContent: {
        alignItems: 'center',
        paddingVertical: 16,
    },
    reportWrapper: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 4,
    },
    actionLoadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.3)',
        zIndex: 1000,
    },
    statusBar: {
        position: 'absolute',
        bottom: 100,
        left: 20,
        right: 20,
        backgroundColor: '#34C759',
        padding: 12,
        borderRadius: 8,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
        zIndex: 1000,
    },
    statusSuccess: {
        backgroundColor: '#34C759',
    },
    statusError: {
        backgroundColor: '#FF3B30',
    },
    statusText: {
        color: '#fff',
        marginLeft: 8,
        fontSize: 14,
        fontWeight: '600',
    },
    actionBar: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: '#e0e0e0',
        backgroundColor: '#fff',
    },
    actionBarDark: {
        backgroundColor: '#1c1c1e',
        borderTopColor: '#333',
    },
    actionButton: {
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    actionText: {
        fontSize: 12,
        color: '#007AFF',
        marginTop: 4,
    },
});
