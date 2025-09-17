import React, { useState } from 'react';
import { View, FlatList, StyleSheet, Text, Alert } from 'react-native';
import NoteCard from '../components/NoteCard';
import HeaderBar from '../components/HeaderBar';
import {
  useNavigation,
  useTheme,
  useIsFocused,
} from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList, Note } from '../App';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = 'http://10.0.2.2:5000';

type FavNavProp = StackNavigationProp<RootStackParamList, 'FavoritesMain'>;

export default function FavoritesScreen() {
  const navigation = useNavigation<FavNavProp>();
  const { colors } = useTheme();
  const [favorites, setFavorites] = useState<Note[]>([]);
  const isFocused = useIsFocused();

  React.useEffect(() => {
    const loadFavorites = async () => {
      try {
        const storedNotes = await AsyncStorage.getItem('notes');
        let notes: Note[] = storedNotes ? JSON.parse(storedNotes) : [];

        const favs = notes.filter(n => n.isFavorite);
        setFavorites(favs);
      } catch (e) {
        console.log('Error loading favorites:', e);
        setFavorites([]);
      }
    };

    loadFavorites();
  }, [isFocused]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <HeaderBar
        title="Favorites"
        icon="star"
        rightIcon="plus"
        onRightPress={() => navigation.navigate('AddNote')}
      />
      {favorites.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={[styles.emptyText, { color: colors.text }]}>
            No favorites yet
          </Text>
        </View>
      ) : (
        <FlatList
          data={favorites}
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
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    opacity: 0.6,
  },
});
