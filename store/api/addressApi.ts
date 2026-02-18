import { apiSlice } from './base';

// Types
export interface Address {
    _id: string;
    name: string;
    company: string;
    countrycode?: string;
    country: string;
    address: string;
    address2?: string;
    address3?: string;
    postalcode?: string;
    city: string;
    stateProvince?: string;
    district?: string;
    email?: string;
    phonecode: string;
    phone: string;
    createdAt?: string;
    typeCode: 'Receiver' | 'Shipper';
    shipCode: 'International' | 'Domestic';
    shipCount: number;
    // agents field is excluded from list view
}

export interface GetAddressListParams {
    searchKey?: string;
    pageNum?: number;
    pageLimit?: number;
    typeCode?: 'Receiver' | 'Shipper' | '';
    shipCode?: 'International' | 'Domestic' | '';
}

export interface GetAddressListResponse {
    addressList: Address[];
    page: number;
    pageTotal: number;
    addressTotal: number;
}

// Thai Address Data Structure
export interface ThaiAddressDistrict {
    name: string;
    postal: number;
}

export interface ThaiAddressCity {
    name: string;
    districts: ThaiAddressDistrict[];
}

export interface ThaiAddressProvince {
    name: string;
    cities: ThaiAddressCity[];
}

export type ThaiAddressDataResponse = ThaiAddressProvince[];

export interface CreateAddressRequest {
    name: string;
    company: string;
    countrycode: string;
    country: string;
    address: string;
    address2?: string;
    address3?: string;
    postalcode?: string;
    city: string;
    stateProvince?: string;
    district?: string;
    email?: string;
    phonecode: string;
    phone: string;
    typeCode: 'Receiver' | 'Shipper';
    shipCode: 'International' | 'Domestic';
}

export interface DefaultShipper {
    id: string;
    name: string;
    company: string;
    address: string;
    address2?: string;
    address3?: string;
    city: string;
    district?: string;
    stateProvince?: string;
    country: string;
    postalcode?: string;
    countrycode?: string;
    email?: string;
    phone: string;
    phonecode: string;
    isDefault?: boolean;
}

export interface SearchShipperParams {
    searchKey?: string;
    pageNum?: number;
    pageLimit?: number;
    shipCode: string;
    agentId?: string;
}

export interface SearchShipperResponse {
    addressShipperList: Address[];
    addressShipperTotal: number;
    addressShipperPage: number;
    addressShipperPageTotal: number;
}

export interface SearchReceiverResponse {
    addressReceiverList: Address[];
    addressReceiverTotal: number;
    addressReceiverPage: number;
    addressReceiverPageTotal: number;
}

export interface PreviousReceiverParams {
    agentId: string;
    searchKey?: string;
    pageNum?: number;
    pageLimit?: number;
}

export interface PreviousReceiverResponse {
    addressList: Address[];
    addressTotal: number;
    page: number;
    pageTotal: number;
}

export const addressApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getAddressList: builder.query<GetAddressListResponse, GetAddressListParams>({
            query: ({ searchKey, pageNum = 1, pageLimit = 20, typeCode, shipCode }) => {
                const params = new URLSearchParams();
                if (searchKey) params.append('searchKey', searchKey);
                params.append('pageNum', pageNum.toString());
                params.append('pageLimit', pageLimit.toString());
                if (typeCode) params.append('typeCode', typeCode);
                if (shipCode) params.append('shipCode', shipCode);
                return `/address?${params.toString()}`;
            },
            providesTags: ['Address'],
        }),
        getDefaultShippers: builder.query<DefaultShipper[], void>({
            query: () => '/address/defaultshippers',
            providesTags: ['Address'],
        }),
        searchShippers: builder.query<SearchShipperResponse, SearchShipperParams>({
            query: ({ searchKey = '', pageNum = 1, pageLimit = 20, shipCode, agentId = '' }) => {
                const params = new URLSearchParams();
                params.append('searchKey', searchKey);
                params.append('pageNum', pageNum.toString());
                params.append('pageLimit', pageLimit.toString());
                params.append('shipCode', shipCode);
                params.append('agentId', agentId);
                return `/address/shippers?${params.toString()}`;
            },
            providesTags: ['Address'],
        }),
        searchReceivers: builder.query<SearchReceiverResponse, SearchShipperParams>({
            query: ({ searchKey = '', pageNum = 1, pageLimit = 20, shipCode, agentId = '' }) => {
                const params = new URLSearchParams();
                params.append('searchKey', searchKey);
                params.append('pageNum', pageNum.toString());
                params.append('pageLimit', pageLimit.toString());
                params.append('shipCode', shipCode);
                params.append('agentId', agentId);
                return `/address/receivers?${params.toString()}`;
            },
            providesTags: ['Address'],
        }),
        getPreviousReceivers: builder.query<PreviousReceiverResponse, PreviousReceiverParams>({
            query: ({ agentId, searchKey = '', pageNum = 1, pageLimit = 20 }) => {
                const params = new URLSearchParams();
                params.append('searchKey', searchKey);
                params.append('pageNum', pageNum.toString());
                params.append('pageLimit', pageLimit.toString());
                return `/address/previousreceivers/${agentId}?${params.toString()}`;
            },
            providesTags: ['Address'],
        }),
        createAddress: builder.mutation<Address, CreateAddressRequest>({
            query: (body) => ({
                url: '/address',
                method: 'POST',
                body,
            }),
            invalidatesTags: ['Address'],
        }),
        deleteAddress: builder.mutation<void, string>({
            query: (id) => ({
                url: `/address?id=${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Address'],
        }),
        validateAddress: builder.query<string[], { countryCode: string; postalCode: string }>({
            query: ({ countryCode, postalCode }) => `/address/validate?countryCode=${countryCode}&postalCode=${postalCode}`,
        }),
        getThaiAddressData: builder.query<ThaiAddressDataResponse, void>({
            query: () => '/address/thaiaddressdata',
        }),
    }),
});

export const {
    useGetAddressListQuery,
    useGetDefaultShippersQuery,
    useLazySearchShippersQuery,
    useLazySearchReceiversQuery,
    useLazyGetPreviousReceiversQuery,
    useCreateAddressMutation,
    useDeleteAddressMutation,
    useLazyValidateAddressQuery,
    useGetThaiAddressDataQuery,
} = addressApi;
