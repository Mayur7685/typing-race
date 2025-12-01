import { useState, useCallback } from 'react';

interface MetaMaskState {
  account: string | null;
  chainId: string | null;
  isConnected: boolean;
  error: string | null;
  loading: boolean;
}

declare global {
  interface Window {
    ethereum?: any;
  }
}

export function useMetaMask() {
  const [state, setState] = useState<MetaMaskState>({
    account: null,
    chainId: null,
    isConnected: false,
    error: null,
    loading: false,
  });

  const checkMetaMaskInstalled = useCallback(() => {
    if (typeof window.ethereum === 'undefined') {
      setState(prev => ({
        ...prev,
        error: 'MetaMask is not installed. Please install MetaMask to continue.',
      }));
      return false;
    }
    return true;
  }, []);

  const connect = useCallback(async () => {
    if (!checkMetaMaskInstalled()) {
      return null;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      // Request account access
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });

      if (accounts.length === 0) {
        throw new Error('No accounts found');
      }

      const account = accounts[0];

      // Get chain ID
      const chainId = await window.ethereum.request({
        method: 'eth_chainId',
      });

      setState({
        account,
        chainId,
        isConnected: true,
        error: null,
        loading: false,
      });

      // Listen for account changes
      window.ethereum.on('accountsChanged', (accounts: string[]) => {
        if (accounts.length === 0) {
          disconnect();
        } else {
          setState(prev => ({ ...prev, account: accounts[0] }));
        }
      });

      // Listen for chain changes
      window.ethereum.on('chainChanged', (chainId: string) => {
        setState(prev => ({ ...prev, chainId }));
      });

      return { account, chainId };
    } catch (err: any) {
      const errorMessage = err.code === 4001 
        ? 'Connection rejected. Please approve the connection to continue.'
        : err.message || 'Failed to connect to MetaMask';

      setState(prev => ({
        ...prev,
        error: errorMessage,
        loading: false,
      }));

      return null;
    }
  }, [checkMetaMaskInstalled]);

  const disconnect = useCallback(() => {
    setState({
      account: null,
      chainId: null,
      isConnected: false,
      error: null,
      loading: false,
    });
  }, []);

  const signMessage = useCallback(async (message: string) => {
    if (!state.account) {
      throw new Error('No account connected');
    }

    try {
      const signature = await window.ethereum.request({
        method: 'personal_sign',
        params: [message, state.account],
      });

      return signature;
    } catch (err: any) {
      throw new Error(err.message || 'Failed to sign message');
    }
  }, [state.account]);

  return {
    ...state,
    connect,
    disconnect,
    signMessage,
    isMetaMaskInstalled: typeof window.ethereum !== 'undefined',
  };
}
