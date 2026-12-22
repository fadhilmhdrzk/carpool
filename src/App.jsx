import { useState, useEffect } from 'react';
import Navbar from './components/guest/Navbar';
import Sidebar from './components/admin/Sidebar';
import Home from './components/guest/Home';
import Login from './components/admin/Login';
import Dashboard from './components/admin/Dashboard';
import Status from './components/admin/Status';
import History from './components/admin/History';
import Employees from './components/admin/Employees';
import Toast from './components/Toast';
import Loading from './components/Loading';
import ConfirmModal from './components/ConfirmModal';

import { supabase, isSupabaseConfigured } from './lib/supabase';
import { INITIAL_VEHICLES } from './data/mockData';

import {
  getStoredVehicles,
  saveStoredVehicles,
  getStoredTrips,
  saveStoredTrips,
  getStoredDepartments,
  saveStoredDepartments,
  getStoredDrivers,
  saveStoredDrivers,
  resetAllDataToDefault
} from './utils/storage';
import {
  fetchTripsFromSupabase,
  insertTripToSupabase,
  updateTripInSupabase
} from './lib/tripsService';
import {
  fetchVehiclesFromSupabase,
  updateVehicleInSupabase,
  claimVehicleInSupabase
} from './lib/vehiclesService';
import {
  fetchDriversFromSupabase,
  insertDriverToSupabase,
  updateDriverInSupabase,
  deleteDriverFromSupabase
} from './lib/driversService';
import {
  fetchEmployeesFromSupabase,
  groupEmployeesIntoDepartments,
  insertEmployeeToSupabase,
  updateEmployeeInSupabase,
  deleteEmployeeFromSupabase,
  renameDepartmentInSupabase,
  deleteDepartmentFromSupabase
} from './lib/employeesService';

import './App.css';

// Helper URL Path Mappersssss
const pathToPage = (path) => {
  const cleanPath = (path || '/').toLowerCase().replace(/\/$/, '') || '/';
  if (cleanPath === '/login') return 'login';
  if (cleanPath === '/admin/dashboard') return 'admin-dashboard';
  if (cleanPath === '/admin/status-mobil' || cleanPath === '/admin/vehicles') return 'admin-vehicles';
  if (cleanPath === '/admin/riwayat' || cleanPath === '/admin/history') return 'admin-history';
  if (cleanPath === '/admin/karyawan' || cleanPath === '/admin/employees') return 'admin-employees';
  return 'guest';
};

const pageToPath = (page) => {
  switch (page) {
    case 'login': return '/login';
    case 'admin-dashboard': return '/admin/dashboard';
    case 'admin-vehicles': return '/admin/status-mobil';
    case 'admin-history': return '/admin/riwayat';
    case 'admin-employees': return '/admin/karyawan';
    default: return '/';
  }
};

