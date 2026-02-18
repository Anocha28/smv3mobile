import Toast from 'react-native-toast-message';

type ToastType = 'success' | 'error' | 'info';

interface ShowToastOptions {
    type?: ToastType;
    title: string;
    message?: string;
    duration?: number;
}

/**
 * Show a toast notification
 * @param options - Toast options
 */
export const showToast = ({
    type = 'success',
    title,
    message,
    duration = 3000,
}: ShowToastOptions) => {
    Toast.show({
        type,
        text1: title,
        text2: message,
        visibilityTime: duration,
        topOffset: 50,
    });
};

/**
 * Show a success toast
 */
export const showSuccessToast = (title: string, message?: string) => {
    showToast({ type: 'success', title, message });
};

/**
 * Show an error toast
 */
export const showErrorToast = (title: string, message?: string) => {
    showToast({ type: 'error', title, message });
};

/**
 * Show an info toast
 */
export const showInfoToast = (title: string, message?: string) => {
    showToast({ type: 'info', title, message });
};

/**
 * Hide the current toast
 */
export const hideToast = () => {
    Toast.hide();
};
