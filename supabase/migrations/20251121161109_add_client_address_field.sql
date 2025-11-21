/*
  # Add Address Field to Clients

  1. Changes
    - Add `address` text column to `clients` table
    - Field is optional (nullable)
  
  2. Notes
    - No data loss - existing records remain unchanged
    - New field allows storing client address information
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'clients' AND column_name = 'address'
  ) THEN
    ALTER TABLE clients ADD COLUMN address text;
  END IF;
END $$;