export default function App() {
  // Initialize page state from current window location URL pathname
  const [currentPage, setCurrentPage] = useState(() => pathToPage(window.location.pathname));
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  const [vehicles, setVehicles] = useState([]);
  const [trips, setTrips] = useState([]);
  const [departments, setDepartments] = useState(() => getStoredDepartments());
  const [drivers, setDrivers] = useState(() => getStoredDrivers());

  const [toasts, setToasts] = useState([]);

  // Sync state with URL pathname & browser history on mount and popstate (Back/Forward)
  useEffect(() => {
    setIsPageLoading(true);

    // Load data armada & trips dari Supabase & localStorage (dengan penggabungan pintar)
    const loadInitialData = async () => {
      try {
        const [dbVehicles, dbTrips, dbDrivers, dbEmployees] = await Promise.all([
          fetchVehiclesFromSupabase(),
          fetchTripsFromSupabase(),
          fetchDriversFromSupabase(),
          fetchEmployeesFromSupabase()
        ]);

        if (Array.isArray(dbDrivers)) {
          setDrivers(dbDrivers);
          saveStoredDrivers(dbDrivers);
        }

        if (Array.isArray(dbEmployees) && dbEmployees.length > 0) {
          const groupedDepts = groupEmployeesIntoDepartments(dbEmployees, getStoredDepartments());
          setDepartments(groupedDepts);
          saveStoredDepartments(groupedDepts);
        }

        const localVehicles = getStoredVehicles();
        const localTrips = getStoredTrips();

        let finalTrips = [];
        if (Array.isArray(dbTrips)) {
          if (dbTrips.length === 0) {
            // Jika tabel trips di Supabase dikosongkan/dihapus, bersihkan cache localStorage
            finalTrips = [];
            saveStoredTrips([]);
          } else {
            const mergedTripsMap = new Map();
            dbTrips.forEach(t => mergedTripsMap.set(String(t.id), t));

            (localTrips || []).forEach(lt => {
              const match = Array.from(mergedTripsMap.values()).find(dt => {
                // 1. Exact ID match (paling aman)
                if (String(dt.id) === String(lt.id)) return true;

                // 2. Trip baru (local temp ID) cocok dengan DB trip:
                //    WAJIB dt.status juga 'Aktif' — jangan sampai nyambung ke trip lama yang sudah 'Selesai'
                if (
                  String(lt.id).startsWith('trip-') &&
                  String(dt.vehicleId) === String(lt.vehicleId) &&
                  dt.borrowerName === lt.borrowerName &&
                  dt.date === lt.date &&
                  dt.departureTime === lt.departureTime &&
                  dt.status === 'Aktif'   // ← kunci: hanya cocokkan dengan DB trip yang masih Aktif
                ) return true;

                // 3. Local trip sudah 'Selesai' tapi DB masih 'Aktif' → override status ke Selesai
                //    Wajib cocokkan juga departureTime agar tidak salah match jika peminjam sama
                //    melakukan 2 perjalanan di hari yang sama (misal: Aulia pagi & siang)
                if (
                  String(dt.vehicleId) === String(lt.vehicleId) &&
                  lt.status === 'Selesai' &&
                  dt.status === 'Aktif' &&
                  dt.borrowerName === lt.borrowerName &&
                  dt.date === lt.date &&
                  dt.departureTime === lt.departureTime  // ← kunci: bedakan berdasarkan jam berangkat
                ) return true;

                return false;
              });

              if (match) {
                mergedTripsMap.set(String(match.id), {
                  ...match,
                  status: lt.status === 'Selesai' ? 'Selesai' : match.status,
                  rating: lt.rating || match.rating,
                  ratingDescription: lt.ratingDescription || match.ratingDescription,
                  driverName: lt.driverName || match.driverName,
                  plateNumber: lt.plateNumber || match.plateNumber,
                  actualReturnTime: lt.actualReturnTime || match.actualReturnTime
                });
              } else if (lt.id && String(lt.id).startsWith('trip-')) {
                // Pertahankan local trip yang baru dibuat (trip-...) yang belum sempat ter-sync
                mergedTripsMap.set(String(lt.id), lt);
              }
            });
            finalTrips = Array.from(mergedTripsMap.values());
          }
        } else {
          finalTrips = localTrips || [];
        }

        // Base Vehicles (Utamakan DB jika ada, fallback ke Local / Default)
        let baseVehicles = (Array.isArray(dbVehicles) && dbVehicles.length > 0)
          ? dbVehicles 
          : ((localVehicles && localVehicles.length > 0) ? localVehicles : INITIAL_VEHICLES);
        baseVehicles = baseVehicles.slice(0, 8);

        // Sinkronisasi Dua Arah Antara Vehicles & Trips:
        // - Jika ada trip status 'Aktif' untuk vehicleId -> status WAJIB 'Terpakai'
        // - Jika TIDAK ADA trip status 'Aktif' & bukan 'Perawatan' -> status WAJIB 'Tersedia'
        const syncedVehicles = baseVehicles.map(v => {
          if (v.status === 'Perawatan') return v;

          const activeTrip = finalTrips.find(t => String(t.vehicleId) === String(v.id) && t.status === 'Aktif');

          if (activeTrip) {
            return {
              ...v,
              status: 'Terpakai',
              currentBorrower: activeTrip.borrowerName || v.currentBorrower,
              currentDepartment: activeTrip.department || v.currentDepartment,
              currentReturnTime: activeTrip.returnTime || v.currentReturnTime,
            };
          }

          // Jika localVehicles secara eksplisit mencatat mobil ini Tersedia (setelah selesaikan dinas)
          const lv = (localVehicles || []).find(l => String(l.id) === String(v.id));
          if (lv && lv.status === 'Tersedia' && !lv.currentBorrower) {
            return {
              ...v,
              status: 'Tersedia',
              currentBorrower: null,
              currentDepartment: null,
              currentReturnTime: null,
            };
          }

          if (v.status === 'Terpakai' && v.currentBorrower) {
            return v;
          }

          return {
            ...v,
            status: 'Tersedia',
            currentBorrower: null,
            currentDepartment: null,
            currentReturnTime: null,
          };
        });

        setVehicles(syncedVehicles);
        saveStoredVehicles(syncedVehicles);
        setTrips(finalTrips);
        saveStoredTrips(finalTrips);
      } catch (err) {
        console.error('Error in loadInitialData:', err);
      }
    };
    loadInitialData();

    // Event listener untuk sinkronisasi otomatis antar tab browser (Real-time Tab Sync)
    const handleStorageSync = (e) => {
      if (!e.key || e.key.includes('bank_carpool')) {
        const freshVehicles = getStoredVehicles();
        const freshTrips = getStoredTrips();
        const freshDepartments = getStoredDepartments();
        const freshDrivers = getStoredDrivers();
        setVehicles(freshVehicles);
        setTrips(freshTrips);
        setDepartments(freshDepartments);
        setDrivers(freshDrivers);
      }
    };
    window.addEventListener('storage', handleStorageSync);

    // Supabase Realtime Subscription + Interval Polling (Real-time Perangkat / Tab Sync)
    let realtimeChannel = null;
    try {
      realtimeChannel = supabase
        .channel('realtime_carpool_changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'trips' }, () => {
          loadInitialData();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'vehicles' }, () => {
          loadInitialData();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'drivers' }, () => {
          loadInitialData();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'employees' }, () => {
          loadInitialData();
        })
        .subscribe();
    } catch (realtimeErr) {
      console.warn('Supabase realtime channel warning:', realtimeErr);
    }

    // Polling interval 5 detik untuk memastikan real-time sync tanpa refresh
    const pollInterval = setInterval(() => {
      loadInitialData();
    }, 5000);

    // Cek Supabase auth session saat mount
    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();

        if (session) {
          // Verifikasi apakah user ada di tabel users
          const { data: userData } = await supabase
            .from('users')
            .select('id, email, role')
            .eq('email', session.user.email)
            .single();

          if (userData) {
            setIsAdminAuthenticated(true);
            const initialPage = pathToPage(window.location.pathname);
            if (initialPage.startsWith('admin')) {
              setCurrentPage(initialPage);
            } else if (initialPage === 'login') {
              // Sudah login, redirect ke dashboard
              setCurrentPage('admin-dashboard');
              window.history.replaceState({}, '', '/admin/dashboard');
            } else {
              setCurrentPage(initialPage);
            }
          } else {
            // User ada di Auth tapi tidak di tabel users → sign out
            await supabase.auth.signOut();
            setIsAdminAuthenticated(false);
            handleUnauthRoute();
          }
        } else {
          setIsAdminAuthenticated(false);
          handleUnauthRoute();
        }
      } catch (error) {
        console.error('Error checking auth session:', error);
        setIsAdminAuthenticated(false);
        handleUnauthRoute();
      }

      setIsPageLoading(false);
    };

    const handleUnauthRoute = () => {
      const initialPage = pathToPage(window.location.pathname);
      if (initialPage.startsWith('admin')) {
        setCurrentPage('login');
        window.history.replaceState({}, '', '/login');
      } else {
        setCurrentPage(initialPage);
      }
    };

    initAuth();

    // Listen untuk perubahan auth state (login/logout dari tab lain, token expired, dll)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT') {
          setIsAdminAuthenticated(false);
          setCurrentPage('guest');
          window.history.pushState({}, '', '/');
        } else if (event === 'SIGNED_IN' && session) {
          // Verifikasi user ada di tabel
          const { data: userData } = await supabase
            .from('users')
            .select('id, email, role')
            .eq('email', session.user.email)
            .single();

          if (userData) {
            setIsAdminAuthenticated(true);
          }
        }
      }
    );

    const handlePopState = async () => {
      setIsPageLoading(true);
      const page = pathToPage(window.location.pathname);

      const { data: { session } } = await supabase.auth.getSession();
      const isAuth = !!session;

      setTimeout(() => {
        if (page.startsWith('admin') && !isAuth) {
          setCurrentPage('login');
          window.history.replaceState({}, '', '/login');
        } else {
          setCurrentPage(page);
        }
        setIsPageLoading(false);
      }, 250);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      subscription.unsubscribe();
      if (realtimeChannel) supabase.removeChannel(realtimeChannel);
      clearInterval(pollInterval);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, []);

  // Centralized Navigation Handler that updates state & URL with loading transition
  const handleNavigateTo = (targetPage) => {
    if (targetPage === currentPage) return;
    setIsPageLoading(true);
    setTimeout(() => {
      if (targetPage.startsWith('admin') && !isAdminAuthenticated) {
        setCurrentPage('login');
        window.history.pushState({}, '', '/login');
      } else {
        setCurrentPage(targetPage);
        const newPath = pageToPath(targetPage);
        if (window.location.pathname !== newPath) {
          window.history.pushState({}, '', newPath);
        }
      }
      setIsPageLoading(false);
    }, 300);
  };

  // Show toast feedback message
  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // Admin Login Success Handler
  const handleAdminLoginSuccess = () => {
    setIsPageLoading(true);
    setTimeout(() => {
      setIsAdminAuthenticated(true);
      setCurrentPage('admin-dashboard');
      window.history.pushState({}, '', '/admin/dashboard');
      showToast('Login Admin berhasil! Selamat datang di Dashboard.', 'success');
      setIsPageLoading(false);
    }, 300);
  };

  // Admin Logout Handler — gunakan Supabase signOut
  const handleAdminLogout = async () => {
    setIsPageLoading(true);
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Logout error:', error);
    }
    setTimeout(() => {
      setIsAdminAuthenticated(false);
      setCurrentPage('guest');
      window.history.pushState({}, '', '/');
      showToast('Sesi Admin berakhir. Kembali ke Mode Karyawan.', 'info');
      setIsPageLoading(false);
    }, 300);
  };

  // Reset Data to Default
  const handleResetData = () => {
    if (window.confirm('Apakah Anda yakin ingin mereset seluruh data armada & riwayat perjalanan ke kondisi awal?')) {
      const reset = resetAllDataToDefault();
      setVehicles(reset.vehicles);
      setTrips(reset.trips);
      setDepartments(reset.departments);
      showToast('Seluruh data berhasil direset ke default!', 'success');
    }
  };

  // --- CRUD 1: Departemen ---
  const handleAddDepartment = ({ name, code }) => {
    const newDept = {
      id: `dept-${Date.now()}`,
      name,
      code,
      employees: []
    };
    const updated = [...departments, newDept];
    setDepartments(updated);
    saveStoredDepartments(updated);
  };

  const handleEditDepartment = async (deptId, { name, code }) => {
    const oldDept = departments.find(d => d.id === deptId);
    const updated = departments.map(d =>
      d.id === deptId ? { ...d, name, code } : d
    );
    setDepartments(updated);
    saveStoredDepartments(updated);

    if (oldDept && oldDept.name !== name) {
      const { error } = await renameDepartmentInSupabase(oldDept.name, name);
      if (error) showToast(`Gagal update departemen di Supabase: ${error}`, 'error');
    }
  };

  const handleDeleteDepartment = async (deptId) => {
    const targetDept = departments.find(d => d.id === deptId);
    const updated = departments.filter(d => d.id !== deptId);
    setDepartments(updated);
    saveStoredDepartments(updated);

    if (targetDept) {
      const { error } = await deleteDepartmentFromSupabase(targetDept.name);
      if (error) showToast(`Gagal hapus departemen di Supabase: ${error}`, 'error');
    }
  };

  // --- CRUD 2: Karyawan per Departemen ---
  const handleAddEmployee = async (deptId, { name, position }) => {
    const targetDept = departments.find(d => d.id === deptId);
    const tempId = `emp-${Date.now()}`;
    const newEmp = {
      id: tempId,
      name,
      position,
    };
    const updated = departments.map(d =>
      d.id === deptId
        ? { ...d, employees: [...(d.employees || []), newEmp] }
        : d
    );
    setDepartments(updated);
    saveStoredDepartments(updated);

    if (targetDept) {
      const { data: dbEmp, error } = await insertEmployeeToSupabase({
        nama: name,
        departemen: targetDept.name,
        jabatan: position,
      });
      if (error) {
        showToast(`Gagal simpan karyawan ke Supabase: ${error}`, 'error');
        return;
      }
      if (dbEmp && dbEmp.id) {
        setDepartments(prev => {
          const synced = prev.map(d =>
            d.id === deptId
              ? {
                  ...d,
                  employees: (d.employees || []).map(e =>
                    e.id === tempId ? { ...e, id: dbEmp.id } : e
                  ),
                }
              : d
          );
          saveStoredDepartments(synced);
          return synced;
        });
      }
    }
  };

  const handleEditEmployee = async (originalDeptId, targetDeptId, empId, { name, position }) => {
    const targetDept = departments.find(d => d.id === targetDeptId);
    let movedEmp = null;
    if (originalDeptId === targetDeptId) {
      const updated = departments.map(d =>
        d.id === targetDeptId
          ? {
              ...d,
              employees: (d.employees || []).map(emp =>
                emp.id === empId ? { ...emp, name, position } : emp
              )
            }
          : d
      );
      setDepartments(updated);
      saveStoredDepartments(updated);
    } else {
      const withoutOld = departments.map(d => {
        if (d.id !== originalDeptId) return d;
        const found = (d.employees || []).find(emp => emp.id === empId);
        if (found) movedEmp = { ...found, name, position };
        return {
          ...d,
          employees: (d.employees || []).filter(emp => emp.id !== empId)
        };
      });

      const updated = withoutOld.map(d =>
        d.id === targetDeptId && movedEmp
          ? { ...d, employees: [...(d.employees || []), movedEmp] }
          : d
      );
      setDepartments(updated);
      saveStoredDepartments(updated);
    }

    if (targetDept) {
      const { error } = await updateEmployeeInSupabase(empId, {
        nama: name,
        departemen: targetDept.name,
        jabatan: position,
      });
      if (error) showToast(`Gagal update karyawan di Supabase: ${error}`, 'error');
    }
  };

  const handleDeleteEmployee = async (deptId, empId) => {
    const updated = departments.map(d =>
      d.id === deptId
        ? { ...d, employees: (d.employees || []).filter(emp => emp.id !== empId) }
        : d
    );
    setDepartments(updated);
    saveStoredDepartments(updated);

    const { error } = await deleteEmployeeFromSupabase(empId);
    if (error) showToast(`Gagal hapus karyawan di Supabase: ${error}`, 'error');
  };

  // --- CRUD 3: Driver Operasional (Supabase + localStorage, tidak menghapus histori trips) ---
  const handleAddDriver = async (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const tempId = `drv-${Date.now()}`;
    const optimisticDriver = { id: tempId, name: trimmed };
    const updated = [...drivers, optimisticDriver];
    setDrivers(updated);
    saveStoredDrivers(updated);

    const { data: dbDriver, error } = await insertDriverToSupabase(trimmed);
    if (error) {
      showToast(`Gagal simpan driver ke Supabase: ${error}`, 'error');
      return;
    }
    if (dbDriver && dbDriver.id) {
      setDrivers(prev => {
        const synced = prev.map(d => (d.id === tempId ? dbDriver : d));
        saveStoredDrivers(synced);
        return synced;
      });
    }
  };

  const handleEditDriver = async (driverId, newName) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const updated = drivers.map(d =>
      String(d.id) === String(driverId) ? { ...d, name: trimmed } : d
    );
    setDrivers(updated);
    saveStoredDrivers(updated);

    const { error } = await updateDriverInSupabase(driverId, trimmed);
    if (error) {
      showToast(`Gagal update driver di Supabase: ${error}`, 'error');
    }
  };

  const handleDeleteDriver = async (driverId) => {
    const updated = drivers.filter(d => String(d.id) !== String(driverId));
    setDrivers(updated);
    saveStoredDrivers(updated);

    const { error } = await deleteDriverFromSupabase(driverId);
    if (error) {
      showToast(`Gagal hapus driver di Supabase: ${error}`, 'error');
    }
  };

  // Create new Trip / Booking (Used by both Admin & Guest)
  const handleAddTrip = async (newTrip) => {
    const targetVehicle = vehicles.find(v => String(v.id) === String(newTrip.vehicleId));
    if (targetVehicle && targetVehicle.status !== 'Tersedia') {
      showToast(
        `Maaf, ${newTrip.vehicleName} sedang ${targetVehicle.status.toLowerCase()}${targetVehicle.currentBorrower ? ` oleh ${targetVehicle.currentBorrower}` : ''}.`,
        'error'
      );
      return false;
    }

    if (isSupabaseConfigured) {
      // Klaim mobil secara atomik di DB (hanya berhasil jika status di DB masih 'Tersedia')
      const claimResult = await claimVehicleInSupabase(newTrip.vehicleId, {
        status: 'Terpakai',
        currentBorrower: newTrip.borrowerName,
        currentDepartment: newTrip.department,
        currentReturnTime: newTrip.returnTime,
      });

      if (!claimResult.claimed) {
        if (claimResult.currentVehicle) {
          setVehicles(prev => {
            const synced = prev.map(v =>
              String(v.id) === String(newTrip.vehicleId) ? claimResult.currentVehicle : v
            );
            saveStoredVehicles(synced);
            return synced;
          });
        }

        if (claimResult.error) {
          showToast(`Gagal memproses peminjaman: ${claimResult.error}`, 'error');
        } else {
          const borrowerInfo = claimResult.currentVehicle?.currentBorrower
            ? ` oleh ${claimResult.currentVehicle.currentBorrower}`
            : '';
          showToast(
            `Maaf, ${newTrip.vehicleName} baru saja dipinjam${borrowerInfo}. Silakan pilih mobil lain.`,
            'error'
          );
        }
        return false;
      }

      const dbTrip = await insertTripToSupabase(newTrip);
      if (!dbTrip) {
        // Rollback status mobil jika insert trip gagal
        await updateVehicleInSupabase(newTrip.vehicleId, {
          status: 'Tersedia',
          currentBorrower: null,
          currentDepartment: null,
          currentReturnTime: null,
        });
        showToast('Gagal menyimpan data perjalanan ke server. Silakan coba lagi.', 'error');
        return false;
      }

      const savedTrip = dbTrip;
      setTrips(prev => {
        const updated = [savedTrip, ...prev.filter(t => t.id !== savedTrip.id && t.id !== newTrip.id)];
        saveStoredTrips(updated);
        return updated;
      });

      setVehicles(prev => {
        const updated = prev.map(v =>
          String(v.id) === String(newTrip.vehicleId)
            ? (claimResult.vehicle || {
                ...v,
                status: 'Terpakai',
                currentBorrower: newTrip.borrowerName,
                currentDepartment: newTrip.department,
                currentReturnTime: newTrip.returnTime,
              })
            : v
        );
        saveStoredVehicles(updated);
        return updated;
      });

      showToast(`Pengajuan ${newTrip.vehicleName} atas nama ${newTrip.borrowerName} berhasil dikirim!`, 'success');
      return true;
    }

    // Mode offline / tanpa Supabase: update state lokal & localStorage langsung
    const updatedTrips = [newTrip, ...trips.filter(t => t.id !== newTrip.id && t.ticketCode !== newTrip.ticketCode)];
    const updatedVehicles = vehicles.map(v => {
      if (String(v.id) === String(newTrip.vehicleId)) {
        return {
          ...v,
          status: 'Terpakai',
          currentBorrower: newTrip.borrowerName,
          currentDepartment: newTrip.department,
          currentReturnTime: newTrip.returnTime,
        };
      }
      return v;
    });

    setTrips(updatedTrips);
    saveStoredTrips(updatedTrips);

    setVehicles(updatedVehicles);
    saveStoredVehicles(updatedVehicles);

    showToast(`Pengajuan ${newTrip.vehicleName} atas nama ${newTrip.borrowerName} berhasil dikirim!`, 'success');
    return true;
  };

  // Admin: Update vehicle status manually
  const handleUpdateVehicleStatus = async (vehicleId, newStatus) => {
    // 1. Update ke Supabase database
    updateVehicleInSupabase(vehicleId, {
      status: newStatus,
      currentBorrower: newStatus === 'Tersedia' ? null : undefined,
      currentDepartment: newStatus === 'Tersedia' ? null : undefined,
      currentReturnTime: newStatus === 'Tersedia' ? null : undefined,
    }).catch(err => console.warn('Supabase vehicle update error:', err));

    // 2. Update state lokal & localStorage
    const updatedVehicles = vehicles.map(v => {
      if (String(v.id) === String(vehicleId)) {
        return {
          ...v,
          status: newStatus,
          currentBorrower: newStatus === 'Tersedia' ? null : v.currentBorrower,
          currentDepartment: newStatus === 'Tersedia' ? null : v.currentDepartment,
          currentReturnTime: newStatus === 'Tersedia' ? null : v.currentReturnTime,
        };
      }
      return v;
    });

    setVehicles(updatedVehicles);
    saveStoredVehicles(updatedVehicles);
  };

  // Admin: Finish active trip for vehicle (with optional rating, driverName, plateNumber)
  const handleFinishTrip = async (tripId, vehicleId, rating = null, ratingDescription = '', driverName = '', plateNumber = '') => {
    const actualReturnTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

    // 1. Update state lokal & localStorage DULU agar UI instan
    let tripFound = false;
    const updatedTrips = trips.map(t => {
      const isMatchById = tripId && String(t.id) === String(tripId);
      const isMatchByVehicleAndActive = vehicleId && String(t.vehicleId) === String(vehicleId) && t.status === 'Aktif';

      if (isMatchById || isMatchByVehicleAndActive) {
        tripFound = true;
        return {
          ...t,
          status: 'Selesai',
          actualReturnTime,
          driverName: driverName || t.driverName || 'Driver Operasional',
          plateNumber: plateNumber || t.plateNumber || '',
          ...(rating && { rating, ratingDescription })
        };
      }
      return t;
    });

    let finalTrips = updatedTrips;
    if (!tripFound && vehicleId) {
      const targetVehicle = vehicles.find(v => String(v.id) === String(vehicleId));
      const todayStr = new Date().toISOString().split('T')[0];
      const fallbackTrip = {
        id: `trip-completed-${Date.now()}`,
        borrowerName: targetVehicle?.currentBorrower || 'Karyawan Dinas',
        department: targetVehicle?.currentDepartment || 'Operasional',
        companions: [],
        vehicleId: vehicleId,
        vehicleName: targetVehicle?.name || 'Mobil Dinas',
        plateNumber: plateNumber || targetVehicle?.plateNumber || '',
        date: todayStr,
        departureTime: '08:00',
        returnTime: targetVehicle?.currentReturnTime || '17:00',
        actualReturnTime,
        destination: 'Perjalanan Dinas Operasional Bank',
        status: 'Selesai',
        driverName: driverName || targetVehicle?.driverName || 'Driver Operasional',
        rating: rating || null,
        ratingDescription: ratingDescription || null,
        createdAt: new Date().toISOString(),
      };
      finalTrips = [fallbackTrip, ...updatedTrips];
    }

    setTrips(finalTrips);
    saveStoredTrips(finalTrips);

    const updatedVehicles = vehicles.map(v => {
      if (String(v.id) === String(vehicleId)) {
        return {
          ...v,
          status: 'Tersedia',
          currentBorrower: null,
          currentDepartment: null,
          currentReturnTime: null,
        };
      }
      return v;
    });
    setVehicles(updatedVehicles);
    saveStoredVehicles(updatedVehicles);

    // 2. Simpan & update ke Supabase Database secara async (paralel agar realtime DB sync bersamaan)
    try {
      await Promise.all([
        updateVehicleInSupabase(vehicleId, {
          status: 'Tersedia',
          currentBorrower: null,
          currentDepartment: null,
          currentReturnTime: null,
        }),
        updateTripInSupabase(tripId, vehicleId, {
          status: 'Selesai',
          rating,
          ratingDescription,
          actualReturnTime,
          driverName,
          plateNumber
        })
      ]);
    } catch (err) {
      console.warn('Supabase sync error on finish trip:', err);
    }
  };

  // Admin: Edit vehicle details (Plate Number & Driver Name)
  const handleEditVehicleDetails = async (vehicleId, { plateNumber, driverName }) => {
    // 1. Update ke Supabase database
    await updateVehicleInSupabase(vehicleId, {
      plateNumber,
      driverName
    });

    // 2. Update state lokal & localStorage
    const updatedVehicles = vehicles.map(v => {
      if (String(v.id) === String(vehicleId)) {
        return {
          ...v,
          plateNumber: plateNumber.trim().toUpperCase(),
          driverName: driverName ? driverName.trim() : v.driverName,
        };
      }
      return v;
    });

    setVehicles(updatedVehicles);
    saveStoredVehicles(updatedVehicles);
  };

  const isAdminView = currentPage.startsWith('admin') && isAdminAuthenticated;
  const totalEmployeeCount = departments.reduce((sum, d) => sum + (d.employees?.length || 0), 0);

  return (
    <div className="app-root">
      {isAdminView ? (
        /* ADMIN MODE LAYOUT (WITH SIDEBAR) */
        <div className="admin-layout-wrapper">
          {/* Left Vertical Sidebar */}
          <Sidebar
            currentPage={currentPage}
            onNavigateTo={handleNavigateTo}
            onAdminLogout={() => setIsLogoutModalOpen(true)}
            vehicleCount={vehicles.length}
            tripCount={trips.filter(t => t.status === 'Selesai').length}
            employeeCount={totalEmployeeCount}
          />

          {/* Right Main Content Area */}
          <div className="admin-main-content">
            {/* Top Admin Header Bar */}
            <header className="admin-top-header">
              <div className="admin-header-title">
                {currentPage === 'admin-dashboard' && 'DASHBOARD'}
                {currentPage === 'admin-vehicles' && 'TABEL STATUS MOBIL'}
                {currentPage === 'admin-history' && 'RIWAYAT PERJALANAN'}
                {currentPage === 'admin-employees' && 'DATA KARYAWAN & DEPARTEMEN'}
              </div>
            </header>

            {/* Admin Active Page Body */}
            <main className="admin-body-container">
              {currentPage === 'admin-dashboard' && (
                <Dashboard
                  vehicles={vehicles}
                  trips={trips}
                  departments={departments}
                  onAddTrip={handleAddTrip}
                  onNavigateTo={handleNavigateTo}
                  showToast={showToast}
                />
              )}
              {currentPage === 'admin-vehicles' && (
                <Status
                  vehicles={vehicles}
                  trips={trips}
                  drivers={drivers}
                  onUpdateVehicleStatus={handleUpdateVehicleStatus}
                  onEditVehicleDetails={handleEditVehicleDetails}
                  onFinishTrip={handleFinishTrip}
                  onAddDriver={handleAddDriver}
                  onEditDriver={handleEditDriver}
                  onDeleteDriver={handleDeleteDriver}
                  showToast={showToast}
                />
              )}
              {currentPage === 'admin-history' && (
                <History
                  trips={trips}
                  showToast={showToast}
                />
              )}
              {currentPage === 'admin-employees' && (
                <Employees
                  departments={departments}
                  onAddDepartment={handleAddDepartment}
                  onEditDepartment={handleEditDepartment}
                  onDeleteDepartment={handleDeleteDepartment}
                  onAddEmployee={handleAddEmployee}
                  onEditEmployee={handleEditEmployee}
                  onDeleteEmployee={handleDeleteEmployee}
                  showToast={showToast}
                />
              )}
            </main>
          </div>
        </div>
      ) : (
        /* GUEST / LOGIN MODE LAYOUT */
        <div className="app-container">
          <Navbar
            currentPage={currentPage}
            onNavigateTo={handleNavigateTo}
          />

          <main className="content-wrapper">
            {currentPage === 'login' ? (
              <Login
                onLoginSuccess={handleAdminLoginSuccess}
                onBackToGuest={() => handleNavigateTo('guest')}
                showToast={showToast}
              />
            ) : (
              <Home
                vehicles={vehicles}
                trips={trips}
                departments={departments}
                onSubmitRequest={handleAddTrip}
                showToast={showToast}
              />
            )}
          </main>

          {/* Footer Korporat */}
          <footer style={{
            background: '#0f172a',
            color: '#64748b',
            padding: '1.25rem 2rem',
            textAlign: 'center',
            fontSize: '0.8rem',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)'
          }}>
            © 2026 Bank Central Operations • Sistem Management Carpool Armada Mobil Dinas. All rights reserved.
          </footer>
        </div>
      )}

      {/* Modal Konfirmasi Logout Admin */}
      <ConfirmModal
        isOpen={isLogoutModalOpen}
        title="Konfirmasi Logout Admin"
        message="Apakah Anda yakin ingin keluar dari sesi Admin dan kembali ke Mode Karyawan?"
        confirmText="Ya, Keluar"
        confirmVariant="danger"
        onConfirm={handleAdminLogout}
        onClose={() => setIsLogoutModalOpen(false)}
      />

      {/* Toast & Loading Screen */}
      <Toast toasts={toasts} />
      <Loading isLoading={isPageLoading} />
    </div>
  );
}
