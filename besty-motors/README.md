# Besty Motors dashboard

## Supabase
1. Create a project at supabase.com.
2. SQL Editor: paste supabase/schema.sql and run it once.
3. Authentication > Users > Add user (tick Auto Confirm). Create md@bestymotors.example.com, manager@bestymotors.example.com and reception@bestymotors.example.com with strong passwords.
4. SQL Editor, give each login its role:

       insert into profiles(id,name,role)
       select id, case split_part(email,'@',1) when 'md' then 'Managing Director' when 'manager' then 'Workshop Manager' else 'Reception' end,
       case split_part(email,'@',1) when 'md' then 'md' when 'manager' then 'mgr' else 'rec' end
       from auth.users where email like '%@bestymotors.example.com';

5. Authentication settings: turn off new user sign-ups.
6. Put your Project URL and anon key in js/config.js.

## Vercel
Push this folder to GitHub, then in Vercel choose Add New > Project, import the repo, set Framework Preset to "Other" and Deploy. No build command is needed.

Sign in with md, manager or reception. Add mechanics under Incentive Setup.
