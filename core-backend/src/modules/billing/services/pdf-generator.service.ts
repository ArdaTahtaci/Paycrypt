import puppeteer from 'puppeteer';

/**
 * Generate professional PDF invoice
 */
export async function generateInvoicePDF(invoiceData: {
    number: string;
    amount: string;
    currency: string;
    description: string;
    serviceType?: string;
    clientEmail: string;
    dueDate?: string;
    paymentAddress: string;
    requestId?: string;
    userEmail?: string;
    createdAt: string;
    status: string;
    network?: string;
    // Seller information
    sellerBusinessName?: string;
    sellerTaxId?: string;
    sellerCountry?: string;
    sellerAddress?: string;
    sellerPhone?: string;
    // Customer information (external payers - simplified)
    customerName?: string;
    customerCountry?: string;
}): Promise<Buffer> {
    const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
        const page = await browser.newPage();

        const html = generateInvoiceHTML(invoiceData);

        await page.setContent(html, { waitUntil: 'networkidle0' });

        const pdf = await page.pdf({
            format: 'A4',
            printBackground: true,
            displayHeaderFooter: false,
            margin: {
                top: '10px',
                right: '10px',
                bottom: '10px',
                left: '10px'
            }
        });

        return Buffer.from(pdf);
    } finally {
        await browser.close();
    }
}

/**
 * Generate HTML template for invoice
 */
