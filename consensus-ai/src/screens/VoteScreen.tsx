import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  PanResponder,
  Dimensions,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList, DecisionOption } from '../types';
import { useAuthStore } from '../store/authStore';
import { useDecisionStore } from '../store/decisionStore';
import { getDecision, submitVote, subscribeToDecision } from '../services/decisionService';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SWIPE_THRESHOLD = 120;

type VoteScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Vote'>;
type VoteScreenRouteProp = RouteProp<RootStackParamList, 'Vote'>;

interface Props {
  navigation: VoteScreenNavigationProp;
  route: VoteScreenRouteProp;
}

const VoteScreen: React.FC<Props> = ({ navigation, route }) => {
  const { decisionId } = route.params;
  const { user } = useAuthStore();
  const { currentDecision, setCurrentDecision } = useDecisionStore();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [position] = useState(new Animated.ValueXY());
  const [voted, setVoted] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadDecision();
    const unsubscribe = subscribeToDecision(decisionId, (decision) => {
      setCurrentDecision(decision);
      checkIfUserVoted(decision);
    });

    return () => unsubscribe();
  }, [decisionId]);

  const loadDecision = async () => {
    try {
      const decision = await getDecision(decisionId);
      if (decision) {
        setCurrentDecision(decision);
        checkIfUserVoted(decision);
      }
    } catch (error: any) {
      Alert.alert('Hata', error.message);
    } finally {
      setLoading(false);
    }
  };

  const checkIfUserVoted = (decision: any) => {
    if (!user) return;
    const votedOptions = new Set<string>();
    decision.options.forEach((opt: DecisionOption) => {
      if (opt.voters.includes(user.id)) {
        votedOptions.add(opt.id);
      }
    });
    setVoted(votedOptions);
  };

  const handleVote = async (optionId: string, rating: number) => {
    if (!user || !currentDecision) return;

    try {
      await submitVote(decisionId, user.id, optionId, rating);
      setVoted((prev) => new Set([...prev, optionId]));
      nextOption();
    } catch (error: any) {
      Alert.alert('Hata', error.message);
    }
  };

  const nextOption = () => {
    if (currentDecision && currentIndex < currentDecision.options.length - 1) {
      setCurrentIndex(currentIndex + 1);
      position.setValue({ x: 0, y: 0 });
    } else {
      // All options voted
      Alert.alert(
        'Tamamlandı! ✅',
        'Tüm seçeneklere oy verdiniz. Sonuçlar süre dolunca açıklanacak.',
        [{ text: 'Tamam', onPress: () => navigation.goBack() }]
      );
    }
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gesture) => {
      position.setValue({ x: gesture.dx, y: gesture.dy });
    },
    onPanResponderRelease: (_, gesture) => {
      if (gesture.dx > SWIPE_THRESHOLD) {
        // Swipe right - High rating (5)
        swipeRight();
      } else if (gesture.dx < -SWIPE_THRESHOLD) {
        // Swipe left - Low rating (1)
        swipeLeft();
      } else {
        // Return to center
        Animated.spring(position, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: false,
        }).start();
      }
    },
  });

  const swipeRight = () => {
    Animated.timing(position, {
      toValue: { x: SCREEN_WIDTH + 100, y: 0 },
      duration: 300,
      useNativeDriver: false,
    }).start(() => {
      const option = currentDecision?.options[currentIndex];
      if (option) handleVote(option.id, 5);
    });
  };

  const swipeLeft = () => {
    Animated.timing(position, {
      toValue: { x: -SCREEN_WIDTH - 100, y: 0 },
      duration: 300,
      useNativeDriver: false,
    }).start(() => {
      const option = currentDecision?.options[currentIndex];
      if (option) handleVote(option.id, 1);
    });
  };

  const handleRatingPress = (rating: number) => {
    const option = currentDecision?.options[currentIndex];
    if (option) handleVote(option.id, rating);
  };

  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ['-10deg', '0deg', '10deg'],
    extrapolate: 'clamp',
  });

  const likeOpacity = position.x.interpolate({
    inputRange: [0, SCREEN_WIDTH / 4],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const dislikeOpacity = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 4, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  if (!currentDecision) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Karar bulunamadı</Text>
      </View>
    );
  }

  const currentOption = currentDecision.options[currentIndex];
  const hasVoted = voted.has(currentOption.id);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{currentDecision.title}</Text>
        <Text style={styles.progress}>
          {currentIndex + 1} / {currentDecision.options.length}
        </Text>
      </View>

      <View style={styles.cardContainer}>
        <Animated.View
          {...(!hasVoted ? panResponder.panHandlers : {})}
          style={[
            styles.card,
            {
              transform: [
                { translateX: position.x },
                { translateY: position.y },
                { rotate },
              ],
            },
          ]}
        >
          <Text style={styles.optionTitle}>{currentOption.title}</Text>
          {currentOption.description && (
            <Text style={styles.optionDescription}>{currentOption.description}</Text>
          )}

          {!hasVoted && (
            <>
              <Animated.View style={[styles.likeStamp, { opacity: likeOpacity }]}>
                <Text style={styles.stampText}>❤️ SEVDİM</Text>
              </Animated.View>

              <Animated.View style={[styles.dislikeStamp, { opacity: dislikeOpacity }]}>
                <Text style={styles.stampText}>👎 HAYIR</Text>
              </Animated.View>
            </>
          )}

          {hasVoted && (
            <View style={styles.votedBadge}>
              <Text style={styles.votedText}>✅ Oy Verildi</Text>
            </View>
          )}
        </Animated.View>
      </View>

      {!hasVoted ? (
        <>
          <View style={styles.instructions}>
            <Text style={styles.instructionText}>
              👈 Sola kaydır: Beğenmedim | Sağa kaydır: Beğendim 👉
            </Text>
          </View>

          <View style={styles.ratingContainer}>
            <Text style={styles.ratingTitle}>veya puan ver:</Text>
            <View style={styles.ratingButtons}>
              {[1, 2, 3, 4, 5].map((rating) => (
                <TouchableOpacity
                  key={rating}
                  style={styles.ratingButton}
                  onPress={() => handleRatingPress(rating)}
                >
                  <Text style={styles.ratingButtonText}>{rating}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </>
      ) : (
        <TouchableOpacity style={styles.nextButton} onPress={nextOption}>
          <Text style={styles.nextButtonText}>Sonraki Seçenek →</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.viewResultsButton}
        onPress={() => navigation.navigate('Results', { decisionId })}
      >
        <Text style={styles.viewResultsButtonText}>Sonuçları Görüntüle</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
  },
  progress: {
    fontSize: 14,
    color: '#6b7280',
  },
  cardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  card: {
    width: SCREEN_WIDTH - 40,
    height: 400,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  optionTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1f2937',
    textAlign: 'center',
    marginBottom: 16,
  },
  optionDescription: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
  likeStamp: {
    position: 'absolute',
    top: 40,
    right: 20,
    borderWidth: 4,
    borderColor: '#10b981',
    borderRadius: 10,
    padding: 10,
    transform: [{ rotate: '20deg' }],
  },
  dislikeStamp: {
    position: 'absolute',
    top: 40,
    left: 20,
    borderWidth: 4,
    borderColor: '#ef4444',
    borderRadius: 10,
    padding: 10,
    transform: [{ rotate: '-20deg' }],
  },
  stampText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  votedBadge: {
    position: 'absolute',
    top: 20,
    backgroundColor: '#10b981',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  votedText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  instructions: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  instructionText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  ratingContainer: {
    padding: 20,
  },
  ratingTitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 15,
  },
  ratingButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  ratingButton: {
    width: 50,
    height: 50,
    backgroundColor: '#6366f1',
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ratingButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  nextButton: {
    marginHorizontal: 20,
    marginVertical: 10,
    backgroundColor: '#8b5cf6',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  viewResultsButton: {
    marginHorizontal: 20,
    marginBottom: 20,
    backgroundColor: '#e5e7eb',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  viewResultsButtonText: {
    color: '#1f2937',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default VoteScreen;
