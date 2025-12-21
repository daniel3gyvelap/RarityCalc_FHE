import { ConnectButton } from '@rainbow-me/rainbowkit';
import '@rainbow-me/rainbowkit/styles.css';
import React, { useEffect, useState } from "react";
import { getContractReadOnly, getContractWithSigner } from "./components/useContract";
import "./App.css";
import { useAccount } from 'wagmi';
import { useFhevm, useEncrypt, useDecrypt } from '../fhevm-sdk/src';

interface NFTData {
  id: string;
  name: string;
  rarity: string;
  traits: number;
  timestamp: number;
  creator: string;
  publicValue1: number;
  publicValue2: number;
  isVerified?: boolean;
  decryptedValue?: number;
  encryptedValueHandle?: string;
}

const App: React.FC = () => {
  const { address, isConnected } = useAccount();
  const [loading, setLoading] = useState(true);
  const [nfts, setNfts] = useState<NFTData[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingNft, setCreatingNft] = useState(false);
  const [transactionStatus, setTransactionStatus] = useState<{ visible: boolean; status: "pending" | "success" | "error"; message: string; }>({ 
    visible: false, 
    status: "pending", 
    message: "" 
  });
  const [newNftData, setNewNftData] = useState({ name: "", rarity: "", traits: "" });
  const [selectedNft, setSelectedNft] = useState<NFTData | null>(null);
  const [decryptedData, setDecryptedData] = useState<number | null>(null);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [contractAddress, setContractAddress] = useState("");
  const [fhevmInitializing, setFhevmInitializing] = useState(false);
  const [showConnectPrompt, setShowConnectPrompt] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterVerified, setFilterVerified] = useState(false);
  const [sortBy, setSortBy] = useState("newest");

  const { initialize, isInitialized } = useFhevm();
  const { encrypt, isEncrypting } = useEncrypt();
  const { verifyDecryption, isDecrypting: fheIsDecrypting } = useDecrypt();

  useEffect(() => {
    const initFhevmAfterConnection = async () => {
      if (!isConnected) return;
      if (isInitialized) return;
      if (fhevmInitializing) return;
      try {
        setFhevmInitializing(true);
        await initialize();
      } catch (error) {
        console.error('Failed to initialize FHEVM:', error);
        setTransactionStatus({ 
          visible: true, 
          status: "error", 
          message: "FHEVM initialization failed." 
        });
        setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      } finally {
        setFhevmInitializing(false);
      }
    };
    initFhevmAfterConnection();
  }, [isConnected, isInitialized, initialize, fhevmInitializing]);

  useEffect(() => {
    const loadDataAndContract = async () => {
      try {
        await loadData();
        if (isConnected) {
          const contract = await getContractReadOnly();
          if (contract) setContractAddress(await contract.getAddress());
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };
    loadDataAndContract();
  }, [isConnected]);

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      const contract = await getContractReadOnly();
      if (!contract) {
        setNfts([]);
        return;
      }
      const businessIds = await contract.getAllBusinessIds();
      const nftsList: NFTData[] = [];
      for (const businessId of businessIds) {
        try {
          const businessData = await contract.getBusinessData(businessId);
          nftsList.push({
            id: businessId,
            name: businessData.name,
            rarity: businessId,
            traits: Number(businessData.publicValue1) || 0,
            timestamp: Number(businessData.timestamp),
            creator: businessData.creator,
            publicValue1: Number(businessData.publicValue1) || 0,
            publicValue2: Number(businessData.publicValue2) || 0,
            isVerified: businessData.isVerified,
            decryptedValue: Number(businessData.decryptedValue) || 0
          });
        } catch (e) {
          console.error('Error loading business data:', e);
        }
      }
      setNfts(nftsList);
    } catch (e) {
      console.error('Failed to load data from blockchain:', e);
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Failed to load data" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      setNfts([]);
    } finally { 
      setIsRefreshing(false); 
    }
  };

  const handleCreateClick = () => {
    if (!isConnected) {
      setShowConnectPrompt(true);
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Connect wallet to create" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    if (!isInitialized || fhevmInitializing) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Wait for FHEVM initialization" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    setShowCreateModal(true);
  };

  const createNft = async () => {
    if (!isConnected || !address) { 
      setTransactionStatus({ visible: true, status: "error", message: "Connect wallet first" });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return; 
    }
    if (!isInitialized) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "FHEVM not initialized" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    setCreatingNft(true);
    setTransactionStatus({ visible: true, status: "pending", message: "Creating with FHE..." });
    try {
      const contract = await getContractWithSigner();
      if (!contract) throw new Error("No contract");
      const rarityValue = parseInt(newNftData.rarity) || 0;
      const businessId = `nft-${Date.now()}`;
      const encryptedResult = await encrypt(contractAddress, address, rarityValue);
      const tx = await contract.createBusinessData(
        businessId,
        newNftData.name,
        encryptedResult.encryptedData,
        encryptedResult.proof,
        parseInt(newNftData.traits) || 0,
        0,
        "NFT Rarity Data"
      );
      setTransactionStatus({ visible: true, status: "pending", message: "Waiting for confirmation..." });
      await tx.wait();
      setTransactionStatus({ visible: true, status: "success", message: "Created successfully!" });
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 2000);
      await loadData();
      setShowCreateModal(false);
      setNewNftData({ name: "", rarity: "", traits: "" });
    } catch (e: any) {
      const errorMessage = e.message?.includes("user rejected transaction") 
        ? "Transaction rejected" 
        : "Submission failed";
      setTransactionStatus({ visible: true, status: "error", message: errorMessage });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
    } finally { 
      setCreatingNft(false); 
    }
  };

  const handleDecryptClick = async (businessId: string) => {
    if (!isConnected) {
      setShowConnectPrompt(true);
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Connect wallet to decrypt" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null;
    }
    if (!isInitialized) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "FHEVM not initialized" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null;
    }
    return await decryptData(businessId);
  };

  const decryptData = async (businessId: string): Promise<number | null> => {
    if (!isConnected || !address) { 
      setTransactionStatus({ visible: true, status: "error", message: "Connect wallet first" });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null; 
    }
    setIsDecrypting(true);
    try {
      const contractRead = await getContractReadOnly();
      if (!contractRead) return null;
      const businessData = await contractRead.getBusinessData(businessId);
      if (businessData.isVerified) {
        const storedValue = Number(businessData.decryptedValue) || 0;
        setTransactionStatus({ 
          visible: true, 
          status: "success", 
          message: "Already verified" 
        });
        setTimeout(() => {
          setTransactionStatus({ visible: false, status: "pending", message: "" });
        }, 2000);
        return storedValue;
      }
      const contractWrite = await getContractWithSigner();
      if (!contractWrite) return null;
      const encryptedValueHandle = await contractRead.getEncryptedValue(businessId);
      const result = await verifyDecryption(
        [encryptedValueHandle],
        contractAddress,
        (abiEncodedClearValues: string, decryptionProof: string) => 
          contractWrite.verifyDecryption(businessId, abiEncodedClearValues, decryptionProof)
      );
      setTransactionStatus({ visible: true, status: "pending", message: "Verifying..." });
      const clearValue = result.decryptionResult.clearValues[encryptedValueHandle];
      await loadData();
      setTransactionStatus({ visible: true, status: "success", message: "Decrypted!" });
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 2000);
      return Number(clearValue);
    } catch (e: any) { 
      if (e.message?.includes("Data already verified")) {
        setTransactionStatus({ 
          visible: true, 
          status: "success", 
          message: "Already verified" 
        });
        setTimeout(() => {
          setTransactionStatus({ visible: false, status: "pending", message: "" });
        }, 2000);
        await loadData();
        return null;
      }
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Decryption failed" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null; 
    } finally { 
      setIsDecrypting(false); 
    }
  };

  const handleAvailabilityCheck = async () => {
    try {
      const contract = await getContractReadOnly();
      if (!contract) return;
      const available = await contract.isAvailable();
      if (available) {
        setTransactionStatus({ visible: true, status: "success", message: "Availability check successful" });
        setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 2000);
      }
    } catch (e) {
      console.error('Availability check failed:', e);
    }
  };

  const filteredAndSortedNfts = nfts
    .filter(nft => 
      nft.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
      (!filterVerified || nft.isVerified)
    )
    .sort((a, b) => {
      if (sortBy === "newest") return b.timestamp - a.timestamp;
      if (sortBy === "oldest") return a.timestamp - b.timestamp;
      if (sortBy === "rarity") {
        const aRarity = a.isVerified ? (a.decryptedValue || 0) : 0;
        const bRarity = b.isVerified ? (b.decryptedValue || 0) : 0;
        return bRarity - aRarity;
      }
      return 0;
    });

  const stats = {
    total: nfts.length,
    verified: nfts.filter(n => n.isVerified).length,
    totalTraits: nfts.reduce((sum, nft) => sum + nft.traits, 0),
    avgRarity: nfts.length > 0 ? nfts.filter(n => n.isVerified).reduce((sum, nft) => sum + (nft.decryptedValue || 0), 0) / nfts.filter(n => n.isVerified).length : 0
  };

  if (loading) return (
    <div className="loading-screen">
      <div className="fhe-spinner"></div>
      <p>Loading Rarity Calculator...</p>
    </div>
  );

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="logo">
          <h1>Private NFT Rarity</h1>
        </div>
        <div className="header-actions">
          <button 
            onClick={handleAvailabilityCheck} 
            className="check-btn"
          >
            Check Availability
          </button>
          <button 
            onClick={handleCreateClick} 
            className={`create-btn ${!isConnected || !isInitialized ? 'disabled' : ''}`}
          >
            + New NFT
          </button>
          <div className="wallet-connect-wrapper">
            <ConnectButton accountStatus="address" chainStatus="icon" showBalance={false}/>
          </div>
        </div>
      </header>

      {!isConnected && (
        <div className="connection-banner">
          <div className="banner-content">
            <span className="banner-icon">🔐</span>
            <div className="banner-text">
              <strong>Connect Wallet</strong> to enable FHE operations
            </div>
            <button 
              className="banner-close" 
              onClick={() => setShowConnectPrompt(false)}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {showConnectPrompt && (
        <div className="modal-overlay">
          <div className="connect-prompt-modal">
            <div className="modal-header">
              <h2>Connect Wallet</h2>
              <button onClick={() => setShowConnectPrompt(false)} className="close-modal">&times;</button>
            </div>
            <div className="modal-body">
              <div className="connect-icon">🔐</div>
              <h3>Wallet Required</h3>
              <p>Connect wallet to use FHE features</p>
              <div className="wallet-connect-center">
                <ConnectButton accountStatus="address" chainStatus="icon" showBalance={false}/>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowConnectPrompt(false)} className="cancel-btn">Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="main-content-container">
        <div className="dashboard-section">
          <h2>NFT Rarity Statistics</h2>
          <div className="dashboard-panels">
            <div className="panel glass-panel">
              <h3>Total NFTs</h3>
              <div className="stat-value">{stats.total}</div>
            </div>
            <div className="panel glass-panel">
              <h3>Verified</h3>
              <div className="stat-value">{stats.verified}/{stats.total}</div>
            </div>
            <div className="panel glass-panel">
              <h3>Avg Rarity</h3>
              <div className="stat-value">{stats.avgRarity.toFixed(1)}</div>
            </div>
            <div className="panel glass-panel">
              <h3>Total Traits</h3>
              <div className="stat-value">{stats.totalTraits}</div>
            </div>
          </div>

          <div className="panel glass-panel full-width">
            <h3>Rarity Distribution</h3>
            <div className="rarity-chart">
              {nfts.filter(n => n.isVerified).map((nft, idx) => (
                <div 
                  key={idx} 
                  className="chart-bar" 
                  style={{ 
                    height: `${(nft.decryptedValue || 0) * 2}px`,
                    background: `linear-gradient(0deg, #4facfe, #00f2fe)`
                  }}
                  title={`${nft.name}: ${nft.decryptedValue}`}
                ></div>
              ))}
            </div>
          </div>
        </div>

        <div className="nfts-section">
          <div className="section-header">
            <h2>NFT Collection</h2>
            <div className="controls">
              <input 
                type="text" 
                placeholder="Search NFTs..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
              <select 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value)}
                className="sort-select"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="rarity">Rarity</option>
              </select>
              <label className="filter-label">
                <input 
                  type="checkbox" 
                  checked={filterVerified}
                  onChange={(e) => setFilterVerified(e.target.checked)}
                />
                Verified Only
              </label>
              <button 
                onClick={loadData} 
                className="refresh-btn" 
                disabled={isRefreshing}
              >
                {isRefreshing ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          </div>

          <div className="nfts-list">
            {filteredAndSortedNfts.length === 0 ? (
              <div className="no-nfts">
                <p>No NFTs found</p>
                <button 
                  className={`create-btn ${!isConnected || !isInitialized ? 'disabled' : ''}`}
                  onClick={handleCreateClick}
                >
                  {!isConnected ? "Connect to Create" : "Create First NFT"}
                </button>
              </div>
            ) : filteredAndSortedNfts.map((nft, index) => (
              <div 
                className={`nft-item ${selectedNft?.id === nft.id ? "selected" : ""} ${nft.isVerified ? "verified" : ""}`} 
                key={index}
                onClick={() => setSelectedNft(nft)}
              >
                <div className="nft-title">{nft.name}</div>
                <div className="nft-meta">
                  <span>Traits: {nft.traits}</span>
                  <span>{new Date(nft.timestamp * 1000).toLocaleDateString()}</span>
                </div>
                <div className="nft-status">
                  Status: {nft.isVerified ? "✅ Verified" : "🔒 Encrypted"}
                  {nft.isVerified && nft.decryptedValue && (
                    <span className="verified-amount">Rarity: {nft.decryptedValue}</span>
                  )}
                </div>
                <div className="nft-creator">Creator: {nft.creator.substring(0, 6)}...{nft.creator.substring(38)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showCreateModal && (
        <ModalCreateNft 
          onSubmit={createNft} 
          onClose={() => setShowCreateModal(false)} 
          creating={creatingNft} 
          nftData={newNftData} 
          setNftData={setNewNftData}
          isEncrypting={isEncrypting}
        />
      )}

      {selectedNft && (
        <NftDetailModal 
          nft={selectedNft} 
          onClose={() => { 
            setSelectedNft(null); 
            setDecryptedData(null); 
          }} 
          decryptedData={decryptedData} 
          isDecrypting={isDecrypting || fheIsDecrypting} 
          decryptData={() => handleDecryptClick(selectedNft.id)}
          isConnected={isConnected}
          isFhevmInitialized={isInitialized && !fhevmInitializing}
        />
      )}

      {transactionStatus.visible && (
        <div className="transaction-modal">
          <div className="transaction-content">
            <div className={`transaction-icon ${transactionStatus.status}`}>
              {transactionStatus.status === "pending" && <div className="fhe-spinner"></div>}
              {transactionStatus.status === "success" && <div className="success-icon">✓</div>}
              {transactionStatus.status === "error" && <div className="error-icon">✗</div>}
            </div>
            <div className="transaction-message">{transactionStatus.message}</div>
          </div>
        </div>
      )}
    </div>
  );
};

const ModalCreateNft: React.FC<{
  onSubmit: () => void; 
  onClose: () => void; 
  creating: boolean;
  nftData: any;
  setNftData: (data: any) => void;
  isEncrypting: boolean;
}> = ({ onSubmit, onClose, creating, nftData, setNftData, isEncrypting }) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'rarity') {
      const intValue = value.replace(/[^\d]/g, '');
      setNftData({ ...nftData, [name]: intValue });
    } else {
      setNftData({ ...nftData, [name]: value });
    }
  };

  return (
    <div className="modal-overlay">
      <div className="create-nft-modal">
        <div className="modal-header">
          <h2>New NFT Rarity</h2>
          <button onClick={onClose} className="close-modal">&times;</button>
        </div>
        <div className="modal-body">
          <div className="fhe-notice">
            <strong>FHE Encryption</strong>
            <p>Rarity will be encrypted with FHE (Integer only)</p>
          </div>
          <div className="form-group">
            <label>NFT Name *</label>
            <input 
              type="text" 
              name="name" 
              value={nftData.name} 
              onChange={handleChange} 
              placeholder="Enter name..." 
            />
          </div>
          <div className="form-group">
            <label>Rarity Score (Integer) *</label>
            <input 
              type="number" 
              name="rarity" 
              value={nftData.rarity} 
              onChange={handleChange} 
              placeholder="Enter rarity..." 
              step="1"
              min="0"
            />
            <div className="data-type-label">FHE Encrypted</div>
          </div>
          <div className="form-group">
            <label>Traits Count *</label>
            <input 
              type="number" 
              min="1" 
              name="traits" 
              value={nftData.traits} 
              onChange={handleChange} 
              placeholder="Enter traits..." 
            />
            <div className="data-type-label">Public Data</div>
          </div>
        </div>
        <div className="modal-footer">
          <button onClick={onClose} className="cancel-btn">Cancel</button>
          <button 
            onClick={onSubmit} 
            disabled={creating || isEncrypting || !nftData.name || !nftData.rarity || !nftData.traits} 
            className="submit-btn"
          >
            {creating || isEncrypting ? "Encrypting..." : "Create NFT"}
          </button>
        </div>
      </div>
    </div>
  );
};

