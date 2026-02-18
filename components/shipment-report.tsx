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
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import { AddressDetail, ShipmentDetail } from '../store/api/shipmentApi';

// A4 ratio: 210mm x 297mm ≈ 1:1.414
const REPORT_WIDTH = 595; // points (A4 width at 72dpi)
const REPORT_HEIGHT = 842;

interface ShipmentReportProps {
    visible: boolean;
    onClose: () => void;
    shipment: ShipmentDetail;
}

// Single report page component to match logic of "Shipment Report" web UI
function ReportPage({ shipment }: { shipment: ShipmentDetail }) {
    const shipmentItemList = shipment.shipmentItemList || [];
    const boxes = shipment.boxes || [];
    const currency = shipment.currency || 'USD';
    const charges = shipment.charges || [];
    const shipperAddressDetail: Partial<AddressDetail> = shipment.shipperAddressDetail || {};
    const receiverAddressDetail: Partial<AddressDetail> = shipment.receiverAddressDetail || {};
    const contactName = shipment.contactName || '';
    const shipmentId = shipment.shipmentId || shipment._id; // Fallback if shipmentId is missing? Usually present.

    // Calculate Invoice Value
    const invoiceValue = shipmentItemList.reduce((acc, item) => acc + (Number(item.price) * Number(item.qty)), 0);

    return (
        <View style={reportStyles.page}>
            {/* Header: Shipment ID and Date */}
            <View style={reportStyles.headerRow}>
                <Text style={reportStyles.headerTitle}>{shipmentId}</Text>
                <Text style={reportStyles.headerTitle}>{new Date().toISOString().substring(0, 10)}</Text>
            </View>

            {/* Invoice Value & Services */}
            <View style={reportStyles.summarySection}>
                <View style={reportStyles.summaryRow}>
                    <Text style={reportStyles.summaryLabel}>Invoice Value</Text>
                    <Text style={[reportStyles.summaryValue, { flex: 3 }]}>
                        {invoiceValue.toFixed(2)} {currency}
                    </Text>
                </View>

                {/* Services / Charges */}
                <View style={[reportStyles.summaryRow, { alignItems: 'flex-start' }]}>
                    <Text style={reportStyles.summaryLabel}>Services</Text>
                    <View style={{ flex: 3 }}>
                        {charges.length === 0 ? <Text style={reportStyles.summaryValue}>-</Text> : null}
                        {charges.map((ch, ci) => (
                            <View key={ci} style={{ flexDirection: 'row' }}>
                                <Text style={{ width: 30, fontSize: 13, color: '#000' }}>{ci + 1}</Text>
                                <Text style={{ width: 300, fontSize: 13, color: '#000' }}>{ch.name}</Text>
                            </View>
                        ))}
                    </View>
                </View>
            </View>

            {/* Sender / Receiver Section */}
            <View style={reportStyles.addressSection}>
                {/* Sender */}
                <View style={[reportStyles.addressCol, { borderRightWidth: 1, borderRightColor: '#e0e0e0', paddingRight: 10 }]}>
                    <Text style={reportStyles.addressLabel}>Sender</Text>
                    <Text style={reportStyles.addressText}>{contactName}</Text>
                    <Text style={reportStyles.addressText}>{shipperAddressDetail.name || ''}</Text>
                </View>

                {/* Receiver */}
                <View style={[reportStyles.addressCol, { paddingLeft: 10 }]}>
                    <Text style={[reportStyles.addressLabel, { textDecorationLine: 'underline' }]}>Receiver</Text>
                    <Text style={reportStyles.addressText}>{receiverAddressDetail.name || ''}</Text>
                    <Text style={reportStyles.addressText}>{receiverAddressDetail.company || '-'}</Text>
                    <Text style={reportStyles.addressText}>{receiverAddressDetail.address || ''}</Text>
                    {receiverAddressDetail.address2 ? <Text style={reportStyles.addressText}>{receiverAddressDetail.address2}</Text> : null}
                    {receiverAddressDetail.address3 ? <Text style={reportStyles.addressText}>{receiverAddressDetail.address3}</Text> : null}

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                        {[receiverAddressDetail.district, receiverAddressDetail.city].filter(Boolean).map((part, i) => (
                            <Text key={i} style={reportStyles.addressText}>{part}, </Text>
                        ))}
                        <Text style={reportStyles.addressText}>{receiverAddressDetail.stateProvince}</Text>
                    </View>

                    <View style={{ flexDirection: 'row' }}>
                        <Text style={reportStyles.addressText}>{receiverAddressDetail.country}</Text>
                        {receiverAddressDetail.postalcode ? <Text style={reportStyles.addressText}>, {receiverAddressDetail.postalcode}</Text> : null}
                    </View>

                    {receiverAddressDetail.phone ? <Text style={reportStyles.addressText}>{receiverAddressDetail.phone}</Text> : null}
                    {receiverAddressDetail.email ? <Text style={reportStyles.addressText}>{receiverAddressDetail.email}</Text> : null}
                </View>
            </View>

            {/* Boxes List */}
            <View style={reportStyles.boxesSection}>
                {boxes.map((box, bi) => (
                    <View key={bi} style={reportStyles.boxRow}>
                        <Text style={[reportStyles.boxText, { width: 80 }]}>BOX {bi + 1}</Text>
                        <Text style={[reportStyles.boxText, { width: 80 }]}>{box.id}</Text>
                        <Text style={[reportStyles.boxText, { width: 150 }]}>{box.length}x{box.width}x{box.height} cm</Text>
                        <Text style={[reportStyles.boxText, { width: 80 }]}>{box.weight} kg</Text>
                    </View>
                ))}
            </View>

            {/* Items Table */}
            <View style={reportStyles.itemsSection}>
                {/* Header */}
                <View style={[reportStyles.itemRow, { borderBottomWidth: 1, borderColor: '#000' }]}>
                    <Text style={[reportStyles.itemHeader, { width: 40 }]}>NO</Text>
                    <Text style={[reportStyles.itemHeader, { width: 180 }]}>NAME</Text>
                    <Text style={[reportStyles.itemHeader, { width: 60, textAlign: 'right' }]}>QTY</Text>
                    <Text style={[reportStyles.itemHeader, { width: 80, textAlign: 'right' }]}>WEIGHT</Text>
                    <Text style={[reportStyles.itemHeader, { flex: 1, marginLeft: 10 }]}>REMARK</Text>
                </View>

                {/* Rows */}
                {shipmentItemList.map((sitm, sidx) => (
                    <View key={sidx} style={[reportStyles.itemRow, { borderBottomWidth: 1, borderColor: '#e0e0e0' }]}>
                        <Text style={[reportStyles.itemText, { width: 40 }]}>{sidx + 1}</Text>
                        <Text style={[reportStyles.itemText, { width: 180 }]}>
                            {sitm.name} {sitm.mmName}
                        </Text>
                        <Text style={[reportStyles.itemText, { width: 60, textAlign: 'right', fontFamily: 'Courier' }]}>{sitm.qty}</Text>
                        <Text style={[reportStyles.itemText, { width: 80, textAlign: 'right', fontFamily: 'Courier' }]}>{sitm.weight}</Text>
                        <Text style={[reportStyles.itemText, { flex: 1, marginLeft: 10 }]}>{sitm.remark}</Text>
                    </View>
                ))}
            </View>
        </View>
    );
}

