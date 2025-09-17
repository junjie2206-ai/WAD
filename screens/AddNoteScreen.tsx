import React, { useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Text,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import HeaderBar from '../components/HeaderBar';
import { useTheme } from '@react-navigation/native';
// @ts-ignore
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = 'http://10.0.2.2:5000';

export default function AddNoteScreen({ navigation }: any) {
  const { colors } = useTheme();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const API_URL = 'http://10.0.2.2:5000';

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Validation', 'Title and content cannot be empty.');
      return;
    }

    const newNote = {
      id: Date.now().toString(),
      title,
      content,
      isFavorite: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      // save to AsyncStorage
      const existingNotes = await AsyncStorage.getItem('notes');
      const notes = existingNotes ? JSON.parse(existingNotes) : [];
      notes.push(newNote);
      await AsyncStorage.setItem('notes', JSON.stringify(notes));
      //send to Flask API
      try {
        const res = await fetch(`${API_URL}/notes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newNote),
        });

        if (!res.ok) throw new Error('Failed to sync with server');
      } catch (serverError) {
        console.log('Could not sync with Flask, saved locally:', serverError);
      }

      navigation.goBack();
    } catch (e) {
      console.log('Error saving note:', e);
      Alert.alert('Error', 'Failed to save note locally.');
    }
  };

  const isFormValid = title.trim().length > 0 && content.trim().length > 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <HeaderBar
        title="Add Note"
        icon="note-plus-outline"
        rightIcon="check"
        onRightPress={isFormValid ? handleSave : undefined}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.formContainer}
      >
        <TextInput
          placeholder="Note Title"
          placeholderTextColor={colors.text + '80'}
          style={[
            styles.input,
            {
              backgroundColor: colors.card,
              color: colors.text,
              borderColor: colors.border,
            },
          ]}
          value={title}
          onChangeText={setTitle}
          autoFocus
        />
        <TextInput
          placeholder="Note Content"
          placeholderTextColor={colors.text + '80'}
          style={[
            styles.input,
            styles.content,
            {
              backgroundColor: colors.card,
              color: colors.text,
              borderColor: colors.border,
            },
          ]}
          multiline
          textAlignVertical="top"
          value={content}
          onChangeText={setContent}
        />

        <TouchableOpacity
          style={[
            styles.saveButton,
            {
              backgroundColor: isFormValid ? colors.primary : colors.border,
              opacity: isFormValid ? 1 : 0.5,
            },
          ]}
          onPress={handleSave}
          disabled={!isFormValid}
        >
          <Text style={styles.saveButtonText}>Save Note</Text>
          <MaterialCommunityIcons name="check" size={20} color="white" />
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  formContainer: {
    flex: 1,
    padding: 16,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  content: {
    minHeight: 120,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
  },
  saveButtonText: {
    color: 'white',
    fontWeight: 'bold',
    marginRight: 8,
  },
});
