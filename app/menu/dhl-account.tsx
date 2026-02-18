import { useColorScheme } from '@/hooks/use-color-scheme';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function DhlAccountScreen() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    return (
        <View style={styles.container}>
            <Text style={styles.title}>DHL Account</Text>
            <Text style={styles.subtitle}>Unbilled shipments per DHL account</Text>
        </View>
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: isDark ? '#000' : '#f8f9fa',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 8,
        color: isDark ? '#fff' : '#1a1a1a',
    },
    subtitle: {
        fontSize: 16,
        color: isDark ? '#999' : '#666',
    },
});
