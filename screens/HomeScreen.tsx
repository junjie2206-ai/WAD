import React, { useState } from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import NoteCard from '../components/NoteCard';
import HeaderBar from '../components/HeaderBar';
import { useNavigation, useTheme } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList, Note } from '../App';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';

type HomeNavProp = StackNavigationProp<RootStackParamList, 'Home'>;

export default function HomeScreen() {
  const navigation = useNavigation<HomeNavProp>();
  const { colors } = useTheme();
  const [notes, setNotes] = useState<Note[]>([]);
  const isFocused = useIsFocused();
  const API_URL = 'http://10.0.2.2:5000';

  React.useEffect(() => {
    const loadNotes = async () => {
      try {
        // load from AsyncStorage
        const storedNotes = await AsyncStorage.getItem('notes');
        let localNotes: Note[] = storedNotes ? JSON.parse(storedNotes) : [];
        setNotes(localNotes);

        // fetch from Flask in background
        try {
          const res = await fetch(`${API_URL}/notes`);
          if (!res.ok) throw new Error('Flask not available');

          const serverNotes: Note[] = await res.json();

          const mergedNotes: Note[] = [...localNotes];
          for (let sNote of serverNotes) {
            const idx = mergedNotes.findIndex(n => n.id === sNote.id);
            if (idx === -1) {
              mergedNotes.push(sNote);
            } else if (
              new Date(sNote.updatedAt) > new Date(mergedNotes[idx].updatedAt)
            ) {
              mergedNotes[idx] = sNote;
            }
          }

          setNotes(mergedNotes);
          await AsyncStorage.setItem('notes', JSON.stringify(mergedNotes));
          console.log('Merged notes with Flask');
        } catch (serverError) {
          console.log(
            'Flask is not reachable, showing local notes:',
            serverError,
          );
        }
      } catch (e) {
        console.log('Error loading notes:', e);
        setNotes([]);
      }
    };

    loadNotes();
  }, [isFocused]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <HeaderBar
        title="All Notes"
        icon="note-multiple-outline"
        rightIcon="plus"
        onRightPress={() => navigation.navigate('AddNote')}
      />
      <FlatList
        data={notes}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <NoteCard
            note={item}
            onPress={() => navigation.navigate('NoteDetail', { id: item.id })}
          />
        )}
        contentContainerStyle={{ padding: 16 }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
