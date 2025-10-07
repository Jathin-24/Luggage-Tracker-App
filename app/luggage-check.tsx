import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  Image,
  ActivityIndicator,
  Dimensions,
  Animated
} from 'react-native';
import { PanGestureHandler, GestureHandlerRootView } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { getLuggageByTrip, updateLuggageItem, LuggageItem } from '../utils/offlineStorage';

const { width, height } = Dimensions.get('window');

export default function LuggageCheck() {
  const router = useRouter();
  const { tripId } = useLocalSearchParams();
  const [luggageItems, setLuggageItems] = useState<LuggageItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  
  const translateX = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (tripId) {
      fetchLuggageItems();
    }
  }, [tripId]);

  const fetchLuggageItems = async () => {
    try {
      setLoading(true);
      if (typeof tripId === 'string') {
        const items = await getLuggageByTrip(tripId);
        // Filter only pending items
        const pendingItems = items.filter((item: LuggageItem) => item.status === 'pending');
        setLuggageItems(pendingItems);
      }
    } catch (error) {
      console.error('Error fetching luggage items:', error);
      Alert.alert('Error', 'Failed to load luggage items. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const markLuggageItem = async (luggageId: string, status: 'present' | 'missing') => {
    try {
      setChecking(true);
      await updateLuggageItem(luggageId, {
        status,
        checked_at: new Date().toISOString(),
      });

      // Move to next item
      if (currentIndex < luggageItems.length - 1) {
        setCurrentIndex(currentIndex + 1);
        resetCardAnimation();
      } else {
        // All items checked, show summary
        Alert.alert(
          'Luggage Check Complete',
          'You\'ve checked all your luggage items! View the summary to see what\'s present and missing.',
          [
            {
              text: 'View Summary',
              onPress: () => router.replace(`/trip-summary?tripId=${tripId}`)
            }
          ]
        );
      }
    } catch (error) {
      console.error('Error marking luggage item:', error);
      Alert.alert('Error', 'Failed to update luggage status. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  const resetCardAnimation = () => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      })
    ]).start();
  };

  const handleSwipeGesture = (event: any) => {
    const { translationX } = event.nativeEvent;
    
    if (Math.abs(translationX) > width * 0.3) {
      // Determine swipe direction and action
      if (translationX > 0) {
        // Swipe right - Present
        handleMarkAsPresent();
      } else {
        // Swipe left - Missing
        handleMarkAsMissing();
      }
    } else {
      // Reset position if swipe wasn't far enough
      resetCardAnimation();
    }
  };

  const handlePanGesture = (event: any) => {
    const { translationX } = event.nativeEvent;
    translateX.setValue(translationX);
    
    // Add rotation and scale effects
    const scaleValue = 1 - Math.abs(translationX) / width * 0.1; // Slight scale down
    scale.setValue(Math.max(scaleValue, 0.9));
  };

  const handleMarkAsPresent = () => {
    if (currentIndex < luggageItems.length) {
      markLuggageItem(luggageItems[currentIndex].id, 'present');
    }
  };

  const handleMarkAsMissing = () => {
    if (currentIndex < luggageItems.length) {
      markLuggageItem(luggageItems[currentIndex].id, 'missing');
    }
  };

  const handleSkipItem = () => {
    Alert.alert(
      'Skip Item',
      'Are you sure you want to skip this luggage item? You can check it later.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Skip', 
          onPress: () => {
            if (currentIndex < luggageItems.length - 1) {
              setCurrentIndex(currentIndex + 1);
              resetCardAnimation();
            } else {
              router.replace(`/trip-summary?tripId=${tripId}`);
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading luggage items...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (luggageItems.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#007AFF" />
          </TouchableOpacity>
          <Text style={styles.title}>Luggage Check</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.emptyContainer}>
          <Ionicons name="checkmark-circle" size={64} color="#34C759" />
          <Text style={styles.emptyTitle}>All Done!</Text>
          <Text style={styles.emptySubtitle}>All luggage items have been checked.</Text>
          <TouchableOpacity 
            style={styles.viewSummaryButton}
            onPress={() => router.replace(`/trip-summary?tripId=${tripId}`)}
          >
            <Text style={styles.viewSummaryButtonText}>View Summary</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const currentItem = luggageItems[currentIndex];
  const progress = ((currentIndex + 1) / luggageItems.length) * 100;

  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#007AFF" />
          </TouchableOpacity>
          <Text style={styles.title}>Luggage Check</Text>
          <TouchableOpacity 
            style={styles.skipButton}
            onPress={handleSkipItem}
          >
            <Text style={styles.skipButtonText}>Skip</Text>
          </TouchableOpacity>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {currentIndex + 1} of {luggageItems.length}
          </Text>
        </View>

        {/* Instructions */}
        <View style={styles.instructionsContainer}>
          <Text style={styles.instructionsTitle}>Is this luggage item present?</Text>
          <Text style={styles.instructionsSubtitle}>
            Swipe right if present ✓ • Swipe left if missing ✗
          </Text>
        </View>

        {/* Luggage Card */}
        <View style={styles.cardContainer}>
          <PanGestureHandler
            onGestureEvent={handlePanGesture}
            onHandlerStateChange={handleSwipeGesture}
          >
            <Animated.View 
              style={[
                styles.luggageCard,
                {
                  transform: [
                    { translateX },
                    { scale },
                    { 
                      rotate: translateX.interpolate({
                        inputRange: [-width, width],
                        outputRange: ['-30deg', '30deg'],
                        extrapolate: 'clamp',
                      })
                    }
                  ]
                }
              ]}
            >
              <Image 
                source={{ uri: currentItem.image_base64 }} 
                style={styles.luggageImage}
                resizeMode="contain"
              />
              
              {/* Overlay indicators */}
              <Animated.View 
                style={[
                  styles.overlayIndicator,
                  styles.presentIndicator,
                  {
                    opacity: translateX.interpolate({
                      inputRange: [0, width * 0.3],
                      outputRange: [0, 1],
                      extrapolate: 'clamp',
                    })
                  }
                ]}
              >
                <Ionicons name="checkmark-circle" size={64} color="#34C759" />
                <Text style={styles.overlayText}>PRESENT</Text>
              </Animated.View>

              <Animated.View 
                style={[
                  styles.overlayIndicator,
                  styles.missingIndicator,
                  {
                    opacity: translateX.interpolate({
                      inputRange: [-width * 0.3, 0],
                      outputRange: [1, 0],
                      extrapolate: 'clamp',
                    })
                  }
                ]}
              >
                <Ionicons name="close-circle" size={64} color="#FF3B30" />
                <Text style={styles.overlayText}>MISSING</Text>
              </Animated.View>
            </Animated.View>
          </PanGestureHandler>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.actionButton, styles.missingButton]}
            onPress={handleMarkAsMissing}
            disabled={checking}
          >
            <Ionicons name="close" size={24} color="#fff" />
            <Text style={styles.actionButtonText}>Missing</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.presentButton]}
            onPress={handleMarkAsPresent}
            disabled={checking}
          >
            <Ionicons name="checkmark" size={24} color="#fff" />
            <Text style={styles.actionButtonText}>Present</Text>
          </TouchableOpacity>
        </View>

        {checking && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.checkingText}>Updating...</Text>
          </View>
        )}
      </SafeAreaView>
    </GestureHandlerRootView>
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
  skipButton: {
    padding: 8,
  },
  skipButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '500',
  },
  placeholder: {
    width: 40,
  },
  progressContainer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#fff',
  },
  progressBar: {
    height: 4,
    backgroundColor: '#E5E5E7',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
  instructionsContainer: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    alignItems: 'center',
  },
  instructionsTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  instructionsSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  cardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  luggageCard: {
    width: width - 80,
    height: height * 0.4,
    backgroundColor: '#fff',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
    position: 'relative',
  },
  luggageImage: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
  },
  overlayIndicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
  },
  presentIndicator: {
    backgroundColor: 'rgba(52, 199, 89, 0.9)',
  },
  missingIndicator: {
    backgroundColor: 'rgba(255, 59, 48, 0.9)',
  },
  overlayText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 8,
  },
  actionsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingVertical: 32,
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginHorizontal: 8,
  },
  missingButton: {
    backgroundColor: '#FF3B30',
  },
  presentButton: {
    backgroundColor: '#34C759',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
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
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 32,
  },
  viewSummaryButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  viewSummaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});