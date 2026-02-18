import * as SecureStore from 'expo-secure-store';

const AUTH_TOKEN_KEY = 'auth_token';
const USER_DATA_KEY = 'user_data';
const API_URL_KEY = 'api_url';

/**
 * Secure Storage utility for persisting sensitive auth data
 * Uses iOS Keychain / Android Keystore for encryption
 */

// Token operations
export async function saveToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
}

export async function getToken(): Promise<string | null> {
    return await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
}

export async function deleteToken(): Promise<void> {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
}

// User data operations
export async function saveUserData(user: object): Promise<void> {
    await SecureStore.setItemAsync(USER_DATA_KEY, JSON.stringify(user));
}

export async function getUserData<T>(): Promise<T | null> {
    const data = await SecureStore.getItemAsync(USER_DATA_KEY);
    if (data) {
        try {
            return JSON.parse(data) as T;
        } catch {
            return null;
        }
    }
    return null;
}

export async function deleteUserData(): Promise<void> {
    await SecureStore.deleteItemAsync(USER_DATA_KEY);
}

// Clear all auth data
export async function clearAuthStorage(): Promise<void> {
    await Promise.all([deleteToken(), deleteUserData()]);
}

// API URL operations
export async function saveApiUrl(url: string): Promise<void> {
    await SecureStore.setItemAsync(API_URL_KEY, url);
}

export async function getApiUrl(): Promise<string | null> {
    return await SecureStore.getItemAsync(API_URL_KEY);
}

export async function deleteApiUrl(): Promise<void> {
    await SecureStore.deleteItemAsync(API_URL_KEY);
}
