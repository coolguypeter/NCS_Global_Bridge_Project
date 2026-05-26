import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'YOUR_SUPABASE_URL'; // I don't have this
const supabaseAnonKey = 'YOUR_ANON_KEY'; // I don't have this

const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function checkData() {
  const { data: publicProfiles, error: pError } = await supabase
    .from('public_profiles')
    .select('*')
    .limit(5);

  console.log('--- public_profiles sample ---');
  if (pError) console.error(pError);
  else console.log(JSON.stringify(publicProfiles, null, 2));

  // Note: This might fail due to RLS if not authenticated
  const { data: profiles, error: prError } = await supabase
    .from('profiles')
    .select('id, name, student_id')
    .limit(5);

  console.log('--- profiles sample ---');
  if (prError) console.error(prError);
  else console.log(JSON.stringify(profiles, null, 2));
}
