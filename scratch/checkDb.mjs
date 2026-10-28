import { fetchVehiclesFromSupabase } from '../src/lib/vehiclesService.js';
import { fetchTripsFromSupabase } from '../src/lib/tripsService.js';

async function checkData() {
  const vehicles = await fetchVehiclesFromSupabase();
  const trips = await fetchTripsFromSupabase();
  console.log('--- DB VEHICLES ---');
  console.log(JSON.stringify(vehicles, null, 2));
  console.log('--- DB TRIPS ---');
  console.log(JSON.stringify(trips, null, 2));
}

checkData();
