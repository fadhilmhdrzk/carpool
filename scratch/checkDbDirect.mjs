import { createClient } from '@supabase/supabase-js';

const url = 'https://tvnerekfcthkwiakvkuh.supabase.co';
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR2bmVyZWtmY3Roa3dpYWt2a3VoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA1NTA0NTMsImV4cCI6MjEwNjEyNjQ1M30.wprbREfaEt5Qu3-inPHohvq75l5fnRMYhFrLO6HwZL4';

const supabase = createClient(url, key);

async function checkData() {
  const { data: vehicles } = await supabase.from('vehicles').select('*');
  const { data: trips } = await supabase.from('trips').select('*');
  console.log('--- DB VEHICLES ---');
  console.log(JSON.stringify(vehicles, null, 2));
  console.log('--- DB TRIPS ---');
  console.log(JSON.stringify(trips, null, 2));
}

checkData();
