pragma solidity ^0.8.24;

import { FHE, euint32, externalEuint32 } from "@fhevm/solidity/lib/FHE.sol";
import { ZamaEthereumConfig } from "@fhevm/solidity/config/ZamaConfig.sol";

contract RarityCalc_FHE is ZamaEthereumConfig {
    
    // Struct to store NFT data with encrypted traits
    struct NFTData {
        string tokenURI;                
        euint32 encryptedRarity;        
        uint256 publicTrait1;           
        uint256 publicTrait2;           
        address owner;                 
        uint256 timestamp;              
        uint32 decryptedRarity; 
        bool isVerified; 
    }
    
    // Mapping to store NFT data by token ID
    mapping(uint256 => NFTData) public nftData;
    
    // Array to store all token IDs
    uint256[] public tokenIds;
    
    // Events for NFT creation and decryption verification
    event NFTCreated(uint256 indexed tokenId, address indexed owner);
    event DecryptionVerified(uint256 indexed tokenId, uint32 decryptedRarity);
    
    constructor() ZamaEthereumConfig() {
    }
    
    // Function to create a new NFT with encrypted rarity
    function createNFT(
        uint256 tokenId,
        string calldata tokenURI,
        externalEuint32 encryptedRarity,
        bytes calldata inputProof,
        uint256 publicTrait1,
        uint256 publicTrait2
    ) external {
        require(bytes(nftData[tokenId].tokenURI).length == 0, "NFT already exists");
        
        require(FHE.isInitialized(FHE.fromExternal(encryptedRarity, inputProof)), "Invalid encrypted input");
        
        nftData[tokenId] = NFTData({
            tokenURI: tokenURI,
            encryptedRarity: FHE.fromExternal(encryptedRarity, inputProof),
            publicTrait1: publicTrait1,
            publicTrait2: publicTrait2,
            owner: msg.sender,
            timestamp: block.timestamp,
            decryptedRarity: 0,
            isVerified: false
        });
        
        FHE.allowThis(nftData[tokenId].encryptedRarity);
        FHE.makePubliclyDecryptable(nftData[tokenId].encryptedRarity);
        
        tokenIds.push(tokenId);
        
        emit NFTCreated(tokenId, msg.sender);
    }
    
    // Function to verify the decryption of an NFT's rarity
    function verifyDecryption(
        uint256 tokenId, 
        bytes memory abiEncodedClearValue,
        bytes memory decryptionProof
    ) external {
        require(bytes(nftData[tokenId].tokenURI).length > 0, "NFT does not exist");
        require(!nftData[tokenId].isVerified, "Data already verified");
        
        bytes32[] memory cts = new bytes32[](1);
        cts[0] = FHE.toBytes32(nftData[tokenId].encryptedRarity);
        
        FHE.checkSignatures(cts, abiEncodedClearValue, decryptionProof);
        
        uint32 decodedValue = abi.decode(abiEncodedClearValue, (uint32));
        
        nftData[tokenId].decryptedRarity = decodedValue;
        nftData[tokenId].isVerified = true;
        
        emit DecryptionVerified(tokenId, decodedValue);
    }
    
    // Function to get the encrypted rarity of an NFT
    function getEncryptedRarity(uint256 tokenId) external view returns (euint32) {
        require(bytes(nftData[tokenId].tokenURI).length > 0, "NFT does not exist");
        return nftData[tokenId].encryptedRarity;
    }
    
    // Function to get the data of an NFT
    function getNFTData(uint256 tokenId) external view returns (
        string memory tokenURI,
        uint256 publicTrait1,
        uint256 publicTrait2,
        address owner,
        uint256 timestamp,
        bool isVerified,
        uint32 decryptedRarity
    ) {
        require(bytes(nftData[tokenId].tokenURI).length > 0, "NFT does not exist");
        NFTData storage data = nftData[tokenId];
        
        return (
            data.tokenURI,
            data.publicTrait1,
            data.publicTrait2,
            data.owner,
            data.timestamp,
            data.isVerified,
            data.decryptedRarity
        );
    }
    
    // Function to get all token IDs
    function getAllTokenIds() external view returns (uint256[] memory) {
        return tokenIds;
    }
    
    // Function to check if the contract is available
    function isAvailable() public pure returns (bool) {
        return true;
    }
}