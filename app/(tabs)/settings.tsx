import ApiSettingsModal from '@/components/api-settings-modal';
import { ThemeMode, useTheme } from '@/contexts/theme-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAppDispatch, useAppSelector } from '@/store';
import { logoutAndClear, selectCurrentUser } from '@/store/slices/authSlice';
import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

export default function SettingsScreen() {
    const dispatch = useAppDispatch();
    const user = useAppSelector(selectCurrentUser);
    const { themeMode, setThemeMode } = useTheme();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [showAccountSheet, setShowAccountSheet] = useState(false);
    const [showApiSettings, setShowApiSettings] = useState(false);
    const [showThemePicker, setShowThemePicker] = useState(false);

    const themeOptions: { mode: ThemeMode; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
        { mode: 'light', label: 'Light', icon: 'sunny-outline' },
        { mode: 'dark', label: 'Dark', icon: 'moon-outline' },
        { mode: 'auto', label: 'System', icon: 'phone-portrait-outline' },
    ];

    const getThemeLabel = () => {
        const option = themeOptions.find(o => o.mode === themeMode);
        return option?.label || 'System';
    };

    const handleLogout = async () => {
        Alert.alert(
            'Logout',
            'Are you sure you want to logout?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Logout',
                    style: 'destructive',
                    onPress: async () => {
                        setIsLoggingOut(true);
                        try {
                            await dispatch(logoutAndClear()).unwrap();
                        } catch (error) {
                            Alert.alert('Error', 'Failed to logout. Please try again.');
                        } finally {
                            setIsLoggingOut(false);
                        }
                    },
                },
            ]
        );
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    };

    return (
        <View style={styles.container}>
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
                {/* Settings Menu */}
                <View style={styles.menuSection}>
                    <Text style={styles.sectionTitle}>General</Text>
                    <View style={styles.menuCard}>
                        <MenuItem
                            icon="person-outline"
                            label={user ? user.name : 'Account Information'}
                            onPress={() => setShowAccountSheet(true)}
                            isDark={isDark}
                        />
                        <MenuItem
                            icon="server-outline"
                            label="API Settings"
                            onPress={() => setShowApiSettings(true)}
                            isLast
                            isDark={isDark}
                        />
                    </View>
                </View>

                {/* Appearance Section */}
                <View style={styles.menuSection}>
                    <Text style={styles.sectionTitle}>Appearance</Text>
                    <View style={styles.menuCard}>
                        <MenuItem
                            icon="color-palette-outline"
                            label="Theme"
                            value={getThemeLabel()}
                            onPress={() => setShowThemePicker(true)}
                            isLast
                            isDark={isDark}
                        />
                    </View>
                </View>
            </ScrollView>

            {/* Logout Button */}
            <View style={styles.logoutSection}>
                <TouchableOpacity
                    style={[styles.logoutButton, isLoggingOut && styles.logoutButtonDisabled]}
                    onPress={handleLogout}
                    disabled={isLoggingOut}
                    activeOpacity={0.8}
                >
                    {isLoggingOut ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.logoutButtonText}>Logout</Text>
                    )}
                </TouchableOpacity>
            </View>

            {/* Account Information Bottom Sheet */}
            <Modal
                visible={showAccountSheet}
                transparent
                animationType="slide"
                onRequestClose={() => setShowAccountSheet(false)}
            >
                <View style={styles.sheetOverlay}>
                    <TouchableOpacity
                        style={styles.sheetBackdrop}
                        activeOpacity={1}
                        onPress={() => setShowAccountSheet(false)}
                    />
                    <View style={styles.sheetContent}>
                        <View style={styles.sheetHandle} />
                        <View style={styles.sheetHeader}>
                            <Text style={styles.sheetTitle}>Account Information</Text>
                            <TouchableOpacity onPress={() => setShowAccountSheet(false)}>
                                <Ionicons name="close" size={24} color={isDark ? '#999' : '#666'} />
                            </TouchableOpacity>
                        </View>

                        {user ? (
                            <ScrollView style={styles.sheetBody}>
                                <InfoRow label="Name" value={user.name} isDark={isDark} />
                                <InfoRow label="Email" value={user.email} isDark={isDark} />
                                <InfoRow label="Phone" value={user.phone} isDark={isDark} />
                                <InfoRow label="User Type" value={user.userType} isDark={isDark} />
                                <InfoRow label="Admin" value={user.isAdmin ? 'Yes' : 'No'} isDark={isDark} />
                                <InfoRow label="Status" value={user.isSuspended ? 'Suspended' : 'Active'} isDark={isDark} />
                                <InfoRow label="Member Since" value={formatDate(user.createdAt)} isLast isDark={isDark} />
                            </ScrollView>
                        ) : (
                            <View style={styles.sheetBody}>
                                <Text style={styles.noDataText}>No user data available</Text>
                            </View>
                        )}
                    </View>
                </View>
            </Modal>

            {/* Theme Picker Modal */}
            <Modal
                visible={showThemePicker}
                transparent
                animationType="slide"
                onRequestClose={() => setShowThemePicker(false)}
            >
                <View style={styles.sheetOverlay}>
                    <TouchableOpacity
                        style={styles.sheetBackdrop}
                        activeOpacity={1}
                        onPress={() => setShowThemePicker(false)}
                    />
                    <View style={styles.themePickerContent}>
                        <View style={styles.sheetHandle} />
                        <View style={styles.sheetHeader}>
                            <Text style={styles.sheetTitle}>Choose Theme</Text>
                            <TouchableOpacity onPress={() => setShowThemePicker(false)}>
                                <Ionicons name="close" size={24} color={isDark ? '#999' : '#666'} />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.themeOptions}>
                            {themeOptions.map((option) => (
                                <TouchableOpacity
                                    key={option.mode}
                                    style={[
                                        styles.themeOption,
                                        themeMode === option.mode && styles.themeOptionActive
                                    ]}
                                    onPress={() => {
                                        setThemeMode(option.mode);
                                        setShowThemePicker(false);
                                    }}
                                >
                                    <View style={[
                                        styles.themeIconContainer,
                                        themeMode === option.mode && styles.themeIconContainerActive
                                    ]}>
                                        <Ionicons
                                            name={option.icon}
                                            size={28}
                                            color={themeMode === option.mode ? '#007AFF' : (isDark ? '#999' : '#666')}
                                        />
                                    </View>
                                    <Text style={[
                                        styles.themeLabel,
                                        themeMode === option.mode && styles.themeLabelActive
                                    ]}>
                                        {option.label}
                                    </Text>
                                    {themeMode === option.mode && (
                                        <Ionicons name="checkmark-circle" size={20} color="#007AFF" />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                </View>
            </Modal>

            {/* API Settings Bottom Sheet */}
            <ApiSettingsModal
                visible={showApiSettings}
                onClose={() => setShowApiSettings(false)}
            />
        </View>
    );
}

// Menu Item Component
function MenuItem({
    icon,
    label,
    value,
    onPress,
    isLast = false,
    isDark = false
}: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    value?: string;
    onPress: () => void;
    isLast?: boolean;
    isDark?: boolean;
}) {
    return (
        <TouchableOpacity
            style={[
                menuItemStyles.menuItem,
                { backgroundColor: isDark ? '#1c1c1e' : '#fff' },
                !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: isDark ? '#38383a' : '#E5E5EA' }
            ]}
            onPress={onPress}
            activeOpacity={0.6}
        >
            <View style={menuItemStyles.menuItemLeft}>
                <Ionicons name={icon} size={22} color="#007AFF" />
                <Text style={[menuItemStyles.menuItemLabel, { color: isDark ? '#fff' : '#1a1a1a' }]}>{label}</Text>
            </View>
            <View style={menuItemStyles.menuItemRight}>
                {value && <Text style={menuItemStyles.menuItemValue}>{value}</Text>}
                <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
            </View>
        </TouchableOpacity>
    );
}

// Info Row Component
function InfoRow({ label, value, isLast = false, isDark = false }: { label: string; value: string; isLast?: boolean; isDark?: boolean }) {
    return (
        <View style={[
            infoRowStyles.infoRow,
            !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: isDark ? '#38383a' : '#E5E5EA' }
        ]}>
            <Text style={[infoRowStyles.infoLabel, { color: isDark ? '#999' : '#666' }]}>{label}</Text>
            <Text style={[infoRowStyles.infoValue, { color: isDark ? '#fff' : '#1a1a1a' }]}>{value}</Text>
        </View>
    );
}

