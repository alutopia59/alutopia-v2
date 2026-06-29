-- Migration v2 : ajout colonne statut sur la table volets
ALTER TABLE volets ADD COLUMN IF NOT EXISTS statut text DEFAULT 'en_cours';

-- Vérification
SELECT id, ref_client, statut FROM volets LIMIT 5;
