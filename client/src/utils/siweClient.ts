import { SiweMessage } from 'siwe';
import axios from 'axios';

const API_BASE_URL = "http://localhost:3000";

/**
 * Fetch a server-generated nonce for SIWE authentication
 */
export async function fetchNonce(): Promise<string> {
    try {
        const { data } = await axios.get<{ nonce: string }>(`${API_BASE_URL}/auth/siwe/nonce`, {
            withCredentials: true
        });
        return data.nonce;
    } catch (error) {
        console.error('Failed to fetch nonce:', error);
        throw new Error('Failed to fetch authentication nonce');
    }
}

/**
 * Build a SIWE message for wallet authentication using client-side domain/origin
 * This prevents MetaMask "Suspicious sign-in request" warnings
 */
export async function buildSiweMessage(
    address: string,
    chainId: number,
    statement = 'Sign in with Ethereum to Paycrypt'
): Promise<string> {
    // Get nonce from server
    const nonce = await fetchNonce();

    // Use actual browser location for domain and uri
    const domain = window.location.host;
    const origin = window.location.origin;

    const siweMessage = new SiweMessage({
        domain,
        address,
        statement,
        uri: origin,
        version: '1',
        chainId,
        nonce,
        issuedAt: new Date().toISOString(),
    });

    return siweMessage.prepareMessage();
}
