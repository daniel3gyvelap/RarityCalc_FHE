# Private NFT Rarity Calculator with Hidden Traits

The **Private NFT Rarity Calculator with Hidden Traits** is a cutting-edge tool designed to compute the rarity of NFTs before their attributes are fully revealed. Leveraging **Zama's Fully Homomorphic Encryption (FHE) technology**, this project ensures that the rarity calculations are performed securely and privately, preventing insider trading and maintaining confidentiality for creators and collectors alike.

## The Pain Point

In the rapidly evolving NFT market, the value of a digital asset often hinges on its rarity. However, many NFT traits remain hidden until the asset is fully revealed. This uncertainty creates opportunities for unscrupulous actors to manipulate the market, leading to unfair practices and decreased trust. Moreover, the lack of privacy in NFT transactions can expose sensitive information about collections and their creators, stifling creativity and innovation.

## The FHE Solution

By utilizing **Zama's open-source libraries** like **Concrete** and the **zama-fhe SDK**, the Private NFT Rarity Calculator delivers a robust solution against these challenges. FHE allows us to compute the rarity weights while keeping the NFT attributes encrypted. This means that not even the developers can access the underlying data during computations, thereby ensuring privacy and preventing insider trading. This level of security fosters trust within the NFT community, encouraging participation and investment without the fear of market manipulation.

## Core Functionalities

Here are the key features of the Private NFT Rarity Calculator:

1. **Configurable Weight Factors**: Users can set encryption weight factors that influence the rarity calculation, adapting the tool to various NFT collections.
2. **FHE Rarity Ranking**: The application ranks NFTs based on their rarity scores computed under full privacy.
3. **Privacy Score Publication**: After calculations, a privacy score is published which reflects the level of confidentiality maintained during the process.
4. **Fairness Verification**: The tool includes mechanisms to verify the fairness of the rarity calculations, assuring users that the methodology is sound and transparent.

## Technology Stack

This project is built using a combination of technologies, with a heavy reliance on Zama's innovative tools for enhanced privacy:

- **Zama FHE SDK**: Core component for implementing fully homomorphic encryption.
- **Solidity**: For creating the on-chain contracts.
- **JavaScript/TypeScript**: To manage user interactions and calculations.
- **Node.js**: Environment for running the application.
- **Hardhat/Foundry**: Frameworks to facilitate Ethereum development.

## Directory Structure

The directory structure of the project is organized as follows:
/private-nft-rarity-calculator
│
├── src/                     # Source files
│   ├── RarityCalc_FHE.sol   # Smart contract for rarity calculations
│   ├── index.js             # Main application file
│   └── utils.js             # Utility functions
│
├── tests/                   # Test files for smart contracts
│   └── RarityCalc_FHE.test.js
│
├── package.json             # Project dependencies and scripts
└── README.md                # Project documentation

## Installation Guide

To set up the Private NFT Rarity Calculator, follow these steps:

1. Ensure you have **Node.js** and **Hardhat** installed on your system.
2. Download the project files. Avoid using `git clone` or any URLs.
3. Navigate to the project directory.
4. Run the command below to install necessary dependencies, including the Zama FHE libraries:bash
   npm install

This will fetch all required libraries, including the Zama tools for FHE functionalities.

## Build & Run Guide

Once you have the project set up, you can compile and deploy the smart contract and run the application. Follow these steps:

1. Compile the smart contract:bash
   npx hardhat compile

2. Run the tests to ensure everything is functioning correctly:bash
   npx hardhat test

3. To deploy the contract locally or on a test network, use:bash
   npx hardhat run scripts/deploy.js

4. Start your application:bash
   node src/index.js

## Example Usage

Here’s how you might implement the rarity calculation in your application:javascript
const { calculateRarity } = require('./utils');

// Example NFT traits
const nftTraits = {
  color: 'gold',
  shape: 'circle',
  size: 'large',
};

// Calculate rarity while maintaining privacy
const rarityScore = calculateRarity(nftTraits);
console.log(`The rarity score for your NFT is: ${rarityScore}`);

With this example, users can easily input their NFT traits and receive a calculated rarity score securely and privately.

## Acknowledgements

### Powered by Zama

We extend our heartfelt thanks to the Zama team for their pioneering work in fully homomorphic encryption. Their dedication to developing open-source tools has made it possible to build secure and confidential blockchain applications, like the Private NFT Rarity Calculator, which contribute to a more trustworthy and fair digital economy.

---

This README serves as a foundation for developers and users alike to understand and engage with the Private NFT Rarity Calculator project. Dive into the world of secure NFTs with confidence!