function generateInvoiceHTML(data: {
    number: string;
    amount: string;
    currency: string;
    description: string;
    serviceType?: string;
    clientEmail: string;
    dueDate?: string;
    paymentAddress: string;
    requestId?: string;
    userEmail?: string;
    createdAt: string;
    status: string;
    network?: string;
    // Seller information
    sellerBusinessName?: string;
    sellerTaxId?: string;
    sellerCountry?: string;
    sellerAddress?: string;
    sellerPhone?: string;
    // Customer information (external payers - simplified)
    customerName?: string;
    customerCountry?: string;
}): string {
    const {
        number,
        amount,
        currency,
        description,
        serviceType,
        clientEmail,
        dueDate,
        paymentAddress,
        requestId,
        userEmail,
        createdAt,
        status,
        network,
        // Seller data
        sellerBusinessName,
        sellerTaxId,
        sellerCountry,
        sellerAddress,
        sellerPhone,
        // Customer data (external payers - simplified)
        customerName,
        customerCountry
    } = data;

    // Helper function to format date safely
    const formatDate = (dateString: string | undefined) => {
        if (!dateString) return 'N/A';
        try {
            const date = new Date(dateString);
            if (isNaN(date.getTime())) return 'Invalid Date';
            return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
        } catch {
            return 'Invalid Date';
        }
    };

    // Get network display name
    const getNetworkName = (net: string | undefined) => {
        if (!net) return 'Unknown';
        const networkMap: { [key: string]: string } = {
            'base': 'Base',
            'optimism': 'Optimism',
            'arbitrum': 'Arbitrum',
            'polygon': 'Polygon',
            'ethereum': 'Ethereum',
            'sepolia': 'Sepolia Testnet'
        };
        return networkMap[net.toLowerCase()] || net;
    };

    const displayAmount = `${amount} ${currency === 'USD' ? 'ETH' : currency}`;

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Invoice ${number}</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
            line-height: 1.4;
            color: #333;
            max-width: 800px;
            margin: 0;
            padding: 20px;
            font-size: 13px;
        }
        
        .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 20px;
            border-bottom: 2px solid #2563eb;
            padding-bottom: 15px;
        }
        
        .logo {
            font-size: 20px;
            font-weight: 700;
            color: #2563eb;
        }
        
        .invoice-info {
            text-align: right;
        }
        
        .invoice-number {
            font-size: 16px;
            font-weight: 700;
            color: #1a202c;
            margin-bottom: 3px;
        }
        
        .invoice-date {
            color: #64748b;
            font-size: 12px;
        }
        
        .parties {
            display: flex;
            justify-content: space-between;
            margin-bottom: 20px;
            gap: 20px;
        }
        
        .party {
            flex: 1;
        }
        
        .party h3 {
            color: #2563eb;
            margin-bottom: 8px;
            font-size: 13px;
            font-weight: 600;
        }
        
        .party p {
            margin: 3px 0;
            color: #4b5563;
            font-size: 12px;
        }
        
        .invoice-details {
            background: #f8fafc;
            padding: 15px;
            border-radius: 6px;
            margin-bottom: 15px;
        }
        
        .detail-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 8px;
            padding-bottom: 8px;
            border-bottom: 1px solid #e2e8f0;
            font-size: 12px;
        }
        
        .detail-row:last-child {
            border-bottom: none;
            margin-bottom: 0;
        }
        
        .detail-label {
            font-weight: 600;
            color: #374151;
        }
        
        .detail-value {
            color: #1a202c;
        }
        
        .amount-section {
            background: #2563eb;
            color: white;
            padding: 15px;
            border-radius: 6px;
            text-align: center;
            margin-bottom: 15px;
        }
        
        .amount-label {
            font-size: 11px;
            opacity: 0.9;
            margin-bottom: 3px;
        }
        
        .amount-value {
            font-size: 24px;
            font-weight: 700;
        }
        
        .payment-info {
            background: #fef3c7;
            border: 1px solid #f59e0b;
            padding: 12px;
            border-radius: 6px;
            margin-bottom: 15px;
            font-size: 12px;
        }
        
        .payment-info h3 {
            color: #92400e;
            margin: 0 0 8px 0;
            font-size: 12px;
        }
        
        .payment-info p {
            margin: 3px 0;
        }
        
        .wallet-address {
            font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
            font-size: 10px;
            background: white;
            padding: 6px;
            border-radius: 4px;
            border: 1px solid #e5e7eb;
            word-break: break-all;
            margin: 6px 0;
            color: #333;
        }
        
        .status-badge {
            display: inline-block;
            padding: 4px 8px;
            border-radius: 20px;
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
        }
        
        .status-draft {
            background: #f3f4f6;
            color: #374151;
        }
        
        .status-sent {
            background: #dbeafe;
            color: #1d4ed8;
        }
        
        .status-paid {
            background: #d1fae5;
            color: #065f46;
        }
        
        .footer {
            text-align: center;
            color: #6b7280;
            font-size: 10px;
            margin-top: 15px;
            padding-top: 10px;
            border-top: 1px solid #e5e7eb;
        }
        
        .footer p {
            margin: 2px 0;
        }
        
        .request-network-info {
            background: #eff6ff;
            border: 1px solid #2563eb;
            padding: 10px;
            border-radius: 6px;
            margin-top: 10px;
            font-size: 11px;
        }
        
        .request-id {
            font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
            font-size: 9px;
            color: #1e40af;
            word-break: break-all;
            background: white;
            padding: 4px;
            border-radius: 3px;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="logo">Paycrypt</div>
        <div class="invoice-info">
            <div class="invoice-number">Invoice ${number}</div>
            <div class="invoice-date">${formatDate(createdAt)}</div>
            <span class="status-badge status-${status.toLowerCase()}">${status}</span>
        </div>
    </div>
    
    <div class="parties">
        <div class="party">
            <h3>From:</h3>
            <p><strong>FreelanceChain User</strong></p>
            ${userEmail ? `<p>${userEmail}</p>` : ''}
            <p><strong>Payment Address:</strong></p>
            <div class="wallet-address">${paymentAddress || 'Not available'}</div>
        </div>
        
        <div class="party">
            <h3>To:</h3>
            <p><strong>Client</strong></p>
            <p>${clientEmail}</p>
        </div>
    </div>
    
    <div class="amount-section">
        <div class="amount-label">Total Amount</div>
        <div class="amount-value">${displayAmount}</div>
    </div>
    
    <div class="invoice-details">
        <div class="detail-row">
            <span class="detail-label">Description:</span>
            <span class="detail-value">${description}</span>
        </div>
        
        <div class="detail-row">
            <span class="detail-label">Amount:</span>
            <span class="detail-value">${displayAmount}</span>
        </div>
        
        ${dueDate ? `
        <div class="detail-row">
            <span class="detail-label">Due Date:</span>
            <span class="detail-value">${formatDate(dueDate)}</span>
        </div>
        ` : ''}
        
        <div class="detail-row">
            <span class="detail-label">Network:</span>
            <span class="detail-value">${getNetworkName(network)}</span>
        </div>
    </div>
    
    <div class="payment-info">
        <h3>💰 Payment Instructions</h3>
        <p><strong>To pay this invoice, send ${displayAmount} to:</strong></p>
        <div class="wallet-address">${paymentAddress || 'Not available'}</div>
        <p><small>⚠️ Please ensure you're sending on the ${getNetworkName(network)} network</small></p>
    </div>
    
    ${requestId ? `
    <div class="request-network-info">
        <h3 style="color: #1e40af; margin-bottom: 10px;">🔗 Powered by Request Network</h3>
        <p style="margin-bottom: 10px; font-size: 11px;">This invoice is secured on-chain for transparency and immutability.</p>
        <p style="margin-bottom: 5px; font-size: 11px; color: #1e40af;"><strong>Request ID:</strong></p>
        <div class="request-id">${requestId}</div>
    </div>
    ` : ''}
    
    <div class="footer">
        <p>Generated by FreelanceChain - Professional invoicing for the creator economy</p>
        <p>This invoice is secured by Request Network blockchain technology</p>
    </div>
</body>
</html>
    `;
} 