import { useColorScheme } from '@/hooks/use-color-scheme';
import { Stack } from 'expo-router';

export default function MenuLayout() {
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
                name="new-draft"
                options={{
                    title: 'New Draft',
                }}
            />
            <Stack.Screen
                name="new-shipment"
                options={{
                    title: 'New Shipment',
                }}
            />
            <Stack.Screen
                name="update-shipment"
                options={{
                    title: 'Update Shipment',
                }}
            />
            <Stack.Screen
                name="add-balance"
                options={{
                    title: 'Add Balance',
                }}
            />
            <Stack.Screen
                name="in-out"
                options={{
                    title: 'In/Out',
                }}
            />
            <Stack.Screen
                name="duty"
                options={{
                    title: 'Duty',
                }}
            />
            <Stack.Screen
                name="approval"
                options={{
                    title: 'Approval',
                }}
            />
            <Stack.Screen
                name="daily"
                options={{
                    title: 'Daily Report',
                }}
            />
            <Stack.Screen
                name="monthly"
                options={{
                    title: 'Monthly Report',
                }}
            />
            <Stack.Screen
                name="dhl-bill"
                options={{
                    title: 'DHL Bill',
                }}
            />
            <Stack.Screen
                name="dhl-invoice"
                options={{
                    title: 'DHL Invoice',
                }}
            />
            <Stack.Screen
                name="dhl-revenue"
                options={{
                    title: 'DHL Revenue',
                }}
            />
            <Stack.Screen
                name="dhl-account"
                options={{
                    title: 'DHL Account',
                }}
            />
            <Stack.Screen
                name="accounting-account"
                options={{
                    title: 'Accounting Account',
                }}
            />
        </Stack>
    );
}
