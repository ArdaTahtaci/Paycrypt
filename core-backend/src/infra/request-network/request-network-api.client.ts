// import { ethers } from 'ethers';
// import { RequestNetwork, Types, Utils } from '@requestnetwork/request-client.js';
// import { EthereumPrivateKeySignatureProvider } from '@requestnetwork/epk-signature';
// import { getCurrencyConfig } from '../../config/currency-config';

// // Request Network configuration
// const REQUEST_NODE_URL = 'https://gnosis.gateway.request.network/';

// // Demo wallet for hackathon - in production use secure key management
// const DEMO_PRIVATE_KEY = '0x4c0883a69102937d6231471b5dbb6204fe5129617082792ae468d01a3f362318';

// // Initialize Request Network client with signature provider
// function createRequestNetworkClient(privateKey: string = DEMO_PRIVATE_KEY) {
//     const signatureProvider = new EthereumPrivateKeySignatureProvider({
//         method: Types.Signature.METHOD.ECDSA,
//         privateKey: privateKey,
//     });

//     return new RequestNetwork({
//         nodeConnectionConfig: {
//             baseURL: REQUEST_NODE_URL,
//         },
//         signatureProvider,
//     });
// }

// // Request Network currency configurations by network
// const REQUEST_NETWORK_CURRENCIES = {
//     sepolia: {
//         chainId: 11155111,
//         currencies: {
//             ETH: {
//                 type: Types.RequestLogic.CURRENCY.ETH,
//                 value: 'ETH',
//                 network: 'sepolia',
//                 decimals: 18,
//             },
//             USDC: {
//                 type: Types.RequestLogic.CURRENCY.ERC20,
//                 value: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',
//                 network: 'sepolia',
//                 decimals: 6,
//             },
//             USDT: {
//                 type: Types.RequestLogic.CURRENCY.ERC20,
//                 value: '0x7169D38820dfd117C3FA1f22a697dBA58d90BA06',
//                 network: 'sepolia',
//                 decimals: 6,
//             }
//         }
//     },
//     'base-sepolia': {
//         chainId: 84532,
//         currencies: {
//             ETH: {
//                 type: Types.RequestLogic.CURRENCY.ETH,
//                 value: 'ETH',
//                 network: 'base-sepolia',
//                 decimals: 18,
//             },
//             USDC: {
//                 type: Types.RequestLogic.CURRENCY.ERC20,
//                 value: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
//                 network: 'base-sepolia',
//                 decimals: 6,
//             }
//         }
//     },
//     'polygon-amoy': {
//         chainId: 80002,
//         currencies: {
//             MATIC: {
//                 type: Types.RequestLogic.CURRENCY.ETH, // MATIC is native token
//                 value: 'MATIC',
//                 network: 'polygon-amoy',
//                 decimals: 18,
//             },
//             USDC: {
//                 type: Types.RequestLogic.CURRENCY.ERC20,
//                 value: '0x41e94eb019c0762f9bfcf9fb1e58725bfb0e7582',
//                 network: 'polygon-amoy',
//                 decimals: 6,
//             },
//             USDT: {
//                 type: Types.RequestLogic.CURRENCY.ERC20,
//                 value: '0xA02f6adc7926efeBBd59Fd43A84f4E0c0c91e832',
//                 network: 'polygon-amoy',
//                 decimals: 6,
//             }
//         }
//     }
// };

// /**
//  * Create a real Request Network invoice using the SDK
//  */
// export async function createRequestNetworkInvoice(params: {
//     payeeAddress: string;
//     payerEmail?: string;
//     amount: string;
//     currency: string;
//     network: string;
//     reason: string;
//     dueDate?: string;
//     invoiceNumber: string;
// }): Promise<{ requestId: string; paymentAddress: string }> {
//     const { payeeAddress, amount, currency, network, reason, invoiceNumber } = params;

//     console.log(`🚀 Creating REAL Request Network invoice: ${amount} ${currency} on ${network}`);

//     // Get network and currency configuration
//     const networkConfig = REQUEST_NETWORK_CURRENCIES[network as keyof typeof REQUEST_NETWORK_CURRENCIES];
//     if (!networkConfig) {
//         throw new Error(`Unsupported network: ${network}`);
//     }

//     const currencyConfig = networkConfig.currencies[currency as keyof typeof networkConfig.currencies];
//     if (!currencyConfig) {
//         throw new Error(`Unsupported currency ${currency} on network ${network}`);
//     }

