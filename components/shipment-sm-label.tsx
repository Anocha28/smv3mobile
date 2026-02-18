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
import QRCode from 'react-native-qrcode-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { captureRef } from 'react-native-view-shot';

const LABEL_WIDTH = 307;
const LABEL_HEIGHT = 380;

interface ShipmentLabelData {
    shipmentId: string;
    contactName?: string;
    agentDetail?: { name: string; code: string; agentId: string };
    saleDetail?: { name: string; code: string; saleId: string };
    receiverAddressDetail?: {
        name: string;
        address: string;
        address2?: string;
        address3?: string;
        city: string;
        district: string;
        stateProvince: string;
        country: string;
        postalcode: string;
        phone?: string;
    };
    courier: string;
    shipmentTimeline?: {
        saved?: { date: string; user: string };
    };
    boxes?: Array<{
        id: string;
        weight: number;
        name: string;
    }>;
    notes?: Array<{
        id: string;
        content: string;
        showLabel: boolean;
    }>;
    charges: Array<{
        name: string;
        amount: number;
    }>;
}

interface ShipmentSmLabelProps {
    visible: boolean;
    onClose: () => void;
    shipment: ShipmentLabelData;
}

// Single label component
function LabelCard({ shipment, box, boxIndex }: {
    shipment: ShipmentLabelData;
    box: { id: string; weight: number; name: string };
    boxIndex: number;
}) {
    const receiver = shipment.receiverAddressDetail;
    const savedDate = shipment.shipmentTimeline?.saved?.date?.substring(0, 10) || '-';
    const visibleNotes = shipment.notes?.filter(n => n.showLabel) || [];

    return (
        <View style={labelStyles.card}>
            {/* Header: Shipment ID + Box ID */}
            <View style={labelStyles.headerSection}>
                <Text style={labelStyles.shipmentIdText}>
                    {shipment.shipmentId} - {box.id}
                </Text>
            </View>

            {/* QR Code + Contact Info */}
            <View style={labelStyles.qrInfoRow}>
                <View style={labelStyles.qrSide}>
                    <QRCode
                        value={(shipment.shipmentId || '') + (box.id || '') || '000000'}
                        size={70}
                    />
                </View>
                <View style={labelStyles.infoSide}>
                    <Text style={labelStyles.infoValueText} numberOfLines={1}>{shipment.contactName || '-'}</Text>
                    <Text style={labelStyles.infoValueText} numberOfLines={1}>{shipment.agentDetail?.name || '-'}</Text>
                    <Text style={labelStyles.infoValueText} numberOfLines={1}>{shipment.saleDetail?.name || '-'}</Text>
                </View>
            </View>

            {/* Receiver Address */}
            <View style={labelStyles.infoSection}>
                {receiver ? (
                    <>
                        <Text style={labelStyles.addressText}>{receiver.name}</Text>
                        <Text style={labelStyles.addressText}>{receiver.address}</Text>
                        {receiver.address2 && <Text style={labelStyles.addressText}>{receiver.address2}</Text>}
                        {receiver.address3 && <Text style={labelStyles.addressText}>{receiver.address3}</Text>}
                        <Text style={labelStyles.addressText}>
                            {[receiver.city, receiver.district, receiver.stateProvince].filter(Boolean).join(', ')}
                        </Text>
                        <Text style={labelStyles.addressText}>{receiver.country}</Text>
                        <Text style={labelStyles.addressText}>{receiver.postalcode}</Text>
                        {receiver.phone && <Text style={labelStyles.addressText}>{receiver.phone}</Text>}
                    </>
                ) : (
                    <Text style={labelStyles.addressText}>-</Text>
                )}
            </View>

            {/* Date / Courier */}
            <View style={labelStyles.rowSection}>
                <Text style={labelStyles.rowText}>{savedDate}</Text>
                <Text style={labelStyles.rowText}>{shipment.courier}</Text>
            </View>

            {/* Box No / Weight */}
            <View style={labelStyles.rowSection}>
                <Text style={labelStyles.rowText}>{boxIndex + 1} of {(shipment.boxes || []).length}</Text>
                <Text style={labelStyles.rowText}>{box.weight} KG</Text>
            </View>

            {/* Notes */}
            {visibleNotes.length > 0 && (
                <View style={labelStyles.notesSection}>
                    {visibleNotes.map(note => (
                        <Text key={note.id} style={labelStyles.noteText}>{note.content}</Text>
                    ))}
                </View>
            )}

            {/* Charges */}
            {shipment.charges.length > 0 && (
                <View style={labelStyles.chargesSection}>
                    <Text style={labelStyles.chargesText}>
                        {shipment.charges.map(ch => ch.name).join(', ')}
                    </Text>
                </View>
            )}
        </View>
    );
}

