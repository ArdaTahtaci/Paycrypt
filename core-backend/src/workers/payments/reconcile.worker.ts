import { db } from '../../infra/database/db';
import { getRequestPaymentStatus } from '../../infra/request-network/request-network.client';
import { getRequestPaymentStatus as getApiPaymentStatus } from '../../infra/request-network/request-network-api.client';

/**
 * Reconcile Worker - Periodic payment confirmation via RPC
 * Runs every 15-30 seconds to confirm payments if webhooks are missing
 * Idempotent - safe to run multiple times on the same invoice
 */

const RECONCILE_INTERVAL = 20 * 1000; // 20 seconds
const MAX_RECONCILE_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds

let reconcileTimer: NodeJS.Timeout | null = null;
let isReconciling = false;

/**
 * Start the reconcile worker
 */
export function startReconcileWorker() {
    if (reconcileTimer) {
        console.log('Reconcile worker already running');
        return;
    }

    console.log('🔄 Starting reconcile worker...');

    // Run immediately, then every interval
    reconcileOnce();

    reconcileTimer = setInterval(() => {
        reconcileOnce();
    }, RECONCILE_INTERVAL);

    console.log(`✅ Reconcile worker started (interval: ${RECONCILE_INTERVAL / 1000}s)`);
}

/**
 * Stop the reconcile worker
 */
export function stopReconcileWorker() {
    if (reconcileTimer) {
        clearInterval(reconcileTimer);
        reconcileTimer = null;
        console.log('🛑 Reconcile worker stopped');
    }
}

/**
 * Run a single reconciliation cycle
 */
async function reconcileOnce() {
    if (isReconciling) {
        console.log('⏭️ Skipping reconcile cycle - already running');
        return;
    }

    isReconciling = true;

    try {
        console.log('🔍 Starting reconcile cycle...');

        // Get all pending invoices that need reconciliation
        // Only reconcile invoices created within the last 7 days to avoid processing very old invoices
        const pendingInvoices = db.prepare(`
            SELECT * FROM invoices 
            WHERE request_status IN ('created', 'pending')
            AND request_id IS NOT NULL
            AND request_id != ''
            AND datetime(created_at) > datetime('now', '-7 days')
            ORDER BY created_at DESC
            LIMIT 20
        `).all() as any[];

        if (pendingInvoices.length === 0) {
            console.log('✅ No invoices need reconciliation');
            return;
        }

        console.log(`🔄 Reconciling ${pendingInvoices.length} invoices...`);

        let reconciled = 0;
        let errors = 0;

        for (const invoice of pendingInvoices) {
            try {
                await reconcileInvoice(invoice);
                reconciled++;
            } catch (error) {
                console.error(`❌ Failed to reconcile invoice ${invoice.id}:`, error);
                errors++;
            }
        }

        console.log(`✅ Reconcile cycle completed: ${reconciled} updated, ${errors} errors`);

        // Log metrics
        if (reconciled > 0) {
            console.log(`METRIC: reconcile_cycle_completed - reconciled: ${reconciled}, errors: ${errors}`);
        }

    } catch (error) {
        console.error('❌ Reconcile cycle failed:', error);
    } finally {
        isReconciling = false;
    }
}

/**
 * Reconcile a single invoice by checking its payment status via Request Network
 */
async function reconcileInvoice(invoice: any) {
    const { id, request_id, request_status } = invoice;

    console.log(`🔍 Reconciling invoice ${id} (request: ${request_id})`);

    try {
        // Check payment status via Request Network (no more mocks!)
        try {
            let paymentStatus;

            if (request_id.startsWith('rn_')) {
                // New Request Network API requests
                console.log(`🔍 Checking API payment status for ${request_id}`);
                paymentStatus = await getApiPaymentStatus(request_id);
            } else {
                // Old Request Network SDK requests
                console.log(`🔍 Checking SDK payment status for ${request_id}`);
                paymentStatus = await getRequestPaymentStatus(request_id);
            }

            if (!paymentStatus) {
                console.warn(`⚠️ Could not fetch payment status for request ${request_id}`);
                return;
            }

            const { status, balance } = paymentStatus;

            // Check if status has changed
            if (status !== request_status) {
                console.log(`🔄 Status changed for invoice ${id}: ${request_status} → ${status}`);

                await updateInvoicePaymentStatus(id, status, undefined, balance);

                // Log payment detection latency if paid
                if (status === 'paid') {
                    const createdAt = new Date(invoice.created_at).getTime();
                    const paidAt = Date.now();
                    const latencySeconds = (paidAt - createdAt) / 1000;

                    console.log(`METRIC: payment_detection_latency_seconds - ${latencySeconds}s for invoice ${id}`);
                }
            }
        } catch (error) {
            // Don't spam logs for expected "No transaction found" errors on unpaid invoices
            if (error instanceof Error && error.message.includes('No transaction found')) {
                console.log(`⏭️ Skipping reconcile for unpaid request ${request_id} (no transaction found)`);
                return;
            }
            throw error;
        }

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        throw new Error(`Failed to reconcile invoice ${id}: ${errorMessage}`);
    }
}

/**
 * Update invoice payment status in database (idempotent)
 */
async function updateInvoicePaymentStatus(
    invoiceId: string,
    status: string,
    txHash?: string,
    paidAmount?: string
) {
    try {
        const updateFields = ['request_status = ?'];
        const updateValues: any[] = [status];

        if (txHash) {
            updateFields.push('payment_tx_hash = ?');
            updateValues.push(txHash);
        }

        if (paidAmount) {
            updateFields.push('paid_amount = ?');
            updateValues.push(paidAmount);
        }

        if (status === 'paid') {
            updateFields.push('paid_at = ?');
            updateValues.push(new Date().toISOString());
        }

        updateValues.push(invoiceId);

        const updateQuery = `
            UPDATE invoices 
            SET ${updateFields.join(', ')}
            WHERE id = ?
        `;

        const result = db.prepare(updateQuery).run(...updateValues);

        if (result.changes === 0) {
            throw new Error(`No invoice found with ID: ${invoiceId}`);
        }

        console.log(`✅ Invoice ${invoiceId} updated to status: ${status}`);

        // Log metrics
        if (status === 'paid') {
            console.log(`METRIC: request_paid_via_reconcile - invoiceId: ${invoiceId}, amount: ${paidAmount}, txHash: ${txHash}`);
        }

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        throw new Error(`Failed to update invoice ${invoiceId}: ${errorMessage}`);
    }
}

/**
 * Get reconcile worker status
 */
export function getReconcileWorkerStatus() {
    return {
        running: reconcileTimer !== null,
        reconciling: isReconciling,
        interval: RECONCILE_INTERVAL,
        maxAge: MAX_RECONCILE_AGE
    };
} 