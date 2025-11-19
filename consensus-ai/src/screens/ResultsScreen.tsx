import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Share,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../types';
import { getDecision, subscribeToDecision, finalizeDecision } from '../services/decisionService';
import { useDecisionStore } from '../store/decisionStore';
import { useAuthStore } from '../store/authStore';

type ResultsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Results'>;
type ResultsScreenRouteProp = RouteProp<RootStackParamList, 'Results'>;

interface Props {
  navigation: ResultsScreenNavigationProp;
  route: ResultsScreenRouteProp;
}

const ResultsScreen: React.FC<Props> = ({ navigation, route }) => {
  const { decisionId } = route.params;
  const { currentDecision, setCurrentDecision } = useDecisionStore();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [finalizing, setFinalizing] = useState(false);

  useEffect(() => {
    loadDecision();
    const unsubscribe = subscribeToDecision(decisionId, (decision) => {
      setCurrentDecision(decision);
      checkAndFinalize(decision);
    });

    return () => unsubscribe();
  }, [decisionId]);

  const loadDecision = async () => {
    const decision = await getDecision(decisionId);
    if (decision) {
      setCurrentDecision(decision);
      await checkAndFinalize(decision);
    }
    setLoading(false);
  };

  const checkAndFinalize = async (decision: any) => {
    // Auto-finalize if deadline passed and not yet finalized
    if (
      decision.status === 'active' &&
      new Date(decision.deadline.toDate ? decision.deadline.toDate() : decision.deadline) < new Date()
    ) {
      setFinalizing(true);
      await finalizeDecision(decisionId);
      setFinalizing(false);
    }
  };

  const shareResults = async () => {
    if (!currentDecision) return;

    const winningOption = currentDecision.options.find(
      (opt) => opt.id === currentDecision.aiDecision
    );

    try {
      await Share.share({
        message: `🎯 Consensus AI - Karar Sonucu\n\n"${currentDecision.title}"\n\n✅ Karar: ${winningOption?.title}\n\n${currentDecision.participants.length} kişi katıldı!`,
      });
    } catch (error) {
      console.error(error);
    }
  };

  if (loading || finalizing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>
          {finalizing ? 'Karar analiz ediliyor...' : 'Yükleniyor...'}
        </Text>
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

  const isActive = currentDecision.status === 'active';
  const winningOption = currentDecision.options.find(
    (opt) => opt.id === currentDecision.aiDecision
  );
  const totalVotes = currentDecision.options.reduce((sum, opt) => sum + opt.votes, 0);
  const maxVotes = Math.max(...currentDecision.options.map((opt) => opt.votes));

  // Sort options by votes
  const sortedOptions = [...currentDecision.options].sort((a, b) => b.votes - a.votes);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{currentDecision.title}</Text>
        {currentDecision.description && (
          <Text style={styles.description}>{currentDecision.description}</Text>
        )}
        <View style={styles.infoRow}>
          <Text style={styles.infoText}>
            👥 {currentDecision.participants.length} katılımcı
          </Text>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor:
                  currentDecision.status === 'completed' ? '#10b981' : '#f59e0b',
              },
            ]}
          >
            <Text style={styles.statusText}>
              {currentDecision.status === 'completed' ? 'Tamamlandı' : 'Devam Ediyor'}
            </Text>
          </View>
        </View>
      </View>

      {!isActive && winningOption && (
        <View style={styles.winnerCard}>
          <Text style={styles.winnerTitle}>🏆 Karar</Text>
          <Text style={styles.winnerOption}>{winningOption.title}</Text>
          {currentDecision.aiReasoning && (
            <Text style={styles.reasoning}>{currentDecision.aiReasoning}</Text>
          )}
          <TouchableOpacity style={styles.shareButton} onPress={shareResults}>
            <Text style={styles.shareButtonText}>📤 Sonucu Paylaş</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.resultsContainer}>
        <Text style={styles.sectionTitle}>Detaylı Sonuçlar</Text>

        {sortedOptions.map((option, index) => {
          const percentage = totalVotes > 0 ? (option.votes / totalVotes) * 100 : 0;
          const isWinner = option.id === currentDecision.aiDecision;

          return (
            <View
              key={option.id}
              style={[styles.optionCard, isWinner && styles.winnerOptionCard]}
            >
              <View style={styles.optionHeader}>
                <Text style={styles.optionRank}>#{index + 1}</Text>
                <Text style={styles.optionTitle}>{option.title}</Text>
                {isWinner && <Text style={styles.crownIcon}>👑</Text>}
              </View>

              <View style={styles.progressBarContainer}>
                <View
                  style={[
                    styles.progressBar,
                    {
                      width: `${percentage}%`,
                      backgroundColor: isWinner ? '#10b981' : '#6366f1',
                    },
                  ]}
                />
              </View>

              <View style={styles.optionStats}>
                <Text style={styles.optionVotes}>{option.votes} puan</Text>
                <Text style={styles.optionPercentage}>{percentage.toFixed(1)}%</Text>
                <Text style={styles.optionVoters}>
                  {option.voters.length} kişi oy verdi
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      {isActive && (
        <View style={styles.waitingCard}>
          <Text style={styles.waitingText}>⏳ Karar süresi dolmadı</Text>
          <Text style={styles.waitingSubtext}>
            Süre dolunca sonuçlar otomatik olarak açıklanacak
          </Text>
        </View>
      )}
    </ScrollView>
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
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#6b7280',
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoText: {
    fontSize: 14,
    color: '#6b7280',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  winnerCard: {
    backgroundColor: '#6366f1',
    margin: 20,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  winnerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  winnerOption: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
  },
  reasoning: {
    fontSize: 14,
    color: '#e0e7ff',
    textAlign: 'center',
    marginBottom: 20,
  },
  shareButton: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  shareButtonText: {
    color: '#6366f1',
    fontSize: 16,
    fontWeight: 'bold',
  },
  resultsContainer: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 16,
  },
  optionCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  winnerOptionCard: {
    borderColor: '#10b981',
    backgroundColor: '#f0fdf4',
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  optionRank: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#6b7280',
    marginRight: 10,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
  },
  crownIcon: {
    fontSize: 20,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  optionStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  optionVotes: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  optionPercentage: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6366f1',
  },
  optionVoters: {
    fontSize: 12,
    color: '#6b7280',
  },
  waitingCard: {
    backgroundColor: '#fef3c7',
    margin: 20,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  waitingText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#92400e',
    marginBottom: 8,
  },
  waitingSubtext: {
    fontSize: 14,
    color: '#78350f',
    textAlign: 'center',
  },
});

export default ResultsScreen;
