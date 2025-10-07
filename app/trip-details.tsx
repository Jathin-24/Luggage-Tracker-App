import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ScrollView,
  Image,
  ActivityIndicator,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { getTrip, getLuggageByTrip, Trip, LuggageItem } from '../utils/offlineStorage';

const { width } = Dimensions.get('window');

export default function TripDetails() {
  const router = useRouter();
  const { tripId } = useLocalSearchParams();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [luggageItems, setLuggageItems] = useState<LuggageItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (tripId) {
      fetchTripData();
    }
  }, [tripId]);

  const fetchTripData = async () => {
    try {
      setLoading(true);
      
      if (typeof tripId === 'string') {
        // Fetch trip details
        const tripData = await getTrip(tripId);
        setTrip(tripData);
        
        // Fetch luggage items
        const luggageData = await getLuggageByTrip(tripId);
        setLuggageItems(luggageData);
      }
    } catch (error) {
      console.error('Error fetching trip data:', error);
      Alert.alert('Error', 'Failed to load trip data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartLuggageCheck = () => {
    if (luggageItems.length === 0) {
      Alert.alert(
        'No Luggage Items',
        'You haven\'t added any luggage items to this trip yet.',
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Add Luggage', 
            onPress: () => router.push(`/add-luggage?tripId=${tripId}`)
          }
        ]
      );
      return;
    }

    Alert.alert(
      'Start Luggage Check',
      `Ready to check your ${luggageItems.length} luggage item(s)? You'll swipe through each photo to confirm if the item is present or missing.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Start Check', 
          onPress: () => router.push(`/luggage-check?tripId=${tripId}`)
        }
      ]
    );
  };

  const handleAddMoreLuggage = () => {
    router.push(`/add-luggage?tripId=${tripId}`);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading trip details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!trip) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={64} color="#FF3B30" />
          <Text style={styles.errorTitle}>Trip Not Found</Text>
          <Text style={styles.errorSubtitle}>The trip you're looking for doesn't exist.</Text>
          <TouchableOpacity style={styles.backHomeButton} onPress={() => router.replace('/')}>
            <Text style={styles.backHomeButtonText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#007AFF" />
        </TouchableOpacity>
        <Text style={styles.title}>Trip Details</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Trip Info Card */}
        <View style={styles.tripCard}>
          <Text style={styles.tripName}>{trip.name}</Text>
          <View style={styles.tripDetailRow}>
            <Ionicons name="location" size={18} color="#666" />
            <Text style={styles.tripDetailText}>{trip.destination}</Text>
          </View>
          <View style={styles.tripDetailRow}>
            <Ionicons name="calendar" size={18} color="#666" />
            <Text style={styles.tripDetailText}>{formatDate(trip.date)}</Text>
          </View>
          <View style={[
            styles.statusBadge,
            trip.status === 'active' ? styles.activeBadge : styles.completedBadge
          ]}>
            <Text style={[
              styles.statusText,
              trip.status === 'active' ? styles.activeText : styles.completedText
            ]}>
              {trip.status === 'active' ? 'Active Trip' : 'Completed Trip'}
            </Text>
          </View>
        </View>

        {/* Luggage Section */}
        <View style={styles.luggageSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Your Luggage ({luggageItems.length} item{luggageItems.length !== 1 ? 's' : ''})
            </Text>
            <TouchableOpacity
              style={styles.addMoreButton}
              onPress={handleAddMoreLuggage}
            >
              <Ionicons name="add" size={20} color="#007AFF" />
            </TouchableOpacity>
          </View>

          {luggageItems.length === 0 ? (
            <View style={styles.emptyLuggageContainer}>
              <Ionicons name="bag" size={48} color="#999" />
              <Text style={styles.emptyLuggageTitle}>No luggage items</Text>
              <Text style={styles.emptyLuggageSubtitle}>Add photos of your luggage to get started</Text>
            </View>
          ) : (
            <View style={styles.luggageGrid}>
              {luggageItems.map((item) => (
                <View key={item.id} style={styles.luggageItem}>
                  <Image 
                    source={{ uri: item.image_base64 }} 
                    style={styles.luggageImage} 
                  />
                  <View style={[
                    styles.luggageStatusBadge,
                    item.status === 'pending' ? styles.pendingBadge :
                    item.status === 'present' ? styles.presentBadge : styles.missingBadge
                  ]}>
                    <Text style={styles.luggageStatusText}>
                      {item.status === 'pending' ? 'Pending' :
                       item.status === 'present' ? 'Present' : 'Missing'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Action Buttons */}
        {luggageItems.length > 0 && (
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={styles.checkLuggageButton}
              onPress={handleStartLuggageCheck}
            >
              <Ionicons name="checkmark-circle" size={24} color="#fff" />
              <Text style={styles.checkLuggageButtonText}>Start Luggage Check</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.infoCard}>
          <Ionicons name="information-circle" size={20} color="#007AFF" />
          <Text style={styles.infoText}>
            When you reach your destination, use "Start Luggage Check" to verify that all your luggage items have arrived safely.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E7',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  errorSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 32,
  },
  backHomeButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backHomeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  tripCard: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  tripName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  tripDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tripDetailText: {
    fontSize: 16,
    color: '#666',
    marginLeft: 12,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    marginTop: 16,
  },
  activeBadge: {
    backgroundColor: '#E8F5E8',
  },
  completedBadge: {
    backgroundColor: '#F0F0F0',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  activeText: {
    color: '#4CAF50',
  },
  completedText: {
    color: '#666',
  },
  luggageSection: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  addMoreButton: {
    padding: 8,
  },
  emptyLuggageContainer: {
    alignItems: 'center',
    paddingVertical: 48,
    backgroundColor: '#fff',
    borderRadius: 16,
  },
  emptyLuggageTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 4,
  },
  emptyLuggageSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  luggageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  luggageItem: {
    width: (width - 72) / 2,
    marginBottom: 16,
    position: 'relative',
  },
  luggageImage: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    backgroundColor: '#E5E5E7',
  },
  luggageStatusBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pendingBadge: {
    backgroundColor: '#FFF3CD',
  },
  presentBadge: {
    backgroundColor: '#D1E7DD',
  },
  missingBadge: {
    backgroundColor: '#F8D7DA',
  },
  luggageStatusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#333',
  },
  actionsContainer: {
    marginBottom: 24,
  },
  checkLuggageButton: {
    backgroundColor: '#34C759',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  checkLuggageButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#E3F2FD',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#1976D2',
    marginLeft: 12,
    lineHeight: 20,
  },
});