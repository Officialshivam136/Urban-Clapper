-- One real payment covers one booking. Case and surrounding spaces do not make a reference different.
create unique index payments_reference_once on payments (lower(btrim(reference)));
