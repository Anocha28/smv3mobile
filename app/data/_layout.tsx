import { Stack } from 'expo-router';

export default function DataLayout() {
    return (
        <Stack
            screenOptions={{
                headerBackTitle: 'Back',
            }}
        />
    );
}
