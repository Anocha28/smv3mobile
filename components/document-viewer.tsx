import { Ionicons } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    useColorScheme,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { WebView } from 'react-native-webview';

interface DocumentViewerProps {
    visible: boolean;
    onClose: () => void;
    url: string;
    title: string;
}

export default function DocumentViewer({ visible, onClose, url, title }: DocumentViewerProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    const getFileName = () => {
        const urlParts = url.split('/');
        const lastPart = urlParts[urlParts.length - 1];
        if (lastPart && lastPart.includes('.')) {
            return lastPart.split('?')[0];
        }
        return `${title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
    };

    const downloadToCache = async (): Promise<string | null> => {
        try {
            const fileName = getFileName();
            const response = await fetch(url);
            const blob = await response.blob();
            const file = new File(Paths.cache, fileName);

            const reader = new FileReader();
            const base64Promise = new Promise<string>((resolve) => {
                reader.onloadend = () => {
                    const base64 = (reader.result as string).split(',')[1];
                    resolve(base64);
                };
            });
            reader.readAsDataURL(blob);
            const base64Data = await base64Promise;
            await file.write(base64Data, { encoding: 'base64' });
            return file.uri;
        } catch (error) {
            console.error('Download error:', error);
            return null;
        }
    };

    const handleDownload = async () => {
        setActionLoading(true);
        try {
            const fileName = getFileName();
            const response = await fetch(url);
            const blob = await response.blob();
            const file = new File(Paths.document, fileName);

            const reader = new FileReader();
            const base64Promise = new Promise<string>((resolve) => {
                reader.onloadend = () => {
                    const base64 = (reader.result as string).split(',')[1];
                    resolve(base64);
                };
            });
            reader.readAsDataURL(blob);
            const base64Data = await base64Promise;
            await file.write(base64Data, { encoding: 'base64' });

            Toast.show({
                type: 'success',
                text1: 'Downloaded',
                text2: `${fileName} saved successfully`,
            });
        } catch (error) {
            Toast.show({
                type: 'error',
                text1: 'Download Failed',
                text2: 'Could not download the file',
            });
        } finally {
            setActionLoading(false);
        }
    };

    const handlePrint = async () => {
        setActionLoading(true);
        try {
            await Print.printAsync({ uri: url });
        } catch {
            try {
                const localUri = await downloadToCache();
                if (localUri) {
                    await Print.printAsync({ uri: localUri });
                } else {
                    Toast.show({ type: 'error', text1: 'Print Failed' });
                }
            } catch {
                Toast.show({ type: 'error', text1: 'Print Failed' });
            }
        } finally {
            setActionLoading(false);
        }
    };

    const handleShare = async () => {
        setActionLoading(true);
        try {
            const localUri = await downloadToCache();
            if (localUri) {
                const isAvailable = await Sharing.isAvailableAsync();
                if (isAvailable) {
                    await Sharing.shareAsync(localUri, {
                        mimeType: 'application/pdf',
                        dialogTitle: title,
                    });
                } else {
                    Toast.show({ type: 'error', text1: 'Sharing not available' });
                }
            } else {
                Toast.show({ type: 'error', text1: 'Share Failed' });
            }
        } catch {
            Toast.show({ type: 'error', text1: 'Share Failed' });
        } finally {
            setActionLoading(false);
        }
    };

    // Always use Google Docs viewer — Android WebView downloads PDFs instead of rendering them
    const viewerUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`;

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
                        {title}
                    </Text>
                    <View style={{ width: 28 }} />
                </View>

                {/* WebView */}
                <View style={styles.webviewContainer}>
                    {loading && (
                        <View style={[styles.loadingOverlay, isDark && styles.loadingOverlayDark]}>
                            <ActivityIndicator size="large" color="#007AFF" />
                            <Text style={[styles.loadingText, isDark && styles.loadingTextDark]}>
                                Loading document...
                            </Text>
                        </View>
                    )}
                    <WebView
                        source={{ uri: viewerUrl }}
                        style={styles.webview}
                        onLoadStart={() => setLoading(true)}
                        onLoadEnd={() => setLoading(false)}
                        onError={() => {
                            setLoading(false);
                            Toast.show({ type: 'error', text1: 'Failed to load document' });
                        }}
                        javaScriptEnabled
                        domStorageEnabled
                        startInLoadingState={false}
                        scalesPageToFit
                    />
                </View>

                {/* Action Loading Overlay */}
                {actionLoading && (
                    <View style={styles.actionLoadingOverlay}>
                        <ActivityIndicator size="large" color="#fff" />
                    </View>
                )}

                {/* Action Bar */}
                <View style={[styles.actionBar, isDark && styles.actionBarDark]}>
                    <TouchableOpacity style={styles.actionButton} onPress={handleDownload} disabled={actionLoading}>
                        <Ionicons name="download-outline" size={24} color="#007AFF" />
                        <Text style={styles.actionText}>Download</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionButton} onPress={handlePrint} disabled={actionLoading}>
                        <Ionicons name="print-outline" size={24} color="#007AFF" />
                        <Text style={styles.actionText}>Print</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionButton} onPress={handleShare} disabled={actionLoading}>
                        <Ionicons name="share-outline" size={24} color="#007AFF" />
                        <Text style={styles.actionText}>Share</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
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
    webviewContainer: {
        flex: 1,
    },
    webview: {
        flex: 1,
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.9)',
        zIndex: 10,
    },
    loadingOverlayDark: {
        backgroundColor: 'rgba(0,0,0,0.9)',
    },
    loadingText: {
        marginTop: 12,
        fontSize: 14,
        color: '#666',
    },
    loadingTextDark: {
        color: '#aaa',
    },
    actionLoadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.4)',
        zIndex: 20,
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
        paddingHorizontal: 16,
    },
    actionText: {
        fontSize: 12,
        color: '#007AFF',
        fontWeight: '500',
    },
});
