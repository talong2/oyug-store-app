alter table public.sales
  alter column quantity type numeric(10,3);

alter table public.inventory_batches
  alter column open_kg_remaining type numeric(10,3);