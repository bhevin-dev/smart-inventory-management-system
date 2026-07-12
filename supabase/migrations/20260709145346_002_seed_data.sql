/*
# Seed Data for Smart Inventory System

This migration populates the database with demo data:
- 10 Suppliers
- 20 Products across categories
- 15 Purchase orders with items

Uses existing category IDs from the categories table.
*/

-- Insert Suppliers
INSERT INTO suppliers (id, name, contact_person, email, phone, address, city, country, postal_code, website, tax_id, payment_terms, rating, notes) VALUES
    ('550e8400-e29b-41d4-a716-446655440001', 'Global Electronics Inc.', 'John Smith', 'john@globalelectronics.com', '+1 555 123 4567', '123 Tech Park', 'San Francisco', 'USA', '94102', 'www.globalelectronics.com', 'US-123456789', 'Net 30', 5, 'Primary electronics supplier'),
    ('550e8400-e29b-41d4-a716-446655440002', 'Fashion Forward Ltd.', 'Sarah Johnson', 'sarah@fashionforward.com', '+1 555 234 5678', '456 Style Avenue', 'New York', 'USA', '10001', 'www.fashionforward.com', 'US-234567890', 'Net 45', 4, 'Fashion and apparel supplier'),
    ('550e8400-e29b-41d4-a716-446655440003', 'Fresh Foods Co.', 'Mike Chen', 'mike@freshfoods.com', '+1 555 345 6789', '789 Market Street', 'Chicago', 'USA', '60601', 'www.freshfoods.com', 'US-345678901', 'Net 15', 5, 'Organic food supplier'),
    ('550e8400-e29b-41d4-a716-446655440004', 'Office Pro Supplies', 'Emily Davis', 'emily@officepro.com', '+1 555 456 7890', '321 Business Blvd', 'Seattle', 'USA', '98101', 'www.officepro.com', 'US-456789012', 'Net 30', 4, 'Office supplies'),
    ('550e8400-e29b-41d4-a716-446655440005', 'Hardware Solutions LLC', 'Tom Wilson', 'tom@hardwaresolutions.com', '+1 555 567 8901', '654 Industrial Way', 'Detroit', 'USA', '48201', 'www.hardwaresolutions.com', 'US-567890123', 'Net 45', 5, 'Industrial hardware'),
    ('550e8400-e29b-41d4-a716-446655440006', 'MedEquip Plus', 'Dr. Lisa Brown', 'lisa@medequipplus.com', '+1 555 678 9012', '987 Medical Center Dr', 'Boston', 'USA', '02101', 'www.medequipplus.com', 'US-678901234', 'Net 30', 5, 'Medical supplies'),
    ('550e8400-e29b-41d4-a716-446655440007', 'TechComponents Ltd.', 'Alex Lee', 'alex@techcomponents.com', '+44 20 1234 5678', '42 Innovation Street', 'London', 'UK', 'EC1A 1BB', 'www.techcomponents.com', 'UK-789012345', 'Net 30', 4, 'UK electronics'),
    ('550e8400-e29b-41d4-a716-446655440008', 'Asian Imports Co.', 'Wei Zhang', 'wei@asianimports.com', '+86 21 1234 5678', '100 Trade Center', 'Shanghai', 'China', '200001', 'www.asianimports.com', 'CN-890123456', 'Net 60', 3, 'Bulk importer'),
    ('550e8400-e29b-41d4-a716-446655440009', 'Euro Fashion Group', 'Marie Dubois', 'marie@eurofashion.com', '+33 1 2345 6789', '15 Avenue des Modes', 'Paris', 'France', '75001', 'www.eurofashion.com', 'FR-901234567', 'Net 45', 4, 'European fashion'),
    ('550e8400-e29b-41d4-a716-446655440010', 'Green Organics', 'David Green', 'david@greenorganics.com', '+1 555 890 1234', '222 Organic Lane', 'Portland', 'USA', '97201', 'www.greenorganics.com', 'US-012345678', 'Net 15', 5, 'Organic products')
ON CONFLICT (id) DO NOTHING;

