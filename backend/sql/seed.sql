-- Seed Data for Mini E-commerce Management System
-- Note: Demo user accounts with bcrypt password hashes are seeded via `npm run db:init`.

USE mini_ecommerce;

INSERT INTO roles (name, description) VALUES
  ('customer', 'Standard shopper who can browse products, manage a cart, and place orders'),
  ('admin', 'Store administrator who can manage categories, products, orders, and view sales summaries')
ON DUPLICATE KEY UPDATE
  description = VALUES(description);

INSERT INTO categories (name, slug, description) VALUES
  ('Electronics', 'electronics', 'Laptops, headphones, smart accessories, and everyday tech'),
  ('Fashion', 'fashion', 'Apparel, footwear, and lifestyle accessories'),
  ('Home & Living', 'home-living', 'Workspace, lighting, and home essentials'),
  ('Books & Stationery', 'books-stationery', 'Programming guides, notebooks, and desk supplies')
ON DUPLICATE KEY UPDATE
  description = VALUES(description);

INSERT INTO products (category_id, name, slug, description, price, stock_quantity, image_url, is_active)
SELECT c.id, p.name, p.slug, p.description, p.price, p.stock_quantity, p.image_url, 1
FROM (
  SELECT 'electronics' AS cat_slug, 'Wireless Noise-Canceling Headphones' AS name, 'wireless-noise-canceling-headphones' AS slug,
         'Over-ear Bluetooth 5.3 headphones with 30-hour battery life and USB-C fast charging.' AS description,
         79.99 AS price, 25 AS stock_quantity, NULL AS image_url
  UNION ALL
  SELECT 'electronics', 'Mechanical Compact Keyboard', 'mechanical-compact-keyboard',
         '75% tactile mechanical keyboard with hot-swappable switches and warm backlight.',
         64.50, 18, NULL
  UNION ALL
  SELECT 'electronics', 'USB-C 7-in-1 Hub Adapter', 'usb-c-7-in-1-hub-adapter',
         'Aluminum multiport hub with 4K HDMI, SD/TF reader, and 100W PD pass-through.',
         34.00, 40, NULL
  UNION ALL
  SELECT 'fashion', 'Classic Canvas Backpack', 'classic-canvas-backpack',
         'Water-resistant everyday laptop backpack with padded 15-inch sleeve.',
         45.00, 30, NULL
  UNION ALL
  SELECT 'fashion', 'Cotton Crewneck Sweatshirt', 'cotton-crewneck-sweatshirt',
         'Midweight 100% organic cotton crewneck sweatshirt in slate charcoal.',
         38.00, 22, NULL
  UNION ALL
  SELECT 'home-living', 'Minimalist LED Desk Lamp', 'minimalist-led-desk-lamp',
         'Adjustable aluminum desk lamp with 3 color temperatures and stepless dimming.',
         29.99, 35, NULL
  UNION ALL
  SELECT 'books-stationery', 'Full-Stack Web Engineering Notebook', 'full-stack-web-engineering-notebook',
         'Dot-grid hardcover A5 engineering notebook with 192 archival pages.',
         16.50, 50, NULL
) AS p
INNER JOIN categories c ON c.slug = p.cat_slug
ON DUPLICATE KEY UPDATE
  price = VALUES(price),
  stock_quantity = VALUES(stock_quantity),
  description = VALUES(description);
