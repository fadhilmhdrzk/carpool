import { supabase } from './supabase';

const makeDeptId = (deptName) =>
  `dept-${deptName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

const makeDeptCode = (deptName) =>
  deptName.replace(/^Team\s+/i, '').trim() || deptName;

// Kelompokkan baris tabel employees (nama, departemen, jabatan) menjadi format departments frontend
export const groupEmployeesIntoDepartments = (rows, existingDepartments = []) => {
  const existingMetaMap = new Map();
  existingDepartments.forEach(d => {
    existingMetaMap.set(d.name, { id: d.id, code: d.code });
  });

  const deptMap = new Map();
  rows.forEach((row) => {
    const deptName = (row.departemen || 'Umum').trim();
    if (!deptMap.has(deptName)) {
      const meta = existingMetaMap.get(deptName);
      deptMap.set(deptName, {
        id: meta?.id || makeDeptId(deptName),
        name: deptName,
        code: meta?.code || makeDeptCode(deptName),
        employees: [],
      });
    }
    deptMap.get(deptName).employees.push({
      id: row.id,
      name: row.nama,
      position: row.jabatan,
    });
  });

  // Pertahankan departemen kosong yang baru dibuat secara lokal (belum punya karyawan di DB)
  existingDepartments.forEach((d) => {
    if (!deptMap.has(d.name) && (!d.employees || d.employees.length === 0)) {
      deptMap.set(d.name, d);
    }
  });

  return Array.from(deptMap.values());
};

// Fetch semua karyawan dari Supabase
export const fetchEmployeesFromSupabase = async () => {
  try {
    const { data, error } = await supabase
      .from('employees')
      .select('id, nama, departemen, jabatan')
      .order('created_at', { ascending: true });

    if (error) {
      console.warn('Error fetching employees from Supabase:', error.message);
      return null;
    }
    return data || [];
  } catch (err) {
    console.warn('Supabase employees fetch error:', err);
    return null;
  }
};

// Tambah karyawan baru ke Supabase
export const insertEmployeeToSupabase = async ({ nama, departemen, jabatan }) => {
  try {
    const { data, error } = await supabase
      .from('employees')
      .insert([{
        nama: nama.trim(),
        departemen: departemen.trim(),
        jabatan: jabatan.trim(),
      }])
      .select('id, nama, departemen, jabatan')
      .single();

    if (error) {
      console.error('Error inserting employee to Supabase:', error);
      return { data: null, error: error.message };
    }
    return { data, error: null };
  } catch (err) {
    console.error('Supabase employee insert error:', err);
    return { data: null, error: err.message };
  }
};

// Update data karyawan di Supabase
export const updateEmployeeInSupabase = async (empId, { nama, departemen, jabatan }) => {
  try {
    const { data, error } = await supabase
      .from('employees')
      .update({
        nama: nama.trim(),
        departemen: departemen.trim(),
        jabatan: jabatan.trim(),
      })
      .eq('id', empId)
      .select('id, nama, departemen, jabatan')
      .single();

    if (error) {
      console.error('Error updating employee in Supabase:', error);
      return { data: null, error: error.message };
    }
    return { data, error: null };
  } catch (err) {
    console.error('Supabase employee update error:', err);
    return { data: null, error: err.message };
  }
};

// Hapus karyawan dari Supabase
export const deleteEmployeeFromSupabase = async (empId) => {
  try {
    const { error } = await supabase
      .from('employees')
      .delete()
      .eq('id', empId);

    if (error) {
      console.error('Error deleting employee from Supabase:', error);
      return { ok: false, error: error.message };
    }
    return { ok: true, error: null };
  } catch (err) {
    console.error('Supabase employee delete error:', err);
    return { ok: false, error: err.message };
  }
};

// Rename departemen untuk semua karyawan di departemen tersebut
export const renameDepartmentInSupabase = async (oldDeptName, newDeptName) => {
  try {
    const { error } = await supabase
      .from('employees')
      .update({ departemen: newDeptName.trim() })
      .eq('departemen', oldDeptName);

    if (error) {
      console.error('Error renaming department in Supabase:', error);
      return { ok: false, error: error.message };
    }
    return { ok: true, error: null };
  } catch (err) {
    console.error('Supabase department rename error:', err);
    return { ok: false, error: err.message };
  }
};

// Hapus seluruh karyawan dalam departemen tertentu
export const deleteDepartmentFromSupabase = async (deptName) => {
  try {
    const { error } = await supabase
      .from('employees')
      .delete()
      .eq('departemen', deptName);

    if (error) {
      console.error('Error deleting department from Supabase:', error);
      return { ok: false, error: error.message };
    }
    return { ok: true, error: null };
  } catch (err) {
    console.error('Supabase department delete error:', err);
    return { ok: false, error: err.message };
  }
};

