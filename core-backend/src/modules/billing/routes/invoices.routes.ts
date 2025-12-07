import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { db } from '../../../infra/database/db';
import { authGuard } from '../../auth/services/jwt';
import { cuid } from '../../../utils/ids';
import { getCurrencyConfig, convertToSmallestUnit, convertFromSmallestUnit, getNetworkConfig } from '../../../config/currency-config';
import {
    getUserPaymentAddress,
    initializeRequestNetworkForManagedWallet,
    initializeRequestNetworkForWeb3
} from '../../../infra/request-network/request-network.client';
import { createRequestNetworkInvoice } from '../../../infra/request-network/request-network-api.client';
import { createRequestV2Rest } from '../../../infra/request-network/request-network-v2.client';
import { generateInvoicePDF } from '../services/pdf-generator.service';
import { resolveCurrencyId } from '../../../utils/request';
import { getRequestNetworkCurrencyId } from '../../../utils/currency-mapping';
import { normalizeCurrency, normalizeNetwork } from '../../../utils/normalizeCurrency';

export const invoicesRouter = Router();

// Updated schema for Request Network V2 integration with enhanced multi-currency support
const createInvoiceSchema = z
    .object({
        amount: z.coerce
            .number()
            .finite()
            .positive({ message: 'Amount must be > 0' }),
        description: z.string().optional(),
        currency: z.string(),
        network: z.string(),
        serviceType: z.string().optional(),
        dueDate: z.string().optional().nullable(),
        clientEmail: z.string().email().optional(),
        useV2: z.boolean().optional(),
        paymentCurrencyId: z.string().min(3).optional(),
        invoiceCurrencyId: z.string().min(3).optional(),
    })
    .passthrough();