export default function ShipmentReport({
    visible,
    onClose,
    shipment
}: ShipmentReportProps) {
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
            const shipmentItemList = shipment.shipmentItemList || [];
            const boxes = shipment.boxes || [];
            const currency = shipment.currency || 'USD';
            const charges = shipment.charges || [];
            const shipperAddressDetail: Partial<AddressDetail> = shipment.shipperAddressDetail || {};
            const receiverAddressDetail: Partial<AddressDetail> = shipment.receiverAddressDetail || {};
            const contactName = shipment.contactName || '';
            const shipmentId = shipment.shipmentId || shipment._id;

            const invoiceValue = shipmentItemList.reduce((acc, item) => acc + (Number(item.price) * Number(item.qty)), 0).toFixed(2);
            const dateStr = new Date().toISOString().substring(0, 10);

            // Generate Charges HTML
            const chargesHtml = charges.map((ch, ci) => `
                <div style="display: flex;">
                    <div style="width: 30px;">${ci + 1}</div>
                    <div style="width: 300px;">${ch.name}</div>
                </div>
            `).join('');

            // Generate Receiver Address HTML parts
            const receiverCity = [receiverAddressDetail.district, receiverAddressDetail.city].filter(Boolean).map(p => `${p}, `).join('');
            const receiverAddress = `
                <div>${receiverAddressDetail.name || ''}</div>
                <div>${receiverAddressDetail.company || '-'}</div>
                <div>${receiverAddressDetail.address || ''}</div>
                ${receiverAddressDetail.address2 ? `<div>${receiverAddressDetail.address2}</div>` : ''}
                ${receiverAddressDetail.address3 ? `<div>${receiverAddressDetail.address3}</div>` : ''}
                <div style="display: flex;">${receiverCity}${receiverAddressDetail.stateProvince || ''}</div>
                <div style="display: flex;">
                    ${receiverAddressDetail.country || ''}${receiverAddressDetail.postalcode ? `, ${receiverAddressDetail.postalcode}` : ''}
                </div>
                ${receiverAddressDetail.phone ? `<div>${receiverAddressDetail.phone}</div>` : ''}
                ${receiverAddressDetail.email ? `<div>${receiverAddressDetail.email}</div>` : ''}
            `;

            // Generate Boxes HTML
            const boxesHtml = boxes.map((box, bi) => `
                <div style="display: flex; font-family: 'Courier New', monospace;">
                    <div style="width: 100px;">BOX ${bi + 1}</div>
                    <div style="width: 100px;">${box.id}</div>
                    <div style="width: 200px;">${box.length}x${box.width}x${box.height} cm</div>
                    <div style="width: 100px;">${box.weight} kg</div>
                </div>
            `).join('');

            // Generate Items HTML
            const itemsHtml = shipmentItemList.map((sitm, sidx) => `
                <div style="display: flex; line-height: 20px; border-bottom: 1px solid #e0e0e0;">
                    <div style="width: 50px;">${sidx + 1}</div>
                    <div style="width: 200px;">${sitm.name} ${sitm.mmName || ''}</div>
                    <div style="width: 100px; text-align: right; font-family: 'Courier New', monospace;">${sitm.qty}</div>
                    <div style="width: 100px; text-align: right; font-family: 'Courier New', monospace;">${sitm.weight}</div>
                    <div style="flex: 1; margin-left: 16px;">${sitm.remark || ''}</div>
                </div>
            `).join('');

            const html = `
            <html>
            <head>
                <style>
                    @page { size: A4; margin: 12mm; }
                    body { font-family: Arial, sans-serif; font-size: 13px; color: #000; margin: 0; padding: 12px; }
                    .flex { display: flex; }
                    .justify-between { justify-content: space-between; }
                    .border-bottom { border-bottom: 1px solid #000; }
                    .text-2xl { font-size: 24px; }
                    .text-lg { font-size: 18px; }
                    .font-bold { font-weight: 700; }
                    .gap-3 { gap: 12px; }
                    .mb-3 { margin-bottom: 12px; }
                    .section { border-bottom: 1px solid #000; padding-bottom: 12px; margin-bottom: 12px; }
                    .underline { text-decoration: underline; }
                    .mono { font-family: 'Courier New', monospace; }
                </style>
            </head>
            <body>
                <div class="flex justify-between border-bottom text-2xl" style="padding-bottom: 8px; margin-bottom: 12px;">
                    <div>${shipmentId}</div>
                    <div>${dateStr}</div>
                </div>

                <div class="section" style="border-color: #333;">
                    <div class="flex gap-3 text-lg mb-3">
                        <div style="width: 120px;">Invoice Value</div>
                        <div class="font-bold">${invoiceValue} ${currency}</div>
                    </div>
                    <div class="flex gap-3 text-lg">
                        <div style="width: 120px;">Services</div>
                        <div class="font-bold">
                            ${chargesHtml}
                        </div>
                    </div>
                </div>

                <div class="flex section">
                    <div style="flex: 1; border-right: 1px solid #e0e0e0; padding-right: 12px;">
                        <div>Sender</div>
                        <div>${contactName}</div>
                        <div>${shipperAddressDetail.name || ''}</div>
                    </div>
                    <div style="flex: 1; padding-left: 12px;">
                        <div class="underline">Receiver</div>
                        ${receiverAddress}
                    </div>
                </div>

                <div class="section" style="padding-left: 12px;">
                    ${boxesHtml}
                </div>

                <div style="margin-top: 20px; line-height: 30px;">
                    <div class="flex font-bold border-bottom">
                        <div style="width: 50px;">NO</div>
                        <div style="width: 200px;">NAME</div>
                        <div style="width: 100px; text-align: right;">QTY</div>
                        <div style="width: 100px; text-align: right;">WEIGHT</div>
                        <div style="flex: 1; margin-left: 16px;">REMARK</div>
                    </div>
                    ${itemsHtml}
                </div>
            </body>
            </html>`;

            await Print.printAsync({ html });
        } catch (error) {
            console.error('Print error:', error);
            setStatusMessage({ type: 'error', text: 'Failed to print report.' });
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
                setStatusMessage({ type: 'success', text: 'Report saved to gallery!' });
                setTimeout(() => setStatusMessage(null), 3000);
            }
        } catch (error) {
            console.error('Save error:', error);
            setStatusMessage({ type: 'error', text: 'Failed to save report.' });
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
                        Shipment Report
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
                                <ReportPage shipment={shipment} />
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
        marginBottom: 12,
        paddingBottom: 4,
    },
    headerTitle: {
        fontSize: 24,
        color: '#000',
    },
    summarySection: {
        borderBottomWidth: 1,
        borderBottomColor: '#333',
        paddingBottom: 12,
        marginBottom: 12,
    },
    summaryRow: {
        flexDirection: 'row',
        marginBottom: 8,
        alignItems: 'center',
    },
    summaryLabel: {
        fontSize: 18,
        color: '#000',
        width: 120, // fixed width for label alignment
    },
    summaryValue: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#000',
    },
    addressSection: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        paddingBottom: 12,
        marginBottom: 12,
    },
    addressCol: {
        flex: 1,
    },
    addressLabel: {
        fontSize: 14,
        color: '#000',
        marginBottom: 4,
    },
    addressText: {
        fontSize: 14,
        color: '#000',
        marginBottom: 2,
    },
    boxesSection: {
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        paddingLeft: 12,
        paddingBottom: 12,
        marginBottom: 20,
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
    itemsSection: {
        marginTop: 10,
    },
    itemRow: {
        flexDirection: 'row',
        paddingVertical: 4,
        alignItems: 'center',
    },
    itemHeader: {
        fontSize: 13,
        fontWeight: '600',
        color: '#000',
    },
    itemText: {
        fontSize: 13,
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
