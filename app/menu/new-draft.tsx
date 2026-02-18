import { showErrorToast, showSuccessToast } from '@/lib/toast';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import ImageInput, { DraftImage as InputDraftImage } from '@/components/image-input';
import { DRAFT_LOCATIONS } from '@/constants/draft';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useCreateDraftMutation } from '@/store/api/apiSlice';

export default function NewDraftScreen() {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);
    const insets = useSafeAreaInsets();

    const [createDraft, { isLoading }] = useCreateDraftMutation();

    const [images, setImages] = useState<InputDraftImage[]>([]);
    const [note, setNote] = useState('');
    const [location, setLocation] = useState<string>(DRAFT_LOCATIONS[0]);
    const [customLocation, setCustomLocation] = useState('');
    const [showLocationModal, setShowLocationModal] = useState(false);

    const handleCreate = async () => {
        if (images.length === 0) {
            showErrorToast('Required', 'Please add at least one image');
            return;
        }

        const finalLocation = location === 'Other' ? customLocation.trim() : location;
        if (!finalLocation) {
            showErrorToast('Required', 'Please specify a location');
            return;
        }

        try {
            // Generate a random code for the draft
            const draftCode = `DRF${Math.floor(100000 + Math.random() * 900000)}`;

            const payload = {
                imageList: images.map(img => ({
                    id: img.id,     // "D" + 4 digits + "F" + 3 digits
                    image: img.image, // Temporary URL
                    file: `data:image/jpeg;base64,${img.file}`,   // Base64 string
                    name: img.name || `img_${Date.now()}.jpg`,
                })),
                note: note.trim(),
                code: draftCode,
                location: finalLocation,
            };

            await createDraft(payload).unwrap();

            showSuccessToast('Success', 'Draft created successfully');
            router.back();
        } catch (error) {
            console.error('Create draft error:', error);
            showErrorToast('Error', 'Failed to create draft. Please try again.');
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['left', 'right']}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
            >
                <ScrollView contentContainerStyle={styles.content}>
                    <View style={styles.section}>
                        <ImageInput images={images} onChange={setImages} />
                    </View>

                    <View style={styles.section}>
                        <Text style={styles.label}>Location</Text>
                        <View style={styles.locationContainer}>
                            {DRAFT_LOCATIONS.map((loc) => (
                                <TouchableOpacity
                                    key={loc}
                                    style={[
                                        styles.locationChip,
                                        location === loc && styles.locationChipSelected
                                    ]}
                                    onPress={() => setLocation(loc)}
                                >
                                    <Text style={[
                                        styles.locationChipText,
                                        location === loc && styles.locationChipTextSelected
                                    ]}>
                                        {loc}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        {location === 'Other' && (
                            <TextInput
                                style={styles.input}
                                placeholder="Enter location"
                                placeholderTextColor="#999"
                                value={customLocation}
                                onChangeText={setCustomLocation}
                            />
                        )}
                    </View>

                    <View style={styles.section}>
                        <Text style={styles.label}>Note</Text>
                        <TextInput
                            style={[styles.input, styles.textArea]}
                            placeholder="Add a note..."
                            placeholderTextColor="#999"
                            value={note}
                            onChangeText={setNote}
                            multiline
                            maxLength={300}
                            textAlignVertical="top"
                        />
                        <Text style={styles.charCount}>{note.length}/300</Text>
                    </View>
                </ScrollView>

                <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
                    <TouchableOpacity
                        style={[styles.submitButton, isLoading && styles.disabledButton]}
                        onPress={handleCreate}
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.submitButtonText}>Create Draft</Text>
                        )}
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: isDark ? '#000' : '#f8f9fa',
    },
    content: {
        padding: 16,
    },
    section: {
        marginBottom: 24,
    },
    label: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
        marginBottom: 12,
    },
    input: {
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        padding: 12,
        fontSize: 16,
        color: isDark ? '#fff' : '#1a1a1a',
        borderWidth: 1,
        borderColor: isDark ? '#38383a' : '#e0e0e0',
    },
    textArea: {
        height: 100,
    },
    charCount: {
        textAlign: 'right',
        fontSize: 12,
        color: isDark ? '#666' : '#999',
        marginTop: 4,
    },
    locationContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 12,
    },
    locationChip: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderWidth: 1,
        borderColor: isDark ? '#38383a' : '#ddd',
    },
    locationChipSelected: {
        backgroundColor: '#007AFF',
        borderColor: '#007AFF',
    },
    locationChipText: {
        fontSize: 14,
        color: isDark ? '#ccc' : '#666',
    },
    locationChipTextSelected: {
        color: '#fff',
        fontWeight: '600',
    },
    footer: {
        padding: 16,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderTopWidth: 1,
        borderTopColor: isDark ? '#38383a' : '#e0e0e0',
    },
    submitButton: {
        backgroundColor: '#007AFF',
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
    },
    disabledButton: {
        opacity: 0.7,
    },
    submitButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
});