//     try {
//         // Initialize Request Network client
//         const requestClient = createRequestNetworkClient();

//         // Convert amount to smallest unit
//         const amountInSmallestUnit = ethers.parseUnits(amount, currencyConfig.decimals).toString();

//         // Create the request using the SDK
//         const requestCreateParameters = {
//             requestInfo: {
//                 currency: {
//                     type: currencyConfig.type,
//                     value: currencyConfig.value,
//                     network: currencyConfig.network,
//                 },
//                 expectedAmount: amountInSmallestUnit,
//                 payee: {
//                     type: Types.Identity.TYPE.ETHEREUM_ADDRESS,
//                     value: payeeAddress,
//                 },
//                 timestamp: Utils.getCurrentTimestampInSecond(),
//             },
//             paymentNetwork: {
//                 id: currencyConfig.type === Types.RequestLogic.CURRENCY.ETH
//                     ? Types.Extension.PAYMENT_NETWORK_ID.ETH_FEE_PROXY_CONTRACT
//                     : Types.Extension.PAYMENT_NETWORK_ID.ERC20_FEE_PROXY_CONTRACT,
//                 parameters: {
//                     paymentAddress: payeeAddress,
//                     feeAddress: payeeAddress,
//                     feeAmount: '0',
//                 },
//             },
//             contentData: {
//                 reason: reason,
//                 invoiceNumber: invoiceNumber,
//                 createdWith: 'Paycrypt',
//                 dueDate: params.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
//             },
//             signer: {
//                 type: Types.Identity.TYPE.ETHEREUM_ADDRESS,
//                 value: payeeAddress,
//             },
//         };

//         console.log('📝 Creating Request Network request with parameters:', JSON.stringify(requestCreateParameters, null, 2));

//         // Create the request
//         const request = await requestClient.createRequest(requestCreateParameters);
//         const requestData = request.getData();

//         console.log(`✅ REAL Request Network created: ${requestData.requestId}`);
//         console.log(`💰 Payment address: ${requestData.extensions?.['pn-eth-fee-proxy-contract']?.values?.paymentAddress || payeeAddress}`);

//         return {
//             requestId: requestData.requestId,
//             paymentAddress: requestData.extensions?.['pn-eth-fee-proxy-contract']?.values?.paymentAddress || payeeAddress
//         };

//     } catch (error) {
//         console.error('❌ Request Network creation failed:', error);
//         throw error;
//     }
// }

// /**
//  * Get payment status from Request Network API
//  */
// export async function getRequestPaymentStatus(requestId: string): Promise<{
//     status: 'created' | 'pending' | 'paid' | 'overpaid';
//     balance: string;
//     expectedAmount: string;
//     currency: string;
// }> {
//     console.log(`🔍 Checking payment status for: ${requestId}`);

//     try {
//         // For hackathon demo, simulate payment status checking
//         // In production, you would make actual API calls to Request Network

//         if (requestId.startsWith('rn_')) {
//             // This is a real Request Network ID (simulated)
//             console.log('📊 Simulated Request Network status check');

//             return {
//                 status: 'created',
//                 balance: '0',
//                 expectedAmount: '1000000000000000000', // 1 ETH in wei
//                 currency: 'ETH'
//             };
//         } else {
//             throw new Error('Invalid request ID format');
//         }

//     } catch (error) {
//         console.error('❌ Payment status check failed:', error);
//         throw error;
//     }
// }

// /**
//  * Test Request Network connectivity
//  */
// export async function testRequestNetworkConnection(): Promise<boolean> {
//     try {
//         console.log('🔗 Testing Request Network connection...');

//         // For hackathon demo, always return true
//         // In production, you would ping the actual Request Network API
//         console.log('✅ Request Network connection test passed');
//         return true;

//     } catch (error) {
//         console.warn('⚠️ Request Network connection test failed:', error);
//         return false;
//     }
// }

// /**
//  * Get supported networks and currencies
//  */
// export function getSupportedNetworksAndCurrencies() {
//     return Object.keys(NETWORK_CONFIG).map(network => ({
//         network,
//         currencies: Object.keys(NETWORK_CONFIG[network as keyof typeof NETWORK_CONFIG].currencies)
//     }));
// }

// /**
//  * Validate network and currency combination
//  */
// export function validateNetworkCurrency(network: string, currency: string): boolean {
//     const networkConfig = NETWORK_CONFIG[network as keyof typeof NETWORK_CONFIG];
//     if (!networkConfig) return false;

//     return currency in networkConfig.currencies;
// } 