// Generate HTML for printing
function generatePrintHtml(shipment: ShipmentLabelData): string {
    const boxes = shipment.boxes || [];
    const labelHtmlList = boxes.map((box, index) => {
        const receiver = shipment.receiverAddressDetail;
        const savedDate = shipment.shipmentTimeline?.saved?.date?.substring(0, 10) || '-';
        const visibleNotes = shipment.notes?.filter(n => n.showLabel) || [];
        const barcodeValue = shipment.shipmentId + box.id;

        return `
        <div class="label" style="page-break-after: ${index < boxes.length - 1 ? 'always' : 'auto'};">
            <div class="header-section">
                <div class="shipment-id">${shipment.shipmentId} - ${box.id}</div>
                <div class="qr-code">
                    <img src="https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=${encodeURIComponent(barcodeValue)}" 
                         style="width:80px; height:80px;" 
                         onerror="this.style.display='none'" />
                </div>
            </div>
            <div class="address-section">
                ${receiver ? `
                    <div>${receiver.name}</div>
                    <div>${receiver.address}</div>
                    ${receiver.address2 ? `<div>${receiver.address2}</div>` : ''}
                    ${receiver.address3 ? `<div>${receiver.address3}</div>` : ''}
                    <div>${[receiver.city, receiver.district, receiver.stateProvince].filter(Boolean).join(', ')}</div>
                    <div>${receiver.country}</div>
                    <div>${receiver.postalcode}</div>
                    ${receiver.phone ? `<div>${receiver.phone}</div>` : ''}
                ` : '<div>-</div>'}
            </div>
            <div class="row-section">
                <span>${savedDate}</span>
                <span>${shipment.courier}</span>
            </div>
            <div class="row-section">
                <span>${index + 1} of ${boxes.length}</span>
                <span>${box.weight} KG</span>
            </div>
            ${visibleNotes.length > 0 ? `
                <div class="notes-section">
                    ${visibleNotes.map(n => `<div>${n.content}</div>`).join('')}
                </div>
            ` : ''}
            ${shipment.charges.length > 0 ? `
                <div class="charges-section">
                    ${shipment.charges.map(ch => ch.name).join(', ')}
                </div>
            ` : ''}
        </div>`;
    });

    return `
    <html>
    <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Courier New', monospace; font-size: 14px; }
            .label {
                width: 307px; min-height: 380px; border: 1px solid #000;
                border-radius: 10px; margin: 10px auto; overflow: hidden;
                display: flex; flex-direction: column;
            }
            .header-section {
                padding: 4px 8px; border-bottom: 1px solid #000; text-align: center;
            }
            .shipment-id {
                font-weight: bold; font-size: 1.5rem; line-height: 25px;
                font-family: 'Courier New', monospace;
            }
            .barcode { display: flex; justify-content: center; margin: 2px 0; }
            .info-section {
                padding: 2px 8px; border-bottom: 1px solid #000; line-height: 17px;
            }
            .info-row { display: flex; }
            .info-label { min-width: 80px; }
            .address-section {
                padding: 2px 8px; border-bottom: 1px solid #000; line-height: 17px;
            }
            .row-section {
                padding: 2px 8px; border-bottom: 1px solid #000; line-height: 17px;
                display: flex; justify-content: space-between;
            }
            .notes-section {
                padding: 2px 8px; border-bottom: 1px solid #000;
                font-size: 13px; font-weight: 500; line-height: 15px;
            }
            .charges-section {
                padding: 2px 8px; font-size: 15px; font-weight: 500; line-height: 15px;
                display: flex; flex-wrap: wrap;
            }
        </style>
    </head>
    <body>${labelHtmlList.join('')}</body>
    </html>`;
}

