import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../../infra/database/db';
import { authGuard } from '../../auth/services/jwt';
import { getRequestDetails } from '../../../infra/request-network/request-network.client';
import { getRequestV2PaymentInstructions } from '../../../infra/request-network/request-network-v2.client';
import crypto from 'crypto';
import { CHAIN_IDS } from '../types/types';

export const paymentsRouter = Router();

// Schema for payment parameters
const paymentParamsSchema = z.object({
    requestId: z.string().min(1),
});

// Schema for customer data (external payers - simplified)
const customerDataSchema = z.object({
    name: z.string().min(1).max(200),
    country: z.string().min(2).max(100),
    // Note: No address or taxId for external customers
});

// Schema for webhook payload validation
const webhookSchema = z.object({
    requestId: z.string(),
    txHash: z.string().optional(),
    paidAmount: z.string().optional(),
    status: z.enum(['created', 'pending', 'paid', 'canceled']),
    timestamp: z.number(),
    signature: z.string().optional(),
    customerData: customerDataSchema.optional(),
});

/**
 * GET /payments/:requestId/params
 * Returns immutable payment parameters for the Pay Page wallet flow
 */

async function getEthUsdRate(): Promise<number> {
    const url = 'https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd';

    const res = await fetch(url, {
        headers: {
            accept: 'application/json',
            'x-cg-demo-api-key': process.env.CG_DEMO_KEY!,
        },
    });
    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(`HTTP ${res.status}: ${res.statusText} ${JSON.stringify(body)}`);
    }
    const data = await res.json();
    const ethUsd = data?.ethereum?.usd;

    console.log(ethUsd)
    if (ethUsd) return ethUsd
    // TODO: replace with your price service (e.g. CoinGecko proxy, Chainlink, etc.)
    // Using safe fallback to avoid NaN; keep in sync with backend config.
    return 4500;
}
function genPaymentRef(seed: string) {
    return `0x${Buffer.from(seed).toString("hex").slice(0, 64).padEnd(64, "0")}`;
}


paymentsRouter.get('/:requestId/params', async (req, res) => {
    try {
        const { requestId } = req.params;

        // 1) Fatura
        const invoice = db
            .prepare("SELECT * FROM invoices WHERE request_id = ?")
            .get(requestId) as any;

        if (!invoice) return res.status(404).json({ error: "Request not found" });

        // 2) (Opsiyonel) Süre kontrolü
        if (invoice.due_date) {
            const due = new Date(invoice.due_date);
            if (!Number.isNaN(due.getTime()) && Date.now() > +due) {
                return res
                    .status(410)
                    .json({ error: "Payment request expired", expiredAt: due.toISOString() });
            }
        }

        // 3) Ağ bilgisi (kullanıyorsan dursun)
        const networkKey = String(invoice.network ?? "").toLowerCase();
        const chainId = CHAIN_IDS[networkKey] ?? 11155111; // Sepolia default

        // 4) Sadece currency + amount (hiçbir dönüşüm yapmadan)
        const currency = String(
            invoice.currency_symbol ?? invoice.currency ?? "ETH"
        ).toUpperCase();

        const amount =
            typeof invoice.amount === "string" ? Number(invoice.amount) : invoice.amount;

        if (amount == null || Number.isNaN(amount)) {
            return res.status(400).json({ error: "Invalid amount on invoice" });
        }

        // 5) Ödeme referansı
        const paymentReference =
            invoice.payment_reference && invoice.payment_reference.startsWith("0x")
                ? invoice.payment_reference
                : genPaymentRef(`payment_${invoice.request_id || requestId}`);
        const paymentParams = {
            requestId,
            amount,               // dönüşümsüz
            currency,             // dönüşümsüz
            network: networkKey || undefined,
            chainId,              // lazım değilse çıkar
            payee: invoice.payment_address,
            receiverAddress: invoice.payment_address,
            paymentReference,
            description: invoice.description || "Payment",
            dueDate: invoice.due_date || null,
            invoiceNumber: invoice.number || null,
            status: invoice.request_status || invoice.status || "created",
        };


        console.log(`✓ Payment params generated for ${requestId}:`, paymentParams);
        res.json(paymentParams);


    } catch (error) {
        console.error('Error fetching payment params:', error);
        res.status(500).json({ error: 'Failed to fetch payment parameters' });
    }
});


/**
 * GET /payments/:requestId/instructions
 * Get actual payment instructions from Request Network V2 API
 */
paymentsRouter.get('/:requestId/instructions', async (req, res) => {
    try {
        const { requestId } = req.params;

        // Get payment instructions from Request Network V2 API
        const instructions = await getRequestV2PaymentInstructions(requestId);

        res.json(instructions);
    } catch (error) {
        console.error('Error fetching payment instructions:', error);
        res.status(500).json({ error: 'Failed to fetch payment instructions' });
    }
});

