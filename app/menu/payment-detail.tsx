import { useColorScheme } from '@/hooks/use-color-scheme';
import { useRole } from '@/hooks/use-role';
import { showErrorToast, showSuccessToast } from '@/lib/toast';
import { PaymentDetailShipment, useGetPaymentDetailQuery, useUpdatePaymentApprovalMutation } from '@/store/api/paymentApi';
import { Ionicons } from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    Image,
    Modal,
    Platform,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import ViewShot from 'react-native-view-shot';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function PaymentDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);
    const { isStaffAdmin } = useRole();

    const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
    const [selectedShipment, setSelectedShipment] = useState<PaymentDetailShipment | null>(null);
    const [showInvoice, setShowInvoice] = useState(false);
    const invoiceRef = useRef<ViewShot>(null);

    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [actionType, setActionType] = useState<'approve' | 'reject' | 'cancel' | null>(null);
    const [rejectedReason, setRejectedReason] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [securityDataState, setSecurityDataState] = useState({
        ip: '',
        city: '',
        region: '',
        country: '',
        latitude: '',
        longitude: '',
        timezone: '',
    });

    // Fetch security data
    useEffect(() => {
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

    const { data: payment, isLoading, error, refetch } = useGetPaymentDetailQuery(id || '');
    const [updatePaymentApproval] = useUpdatePaymentApprovalMutation();

    // Download invoice as image
    const handleDownloadInvoice = async () => {
        try {
            // Request permission
            const { status } = await MediaLibrary.requestPermissionsAsync(true);
            if (status !== 'granted') {
                showErrorToast('Permission Required', 'Please grant permission to save images to your gallery.');
                return;
            }

            // Capture the invoice
            if (invoiceRef.current?.capture) {
                const uri = await invoiceRef.current.capture();

                // Save to gallery
                await MediaLibrary.saveToLibraryAsync(uri);
                showSuccessToast('Success', 'Invoice saved to your gallery!');
            }
        } catch (error) {
            console.error('Download error:', error);
            showErrorToast('Error', 'Failed to save invoice. Please try again.');
        }
    };

    // Handle Approval Actions
    const handleActionPress = (type: 'approve' | 'reject' | 'cancel' | 'amend') => {
        if (type === 'amend') {
            console.log('Amend payment:', payment?.paymentId);
            return;
        }
        setActionType(type);
        setRejectedReason('');
        setShowConfirmModal(true);
    };

    const confirmAction = async () => {
        if (!payment || !actionType) return;

        if (actionType === 'reject' && !rejectedReason.trim()) {
            showErrorToast('Error', 'Please provide a reason for rejection.');
            return;
        }

        try {
            setIsProcessing(true);

            // Generate security data
            const securityData = {
                ip: securityDataState.ip,
                city: securityDataState.city,
                region: securityDataState.region,
                country: securityDataState.country,
                latitude: securityDataState.latitude,
                longitude: securityDataState.longitude,
                browser: "Gravity Mobile",
                device: Platform.OS === 'ios' ? 'iOS Device' : 'Android Device',
                os: `${Platform.OS} ${Platform.Version}`,
                timezone: securityDataState.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || '',
            };

            const payload: any = {
                paymentId: payment._id,
                securityData
            };

            if (actionType === 'approve') {
                payload.status = 'approve';
            } else if (actionType === 'reject') {
                payload.status = 'reject';
                payload.rejectedReason = rejectedReason;
            } else if (actionType === 'cancel') {
                payload.status = 'pending';
            }

            const result = await updatePaymentApproval(payload).unwrap();
            // console.log(result)

            setShowConfirmModal(false);

            // Show success toast
            const actionText = actionType === 'approve' ? 'approved' :
                actionType === 'reject' ? 'rejected' : 'cancelled';
            showSuccessToast('Success', `Payment has been ${actionText}.`);

        } catch (error: any) {
            console.error('Approval/Rejection Error:', error);
            showErrorToast('Error', error?.data?.message || 'Failed to update payment status');
        } finally {
            setIsProcessing(false);
        }
    };

    // Format date helper
    const formatDate = (dateString?: string) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Format currency
    const formatAmount = (amount: number, currency: string) => {
        return `${amount.toLocaleString()} ${currency}`;
    };

    // Get status configuration
    const getStatusConfig = (status?: string) => {
        switch (status) {
            case 'approved':
                return { icon: 'checkmark-circle' as const, color: '#34C759', bg: 'rgba(52, 199, 89, 0.15)', text: 'Approved' };
            case 'rejected':
                return { icon: 'close-circle' as const, color: '#FF3B30', bg: 'rgba(255, 59, 48, 0.15)', text: 'Rejected' };
            default:
                return { icon: 'time' as const, color: '#FF9500', bg: 'rgba(255, 149, 0, 0.15)', text: 'Pending' };
        }
    };

    // Get payment for badge config
    const getPaymentForConfig = (type?: string) => {
        if (type === 'Balance') return { bg: '#5856D6', color: '#fff', icon: 'wallet' as const };
        if (type === 'Shipment') return { bg: '#FF9500', color: '#fff', icon: 'cube' as const };
        if (type === 'Adjustment') return { bg: '#FF2D55', color: '#fff', icon: 'swap-horizontal' as const };
        return { bg: isDark ? '#38383a' : '#e0e0e0', color: isDark ? '#ccc' : '#666', icon: 'help-circle' as const };
    };

    // Get value flag config
    const getValueFlagConfig = (flag?: string) => {
        if (flag === 'Okay') return { color: '#34C759', text: 'Amount Matched' };
        if (flag === 'Over') return { color: '#FF9500', text: 'Over Payment' };
        if (flag === 'Off') return { color: '#FF3B30', text: 'Under Payment' };
        return null;
    };

    if (isLoading) {
        return (
            <View style={styles.centerContainer}>
                <Stack.Screen options={{ title: 'Payment Detail' }} />
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>Loading payment details...</Text>
            </View>
        );
    }

    if (error || !payment) {
        return (
            <View style={styles.centerContainer}>
                <Stack.Screen options={{ title: 'Payment Detail' }} />
                <Ionicons name="alert-circle" size={48} color="#FF3B30" />
                <Text style={styles.errorText}>Failed to load payment</Text>
                <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
                    <Text style={styles.retryButtonText}>Retry</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const statusConfig = getStatusConfig(payment.approval?.status);
    const paymentForConfig = getPaymentForConfig(payment.paymentFor);
    const valueFlagConfig = getValueFlagConfig(payment.valueFlag);

    return (
        <View style={styles.container}>
            <Stack.Screen options={{ title: payment.paymentId }} />
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.contentContainer}
                showsVerticalScrollIndicator={false}
            >
                {/* Hero Section */}
                <View style={styles.heroSection}>
                    <View style={styles.heroHeader}>
                        <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
                            <Ionicons name={statusConfig.icon} size={16} color={statusConfig.color} />
                            <Text style={[styles.statusText, { color: statusConfig.color }]}>{statusConfig.text}</Text>
                        </View>
                        <View style={[styles.paymentForBadge, { backgroundColor: paymentForConfig.bg }]}>
                            <Ionicons name={paymentForConfig.icon} size={12} color={paymentForConfig.color} />
                            <Text style={[styles.paymentForText, { color: paymentForConfig.color }]}>{payment.paymentFor}</Text>
                        </View>
                    </View>

                    <Text style={styles.heroAmount}>{formatAmount(payment.amountToPay, 'THB')}</Text>

                    {payment.exchangeRate && payment.exchangedAmount && (
                        <Text style={styles.exchangeInfo}>
                            ≈ {formatAmount(payment.exchangedAmount, payment.currency)}
                            <Text style={styles.exchangeRate}> @ {payment.exchangeRate}</Text>
                        </Text>
                    )}

                    <Text style={styles.heroId}>{payment.paymentId}</Text>
                    <Text style={styles.heroMethod}>{payment.method}</Text>

                    {/* Admin Action Buttons */}
                    {isStaffAdmin && payment.approval && (
                        <View style={styles.adminActions}>
                            {payment.approval.status === 'pending' && (
                                <>
                                    <TouchableOpacity
                                        style={[styles.actionButton, styles.approveButton]}
                                        onPress={() => handleActionPress('approve')}
                                    >
                                        <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
                                        <Text style={styles.actionButtonText}>Approve Payment</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.actionButton, styles.rejectButton]}
                                        onPress={() => handleActionPress('reject')}
                                    >
                                        <Ionicons name="close-circle-outline" size={20} color="#fff" />
                                        <Text style={styles.actionButtonText}>Reject Payment</Text>
                                    </TouchableOpacity>
                                </>
                            )}
                            {payment.approval.status === 'approved' && (
                                <TouchableOpacity
                                    style={[styles.actionButton, styles.cancelButton]}
                                    onPress={() => handleActionPress('cancel')}
                                >
                                    <Ionicons name="arrow-undo-circle-outline" size={20} color="#fff" />
                                    <Text style={styles.actionButtonText}>Cancel Approval</Text>
                                </TouchableOpacity>
                            )}
                            {payment.approval.status === 'rejected' && (
                                <TouchableOpacity
                                    style={[styles.actionButton, styles.amendButton]}
                                    onPress={() => handleActionPress('amend')}
                                >
                                    <Ionicons name="create-outline" size={20} color="#fff" />
                                    <Text style={styles.actionButtonText}>Amend Payment</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    )}
                </View>

                {/* Value Flag Banner (for Shipment payments) */}
                {valueFlagConfig && (
                    <View style={[styles.valueFlagBanner, { backgroundColor: valueFlagConfig.color + '20' }]}>
                        <Ionicons
                            name={payment.valueFlag === 'Okay' ? 'checkmark-circle' : 'warning'}
                            size={18}
                            color={valueFlagConfig.color}
                        />
                        <Text style={[styles.valueFlagText, { color: valueFlagConfig.color }]}>
                            {valueFlagConfig.text}
                        </Text>
                    </View>
                )}

                {/* Agent & Sale Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Agent & Sale</Text>
                    <View style={styles.card}>
                        <View style={styles.infoRow}>
                            <View style={styles.infoItem}>
                                <View style={[styles.iconCircle, { backgroundColor: '#007AFF20' }]}>
                                    <Ionicons name="person" size={18} color="#007AFF" />
                                </View>
                                <View style={styles.infoContent}>
                                    <Text style={styles.infoLabel}>Agent</Text>
                                    <Text style={styles.infoValue}>{payment.agent.name}</Text>
                                    <Text style={styles.infoSubValue}>{payment.agent.code}</Text>
                                </View>
                            </View>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.infoRow}>
                            <View style={styles.infoItem}>
                                <View style={[styles.iconCircle, { backgroundColor: '#5856D620' }]}>
                                    <Ionicons name="briefcase" size={18} color="#5856D6" />
                                </View>
                                <View style={styles.infoContent}>
                                    <Text style={styles.infoLabel}>Sale</Text>
                                    <Text style={styles.infoValue}>{payment.sale.name}</Text>
                                    <Text style={styles.infoSubValue}>{payment.sale.code}</Text>
                                </View>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Payment Details Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Payment Details</Text>
                    <View style={styles.card}>
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Method</Text>
                            <Text style={styles.detailValue}>{payment.method}</Text>
                        </View>
                        {payment.receivedDate && (
                            <View style={styles.detailRow}>
                                <Text style={styles.detailLabel}>Received Date</Text>
                                <Text style={styles.detailValue}>{payment.receivedDate}</Text>
                            </View>
                        )}
                        {payment.receivedTime && (
                            <View style={styles.detailRow}>
                                <Text style={styles.detailLabel}>Received Time</Text>
                                <Text style={styles.detailValue}>{payment.receivedTime}</Text>
                            </View>
                        )}
                        {payment.slipId && (
                            <View style={styles.detailRow}>
                                <Text style={styles.detailLabel}>Slip ID</Text>
                                <Text style={styles.detailValue}>{payment.slipId}</Text>
                            </View>
                        )}
                        {payment.cashKeeper && (
                            <View style={styles.detailRow}>
                                <Text style={styles.detailLabel}>Cash Keeper</Text>
                                <Text style={styles.detailValue}>{payment.cashKeeper}</Text>
                            </View>
                        )}
                        {payment.cashLocation && (
                            <View style={styles.detailRow}>
                                <Text style={styles.detailLabel}>Cash Location</Text>
                                <Text style={styles.detailValue}>{payment.cashLocation}</Text>
                            </View>
                        )}
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Currency</Text>
                            <Text style={styles.detailValue}>{payment.currency}</Text>
                        </View>
                        {payment.exchangeRatio !== 1 && (
                            <View style={styles.detailRow}>
                                <Text style={styles.detailLabel}>Exchange Ratio</Text>
                                <Text style={styles.detailValue}>{payment.exchangeRatio}</Text>
                            </View>
                        )}
                        {payment.accountingAccountId && (
                            <View style={styles.detailRow}>
                                <Text style={styles.detailLabel}>Account</Text>
                                <Text style={styles.detailValue}>{payment.accountingAccountId.displayName}</Text>
                            </View>
                        )}
                    </View>
                </View>

                {/* Note Section */}
                {payment.note && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Note</Text>
                        <View style={styles.noteCard}>
                            <Ionicons name="document-text" size={20} color={isDark ? '#666' : '#999'} />
                            <Text style={styles.noteText}>{payment.note}</Text>
                        </View>
                    </View>
                )}

                {/* Rejected Reason */}
                {payment.rejectedReason && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Rejection Reason</Text>
                        <View style={[styles.noteCard, { borderColor: '#FF3B30' }]}>
                            <Ionicons name="close-circle" size={20} color="#FF3B30" />
                            <Text style={[styles.noteText, { color: '#FF3B30' }]}>{payment.rejectedReason}</Text>
                        </View>
                    </View>
                )}

                {/* Images Section */}
                {payment.imageList && payment.imageList.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Attachments ({payment.imageList.length})</Text>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.imageScrollContainer}
                        >
                            {payment.imageList.map((img, index) => (
                                <TouchableOpacity
                                    key={img.id}
                                    style={styles.imageThumbnail}
                                    onPress={() => setSelectedImageIndex(index)}
                                >
                                    <Image source={{ uri: img.image }} style={styles.thumbnailImage} />
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                )}

                {/* Shipments Section (if any) */}
                {payment.shipmentList && payment.shipmentList.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Linked Shipments ({payment.shipmentList.length})</Text>
                        <View style={styles.card}>
                            {payment.shipmentList.map((shipment, index) => (
                                <React.Fragment key={shipment.shipmentId}>
                                    {index > 0 && <View style={styles.divider} />}
                                    <TouchableOpacity
                                        style={styles.shipmentRow}
                                        onPress={() => setSelectedShipment(shipment)}
                                    >
                                        <View style={styles.shipmentInfo}>
                                            <Text style={styles.shipmentId}>{shipment.shipmentId}</Text>
                                            <View style={styles.shipmentMeta}>
                                                <Text style={styles.shipmentCourier}>{shipment.courier}</Text>
                                                {shipment.id?.tracking && (
                                                    <Text style={styles.shipmentTracking}> • {shipment.id.tracking}</Text>
                                                )}
                                            </View>
                                            {shipment.id?.receiverDetail && (
                                                <Text style={styles.shipmentReceiver} numberOfLines={1}>
                                                    {shipment.id.receiverDetail.name} - {shipment.id.receiverDetail.city}, {shipment.id.receiverDetail.country}
                                                </Text>
                                            )}
                                        </View>
                                        <View style={styles.shipmentAmountContainer}>
                                            <Text style={styles.shipmentAmount}>
                                                {formatAmount(shipment.id?.totalAmount || shipment.totalAmount, payment.currency)}
                                            </Text>
                                            <Ionicons name="chevron-forward" size={16} color={isDark ? '#666' : '#999'} />
                                        </View>
                                    </TouchableOpacity>
                                </React.Fragment>
                            ))}
                        </View>

                        {/* Totals */}
                        <View style={styles.totalsCard}>
                            <View style={styles.totalRow}>
                                <Text style={styles.totalLabel}>Shipment Total</Text>
                                <Text style={styles.totalValue}>{formatAmount(payment.shipmentTotal, payment.currency)}</Text>
                            </View>
                            <View style={styles.totalRow}>
                                <Text style={styles.totalLabel}>Payment Total</Text>
                                <Text style={[styles.totalValue, { color: '#007AFF' }]}>{formatAmount(payment.paymentTotal, payment.currency)}</Text>
                            </View>
                        </View>
                    </View>
                )}

                {/* View Invoice Button */}
                <View style={styles.section}>
                    <TouchableOpacity
                        style={styles.invoiceButton}
                        onPress={() => setShowInvoice(true)}
                    >
                        <Ionicons name="document-text" size={20} color="#fff" />
                        <Text style={styles.invoiceButtonText}>View Invoice</Text>
                    </TouchableOpacity>
                </View>

                {/* Other Payments Section */}
                {payment.otherPayments && payment.otherPayments.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Other Payments</Text>
                        <View style={styles.card}>
                            {payment.otherPayments.map((op, index) => (
                                <React.Fragment key={op.code}>
                                    {index > 0 && <View style={styles.divider} />}
                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>{op.code}</Text>
                                        <Text style={styles.detailValue}>{formatAmount(op.amount, payment.currency)}</Text>
                                    </View>
                                </React.Fragment>
                            ))}
                        </View>
                    </View>
                )}

                {/* Creator Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Created By</Text>
                    <View style={styles.card}>
                        <View style={styles.creatorRow}>
                            <View style={[styles.avatarCircle, { backgroundColor: '#007AFF' }]}>
                                <Text style={styles.avatarText}>{payment.creator.name.charAt(0).toUpperCase()}</Text>
                            </View>
                            <View style={styles.creatorInfo}>
                                <Text style={styles.creatorName}>{payment.creator.name}</Text>
                                <Text style={styles.creatorType}>{payment.creator.userType}</Text>
                                <Text style={styles.creatorDate}>{formatDate(payment.creator.date)}</Text>
                            </View>
                        </View>
                        {/* Security Data (Admin Only) */}
                        {isStaffAdmin && payment.creator.securityData && (
                            <View style={styles.securityDataContainer}>
                                <View style={styles.securityHeader}>
                                    <Ionicons name="shield-checkmark" size={14} color={isDark ? '#666' : '#999'} />
                                    <Text style={styles.securityTitle}>Security Info</Text>
                                </View>
                                <View style={styles.securityGrid}>
                                    {payment.creator.securityData.ip && (
                                        <View style={styles.securityItem}>
                                            <Text style={styles.securityLabel}>IP</Text>
                                            <Text style={styles.securityValue}>{payment.creator.securityData.ip}</Text>
                                        </View>
                                    )}
                                    {payment.creator.securityData.city && (
                                        <View style={styles.securityItem}>
                                            <Text style={styles.securityLabel}>Location</Text>
                                            <Text style={styles.securityValue}>
                                                {payment.creator.securityData.city}, {payment.creator.securityData.country}
                                            </Text>
                                        </View>
                                    )}
                                    {payment.creator.securityData.browser && (
                                        <View style={styles.securityItem}>
                                            <Text style={styles.securityLabel}>Browser</Text>
                                            <Text style={styles.securityValue}>{payment.creator.securityData.browser}</Text>
                                        </View>
                                    )}
                                    {payment.creator.securityData.os && (
                                        <View style={styles.securityItem}>
                                            <Text style={styles.securityLabel}>OS</Text>
                                            <Text style={styles.securityValue}>{payment.creator.securityData.os}</Text>
                                        </View>
                                    )}
                                </View>
                            </View>
                        )}
                    </View>
                </View>

                {/* Approval Section */}
                {payment.approval && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Approval</Text>
                        <View style={styles.card}>
                            <View style={styles.approvalRow}>
                                <View style={[styles.statusBadgeLarge, { backgroundColor: statusConfig.bg }]}>
                                    <Ionicons name={statusConfig.icon} size={24} color={statusConfig.color} />
                                </View>
                                <View style={styles.approvalInfo}>
                                    <Text style={styles.approvalStatus}>{statusConfig.text}</Text>
                                    {payment.approval.user && (
                                        <Text style={styles.approvalBy}>by {payment.approval.user.name}</Text>
                                    )}
                                    {payment.approval.date && (
                                        <Text style={styles.approvalDate}>{formatDate(payment.approval.date)}</Text>
                                    )}
                                </View>
                            </View>
                            {/* Approval Security Data (Admin Only) */}
                            {isStaffAdmin && payment.approval.securityData && (
                                <View style={styles.securityDataContainer}>
                                    <View style={styles.securityHeader}>
                                        <Ionicons name="shield-checkmark" size={14} color={isDark ? '#666' : '#999'} />
                                        <Text style={styles.securityTitle}>Security Info</Text>
                                    </View>
                                    <View style={styles.securityGrid}>
                                        {payment.approval.securityData.ip && (
                                            <View style={styles.securityItem}>
                                                <Text style={styles.securityLabel}>IP</Text>
                                                <Text style={styles.securityValue}>{payment.approval.securityData.ip}</Text>
                                            </View>
                                        )}
                                        {payment.approval.securityData.city && (
                                            <View style={styles.securityItem}>
                                                <Text style={styles.securityLabel}>Location</Text>
                                                <Text style={styles.securityValue}>
                                                    {payment.approval.securityData.city}, {payment.approval.securityData.country}
                                                </Text>
                                            </View>
                                        )}
                                    </View>
                                </View>
                            )}
                        </View>
                    </View>
                )}

                {/* Bottom Spacing */}
                <View style={{ height: 40 }} />
            </ScrollView>

            {/* Image Viewer Modal */}
            <Modal
                visible={selectedImageIndex !== null}
                transparent
                animationType="fade"
                onRequestClose={() => setSelectedImageIndex(null)}
            >
                <View style={styles.imageModalContainer}>
                    <TouchableOpacity
                        style={styles.imageModalClose}
                        onPress={() => setSelectedImageIndex(null)}
                    >
                        <Ionicons name="close" size={28} color="#fff" />
                    </TouchableOpacity>
                    {selectedImageIndex !== null && payment.imageList[selectedImageIndex] && (
                        <Image
                            source={{ uri: payment.imageList[selectedImageIndex].image }}
                            style={styles.fullImage}
                            resizeMode="contain"
                        />
                    )}
                    {/* Image Navigation */}
                    {payment.imageList.length > 1 && selectedImageIndex !== null && (
                        <View style={styles.imageNavigation}>
                            <TouchableOpacity
                                style={[styles.navButton, selectedImageIndex === 0 && styles.navButtonDisabled]}
                                onPress={() => setSelectedImageIndex(prev => prev !== null ? Math.max(0, prev - 1) : 0)}
                                disabled={selectedImageIndex === 0}
                            >
                                <Ionicons name="chevron-back" size={24} color={selectedImageIndex === 0 ? '#666' : '#fff'} />
                            </TouchableOpacity>
                            <Text style={styles.imageCounter}>
                                {selectedImageIndex + 1} / {payment.imageList.length}
                            </Text>
                            <TouchableOpacity
                                style={[styles.navButton, selectedImageIndex === payment.imageList.length - 1 && styles.navButtonDisabled]}
                                onPress={() => setSelectedImageIndex(prev => prev !== null ? Math.min(payment.imageList.length - 1, prev + 1) : 0)}
                                disabled={selectedImageIndex === payment.imageList.length - 1}
                            >
                                <Ionicons name="chevron-forward" size={24} color={selectedImageIndex === payment.imageList.length - 1 ? '#666' : '#fff'} />
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </Modal>

            {/* Shipment Detail Bottom Sheet Modal */}
            <Modal
                visible={selectedShipment !== null}
                transparent
                animationType="slide"
                onRequestClose={() => setSelectedShipment(null)}
            >
                <View style={styles.bottomSheet}>
                    <View style={styles.bottomSheetContent}>
                        <View style={styles.bottomSheetHandle} />
                        <View style={styles.bottomSheetHeader}>
                            <Text style={styles.bottomSheetTitle}>
                                Shipment {selectedShipment?.shipmentId}
                            </Text>
                            <TouchableOpacity
                                style={styles.bottomSheetClose}
                                onPress={() => setSelectedShipment(null)}
                            >
                                <Ionicons name="close" size={24} color={isDark ? '#fff' : '#1a1a1a'} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView style={styles.bottomSheetScroll} showsVerticalScrollIndicator={false}>
                            {selectedShipment && (
                                <>
                                    {/* Receiver Detail */}
                                    {selectedShipment.id?.receiverDetail && (
                                        <View style={styles.shipmentDetailSection}>
                                            <Text style={styles.shipmentDetailTitle}>Receiver</Text>
                                            <View style={styles.shipmentDetailCard}>
                                                <Text style={[styles.receiverName, { color: isDark ? '#fff' : '#1a1a1a' }]}>
                                                    {selectedShipment.id.receiverDetail.name}
                                                </Text>
                                                {selectedShipment.id.receiverDetail.company && (
                                                    <Text style={[styles.receiverContact, { color: isDark ? '#999' : '#666' }]}>
                                                        {selectedShipment.id.receiverDetail.company}
                                                    </Text>
                                                )}
                                                <Text style={[styles.receiverAddress, { color: isDark ? '#ccc' : '#666' }]}>
                                                    {selectedShipment.id.receiverDetail.address}
                                                    {selectedShipment.id.receiverDetail.address2 && `, ${selectedShipment.id.receiverDetail.address2}`}
                                                    {'\n'}{selectedShipment.id.receiverDetail.city}, {selectedShipment.id.receiverDetail.stateProvince} {selectedShipment.id.receiverDetail.postalcode}
                                                    {'\n'}{selectedShipment.id.receiverDetail.country}
                                                </Text>
                                                <Text style={[styles.receiverContact, { color: isDark ? '#888' : '#888' }]}>
                                                    📞 {selectedShipment.id.receiverDetail.phone}
                                                    {selectedShipment.id.receiverDetail.email && `  ✉️ ${selectedShipment.id.receiverDetail.email}`}
                                                </Text>
                                            </View>
                                        </View>
                                    )}

                                    {/* Shipment Info */}
                                    <View style={styles.shipmentDetailSection}>
                                        <Text style={styles.shipmentDetailTitle}>Shipment Info</Text>
                                        <View style={styles.shipmentDetailCard}>
                                            <View style={styles.shipmentDetailRow}>
                                                <Text style={styles.shipmentDetailLabel}>Tracking</Text>
                                                <Text style={styles.shipmentDetailValue}>{selectedShipment.id?.tracking || '-'}</Text>
                                            </View>
                                            <View style={styles.shipmentDetailRow}>
                                                <Text style={styles.shipmentDetailLabel}>Courier</Text>
                                                <Text style={styles.shipmentDetailValue}>{selectedShipment.courier}</Text>
                                            </View>
                                            <View style={styles.shipmentDetailRow}>
                                                <Text style={styles.shipmentDetailLabel}>Total Boxes</Text>
                                                <Text style={styles.shipmentDetailValue}>{selectedShipment.id?.totalBoxQty || '-'}</Text>
                                            </View>
                                        </View>
                                    </View>

                                    {/* Weight Data */}
                                    {selectedShipment.id?.weightData && (
                                        <View style={styles.shipmentDetailSection}>
                                            <Text style={styles.shipmentDetailTitle}>Weight</Text>
                                            <View style={styles.shipmentDetailCard}>
                                                <View style={styles.shipmentDetailRow}>
                                                    <Text style={styles.shipmentDetailLabel}>Box Total</Text>
                                                    <Text style={styles.shipmentDetailValue}>{selectedShipment.id.weightData.boxTotalWeight} kg</Text>
                                                </View>
                                                <View style={styles.shipmentDetailRow}>
                                                    <Text style={styles.shipmentDetailLabel}>Item Total</Text>
                                                    <Text style={styles.shipmentDetailValue}>{selectedShipment.id.weightData.itemTotalWeight} kg</Text>
                                                </View>
                                            </View>
                                        </View>
                                    )}

                                    {/* Timeline */}
                                    {selectedShipment.id?.shipmentTimeline && (
                                        <View style={styles.shipmentDetailSection}>
                                            <Text style={styles.shipmentDetailTitle}>Timeline</Text>
                                            <View style={styles.shipmentDetailCard}>
                                                {selectedShipment.id.shipmentTimeline.saved && (
                                                    <View style={styles.shipmentDetailRow}>
                                                        <Text style={styles.shipmentDetailLabel}>Saved</Text>
                                                        <Text style={styles.shipmentDetailValue}>
                                                            {formatDate(selectedShipment.id.shipmentTimeline.saved.date)}
                                                        </Text>
                                                    </View>
                                                )}
                                                {selectedShipment.id.shipmentTimeline.shipped && (
                                                    <View style={styles.shipmentDetailRow}>
                                                        <Text style={styles.shipmentDetailLabel}>Shipped</Text>
                                                        <Text style={styles.shipmentDetailValue}>
                                                            {formatDate(selectedShipment.id.shipmentTimeline.shipped.date)}
                                                        </Text>
                                                    </View>
                                                )}
                                            </View>
                                        </View>
                                    )}

                                    {/* Cost Breakdown */}
                                    {selectedShipment.id?.costData && (
                                        <View style={styles.shipmentDetailSection}>
                                            <Text style={styles.shipmentDetailTitle}>Cost</Text>
                                            <View style={styles.shipmentDetailCard}>
                                                <View style={styles.shipmentDetailRow}>
                                                    <Text style={styles.shipmentDetailLabel}>Rate Used</Text>
                                                    <Text style={[styles.shipmentDetailValue, { fontSize: 12 }]} numberOfLines={2}>
                                                        {selectedShipment.id.costData.usedRate || '-'}
                                                    </Text>
                                                </View>
                                                <View style={styles.shipmentDetailRow}>
                                                    <Text style={styles.shipmentDetailLabel}>Shipping Cost</Text>
                                                    <Text style={styles.shipmentDetailValue}>
                                                        {formatAmount(selectedShipment.id.costData.shippingCost || 0, payment.currency)}
                                                    </Text>
                                                </View>
                                                {(selectedShipment.id.costData.agentDiscount || 0) > 0 && (
                                                    <View style={styles.shipmentDetailRow}>
                                                        <Text style={styles.shipmentDetailLabel}>Agent Discount</Text>
                                                        <Text style={[styles.shipmentDetailValue, { color: '#34C759' }]}>
                                                            -{formatAmount(selectedShipment.id.costData.agentDiscount || 0, payment.currency)}
                                                        </Text>
                                                    </View>
                                                )}
                                            </View>
                                        </View>
                                    )}

                                    {/* Additional Charges */}
                                    {selectedShipment.id?.charges && selectedShipment.id.charges.length > 0 && (
                                        <View style={styles.shipmentDetailSection}>
                                            <Text style={styles.shipmentDetailTitle}>Additional Charges</Text>
                                            <View style={styles.shipmentDetailCard}>
                                                {selectedShipment.id.charges.map((charge, idx) => (
                                                    <View key={idx} style={styles.chargeRow}>
                                                        <Text style={styles.chargeName}>{charge.name}</Text>
                                                        <Text style={styles.chargeAmount}>
                                                            {formatAmount(charge.amount, payment.currency)}
                                                        </Text>
                                                    </View>
                                                ))}
                                            </View>
                                        </View>
                                    )}

                                    {/* Total */}
                                    <View style={[styles.totalsCard, { marginBottom: 40 }]}>
                                        <View style={styles.totalRow}>
                                            <Text style={styles.totalLabel}>Total Amount</Text>
                                            <Text style={[styles.totalValue, { color: '#007AFF', fontSize: 18 }]}>
                                                {formatAmount(selectedShipment.id?.totalAmount || selectedShipment.totalAmount, payment.currency)}
                                            </Text>
                                        </View>
                                    </View>
                                </>
                            )}
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Invoice Modal */}
            <Modal
                visible={showInvoice}
                transparent
                animationType="slide"
                onRequestClose={() => setShowInvoice(false)}
            >
                <View style={styles.bottomSheet}>
                    <View style={[styles.bottomSheetContent, { maxHeight: '95%' }]}>
                        <View style={styles.bottomSheetHandle} />
                        <View style={styles.bottomSheetHeader}>
                            <Text style={styles.bottomSheetTitle}>Invoice</Text>
                            <TouchableOpacity
                                style={styles.bottomSheetClose}
                                onPress={() => setShowInvoice(false)}
                            >
                                <Ionicons name="close" size={24} color={isDark ? '#fff' : '#1a1a1a'} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView showsVerticalScrollIndicator={false}>
                            <ViewShot ref={invoiceRef} format="png" quality={1}>
                                <View style={styles.invoiceContainer}>
                                    {/* Invoice Header with Stamp */}
                                    <View style={styles.invoiceHeader}>
                                        <Text style={styles.invoiceTitle}>INVOICE</Text>
                                        <Text style={styles.invoiceId}>{payment.paymentId}</Text>
                                        <Text style={styles.invoiceDate}>{formatDate(payment.creator.date)}</Text>
                                    </View>

                                    {/* PAID/UNPAID Stamp */}
                                    <View style={styles.stampContainer}>
                                        {payment.approval?.status === 'approved' ? (
                                            <View style={styles.paidStamp}>
                                                <Text style={styles.paidStampText}>PAID</Text>
                                            </View>
                                        ) : (
                                            <View style={styles.unpaidStamp}>
                                                <Text style={styles.unpaidStampText}>UNPAID</Text>
                                            </View>
                                        )}
                                    </View>

                                    {/* Agent & Sale */}
                                    <View style={styles.invoiceSection}>
                                        <Text style={styles.invoiceSectionTitle}>From</Text>
                                        <View style={styles.invoiceRow}>
                                            <Text style={styles.invoiceLabel}>Agent</Text>
                                            <Text style={styles.invoiceValue}>{payment.agent.name} ({payment.agent.code})</Text>
                                        </View>
                                        <View style={styles.invoiceRow}>
                                            <Text style={styles.invoiceLabel}>Sale</Text>
                                            <Text style={styles.invoiceValue}>{payment.sale.name} ({payment.sale.code})</Text>
                                        </View>
                                    </View>

                                    {/* Payment Info */}
                                    <View style={styles.invoiceSection}>
                                        <Text style={styles.invoiceSectionTitle}>Payment Details</Text>
                                        <View style={styles.invoiceRow}>
                                            <Text style={styles.invoiceLabel}>Type</Text>
                                            <Text style={styles.invoiceValue}>{payment.paymentFor}</Text>
                                        </View>
                                        <View style={styles.invoiceRow}>
                                            <Text style={styles.invoiceLabel}>Method</Text>
                                            <Text style={styles.invoiceValue}>{payment.method}</Text>
                                        </View>
                                        <View style={styles.invoiceRow}>
                                            <Text style={styles.invoiceLabel}>Status</Text>
                                            <Text style={[styles.invoiceValue, { color: statusConfig.color, fontWeight: '600' }]}>
                                                {statusConfig.text}
                                            </Text>
                                        </View>
                                        <View style={styles.invoiceRow}>
                                            <Text style={styles.invoiceLabel}>Date</Text>
                                            <Text style={styles.invoiceValue}>{formatDate(payment.creator.date)}</Text>
                                        </View>
                                    </View>

                                    {/* Shipment Details on Invoice */}
                                    {payment.shipmentList && payment.shipmentList.length > 0 && (
                                        <View style={styles.invoiceSection}>
                                            <Text style={styles.invoiceSectionTitle}>Shipments ({payment.shipmentList.length})</Text>
                                            {payment.shipmentList.map((shipment) => (
                                                <View key={shipment.shipmentId} style={[styles.receiverCard, { marginBottom: 12 }]}>
                                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                                                        <Text style={styles.receiverName}>{shipment.shipmentId}</Text>
                                                        <Text style={[styles.receiverName, { color: '#007AFF' }]}>
                                                            {formatAmount(shipment.id?.totalAmount || shipment.totalAmount, payment.currency)}
                                                        </Text>
                                                    </View>
                                                    {shipment.id?.receiverDetail && (
                                                        <>
                                                            <Text style={[styles.receiverName, { fontSize: 14 }]}>
                                                                {shipment.id.receiverDetail.name}
                                                                {shipment.id.receiverDetail.company && ` (${shipment.id.receiverDetail.company})`}
                                                            </Text>
                                                            <Text style={styles.receiverAddress}>
                                                                {shipment.id.receiverDetail.address}
                                                                {'\n'}{shipment.id.receiverDetail.city}, {shipment.id.receiverDetail.stateProvince} {shipment.id.receiverDetail.postalcode}
                                                                {'\n'}{shipment.id.receiverDetail.country}
                                                            </Text>
                                                            <Text style={styles.receiverContact}>
                                                                📞 {shipment.id.receiverDetail.phone}
                                                                {shipment.id.receiverDetail.email && `  ✉️ ${shipment.id.receiverDetail.email}`}
                                                            </Text>
                                                        </>
                                                    )}
                                                    {shipment.id?.tracking && (
                                                        <Text style={[styles.receiverContact, { marginTop: 6 }]}>
                                                            Tracking: {shipment.id.tracking}
                                                        </Text>
                                                    )}
                                                </View>
                                            ))}
                                        </View>
                                    )}

                                    {/* Total */}
                                    <View style={styles.invoiceTotal}>
                                        <View style={styles.invoiceRow}>
                                            <Text style={styles.invoiceTotalLabel}>Total Amount</Text>
                                            <Text style={styles.invoiceTotalValue}>
                                                {formatAmount(payment.amountToPay, payment.currency)}
                                            </Text>
                                        </View>
                                    </View>

                                    {/* Note */}
                                    {payment.note && (
                                        <View style={[styles.invoiceSection, { marginTop: 20 }]}>
                                            <Text style={styles.invoiceSectionTitle}>Note</Text>
                                            <Text style={{ color: '#666', fontSize: 13 }}>{payment.note}</Text>
                                        </View>
                                    )}

                                </View>
                            </ViewShot>
                            {/* Action Buttons */}
                            <View style={styles.invoiceActions}>
                                <TouchableOpacity
                                    style={[styles.shareButton, styles.downloadButton]}
                                    onPress={handleDownloadInvoice}
                                >
                                    <Ionicons name="download-outline" size={20} color="#fff" />
                                    <Text style={styles.shareButtonText}>Download</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.shareButton}
                                    onPress={async () => {
                                        try {
                                            const shipmentInfo = payment.shipmentList?.map(s =>
                                                `${s.shipmentId}: ${s.id?.receiverDetail?.name || '-'} - ${formatAmount(s.totalAmount, payment.currency)}`
                                            ).join('\n') || '';

                                            await Share.share({
                                                message: `📄 INVOICE ${payment.paymentId}\n\nAgent: ${payment.agent.name} (${payment.agent.code})\nSale: ${payment.sale.name}\nAmount: ${formatAmount(payment.amountToPay, payment.currency)}\nMethod: ${payment.method}\nStatus: ${statusConfig.text}\nDate: ${formatDate(payment.creator.date)}${shipmentInfo ? `\n\nShipments:\n${shipmentInfo}` : ''}${payment.note ? `\n\nNote: ${payment.note}` : ''}`,
                                            });
                                        } catch (e) {
                                            console.error('Share error:', e);
                                        }
                                    }}
                                >
                                    <Ionicons name="share-outline" size={20} color="#fff" />
                                    <Text style={styles.shareButtonText}>Share</Text>
                                </TouchableOpacity>
                            </View>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Confirmation Modal */}
            <Modal
                visible={showConfirmModal}
                transparent
                animationType="fade"
                onRequestClose={() => !isProcessing && setShowConfirmModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.confirmModalContent}>
                        <Text style={styles.confirmTitle}>
                            {actionType === 'approve' ? 'Approve Payment' :
                                actionType === 'reject' ? 'Reject Payment' : 'Cancel Approval'}
                        </Text>

                        <Text style={styles.confirmMessage}>
                            {actionType === 'approve' ? 'Are you sure you want to approve this payment?' :
                                actionType === 'reject' ? 'Please provide a reason for rejecting this payment.' :
                                    'Are you sure you want to cancel the approval for this payment?'}
                        </Text>

                        {actionType === 'reject' && (
                            <TextInput
                                style={styles.rejectInput}
                                placeholder="Enter rejection reason..."
                                placeholderTextColor="#999"
                                value={rejectedReason}
                                onChangeText={setRejectedReason}
                                multiline
                            />
                        )}

                        <View style={styles.confirmActions}>
                            <TouchableOpacity
                                style={[styles.confirmButton, styles.confirmCancel]}
                                onPress={() => setShowConfirmModal(false)}
                                disabled={isProcessing}
                            >
                                <Text style={styles.confirmCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[
                                    styles.confirmButton,
                                    actionType === 'approve' ? styles.approveButton :
                                        actionType === 'reject' ? styles.rejectButton : styles.cancelButton
                                ]}
                                onPress={confirmAction}
                                disabled={isProcessing}
                            >
                                {isProcessing ? (
                                    <ActivityIndicator color="#fff" size="small" />
                                ) : (
                                    <Text style={styles.actionButtonText}>
                                        {actionType === 'approve' ? 'Approve' :
                                            actionType === 'reject' ? 'Reject' : 'Confirm'}
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal >
        </View >
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#f5f5f7',
    },
    scrollView: {
        flex: 1,
    },
    contentContainer: {
        paddingHorizontal: 16,
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: isDark ? '#000' : '#f5f5f7',
        padding: 20,
    },
    loadingText: {
        marginTop: 12,
        fontSize: 16,
        color: isDark ? '#999' : '#666',
    },
    errorText: {
        marginTop: 12,
        fontSize: 16,
        color: '#FF3B30',
        fontWeight: '600',
    },
    retryButton: {
        marginTop: 16,
        backgroundColor: '#007AFF',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 10,
    },
    retryButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },

    // Hero Section
    heroSection: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 16,
        padding: 24,
        marginTop: 16,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: isDark ? 0.3 : 0.08,
        shadowRadius: 12,
        elevation: 4,
    },
    heroHeader: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 16,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        gap: 6,
    },
    statusText: {
        fontSize: 14,
        fontWeight: '600',
    },
    paymentForBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 20,
        gap: 4,
    },
    paymentForText: {
        fontSize: 12,
        fontWeight: '600',
    },
    heroAmount: {
        fontSize: 36,
        fontWeight: '700',
        color: isDark ? '#fff' : '#1a1a1a',
        letterSpacing: -1,
    },
    exchangeInfo: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
        marginTop: 4,
    },
    exchangeRate: {
        fontSize: 12,
        color: isDark ? '#666' : '#999',
    },
    heroId: {
        fontSize: 18,
        fontWeight: '600',
        color: '#007AFF',
        marginTop: 12,
    },
    heroMethod: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
        marginTop: 4,
    },

    // Value Flag Banner
    valueFlagBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 12,
        marginTop: 12,
    },
    valueFlagText: {
        fontSize: 14,
        fontWeight: '600',
    },

    // Section
    section: {
        marginTop: 24,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: isDark ? '#666' : '#999',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 12,
        marginLeft: 4,
    },

    // Card
    card: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 14,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: isDark ? 0.2 : 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    infoRow: {
        padding: 16,
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    iconCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    infoContent: {
        flex: 1,
    },
    infoLabel: {
        fontSize: 12,
        color: isDark ? '#666' : '#999',
        marginBottom: 2,
    },
    infoValue: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    infoSubValue: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
        marginTop: 2,
    },
    divider: {
        height: 1,
        backgroundColor: isDark ? '#38383a' : '#f0f0f0',
        marginHorizontal: 16,
    },

    // Detail Row
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    detailLabel: {
        fontSize: 15,
        color: isDark ? '#999' : '#666',
    },
    detailValue: {
        fontSize: 15,
        fontWeight: '500',
        color: isDark ? '#fff' : '#1a1a1a',
        textAlign: 'right',
        flex: 1,
        marginLeft: 16,
    },

    // Note Card
    noteCard: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 14,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        borderWidth: 1,
        borderColor: isDark ? '#38383a' : '#e0e0e0',
    },
    noteText: {
        flex: 1,
        fontSize: 15,
        color: isDark ? '#ccc' : '#333',
        lineHeight: 22,
    },

    // Images
    imageScrollContainer: {
        gap: 12,
        paddingVertical: 4,
    },
    imageThumbnail: {
        width: 100,
        height: 100,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
    },
    thumbnailImage: {
        width: '100%',
        height: '100%',
    },

    // Shipments
    shipmentRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    shipmentInfo: {
        flex: 1,
    },
    shipmentId: {
        fontSize: 15,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    shipmentCourier: {
        fontSize: 13,
        color: isDark ? '#666' : '#999',
        marginTop: 2,
    },
    shipmentAmountContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    shipmentAmount: {
        fontSize: 15,
        fontWeight: '500',
        color: '#007AFF',
    },

    // Totals
    totalsCard: {
        backgroundColor: isDark ? '#2c2c2e' : '#f8f9fa',
        borderRadius: 12,
        padding: 16,
        marginTop: 12,
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 6,
    },
    totalLabel: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
    },
    totalValue: {
        fontSize: 15,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },

    // Creator
    creatorRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        gap: 14,
    },
    avatarCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        fontSize: 20,
        fontWeight: '600',
        color: '#fff',
    },
    creatorInfo: {
        flex: 1,
    },
    creatorName: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    creatorType: {
        fontSize: 13,
        color: isDark ? '#666' : '#999',
        marginTop: 2,
    },
    creatorDate: {
        fontSize: 13,
        color: isDark ? '#666' : '#999',
        marginTop: 2,
    },

    // Security Data
    securityDataContainer: {
        backgroundColor: isDark ? '#2c2c2e' : '#f8f9fa',
        margin: 16,
        marginTop: 0,
        padding: 14,
        borderRadius: 10,
    },
    securityHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 10,
    },
    securityTitle: {
        fontSize: 12,
        fontWeight: '600',
        color: isDark ? '#666' : '#999',
    },
    securityGrid: {
        gap: 8,
    },
    securityItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    securityLabel: {
        fontSize: 12,
        color: isDark ? '#666' : '#999',
    },
    securityValue: {
        fontSize: 12,
        color: isDark ? '#999' : '#666',
        fontFamily: 'monospace',
    },

    // Approval
    approvalRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        gap: 14,
    },
    statusBadgeLarge: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    approvalInfo: {
        flex: 1,
    },
    approvalStatus: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    approvalBy: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
        marginTop: 2,
    },
    approvalDate: {
        fontSize: 13,
        color: isDark ? '#666' : '#999',
        marginTop: 2,
    },

    // Image Modal
    imageModalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.95)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    imageModalClose: {
        position: 'absolute',
        top: 60,
        right: 20,
        zIndex: 10,
        padding: 8,
    },
    fullImage: {
        width: SCREEN_WIDTH,
        height: SCREEN_WIDTH,
    },
    imageNavigation: {
        position: 'absolute',
        bottom: 60,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 30,
    },
    navButton: {
        padding: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        borderRadius: 24,
    },
    navButtonDisabled: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
    },
    imageCounter: {
        fontSize: 16,
        color: '#fff',
        fontWeight: '600',
    },
    // Shipment enhanced styles
    shipmentMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 2,
    },
    shipmentTracking: {
        fontSize: 12,
        color: isDark ? '#666' : '#999',
    },
    shipmentReceiver: {
        fontSize: 12,
        color: isDark ? '#888' : '#777',
        marginTop: 4,
    },
    // Invoice Button
    invoiceButton: {
        backgroundColor: '#007AFF',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 16,
        borderRadius: 14,
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    invoiceButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    // Bottom Sheet Modal
    bottomSheet: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    bottomSheetContent: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        maxHeight: '90%',
        paddingBottom: 34,
    },
    bottomSheetHandle: {
        width: 40,
        height: 4,
        backgroundColor: isDark ? '#555' : '#ddd',
        borderRadius: 2,
        alignSelf: 'center',
        marginTop: 12,
        marginBottom: 8,
    },
    bottomSheetHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#38383a' : '#f0f0f0',
    },
    bottomSheetTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    bottomSheetClose: {
        padding: 4,
    },
    bottomSheetScroll: {
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    // Invoice Styles
    invoiceContainer: {
        backgroundColor: '#fff',
        padding: 24,
    },
    invoiceHeader: {
        alignItems: 'center',
        marginBottom: 24,
        borderBottomWidth: 2,
        borderBottomColor: '#007AFF',
        paddingBottom: 16,
    },
    invoiceTitle: {
        fontSize: 28,
        fontWeight: '700',
        color: '#1a1a1a',
        letterSpacing: 2,
    },
    invoiceId: {
        fontSize: 14,
        color: '#666',
        marginTop: 4,
    },
    invoiceDate: {
        fontSize: 12,
        color: '#999',
        marginTop: 2,
    },
    stampContainer: {
        position: 'absolute',
        top: 80,
        right: 20,
        transform: [{ rotate: '-15deg' }],
    },
    paidStamp: {
        borderWidth: 4,
        borderColor: '#34C759',
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    paidStampText: {
        fontSize: 24,
        fontWeight: '900',
        color: '#34C759',
    },
    unpaidStamp: {
        borderWidth: 4,
        borderColor: '#FF3B30',
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    unpaidStampText: {
        fontSize: 24,
        fontWeight: '900',
        color: '#FF3B30',
    },
    invoiceSection: {
        marginBottom: 20,
    },
    invoiceSectionTitle: {
        fontSize: 12,
        fontWeight: '600',
        color: '#999',
        textTransform: 'uppercase',
        marginBottom: 8,
    },
    invoiceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 6,
    },
    invoiceLabel: {
        fontSize: 14,
        color: '#666',
    },
    invoiceValue: {
        fontSize: 14,
        fontWeight: '500',
        color: '#1a1a1a',
        textAlign: 'right',
        flex: 1,
        marginLeft: 16,
    },
    invoiceTotal: {
        borderTopWidth: 2,
        borderTopColor: '#1a1a1a',
        marginTop: 16,
        paddingTop: 16,
    },
    invoiceTotalLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1a1a1a',
    },
    invoiceTotalValue: {
        fontSize: 20,
        fontWeight: '700',
        color: '#007AFF',
    },
    receiverCard: {
        backgroundColor: '#f8f9fa',
        borderRadius: 12,
        padding: 16,
    },
    receiverName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1a1a1a',
    },
    receiverAddress: {
        fontSize: 14,
        color: '#666',
        marginTop: 4,
        lineHeight: 20,
    },
    receiverContact: {
        fontSize: 13,
        color: '#888',
        marginTop: 8,
    },
    invoiceActions: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 20,
        paddingLeft: 16,
        paddingRight: 16,
    },
    shareButton: {
        flex: 1,
        backgroundColor: '#34C759',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 14,
        borderRadius: 12,
    },
    downloadButton: {
        backgroundColor: '#007AFF',
    },
    shareButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    // Shipment Detail Modal
    shipmentDetailSection: {
        marginBottom: 20,
    },
    shipmentDetailTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: isDark ? '#666' : '#999',
        textTransform: 'uppercase',
        marginBottom: 10,
    },
    shipmentDetailCard: {
        backgroundColor: isDark ? '#2c2c2e' : '#f8f9fa',
        borderRadius: 12,
        padding: 16,
    },
    shipmentDetailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 6,
    },
    shipmentDetailLabel: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
    },
    shipmentDetailValue: {
        fontSize: 14,
        fontWeight: '500',
        color: isDark ? '#fff' : '#1a1a1a',
        textAlign: 'right',
        flex: 1,
        marginLeft: 16,
    },
    chargeRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#38383a' : '#e8e8e8',
    },
    chargeName: {
        fontSize: 14,
        color: isDark ? '#ccc' : '#333',
    },
    chargeAmount: {
        fontSize: 14,
        fontWeight: '500',
        color: isDark ? '#fff' : '#1a1a1a',
    },

    // Admin Actions
    adminActions: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginTop: 20,
        justifyContent: 'center',
        width: '100%',
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        minWidth: 140,
        justifyContent: 'center',
    },
    actionButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    approveButton: {
        backgroundColor: '#34C759',
    },
    rejectButton: {
        backgroundColor: '#FF3B30',
    },
    cancelButton: {
        backgroundColor: '#FF9500',
    },
    amendButton: {
        backgroundColor: '#5856D6',
    },

    // Confirmation Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    confirmModalContent: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 16,
        padding: 24,
        width: '100%',
        maxWidth: 340,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
        elevation: 10,
    },
    confirmTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: isDark ? '#fff' : '#1a1a1a',
        marginBottom: 12,
        textAlign: 'center',
    },
    confirmMessage: {
        fontSize: 16,
        color: isDark ? '#999' : '#666',
        textAlign: 'center',
        marginBottom: 20,
        lineHeight: 22,
    },
    rejectInput: {
        borderWidth: 1,
        borderColor: isDark ? '#38383a' : '#e1e1e1',
        borderRadius: 12,
        padding: 12,
        height: 100,
        fontSize: 16,
        color: isDark ? '#fff' : '#1a1a1a',
        marginBottom: 20,
        textAlignVertical: 'top',
        backgroundColor: isDark ? '#2c2c2e' : '#f9f9f9',
    },
    confirmActions: {
        flexDirection: 'row',
        gap: 12,
    },
    confirmButton: {
        flex: 1,
        height: 44,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    confirmCancel: {
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
    },
    confirmCancelText: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#999' : '#666',
    },
});
