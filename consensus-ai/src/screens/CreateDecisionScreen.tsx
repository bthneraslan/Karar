import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Share,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useAuthStore } from '../store/authStore';
import { createDecision } from '../services/decisionService';

type CreateDecisionScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'CreateDecision'
>;

interface Props {
  navigation: CreateDecisionScreenNavigationProp;
}

const CreateDecisionScreen: React.FC<Props> = ({ navigation }) => {
  const { user } = useAuthStore();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [deadlineHours, setDeadlineHours] = useState('1');
  const [loading, setLoading] = useState(false);

  const addOption = () => {
    if (options.length < 10) {
      setOptions([...options, '']);
    } else {
      Alert.alert('Limit', 'Maksimum 10 seçenek ekleyebilirsiniz');
    }
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    } else {
      Alert.alert('Uyarı', 'En az 2 seçenek gereklidir');
    }
  };

  const updateOption = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const handleCreate = async () => {
    if (!title.trim()) {
      Alert.alert('Hata', 'Lütfen bir başlık girin');
      return;
    }

    const validOptions = options.filter((opt) => opt.trim() !== '');
    if (validOptions.length < 2) {
      Alert.alert('Hata', 'En az 2 seçenek girmelisiniz');
      return;
    }

    if (!user) return;

    setLoading(true);
    try {
      const decision = await createDecision(
        user.id,
        user.displayName,
        title.trim(),
        description.trim(),
        validOptions.map((opt) => ({ title: opt.trim() })),
        parseInt(deadlineHours) || 1
      );

      Alert.alert(
        'Başarılı! 🎉',
        `Karar oluşturuldu. Davet kodu: ${decision.inviteLink}`,
        [
          {
            text: 'Paylaş',
            onPress: () => shareDecision(decision.inviteLink),
          },
          {
            text: 'Tamam',
            onPress: () => navigation.navigate('Vote', { decisionId: decision.id }),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Hata', error.message);
    } finally {
      setLoading(false);
    }
  };

  const shareDecision = async (inviteCode: string) => {
    try {
      await Share.share({
        message: `Consensus AI - Grup Kararı\n\nKarara katılmak için davet kodu: ${inviteCode}\n\nUygulamayı indir ve kodu gir!`,
      });
    } catch (error: any) {
      console.error(error);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.label}>Karar Başlığı *</Text>
        <TextInput
          style={styles.input}
          placeholder="Örn: Nerede yemek yiyelim?"
          value={title}
          onChangeText={setTitle}
          maxLength={100}
        />

        <Text style={styles.label}>Açıklama (Opsiyonel)</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Karar hakkında detaylar..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
          maxLength={500}
        />

        <Text style={styles.label}>Seçenekler *</Text>
        {options.map((option, index) => (
          <View key={index} style={styles.optionContainer}>
            <TextInput
              style={[styles.input, styles.optionInput]}
              placeholder={`Seçenek ${index + 1}`}
              value={option}
              onChangeText={(text) => updateOption(index, text)}
              maxLength={100}
            />
            {options.length > 2 && (
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => removeOption(index)}
              >
                <Text style={styles.removeButtonText}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}

        <TouchableOpacity style={styles.addButton} onPress={addOption}>
          <Text style={styles.addButtonText}>+ Seçenek Ekle</Text>
        </TouchableOpacity>

        <Text style={styles.label}>Karar Süresi (Saat)</Text>
        <TextInput
          style={styles.input}
          placeholder="1"
          value={deadlineHours}
          onChangeText={setDeadlineHours}
          keyboardType="numeric"
          maxLength={2}
        />

        <TouchableOpacity
          style={styles.createButton}
          onPress={handleCreate}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.createButtonText}>Karar Oluştur 🎯</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  optionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  optionInput: {
    flex: 1,
  },
  removeButton: {
    marginLeft: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  addButton: {
    backgroundColor: '#e5e7eb',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 5,
  },
  addButtonText: {
    color: '#1f2937',
    fontSize: 14,
    fontWeight: '600',
  },
  createButton: {
    backgroundColor: '#6366f1',
    padding: 18,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 30,
    marginBottom: 40,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default CreateDecisionScreen;
