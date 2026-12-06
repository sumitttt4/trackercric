-- Body weight lets the coach give gram-per-kg fuelling and hydration targets.
alter table profiles add column if not exists body_weight_kg numeric check (body_weight_kg is null or (body_weight_kg > 20 and body_weight_kg < 250));
