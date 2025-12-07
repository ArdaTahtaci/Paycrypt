function normalizeStatus(input: string) {
    const s = String(input || '').toLowerCase();
    if (['paid', 'confirmed', 'success', 'succeeded', 'completed', 'settled'].includes(s)) return 'paid';
    if (['pending', 'processing', 'in_progress', 'partially_paid', 'partial', 'accepted'].includes(s)) return 'pending';
    if (['expired', 'canceled', 'cancelled', 'failed', 'error', 'rejected'].includes(s)) return 'created';
    return s || 'created';
}

function safeParseTimestamp(ts: unknown) {
    if (ts == null) return null;
    const n = typeof ts === 'number' ? ts : Number(ts);
    if (!Number.isFinite(n)) return null;
    // saniye/ms normalize
    return n > 1e12 ? Math.floor(n / 1000) : Math.floor(n);
}
