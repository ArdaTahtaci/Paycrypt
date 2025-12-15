// import { RequestNetwork, Types, Utils } from '@requestnetwork/request-client.js';
// import { Web3SignatureProvider } from '@requestnetwork/web3-signature';
// import { EthereumPrivateKeySignatureProvider } from '@requestnetwork/epk-signature';
// import { ethers } from 'ethers';
// import { getManagedWallet } from '../blockchain/wallet';
// import { db } from '../database/db';

// // Request Network configuration for multi-chain support
// const REQUEST_NODE_URL = 'https://gnosis.gateway.request.network/';

// // Multi-chain currency configurations for Request Network
// const NETWORK_CURRENCIES = {
//     sepolia: {
//         ETH: {
//             type: Types.RequestLogic.CURRENCY.ETH,
//             value: 'ETH',
//             paymentNetwork: Types.Extension.PAYMENT_NETWORK_ID.ETH_FEE_PROXY_CONTRACT,
//             decimals: 18
//         },
//         USDC: {
//             type: Types.RequestLogic.CURRENCY.ERC20,
//             value: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', // Sepolia USDC
//             paymentNetwork: Types.Extension.PAYMENT_NETWORK_ID.ERC20_FEE_PROXY_CONTRACT,
//             decimals: 6
//         },
//         USDT: {
//             type: Types.RequestLogic.CURRENCY.ERC20,
//             value: '0x7169D38820dfd117C3FA1f22a697dBA58d90BA06', // Sepolia USDT
//             paymentNetwork: Types.Extension.PAYMENT_NETWORK_ID.ERC20_FEE_PROXY_CONTRACT,
//             decimals: 6
//         }
//     },
//     'base-sepolia': {
//         ETH: {
//             type: Types.RequestLogic.CURRENCY.ETH,
//             value: 'ETH',
//             paymentNetwork: Types.Extension.PAYMENT_NETWORK_ID.ETH_FEE_PROXY_CONTRACT,
//             decimals: 18
//         },
//         USDC: {
//             type: Types.RequestLogic.CURRENCY.ERC20,
//             value: '0x036CbD53842c5426634e7929541eC2318f3dCF7e', // Base Sepolia USDC
//             paymentNetwork: Types.Extension.PAYMENT_NETWORK_ID.ERC20_FEE_PROXY_CONTRACT,
//             decimals: 6
//         }
//     },
//     'polygon-amoy': {
//         MATIC: {
//             type: Types.RequestLogic.CURRENCY.ETH, // Native token
//             value: 'MATIC',
//             paymentNetwork: Types.Extension.PAYMENT_NETWORK_ID.ETH_FEE_PROXY_CONTRACT,
//             decimals: 18
//         },
//         USDC: {
//             type: Types.RequestLogic.CURRENCY.ERC20,
//             value: '0x41e94eb019c0762f9bfcf9fb1e58725bfb0e7582', // Polygon Amoy USDC
//             paymentNetwork: Types.Extension.PAYMENT_NETWORK_ID.ERC20_FEE_PROXY_CONTRACT,
//             decimals: 6
//         },
//         USDT: {
//             type: Types.RequestLogic.CURRENCY.ERC20,
//             value: '0xA02f6adc7926efeBBd59Fd43A84f4E0c0c91e832', // Polygon Amoy USDT
//             paymentNetwork: Types.Extension.PAYMENT_NETWORK_ID.ERC20_FEE_PROXY_CONTRACT,
//             decimals: 6
//         }
//     }
// };

// /**
//  * Initialize Request Network client for Web3 users
//  */
// export function initializeRequestNetworkForWeb3(walletProvider: any): RequestNetwork {
//     const web3SignatureProvider = new Web3SignatureProvider(walletProvider);

//     return new RequestNetwork({
//         nodeConnectionConfig: {
//             baseURL: REQUEST_NODE_URL,
//         },
//         signatureProvider: web3SignatureProvider,
//     });
// }

// /**
//  * Initialize Request Network client for managed wallet users
//  */
// export function initializeRequestNetworkForManagedWallet(managedWalletId: string): RequestNetwork | null {
//     const wallet = getManagedWallet(managedWalletId);
//     if (!wallet) return null;

//     const epkSignatureProvider = new EthereumPrivateKeySignatureProvider({
//         method: Types.Signature.METHOD.ECDSA,
//         privateKey: wallet.privateKey,
//     });

//     return new RequestNetwork({
//         nodeConnectionConfig: {
//             baseURL: REQUEST_NODE_URL,
//         },
//         signatureProvider: epkSignatureProvider,
//     });
// }

// /**
//  * Create a Request Network invoice with multi-chain support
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
//     const { payeeAddress, payerEmail, amount, reason, dueDate, requestNetwork } = params;