const menuItemStyles = StyleSheet.create({
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        paddingHorizontal: 16,
    },
    menuItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    menuItemLabel: {
        fontSize: 16,
    },
    menuItemRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    menuItemValue: {
        fontSize: 14,
        color: '#999',
    },
});

const infoRowStyles = StyleSheet.create({
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 14,
    },
    infoLabel: {
        fontSize: 15,
    },
    infoValue: {
        fontSize: 15,
        fontWeight: '500',
        textAlign: 'right',
        flex: 1,
        marginLeft: 16,
    },
});

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#f8f9fa',
    },
    scrollView: {
        flex: 1,
    },
    contentContainer: {
        padding: 20,
    },
    menuSection: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: isDark ? '#999' : '#666',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 8,
        marginLeft: 4,
    },
    menuCard: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: isDark ? 0.3 : 0.05,
        shadowRadius: 4,
        elevation: 1,
    },
    logoutSection: {
        padding: 20,
        paddingBottom: 30,
    },
    logoutButton: {
        backgroundColor: '#FF3B30',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 56,
    },
    logoutButtonDisabled: {
        backgroundColor: '#ff8a84',
    },
    logoutButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '600',
    },
    // Bottom Sheet Styles
    sheetOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    sheetBackdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
    },
    sheetContent: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: '70%',
        paddingBottom: 40,
    },
    sheetHandle: {
        width: 36,
        height: 5,
        backgroundColor: isDark ? '#48484a' : '#E0E0E0',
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
        borderBottomColor: isDark ? '#38383a' : '#f0f0f0',
    },
    sheetTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    sheetBody: {
        paddingHorizontal: 20,
        paddingTop: 8,
    },
    noDataText: {
        fontSize: 15,
        color: '#999',
        textAlign: 'center',
        padding: 20,
    },
    // Theme Picker Styles
    themePickerContent: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingBottom: 40,
    },
    themeOptions: {
        paddingHorizontal: 20,
        gap: 12,
    },
    themeOption: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: isDark ? '#2c2c2e' : '#f8f9fa',
        borderRadius: 12,
        gap: 12,
    },
    themeOptionActive: {
        backgroundColor: isDark ? '#1c3a5f' : '#E3F2FF',
        borderWidth: 2,
        borderColor: '#007AFF',
    },
    themeIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: isDark ? '#3a3a3c' : '#fff',
        justifyContent: 'center',
        alignItems: 'center',
    },
    themeIconContainerActive: {
        backgroundColor: isDark ? '#1c3a5f' : '#E3F2FF',
    },
    themeLabel: {
        flex: 1,
        fontSize: 16,
        fontWeight: '500',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    themeLabelActive: {
        color: '#007AFF',
        fontWeight: '600',
    },
});
