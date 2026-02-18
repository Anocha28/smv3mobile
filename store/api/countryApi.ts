import { apiSlice } from './base';

// Types
export interface Country {
    _id: string;
    name: string;
    countryCode: string;
    phoneCode: string;
    zone: string;
    shipCount: number;
}

export type CountryListResponse = Country[];

export const countryApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getCountryList: builder.query<CountryListResponse, void>({
            query: () => '/country',
            providesTags: ['Country'],
        }),
        createCountry: builder.mutation<Country, { name: string; countryCode: string; phoneCode: string; zone: string }>({
            query: (body) => ({
                url: '/country',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Country'],
        }),
        deleteCountry: builder.mutation<void, string>({
            query: (id) => ({
                url: `/country?id=${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Country'],
        }),
    }),
});

export const {
    useGetCountryListQuery,
    useCreateCountryMutation,
    useDeleteCountryMutation,
} = countryApi;