//     // Convert amount to wei
//     const amountInWei = ethers.utils.parseEther(amount).toString();

//     const requestCreateParameters = {
//         requestInfo: {
//             currency: {
//                 type: Types.RequestLogic.CURRENCY.ETH,
//                 value: CURRENCY_ADDRESS,
//                 network: NETWORK as any,
//             },
//             expectedAmount: amountInWei,
//             payee: {
//                 type: Types.Identity.TYPE.ETHEREUM_ADDRESS,
//                 value: payeeAddress,
//             },
//             // Payer can be omitted for open invoices
//             timestamp: Utils.getCurrentTimestampInSecond(),
//         },
//         paymentNetwork: {
//             id: Types.Extension.PAYMENT_NETWORK_ID.ETH_FEE_PROXY_CONTRACT,
//             parameters: {
//                 paymentNetworkName: NETWORK,
//                 paymentAddress: payeeAddress,
//                 feeAddress: ethers.constants.AddressZero,
//                 feeAmount: '0',
//             },
//         },
//         contentData: {
//             reason,
//             dueDate: dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days default
//             payerEmail: payerEmail || '',
//             invoiceNumber: `INV-${Date.now()}`,
//             createdWith: 'Paycrypt',
//         },
//         signer: {
//             type: Types.Identity.TYPE.ETHEREUM_ADDRESS,
//             value: payeeAddress,
//         },
//     };

//     console.log('Creating Request Network invoice...', requestCreateParameters);

//     const request = await requestNetwork.createRequest(requestCreateParameters);
//     const confirmedRequestData = await request.waitForConfirmation();

//     console.log('✓ Request Network invoice created:', confirmedRequestData.requestId);

//     return {
//         requestId: confirmedRequestData.requestId,
//         paymentAddress: payeeAddress, // For ETH, payment goes directly to payee
//     };
// }

// /**
//  * Get payment status from Request Network
//  */
// export async function getRequestPaymentStatus(requestId: string): Promise<{
//     status: 'created' | 'pending' | 'paid' | 'overpaid';
//     balance: string;
//     expectedAmount: string;
// }> {
//     try {
//         // Create a simple client without signature provider for reading
//         const requestClient = new RequestNetwork({
//             nodeConnectionConfig: {
//                 baseURL: REQUEST_NODE_URL,
//             },
//         });

//         const request = await requestClient.fromRequestId(requestId);
//         const requestData = request.getData();

//         const balance = requestData.balance?.balance || '0';
//         const expectedAmount = requestData.expectedAmount;

//         let status: 'created' | 'pending' | 'paid' | 'overpaid' = 'created';

//         if (balance === '0') {
//             status = 'created';
//         } else if (balance < expectedAmount) {
//             status = 'pending';
//         } else if (balance === expectedAmount) {
//             status = 'paid';
//         } else {
//             status = 'overpaid';
//         }

//         return {
//             status,
//             balance: ethers.utils.formatEther(balance),
//             expectedAmount: ethers.utils.formatEther(expectedAmount),
//         };
//     } catch (error) {
//         console.error('Error getting payment status:', error);
//         throw error;
//     }
// }

// /**
//  * Get Request Network invoice details
//  */
// export async function getRequestDetails(requestId: string) {
//     try {
//         const requestClient = new RequestNetwork({
//             nodeConnectionConfig: {
//                 baseURL: REQUEST_NODE_URL,
//             },
//         });

//         const request = await requestClient.fromRequestId(requestId);
//         const requestData = request.getData();

//         return {
//             requestId: requestData.requestId,
//             payee: requestData.payee?.value,
//             payer: requestData.payer?.value,
//             expectedAmount: ethers.utils.formatEther(requestData.expectedAmount),
//             balance: ethers.utils.formatEther(requestData.balance?.balance || '0'),
//             currency: requestData.currency,
//             contentData: requestData.contentData,
//             state: requestData.state,
//             created: new Date(requestData.timestamp * 1000),
//         };
//     } catch (error) {
//         console.error('Error getting request details:', error);
//         throw error;
//     }
// }

// /**
//  * Helper to get the appropriate wallet address for a user
//  */
// export function getUserPaymentAddress(user: any): string | null {
//     // For Web3 users, use their connected wallet
//     if (user.auth_type === 'wallet' || user.auth_type === 'hybrid') {
//         return user.wallet_address;
//     }

//     // For email users, get their managed wallet address
//     if (user.managed_wallet_id) {
//         const managedWallet = db.prepare('SELECT wallet_address FROM managed_wallets WHERE id = ?')
//             .get(user.managed_wallet_id) as any;
//         return managedWallet?.wallet_address || null;
//     }

//     return null;
// } 