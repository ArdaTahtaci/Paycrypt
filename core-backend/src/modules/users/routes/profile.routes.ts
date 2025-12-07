import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../../infra/database/db';
import { authGuard } from '../../auth/services/jwt';

export const profileRouter = Router();

// Schema for seller profile updates
const updateSellerProfileSchema = z.object({
    businessName: z.string().min(1).max(200).optional(),
    taxId: z.string().max(50).optional(),
    country: z.string().min(2).max(100).optional(),
    address: z.string().max(500).optional(),
    phone: z.string().max(20).optional(),
});

/**
 * GET /profile/seller
 * Get current user's seller profile data
 */
profileRouter.get('/seller', authGuard(), async (req, res) => {
    try {
        const userId = (req as any).user.sub;

        const profile = db.prepare(`
            SELECT 
                business_name,
                tax_id,
                country,
                address,
                phone,
                email,
                created_at
            FROM users 
            WHERE id = ?
        `).get(userId) as any;

        if (!profile) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({
            businessName: profile.business_name || '',
            taxId: profile.tax_id || '',
            country: profile.country || '',
            address: profile.address || '',
            phone: profile.phone || '',
            email: profile.email,
            createdAt: profile.created_at
        });

    } catch (error) {
        console.error('Error fetching seller profile:', error);
        res.status(500).json({ error: 'Failed to fetch seller profile' });
    }
});

/**
 * PUT /profile/seller
 * Update current user's seller profile data
 */
profileRouter.put('/seller', authGuard(), async (req, res) => {
    try {
        const userId = (req as any).user.sub;
        const parsed = updateSellerProfileSchema.safeParse(req.body);

        if (!parsed.success) {
            return res.status(400).json({
                error: 'Invalid seller profile data',
                details: parsed.error.flatten()
            });
        }

        const { businessName, taxId, country, address, phone } = parsed.data;

        // Build dynamic update query
        const updateFields = [];
        const updateValues = [];

        if (businessName !== undefined) {
            updateFields.push('business_name = ?');
            updateValues.push(businessName);
        }
        if (taxId !== undefined) {
            updateFields.push('tax_id = ?');
            updateValues.push(taxId);
        }
        if (country !== undefined) {
            updateFields.push('country = ?');
            updateValues.push(country);
        }
        if (address !== undefined) {
            updateFields.push('address = ?');
            updateValues.push(address);
        }
        if (phone !== undefined) {
            updateFields.push('phone = ?');
            updateValues.push(phone);
        }

        if (updateFields.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }

        updateValues.push(userId);

        const updateQuery = `
            UPDATE users 
            SET ${updateFields.join(', ')}
            WHERE id = ?
        `;

        const result = db.prepare(updateQuery).run(...updateValues);

        if (result.changes === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        console.log(`✅ Seller profile updated for user ${userId}`);

        // Return updated profile
        const updatedProfile = db.prepare(`
            SELECT 
                business_name,
                tax_id,
                country,
                address,
                phone,
                email
            FROM users 
            WHERE id = ?
        `).get(userId) as any;

        res.json({
            message: 'Seller profile updated successfully',
            profile: {
                businessName: updatedProfile.business_name || '',
                taxId: updatedProfile.tax_id || '',
                country: updatedProfile.country || '',
                address: updatedProfile.address || '',
                phone: updatedProfile.phone || '',
                email: updatedProfile.email
            }
        });

    } catch (error) {
        console.error('Error updating seller profile:', error);
        res.status(500).json({ error: 'Failed to update seller profile' });
    }
});

export default profileRouter; 