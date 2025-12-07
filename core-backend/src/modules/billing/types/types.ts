// File: src/invoices/types-and-builder.ts

/**
 * Tipler ve PDF verisi üretici.
 * Amaç: pdfData nesnesini güvenli biçimde oluşturmak ve TS hatalarını gidermek.
 */

// ==== Public Types ====

/** Zorunlu/opsiyonel alanların net olduğu fatura modeli. */
export interface Invoice {
    id: string; // invoiceNumber üretimi için string olmalı
    created_at: string | number | Date; // toLocaleDateString için parse edilebilir
    due_date?: string | number | Date | null;
    amount: number;
    currency_symbol: string; // Örn: "USD", "EUR", "₺"
    description?: string | null;
    service_type?: string | null;

    // Müşteri bilgileri
    customer_name?: string | null;
    customer_country?: string | null;

    // Ödeme bilgileri
    payment_address?: string | null;
    network?: string | null;
    request_id?: string | null;
}

/** Kullanıcı/satıcı profili. */
export interface UserProfile {
    email: string; // name fallback için gerekli
    business_name?: string | null;
    tax_id?: string | null;
    country?: string | null;
    address?: string | null;
    phone?: string | null;
}

// Çıktı veri modeli (pdfData) — şemanızla birebir uyuşur
export interface PdfData {
    invoiceNumber: string;
    date: string; // locale formatlı
    dueDate: string | null;
    amount: number;
    currency: string;
    description: string | null;
    serviceType: string;
    seller: {
        name: string;
        taxId: string;
        country: string;
        address: string;
        phone: string;
    };
    customer: {
        name: string;
        country: string;
    };
    paymentDetails: {
        address: string | null;
        network: string | null;
        requestId: string | null;
    };
}

// ==== Helpers ====

/** Geçersiz/boş tarihleri güvenle yönetip yerel format üretir. */
function toLocaleDateSafe(
    value: string | number | Date | null | undefined,
    locale?: string
): string | null {
    if (value === null || value === undefined || value === "") return null;
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return null; // invalid date
    return locale ? d.toLocaleDateString(locale) : d.toLocaleDateString();
}

/** String değerleri null/undefined iken boş stringe çevirir. */
function str(value: unknown, fallback = ""): string {
    if (value === null || value === undefined) return fallback;
    return String(value);
}

/** Son 8 karakteri güvenle alır, yetersizse soldan 0 ile tamamlar. */
function last8(id: string): string {
    const slice = id.slice(-8);
    return slice.padStart(8, "0");
}

// ==== Builder ====

/**
 * Verilen `invoice` ve `user` ile PDF veri modelini üretir.
 * Hatalı veya eksik opsiyoneller için güvenli fall‑back uygular.
 * @param invoice Giriş fatura modeli
 * @param user Satıcı profili
 * @param locale İsteğe bağlı yerel ayar (ör. "tr-TR", "en-US")
 */
export function buildPdfData(
    invoice: Invoice,
    user: UserProfile,
    locale?: string
): PdfData {
    if (!invoice) throw new Error("buildPdfData: 'invoice' gereklidir.");
    if (!user) throw new Error("buildPdfData: 'user' gereklidir.");
    if (!invoice.id || typeof invoice.id !== "string") {
        throw new Error("buildPdfData: 'invoice.id' string olmalıdır.");
    }
    if (typeof invoice.amount !== "number") {
        throw new Error("buildPdfData: 'invoice.amount' number olmalıdır.");
    }
    if (!invoice.currency_symbol) {
        throw new Error("buildPdfData: 'invoice.currency_symbol' gereklidir.");
    }

    const dateStr = toLocaleDateSafe(invoice.created_at, locale);
    if (!dateStr) {
        throw new Error(
            "buildPdfData: 'invoice.created_at' geçerli bir tarih olmalıdır."
        );
    }

    const dueDateStr = toLocaleDateSafe(invoice.due_date ?? null, locale);

    const pdfData: PdfData = {
        invoiceNumber: `INV-${last8(invoice.id)}`,
        date: dateStr,
        dueDate: dueDateStr,
        amount: invoice.amount,
        currency: str(invoice.currency_symbol),
        description: invoice.description ?? null,
        serviceType: invoice.service_type ? String(invoice.service_type) : "General",
        seller: {
            name: str(user.business_name) || str(user.email),
            taxId: str(user.tax_id),
            country: str(user.country),
            address: str(user.address),
            phone: str(user.phone),
        },
        customer: {
            name: str(invoice.customer_name) || "Customer",
            country: str(invoice.customer_country),
        },
        paymentDetails: {
            address: invoice.payment_address ?? null,
            network: invoice.network ?? null,
            requestId: invoice.request_id ?? null,
        },
    };

    return pdfData;
}

export const CHAIN_IDS: Record<string, number> = {
    // normalize to lowercase keys
    sepolia: 11155111,
    "base-sepolia": 84532,
    "polygon-amoy": 534351,
};

