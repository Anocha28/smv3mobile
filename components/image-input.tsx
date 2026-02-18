import { Ionicons } from '@expo/vector-icons';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';

export interface DraftImage {
    id: string;
    image: string; // Temporary URI for display
    file: string;  // Base64 string for upload
    name?: string;
}

interface ImageInputProps {
    images: DraftImage[];
    onChange: (images: DraftImage[]) => void;
}

export default function ImageInput({ images, onChange }: ImageInputProps) {
    const colorScheme = useColorScheme();

    const isDark = colorScheme === 'dark';
    const styles = getStyles(isDark);
    const [loading, setLoading] = useState(false);

    const generateId = () => {
        const d = Math.floor(1000 + Math.random() * 9000);
        const f = Math.floor(100 + Math.random() * 900);
        return `D${d}F${f}`;
    };

    const processImage = async (uri: string) => {
        try {
            setLoading(true);

            // 1. Chain the actions using the context
            // Note: You might need to update the context URI if it changes
            const context = ImageManipulator.manipulate(uri);
            const result = await context
                .resize({ width: 1200 })
                .renderAsync();

            // 2. Save the result with compression and base64
            const savedFile = await result.saveAsync({
                compress: 0.7,
                format: SaveFormat.JPEG, // Use SaveFormat from your imports
                base64: true
            });

            if (!savedFile.base64) {
                throw new Error('Failed to convert image to base64');
            }

            const newImage: DraftImage = {
                id: generateId(),
                image: savedFile.uri,
                file: savedFile.base64,
                name: `img_${Date.now()}.jpg`,
            };

            onChange([...images, newImage]);
        } catch (error) {
            console.error('Image processing error:', error);
            Alert.alert('Error', 'Failed to process image');
        } finally {
            setLoading(false);
        }
    };

    const pickImage = async (useCamera: boolean) => {
        try {
            let result;
            if (useCamera) {
                const { status } = await ImagePicker.requestCameraPermissionsAsync();
                if (status !== 'granted') {
                    Alert.alert('Permission needed', 'Camera permission is required to take photos');
                    return;
                }
                result = await ImagePicker.launchCameraAsync({
                    mediaTypes: ["images"] as any, // Cast to any to avoid type check issues if version differs
                    // mediaTypes: ImagePicker.MediaTypeOptions.Images, // Correct usage if types aligned
                    quality: 1,
                });
            } else {
                const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
                if (status !== 'granted') {
                    Alert.alert('Permission needed', 'Gallery permission is required to select images');
                    return;
                }
                result = await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ["images"] as any,
                    quality: 1,
                    allowsMultipleSelection: true,
                });
            }

            if (!result.canceled && result.assets && result.assets.length > 0) {
                setLoading(true);
                // Process sequentially to avoid memory spikes
                for (const asset of result.assets) {
                    await processImage(asset.uri);
                }
            }
        } catch (error) {
            console.error('Image picker error:', error);
            Alert.alert('Error', 'Failed to pick image');
            setLoading(false);
        }
    };

    const handleRemoveImage = (id: string) => {
        onChange(images.filter(img => img.id !== id));
    };

    const showOptions = () => {
        Alert.alert(
            'Add Image',
            'Choose a source',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Take Photo', onPress: () => pickImage(true) },
                { text: 'Choose from Gallery', onPress: () => pickImage(false) },
            ]
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.label}>Images</Text>
                <Text style={styles.count}>{images.length} selected</Text>
            </View>

            <View style={styles.grid}>
                <TouchableOpacity
                    style={[styles.addButton, loading && styles.disabledButton]}
                    onPress={showOptions}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color={isDark ? '#fff' : '#666'} />
                    ) : (
                        <Ionicons name="camera-outline" size={32} color={isDark ? '#fff' : '#666'} />
                    )}
                    <Text style={styles.addButtonText}>Add</Text>
                </TouchableOpacity>

                {images.map((img) => (
                    <View key={img.id} style={styles.imageContainer}>
                        <Image source={{ uri: img.image }} style={styles.thumbnail} />
                        <TouchableOpacity
                            style={styles.removeButton}
                            onPress={() => handleRemoveImage(img.id)}
                        >
                            <Ionicons name="close-circle" size={20} color="#FF3B30" />
                        </TouchableOpacity>
                    </View>
                ))}
            </View>
        </View>
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        marginBottom: 16,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    label: {
        fontSize: 16,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
    },
    count: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    addButton: {
        width: 100,
        height: 100,
        borderRadius: 12,
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: isDark ? '#38383a' : '#ddd',
        borderStyle: 'dashed',
    },
    disabledButton: {
        opacity: 0.5,
    },
    addButtonText: {
        marginTop: 4,
        fontSize: 14,
        color: isDark ? '#999' : '#666',
    },
    imageContainer: {
        width: 100,
        height: 100,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: isDark ? '#2c2c2e' : '#f0f0f0',
        position: 'relative',
    },
    thumbnail: {
        width: '100%',
        height: '100%',
    },
    removeButton: {
        position: 'absolute',
        top: 4,
        right: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.8)',
        borderRadius: 10,
        zIndex: 1,
    },
});