// GET /invoices - List user's invoices
invoicesRouter.get('/', authGuard('USER'), async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.sub;

        const invoices = db.prepare(`
            SELECT * FROM invoices 
            WHERE user_id = ? 
            ORDER BY created_at DESC
        `).all(userId);

        const invoicesWithPaymentLinks = invoices.map((invoice: any) => ({
            ...invoice,
            paymentLink: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/pay/${invoice.request_id}`,
            service_type: invoice.service_type || 'General'
        }));

        res.json({
            success: true,
            invoices: invoicesWithPaymentLinks
        });

    } catch (error) {
        console.error('Failed to fetch invoices:', error);
        res.status(500).json({ error: 'Failed to fetch invoices' });
    }
});

invoicesRouter.post('/', authGuard('USER'), async (req, res) => {
    try {
        const userId = (req as any).user.sub;
        const body = createInvoiceSchema.parse(req.body);

        const {
            amount,
            description,
            currency,            // (değişmedi) örn. 'USDC' | 'ETH' | 'USDT' | 'MATIC'
            network,             // (değişmedi) örn. 'base' | 'optimism' | 'arbitrum' | 'polygon' | alias
            serviceType,
            dueDate,
            useV2 = true,
            paymentCurrencyId: bodyPaymentCurrencyId,
            invoiceCurrencyId: bodyInvoiceCurrencyId,
            clientEmail,
        } = body as any;

        // === YENİ: normalize + doğrulama ===
        let normalizedNetwork: "base" | "optimism" | "arbitrum" | "polygon";
        let normalizedCurrency: "ETH" | "USDC" | "USDT" | "MATIC";
        try {
            normalizedNetwork = normalizeNetwork(network);
            normalizedCurrency = normalizeCurrency(currency, normalizedNetwork);
        } catch (e) {
            return res.status(400).json({ error: (e as Error).message });
        }

        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
        if (!user) return res.status(404).json({ error: 'User not found' });

        const payeeAddress = getUserPaymentAddress(user);
        if (!payeeAddress) return res.status(400).json({ error: 'No payment address available' });

        console.log(`🔍 Getting Request Network currency ID for ${normalizedCurrency} on ${normalizedNetwork}...`);

        let paymentCurrencyId: string;
        try {
            paymentCurrencyId = getRequestNetworkCurrencyId(normalizedCurrency, normalizedNetwork);
        } catch (error) {
            console.error(`❌ Failed to get currency ID for ${normalizedCurrency} on ${normalizedNetwork}:`, error);
            return res.status(400).json({
                error: `Unsupported currency ${normalizedCurrency} on network ${normalizedNetwork}. Please check Request Network documentation for supported currencies.`,
            });
        }

        const invoiceCurrencyId = 'USD';
        console.log(`🪙 Payment Currency ID: ${paymentCurrencyId}`);
        console.log(`📄 Invoice Currency ID: ${invoiceCurrencyId}`);

        const { requestId, paymentReference } = await createRequestV2Rest({
            payee: payeeAddress,
            amount: String(amount),
            invoiceCurrencyId,        // 'USD'
            paymentCurrencyId,        // örn. 'USDC-base'
        });

        const invoiceId = cuid();
        const now = new Date().toISOString();
        const invoiceNumber = `INV-${Date.now()}`;

        db.prepare(`
      INSERT INTO invoices (
        id, number, user_id, client_email, amount, description, request_id,
        request_status, payment_address, currency_symbol, network,
        service_type, due_date, created_at, updated_at, payment_reference
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
            invoiceId, invoiceNumber, userId, clientEmail ?? `client-${Date.now()}@external.com`,
            amount, description, requestId, 'created', payeeAddress,
            normalizedCurrency, normalizedNetwork,                  // ← YENİ: normalized değerler yazılıyor
            serviceType ?? 'General', dueDate ?? null, now, now, paymentReference
        );

        const frontend = process.env.FRONTEND_URL ?? 'http://localhost:3001';

        return res.status(201).json({
            success: true,
            invoice: {
                id: invoiceId,
                requestId,
                paymentReference,
                payeeAddress,
                amount,
                currency: 'USD',                 // (değişmedi) fatura para birimi
                network: normalizedNetwork,      // ← YENİ: normalize edilmiş network döndürülüyor
                description,
                serviceType: serviceType ?? 'General',
                status: 'created',
                paymentLink: `${frontend}/pay/${requestId}`,
                dueDate,
                version: 'v2-rest',
            },
        });
    } catch (err: any) {
        if (err?.name === 'ZodError') {
            return res.status(400).json({ error: 'Validation failed', details: err.errors });
        }
        console.error('Invoice creation error:', err);
        return res.status(500).json({ error: err?.message ?? 'Failed to create invoice' });
    }
});


// invoicesRouter.post('/', authGuard('USER'), async (req, res) => {
//     try {
//         const userId = (req as any).user.sub;
//         const body = createInvoiceSchema.parse(req.body);

//         const {
//             amount,
//             description,
//             currency,            // on-chain symbol you pass (e.g., 'USDC' | 'ETH')
//             network,             // e.g., 'base-sepolia'
//             serviceType,
//             dueDate,
//             useV2 = true,
//             paymentCurrencyId: bodyPaymentCurrencyId,
//             invoiceCurrencyId: bodyInvoiceCurrencyId,
//             clientEmail,
//         } = body as any;

//         const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
//         if (!user) return res.status(404).json({ error: 'User not found' });

//         const payeeAddress = getUserPaymentAddress(user);
//         if (!payeeAddress) return res.status(400).json({ error: 'No payment address available' });

//         console.log(`🔍 Getting Request Network currency ID for ${currency} on ${network}...`);

//         let paymentCurrencyId: string;
//         try {
//             paymentCurrencyId = getRequestNetworkCurrencyId(currency, network);
//         } catch (error) {
//             console.error(`❌ Failed to get currency ID for ${currency} on ${network}:`, error);
//             return res.status(400).json({
//                 error: `Unsupported currency ${currency} on network ${network}. Please check Request Network documentation for supported currencies.`
//             });
//         }


//         const invoiceCurrencyId = 'USD';
//         console.log(`🪙 Payment Currency ID: ${paymentCurrencyId}`);
//         console.log(`📄 Invoice Currency ID: ${invoiceCurrencyId}`);



//         const { requestId, paymentReference } = await createRequestV2Rest({
//             payee: payeeAddress,
//             amount: String(amount),
//             invoiceCurrencyId,        // ⬅️ 'USD'
//             paymentCurrencyId,        // e.g. 'USDC-base-sepolia'
//         });


//         const invoiceId = cuid();
//         const now = new Date().toISOString();


//         const invoiceNumber = `INV-${Date.now()}`;

//         db.prepare(`
//               INSERT INTO invoices (
//                 id, number, user_id, client_email, amount, description, request_id,
//                 request_status, payment_address, currency_symbol, network,
//                 service_type, due_date, created_at, updated_at, payment_reference
//               ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
//             `).run(
//             invoiceId, invoiceNumber, userId, clientEmail ?? `client-${Date.now()}@external.com`,
//             amount, description, requestId, 'created', payeeAddress,
//             currency, network,                                           // currency -> currency_symbol (USDC/ETH)
//             serviceType ?? 'General', dueDate ?? null, now, now, paymentReference
//         );

//         const frontend = process.env.FRONTEND_URL ?? 'http://localhost:3001';

//         // ⬅️ CHANGED: Return currency as 'USD', keep currency_symbol implied by DB insert above
//         return res.status(201).json({
//             success: true,
//             invoice: {
//                 id: invoiceId,
//                 requestId,
//                 paymentReference,
//                 payeeAddress,
//                 amount,
//                 currency: 'USD',                 // ⬅️ CHANGED (invoice currency)
//                 network,
//                 description,
//                 serviceType: serviceType ?? 'General',
//                 status: 'created',
//                 paymentLink: `${frontend}/pay/${requestId}`,
//                 dueDate,
//                 version: 'v2-rest',
//             },
//         });
//     } catch (err: any) {
//         if (err?.name === 'ZodError') {
//             return res.status(400).json({ error: 'Validation failed', details: err.errors });
//         }
//         console.error('Invoice creation error:', err);
//         return res.status(500).json({ error: err?.message ?? 'Failed to create invoice' });
//     }
// });



// GET /invoices/:id/pdf - Generate PDF for an invoice
invoicesRouter.get('/:id/pdf', authGuard('USER'), async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.sub;
        const invoiceId = req.params.id;

        const invoice = db.prepare(`
            SELECT * FROM invoices 
            WHERE id = ? AND user_id = ?
        `).get(invoiceId, userId) as any;

        if (!invoice) {
            return res.status(404).json({ error: 'Invoice not found' });
        }

        const pdfBuffer = await generateInvoicePDF(invoice);

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="invoice-${invoice.number}.pdf"`);
        res.send(pdfBuffer);

    } catch (error) {
        console.error('PDF generation error:', error);
        res.status(500).json({ error: 'Failed to generate PDF' });
    }
});

// PUT /invoices/:id/status - Update invoice status (for testing)
invoicesRouter.put('/:id/status', async (req: Request, res: Response) => {
    try {
        const { requestId } = req.params;
        const { status } = req.body;
        if (!['created', 'pending', 'paid', 'cancelled'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }
        const result = db.prepare(`
    UPDATE invoices
    SET request_status = ?, updated_at = ?
    WHERE requestId = ?
  `).run(status, new Date().toISOString(), requestId);

        if (result.changes === 0) return res.status(404).json({ error: 'Invoice not found' });
        return res.json({ success: true, message: 'Status updated' });


    } catch (error) {
        console.error('Status update error:', error);
        res.status(500).json({ error: 'Failed to update status' });
    }
});




// DELETE /invoices/:id
invoicesRouter.delete('/:id', authGuard('USER'), (req, res) => {
    try {
        const userId = (req as any).user.sub as string;
        const idParam = req.params.id;

        type Col = { name: string };
        const cols = db.prepare('PRAGMA table_info(invoices)').all() as Col[];

        const conds: string[] = ['id = ?'];
        const params: any[] = [idParam];

        if (cols.some(c => c.name === 'request_id')) {
            conds.push('request_id = ?');
            params.push(idParam);
        }
        if (cols.some(c => c.name === 'requestId')) {
            conds.push('requestId = ?');
            params.push(idParam);
        }

        const sql = `DELETE FROM invoices WHERE user_id = ? AND (${conds.join(' OR ')})`;
        const result = db.prepare(sql).run(userId, ...params);

        if (result.changes === 0) {
            return res.status(404).json({ error: 'Invoice not found' });
        }
        return res.json({ success: true, deleted: result.changes });
    } catch (err) {
        console.error('Delete invoice error:', err);
        return res.status(500).json({ error: 'Failed to delete invoice' });
    }
});




