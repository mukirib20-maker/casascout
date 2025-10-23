import express from 'express';
import multer from 'multer';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ 
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Search units
router.get('/search', async (req, res) => {
    try {
        const { location, unit_type, min_price, max_price } = req.query;
        
        let query = supabase
            .from('units')
            .select(`
                *,
                unit_charges(*),
                profiles:lessor_id (email, phone, location, avatar_url)
            `)
            .eq('is_active', true);

        if (location) query = query.ilike('location', `%${location}%`);
        if (unit_type) query = query.eq('unit_type', unit_type);
        if (min_price) query = query.gte('rent_amount', min_price);
        if (max_price) query = query.lte('rent_amount', max_price);

        const { data, error } = await query;

        if (error) throw error;
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Upload unit photos
router.post('/:unitId/photos', upload.array('photos', 10), async (req, res) => {
    try {
        const { unitId } = req.params;
        const files = req.files;
        
        const photoUrls = [];
        
        for (const file of files) {
            const fileName = `${unitId}/${Date.now()}-${file.originalname}`;
            
            const { data, error } = await supabase.storage
                .from('unit-photos')
                .upload(fileName, file.buffer, {
                    contentType: file.mimetype
                });

            if (error) throw error;
            
            const { data: { publicUrl } } = supabase.storage
                .from('unit-photos')
                .getPublicUrl(fileName);
                
            photoUrls.push(publicUrl);
        }

        // Update unit with photo URLs
        const { error: updateError } = await supabase
            .from('units')
            .update({ photos: photoUrls })
            .eq('id', unitId);

        if (updateError) throw updateError;
        
        res.json({ success: true, photoUrls });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;