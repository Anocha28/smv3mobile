import { useColorScheme } from '@/hooks/use-color-scheme';
import { Stack } from 'expo-router';

export default function ShipmentsLayout() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    return (
        <Stack
            screenOptions={{
                headerStyle: {
                    backgroundColor: isDark ? '#1c1c1e' : '#fff',
                },
                headerTintColor: '#007AFF',
                headerTitleStyle: {
                    color: isDark ? '#fff' : '#1a1a1a',
                },
                headerBackButtonDisplayMode: 'minimal',
            }}
        >
            <Stack.Screen
                name="shipped"
                options={{
                    title: 'Shipped',
                }}
            />
            <Stack.Screen
                name="draft"
                options={{
                    title: 'Draft',
                }}
            />
            <Stack.Screen
                name="pre"
                options={{
                    title: 'Pre-Shipment',
                }}
            />
            <Stack.Screen
                name="status"
                options={{
                    title: 'Status',
                }}
            />
            <Stack.Screen
                name="duty"
                options={{
                    title: 'Duty',
                }}
            />
            <Stack.Screen
                name="sxd"
                options={{
                    title: 'SXD',
                }}
            />
        </Stack>
    );
}
