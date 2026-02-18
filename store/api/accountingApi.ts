import { apiSlice } from './base';

export interface AccountingAccount {
    _id: string;
    location: string;
    bankCode: string;
    accountName: string;
    displayName: string;
    __v: number;
}

export const accountingApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getAccountingAccounts: builder.query<AccountingAccount[], void>({
            query: () => ({
                url: '/accountingaccount',
                method: 'GET',
            }),
            providesTags: ['Accounting'],
        }),
    }),
});

export const { useGetAccountingAccountsQuery } = accountingApi;
