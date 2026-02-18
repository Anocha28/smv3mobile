import { useColorScheme } from '@/hooks/use-color-scheme';
import { Agent, useSearchAgentsQuery } from '@/store/api/agentApi';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface AgentSearchComponentProps {
    onSelect: (agent: Agent | null) => void;
    selectedAgentId?: string | null;
}

export default function AgentSearchComponent({ onSelect, selectedAgentId }: AgentSearchComponentProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const styles = useMemo(() => getStyles(isDark), [isDark]);

    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);

    // Debounce logic
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 500); // 500ms debounce

        return () => {
            clearTimeout(handler);
        };
    }, [searchTerm]);

    const { data, isFetching } = useSearchAgentsQuery(
        { searchKey: debouncedSearchTerm },
        { skip: !debouncedSearchTerm || !!selectedAgent }
    );

    const searchResults = data?.agentNameList;

    const handleSelect = (agent: Agent) => {
        setSelectedAgent(agent);
        onSelect(agent);
        setSearchTerm(''); // Clear search term after selection
    };

    const handleRemove = () => {
        setSelectedAgent(null);
        onSelect(null);
    };

    if (selectedAgent) {
        return (
            <View style={styles.selectedContainer}>
                <View style={styles.agentInfo}>
                    <Text style={styles.agentName}>{selectedAgent.name}</Text>
                    <Text style={styles.agentDetails}>
                        {selectedAgent.code} | {selectedAgent.location}
                    </Text>
                    <Text style={styles.saleInfo}>
                        Sale: {selectedAgent.sale.name}
                    </Text>
                    <Text style={styles.balanceInfo}>
                        Current Balance: {selectedAgent.balance?.amount?.toFixed(2) ?? '0.00'}
                    </Text>
                </View>
                <TouchableOpacity onPress={handleRemove} style={styles.removeButton}>
                    <Ionicons name="close-circle" size={24} color="#FF3B30" />
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.searchContainer}>
                <Ionicons
                    name="search"
                    size={20}
                    color={isDark ? '#999' : '#666'}
                    style={styles.searchIcon}
                />
                <TextInput
                    style={styles.input}
                    value={searchTerm}
                    onChangeText={setSearchTerm}
                    placeholder="Search agent name or code..."
                    placeholderTextColor={isDark ? '#555' : '#aaa'}
                    autoCapitalize="none"
                />
                {isFetching && (
                    <ActivityIndicator
                        size="small"
                        color={isDark ? '#fff' : '#007AFF'}
                        style={styles.loadingIndicator}
                    />
                )}
            </View>

            {/* Results List - only show if typing and no agent selected */}
            {!selectedAgent && searchResults && searchResults.length > 0 && (
                <ScrollView
                    style={styles.resultsContainer}
                    keyboardShouldPersistTaps="handled"
                    nestedScrollEnabled={true}
                >
                    {searchResults.map((agent) => (
                        <TouchableOpacity
                            key={agent._id}
                            style={styles.resultItem}
                            onPress={() => handleSelect(agent)}
                        >
                            <View>
                                <Text style={styles.resultName}>{agent.name}</Text>
                                <Text style={styles.resultMeta}>
                                    {agent.code} • {agent.location}
                                </Text>
                            </View>
                            <View style={styles.saleBadge}>
                                <Text style={styles.saleText}>{agent.sale.name}</Text>
                            </View>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            )}

            {!selectedAgent && debouncedSearchTerm && !isFetching && searchResults?.length === 0 && (
                <Text style={styles.noResultsText}>No agents found</Text>
            )}
        </View>
    );
}

const getStyles = (isDark: boolean) => StyleSheet.create({
    container: {
        marginBottom: 16,
        zIndex: 10, // Ensure dropdown is above other elements
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: isDark ? '#1c1c1e' : '#f0f0f0',
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 50,
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e1e1e1',
    },
    searchIcon: {
        marginRight: 8,
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: isDark ? '#fff' : '#1a1a1a',
        height: '100%',
    },
    loadingIndicator: {
        marginLeft: 8,
    },
    resultsContainer: {
        marginTop: 8,
        backgroundColor: isDark ? '#1c1c1e' : '#fff',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: isDark ? '#333' : '#e1e1e1',
        overflow: 'hidden',
        maxHeight: 250,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    resultItem: {
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: isDark ? '#333' : '#f0f0f0',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    resultName: {
        fontSize: 16,
        fontWeight: '500',
        color: isDark ? '#fff' : '#1a1a1a',
        marginBottom: 2,
    },
    resultMeta: {
        fontSize: 14,
        color: isDark ? '#999' : '#666',
    },
    saleBadge: {
        backgroundColor: isDark ? '#333' : '#eef2ff',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    saleText: {
        fontSize: 12,
        color: isDark ? '#aaa' : '#4f46e5',
        fontWeight: '500',
    },
    noResultsText: {
        marginTop: 8,
        textAlign: 'center',
        color: isDark ? '#666' : '#999',
        fontSize: 14,
    },
    // Selected State Styles
    selectedContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: isDark ? '#1c1c1e' : '#f8f9fa',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#007AFF',
        padding: 16,
        marginBottom: 16,
    },
    agentInfo: {
        flex: 1,
    },
    agentName: {
        fontSize: 18,
        fontWeight: '600',
        color: isDark ? '#fff' : '#1a1a1a',
        marginBottom: 4,
    },
    agentDetails: {
        fontSize: 14,
        color: isDark ? '#ccc' : '#444',
        marginBottom: 2,
    },
    saleInfo: {
        fontSize: 13,
        color: isDark ? '#888' : '#666',
        fontStyle: 'italic',
        marginBottom: 2,
    },
    balanceInfo: {
        fontSize: 14,
        fontWeight: '600',
        color: isDark ? '#4ade80' : '#16a34a', // Green color indicating money
    },
    removeButton: {
        padding: 4,
    },
});
