import { useColorScheme } from '@/hooks/use-color-scheme';
import { getCourierColor, ScannedShipment, useGetScannedShipmentsQuery, useScanShipmentMutation, useVerifyScanOverwriteMutation } from '@/store/api/apiSlice';
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer } from 'expo-audio';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Audio sources for scan status beeps
const successSound = require('@/assets/sounds/beep-success.mp3');
const errorSound = require('@/assets/sounds/beep-error.mp3');
const warningSound = require('@/assets/sounds/beep-warning.mp3');

export default function ScanScreen() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const [permission, requestPermission] = useCameraPermissions();
    const [isCameraOpen, setIsCameraOpen] = useState(false);
    const [scanned, setScanned] = useState(false);
    const [shipmentData, setShipmentData] = useState<any | null>(null); // Using any temporarily to avoid type conflicts with ScanResponse vs ScannedShipment if they differ

    const lastScannedRef = useRef<string | null>(null);

    // Two-step scan: a 12-char SM label (shipmentId + boxId) and a tracking number,
    // in either order. Refs mirror the state so the camera callback never reads a
    // stale closure between rapid scans.
    const [pendingSm, setPendingSm] = useState('');
    const [pendingTracking, setPendingTracking] = useState('');
    const pendingSmRef = useRef('');
    const pendingTrackingRef = useRef('');

    // Admin overwrite — authorises exactly one SM-only scan.
    const [overwriteArmed, setOverwriteArmed] = useState(false);
    const overwriteTokenRef = useRef('');
    const [showOverwriteModal, setShowOverwriteModal] = useState(false);
    const [adminEmail, setAdminEmail] = useState('');
    const [adminPassword, setAdminPassword] = useState('');
    const [verifyScanOverwrite, { isLoading: isVerifying }] = useVerifyScanOverwriteMutation();

    // Analysis Modal State
    const [showAnalysisModal, setShowAnalysisModal] = useState(false);

    // Permission Modal State
    const [showPermissionModal, setShowPermissionModal] = useState(false);

    // Date Selection State
    const [selectedDate, setSelectedDate] = useState(new Date());

    const formattedDateQuery = selectedDate.toISOString().split('T')[0];

    const { data: scannedListResponse, isFetching: isFetchingList, refetch: refetchList } = useGetScannedShipmentsQuery(formattedDateQuery);

    const scannedShipments = scannedListResponse?.foundShipments || [];
    const courierData = scannedListResponse?.courierData || [];

    const [scanShipment, { isLoading: isScanning, error: scanError, reset }] = useScanShipmentMutation();

    // Audio players for scan status sounds
    const successPlayer = useAudioPlayer(successSound);
    const errorPlayer = useAudioPlayer(errorSound);
    const warningPlayer = useAudioPlayer(warningSound);

    // Helper: get status display config
    const getScanStatusConfig = (status: string) => {
        switch (status) {
            case 'Scanned success.':
                return { icon: 'checkmark-circle' as const, color: '#34C759', label: 'Scanned success.' };
            case 'Already scanned.':
                return { icon: 'information-circle' as const, color: '#007AFF', label: 'Already scanned.' };
            case 'Box not found.':
                return { icon: 'close-circle' as const, color: '#FF3B30', label: 'Box not found.' };
            default:
                return { icon: 'checkmark-circle' as const, color: '#34C759', label: status || 'Scanned' };
        }
    };

    // Play sound based on scan status
    const playScanSound = (status: string) => {
        try {
            switch (status) {
                case 'Box not found.':
                    errorPlayer.seekTo(0);
                    errorPlayer.play();
                    break;
                case 'Already scanned.':
                    warningPlayer.seekTo(0);
                    warningPlayer.play();
                    break;
                default:
                    successPlayer.seekTo(0);
                    successPlayer.play();
                    break;
            }
        } catch (err) {
            console.log('Could not play sound:', err);
        }
    };

    // Reset state when navigating back to this screen
    useEffect(() => {
        return () => {
            setScanned(false);
            setShipmentData(null);
            setIsCameraOpen(false);
            lastScannedRef.current = null;
            reset();
        };
    }, []);

    const setSm = (value: string) => {
        pendingSmRef.current = value;
        setPendingSm(value);
    };

    const setTracking = (value: string) => {
        pendingTrackingRef.current = value;
        setPendingTracking(value);
    };

    const clearPending = () => {
        setSm('');
        setTracking('');
    };

    const playErrorSound = () => {
        try {
            errorPlayer.seekTo(0);
            errorPlayer.play();
        } catch (err) {
            console.log('Could not play sound:', err);
        }
    };

    const submitScan = async (barcode: string, tracking: string, overwriteToken: string) => {
        setScanned(true);
        try {
            const result = await scanShipment({ barcode, tracking, overwriteToken }).unwrap();
            setShipmentData(result);

            // Play appropriate sound and haptic based on scan status
            const status = result?.scanStatus || '';
            if (status === 'Box not found.' || status === 'Already scanned.') {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            } else {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }
            playScanSound(status);

            // Refetch the list to show the new scan
            refetchList();
        } catch (err) {
            // Error feedback (a tracking mismatch lands here)
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            playErrorSound();
            console.error('Scan failed:', err);
        } finally {
            // Either way both values are dropped so the next attempt starts clean.
            clearPending();
        }
    };

    // A 12-char value is the SM label (shipmentId + boxId); anything else is a tracking.
    // The backend only enforces the pairing for DHL shipments.
    const handleBarcodeScanned = async ({ data }: { type: string; data: string }) => {
        // Prevent duplicate scans
        if (scanned || data === lastScannedRef.current) return;
        lastScannedRef.current = data;

        const value = String(data || '').trim();
        if (!value) return;

        const isSmLabel = value.length === 12;

        // Admin overwrite: the SM label alone completes the scan (single use).
        if (overwriteTokenRef.current) {
            if (!isSmLabel) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                playErrorSound();
                return;
            }
            const token = overwriteTokenRef.current;
            overwriteTokenRef.current = '';
            setOverwriteArmed(false);
            await submitScan(value, '', token);
            return;
        }

        if (isSmLabel) {
            if (pendingTrackingRef.current) {
                await submitScan(value, pendingTrackingRef.current, '');
                return;
            }
            setSm(value);
        } else {
            if (pendingSmRef.current) {
                await submitScan(pendingSmRef.current, value, '');
                return;
            }
            setTracking(value);
        }

        // First of the pair captured — leave the camera live for the second scan.
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    };

    const handleResetPending = () => {
        clearPending();
        lastScannedRef.current = null;
    };

    const toggleOverwrite = () => {
        if (overwriteArmed || overwriteTokenRef.current) {
            overwriteTokenRef.current = '';
            setOverwriteArmed(false);
            return;
        }
        setShowOverwriteModal(true);
    };

    const handleVerifyOverwrite = async () => {
        try {
            const res = await verifyScanOverwrite({ email: adminEmail, password: adminPassword }).unwrap();
            overwriteTokenRef.current = res.overwriteToken;
            setOverwriteArmed(true);
            setShowOverwriteModal(false);
            setAdminEmail('');
            setAdminPassword('');
            handleResetPending();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch (err: any) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            Alert.alert('Verification failed', err?.data?.message || 'Invalid credentials.');
        }
    };

    const handleNewScan = () => {
        setScanned(false);
        setShipmentData(null);
        lastScannedRef.current = null;
        clearPending();
        reset();
    };

    const handleCloseCamera = () => {
        setIsCameraOpen(false);
        handleNewScan();
    };

    // Date Navigation
    const handlePrevDay = () => {
        const prev = new Date(selectedDate);
        prev.setDate(prev.getDate() - 1);
        setSelectedDate(prev);
    };

    const handleNextDay = () => {
        const next = new Date(selectedDate);
        next.setDate(next.getDate() + 1);
        setSelectedDate(next);
    };


    // Helper: Format Time

    // Helper: Format Time
    const formatTime = (dateString?: string) => {
        if (!dateString) return '';
        return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const getScannedBoxCount = () => {
        if (!shipmentData?.boxes) return { scanned: 0, total: 0 };
        const scannedCount = shipmentData.boxes.filter((box: any) => box.isScanned).length;
        return { scanned: scannedCount, total: shipmentData.boxes.length };
    };

    // Helper: Analyze Shipments
    const analyzeShipments = (shipments: any[]) => {
        const analysis: Record<string, any> = {};

        // First, aggregate the data into an object for easier processing
        for (const shipment of shipments) {
            const shipmentWeight = shipment.boxes.reduce((sum: number, box: any) => sum + box.weight, 0);
            const boxCount = shipment.boxes.length;
            const uniqueChargeNames = new Set(shipment.charges?.map((c: any) => c.name));

            for (const name of uniqueChargeNames) {
                if (!analysis[name as string]) {
                    analysis[name as string] = {
                        shipmentCount: 0,
                        boxCount: 0,
                        totalWeight: 0
                    };
                }

                analysis[name as string].shipmentCount += 1;
                analysis[name as string].boxCount += boxCount;
                analysis[name as string].totalWeight += shipmentWeight;
            }
        }

        // Then, convert the aggregated object into the desired array format
        const resultArray = Object.keys(analysis)?.map(chargeName => {
            return {
                name: chargeName,
                ...analysis[chargeName]
            };
        });

        return resultArray;
    }

    const analysisData = useMemo(() => {
        return analyzeShipments(scannedShipments);
    }, [scannedShipments]);

    // Render List Item
    const renderShipmentItem = ({ item }: { item: ScannedShipment }) => {
        const courierStyle = getCourierColor(item.courier);

        return (
            <View style={styles.listItem}>
                <View style={styles.listItemHeader}>
                    <View style={styles.idContainer}>
                        <Text style={styles.listItemTitle}>{item.shipmentId}</Text>
                        <View style={[styles.courierBadge, { backgroundColor: courierStyle.background }]}>
                            <Text style={[styles.courierText, { color: courierStyle.text }]}>{item.courier}</Text>
                        </View>
                    </View>
                    <Text style={styles.listItemTime}>{formatTime(item.shipmentTimeline?.scanned?.date)}</Text>
                </View>

                <Text style={styles.listItemTracking}>{item.tracking}</Text>

                <View style={styles.boxContainer}>
                    <Text style={styles.boxLabel}>Boxes ({item.totalBoxQty}) - {item.weightData.boxTotalWeight} kg</Text>
                    <View style={styles.boxGrid}>
                        {item.boxes.map((box) => (
                            <View
                                key={box.id}
                                style={[
                                    styles.boxDot,
                                    { backgroundColor: box.isScanned ? '#34C759' : '#E5E5EA' }
                                ]}
                            >
                                <Text style={[
                                    styles.boxDotText,
                                    { color: box.isScanned ? '#fff' : '#8E8E93' }
                                ]}>
                                    {box.id}
                                </Text>
                            </View>
                        ))}
                    </View>
                </View>
            </View>
        );
    };

    // Render Courier Summary Table
    const renderCourierSummary = () => {
        if (!courierData || courierData.length === 0) return null;

        return (
            <View style={styles.summaryCard}>
                <View style={styles.summaryHeaderRow}>
                    <Text style={[styles.summaryHeaderCell, { flex: 1.5, textAlign: 'left' }]}>Courier</Text>
                    <Text style={styles.summaryHeaderCell}>Shp</Text>
                    <Text style={styles.summaryHeaderCell}>Box</Text>
                    <Text style={styles.summaryHeaderCell}>Kg</Text>
                </View>
                {courierData.map((item: any, index: number) => (
                    <View key={index} style={[styles.summaryRow, index === courierData.length - 1 && { borderBottomWidth: 0 }]}>
                        <Text style={[styles.summaryCell, { flex: 1.5, textAlign: 'left', fontWeight: 'bold' }]}>{item.courier}</Text>
                        <Text style={styles.summaryCell}>{item.totalScannedShipments}</Text>
                        <Text style={styles.summaryCell}>{item.totalScannedBoxes}</Text>
                        <Text style={styles.summaryCell}>{item.totalBoxWeight}</Text>
                    </View>
                ))}
            </View>
        );
    };

    // Render Analysis Modal
    const renderAnalysisModal = () => {
        return (
            <Modal
                animationType="slide"
                transparent={true}
                visible={showAnalysisModal}
                onRequestClose={() => setShowAnalysisModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Shipment Analysis</Text>
                            <TouchableOpacity onPress={() => setShowAnalysisModal(false)} style={styles.closeModalButton}>
                                <Ionicons name="close" size={24} color={isDark ? '#fff' : '#000'} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalBody}>
                            <View style={styles.summaryCard}>
                                <View style={styles.summaryHeaderRow}>
                                    <Text style={[styles.summaryHeaderCell, { flex: 2, textAlign: 'left' }]}>Charge Name</Text>
                                    <Text style={styles.summaryHeaderCell}>Shp</Text>
                                    <Text style={styles.summaryHeaderCell}>Box</Text>
                                    <Text style={styles.summaryHeaderCell}>Kg</Text>
                                </View>
                                {analysisData.map((item: any, index: number) => (
                                    <View key={index} style={[styles.summaryRow, index === analysisData.length - 1 && { borderBottomWidth: 0 }]}>
                                        <Text style={[styles.summaryCell, { flex: 2, textAlign: 'left', fontWeight: 'bold' }]}>{item.name}</Text>
                                        <Text style={styles.summaryCell}>{item.shipmentCount}</Text>
                                        <Text style={styles.summaryCell}>{item.boxCount}</Text>
                                        <Text style={styles.summaryCell}>{item.totalWeight.toFixed(2)}</Text>
                                    </View>
                                ))}
                                {analysisData.length === 0 && (
                                    <Text style={[styles.emptyText, { textAlign: 'center', padding: 20 }]}>No data available for analysis</Text>
                                )}
                            </View>
                        </ScrollView>

                        <TouchableOpacity style={styles.modalCloseButtonBottom} onPress={() => setShowAnalysisModal(false)}>
                            <Text style={styles.modalCloseButtonText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        );
    };

    // Render Permission Modal
    const renderPermissionModal = () => {
        return (
            <Modal
                animationType="fade"
                transparent={true}
                visible={showPermissionModal}
                onRequestClose={() => setShowPermissionModal(false)}
            >
                <View style={styles.permissionModalOverlay}>
                    <View style={styles.permissionModalContent}>
                        <View style={styles.permissionIconContainer}>
                            <Ionicons name="camera" size={48} color="#007AFF" />
                        </View>
                        <Text style={styles.permissionTitle}>Camera Access Needed</Text>
                        <Text style={styles.permissionMessage}>
                            Gravity needs access to your camera to scan shipment barcodes and QR codes.
                        </Text>

                        <View style={styles.permissionButtonContainer}>
                            <TouchableOpacity
                                style={styles.permissionCancelButton}
                                onPress={() => setShowPermissionModal(false)}
                            >
                                <Text style={styles.permissionCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.permissionAllowButton}
                                onPress={async () => {
                                    const result = await requestPermission();
                                    if (result.granted) {
                                        setShowPermissionModal(false);
                                        setIsCameraOpen(true);
                                    }
                                }}
                            >
                                <Text style={styles.permissionAllowText}>Allow Access</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        );
    };

    const renderOverwriteModal = () => {
        const closeModal = () => {
            setShowOverwriteModal(false);
            setAdminEmail('');
            setAdminPassword('');
        };

        return (
            <Modal
                animationType="fade"
                transparent={true}
                visible={showOverwriteModal}
                onRequestClose={closeModal}
            >
                <View style={styles.permissionModalOverlay}>
                    <View style={styles.permissionModalContent}>
                        <View style={styles.permissionIconContainer}>
                            <Ionicons name="lock-open" size={48} color="#FF9500" />
                        </View>
                        <Text style={styles.permissionTitle}>Admin Overwrite</Text>
                        <Text style={styles.permissionMessage}>
                            Verifying an admin allows one scan to complete with the SM label only,
                            skipping the tracking check.
                        </Text>

                        <TextInput
                            style={styles.overwriteInput}
                            placeholder="Admin email"
                            placeholderTextColor={isDark ? '#666' : '#999'}
                            value={adminEmail}
                            onChangeText={setAdminEmail}
                            autoCapitalize="none"
                            keyboardType="email-address"
                        />
                        <TextInput
                            style={styles.overwriteInput}
                            placeholder="Password"
                            placeholderTextColor={isDark ? '#666' : '#999'}
                            value={adminPassword}
                            onChangeText={setAdminPassword}
                            autoCapitalize="none"
                            secureTextEntry
                        />

                        <View style={styles.permissionButtonContainer}>
                            <TouchableOpacity style={styles.permissionCancelButton} onPress={closeModal}>
                                <Text style={styles.permissionCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[
                                    styles.permissionAllowButton,
                                    (!adminEmail || !adminPassword || isVerifying) && styles.overwriteButtonDisabled,
                                ]}
                                disabled={!adminEmail || !adminPassword || isVerifying}
                                onPress={handleVerifyOverwrite}
                            >
                                {isVerifying
                                    ? <ActivityIndicator size="small" color="#fff" />
                                    : <Text style={styles.permissionAllowText}>Verify</Text>
                                }
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        );
    };

    // Render Dashboard (List View)
    const renderDashboard = () => (
        <SafeAreaView style={styles.dashboardContainer}>


            {/* Date Selector */}
            <View style={styles.dateSelector}>
                <TouchableOpacity onPress={handlePrevDay} style={styles.dateNavButton}>
                    <Ionicons name="chevron-back" size={24} color="#007AFF" />
                </TouchableOpacity>
                <View style={styles.dateDisplay}>
                    <Ionicons name="calendar-outline" size={18} color="#666" style={{ marginRight: 8 }} />
                    <Text style={styles.dateText}>
                        {selectedDate.toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                    </Text>
                </View>
                <TouchableOpacity onPress={handleNextDay} style={styles.dateNavButton}>
                    <Ionicons name="chevron-forward" size={24} color="#007AFF" />
                </TouchableOpacity>
            </View>

            <View style={styles.contentContainer}>
                {renderCourierSummary()}

                {isFetchingList && (
                    <View style={styles.loadingList}>
                        <ActivityIndicator size="small" color="#007AFF" />
                    </View>
                )}

                <FlatList
                    data={scannedShipments}
                    keyExtractor={(item) => item.shipmentId}
                    contentContainerStyle={styles.listContent}
                    renderItem={renderShipmentItem}
                    refreshControl={
                        <RefreshControl refreshing={isFetchingList} onRefresh={refetchList} />
                    }
                    ListEmptyComponent={
                        !isFetchingList ? (
                            <View style={styles.emptyContainer}>
                                <Ionicons name="cube-outline" size={48} color="#ccc" />
                                <Text style={styles.emptyText}>No shipments scanned on this date</Text>
                            </View>
                        ) : null
                    }
                />
            </View>

            {/* Analysis Floating Action Button */}
            <TouchableOpacity
                style={[styles.fab, { bottom: 90, backgroundColor: '#5856D6' }]}
                onPress={() => setShowAnalysisModal(true)}
                activeOpacity={0.8}
            >
                <Ionicons name="stats-chart" size={24} color="#fff" />
            </TouchableOpacity>

            {/* Floating Action Button */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => {
                    if (permission?.granted) {
                        setIsCameraOpen(true);
                    } else {
                        setShowPermissionModal(true);
                    }
                }}
                activeOpacity={0.8}
            >
                <Ionicons name="scan" size={28} color="#fff" />
            </TouchableOpacity>

            {renderAnalysisModal()}
            {renderPermissionModal()}
        </SafeAreaView>
    );



    // Camera View (Modal or Conditional Render)
    if (isCameraOpen) {
        return (
            <View style={styles.container}>
                {/* Result View Overlay */}
                {shipmentData ? (
                    <SafeAreaView style={styles.resultContainer}>
                        <View style={styles.resultHeader}>
                            <TouchableOpacity onPress={handleCloseCamera} style={styles.closeButton}>
                                <Ionicons name="close" size={28} color="#000" />
                            </TouchableOpacity>
                            <Text style={styles.resultHeaderTitle}>Scan Result</Text>
                            <View style={{ width: 28 }} />
                        </View>

                        <ScrollView style={styles.resultScroll} contentContainerStyle={styles.resultContent}>
                            {/* Status Header */}
                            {(() => {
                                const statusConfig = getScanStatusConfig(shipmentData.scanStatus || '');
                                return (
                                    <View style={styles.successHeader}>
                                        <Ionicons name={statusConfig.icon} size={48} color={statusConfig.color} />
                                        <Text style={[styles.successTitle, { color: statusConfig.color }]}>
                                            {statusConfig.label}
                                        </Text>
                                    </View>
                                );
                            })()}

                            {/* Shipment Info Card */}
                            <View style={styles.infoCard}>
                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Shipment ID</Text>
                                    <Text style={styles.infoValue}>{shipmentData.shipmentId}</Text>
                                </View>
                                <View style={styles.divider} />
                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Tracking</Text>
                                    <Text style={styles.infoValue}>{shipmentData.tracking}</Text>
                                </View>
                                <View style={styles.divider} />
                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Receiver</Text>
                                    <Text style={styles.infoValue} numberOfLines={2}>
                                        {shipmentData.receiverDetail?.name || 'N/A'}
                                    </Text>
                                </View>
                                <View style={styles.divider} />
                                <View style={styles.infoRow}>
                                    <Text style={styles.infoLabel}>Courier</Text>
                                    <View style={[styles.courierBadge, { backgroundColor: getCourierColor(shipmentData.courier).background }]}>
                                        <Text style={[styles.courierText, { color: getCourierColor(shipmentData.courier).text }]}>{shipmentData.courier}</Text>
                                    </View>
                                </View>
                            </View>

                            {/* Box Status */}
                            <View style={styles.sectionHeader}>
                                <Text style={styles.sectionTitle}>Boxes</Text>
                                <Text style={styles.boxCounter}>
                                    {getScannedBoxCount().scanned}/{getScannedBoxCount().total} scanned
                                </Text>
                            </View>

                            <View style={styles.boxResultGrid}>
                                {shipmentData.boxes?.map((box: any) => (
                                    <View
                                        key={box.id}
                                        style={[styles.boxCard, box.isScanned && styles.boxCardScanned]}
                                    >
                                        <View style={styles.boxHeader}>
                                            <Ionicons
                                                name={box.isScanned ? "checkmark-circle" : "ellipse-outline"}
                                                size={20}
                                                color={box.isScanned ? "#34C759" : "#999"}
                                            />
                                            <Text style={styles.boxName}>{box.name}</Text>
                                        </View>
                                        <Text style={styles.boxId}>{box.id}</Text>
                                        <Text style={styles.boxWeight}>{box.weight} kg</Text>
                                        <Text style={styles.boxDimensions}>
                                            {box.length}×{box.width}×{box.height} cm
                                        </Text>
                                    </View>
                                ))}
                            </View>

                            {/* Weight Info */}
                            <View style={styles.weightCard}>
                                <Text style={styles.weightTitle}>Weight Summary</Text>
                                <View style={styles.weightRow}>
                                    <Text style={styles.weightLabel}>Box Total</Text>
                                    <Text style={styles.weightValue}>
                                        {shipmentData.weightData?.boxTotalWeight || 0} kg
                                    </Text>
                                </View>
                                <View style={styles.weightRow}>
                                    <Text style={styles.weightLabel}>Item Total</Text>
                                    <Text style={styles.weightValue}>
                                        {shipmentData.weightData?.itemTotalWeight || 0} kg
                                    </Text>
                                </View>
                            </View>
                        </ScrollView>

                        {/* New Scan Button */}
                        <View style={styles.bottomBar}>
                            <TouchableOpacity style={styles.newScanButton} onPress={handleNewScan}>
                                <Ionicons name="scan" size={20} color="#fff" />
                                <Text style={styles.newScanButtonText}>New Scan</Text>
                            </TouchableOpacity>
                        </View>
                    </SafeAreaView>
                ) : (
                    <>
                        <CameraView
                            style={styles.camera}
                            facing="back"
                            barcodeScannerSettings={{
                                barcodeTypes: ['qr', 'ean13', 'ean8', 'code128', 'code39', 'upc_a', 'upc_e'],
                            }}
                            onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
                        />

                        {/* Scan overlay */}
                        <View style={[styles.overlay, StyleSheet.absoluteFillObject]}>
                            <View style={styles.cameraHeader}>
                                <TouchableOpacity onPress={handleCloseCamera} style={styles.closeCameraButton}>
                                    <Ionicons name="close" size={28} color="#fff" />
                                </TouchableOpacity>
                            </View>

                            <View style={styles.scanAreaContainer}>
                                <View style={styles.scanArea}>
                                    <View style={[styles.corner, styles.topLeft]} />
                                    <View style={[styles.corner, styles.topRight]} />
                                    <View style={[styles.corner, styles.bottomLeft]} />
                                    <View style={[styles.corner, styles.bottomRight]} />
                                </View>
                                <Text style={styles.instructions}>
                                    {pendingSm
                                        ? 'Now scan the TRACKING label'
                                        : pendingTracking
                                            ? 'Now scan the SM label'
                                            : 'Scan the SM label or tracking'}
                                </Text>

                                {(pendingSm || pendingTracking) ? (
                                    <View style={styles.pendingContainer}>
                                        {pendingSm ? (
                                            <View style={[styles.pendingChip, { borderColor: '#34C759' }]}>
                                                <Text style={styles.pendingChipLabel}>SM</Text>
                                                <Text style={styles.pendingChipValue}>
                                                    {pendingSm.slice(0, 6)} · {pendingSm.slice(6, 12)}
                                                </Text>
                                            </View>
                                        ) : null}
                                        {pendingTracking ? (
                                            <View style={[styles.pendingChip, { borderColor: '#AF52DE' }]}>
                                                <Text style={styles.pendingChipLabel}>TRACKING</Text>
                                                <Text style={styles.pendingChipValue}>{pendingTracking}</Text>
                                            </View>
                                        ) : null}
                                        <TouchableOpacity onPress={handleResetPending}>
                                            <Text style={styles.pendingReset}>reset</Text>
                                        </TouchableOpacity>
                                    </View>
                                ) : null}

                                <TouchableOpacity
                                    style={[styles.overwritePill, overwriteArmed && styles.overwritePillArmed]}
                                    onPress={toggleOverwrite}
                                    activeOpacity={0.8}
                                >
                                    <Ionicons
                                        name={overwriteArmed ? 'lock-open' : 'lock-closed'}
                                        size={14}
                                        color={overwriteArmed ? '#000' : '#fff'}
                                    />
                                    <Text style={[styles.overwriteText, overwriteArmed && styles.overwriteTextArmed]}>
                                        {overwriteArmed ? 'Overwrite armed · next SM scan' : 'Admin overwrite'}
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            {isScanning && (
                                <View style={styles.loadingOverlay}>
                                    <ActivityIndicator size="large" color="#007AFF" />
                                    <Text style={styles.loadingText}>Processing scan...</Text>
                                </View>
                            )}

                            {scanError && (
                                <View style={styles.errorOverlay}>
                                    <Ionicons name="alert-circle" size={48} color="#FF3B30" />
                                    <Text style={styles.errorText}>
                                        {'data' in scanError ? (scanError.data as { message?: string })?.message || 'Scan failed' : 'Scan failed'}
                                    </Text>
                                    <TouchableOpacity style={styles.retryButton} onPress={handleNewScan}>
                                        <Text style={styles.retryButtonText}>Try Again</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>

                        {renderOverwriteModal()}
                    </>
                )}
            </View>
        );
    }

    return renderDashboard();
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#000',
    },
    // Two-step scan overlay
    pendingContainer: {
        marginTop: 16,
        alignItems: 'center',
        gap: 8,
    },
    pendingChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        borderWidth: 1,
        borderRadius: 8,
        paddingVertical: 6,
        paddingHorizontal: 12,
        backgroundColor: 'rgba(0,0,0,0.55)',
    },
    pendingChipLabel: {
        color: '#bbb',
        fontSize: 11,
        fontWeight: '700',
    },
    pendingChipValue: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    pendingReset: {
        color: '#ccc',
        fontSize: 13,
        textDecorationLine: 'underline',
        marginTop: 2,
    },
    overwritePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        alignSelf: 'center',
        marginTop: 20,
        borderRadius: 20,
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.4)',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    overwritePillArmed: {
        backgroundColor: '#FF9500',
        borderColor: '#FF9500',
    },
    overwriteText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '600',
    },
    overwriteTextArmed: {
        color: '#000',
    },
    overwriteInput: {
        width: '100%',
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e0e0e0',
        borderRadius: 12,
        padding: 14,
        fontSize: 16,
        color: isDark ? '#fff' : '#000',
        marginBottom: 10,
    },
    overwriteButtonDisabled: {
        opacity: 0.5,
    },
    // Dashboard Styles
    dashboardContainer: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#f5f5f5',
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#000',
    },
    dateSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#38383a' : '#e5e5ea',
    },
    dateNavButton: {
        padding: 8,
    },
    dateDisplay: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dateText: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    // Summary Table Styles
    summaryCard: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 12,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: isDark ? 0.3 : 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    summaryHeaderRow: {
        flexDirection: 'row',
        paddingBottom: 8,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#38383a' : '#f0f0f0',
        marginBottom: 8,
    },
    summaryHeaderCell: {
        flex: 1,
        fontSize: 12,
        fontWeight: '600',
        color: isDark ? '#999' : '#8e8e93',
        textAlign: 'right',
    },
    summaryRow: {
        flexDirection: 'row',
        paddingVertical: 6,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#2c2c2e' : '#f9f9f9',
    },
    summaryCell: {
        flex: 1,
        fontSize: 14,
        fontWeight: '500',
        color: isDark ? '#fff' : '#1a1a1a',
        textAlign: 'right',
    },
    contentContainer: {
        flex: 1,
        paddingLeft: 10,
        paddingRight: 10,
        paddingTop: 10,
    },
    listContent: {
        paddingBottom: 100, // Space for FAB
    },
    loadingList: {
        paddingVertical: 20,
        alignItems: 'center',
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#000',
    },
    sectionSubtitle: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
    },
    boxCounter: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
        fontWeight: '500',
    },
    listItem: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: isDark ? 0.3 : 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    listItemHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    idContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    listItemTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: isDark ? '#fff' : '#000',
    },
    courierBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    courierText: {
        fontSize: 12,
        fontWeight: '700',
    },
    listItemTime: {
        fontSize: 16,
        color: isDark ? '#999' : '#8e8e93',
    },
    listItemTracking: {
        fontSize: 15,
        color: isDark ? '#999' : '#666',
        fontFamily: 'monospace',
        marginBottom: 12,
    },
    boxContainer: {
        borderTopWidth: 1,
        borderTopColor: isDark ? '#38383a' : '#f0f0f0',
        paddingTop: 12,
    },
    boxLabel: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
        marginBottom: 8,
    },
    boxGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    boxDot: {
        borderRadius: 4,
        paddingHorizontal: 6,
        paddingVertical: 2,
        minWidth: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    boxDotText: {
        fontSize: 16,
        fontWeight: '600',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        marginTop: 16,
        fontSize: 16,
        color: isDark ? '#666' : '#8e8e93',
    },
    fab: {
        position: 'absolute',
        bottom: 24,
        right: 24,
        backgroundColor: '#007AFF',
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },

    // Camera Styles
    camera: {
        flex: 1,
        width: '100%',
    },
    overlay: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    cameraHeader: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        padding: 16,
        zIndex: 10,
    },
    closeCameraButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    scanAreaContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scanArea: {
        width: 280,
        height: 280,
        borderWidth: 0,
        position: 'relative',
    },
    corner: {
        position: 'absolute',
        width: 40,
        height: 40,
        borderColor: '#fff',
    },
    topLeft: {
        top: 0,
        left: 0,
        borderTopWidth: 4,
        borderLeftWidth: 4,
        borderTopLeftRadius: 12,
    },
    topRight: {
        top: 0,
        right: 0,
        borderTopWidth: 4,
        borderRightWidth: 4,
        borderTopRightRadius: 12,
    },
    bottomLeft: {
        bottom: 0,
        left: 0,
        borderBottomWidth: 4,
        borderLeftWidth: 4,
        borderBottomLeftRadius: 12,
    },
    bottomRight: {
        bottom: 0,
        right: 0,
        borderBottomWidth: 4,
        borderRightWidth: 4,
        borderBottomRightRadius: 12,
    },
    instructions: {
        color: '#fff',
        fontSize: 16,
        textAlign: 'center',
        marginTop: 40,
        paddingHorizontal: 40,
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 4,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 12,
    },
    message: {
        fontSize: 16,
        color: '#ccc',
        textAlign: 'center',
        paddingHorizontal: 40,
        marginBottom: 24,
    },
    button: {
        backgroundColor: '#007AFF',
        paddingHorizontal: 32,
        paddingVertical: 14,
        borderRadius: 12,
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    // Loading State
    loadingOverlay: {
        position: 'absolute',
        top: 0, bottom: 0, left: 0, right: 0,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
        color: '#fff',
    },
    // Error State
    errorOverlay: {
        position: 'absolute',
        top: 0, bottom: 0, left: 0, right: 0,
        backgroundColor: 'rgba(0,0,0,0.85)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 32,
    },
    errorText: {
        fontSize: 18,
        color: '#fff',
        textAlign: 'center',
        marginTop: 16,
        marginBottom: 32,
    },
    retryButton: {
        backgroundColor: '#fff',
        paddingHorizontal: 32,
        paddingVertical: 14,
        borderRadius: 12,
    },
    retryButtonText: {
        color: '#000',
        fontSize: 16,
        fontWeight: '600',
    },
    // Result View
    resultContainer: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#f8f9fa',
    },
    resultHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#38383a' : '#e5e5ea',
    },
    resultHeaderTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: isDark ? '#fff' : '#000',
    },
    closeButton: {
        padding: 4,
    },
    resultScroll: {
        flex: 1,
    },
    resultContent: {
        padding: 20,
        paddingBottom: 120,
    },
    successHeader: {
        alignItems: 'center',
        marginBottom: 24,
    },
    successTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#34C759',
        marginTop: 8,
    },
    // Info Card
    infoCard: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: isDark ? 0.3 : 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
    },
    infoLabel: {
        fontSize: 18,
        color: isDark ? '#999' : '#666',
    },
    infoValue: {
        fontSize: 24,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
        textAlign: 'right',
        flex: 1,
        marginLeft: 16,
    },
    divider: {
        height: 1,
        backgroundColor: isDark ? '#38383a' : '#f0f0f0',
    },
    // Section Header (Result View)
    boxResultGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 20,
    },
    boxCard: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 12,
        width: '47%',
        borderWidth: 2,
        borderColor: isDark ? '#38383a' : '#E5E5EA',
    },
    boxCardScanned: {
        borderColor: '#34C759',
        backgroundColor: isDark ? 'rgba(52, 199, 89, 0.1)' : '#F0FFF4',
    },
    boxHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 8,
    },
    boxName: {
        fontSize: 18,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    boxId: {
        fontSize: 16,
        color: isDark ? '#999' : '#666',
        marginBottom: 4,
    },
    boxWeight: {
        fontSize: 20,
        fontWeight: '600',
        color: '#007AFF',
    },
    boxDimensions: {
        fontSize: 13,
        color: '#999',
        marginTop: 4,
    },
    // Weight Card
    weightCard: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 16,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: isDark ? 0.3 : 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    weightTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
        marginBottom: 12,
    },
    weightRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 8,
    },
    weightLabel: {
        fontSize: 18,
        color: isDark ? '#999' : '#666',
    },
    weightValue: {
        fontSize: 20,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    // Bottom Bar
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        padding: 16,
        paddingBottom: 32,
        borderTopWidth: 1,
        borderTopColor: isDark ? '#38383a' : '#f0f0f0',
    },
    newScanButton: {
        backgroundColor: '#007AFF',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 16,
        borderRadius: 12,
    },
    newScanButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingBottom: 40,
        maxHeight: '80%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#38383a' : '#e5e5ea',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#000',
    },
    closeModalButton: {
        padding: 4,
    },
    modalBody: {
        padding: 16,
    },
    modalCloseButtonBottom: {
        backgroundColor: isDark ? '#38383a' : '#e5e5ea',
        margin: 16,
        padding: 14,
        borderRadius: 12,
        alignItems: 'center',
    },
    modalCloseButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#000',
    },
    // Permission Modal Styles
    permissionModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    permissionModalContent: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 20,
        padding: 24,
        width: '100%',
        maxWidth: 340,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 5,
    },
    permissionIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: isDark ? '#2c2c2e' : '#f0f9ff',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    permissionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: isDark ? '#fff' : '#000',
        marginBottom: 8,
        textAlign: 'center',
    },
    permissionMessage: {
        fontSize: 16,
        color: isDark ? '#ccc' : '#666',
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 22,
    },
    permissionButtonContainer: {
        flexDirection: 'row',
        gap: 12,
        width: '100%',
    },
    permissionCancelButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        alignItems: 'center',
        justifyContent: 'center',
    },
    permissionCancelText: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#000',
    },
    permissionAllowButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: '#007AFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    permissionAllowText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
});
