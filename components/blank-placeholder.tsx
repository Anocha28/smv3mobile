import { StyleSheet, Text, View } from 'react-native';

interface BlankPlaceholderProps {
    title?: string;
    subtitle?: string;
}

/**
 * Placeholder component for Agent and Sale users
 * Shows a simple "Coming Soon" message
 */
export default function BlankPlaceholder({
    title = 'Coming Soon',
    subtitle = 'This feature is not available for your account type.',
}: BlankPlaceholderProps) {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#000',
        padding: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 10,
        color: '#fff',
    },
    subtitle: {
        fontSize: 16,
        color: '#888',
        textAlign: 'center',
    },
});
