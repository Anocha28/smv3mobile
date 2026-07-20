import { useAppDispatch, useAppSelector } from '@/store';
import { saveApiUrlAndPersist, selectApiUrl } from '@/store/slices/apiSettingsSlice';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface ApiSettingsModalProps {
    visible: boolean;
    onClose: () => void;
}

export default function ApiSettingsModal({ visible, onClose }: ApiSettingsModalProps) {
    const dispatch = useAppDispatch();
    const savedApiUrl = useAppSelector(selectApiUrl);

    const [protocol, setProtocol] = useState<'http' | 'https'>('http');
    const [addressType, setAddressType] = useState<'ip' | 'domain'>('ip');
    const [urlInput, setUrlInput] = useState('');
    const [portInput, setPortInput] = useState('8000');
    const [isTesting, setIsTesting] = useState(false);
    const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    // Parse saved URL when modal opens
    useEffect(() => {
        if (visible && savedApiUrl) {
            const match = savedApiUrl.match(/^(https?):\/\/([^:/]+)(?::(\d+))?\/api\/mobile$/);
            if (match) {
                setProtocol(match[1] as 'http' | 'https');
                const host = match[2];
                const port = match[3];
                const isIp = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host);
                setAddressType(isIp ? 'ip' : 'domain');
                setUrlInput(host);
                if (port) setPortInput(port);
            }
        }
        if (visible) setTestResult(null);
    }, [visible, savedApiUrl]);

    const getFullApiUrl = () => {
        if (addressType === 'ip') {
            return `${protocol}://${urlInput}:${portInput}/api/mobile`;
        }
        return `${protocol}://${urlInput}/api/mobile`;
    };

    const handleTestApi = async () => {
        if (!urlInput.trim()) {
            Alert.alert('Error', 'Please enter a server address');
            return;
        }
        if (addressType === 'ip' && !portInput.trim()) {
            Alert.alert('Error', 'Please enter a port number');
            return;
        }
        setIsTesting(true);
        setTestResult(null);
        try {
            const response = await fetch(getFullApiUrl(), { method: 'GET' });
            setTestResult(response.status === 200 ? 'success' : 'error');
        } catch {
            setTestResult('error');
        } finally {
            setIsTesting(false);
        }
    };

    const handleSaveApi = async () => {
        if (!urlInput.trim()) {
            Alert.alert('Error', 'Please enter a server address');
            return;
        }
        if (addressType === 'ip' && !portInput.trim()) {
            Alert.alert('Error', 'Please enter a port number');
            return;
        }
        setIsSaving(true);
        try {
            await dispatch(saveApiUrlAndPersist(getFullApiUrl())).unwrap();
            Alert.alert('Success', 'API URL saved successfully');
            onClose();
        } catch {
            Alert.alert('Error', 'Failed to save API URL');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.sheetOverlay}>
                <TouchableOpacity
                    style={styles.sheetBackdrop}
                    activeOpacity={1}
                    onPress={onClose}
                />
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.sheetKeyboardWrap}
                >
                <View style={styles.sheetContent}>
                    <View style={styles.sheetHandle} />
                    <View style={styles.sheetHeader}>
                        <Text style={styles.sheetTitle}>API Settings</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color="#666" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        style={styles.sheetBody}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={styles.sheetBodyContent}
                    >
                        {/* Protocol */}
                        <Text style={styles.inputLabel}>Protocol</Text>
                        <View style={styles.toggleRow}>
                            <TouchableOpacity
                                style={[styles.toggleButton, protocol === 'http' && styles.toggleButtonActive]}
                                onPress={() => setProtocol('http')}
                            >
                                <Text style={[styles.toggleButtonText, protocol === 'http' && styles.toggleButtonTextActive]}>
                                    HTTP
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.toggleButton, protocol === 'https' && styles.toggleButtonActive]}
                                onPress={() => setProtocol('https')}
                            >
                                <Text style={[styles.toggleButtonText, protocol === 'https' && styles.toggleButtonTextActive]}>
                                    HTTPS
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {/* Address Type */}
                        <Text style={styles.inputLabel}>Address Type</Text>
                        <View style={styles.toggleRow}>
                            <TouchableOpacity
                                style={[styles.toggleButton, addressType === 'ip' && styles.toggleButtonActive]}
                                onPress={() => setAddressType('ip')}
                            >
                                <Text style={[styles.toggleButtonText, addressType === 'ip' && styles.toggleButtonTextActive]}>
                                    IP Address
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.toggleButton, addressType === 'domain' && styles.toggleButtonActive]}
                                onPress={() => setAddressType('domain')}
                            >
                                <Text style={[styles.toggleButtonText, addressType === 'domain' && styles.toggleButtonTextActive]}>
                                    Domain Name
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {/* Server Address */}
                        <Text style={styles.inputLabel}>
                            {addressType === 'ip' ? 'IP Address' : 'Domain Name'}
                        </Text>
                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.input}
                                placeholder={addressType === 'ip' ? 'e.g., 192.168.1.79' : 'e.g., api.example.com'}
                                placeholderTextColor="#999"
                                value={urlInput}
                                onChangeText={setUrlInput}
                                autoCapitalize="none"
                                autoCorrect={false}
                                keyboardType={addressType === 'ip' ? 'decimal-pad' : 'url'}
                            />
                            {testResult === 'success' && <Ionicons name="checkmark-circle" size={24} color="#34C759" />}
                            {testResult === 'error' && <Ionicons name="close-circle" size={24} color="#FF3B30" />}
                        </View>

                        {/* Port (only for IP) */}
                        {addressType === 'ip' && (
                            <>
                                <Text style={styles.inputLabel}>Port</Text>
                                <View style={styles.inputContainer}>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="e.g., 8000"
                                        placeholderTextColor="#999"
                                        value={portInput}
                                        onChangeText={setPortInput}
                                        keyboardType="number-pad"
                                        maxLength={5}
                                    />
                                </View>
                            </>
                        )}

                        <Text style={styles.urlHint}>URL: {getFullApiUrl()}</Text>

                        {/* Action Buttons */}
                        <View style={styles.buttonRow}>
                            <TouchableOpacity style={styles.testButton} onPress={handleTestApi} disabled={isTesting}>
                                {isTesting ? (
                                    <ActivityIndicator color="#007AFF" size="small" />
                                ) : (
                                    <Text style={styles.testButtonText}>Test</Text>
                                )}
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
                                onPress={handleSaveApi}
                                disabled={isSaving}
                            >
                                {isSaving ? (
                                    <ActivityIndicator color="#fff" size="small" />
                                ) : (
                                    <Text style={styles.saveButtonText}>Save</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                </View>
                </KeyboardAvoidingView>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    sheetOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    sheetBackdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
    },
    sheetContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: '80%',
        paddingBottom: 40,
    },
    sheetHandle: {
        width: 36,
        height: 5,
        backgroundColor: '#E0E0E0',
        borderRadius: 3,
        alignSelf: 'center',
        marginTop: 10,
        marginBottom: 10,
    },
    sheetHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    sheetTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1a1a1a',
    },
    sheetKeyboardWrap: {
        // Lets the sheet lift above the keyboard instead of being covered by it.
        justifyContent: 'flex-end',
    },
    sheetBody: {
        paddingHorizontal: 20,
        paddingTop: 8,
    },
    sheetBodyContent: {
        paddingBottom: 24,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#666',
        marginBottom: 8,
        marginTop: 16,
    },
    toggleRow: {
        flexDirection: 'row',
        gap: 12,
    },
    toggleButton: {
        flex: 1,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#E5E5EA',
        backgroundColor: '#fff',
        alignItems: 'center',
    },
    toggleButtonActive: {
        borderColor: '#007AFF',
        backgroundColor: '#E3F2FF',
    },
    toggleButtonText: {
        fontSize: 15,
        fontWeight: '500',
        color: '#666',
    },
    toggleButtonTextActive: {
        color: '#007AFF',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
        borderRadius: 10,
        paddingHorizontal: 12,
        gap: 8,
    },
    input: {
        flex: 1,
        paddingVertical: 14,
        fontSize: 16,
        color: '#1a1a1a',
    },
    urlHint: {
        fontSize: 12,
        color: '#999',
        marginTop: 8,
    },
    buttonRow: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 24,
        marginBottom: 16,
    },
    testButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#007AFF',
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
    },
    testButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#007AFF',
    },
    saveButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 10,
        backgroundColor: '#007AFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    saveButtonDisabled: {
        backgroundColor: '#99caff',
    },
    saveButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
});
