import { useState } from 'react';
import {
  Building2,
  Users,
  Plus,
  Search,
  Edit3,
  Trash2,
  UserPlus,
  Briefcase,
  X,
  Save,
  Filter
} from 'lucide-react';
import ConfirmModal from '../ConfirmModal';

export default function EmployeesPage({
  departments = [],
  onAddDepartment,
  onEditDepartment,
  onDeleteDepartment,
  onAddEmployee,
  onEditEmployee,
  onDeleteEmployee,
  showToast
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('Semua');

  // CRUD 1: Department Modal State (Create / Edit)
  const [deptModal, setDeptModal] = useState({
    isOpen: false,
    mode: 'add', // 'add' | 'edit'
    deptId: null,
    name: '',
    code: ''
  });

  // CRUD 2: Employee Modal State (Create / Edit)
  const [empModal, setEmpModal] = useState({
    isOpen: false,
    mode: 'add', // 'add' | 'edit'
    originalDeptId: null,
    deptId: '',
    empId: null,
    name: '',
    position: '',
    placement: 'SUKAJADI'
  });

  // Confirm Modal State for Delete Department / Resign Employee
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    type: '', // 'deleteDept' | 'deleteEmp'
    dept: null,
    emp: null
  });

  const totalDepartments = departments.length;
  const totalEmployees = departments.reduce((sum, d) => sum + (d.employees?.length || 0), 0);

  // Filter departments & employees based on search and department filter
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredDepartments = departments
    .filter(dept => selectedDeptFilter === 'Semua' || dept.id === selectedDeptFilter)
    .map(dept => {
      if (!normalizedQuery) return dept;
      const deptMatches =
        dept.name.toLowerCase().includes(normalizedQuery) ||
        (dept.code && dept.code.toLowerCase().includes(normalizedQuery));
      const matchingEmployees = (dept.employees || []).filter(emp =>
        emp.name.toLowerCase().includes(normalizedQuery) ||
        (emp.position && emp.position.toLowerCase().includes(normalizedQuery))
      );
      if (deptMatches) return dept;
      if (matchingEmployees.length > 0) {
        return { ...dept, employees: matchingEmployees };
      }
      return null;
    })
    .filter(Boolean);

  // --- CRUD 1 Handlers: Department ---
  const handleOpenAddDept = () => {
    setDeptModal({
      isOpen: true,
      mode: 'add',
      deptId: null,
      name: '',
      code: ''
    });
  };

  const handleOpenEditDept = (dept) => {
    setDeptModal({
      isOpen: true,
      mode: 'edit',
      deptId: dept.id,
      name: dept.name,
      code: dept.code || ''
    });
  };

  const handleSubmitDept = (e) => {
    e.preventDefault();
    const trimmedName = deptModal.name.trim();
    const trimmedCode = deptModal.code.trim();

    if (!trimmedName || !trimmedCode) {
      showToast?.('Nama departemen dan kode singkat wajib diisi!', 'warning');
      return;
    }

    if (deptModal.mode === 'add') {
      onAddDepartment({ name: trimmedName, code: trimmedCode });
      showToast?.(`Departemen "${trimmedName}" berhasil ditambahkan!`, 'success');
    } else {
      onEditDepartment(deptModal.deptId, { name: trimmedName, code: trimmedCode });
      showToast?.(`Departemen "${trimmedName}" berhasil diperbarui!`, 'success');
    }

    setDeptModal({ isOpen: false, mode: 'add', deptId: null, name: '', code: '' });
  };

  // --- CRUD 2 Handlers: Employee ---
  const handleOpenAddEmp = (defaultDeptId = '') => {
    const fallbackDeptId = defaultDeptId || (departments[0]?.id || '');
    if (!fallbackDeptId) {
      showToast?.('Buat departemen terlebih dahulu sebelum menambah karyawan!', 'warning');
      return;
    }
    setEmpModal({
      isOpen: true,
      mode: 'add',
      originalDeptId: fallbackDeptId,
      deptId: fallbackDeptId,
      empId: null,
      name: '',
      position: '',
      placement: 'SUKAJADI'
    });
  };

  const handleOpenEditEmp = (deptId, emp) => {
    setEmpModal({
      isOpen: true,
      mode: 'edit',
      originalDeptId: deptId,
      deptId,
      empId: emp.id,
      name: emp.name,
      position: emp.position || '',
      placement: emp.placement || 'SUKAJADI'
    });
  };

  const handleSubmitEmp = (e) => {
    e.preventDefault();
    const trimmedName = empModal.name.trim().toUpperCase();
    const trimmedPosition = empModal.position.trim();
    const trimmedPlacement = (empModal.placement || 'SUKAJADI').trim().toUpperCase();

    if (!empModal.deptId || !trimmedName || !trimmedPosition) {
      showToast?.('Departemen, nama karyawan, dan jabatan wajib diisi!', 'warning');
      return;
    }

    if (empModal.mode === 'add') {
      onAddEmployee(empModal.deptId, {
        name: trimmedName,
        position: trimmedPosition,
        placement: trimmedPlacement
      });
      showToast?.(`Karyawan "${trimmedName}" berhasil ditambahkan!`, 'success');
    } else {
      onEditEmployee(empModal.originalDeptId, empModal.deptId, empModal.empId, {
        name: trimmedName,
        position: trimmedPosition,
        placement: trimmedPlacement
      });
      showToast?.(`Data karyawan "${trimmedName}" berhasil diperbarui!`, 'success');
    }

    setEmpModal({
      isOpen: false,
      mode: 'add',
      originalDeptId: null,
      deptId: '',
      empId: null,
      name: '',
      position: '',
      placement: 'SUKAJADI'
    });
  };

  // --- Confirm Delete Handlers ---
  const handleConfirmExecute = () => {
    if (confirmModal.type === 'deleteDept' && confirmModal.dept) {
      onDeleteDepartment(confirmModal.dept.id);
      if (selectedDeptFilter === confirmModal.dept.id) {
        setSelectedDeptFilter('Semua');
      }
      showToast?.(`Departemen "${confirmModal.dept.name}" berhasil dihapus.`, 'info');
    } else if (confirmModal.type === 'deleteEmp' && confirmModal.dept && confirmModal.emp) {
      onDeleteEmployee(confirmModal.dept.id, confirmModal.emp.id);
      showToast?.(`Karyawan "${confirmModal.emp.name}" telah dihapus/resign dari ${confirmModal.dept.name}.`, 'info');
    }
    setConfirmModal({ isOpen: false, type: '', dept: null, emp: null });
  };

  return (
    <div>
      {/* Metric Cards */}
      <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <div className="metric-card">
          <div className="metric-info">
            <p>TOTAL DEPARTEMEN</p>
            <div className="metric-value">{totalDepartments} Departemen</div>
          </div>
          <div className="metric-icon-box blue">
            <Building2 size={26} />
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-info">
            <p>TOTAL KARYAWAN AKTIF</p>
            <div className="metric-value" style={{ color: '#10b981' }}>{totalEmployees} Karyawan</div>
          </div>
          <div className="metric-icon-box emerald">
            <Users size={26} />
          </div>
        </div>
      </div>

      {/* Top Toolbar: Search, Filter & 2 CRUD Action Buttons */}
      <div className="table-container" style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: '1 1 420px', minWidth: 0, flexWrap: 'wrap' }}>
            <div className="search-box" style={{ flex: '1 1 260px', minWidth: '220px', height: '40px', boxSizing: 'border-box' }}>
              <Search size={16} style={{ color: '#64748b', flexShrink: 0 }} />
              <input
                type="text"
                placeholder="Cari nama karyawan atau jabatan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ fontSize: '0.85rem', color: '#0f172a' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
              <Filter size={15} style={{ color: '#64748b' }} />
              <select
                value={selectedDeptFilter}
                onChange={(e) => setSelectedDeptFilter(e.target.value)}
                style={{
                  height: '40px',
                  padding: '0 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.85rem',
                  color: '#1e293b',
                  background: '#ffffff',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <option value="Semua">Semua Departemen ({totalDepartments})</option>
                {departments.map(dept => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name} ({dept.employees?.length || 0})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexShrink: 0, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleOpenAddDept}
              style={{
                height: '40px',
                padding: '0 1rem',
                borderRadius: '8px',
                border: '1px solid #2563eb',
                background: '#eff6ff',
                color: '#1d4ed8',
                fontWeight: 700,
                fontSize: '0.825rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                whiteSpace: 'nowrap'
              }}
            >
              <Plus size={16} /> Tambah Departemen
            </button>

            <button
              type="button"
              onClick={() => handleOpenAddEmp(selectedDeptFilter !== 'Semua' ? selectedDeptFilter : '')}
              style={{
                height: '40px',
                padding: '0 1rem',
                borderRadius: '8px',
                border: 'none',
                background: '#2563eb',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.825rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                whiteSpace: 'nowrap',
                boxShadow: '0 2px 6px rgba(37, 99, 235, 0.25)'
              }}
            >
              <UserPlus size={16} /> Tambah Karyawan
            </button>
          </div>
        </div>
      </div>

      {/* Department Sections */}
      {filteredDepartments.length === 0 ? (
        <div className="table-container" style={{ padding: '3rem 1.5rem', textAlign: 'center', color: '#64748b' }}>
          <Users size={40} style={{ margin: '0 auto 0.75rem', opacity: 0.4 }} />
          <p style={{ margin: 0, fontWeight: 600, fontSize: '0.95rem' }}>
            Tidak ada departemen atau karyawan yang cocok dengan pencarian Anda.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {filteredDepartments.map((dept) => {
            const empList = dept.employees || [];
            return (
              <div key={dept.id} className="table-container">
                {/* Department Header (CRUD 1 Actions + Add Employee to this Dept) */}
                <div
                  style={{
                    padding: '1rem 1.5rem',
                    borderBottom: '1px solid #e2e8f0',
                    backgroundColor: '#f8fafc',
                    borderRadius: '12px 12px 0 0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.75rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                    <Building2 size={20} style={{ color: '#2563eb' }} />
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
                      {dept.name}
                    </h3>
                    <span
                      style={{
                        fontSize: '0.725rem',
                        fontWeight: 700,
                        background: '#e2e8f0',
                        color: '#334155',
                        padding: '0.2rem 0.55rem',
                        borderRadius: '6px'
                      }}
                    >
                      {dept.code}
                    </span>
                    <span
                      style={{
                        fontSize: '0.725rem',
                        fontWeight: 700,
                        background: '#dbeafe',
                        color: '#1e40af',
                        padding: '0.2rem 0.6rem',
                        borderRadius: '20px'
                      }}
                    >
                      {empList.length} Karyawan
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleOpenEditDept(dept)}
                      style={{
                        padding: '0.35rem 0.65rem',
                        fontSize: '0.75rem',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        background: '#ffffff',
                        color: '#334155',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem'
                      }}
                      title="Edit Departemen"
                    >
                      <Edit3 size={13} /> Edit Dept
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setConfirmModal({
                          isOpen: true,
                          type: 'deleteDept',
                          dept,
                          emp: null
                        })
                      }
                      style={{
                        padding: '0.35rem 0.65rem',
                        fontSize: '0.75rem',
                        borderRadius: '6px',
                        border: '1px solid #fecaca',
                        background: '#fef2f2',
                        color: '#dc2626',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem'
                      }}
                      title="Hapus Departemen"
                    >
                      <Trash2 size={13} /> Hapus Dept
                    </button>
                  </div>
                </div>

                {/* Employees Table inside Department (CRUD 2) */}
                <div className="table-scroll-wrapper">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th style={{ width: '56px' }}>No</th>
                        <th>Nama Karyawan</th>
                        <th>Jabatan / Posisi</th>
                        <th style={{ width: '175px' }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {empList.length === 0 ? (
                        <tr>
                          <td colSpan={4} style={{ textAlign: 'center', padding: '1.5rem', color: '#94a3b8', fontStyle: 'italic' }}>
                            Belum ada karyawan di departemen ini. Klik &ldquo;Tambah Karyawan&rdquo; untuk menambahkan.
                          </td>
                        </tr>
                      ) : (
                        empList.map((emp, idx) => (
                          <tr key={emp.id}>
                            <td style={{ fontWeight: 600, color: '#64748b' }}>{idx + 1}</td>
                            <td>
                              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.875rem' }}>
                                {emp.name}
                              </div>
                            </td>
                            <td>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: '#334155', fontSize: '0.84rem' }}>
                                <Briefcase size={14} style={{ color: '#64748b', flexShrink: 0 }} />
                                <span>{emp.position || '-'}</span>
                              </div>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditEmp(dept.id, emp)}
                                  style={{
                                    padding: '0.3rem 0.6rem',
                                    fontSize: '0.75rem',
                                    borderRadius: '6px',
                                    border: '1px solid #cbd5e1',
                                    background: '#ffffff',
                                    color: '#1e293b',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.25rem'
                                  }}
                                >
                                  <Edit3 size={12} /> Edit
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmModal({
                                      isOpen: true,
                                      type: 'deleteEmp',
                                      dept,
                                      emp
                                    })
                                  }
                                  style={{
                                    padding: '0.3rem 0.6rem',
                                    fontSize: '0.75rem',
                                    borderRadius: '6px',
                                    border: '1px solid #fecaca',
                                    background: '#fef2f2',
                                    color: '#dc2626',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.25rem'
                                  }}
                                  title="Hapus Karyawan"
                                >
                                  <Trash2 size={12} /> Hapus
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL CRUD 1: TAMBAH / EDIT DEPARTEMEN */}
      {deptModal.isOpen && (
        <div
          className="modal-overlay"
          onClick={() => setDeptModal({ ...deptModal, isOpen: false })}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '440px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                padding: '1.1rem 1.4rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: '#f8fafc'
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Building2 size={18} style={{ color: '#2563eb' }} />
                {deptModal.mode === 'add' ? 'Tambah Departemen Baru' : 'Edit Departemen'}
              </h3>
              <button
                type="button"
                onClick={() => setDeptModal({ ...deptModal, isOpen: false })}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitDept} style={{ padding: '1.4rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Nama Departemen *
                </label>
                <input
                  type="text"
                  value={deptModal.name}
                  onChange={(e) => setDeptModal({ ...deptModal, name: e.target.value })}
                  placeholder="Contoh: Team Digital Banking"
                  required
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Kode Singkat *
                </label>
                <input
                  type="text"
                  value={deptModal.code}
                  onChange={(e) => setDeptModal({ ...deptModal, code: e.target.value })}
                  placeholder="Contoh: Digital"
                  required
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setDeptModal({ ...deptModal, isOpen: false })}
                  style={{
                    padding: '0.55rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#475569',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    cursor: 'pointer'
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '0.55rem 1.1rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#2563eb',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem'
                  }}
                >
                  <Save size={15} /> Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CRUD 2: TAMBAH / EDIT KARYAWAN */}
      {empModal.isOpen && (
        <div
          className="modal-overlay"
          onClick={() => setEmpModal({ ...empModal, isOpen: false })}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '460px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                padding: '1.1rem 1.4rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: '#f8fafc'
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <UserPlus size={18} style={{ color: '#2563eb' }} />
                {empModal.mode === 'add' ? 'Tambah Karyawan Baru' : 'Edit Data Karyawan'}
              </h3>
              <button
                type="button"
                onClick={() => setEmpModal({ ...empModal, isOpen: false })}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitEmp} style={{ padding: '1.4rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Departemen *
                </label>
                <select
                  value={empModal.deptId}
                  onChange={(e) => setEmpModal({ ...empModal, deptId: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.875rem',
                    background: '#ffffff',
                    boxSizing: 'border-box'
                  }}
                >
                  {departments.map(dept => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Nama Lengkap Karyawan *
                </label>
                <input
                  type="text"
                  value={empModal.name}
                  onChange={(e) => setEmpModal({ ...empModal, name: e.target.value })}
                  placeholder="Contoh: BUDI SANTOSO"
                  required
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                  Jabatan / Posisi *
                </label>
                <input
                  type="text"
                  value={empModal.position}
                  onChange={(e) => setEmpModal({ ...empModal, position: e.target.value })}
                  placeholder="Contoh: Staf Operasional"
                  required
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setEmpModal({ ...empModal, isOpen: false })}
                  style={{
                    padding: '0.55rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#475569',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    cursor: 'pointer'
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '0.55rem 1.1rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#2563eb',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem'
                  }}
                >
                  <Save size={15} /> Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL (HAPUS DEPARTEMEN / RESIGN KARYAWAN) */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={
          confirmModal.type === 'deleteDept'
            ? 'Konfirmasi Hapus Departemen'
            : 'Konfirmasi Hapus Karyawan'
        }
        message={
          confirmModal.type === 'deleteDept'
            ? `Apakah Anda yakin ingin menghapus departemen "${confirmModal.dept?.name}"? ${
                (confirmModal.dept?.employees?.length || 0) > 0
                  ? `Seluruh ${confirmModal.dept.employees.length} karyawan di dalamnya juga akan terhapus.`
                  : ''
              }`
            : `Apakah Anda yakin ingin menghapus "${confirmModal.emp?.name}" dari ${confirmModal.dept?.name}?`
        }
        confirmText={confirmModal.type === 'deleteDept' ? 'Ya, Hapus Departemen' : 'Ya, Hapus Karyawan'}
        confirmVariant="danger"
        onConfirm={handleConfirmExecute}
        onClose={() => setConfirmModal({ isOpen: false, type: '', dept: null, emp: null })}
      />
    </div>
  );
}