paymentsRouter.put('/:requestId/update', async (req, res) => {
    try {
        const { requestId } = req.params;
        const { status } = req.body as { status?: string };

        if (!status || !['created', 'pending', 'paid', 'cancelled'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        const now = new Date().toISOString();

        // Hangi kolon var? (request_id mi, requestId mi?) PRAGMA ile bak
        const cols: Array<{ name: string }> = db.prepare(`PRAGMA table_info(invoices)`).all() as TableInfoRow[];
        const hasSnake = cols.some(c => c.name === 'request_id');
        const hasCamel = cols.some(c => c.name === 'requestId');

        if (!hasSnake && !hasCamel) {
            return res.status(500).json({ error: 'Schema mismatch: no request_id/requestId column' });
        }

        // Güncelleme alanları
        const baseSets = ['request_status = ?', 'updated_at = ?'];
        const baseVals = [status, now];

        // paid ise paid_at set edelim
        const sets = status === 'paid' ? [...baseSets, 'paid_at = ?'] : baseSets;
        const vals = status === 'paid' ? [...baseVals, now] : baseVals;

        let changes = 0;

        if (hasSnake) {
            const r1 = db.prepare(
                `UPDATE invoices SET ${sets.join(', ')} WHERE request_id = ?`
            ).run(...vals, requestId);
            changes += r1.changes ?? 0;
        }

        if (changes === 0 && hasCamel) {
            const r2 = db.prepare(
                `UPDATE invoices SET ${sets.join(', ')} WHERE requestId = ?`
            ).run(...vals, requestId);
            changes += r2.changes ?? 0;
        }

        if (changes === 0) {
            return res.status(404).json({ error: 'Invoice not found for given requestId' });
        }

        // Güncellenmiş satırı geri döndür (hangi kolon tuttuysa onunla oku)
        let invoice: any = null;
        if (hasSnake) {
            invoice = db.prepare(`SELECT * FROM invoices WHERE request_id = ?`).get(requestId);
        }
        if (!invoice && hasCamel) {
            invoice = db.prepare(`SELECT * FROM invoices WHERE requestId = ?`).get(requestId);
        }

        return res.json({ success: true, invoice });
    } catch (err) {
        console.error('Status update error:', err);
        return res.status(500).json({ error: 'Failed to update status' });
    }
});

/**
 * POST /webhooks/request
 * Webhook endpoint for Request Network payment status updates
 * Verifies signature and updates invoice status
 */

// paymentsRouter.post('/webhooks/request', async (req, res) => {
//     try {
//         console.log('Webhook received:', req.body);

//         const parsed = webhookSchema.safeParse(req.body);
//         if (!parsed.success) {
//             console.warn('Invalid webhook payload:', parsed.error);
//             return res.status(400).json({ error: 'Invalid webhook payload' });
//         }

//         const { requestId, txHash, paidAmount, status, timestamp, signature, customerData } = parsed.data;

//         // --- Timestamp normalizasyonu (saniye/ms toleranslı)
//         const nowSec = Math.floor(Date.now() / 1000);
//         const tsSec = typeof timestamp === 'number'
//             ? (timestamp > 1e12 ? Math.floor(timestamp / 1000) : Math.floor(timestamp))
//             : Number(timestamp);
//         const maxAge = 300; // 5 dk
//         if (!Number.isFinite(tsSec) || Math.abs(nowSec - tsSec) > maxAge) {
//             console.warn('Webhook timestamp too old or invalid:', { tsSec, nowSec });
//             return res.status(400).json({ error: 'Webhook timestamp too old' });
//         }

//         // TODO: PRODUCTION → HMAC imzası doğrula (örn. X-Signature + shared secret)

//         // --- Faturayı bul
//         const invoice = db.prepare('SELECT * FROM invoices WHERE request_id = ?').get(requestId) as any;
//         if (!invoice) {
//             console.warn('Webhook for unknown request:', requestId);
//             return res.status(404).json({ error: 'Request not found' });
//         }

//         // Idempotency: zaten paid ise ve yine paid geldiyse
//         if (invoice.request_status === 'paid' && status === 'paid') {
//             console.log('Payment already processed for request:', requestId);
//             return res.json({ message: 'Payment already processed' });
//         }

//         // --- Güncelleme alanları
//         const updateFields: string[] = ['request_status = ?'];
//         const updateValues: any[] = [status];

//         if (txHash) { updateFields.push('payment_tx_hash = ?'); updateValues.push(txHash); }
//         if (paidAmount != null) { updateFields.push('paid_amount = ?'); updateValues.push(paidAmount); }

//         if (customerData) {
//             updateFields.push('customer_name = ?'); updateValues.push(customerData.name ?? null);
//             updateFields.push('customer_country = ?'); updateValues.push(customerData.country ?? null);
//         }

//         if (status === 'paid') {
//             updateFields.push('paid_at = ?');
//             updateValues.push(new Date().toISOString());
//         }

//         updateValues.push(requestId);

//         const updateQuery = `UPDATE invoices SET ${updateFields.join(', ')} WHERE request_id = ?`;
//         const result = db.prepare(updateQuery).run(...updateValues);
//         if (result.changes === 0) return res.status(404).json({ error: 'Invoice not found' });

//         console.log(`✓ Invoice ${invoice.id} status -> ${status}`);

//         // --- Güncellenmiş satırı tekrar al (yayın için)
//         const updated: any = db.prepare('SELECT * FROM invoices WHERE request_id = ?').get(requestId);

//         // --- Tek sefer WebSocket yayın
//         try {
//             const { getWebSocketService } = require('../../../infra/realtime/websocket.service');
//             const ws = getWebSocketService();
//             if (ws) {
//                 ws.broadcastPaymentUpdate(requestId, {
//                     status,
//                     txHash,
//                     amount: paidAmount,
//                     timestamp: Date.now(),
//                 });

//                 ws.broadcastInvoiceUpdate(updated.user_id, updated);
//                 console.log(`📡 Real-time updates broadcasted for ${requestId}`);
//             }
//         } catch (e) {
//             console.error('Failed to broadcast WebSocket update:', e);
//             // Webhook’u yine 200 döndürüyoruz
//         }

//         return res.json({ message: 'Payment status updated successfully', requestId, status });
//     } catch (err) {
//         console.error('Webhook processing error:', err);
//         return res.status(500).json({ error: 'Webhook processing failed' });
//     }
// });

type TableInfoRow = {
    cid: number;
    name: string;
    type: string;
    notnull: number;
    dflt_value: unknown;
    pk: number;
};



export default paymentsRouter;