const NftDetailModal: React.FC<{
  nft: NFTData;
  onClose: () => void;
  decryptedData: number | null;
  isDecrypting: boolean;
  decryptData: () => Promise<number | null>;
  isConnected: boolean;
  isFhevmInitialized: boolean;
}> = ({ nft, onClose, decryptedData, isDecrypting, decryptData, isConnected, isFhevmInitialized }) => {
  const handleDecrypt = async () => {
    if (!isConnected) return;
    if (!isFhevmInitialized) return;
    await decryptData();
  };

  return (
    <div className="modal-overlay">
      <div className="nft-detail-modal">
        <div className="modal-header">
          <h2>NFT Details</h2>
          <button onClick={onClose} className="close-modal">&times;</button>
        </div>
        <div className="modal-body">
          <div className="nft-info">
            <div className="info-item">
              <span>NFT Name:</span>
              <strong>{nft.name}</strong>
            </div>
            <div className="info-item">
              <span>Creator:</span>
              <strong>{nft.creator.substring(0, 6)}...{nft.creator.substring(38)}</strong>
            </div>
            <div className="info-item">
              <span>Created:</span>
              <strong>{new Date(nft.timestamp * 1000).toLocaleDateString()}</strong>
            </div>
            <div className="info-item">
              <span>Traits Count:</span>
              <strong>{nft.traits}</strong>
            </div>
          </div>
          <div className="data-section">
            <h3>Encrypted Rarity Score</h3>
            <div className="data-row">
              <div className="data-label">Rarity Value:</div>
              <div className="data-value">
                {nft.isVerified && nft.decryptedValue ? 
                  `${nft.decryptedValue} (Verified)` : 
                  decryptedData !== null ? 
                  `${decryptedData} (Decrypted)` : 
                  "🔒 Encrypted"
                }
              </div>
              {!isConnected ? (
                <button 
                  className="decrypt-btn disabled"
                  title="Connect wallet to decrypt"
                >
                  🔐 Connect
                </button>
              ) : !isFhevmInitialized ? (
                <button 
                  className="decrypt-btn disabled"
                  title="FHEVM initializing..."
                >
                  ⏳
                </button>
              ) : (
                <button 
                  className={`decrypt-btn ${(nft.isVerified || decryptedData !== null) ? 'decrypted' : ''}`}
                  onClick={handleDecrypt} 
                  disabled={isDecrypting}
                >
                  {isDecrypting ? (
                    "🔓 Verifying..."
                  ) : nft.isVerified ? (
                    "✅ Verified"
                  ) : decryptedData !== null ? (
                    "🔄 Re-verify"
                  ) : (
                    "🔓 Verify"
                  )}
                </button>
              )}
            </div>
            <div className="fhe-info">
              <div className="fhe-icon">🔐</div>
              <div>
                <strong>FHE Decryption</strong>
                <p>Encrypted on-chain. Click verify for offline decryption and on-chain verification.</p>
                {!isConnected && (
                  <p className="fhe-warning">Connect wallet for decryption</p>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button onClick={onClose} className="close-btn">Close</button>
          {!nft.isVerified && isConnected && isFhevmInitialized && (
            <button 
              onClick={handleDecrypt} 
              disabled={isDecrypting}
              className="verify-btn"
            >
              {isDecrypting ? "Verifying..." : "Verify"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default App;