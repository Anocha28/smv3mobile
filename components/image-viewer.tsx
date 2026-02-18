import { Ionicons } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    FlatList,
    Image,
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import {
    Gesture,
    GestureDetector,
    GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface ImageItem {
    id: string;
    image: string;
    name?: string;
}

interface ImageViewerProps {
    images: ImageItem[];
    initialIndex?: number;
    visible: boolean;
    onClose: () => void;
}

interface ZoomableImageProps {
    uri: string;
    rotation: number;
    onZoomChange?: (isZoomed: boolean) => void;
}

function ZoomableImage({ uri, rotation, onZoomChange }: ZoomableImageProps) {
    const scale = useSharedValue(1);
    const savedScale = useSharedValue(1);
    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);
    const savedTranslateX = useSharedValue(0);
    const savedTranslateY = useSharedValue(0);

    const pinchGesture = Gesture.Pinch()
        .onUpdate((e) => {
            scale.value = savedScale.value * e.scale;
        })
        .onEnd(() => {
            if (scale.value < 1) {
                scale.value = withSpring(1);
                savedScale.value = 1;
                translateX.value = withSpring(0);
                translateY.value = withSpring(0);
                savedTranslateX.value = 0;
                savedTranslateY.value = 0;
                onZoomChange?.(false);
            } else if (scale.value > 4) {
                scale.value = withSpring(4);
                savedScale.value = 4;
                onZoomChange?.(true);
            } else {
                savedScale.value = scale.value;
                onZoomChange?.(scale.value > 1);
            }
        });

    // Pan gesture for moving zoomed image
    const panGesture = Gesture.Pan()
        .minPointers(1)
        .maxPointers(1)
        .activeOffsetX([-10, 10])
        .activeOffsetY([-10, 10])
        .onUpdate((e) => {
            if (savedScale.value > 1) {
                translateX.value = savedTranslateX.value + e.translationX;
                translateY.value = savedTranslateY.value + e.translationY;
            }
        })
        .onEnd(() => {
            if (savedScale.value > 1) {
                savedTranslateX.value = translateX.value;
                savedTranslateY.value = translateY.value;
            }
        });

    const doubleTapGesture = Gesture.Tap()
        .numberOfTaps(2)
        .onEnd(() => {
            if (scale.value > 1) {
                scale.value = withSpring(1);
                savedScale.value = 1;
                translateX.value = withSpring(0);
                translateY.value = withSpring(0);
                savedTranslateX.value = 0;
                savedTranslateY.value = 0;
                onZoomChange?.(false);
            } else {
                scale.value = withSpring(2);
                savedScale.value = 2;
                onZoomChange?.(true);
            }
        });

    // Combine all gestures - pan is exclusive to prevent FlatList scroll when zoomed
    const composedGesture = Gesture.Simultaneous(
        pinchGesture,
        Gesture.Exclusive(panGesture, doubleTapGesture)
    );

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [
            { translateX: translateX.value },
            { translateY: translateY.value },
            { scale: scale.value },
            { rotate: `${rotation}deg` },
        ],
    }));

    return (
        <GestureDetector gesture={composedGesture}>
            <Animated.View style={[styles.imageContainer, animatedStyle]}>
                <Image
                    source={{ uri }}
                    style={styles.fullImage}
                    resizeMode="contain"
                />
            </Animated.View>
        </GestureDetector>
    );
}

