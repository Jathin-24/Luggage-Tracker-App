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
import { getTripSummary, getLuggageByTrip, updateTrip, TripSummary, LuggageItem } from '../utils/offlineStorage';

const { width } = Dimensions.get('window');

export default function TripSummaryScreen() {
  const router = useRouter();
  const { tripId } = useLocalSearchParams();
  const [summary, setSummary] = useState<TripSummary | null>(null);
  const [luggageItems, setLuggageItems] = useState<LuggageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    if (tripId) {
      fetchTripSummary();
      fetchLuggageItems();
    }
  }, [tripId]);

  const fetchTripSummary = async () => {
    try {
      setLoading(true);
      if (typeof tripId === 'string') {
        const summaryData = await getTripSummary(tripId);
        setSummary(summaryData);
      }
    } catch (error) {
      console.error('Error fetching trip summary:', error);
      Alert.alert('Error', 'Failed to load trip summary. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchLuggageItems = async () => {
    try {
      if (typeof tripId === 'string') {
        const items = await getLuggageByTrip(tripId);
        setLuggageItems(items);
      }
    } catch (error) {
      console.error('Error fetching luggage items:', error);
    }
  };

  const completeTrip = async () => {
    try {
      setCompleting(true);
      if (typeof tripId === 'string') {
        await updateTrip(tripId, { status: 'completed' });
        Alert.alert(
          'Trip Completed',
          'Your trip has been marked as completed successfully!',
          [
            {
              text: 'Back to Home',
              onPress: () => router.replace('/')
            }
          ]
        );
      }
    } catch (error) {
      console.error('Error completing trip:', error);
      Alert.alert('Error', 'Failed to complete trip. Please try again.');
    } finally {
      setCompleting(false);
    }
  };

  const handleCompleteTrip = () => {
    if (!summary) return;

    if (summary.pending_count > 0) {
      Alert.alert(
        'Unchecked Items',
        `You still have ${summary.pending_count} luggage item(s) that haven't been checked. Complete the luggage check first?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Continue Check', 
            onPress: () => router.push(`/luggage-check?tripId=${tripId}`)
          },
          {
            text: 'Complete Anyway',
            style: 'destructive',
            onPress: completeTrip
          }
        ]
      );
    } else {
      Alert.alert(
        'Complete Trip',
        'Are you sure you want to mark this trip as completed?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Complete Trip', onPress: completeTrip }
        ]
      );
    }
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
          <Text style={styles.loadingText}>Loading trip summary...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!summary) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={64} color="#FF3B30" />
          <Text style={styles.errorTitle}>Summary Not Found</Text>
          <Text style={styles.errorSubtitle}>Unable to load trip summary.</Text>
          <TouchableOpacity style={styles.backHomeButton} onPress={() => router.replace('/')}>
            <Text style={styles.backHomeButtonText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const presentItems = luggageItems.filter(item => item.status === 'present');
  const missingItems = luggageItems.filter(item => item.status === 'missing');
  const pendingItems = luggageItems.filter(item => item.status === 'pending');

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#007AFF" />
        </TouchableOpacity>
        <Text style={styles.title}>Trip Summary</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Trip Info Card */}
        <View style={styles.tripCard}>
          <Text style={styles.tripName}>{summary.trip.name}</Text>
          <View style={styles.tripDetailRow}>
            <Ionicons name="location" size={18} color="#666" />
            <Text style={styles.tripDetailText}>{summary.trip.destination}</Text>
          </View>
          <View style={styles.tripDetailRow}>
            <Ionicons name="calendar" size={18} color="#666" />
            <Text style={styles.tripDetailText}>{formatDate(summary.trip.date)}</Text>
          </View>
        </View>

        {/* Summary Stats */}
        <View style={styles.statsContainer}>
          <Text style={styles.sectionTitle}>Luggage Summary</Text>
          <View style={styles.statsGrid}>
            <View style={[styles.statCard, styles.totalCard]}>
              <Ionicons name="bag" size={32} color="#007AFF" />
              <Text style={styles.statNumber}>{summary.total_luggage}</Text>
              <Text style={styles.statLabel}>Total Items</Text>
            </View>
            <View style={[styles.statCard, styles.presentCard]}>
              <Ionicons name="checkmark-circle" size={32} color="#34C759" />
              <Text style={styles.statNumber}>{summary.present_count}</Text>
              <Text style={styles.statLabel}>Present</Text>
            </View>
            <View style={[styles.statCard, styles.missingCard]}>
              <Ionicons name="close-circle" size={32} color="#FF3B30" />
              <Text style={styles.statNumber}>{summary.missing_count}</Text>
              <Text style={styles.statLabel}>Missing</Text>
            </View>
            {summary.pending_count > 0 && (
              <View style={[styles.statCard, styles.pendingCard]}>
                <Ionicons name="time" size={32} color="#FF9500" />
                <Text style={styles.statNumber}>{summary.pending_count}</Text>
                <Text style={styles.statLabel}>Pending</Text>
              </View>
            )}
          </View>
        </View>

        {/* Present Items */}
        {presentItems.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: '#34C759' }]}>
              ✓ Present Items ({presentItems.length})
            </Text>
            <View style={styles.itemsGrid}>
              {presentItems.map((item) => (
                <View key={item.id} style={styles.luggageItem}>
                  <Image 
                    source={{ uri: item.image_base64 }} 
                    style={styles.luggageImage} 
                  />
                  <View style={[styles.statusBadge, { backgroundColor: '#34C759' }]}>
                    <Ionicons name="checkmark" size={16} color="#fff" />
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Missing Items */}
        {missingItems.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: '#FF3B30' }]}>
              ✗ Missing Items ({missingItems.length})
            </Text>
            <View style={styles.itemsGrid}>
              {missingItems.map((item) => (
                <View key={item.id} style={styles.luggageItem}>
                  <Image 
                    source={{ uri: item.image_base64 }} 
                    style={styles.luggageImage} 
                  />
                  <View style={[styles.statusBadge, { backgroundColor: '#FF3B30' }]}>
                    <Ionicons name="close" size={16} color="#fff" />
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Pending Items */}
        {pendingItems.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: '#FF9500' }]}>
              ⏱ Pending Check ({pendingItems.length})
            </Text>
            <View style={styles.itemsGrid}>
              {pendingItems.map((item) => (
                <View key={item.id} style={styles.luggageItem}>
                  <Image 
                    source={{ uri: item.image_base64 }} 
                    style={styles.luggageImage} 
                  />
                  <View style={[styles.statusBadge, { backgroundColor: '#FF9500' }]}>
                    <Ionicons name="time" size={16} color="#fff" />
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          {summary.pending_count > 0 && (
            <TouchableOpacity
              style={styles.continueCheckButton}
              onPress={() => router.push(`/luggage-check?tripId=${tripId}`)}
            >
              <Ionicons name="play-circle" size={24} color="#fff" />
              <Text style={styles.continueCheckButtonText}>Continue Luggage Check</Text>
            </TouchableOpacity>
          )}
          
          {summary.trip.status === 'active' && (
            <TouchableOpacity
              style={[styles.completeButton, completing && styles.disabledButton]}
              onPress={handleCompleteTrip}
              disabled={completing}
            >
              {completing ? (
                <>
                  <ActivityIndicator size="small" color="#fff" />
                  <Text style={styles.completeButtonText}>Completing...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="checkmark-done" size={24} color="#fff" />
                  <Text style={styles.completeButtonText}>Complete Trip</Text>
                </>
              )}
            </TouchableOpacity>
          )}
          
          <TouchableOpacity
            style={styles.homeButton}
            onPress={() => router.replace('/')}
          >
            <Ionicons name="home" size={24} color="#007AFF" />
            <Text style={styles.homeButtonText}>Back to Home</Text>
          </TouchableOpacity>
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
  statsContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    width: (width - 72) / 2,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  totalCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  presentCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#34C759',
  },
  missingCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#FF3B30',
  },
  pendingCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#FF9500',
    width: '100%',
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
    marginVertical: 8,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  section: {
    marginBottom: 24,
  },
  itemsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  luggageItem: {
    width: (width - 72) / 3,
    marginBottom: 12,
    position: 'relative',
  },
  luggageImage: {
    width: '100%',
    height: 80,
    borderRadius: 8,
    backgroundColor: '#E5E5E7',
  },
  statusBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsContainer: {
    paddingBottom: 32,
  },
  continueCheckButton: {
    backgroundColor: '#FF9500',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  continueCheckButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  completeButton: {
    backgroundColor: '#34C759',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  disabledButton: {
    backgroundColor: '#999',
  },
  completeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  homeButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#007AFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  homeButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});