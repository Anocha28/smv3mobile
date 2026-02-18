import { getApiUrl, saveApiUrl } from '@/lib/secureStorage';
import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';

interface ApiSettingsState {
    apiUrl: string | null;
    isHydrated: boolean;
    isLoading: boolean;
}

const initialState: ApiSettingsState = {
    apiUrl: null,
    isHydrated: false,
    isLoading: false,
};

// Async thunk to hydrate API URL from secure storage on app start
export const hydrateApiUrl = createAsyncThunk('apiSettings/hydrate', async () => {
    const apiUrl = await getApiUrl();
    return apiUrl;
});

// Async thunk to save API URL to secure storage
export const saveApiUrlAndPersist = createAsyncThunk(
    'apiSettings/saveAndPersist',
    async (url: string) => {
        await saveApiUrl(url);
        return url;
    }
);

const apiSettingsSlice = createSlice({
    name: 'apiSettings',
    initialState,
    reducers: {
        setApiUrl: (state, action: PayloadAction<string>) => {
            state.apiUrl = action.payload;
        },
        clearApiUrl: (state) => {
            state.apiUrl = null;
        },
    },
    extraReducers: (builder) => {
        // Hydrate API URL from secure storage
        builder
            .addCase(hydrateApiUrl.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(hydrateApiUrl.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isHydrated = true;
                if (action.payload) {
                    state.apiUrl = action.payload;
                }
            })
            .addCase(hydrateApiUrl.rejected, (state) => {
                state.isLoading = false;
                state.isHydrated = true;
            });

        // Save API URL
        builder
            .addCase(saveApiUrlAndPersist.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(saveApiUrlAndPersist.fulfilled, (state, action) => {
                state.isLoading = false;
                state.apiUrl = action.payload;
            })
            .addCase(saveApiUrlAndPersist.rejected, (state) => {
                state.isLoading = false;
            });
    },
});

export const { setApiUrl, clearApiUrl } = apiSettingsSlice.actions;
export default apiSettingsSlice.reducer;

// Selectors
export const selectApiUrl = (state: { apiSettings: ApiSettingsState }) => state.apiSettings.apiUrl;
export const selectIsApiSettingsHydrated = (state: { apiSettings: ApiSettingsState }) => state.apiSettings.isHydrated;
export const selectIsApiSettingsLoading = (state: { apiSettings: ApiSettingsState }) => state.apiSettings.isLoading;
