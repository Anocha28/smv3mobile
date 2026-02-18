import { useColorScheme } from '@/hooks/use-color-scheme';
import React, { useMemo } from 'react';
import {
    StyleSheet,
    Switch,
    Text,
    TextInput,
    View,
} from 'react-native';

interface ShipmentNoteProps {
    content: string;
    onContentChange: (value: string) => void;
    showLabel: boolean;
    onShowLabelChange: (value: boolean) => void;
}

export default function ShipmentNote({
    content,
    onContentChange,
    showLabel,
    onShowLabelChange,
}: ShipmentNoteProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    return (
        <View style={styles.container}>
            <Text style={styles.headerTitle}>Note</Text>

            <View style={styles.inputWrapper}>
                <TextInput
                    style={styles.textInput}
                    value={content}
                    onChangeText={onContentChange}
                    placeholder="Write a note..."
                    placeholderTextColor={isDark ? '#555' : '#aaa'}
                    maxLength={300}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                />
                <Text style={styles.charCount}>
                    {content.length}/300
                </Text>
            </View>

            <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Show In Pre Label</Text>
                <Switch
                    value={showLabel}
                    onValueChange={onShowLabelChange}
                    trackColor={{ false: isDark ? '#3a3a3c' : '#e5e5ea', true: '#34C759' }}
                    thumbColor="#fff"
                />
            </View>
        </View>
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e1e1e1',
        padding: 16,
        gap: 12,
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    inputWrapper: {
        gap: 4,
    },
    textInput: {
        minHeight: 80,
        backgroundColor: isDark ? '#2c2c2e' : '#f8f9fa',
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingTop: 12,
        paddingBottom: 12,
        fontSize: 15,
        color: isDark ? '#fff' : '#1a1a1a',
        borderWidth: 1,
        borderColor: isDark ? '#444' : '#ddd',
    },
    charCount: {
        fontSize: 12,
        color: isDark ? '#666' : '#999',
        textAlign: 'right',
    },
    switchRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    switchLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: isDark ? '#ccc' : '#333',
    },
});
