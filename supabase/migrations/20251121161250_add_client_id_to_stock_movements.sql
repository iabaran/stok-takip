/*
  # Add Client ID to Stock Movements

  1. Changes
    - Add `client_id` UUID column to `stock_movements` table
    - Add foreign key constraint to `clients` table
    - Field is optional (nullable) for backwards compatibility
  
  2. Notes
    - Allows tracking which client received products
    - Existing records remain unchanged (client_id will be NULL)
    - Can be used to show customer purchase history
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stock_movements' AND column_name = 'client_id'
  ) THEN
    ALTER TABLE stock_movements ADD COLUMN client_id uuid REFERENCES clients(id) ON DELETE SET NULL;
  END IF;
END $$;