export default function ShipmentSmLabel({ visible, onClose, shipment }: ShipmentSmLabelProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const [actionLoading, setActionLoading] = useState(false);
    const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const labelRefs = useRef<(View | null)[]>([]);
    const screenWidth = Dimensions.get('window').width;
    const scale = Math.min((screenWidth - 48) / LABEL_WIDTH, 1);
    const boxes = shipment.boxes || [];

    const handlePrint = async () => {
        setActionLoading(true);
        try {
            const html = generatePrintHtml(shipment);
            await Print.printAsync({ html });
        } catch (error) {
            Toast.show({ type: 'error', text1: 'Print Failed' });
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

            let savedCount = 0;
            for (let i = 0; i < boxes.length; i++) {
                const ref = labelRefs.current[i];
                if (ref) {
                    const uri = await captureRef(ref, {
                        format: 'png',
                        quality: 1,
                    });
                    await MediaLibrary.saveToLibraryAsync(uri);
                    savedCount++;
                }
            }

            setStatusMessage({ type: 'success', text: `${savedCount} label${savedCount > 1 ? 's' : ''} saved to gallery!` });
            setTimeout(() => setStatusMessage(null), 3000);
        } catch (error) {
            console.error('Save error:', error);
            setStatusMessage({ type: 'error', text: 'Failed to save labels. Please try again.' });
            setTimeout(() => setStatusMessage(null), 3000);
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
                        <Ionicons name="close" size={28} color={isDark ? '#fff' : '#1a1a1a'} />
                    </TouchableOpacity>
                    <Text style={[styles.title, isDark && styles.titleDark]} numberOfLines={1}>
                        SM Label
                    </Text>
                    <View style={{ width: 28 }} />
                </View>

                {/* Labels */}
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {boxes.map((box, index) => (
                        <View
                            key={box.id || `box-${index}`}
                            style={[styles.labelWrapper, { transform: [{ scale }] }]}
                            ref={(ref) => { labelRefs.current[index] = ref; }}
                            collapsable={false}
                        >
                            <LabelCard
                                shipment={shipment}
                                box={box}
                                boxIndex={index}
                            />
                        </View>
                    ))}
                </ScrollView>

                {/* Action Loading */}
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

const labelStyles = StyleSheet.create({
    card: {
        width: LABEL_WIDTH,
        minHeight: LABEL_HEIGHT,
        borderWidth: 1,
        borderColor: '#000',
        borderRadius: 10,
        backgroundColor: '#fff',
        overflow: 'hidden',
    },
    headerSection: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        alignItems: 'center',
    },
    shipmentIdText: {
        fontWeight: 'bold',
        fontSize: 20,
        lineHeight: 25,
        textAlign: 'center',
        fontFamily: 'Courier',
        color: '#000',
    },
    qrInfoRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#000',
    },
    qrSide: {
        width: '30%',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 4,
        borderRightWidth: 1,
        borderRightColor: '#000',
    },
    infoSide: {
        width: '70%',
        justifyContent: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
    },
    infoValueText: {
        fontSize: 13,
        fontWeight: 'bold',
        lineHeight: 18,
        color: '#000',
        fontFamily: 'Courier',
    },
    infoSection: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderBottomWidth: 1,
        borderBottomColor: '#000',
    },
    infoRow: {
        flexDirection: 'row',
        lineHeight: 17,
    },
    infoLabel: {
        minWidth: 80,
        fontSize: 14,
        fontWeight: 'bold',
        color: '#000',
    },
    infoValue: {
        flex: 1,
        fontSize: 14,
        fontWeight: 'bold',
        color: '#000',
    },
    addressText: {
        fontSize: 14,
        fontWeight: 'bold',
        lineHeight: 17,
        color: '#000',
    },
    rowSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderBottomWidth: 1,
        borderBottomColor: '#000',
    },
    rowText: {
        fontSize: 14,
        fontWeight: 'bold',
        lineHeight: 17,
        color: '#000',
    },
    notesSection: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderBottomWidth: 1,
        borderBottomColor: '#000',
    },
    noteText: {
        fontSize: 13,
        fontWeight: 'bold',
        lineHeight: 15,
        color: '#000',
    },
    chargesSection: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    chargesText: {
        fontSize: 15,
        fontWeight: 'bold',
        lineHeight: 15,
        color: '#000',
    },
});

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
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
        padding: 4,
    },
    title: {
        flex: 1,
        fontSize: 17,
        fontWeight: '600',
        color: '#1a1a1a',
        textAlign: 'center',
        marginHorizontal: 12,
    },
    titleDark: {
        color: '#fff',
    },
    scrollContent: {
        alignItems: 'center',
        paddingVertical: 24,
        gap: 24,
    },
    labelWrapper: {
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
        backgroundColor: 'rgba(0,0,0,0.4)',
        zIndex: 20,
    },
    statusBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        paddingHorizontal: 16,
        gap: 6,
    },
    statusSuccess: {
        backgroundColor: '#34C759',
    },
    statusError: {
        backgroundColor: '#FF3B30',
    },
    statusText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    actionBar: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        paddingVertical: 12,
        paddingBottom: 24,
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
        gap: 4,
        paddingHorizontal: 24,
    },
    actionText: {
        fontSize: 12,
        color: '#007AFF',
        fontWeight: '500',
    },
});