export default function ImageViewer({
    images,
    initialIndex = 0,
    visible,
    onClose,
}: ImageViewerProps) {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [rotation, setRotation] = useState(0);
    const [isLoading, setIsLoading] = useState(false);

    // Reset state when modal opens
    React.useEffect(() => {
        if (visible) {
            setCurrentIndex(initialIndex);
            setRotation(0);
        }
    }, [visible, initialIndex]);

    const handlePrevious = () => {
        if (currentIndex > 0) {
            setCurrentIndex(currentIndex - 1);
            setRotation(0);
        }
    };

    const handleNext = () => {
        if (currentIndex < images.length - 1) {
            setCurrentIndex(currentIndex + 1);
            setRotation(0);
        }
    };

    const handleRotateLeft = () => {
        setRotation((prev) => prev - 90);
    };

    const handleRotateRight = () => {
        setRotation((prev) => prev + 90);
    };

    const handleDownload = async () => {
        try {
            setIsLoading(true);
            const { status } = await MediaLibrary.requestPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Required', 'Please grant permission to save images to your gallery.');
                return;
            }

            const currentImage = images[currentIndex];
            const filename = `shipment_image_${Date.now()}.jpg`;

            // Download file using new expo-file-system API
            const response = await fetch(currentImage.image);
            const blob = await response.blob();
            const file = new File(Paths.cache, filename);

            // Convert blob to base64 and write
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

            await MediaLibrary.saveToLibraryAsync(file.uri);
            Alert.alert('Success', 'Image saved to gallery!');
        } catch (error) {
            Alert.alert('Error', 'Failed to save image. Please try again.');
            console.error('Download error:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleShare = async () => {
        try {
            setIsLoading(true);
            const currentImage = images[currentIndex];
            const filename = `shipment_image_${Date.now()}.jpg`;

            // Download file using fetch
            const response = await fetch(currentImage.image);
            const blob = await response.blob();
            const file = new File(Paths.cache, filename);

            // Convert blob to base64 and write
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

            const isAvailable = await Sharing.isAvailableAsync();
            if (isAvailable) {
                await Sharing.shareAsync(file.uri);
            } else {
                Alert.alert('Error', 'Sharing is not available on this device.');
            }
        } catch (error) {
            Alert.alert('Error', 'Failed to share image. Please try again.');
            console.error('Share error:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => {
        setRotation(0);
        setCurrentIndex(initialIndex);
        onClose();
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={handleClose}
            statusBarTranslucent
        >
            <GestureHandlerRootView style={styles.container}>
                <View style={styles.overlay}>
                    {/* Header Toolbar */}
                    <View style={styles.toolbar}>
                        <TouchableOpacity
                            style={styles.toolbarButton}
                            onPress={handleClose}
                        >
                            <Ionicons name="close" size={28} color="#fff" />
                        </TouchableOpacity>

                        <Text style={styles.counter}>
                            {currentIndex + 1} of {images.length}
                        </Text>

                        <View style={styles.toolbarActions}>
                            <TouchableOpacity
                                style={styles.toolbarButton}
                                onPress={handleRotateLeft}
                            >
                                <Ionicons name="refresh" size={24} color="#fff" style={{ transform: [{ scaleX: -1 }] }} />
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.toolbarButton}
                                onPress={handleRotateRight}
                            >
                                <Ionicons name="refresh" size={24} color="#fff" />
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.toolbarButton}
                                onPress={handleDownload}
                                disabled={isLoading}
                            >
                                <Ionicons name="download-outline" size={24} color="#fff" />
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.toolbarButton}
                                onPress={handleShare}
                                disabled={isLoading}
                            >
                                <Ionicons name="share-outline" size={24} color="#fff" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Loading Overlay */}
                    {isLoading && (
                        <View style={styles.loadingOverlay}>
                            <ActivityIndicator size="large" color="#fff" />
                        </View>
                    )}

                    {/* Image with Navigation Arrows */}
                    <View style={styles.imageArea}>
                        {/* Previous Arrow */}
                        {images.length > 1 && currentIndex > 0 && (
                            <TouchableOpacity
                                style={[styles.navArrow, styles.navArrowLeft]}
                                onPress={handlePrevious}
                            >
                                <Ionicons name="chevron-back" size={32} color="#fff" />
                            </TouchableOpacity>
                        )}

                        {/* Current Image */}
                        <View style={styles.slide}>
                            <ZoomableImage
                                uri={images[currentIndex]?.image}
                                rotation={rotation}
                            />
                        </View>

                        {/* Next Arrow */}
                        {images.length > 1 && currentIndex < images.length - 1 && (
                            <TouchableOpacity
                                style={[styles.navArrow, styles.navArrowRight]}
                                onPress={handleNext}
                            >
                                <Ionicons name="chevron-forward" size={32} color="#fff" />
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* Thumbnail Strip */}
                    {images.length > 1 && (
                        <SafeAreaView edges={['bottom']} style={styles.thumbnailContainer}>
                            <FlatList
                                data={images}
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.thumbnailStrip}
                                keyExtractor={(item) => `thumb-${item.id}`}
                                renderItem={({ item, index }) => (
                                    <TouchableOpacity
                                        onPress={() => {
                                            setCurrentIndex(index);
                                            setRotation(0);
                                        }}
                                        activeOpacity={0.7}
                                    >
                                        <Image
                                            source={{ uri: item.image }}
                                            style={[
                                                styles.thumbnail,
                                                index === currentIndex && styles.thumbnailActive,
                                            ]}
                                        />
                                    </TouchableOpacity>
                                )}
                            />
                        </SafeAreaView>
                    )}
                </View>
            </GestureHandlerRootView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.95)',
    },
    toolbar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 60,
        paddingHorizontal: 16,
        paddingBottom: 16,
        zIndex: 10,
    },
    toolbarButton: {
        padding: 8,
    },
    toolbarActions: {
        flexDirection: 'row',
        gap: 8,
    },
    counter: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    slide: {
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT - 200,
        justifyContent: 'center',
        alignItems: 'center',
    },
    imageContainer: {
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT - 200,
    },
    fullImage: {
        width: '100%',
        height: '100%',
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 20,
    },
    thumbnailContainer: {
        paddingBottom: 10,
    },
    thumbnailStrip: {
        paddingHorizontal: 16,
        gap: 8,
    },
    thumbnail: {
        width: 60,
        height: 60,
        borderRadius: 8,
        opacity: 0.5,
    },
    thumbnailActive: {
        opacity: 1,
        borderWidth: 2,
        borderColor: '#fff',
    },
    imageArea: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    navArrow: {
        position: 'absolute',
        top: '45%',
        zIndex: 10,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        borderRadius: 24,
        padding: 8,
    },
    navArrowLeft: {
        left: 16,
    },
    navArrowRight: {
        right: 16,
    },
});
