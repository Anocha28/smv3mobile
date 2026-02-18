import React, { createContext, ReactNode, useContext } from 'react';

// Easy constant boolean - change this to toggle login state
const IS_USER_LOGGED_IN = true;

interface AuthContextType {
    isLoggedIn: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    return (
        <AuthContext.Provider value={{ isLoggedIn: IS_USER_LOGGED_IN }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