-- Insert Products using actual category IDs
INSERT INTO products (id, sku, name, description, category_id, supplier_id, unit_price, cost_price, quantity, reorder_level, unit, location) VALUES
    -- Electronics (category: b946d6a0-b9e0-4d6c-b168-e1d64b20a906)
    ('660e8400-e29b-41d4-a716-446655440001', 'ELEC-001', 'Wireless Bluetooth Headphones', 'Premium over-ear wireless headphones with noise cancellation', 'b946d6a0-b9e0-4d6c-b168-e1d64b20a906', '550e8400-e29b-41d4-a716-446655440001', 149.99, 75.00, 45, 10, 'pcs', 'Aisle 1, Shelf A'),
    ('660e8400-e29b-41d4-a716-446655440002', 'ELEC-002', 'Smart Watch Pro', 'Advanced fitness tracking smartwatch', 'b946d6a0-b9e0-4d6c-b168-e1d64b20a906', '550e8400-e29b-41d4-a716-446655440001', 299.99, 150.00, 30, 8, 'pcs', 'Aisle 1, Shelf B'),
    ('660e8400-e29b-41d4-a716-446655440003', 'ELEC-003', 'USB-C Hub 7-in-1', 'Multi-port USB-C hub with HDMI, SD card', 'b946d6a0-b9e0-4d6c-b168-e1d64b20a906', '550e8400-e29b-41d4-a716-446655440001', 49.99, 25.00, 8, 15, 'pcs', 'Aisle 1, Shelf C'),
    ('660e8400-e29b-41d4-a716-446655440004', 'ELEC-004', 'Wireless Charging Pad', 'Fast wireless charger Qi compatible', 'b946d6a0-b9e0-4d6c-b168-e1d64b20a906', '550e8400-e29b-41d4-a716-446655440007', 34.99, 18.00, 75, 20, 'pcs', 'Aisle 2, Shelf A'),
    ('660e8400-e29b-41d4-a716-446655440020', 'ELEC-005', 'Portable Power Bank 20000mAh', 'Fast charging power bank dual USB', 'b946d6a0-b9e0-4d6c-b168-e1d64b20a906', '550e8400-e29b-41d4-a716-446655440008', 59.99, 30.00, 55, 20, 'pcs', 'Aisle 2, Shelf B'),
    
    -- Clothing (category: 15b9b360-17ce-4cfa-8b12-901e0bf1ab81)
    ('660e8400-e29b-41d4-a716-446655440005', 'CLTH-001', 'Classic Cotton T-Shirt', 'Premium 100% cotton t-shirt', '15b9b360-17ce-4cfa-8b12-901e0bf1ab81', '550e8400-e29b-41d4-a716-446655440002', 29.99, 12.00, 5, 20, 'pcs', 'Aisle 3, Shelf A'),
    ('660e8400-e29b-41d4-a716-446655440006', 'CLTH-002', 'Denim Jacket Premium', 'Classic fit denim jacket', '15b9b360-17ce-4cfa-8b12-901e0bf1ab81', '550e8400-e29b-41d4-a716-446655440002', 89.99, 45.00, 28, 10, 'pcs', 'Aisle 3, Shelf B'),
    ('660e8400-e29b-41d4-a716-446655440007', 'CLTH-003', 'Running Shorts', 'Lightweight athletic shorts', '15b9b360-17ce-4cfa-8b12-901e0bf1ab81', '550e8400-e29b-41d4-a716-446655440009', 34.99, 15.00, 85, 25, 'pcs', 'Aisle 3, Shelf C'),
    
    -- Food & Beverages (category: 8a9587d1-7cdd-48dd-9329-c66129d47a3a)
    ('660e8400-e29b-41d4-a716-446655440008', 'FOOD-001', 'Organic Coffee Beans 1kg', 'Premium single-origin coffee', '8a9587d1-7cdd-48dd-9329-c66129d47a3a', '550e8400-e29b-41d4-a716-446655440003', 24.99, 12.00, 3, 10, 'pcs', 'Cold Storage A'),
    ('660e8400-e29b-41d4-a716-446655440009', 'FOOD-002', 'Almond Milk 1L Pack 6', 'Unsweetened organic almond milk', '8a9587d1-7cdd-48dd-9329-c66129d47a3a', '550e8400-e29b-41d4-a716-446655440003', 18.99, 9.00, 42, 15, 'pcs', 'Cold Storage B'),
    ('660e8400-e29b-41d4-a716-446655440010', 'FOOD-003', 'Organic Protein Bars 12pk', 'Plant-based protein bars', '8a9587d1-7cdd-48dd-9329-c66129d47a3a', '550e8400-e29b-41d4-a716-446655440010', 32.99, 16.00, 7, 10, 'pcs', 'Aisle 4, Shelf A'),
    
    -- Office Supplies (category: adf1e5f9-9435-4f34-9584-9cce6b78d57a)
    ('660e8400-e29b-41d4-a716-446655440011', 'OFFC-001', 'Ergonomic Office Chair', 'Adjustable mesh chair lumbar support', 'adf1e5f9-9435-4f34-9584-9cce6b78d57a', '550e8400-e29b-41d4-a716-446655440004', 299.99, 180.00, 12, 5, 'pcs', 'Furniture Section'),
    ('660e8400-e29b-41d4-a716-446655440012', 'OFFC-002', 'Premium Notebook Set', 'Leather-bound journal 3-pack', 'adf1e5f9-9435-4f34-9584-9cce6b78d57a', '550e8400-e29b-41d4-a716-446655440004', 24.99, 10.00, 65, 25, 'pcs', 'Aisle 5, Shelf B'),
    ('660e8400-e29b-41d4-a716-446655440013', 'OFFC-003', 'Mechanical Keyboard', 'RGB Cherry MX switches', 'adf1e5f9-9435-4f34-9584-9cce6b78d57a', '550e8400-e29b-41d4-a716-446655440004', 129.99, 65.00, 4, 8, 'pcs', 'Aisle 5, Shelf C'),
    
    -- Hardware (category: eab47b79-0f50-481f-9425-a432de5382f8)
    ('660e8400-e29b-41d4-a716-446655440014', 'HARD-001', 'Cordless Drill Pro', '20V lithium-ion drill kit', 'eab47b79-0f50-481f-9425-a432de5382f8', '550e8400-e29b-41d4-a716-446655440005', 149.99, 80.00, 18, 6, 'pcs', 'Hardware A'),
    ('660e8400-e29b-41d4-a716-446655440015', 'HARD-002', 'Tool Set 150-Piece', 'Professional mechanics set', 'eab47b79-0f50-481f-9425-a432de5382f8', '550e8400-e29b-41d4-a716-446655440005', 89.99, 45.00, 22, 8, 'pcs', 'Hardware B'),
    ('660e8400-e29b-41d4-a716-446655440016', 'HARD-003', 'Safety Helmet Pro', 'OSHA approved helmet', 'eab47b79-0f50-481f-9425-a432de5382f8', '550e8400-e29b-41d4-a716-446655440005', 34.99, 18.00, 0, 15, 'pcs', 'Safety Section'),
    
    -- Medical (category: d4b6eef2-f918-4b84-8152-c5b2c4641430)
    ('660e8400-e29b-41d4-a716-446655440017', 'MED-001', 'Digital Blood Pressure Monitor', 'Automatic BP monitor with memory', 'd4b6eef2-f918-4b84-8152-c5b2c4641430', '550e8400-e29b-41d4-a716-446655440006', 49.99, 25.00, 35, 12, 'pcs', 'Medical A'),
    ('660e8400-e29b-41d4-a716-446655440018', 'MED-002', 'Digital Thermometer 10pk', 'Fast-reading thermometers', 'd4b6eef2-f918-4b84-8152-c5b2c4641430', '550e8400-e29b-41d4-a716-446655440006', 29.99, 12.00, 6, 20, 'pcs', 'Medical B'),
    ('660e8400-e29b-41d4-a716-446655440019', 'MED-003', 'First Aid Kit Pro', '100-piece first aid kit', 'd4b6eef2-f918-4b84-8152-c5b2c4641430', '550e8400-e29b-41d4-a716-446655440006', 39.99, 20.00, 28, 10, 'pcs', 'Medical C')
ON CONFLICT (id) DO NOTHING;
