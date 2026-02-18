import {
    clearAuthStorage,
    getToken,
    getUserData,
    saveToken,
    saveUserData,
} from '@/lib/secureStorage';
import type { User } from '@/store/api/apiSlice';
import { UserType } from '@/types/userTypes';
import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';

interface AuthState {
    user: User | null;
    token: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    isHydrated: boolean;
}

const initialState: AuthState = {
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,
    isHydrated: false,
};

// Async thunk to hydrate auth state from secure storage on app start
export const hydrateAuth = createAsyncThunk('auth/hydrate', async () => {
    const [token, user] = await Promise.all([
        getToken(),
        getUserData<User>(),
    ]);
    return { token, user };
});

// Async thunk to login and persist credentials
export const loginAndPersist = createAsyncThunk(
    'auth/loginAndPersist',
    async ({ user, token }: { user: User; token: string }) => {
        await Promise.all([saveToken(token), saveUserData(user)]);
        return { user, token };
    }
);

// Async thunk to logout and clear storage
export const logoutAndClear = createAsyncThunk('auth/logoutAndClear', async () => {
    await clearAuthStorage();
});

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        setCredentials: (
            state,
            action: PayloadAction<{ user: User; token: string }>
        ) => {
            state.user = action.payload.user;
            state.token = action.payload.token;
            state.isAuthenticated = true;
        },
        logout: (state) => {
            state.user = null;
            state.token = null;
            state.isAuthenticated = false;
        },
        setToken: (state, action: PayloadAction<string>) => {
            state.token = action.payload;
        },
    },
    extraReducers: (builder) => {
        // Hydrate auth from secure storage
        builder
            .addCase(hydrateAuth.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(hydrateAuth.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isHydrated = true;
                if (action.payload.token && action.payload.user) {
                    state.token = action.payload.token;
                    state.user = action.payload.user;
                    state.isAuthenticated = true;
                }
            })
            .addCase(hydrateAuth.rejected, (state) => {
                state.isLoading = false;
                state.isHydrated = true;
            });

        // Login and persist
        builder
            .addCase(loginAndPersist.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(loginAndPersist.fulfilled, (state, action) => {
                state.isLoading = false;
                state.user = action.payload.user;
                state.token = action.payload.token;
                state.isAuthenticated = true;
            })
            .addCase(loginAndPersist.rejected, (state) => {
                state.isLoading = false;
            });

        // Logout and clear storage
        builder
            .addCase(logoutAndClear.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(logoutAndClear.fulfilled, (state) => {
                state.isLoading = false;
                state.user = null;
                state.token = null;
                state.isAuthenticated = false;
            })
            .addCase(logoutAndClear.rejected, (state) => {
                state.isLoading = false;
            });
    },
});

export const { setCredentials, logout, setToken } = authSlice.actions;
export default authSlice.reducer;

// Selectors
export const selectCurrentUser = (state: { auth: AuthState }) => state.auth.user;
export const selectIsAuthenticated = (state: { auth: AuthState }) => state.auth.isAuthenticated;
export const selectToken = (state: { auth: AuthState }) => state.auth.token;
export const selectIsAuthLoading = (state: { auth: AuthState }) => state.auth.isLoading;
export const selectIsHydrated = (state: { auth: AuthState }) => state.auth.isHydrated;
export const selectUserType = (state: { auth: AuthState }): UserType | undefined =>
    state.auth.user?.userType as UserType | undefined;
export const selectIsAdmin = (state: { auth: AuthState }): boolean =>
    state.auth.user?.isAdmin ?? false;


