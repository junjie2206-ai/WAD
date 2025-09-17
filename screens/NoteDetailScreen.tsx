import React, { useState, useEffect } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Text,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import HeaderBar from '../components/HeaderBar';
import { useTheme } from '@react-navigation/native';
// @ts-ignore
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Note } from '../App';
import { useIsFocused } from '@react-navigation/native';

export default function NoteDetailScreen({ route, navigation }: any) {
  const { colors } = useTheme();
  const { id } = route.params;
  const isFocused = useIsFocused();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);

  const API_URL = 'http://10.0.2.2:5000';

  // Load all notes
  React.useEffect(() => {
    const loadNotes = async () => {
      try {
        const res = await fetch(`${API_URL}/notes`);
        if (!res.ok) throw new Error('Flask not available');

        const serverNotes = await res.json();
        setNotes(serverNotes);

        await AsyncStorage.setItem('notes', JSON.stringify(serverNotes));
      } catch (err) {
        console.log('Flask offline, loading from AsyncStorage:', err);
        const storedNotes = await AsyncStorage.getItem('notes');
        setNotes(storedNotes ? JSON.parse(storedNotes) : []);
      }
    };

    loadNotes();
  }, [isFocused]);

  useEffect(() => {
    const loadNote = async () => {
      const storedNotes = await AsyncStorage.getItem('notes');
      if (storedNotes) {
        const notes: Note[] = JSON.parse(storedNotes);
        const localNote = notes.find(n => n.id === id);
        if (localNote) {
          setTitle(localNote.title);
          setContent(localNote.content);
          setIsFavorite(localNote.isFavorite ?? false);
        }
      }

      try {
        const res = await fetch(`${API_URL}/notes/${id}`);
        if (!res.ok) throw new Error('Flask not available');

        const note = await res.json();
        setTitle(note.title);
        setContent(note.content);
        setIsFavorite(note.isFavorite ?? false);

        //local storage
        if (storedNotes) {
          const notes: Note[] = JSON.parse(storedNotes);
          const idx = notes.findIndex(n => n.id === id);
          if (idx !== -1) {
            notes[idx] = note;
            await AsyncStorage.setItem('notes', JSON.stringify(notes));
          }
        }
      } catch (err) {
        console.log('Flask offline ', err);
      }
    };

    loadNote();
  }, [id]);

  const handleSave = async () => {
    const storedNotes = await AsyncStorage.getItem('notes');
    if (storedNotes) {
      const notes: Note[] = JSON.parse(storedNotes);
      const idx = notes.findIndex(n => n.id === id);
      if (idx !== -1) {
        notes[idx] = {
          ...notes[idx],
          title,
          content,
          isFavorite,
          updatedAt: new Date().toISOString(),
        };
        await AsyncStorage.setItem('notes', JSON.stringify(notes));
      }
      navigation.goBack();
    }

    //syncing with Flask
    try {
      const res = await fetch(`${API_URL}/notes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content, isFavorite }),
      });
      if (!res.ok) throw new Error('Flask not available');
    } catch (e) {
      console.log('Could not sync with Flask:', e);
    }
  };

  const handleDelete = async () => {
    try {
      // delete locally
      const storedNotes = await AsyncStorage.getItem('notes');
      if (storedNotes) {
        const notes: Note[] = JSON.parse(storedNotes);

        const filtered = notes.filter(n => String(n.id) !== String(id));

        await AsyncStorage.setItem('notes', JSON.stringify(filtered));
      }
      navigation.goBack();

      // syncing with Flask in background
      try {
        const res = await fetch(`${API_URL}/notes/${id}`, {
          method: 'DELETE',
        });

        if (!res.ok) {
          throw new Error('Flask delete failed');
        }

        console.log('Synced deletion with Flask');
      } catch (serverErr) {
        console.log('Could not sync deletion with Flask:', serverErr);
      }
    } catch (e) {
      console.log('Local delete failed:', e);
      Alert.alert('Error', 'Failed to delete note locally.');
    }
  };

  const toggleFavorite = async () => {
    const newFav = !isFavorite;
    setIsFavorite(newFav);

    try {
      const storedNotes = await AsyncStorage.getItem('notes');
      let notes: Note[] = storedNotes ? JSON.parse(storedNotes) : [];

      const idx = notes.findIndex(n => String(n.id) === String(id));
      if (idx !== -1) {
        notes[idx] = {
          ...notes[idx],
          isFavorite: newFav,
          updatedAt: new Date().toISOString(),
        };

        await AsyncStorage.setItem('notes', JSON.stringify(notes));
      }

      const favorites = notes.filter(n => n.isFavorite);
      await AsyncStorage.setItem('favorites', JSON.stringify(favorites));

      console.log('Favorite updated locally');
    } catch (err) {
      console.log('Error toggling favorite:', err);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <HeaderBar
        title="Note Detail"
        icon="note-text"
        rightIcon="check"
        onRightPress={handleSave}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.formContainer}
      >
        <ScrollView>
          <TextInput
            style={[
              styles.title,
              { color: colors.text, borderBottomColor: colors.border },
            ]}
            value={title}
            onChangeText={setTitle}
            placeholder="Note Title"
            placeholderTextColor={colors.text + '80'}
          />
          <TextInput
            style={[styles.content, { color: colors.text }]}
            multiline
            value={content}
            onChangeText={setContent}
            placeholder="Write your note..."
            placeholderTextColor={colors.text + '80'}
            textAlignVertical="top"
          />
        </ScrollView>

        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.card }]}
            onPress={toggleFavorite}
          >
            <MaterialCommunityIcons
              name={isFavorite ? 'star' : 'star-outline'}
              size={24}
              color={isFavorite ? colors.primary : colors.text}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: colors.primary }]}
            onPress={handleSave}
          >
            <Text style={styles.saveButtonText}>Save Changes</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.deleteButton, { backgroundColor: '#ff3b30' }]}
            onPress={handleDelete}
          >
            <Text style={styles.deleteButtonText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  formContainer: { flex: 1, padding: 16 },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    borderBottomWidth: 1,
    marginBottom: 16,
    paddingVertical: 8,
  },
  content: {
    fontSize: 16,
    minHeight: 200,
    textAlignVertical: 'top',
    lineHeight: 24,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
  },
  actionButton: {
    padding: 12,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    width: 50,
    height: 50,
  },
  saveButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    marginLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButtonText: { color: 'white', fontWeight: '600' },
  deleteButtonText: { color: 'white', fontWeight: '600' },
});
function setNotes(arg0: any) {
  throw new Error('Function not implemented.');
}
