-- Sample inventory and patients for Khan Medical.
-- Run after schema.sql. Safe to run more than once.
-- Quantities are the stock remaining after the sample invoice.

insert into public.medicines (
  id, name, generic_name, brand, strength, manufacturer, batch_number, expiry_date,
  purchase_price, selling_price, quantity, min_stock, category
) values
  ('10000000-0000-4000-8000-000000000001', 'Panadol', 'Paracetamol', 'GSK', '500mg Tablet', 'GSK', 'PN-24091', current_date + 420, 18, 25, 18, 20, 'Analgesic'),
  ('10000000-0000-4000-8000-000000000002', 'Augmentin', 'Amoxicillin + Clavulanate', 'GSK', '625mg Tablet', 'GSK', 'AG-11820', current_date + 240, 320, 420, 40, 10, 'Antibiotic'),
  ('10000000-0000-4000-8000-000000000003', 'Brufen', 'Ibuprofen', 'Abbott', '400mg Tablet', 'Abbott', 'BR-55210', current_date + 300, 12, 20, 8, 15, 'Analgesic'),
  ('10000000-0000-4000-8000-000000000004', 'Losec', 'Omeprazole', 'AstraZeneca', '20mg Capsule', 'AstraZeneca', 'LS-90311', current_date + 500, 35, 55, 60, 12, 'Antacid'),
  ('10000000-0000-4000-8000-000000000005', 'Glucophage', 'Metformin', 'Merck', '500mg Tablet', 'Merck', 'GL-22018', current_date + 20, 8, 15, 25, 10, 'Diabetes'),
  ('10000000-0000-4000-8000-000000000006', 'Ventolin', 'Salbutamol', 'GSK', '100mcg Inhaler', 'GSK', 'VN-44102', current_date + 180, 210, 280, 14, 8, 'Respiratory'),
  ('10000000-0000-4000-8000-000000000007', 'Calpol', 'Paracetamol', 'GSK', '120mg/5ml Syrup', 'GSK', 'CP-77821', current_date + 260, 90, 140, 30, 10, 'Analgesic'),
  ('10000000-0000-4000-8000-000000000008', 'Disprin', 'Aspirin', 'Reckitt', '300mg Tablet', 'Reckitt', 'DS-10002', current_date - 15, 6, 12, 5, 20, 'Cardiac')
on conflict (id) do nothing;

insert into public.treatment_materials (
  id, name, generic_name, brand, strength, manufacturer, batch_number, expiry_date,
  purchase_price, selling_price, quantity, min_stock, category
) values
  ('20000000-0000-4000-8000-000000000001', 'Surgical gloves', 'Latex examination gloves', 'MedPro', 'Medium, box', 'MedPro', 'GLV-331', current_date + 700, 8, 15, 4, 20, 'PPE'),
  ('20000000-0000-4000-8000-000000000002', 'Disposable syringe', null, 'BD', '5ml', 'BD', 'SY-1904', current_date + 800, 6, 12, 100, 30, 'Injection'),
  ('20000000-0000-4000-8000-000000000003', 'Cotton roll', 'Absorbent cotton', 'Local', '500g', 'Clinic Supply', 'CT-88', null, 70, 110, 12, 10, 'Dressing'),
  ('20000000-0000-4000-8000-000000000004', 'Crepe bandage', null, 'Dynacare', '10cm', 'Dynacare', 'CB-12', null, 40, 70, 6, 15, 'Dressing'),
  ('20000000-0000-4000-8000-000000000005', 'Alcohol swabs', 'Isopropyl alcohol 70%', 'Webcol', 'Box of 100', 'Webcol', 'AS-55', current_date + 400, 90, 140, 80, 25, 'Disinfectant'),
  ('20000000-0000-4000-8000-000000000006', 'IV cannula', null, 'Vasofix', '20G', 'B. Braun', 'IV-20', current_date + 600, 25, 45, 18, 20, 'Injection')
on conflict (id) do nothing;

insert into public.patients (id, name, phone, age, gender, address, notes) values
  ('30000000-0000-4000-8000-000000000001', 'Ayesha Khan', '03001234567', 34, 'female', 'House 12, Block B, Gulshan-e-Iqbal', 'Prefers evening pickup'),
  ('30000000-0000-4000-8000-000000000002', 'Hassan Raza', '03219876543', 51, 'male', 'Flat 4, Clifton', 'Diabetic — check metformin stock'),
  ('30000000-0000-4000-8000-000000000003', 'Fatima Noor', '03335550111', 8, 'female', 'PECHS Block 2', 'Pediatric doses only'),
  ('30000000-0000-4000-8000-000000000004', 'Omar Siddiqui', '03451112233', 67, 'male', 'DHA Phase 6', null),
  ('30000000-0000-4000-8000-000000000005', 'Sana Malik', '03127654321', 29, 'female', 'North Nazimabad', 'Allergic to penicillin')
on conflict (id) do nothing;

insert into public.bills (
  id, bill_number, patient_id, customer_name, subtotal, discount, tax, grand_total, status, notes, created_at
) values (
  '40000000-0000-4000-8000-000000000001',
  'KM-SEED-0001',
  '30000000-0000-4000-8000-000000000001',
  'Ayesha Khan',
  65,
  5,
  0,
  60,
  'paid',
  'Counter sale',
  now()
)
on conflict (id) do nothing;

insert into public.bill_items (id, bill_id, item_kind, item_id, item_name, quantity, unit_price, line_total) values
  ('50000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', 'medicine', '10000000-0000-4000-8000-000000000001', 'Panadol', 2, 25, 50),
  ('50000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000001', 'material', '20000000-0000-4000-8000-000000000001', 'Surgical gloves', 1, 15, 15)
on conflict (id) do nothing;
