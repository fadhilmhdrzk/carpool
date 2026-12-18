import { INITIAL_VEHICLES, INITIAL_TRIPS, BANK_DEPARTMENTS, AVAILABLE_DRIVERS } from '../data/mockData';

const VEHICLES_KEY = 'bank_carpool_vehicles_v8';
const TRIPS_KEY = 'bank_carpool_trips_v8';
const DEPARTMENTS_KEY = 'bank_carpool_departments_v8';
const DRIVERS_KEY = 'bank_carpool_drivers_v8';

const INITIAL_DRIVER_RECORDS = AVAILABLE_DRIVERS.map((name, idx) => ({
  id: `drv-${idx + 1}`,
  name,
}));

export const getStoredVehicles = () => {
  try {
    const data = localStorage.getItem(VEHICLES_KEY);
    if (!data) {
      localStorage.setItem(VEHICLES_KEY, JSON.stringify(INITIAL_VEHICLES));
      return INITIAL_VEHICLES;
    }
    const vehicles = JSON.parse(data);
    if (Array.isArray(vehicles)) {
      const sliced = vehicles.slice(0, 8);
      localStorage.setItem(VEHICLES_KEY, JSON.stringify(sliced));
      return sliced;
    }
    return INITIAL_VEHICLES;
  } catch (error) {
    console.error("Error reading vehicles from localStorage:", error);
    return INITIAL_VEHICLES;
  }
};

export const saveStoredVehicles = (vehicles) => {
  try {
    localStorage.setItem(VEHICLES_KEY, JSON.stringify(vehicles));
  } catch (error) {
    console.error("Error saving vehicles to localStorage:", error);
  }
};

export const getStoredTrips = () => {
  try {
    const data = localStorage.getItem(TRIPS_KEY);
    if (!data) {
      localStorage.setItem(TRIPS_KEY, JSON.stringify(INITIAL_TRIPS));
      return INITIAL_TRIPS;
    }
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading trips from localStorage:", error);
    return INITIAL_TRIPS;
  }
};

export const saveStoredTrips = (trips) => {
  try {
    localStorage.setItem(TRIPS_KEY, JSON.stringify(trips));
  } catch (error) {
    console.error("Error saving trips to localStorage:", error);
  }
};

export const getStoredDepartments = () => {
  try {
    const data = localStorage.getItem(DEPARTMENTS_KEY);
    if (!data) {
      localStorage.setItem(DEPARTMENTS_KEY, JSON.stringify(BANK_DEPARTMENTS));
      return BANK_DEPARTMENTS;
    }
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : BANK_DEPARTMENTS;
  } catch (error) {
    console.error("Error reading departments from localStorage:", error);
    return BANK_DEPARTMENTS;
  }
};

export const saveStoredDepartments = (departments) => {
  try {
    localStorage.setItem(DEPARTMENTS_KEY, JSON.stringify(departments));
  } catch (error) {
    console.error("Error saving departments to localStorage:", error);
  }
};

export const getStoredDrivers = () => {
  try {
    const data = localStorage.getItem(DRIVERS_KEY);
    if (!data) {
      localStorage.setItem(DRIVERS_KEY, JSON.stringify(INITIAL_DRIVER_RECORDS));
      return INITIAL_DRIVER_RECORDS;
    }
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : INITIAL_DRIVER_RECORDS;
  } catch (error) {
    console.error("Error reading drivers from localStorage:", error);
    return INITIAL_DRIVER_RECORDS;
  }
};

export const saveStoredDrivers = (drivers) => {
  try {
    localStorage.setItem(DRIVERS_KEY, JSON.stringify(drivers));
  } catch (error) {
    console.error("Error saving drivers to localStorage:", error);
  }
};

export const resetAllDataToDefault = () => {
  try {
    localStorage.setItem(VEHICLES_KEY, JSON.stringify(INITIAL_VEHICLES));
    localStorage.setItem(TRIPS_KEY, JSON.stringify(INITIAL_TRIPS));
    localStorage.setItem(DEPARTMENTS_KEY, JSON.stringify(BANK_DEPARTMENTS));
    localStorage.setItem(DRIVERS_KEY, JSON.stringify(INITIAL_DRIVER_RECORDS));
    return { vehicles: INITIAL_VEHICLES, trips: INITIAL_TRIPS, departments: BANK_DEPARTMENTS, drivers: INITIAL_DRIVER_RECORDS };
  } catch (error) {
    console.error("Error resetting data:", error);
    return { vehicles: INITIAL_VEHICLES, trips: INITIAL_TRIPS, departments: BANK_DEPARTMENTS, drivers: INITIAL_DRIVER_RECORDS };
  }
};
