import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Platform,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { BRAND, BRAND_TEXT, FONT } from '../../theme';
import ProductCard from '../../components/domain/ProductCard';
import { ProductCardSkeleton } from '../../components/common/Skeletons';
import { useSearchProducts } from '../../queries/useProductQueries';
import { EmptyState, FadeInRow } from '../../components/common';
import { useDebounce } from '../../hooks/useDebounce';
import { readJson, removeKey, writeJson } from '../../utils/storage';

const SEARCH_HISTORY_KEY = 'SEARCH_HISTORY';
const HISTORY_LIMIT = 8;

const Search = () => {
  const navigation = useNavigation<any>();

  const [searchText, setSearchText] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  // committed term; TanStack caches it by key, so repeat searches are
  // instant and typing never fires a request per character
  const [term, setTerm] = useState('');

  const { data, isFetching, isError, refetch } = useSearchProducts(term);
  const results = data ?? [];
  const searched = term.length > 0;
  const loading = isFetching;

  // wait 350 ms after typing before it becomes a search
  const debouncedText = useDebounce(searchText, 350);
  useEffect(() => {
    setTerm(debouncedText.trim());
  }, [debouncedText]);

  const historyRef = useRef<string[]>([]);

  const loadHistory = useCallback(async () => {
    const parsed = await readJson<string[]>(SEARCH_HISTORY_KEY);
    const list = Array.isArray(parsed) ? parsed : [];
    historyRef.current = list;
    setHistory(list);
  }, []);

  // mirror state into a ref so a quick second search never reads a stale list
  const saveHistory = useCallback((value: string) => {
    const next = [value, ...historyRef.current.filter(h => h !== value)].slice(
      0,
      HISTORY_LIMIT,
    );
    historyRef.current = next;
    setHistory(next);
    writeJson(SEARCH_HISTORY_KEY, next);
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleSubmit = () => {
    Keyboard.dismiss();
    const next = searchText.trim();
    if (!next) {
      setTerm('');
      return;
    }
    saveHistory(next);
    setTerm(next);
  };

  const handleHistoryPress = (value: string) => {
    setSearchText(value);
    saveHistory(value);
    setTerm(value);
  };

  const handleClearAll = () => {
    historyRef.current = [];
    setHistory([]);
    removeKey(SEARCH_HISTORY_KEY);
  };

  // rows fade in once, one after the other; the set resets for a new search
  const fadeSeen = useRef<Set<number>>(new Set());
  const listGen = useRef(term);
  if (listGen.current !== term) {
    listGen.current = term;
    fadeSeen.current = new Set();
  }

  // rows are memoized, so a new result set doesn't rebuild every row
  const renderItem = useCallback(
    ({ item, index }: { item: any; index: number }) => (
      <FadeInRow index={index} seen={fadeSeen}>
        <ProductCard
          id={item.id}
          name={item.name}
          banner_url={item.banner_url}
          rating={item.rating}
          amount={item.amount}
        />
      </FadeInRow>
    ),
    [],
  );

  const showHistory = history.length > 0 && !searched;

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.leftIcon}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 6 }}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={26} color={BRAND.ink} />
          </TouchableOpacity>

          <View style={styles.inputWrap}>
            <Ionicons name="search-outline" size={17} color={BRAND.muted} />
            <TextInput
              placeholder="Search products"
              placeholderTextColor={BRAND.muted}
              style={styles.searchInput}
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={handleSubmit}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
            />
            {searchText.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchText('')}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
              >
                <Ionicons name="close-circle" size={18} color={BRAND.muted} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {showHistory && (
          <View style={styles.historyBlock}>
            <View style={styles.historyHeaderRow}>
              <Text style={styles.historyTitle}>Recent searches</Text>
              <TouchableOpacity
                onPress={handleClearAll}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Clear search history"
              >
                <Text style={styles.clearAllText}>Clear all</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={history}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyExtractor={item => item}
              contentContainerStyle={styles.historyList}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.historyItem}
                  onPress={() => handleHistoryPress(item)}
                  hitSlop={{ top: 6, bottom: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel={`Search ${item}`}
                >
                  <Ionicons name="time-outline" size={13} color={BRAND.muted} />
                  <Text style={styles.historyText} numberOfLines={1}>
                    {item}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        )}

        {loading && results.length === 0 ? (
          <View style={styles.skeletonList}>
            {[1, 2].map(key => (
              <ProductCardSkeleton key={key} compact />
            ))}
          </View>
        ) : isError && searched && results.length === 0 ? (
          <EmptyState
            icon="cloud-offline-outline"
            title="Search failed"
            hint="Check your connection and try again."
            actionLabel="Try again"
            onAction={() => refetch()}
            style={styles.empty}
          />
        ) : (
          <FlatList
            data={results}
            keyExtractor={(item, index) => `${item.id}-${index}`}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.results}
            initialNumToRender={6}
            maxToRenderPerBatch={6}
            windowSize={7}
            updateCellsBatchingPeriod={50}
            renderItem={renderItem}
            ListHeaderComponent={
              results.length > 0 ? (
                <Text style={styles.resultsCount}>
                  {loading
                    ? 'Searching…'
                    : `${results.length} result${
                        results.length === 1 ? '' : 's'
                      }`}
                </Text>
              ) : null
            }
            ListEmptyComponent={
              !searched ? (
                <EmptyState
                  icon="search-outline"
                  title="Search the store"
                  hint="Type a product name, brand or type."
                  style={styles.empty}
                />
              ) : (
                <EmptyState
                  icon="bag-handle-outline"
                  title="No products found"
                  hint="Try another word or check the spelling."
                  style={styles.empty}
                />
              )
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BRAND.background },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 6 : 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 12,
    marginBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.border,
  },
  leftIcon: { marginRight: 8, paddingVertical: 2 },
  inputWrap: {
    flex: 1,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: BRAND.border,
    backgroundColor: BRAND.surface,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    paddingVertical: 0,
    fontFamily: FONT, fontSize: BRAND_TEXT.base,
    color: BRAND.ink,
  },
  historyBlock: { marginBottom: 16 },
  historyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  historyTitle: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: BRAND.muted,
  },
  clearAllText: { fontFamily: FONT, fontSize: BRAND_TEXT.xs, color: BRAND.ink },
  historyList: { paddingRight: 12 },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BRAND.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    marginRight: 8,
    maxWidth: 180,
  },
  historyText: {
    marginLeft: 6,
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    color: BRAND.inkSoft,
  },
  skeletonList: { paddingTop: 4 },
  results: { paddingTop: 4, paddingBottom: 120 },
  resultsCount: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: BRAND.muted,
    marginBottom: 8,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 56,
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: BRAND.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily: FONT, fontSize: BRAND_TEXT.lg,
    color: BRAND.ink,
    marginBottom: 4,
  },
  emptyHint: {
    fontFamily: FONT, fontSize: BRAND_TEXT.body,
    color: BRAND.muted,
    textAlign: 'center',
  },
});

export default Search;
