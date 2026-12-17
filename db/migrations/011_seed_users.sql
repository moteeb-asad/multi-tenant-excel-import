-- One demo user per company. Local demo passwords only:
--   user@alpha.example  alpha
--   user@beta.example   beta
-- The hashes are scrypt (see src/features/auth/server/password.ts).
insert into app_users (company_id, email, password_hash)
select id, 'user@alpha.example',
       'scrypt$131072$8$1$Vg0IUAg/+US9SeYLRFepCw==$+92dtXWtDsbFoBzJRI+HWCqymiy5cRbkAIEMXzjGoyuBRU8TWGPeFaoPkRJMdXojf6UHXJ1Yxl2n1Pqwb6SdQg=='
from companies where code = 'ALPHA';

insert into app_users (company_id, email, password_hash)
select id, 'user@beta.example',
       'scrypt$131072$8$1$/UcDhlxueewA5/1LSjeNNQ==$Sqe7rC6nJC5XPy32tPTQlqHxcKK65oiPNpv/rOBMWApxLmEXVkfq17Mduu1QvJ4Z3GEdQKGPUFp5rHwJ3LfN/w=='
from companies where code = 'BETA';
