-- Add extra settings columns to tenants table
ALTER TABLE tenants 
ADD COLUMN phone VARCHAR(20),
ADD COLUMN address TEXT,
ADD COLUMN currency VARCHAR(10) DEFAULT 'USD',
ADD COLUMN timezone VARCHAR(100) DEFAULT 'UTC',
ADD COLUMN settings JSONB DEFAULT '{}';
