# Quick Start: Testing the SIWE Fix

## What Was Fixed
The MetaMask "Suspicious sign-in request" warning has been eliminated by moving SIWE message construction to the client-side, where it uses the actual browser domain/origin instead of hardcoded values.

## Quick Test

### 1. Update Environment (Backend)
Add to `core-backend/.env`:
```env
TRUST_PROXY=1
# PUBLIC_APP_URL= (leave empty for development)
```

### 2. Start Both Services

**Terminal 1 - Backend:**
```bash
cd core-backend
npm install  # if needed
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd client
npm install  # if needed
npm run dev
```

### 3. Test Wallet Authentication

1. Open http://localhost:5173 (or your frontend URL)
2. Click "Connect Wallet" or "Sign in with Wallet"
3. MetaMask will prompt you to sign a message
4. ✅ **Verify**: No "Suspicious sign-in request" warning appears
5. ✅ **Verify**: The message shows the correct domain (localhost:5173 or your actual domain)

## What Changed

### Files Modified

**Backend:**
- ✅ `core-backend/src/modules/auth/services/nonce.ts` (NEW) - Nonce management
- ✅ `core-backend/src/modules/auth/routes/auth.routes.ts` - New `/auth/siwe/nonce` endpoint
- ✅ `core-backend/src/infra/blockchain/wallet.ts` - Dynamic domain verification
- ✅ `core-backend/src/index.ts` - Proxy trust configuration

**Frontend:**
- ✅ `client/src/utils/siweClient.ts` (NEW) - Client-side SIWE message builder
- ✅ `client/src/context/AuthContext.tsx` - Uses client-side signing
- ✅ `client/src/context/WalletContext.tsx` - Uses client-side signing

## Key Changes

### Before (❌ Warning):
```typescript
// Backend generated message with hardcoded domain
const message = generateSiweMessage(walletAddress);
// domain: "localhost:3000"  ← Mismatch with actual domain!
```

### After (✅ No Warning):
```typescript
// Client generates message with actual browser domain
const message = await buildSiweMessage(address, chainId);
// domain: window.location.host  ← Matches actual domain!
```

## Production Deployment

### Development (Local Testing)
**Do NOT set PUBLIC_APP_URL** - Leave it empty or unset in `.env`

This allows:
- Frontend on `localhost:5173` to create messages with domain `localhost:5173`
- Backend on `localhost:3000` to accept and verify those messages
- Different ports work seamlessly together

### Production (Vercel, Cloudflare, etc.)

When deploying to production, set:

```env
PUBLIC_APP_URL=https://yourdomain.com
TRUST_PROXY=1
```

This ensures proper domain validation in production environments.

## Troubleshooting

### "Nonce not found" error
- Make sure backend is running and accessible
- Check that `GET /auth/siwe/nonce` endpoint is working
- Nonces expire after 5 minutes - try again

### "Invalid wallet signature" error
- Check that TRUST_PROXY is set correctly
- Verify domain in signed message matches expected domain
- Check browser console for detailed error messages

### Backend errors on startup
- Run `npm install` in core-backend to ensure dependencies are installed
- Check that database migrations ran successfully

## Need Help?

See [SIWE_MIGRATION.md](./SIWE_MIGRATION.md) for complete documentation including:
- Detailed technical explanation
- Security improvements
- Flow diagrams
- Future improvements
