# SIWE Authentication Migration - Client-Side Signing

## Overview

This migration moves SIWE (Sign-In with Ethereum) message construction from the backend to the frontend to eliminate the MetaMask "Suspicious sign-in request" warning. The warning occurred because the message domain/URI were hardcoded on the server instead of matching the actual browser origin.

## Changes Made

### Backend Changes

#### 1. **Nonce Management** (`core-backend/src/modules/auth/services/nonce.ts`)
- Created a nonce store with single-use, time-limited nonces (5 minutes expiry)
- Nonces are generated server-side but consumed client-side in messages
- Implemented automatic cleanup of expired nonces

#### 2. **Auth Routes** (`core-backend/src/modules/auth/routes/auth.routes.ts`)
- **New endpoint**: `GET /auth/siwe/nonce` - Returns a fresh nonce for SIWE message construction
- **Removed endpoint**: `POST /auth/siwe-message` - No longer needed as messages are built client-side
- **Updated endpoints**: All wallet auth endpoints now:
  - Validate and consume nonces (single-use)
  - Use dynamic domain verification based on request headers or `PUBLIC_APP_URL`
  - Properly handle proxy headers when `TRUST_PROXY=1`

#### 3. **Wallet Service** (`core-backend/src/infra/blockchain/wallet.ts`)
- **Removed**: `generateSiweMessage()` - Message generation moved to frontend
- **Updated**: `verifyWalletSignature()` - Now accepts `expectedDomain` parameter
- **Added**: `getExpectedDomain()` - Helper to determine domain from environment or request headers

#### 4. **Server Configuration** (`core-backend/src/index.ts`)
- Added proxy trust configuration when `TRUST_PROXY=1`
- Enables proper handling of `x-forwarded-host` and `x-forwarded-proto` headers

### Frontend Changes

#### 1. **SIWE Client Utility** (`client/src/utils/siweClient.ts`)
- **New file**: Client-side SIWE message builder
- `fetchNonce()` - Retrieves nonce from server
- `buildSiweMessage()` - Constructs SIWE message with:
  - `domain`: `window.location.host` (actual browser host)
  - `uri`: `window.location.origin` (actual browser origin)
  - `nonce`: Server-provided single-use nonce
  - `chainId`: Current wallet chain ID

#### 2. **Auth Context** (`client/src/context/AuthContext.tsx`)
- Updated `getSiweForCurrentWallet()` to use `buildSiweMessage()`
- Updated `linkWalletToAccount()` to use client-side message construction
- Removed dependency on backend `/auth/siwe-message` endpoint
- All SIWE messages now built client-side with correct domain/URI

#### 3. **Wallet Context** (`client/src/context/WalletContext.tsx`)
- Updated `siweSignIn()` to use `buildSiweMessage()` from utils
- Ensures proper domain matching for dashboard authentication

### Environment Variables

#### Backend (`core-backend/.env`)

```env
# Optional: Set in production for explicit domain validation
# If not set, domain is derived from request headers
PUBLIC_APP_URL=https://yourdomain.com

# Required when behind proxy (Vercel, Cloudflare, ngrok, etc.)
TRUST_PROXY=1
```

## Security Improvements

1. **Nonce Security**
   - Single-use nonces prevent replay attacks
   - 5-minute expiry reduces attack window
   - Server-generated ensures unpredictability

2. **Domain Validation**
   - Dynamic domain matching prevents domain mismatch attacks
   - Supports both development (via headers) and production (via env var)
   - Proper proxy header handling when behind CDN/reverse proxy

3. **Client-Side Message Construction**
   - Messages use actual browser origin, matching MetaMask's expectations
   - Eliminates "Suspicious sign-in request" warning
   - Improves user trust and UX

## How It Works

### Authentication Flow

1. **User initiates wallet authentication**
   ```
   User clicks "Sign in with Wallet"
   ```

2. **Frontend fetches nonce**
   ```
   GET /auth/siwe/nonce
   → { nonce: "abc123..." }
   ```

3. **Frontend builds SIWE message**
   ```typescript
   const message = await buildSiweMessage(
     address,
     chainId,
     "Sign in with Ethereum to Paycrypt"
   );
   // Uses window.location.host and window.location.origin
   ```

4. **User signs message in MetaMask**
   ```
   MetaMask shows correct domain
   ✓ No "Suspicious" warning
   ```

5. **Frontend sends message + signature to backend**
   ```
   POST /auth/wallet-login
   {
     walletAddress,
     signature,
     message
   }
   ```

6. **Backend validates**
   - Parses SIWE message
   - Validates and consumes nonce
   - Determines expected domain from request or env
   - Verifies signature matches expected domain
   - Issues JWT session token

## Development vs Production

### Development (localhost)
- `PUBLIC_APP_URL` can be empty
- Domain derived from request headers
- Works with any localhost port
- No proxy configuration needed

### Production (Vercel/Cloudflare/etc.)
```env
PUBLIC_APP_URL=https://yourdomain.com
TRUST_PROXY=1
```
- Explicit domain validation
- Proxy headers trusted
- Works behind CDN/reverse proxy

## Testing

1. **Start backend**:
   ```bash
   cd core-backend
   npm run dev
   ```

2. **Start frontend**:
   ```bash
   cd client
   npm run dev
   ```

3. **Test wallet authentication**:
   - Connect MetaMask
   - Click "Sign in with Wallet"
   - Observe: No "Suspicious sign-in request" warning
   - Message shows correct domain/URI

## Migration Checklist

- [x] Create client-side SIWE message builder
- [x] Implement nonce generation endpoint
- [x] Update backend verification for dynamic domains
- [x] Update all frontend auth flows
- [x] Add environment variable support
- [x] Enable proxy trust configuration
- [x] Document changes

## Breaking Changes

### API Changes
- ❌ Removed: `POST /auth/siwe-message`
- ✅ Added: `GET /auth/siwe/nonce`

### Code Changes
- Frontend must now build SIWE messages client-side
- Backend `verifyWalletSignature()` signature changed (added `expectedDomain` parameter)
- `generateSiweMessage()` removed from backend wallet service

## Backward Compatibility

None - this is a breaking change. All clients must update to use client-side message construction.

## Future Improvements

1. **Nonce Store**: Consider Redis for distributed systems
2. **Rate Limiting**: Add rate limiting to nonce endpoint
3. **Domain Whitelist**: Add configurable domain whitelist for multi-domain apps
4. **Session Management**: Consider session-based nonce storage instead of in-memory

## References

- [SIWE Specification](https://eips.ethereum.org/EIPS/eip-4361)
- [MetaMask Security Warnings](https://docs.metamask.io/wallet/concepts/signing-methods/)
- [Original Issue](./siwe-messaging-update.yml)
