import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { env } from '../../config/env';


const dir = path.dirname(env.DB_FILE);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });


export const db = new Database(env.DB_FILE);


db.pragma('journal_mode = WAL');


type Migration = { id: number; name: string; sql: string };
const migrations: Migration[] = [
    {
        id: 1,
        name: 'init',
        sql: `
CREATE TABLE IF NOT EXISTS _migrations (
id INTEGER PRIMARY KEY,
name TEXT NOT NULL UNIQUE
);


CREATE TABLE IF NOT EXISTS users (
id TEXT PRIMARY KEY,
email TEXT NOT NULL,
password_hash TEXT NOT NULL,
role TEXT NOT NULL DEFAULT 'USER',
created_at TEXT NOT NULL DEFAULT (datetime('now'))
);


CREATE TABLE IF NOT EXISTS invoices (
id TEXT PRIMARY KEY,
org_id TEXT,
number TEXT NOT NULL UNIQUE,
amount INTEGER NOT NULL,
currency TEXT NOT NULL DEFAULT 'USD',
status TEXT NOT NULL DEFAULT 'DRAFT',
payment_id TEXT,
created_at TEXT NOT NULL DEFAULT (datetime('now')),
updated_at TEXT
);


CREATE TABLE IF NOT EXISTS payments (
id TEXT PRIMARY KEY,
provider TEXT NOT NULL,
provider_ref TEXT UNIQUE,
amount INTEGER NOT NULL,
currency TEXT NOT NULL DEFAULT 'USD',
status TEXT NOT NULL DEFAULT 'PENDING',
invoice_id TEXT,
created_at TEXT NOT NULL DEFAULT (datetime('now')),
updated_at TEXT
);


CREATE TABLE IF NOT EXISTS refresh_tokens (
id TEXT PRIMARY KEY,
user_id TEXT NOT NULL,
token TEXT NOT NULL UNIQUE,
expires_at TEXT NOT NULL,
created_at TEXT NOT NULL DEFAULT (datetime('now')),
FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);


CREATE TABLE IF NOT EXISTS audit_logs (
id TEXT PRIMARY KEY,
actor_id TEXT,
action TEXT NOT NULL,
entity TEXT,
entity_id TEXT,
meta TEXT,
created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`
    },
    {
        id: 2,
        name: 'dual_auth_support',
        sql: `
-- Add new fields to users table for dual auth support
ALTER TABLE users ADD COLUMN auth_type TEXT NOT NULL DEFAULT 'email';
ALTER TABLE users ADD COLUMN wallet_address TEXT;
ALTER TABLE users ADD COLUMN managed_wallet_id TEXT;
ALTER TABLE users ADD COLUMN web3_verified INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN kyc_status TEXT NOT NULL DEFAULT 'none';
ALTER TABLE users ADD COLUMN creator_type TEXT;

-- Make email nullable for wallet-only users
-- Note: SQLite doesn't support modifying constraints directly, so we'll handle this in application logic

-- Create managed_wallets table for non-Web3 users
CREATE TABLE IF NOT EXISTS managed_wallets (
id TEXT PRIMARY KEY,
user_id TEXT NOT NULL,
wallet_address TEXT NOT NULL,
private_key_encrypted TEXT NOT NULL,
created_at TEXT NOT NULL DEFAULT (datetime('now')),
FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- Create wallet_connections table for Web3 users
CREATE TABLE IF NOT EXISTS wallet_connections (
id TEXT PRIMARY KEY,
user_id TEXT NOT NULL,
wallet_address TEXT NOT NULL,
chain_id INTEGER NOT NULL,
connected_at TEXT NOT NULL DEFAULT (datetime('now')),
is_primary INTEGER DEFAULT 0,
FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_wallet_address ON users(wallet_address);
CREATE INDEX IF NOT EXISTS idx_users_auth_type ON users(auth_type);
CREATE INDEX IF NOT EXISTS idx_managed_wallets_user_id ON managed_wallets(user_id);
CREATE INDEX IF NOT EXISTS idx_wallet_connections_user_id ON wallet_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_wallet_connections_wallet_address ON wallet_connections(wallet_address);
`
    },
    {
        id: 3,
        name: 'request_network_support',
        sql: `
-- Add Request Network fields to invoices table
ALTER TABLE invoices ADD COLUMN request_id TEXT;
ALTER TABLE invoices ADD COLUMN request_status TEXT DEFAULT 'created';
ALTER TABLE invoices ADD COLUMN payment_address TEXT;
ALTER TABLE invoices ADD COLUMN currency_symbol TEXT DEFAULT 'ETH';
ALTER TABLE invoices ADD COLUMN network TEXT DEFAULT 'sepolia';

-- Create indexes for Request Network fields (UNIQUE constraint via index)
CREATE UNIQUE INDEX IF NOT EXISTS idx_invoices_request_id_unique ON invoices(request_id);
CREATE INDEX IF NOT EXISTS idx_invoices_request_status ON invoices(request_status);
CREATE INDEX IF NOT EXISTS idx_invoices_payment_address ON invoices(payment_address);
`
    },
    {
        id: 4,
        name: 'payment_tracking_support',
        sql: `
-- Add payment tracking fields to invoices table
ALTER TABLE invoices ADD COLUMN client_email TEXT;
ALTER TABLE invoices ADD COLUMN description TEXT;
ALTER TABLE invoices ADD COLUMN due_date TEXT;
ALTER TABLE invoices ADD COLUMN payment_tx_hash TEXT;
ALTER TABLE invoices ADD COLUMN paid_amount TEXT;
ALTER TABLE invoices ADD COLUMN paid_at TEXT;

-- Create indexes for payment tracking
CREATE INDEX IF NOT EXISTS idx_invoices_client_email ON invoices(client_email);
CREATE INDEX IF NOT EXISTS idx_invoices_due_date ON invoices(due_date);
CREATE INDEX IF NOT EXISTS idx_invoices_payment_tx_hash ON invoices(payment_tx_hash);
CREATE INDEX IF NOT EXISTS idx_invoices_paid_at ON invoices(paid_at);
`
    },
    {
        id: 5,
        name: 'seller_customer_data',
        sql: `
-- Add seller profile fields to users table
ALTER TABLE users ADD COLUMN business_name TEXT;
ALTER TABLE users ADD COLUMN tax_id TEXT;
ALTER TABLE users ADD COLUMN country TEXT;
ALTER TABLE users ADD COLUMN address TEXT;
ALTER TABLE users ADD COLUMN phone TEXT;

-- Add customer data fields to invoices table
ALTER TABLE invoices ADD COLUMN customer_name TEXT;
ALTER TABLE invoices ADD COLUMN customer_country TEXT;
ALTER TABLE invoices ADD COLUMN customer_address TEXT;
ALTER TABLE invoices ADD COLUMN customer_tax_id TEXT;

-- Create indexes for seller/customer data
CREATE INDEX IF NOT EXISTS idx_users_business_name ON users(business_name);
CREATE INDEX IF NOT EXISTS idx_users_country ON users(country);
CREATE INDEX IF NOT EXISTS idx_invoices_customer_name ON invoices(customer_name);
CREATE INDEX IF NOT EXISTS idx_invoices_customer_country ON invoices(customer_country);
`
    },
    {
        id: 6,
        name: 'simplify_customer_data',
        sql: `
-- Remove unnecessary customer fields (keep only name and country for external payers)
-- SQLite doesn't support DROP COLUMN, so we'll handle this in application logic
-- New invoices will only use customer_name and customer_country

-- Add comment indicating deprecated fields
-- customer_address and customer_tax_id are now deprecated and unused
`
    },
    {
        id: 7,
        name: 'add_service_type',
        sql: `
-- Add service type field for creator/influencer services
ALTER TABLE invoices ADD COLUMN service_type TEXT;

-- Create index for service type filtering
CREATE INDEX IF NOT EXISTS idx_invoices_service_type ON invoices(service_type);
`
    },
    {
        id: 8,
        name: 'multi_currency_network_support',
        sql: `
-- Add support for multiple currencies and networks
ALTER TABLE invoices ADD COLUMN preferred_currency TEXT DEFAULT 'ETH';
ALTER TABLE invoices ADD COLUMN preferred_network TEXT DEFAULT 'sepolia';
ALTER TABLE invoices ADD COLUMN currency_decimals INTEGER DEFAULT 18;

-- Update existing records to have explicit values
UPDATE invoices SET preferred_currency = 'ETH', preferred_network = 'sepolia', currency_decimals = 18 WHERE preferred_currency IS NULL;

-- Create indexes for better filtering
CREATE INDEX IF NOT EXISTS idx_invoices_preferred_currency ON invoices(preferred_currency);
CREATE INDEX IF NOT EXISTS idx_invoices_preferred_network ON invoices(preferred_network);

-- Add user preferences for default currency/network
ALTER TABLE users ADD COLUMN default_currency TEXT DEFAULT 'ETH';
ALTER TABLE users ADD COLUMN default_network TEXT DEFAULT 'sepolia';
`
    },

    {
        id: 10,
        name: 'request_network_v2_payment_reference',
        sql: `
ALTER TABLE invoices ADD COLUMN payment_reference TEXT;

-- 💡 önce user_id kolonunu ekle
ALTER TABLE invoices ADD COLUMN user_id TEXT;

-- Backfill user_id from org_id (opsiyonel)
UPDATE invoices
SET user_id = org_id
WHERE user_id IS NULL AND org_id IS NOT NULL;

-- Indexler
CREATE INDEX IF NOT EXISTS idx_invoices_user_id ON invoices(user_id);
CREATE INDEX IF NOT EXISTS idx_invoices_payment_reference ON invoices(payment_reference);
`
    }
];


export async function ensureMigrations() {
    // Ensure _migrations table exists first
    db.exec(`CREATE TABLE IF NOT EXISTS _migrations (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL UNIQUE
    )`);

    // Get applied migrations
    const applied = db.prepare('SELECT name FROM _migrations').all() as { name: string }[];
    const appliedNames = new Set(applied.map(m => m.name));

    // Apply pending migrations
    for (const migration of migrations) {
        if (!appliedNames.has(migration.name)) {
            console.log(`Applying migration: ${migration.name}`);

            // Execute migration SQL
            db.exec(migration.sql);

            // Record migration as applied
            db.prepare('INSERT INTO _migrations (id, name) VALUES (?, ?)')
                .run(migration.id, migration.name);

            console.log(`✓ Migration ${migration.name} applied successfully`);
        }
    }

    console.log('✓ Database migrations completed');
}