import { useMetaMask } from '../hooks/useMetaMask';

interface MetaMaskConnectProps {
  onConnected: (account: string) => void;
}

export function MetaMaskConnect({ onConnected }: MetaMaskConnectProps) {
  const { 
    account, 
    isConnected, 
    loading, 
    error, 
    connect, 
    disconnect,
    isMetaMaskInstalled 
  } = useMetaMask();

  const handleConnect = async () => {
    console.log('🦊 Connecting to MetaMask...');
    const result = await connect();
    console.log('🦊 Connection result:', result);
    
    if (result?.account) {
      console.log('✅ Connected! Account:', result.account);
      onConnected(result.account);
    } else {
      console.log('❌ No account returned');
    }
  };

  if (isConnected && account) {
    return (
      <div className="metamask-connected">
        <div className="wallet-info">
          <span className="wallet-icon">🦊</span>
          <div>
            <p className="wallet-label">Connected Wallet</p>
            <p className="wallet-address">
              {account.slice(0, 6)}...{account.slice(-4)}
            </p>
          </div>
        </div>
        <button onClick={disconnect} className="disconnect-button">
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <div className="metamask-connect">
      <div className="metamask-hero">
        <span className="metamask-logo">🦊</span>
        <h1>Typing Race</h1>
        <p className="subtitle">Connect your wallet to start racing!</p>
      </div>

      {error && (
        <div className="error-message">
          <span>⚠️</span>
          <p>{error}</p>
        </div>
      )}

      {!isMetaMaskInstalled ? (
        <div className="metamask-install">
          <p>MetaMask is not installed</p>
          <a 
            href="https://metamask.io/download/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="install-button"
          >
            <span>🦊</span>
            Install MetaMask
          </a>
        </div>
      ) : (
        <button 
          onClick={handleConnect} 
          disabled={loading}
          className="metamask-button"
        >
          {loading ? (
            <>
              <span className="spinner">⏳</span>
              Connecting...
            </>
          ) : (
            <>
              <span className="metamask-icon">🦊</span>
              Connect MetaMask
            </>
          )}
        </button>
      )}

      <div className="metamask-features">
        <div className="feature">
          <span>🔒</span>
          <p>Secure wallet authentication</p>
        </div>
        <div className="feature">
          <span>⚡</span>
          <p>No passwords required</p>
        </div>
        <div className="feature">
          <span>🌐</span>
          <p>Web3 native experience</p>
        </div>
      </div>

      <div className="metamask-help">
        <p className="help-text">
          New to Web3? <a href="https://metamask.io/faqs/" target="_blank" rel="noopener noreferrer">Learn more about MetaMask</a>
        </p>
      </div>
    </div>
  );
}
