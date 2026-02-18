import { apiSlice } from './base';

export interface Agent {
    _id: string;
    name: string;
    code: string;
    location: string;
    balance: {
        amount: number;
    };
    sale: {
        _id: string;
        name: string;
        code: string;
        bankAssociate: string;
    };
}

export const agentApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        searchAgents: builder.query<{ agentNameList: Agent[] }, { searchKey: string; saleId?: string }>({
            query: ({ searchKey, saleId = '' }) => ({
                url: '/account/agent/names',
                params: { searchKey, saleId },
            }),
        }),
    }),
});

export const { useSearchAgentsQuery } = agentApi;
