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
import * as ImagePicker from 'expo-image-picker';
import { getLuggageByTrip, saveLuggageItem, LuggageItem } from '../utils/offlineStorage';

const { width } = Dimensions.get('window');

export default function AddLuggage() {
  const router = useRouter();
  const { tripId } = useLocalSearchParams();
  const [luggageItems, setLuggageItems] = useState<LuggageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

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
        setLuggageItems(items);
      }
    } catch (error) {
      console.error('Error fetching luggage items:', error);
    } finally {
      setLoading(false);
    }
  };

  const requestPermissions = async () => {
    const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
    const { status: mediaStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (cameraStatus !== 'granted' || mediaStatus !== 'granted') {
      Alert.alert(
        'Permissions Required',
        'Camera and photo library permissions are required to add luggage photos.',
        [{ text: 'OK' }]
      );
      return false;
    }
    return true;
  };

  const showImagePickerOptions = () => {
    Alert.alert(
      'Add Luggage Photo',
      'Choose how you want to add a photo of your luggage',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Camera', onPress: () => takePicture() },
        { text: 'Gallery', onPress: () => pickFromGallery() },
      ]
    );
  };

  const takePicture = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadLuggageItem(result.assets[0].base64!);
      }
    } catch (error) {
      console.error('Error taking picture:', error);
      Alert.alert('Error', 'Failed to take picture. Please try again.');
    }
  };

  const pickFromGallery = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadLuggageItem(result.assets[0].base64!);
      }
    } catch (error) {
      console.error('Error picking from gallery:', error);
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const uploadLuggageItem = async (base64Image: string) => {
    try {
      setUploading(true);
      if (typeof tripId === 'string') {
        await saveLuggageItem({
          trip_id: tripId,
          image_base64: `data:image/jpeg;base64,${base64Image}`,
          description: `Luggage item ${luggageItems.length + 1}`,
          status: 'pending',
        });
        
        await fetchLuggageItems(); // Refresh the list
        Alert.alert('Success', 'Luggage item added successfully!');
      }
    } catch (error) {
      console.error('Error uploading luggage item:', error);
      Alert.alert('Error', 'Failed to add luggage item. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleFinishAdding = () => {
    if (luggageItems.length === 0) {
      Alert.alert(
        'No Luggage Items',
        'You haven\'t added any luggage items yet. Add at least one item to continue.',
        [{ text: 'OK' }]
      );
      return;
    }

    Alert.alert(
      'Finish Adding Luggage',
      `You've added ${luggageItems.length} luggage item(s). Ready to start your trip?`,
      [
        { text: 'Add More', style: 'cancel' },
        { 
          text: 'Start Trip', 
          onPress: () => router.replace(`/trip-details?tripId=${tripId}`)
        }
      ]
    );
  };

  const removeLuggageItem = (itemId: string) => {
    Alert.alert(
      'Remove Item',
      'Are you sure you want to remove this luggage item?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: async () => {
            // In offline mode, we'd implement actual deletion here
            // For now, just refresh to show it's "removed"
            await fetchLuggageItems();
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#007AFF" />
        </TouchableOpacity>
        <Text style={styles.title}>Add Luggage</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.instructionsCard}>
          <Ionicons name="camera" size={24} color="#007AFF" />
          <Text style={styles.instructionsText}>
            Take photos of all your luggage items before starting your trip. 
            This will help you check if everything arrives safely at your destination.
          </Text>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>Loading luggage items...</Text>
          </View>
        ) : (
          <>
            {luggageItems.length > 0 && (
              <View style={styles.itemsContainer}>
                <Text style={styles.sectionTitle}>
                  Your Luggage ({luggageItems.length} item{luggageItems.length !== 1 ? 's' : ''})
                </Text>
                <View style={styles.itemsGrid}>
                  {luggageItems.map((item) => (
                    <View key={item.id} style={styles.luggageItem}>
                      <Image 
                        source={{ uri: item.image_base64 }} 
                        style={styles.luggageImage} 
                      />
                      <TouchableOpacity
                        style={styles.removeButton}
                        onPress={() => removeLuggageItem(item.id)}
                      >
                        <Ionicons name="close-circle" size={24} color="#FF3B30" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <TouchableOpacity
              style={styles.addButton}
              onPress={showImagePickerOptions}
              disabled={uploading}
            >
              {uploading ? (
                <>
                  <ActivityIndicator size="small" color="#fff" />
                  <Text style={styles.addButtonText}>Adding...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="camera-outline" size={24} color="#fff" />
                  <Text style={styles.addButtonText}>Add Luggage Photo</Text>
                </>
              )}
            </TouchableOpacity>

            {luggageItems.length > 0 && (
              <TouchableOpacity
                style={styles.finishButton}
                onPress={handleFinishAdding}
              >
                <Ionicons name="checkmark-circle" size={24} color="#fff" />
                <Text style={styles.finishButtonText}>Start Trip</Text>
              </TouchableOpacity>
            )}
          </>
        )}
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
  instructionsCard: {
    flexDirection: 'row',
    backgroundColor: '#E3F2FD',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  instructionsText: {
    flex: 1,
    fontSize: 14,
    color: '#1976D2',
    marginLeft: 12,
    lineHeight: 20,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingTop: 60,
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
  },
  itemsContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  itemsGrid: {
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
  removeButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  addButton: {
    backgroundColor: '#007AFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  finishButton: {
    backgroundColor: '#34C759',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  finishButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});