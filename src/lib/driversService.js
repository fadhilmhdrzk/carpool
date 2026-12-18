import { supabase } from './supabase';

export const mapDbDriverToFrontend = (d) => ({
  id: d.id,
  name: d.name,
  createdAt: d.created_at,
});

// Fetch semua driver aktif dari Supabase
export const fetchDriversFromSupabase = async () => {
  try {
    const { data, error } = await supabase
      .from('drivers')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      console.warn('Error fetching drivers from Supabase:', error.message);
      return null;
    }
    return data ? data.map(mapDbDriverToFrontend) : [];
  } catch (err) {
    console.warn('Supabase drivers fetch error:', err);
    return null;
  }
};

// Tambah driver baru ke Supabase
export const insertDriverToSupabase = async (name) => {
  try {
    const { data, error } = await supabase
      .from('drivers')
      .insert([{ name: name.trim() }])
      .select()
      .single();

    if (error) {
      console.error('Error inserting driver to Supabase:', error);
      return { data: null, error: error.message };
    }
    return { data: data ? mapDbDriverToFrontend(data) : null, error: null };
  } catch (err) {
    console.error('Supabase driver insert error:', err);
    return { data: null, error: err.message };
  }
};

// Update nama driver di Supabase
export const updateDriverInSupabase = async (driverId, name) => {
  try {
    const { data, error } = await supabase
      .from('drivers')
      .update({ name: name.trim() })
      .eq('id', driverId)
      .select()
      .single();

    if (error) {
      console.error('Error updating driver in Supabase:', error);
      return { data: null, error: error.message };
    }
    return { data: data ? mapDbDriverToFrontend(data) : null, error: null };
  } catch (err) {
    console.error('Supabase driver update error:', err);
    return { data: null, error: err.message };
  }
};

// Hapus driver dari Supabase (tidak menghapus histori di tabel trips)
export const deleteDriverFromSupabase = async (driverId) => {
  try {
    const { error } = await supabase
      .from('drivers')
      .delete()
      .eq('id', driverId);

    if (error) {
      console.error('Error deleting driver from Supabase:', error);
      return { ok: false, error: error.message };
    }
    return { ok: true, error: null };
  } catch (err) {
    console.error('Supabase driver delete error:', err);
    return { ok: false, error: err.message };
  }
};

