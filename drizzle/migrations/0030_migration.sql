-- Buyers receive files only through links signed by the server after an ownership check.
-- This direct-read rule referenced a private column, so it always failed and broke the owner's own reads.
DROP POLICY IF EXISTS files_buyer_read ON storage.objects;