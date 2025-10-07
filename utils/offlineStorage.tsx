import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Trip {
  id: string;
  name: string;
  destination: string;
  date: string;
  status: 'active' | 'completed';
  created_at: string;
}

export interface LuggageItem {
  id: string;
  trip_id: string;
  image_base64: string;
  description: string;
  status: 'pending' | 'present' | 'missing';
  checked_at?: string;
}

export interface TripSummary {
  trip: Trip;
  total_luggage: number;
  present_count: number;
  missing_count: number;
  pending_count: number;
}

const TRIPS_KEY = 'luggage_tracker_trips';
const LUGGAGE_KEY = 'luggage_tracker_luggage';

// Helper function to generate UUID
const generateId = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

// Trip Functions
export const getTrips = async (): Promise<Trip[]> => {
  try {
    const data = await AsyncStorage.getItem(TRIPS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error getting trips:', error);
    return [];
  }
};

export const saveTrip = async (tripData: Omit<Trip, 'id' | 'created_at'>): Promise<Trip> => {
  try {
    const trips = await getTrips();
    const newTrip: Trip = {
      ...tripData,
      id: generateId(),
      status: 'active',
      created_at: new Date().toISOString(),
    };
    
    trips.push(newTrip);
    await AsyncStorage.setItem(TRIPS_KEY, JSON.stringify(trips));
    return newTrip;
  } catch (error) {
    console.error('Error saving trip:', error);
    throw error;
  }
};

export const getTrip = async (tripId: string): Promise<Trip | null> => {
  try {
    const trips = await getTrips();
    return trips.find(trip => trip.id === tripId) || null;
  } catch (error) {
    console.error('Error getting trip:', error);
    return null;
  }
};

export const updateTrip = async (tripId: string, updates: Partial<Trip>): Promise<Trip | null> => {
  try {
    const trips = await getTrips();
    const index = trips.findIndex(trip => trip.id === tripId);
    
    if (index === -1) return null;
    
    trips[index] = { ...trips[index], ...updates };
    await AsyncStorage.setItem(TRIPS_KEY, JSON.stringify(trips));
    return trips[index];
  } catch (error) {
    console.error('Error updating trip:', error);
    return null;
  }
};

// Luggage Functions
export const getLuggageItems = async (): Promise<LuggageItem[]> => {
  try {
    const data = await AsyncStorage.getItem(LUGGAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error getting luggage items:', error);
    return [];
  }
};

export const getLuggageByTrip = async (tripId: string): Promise<LuggageItem[]> => {
  try {
    const items = await getLuggageItems();
    return items.filter(item => item.trip_id === tripId);
  } catch (error) {
    console.error('Error getting luggage by trip:', error);
    return [];
  }
};

export const saveLuggageItem = async (luggageData: Omit<LuggageItem, 'id'>): Promise<LuggageItem> => {
  try {
    const items = await getLuggageItems();
    const newItem: LuggageItem = {
      ...luggageData,
      id: generateId(),
      status: 'pending',
    };
    
    items.push(newItem);
    await AsyncStorage.setItem(LUGGAGE_KEY, JSON.stringify(items));
    return newItem;
  } catch (error) {
    console.error('Error saving luggage item:', error);
    throw error;
  }
};

export const updateLuggageItem = async (
  luggageId: string, 
  updates: Partial<LuggageItem>
): Promise<LuggageItem | null> => {
  try {
    const items = await getLuggageItems();
    const index = items.findIndex(item => item.id === luggageId);
    
    if (index === -1) return null;
    
    items[index] = { ...items[index], ...updates };
    await AsyncStorage.setItem(LUGGAGE_KEY, JSON.stringify(items));
    return items[index];
  } catch (error) {
    console.error('Error updating luggage item:', error);
    return null;
  }
};

export const getTripSummary = async (tripId: string): Promise<TripSummary | null> => {
  try {
    const trip = await getTrip(tripId);
    if (!trip) return null;
    
    const luggageItems = await getLuggageByTrip(tripId);
    
    const total_luggage = luggageItems.length;
    const present_count = luggageItems.filter(item => item.status === 'present').length;
    const missing_count = luggageItems.filter(item => item.status === 'missing').length;
    const pending_count = luggageItems.filter(item => item.status === 'pending').length;
    
    return {
      trip,
      total_luggage,
      present_count,
      missing_count,
      pending_count,
    };
  } catch (error) {
    console.error('Error getting trip summary:', error);
    return null;
  }
};

// Clear all data (for testing)
export const clearAllData = async (): Promise<void> => {
  try {
    await AsyncStorage.multiRemove([TRIPS_KEY, LUGGAGE_KEY]);
  } catch (error) {
    console.error('Error clearing data:', error);
  }
};