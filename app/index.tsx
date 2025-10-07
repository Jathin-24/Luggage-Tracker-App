import React, { useState, useEffect } from 'react';
import { 
  Text, 
  View, 
  StyleSheet, 
  TouchableOpacity, 
  SafeAreaView,
  ScrollView,
  Alert
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { getTrips, Trip } from '../utils/offlineStorage';

export default function Index() {
  const router = useRouter();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchTrips = async () => {
    try {
      setLoading(true);
      const localTrips = await getTrips();
      setTrips(localTrips);
    } catch (error) {
      console.error('Error fetching trips:', error);
      Alert.alert('Error', 'Failed to load trips. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchTrips();
    }, [])
  );

  const handleCreateNewTrip = () => {
    router.push('/create-trip');
  };

  const handleTripPress = (trip: Trip) => {
    if (trip.status === 'active') {
      router.push(`/trip-details?tripId=${trip.id}`);
    } else {
      router.push(`/trip-summary?tripId=${trip.id}`);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <>
      <View style={styles.header}>
        <Text style={styles.title}>Luggage Tracker</Text>
        <Text style={styles.subtitle}>Never lose your luggage again</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading trips...</Text>
          </View>
        ) : trips.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="airplane" size={64} color="#666" style={styles.emptyIcon} />
            <Text style={styles.emptyTitle}>No trips yet</Text>
            <Text style={styles.emptySubtitle}>Create your first trip to start tracking your luggage</Text>
          </View>
        ) : (
          <View style={styles.tripsList}>
            <Text style={styles.sectionTitle}>Your Trips</Text>
            {trips.map((trip) => (
              <TouchableOpacity 
                key={trip.id} 
                style={styles.tripCard}
                onPress={() => handleTripPress(trip)}
              >
                <View style={styles.tripHeader}>
                  <Text style={styles.tripName}>{trip.name}</Text>
                  <View style={[
                    styles.statusBadge,
                    trip.status === 'active' ? styles.activeBadge : styles.completedBadge
                  ]}>
                    <Text style={[
                      styles.statusText,
                      trip.status === 'active' ? styles.activeText : styles.completedText
                    ]}>
                      {trip.status === 'active' ? 'Active' : 'Completed'}
                    </Text>
                  </View>
                </View>
                <View style={styles.tripDetails}>
                  <View style={styles.tripDetailRow}>
                    <Ionicons name="location" size={16} color="#666" />
                    <Text style={styles.tripDetailText}>{trip.destination}</Text>
                  </View>
                  <View style={styles.tripDetailRow}>
                    <Ionicons name="calendar" size={16} color="#666" />
                    <Text style={styles.tripDetailText}>{formatDate(trip.date)}</Text>
                  </View>
                </View>
                <View style={styles.tripAction}>
                  <Ionicons name="chevron-forward" size={20} color="#007AFF" />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      <TouchableOpacity style={styles.createButton} onPress={handleCreateNewTrip}>
        <Ionicons name="add" size={28} color="#fff" />
        <Text style={styles.createButtonText}>New Trip</Text>
      </TouchableOpacity>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  header: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 24,
    paddingVertical: 32,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: "#E3F2FD",
    opacity: 0.9,
  },
  content: {
    flex: 1,
    padding: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  loadingText: {
    fontSize: 16,
    color: "#666",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyIcon: {
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 16,
    color: "#666",
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  tripsList: {
    paddingBottom: 100,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 16,
  },
  tripCard: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tripName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeBadge: {
    backgroundColor: "#E8F5E8",
  },
  completedBadge: {
    backgroundColor: "#F0F0F0",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  activeText: {
    color: "#4CAF50",
  },
  completedText: {
    color: "#666",
  },
  tripDetails: {
    marginBottom: 16,
  },
  tripDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  tripDetailText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 8,
  },
  tripAction: {
    alignItems: 'flex-end',
  },
  createButton: {
    position: 'absolute',
    bottom: 40,
    right: 24,
    backgroundColor: "#007AFF",
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 28,
    shadowColor: "#007AFF",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  createButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
});