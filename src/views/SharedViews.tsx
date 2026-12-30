import React, { useEffect, useRef, useState } from 'react';
import ListDetailView from './ListDetailView';
import type { ParsedFile } from '../utils/contentLoader';
import { loadResources } from '../utils/contentLoader';
import Typography from '@mui/material/Typography';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import Checkbox from '@mui/material/Checkbox';
import ListItemText from '@mui/material/ListItemText';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import { auth } from '../firebase';
import firestoreApi from '../services/firestoreService';
import DetailChecklist from './DetailChecklist';
import {
  checkedToSelectionBytes,
  countSelectionBits,
  selectionBytesToChecked,
  toSelectionUint8Array,
} from '../utils/selectionBytes';
// Card-scoped loaders handled by ListDetailView; keep FullScreenLoader for global use in App

function toListItems(files: ParsedFile[]) {
  return files.map((f) => ({ id: f.id, title: f.title }));
}

function updateResourceRoute(kind: 'games' | 'series', id: string) {
  const path = `/${kind}/${encodeURIComponent(id)}`;
  if (window.location.pathname !== path) {
    window.history.pushState({}, '', path);
  }
}

function GameDetailView({ file, uid, gameId, onLoadingChange, parentLoading }: { file: ParsedFile; uid: string; gameId: string; onLoadingChange?: (l: boolean) => void; parentLoading?: boolean }) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  // Restore checked state from Firestore on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (!uid || !gameId) {
          if (mounted) {
            setLoading(false);
            onLoadingChange?.(false);
          }
          return;
        }
        onLoadingChange?.(true);
        const data = await firestoreApi.getGame(uid, gameId);
        if (!mounted) return;
        
        if (!data) {
          // No data found - show unchecked list
          setChecked({});
          setLoading(false);
          onLoadingChange?.(false);
          return;
        }

        const storedBytes = toSelectionUint8Array(data.selection);
        const next = storedBytes ? selectionBytesToChecked(storedBytes, file) : {};
        setChecked(next);
      } catch (err) {
        console.error('Failed to load game state', err);
        if (mounted) setChecked({});
      } finally {
        if (mounted) {
          setLoading(false);
          onLoadingChange?.(false);
        }
      }
    })();
    return () => { mounted = false };
  }, [uid, gameId, file.sections, onLoadingChange]);

  const toggle = async (key: string) => {
    const wasChecked = !!checked[key];
    const nextChecked = { ...checked, [key]: !wasChecked };
    setChecked(nextChecked);

    // Update Firestore
    try {
      const selection = checkedToSelectionBytes(nextChecked, file);
      if (countSelectionBits(selection) === 0) {
        await firestoreApi.deleteGame(uid, gameId);
      } else {
        await firestoreApi.setGame(uid, gameId, selection);
      }
    } catch (err) {
      console.error('Failed to update Firestore', err);
    }
  };

  // don't unmount detail while loading; parent will show a card-level loader

  return <DetailChecklist file={file} checked={checked} onToggle={toggle} loading={loading || !!parentLoading} />;
}

function SeriesDetailView({ file, uid, seriesId, onLoadingChange, parentLoading }: { file: ParsedFile; uid: string; seriesId: string; onLoadingChange?: (l: boolean) => void; parentLoading?: boolean }) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  // Restore checked state from Firestore on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (!uid || !seriesId) {
          if (mounted) {
            setLoading(false);
            onLoadingChange?.(false);
          }
          return;
        }
        onLoadingChange?.(true);
        const data = await firestoreApi.getSeries(uid, seriesId);
        if (!mounted) return;
        
        if (!data) {
          // No data found - show unchecked list
          setChecked({});
          setLoading(false);
          onLoadingChange?.(false);
          return;
        }

        const storedBytes = toSelectionUint8Array(data.selection);
        const next = storedBytes ? selectionBytesToChecked(storedBytes, file) : {};
        setChecked(next);
      } catch (err) {
        console.error('Failed to load series state', err);
        if (mounted) setChecked({});
      } finally {
        if (mounted) {
          setLoading(false);
          onLoadingChange?.(false);
        }
      }
    })();
    return () => { mounted = false };
  }, [uid, seriesId, file.sections, onLoadingChange]);

  const toggle = async (key: string) => {
    const wasChecked = !!checked[key];
    const nextChecked = { ...checked, [key]: !wasChecked };
    setChecked(nextChecked);

    // Update Firestore
    try {
      const selection = checkedToSelectionBytes(nextChecked, file);
      if (countSelectionBits(selection) === 0) {
        await firestoreApi.deleteSeries(uid, seriesId);
      } else {
        await firestoreApi.setSeries(uid, seriesId, selection);
      }
    } catch (err) {
      console.error('Failed to update Firestore', err);
    }
  };

  // don't unmount detail while loading; parent will show a card-level loader

  return <DetailChecklist file={file} checked={checked} onToggle={toggle} loading={loading || !!parentLoading} />;
}

export function GamesView({ initialSelectedIdOverride, clearInitialSelection }: { initialSelectedIdOverride?: string; clearInitialSelection?: () => void }) {
  const [files, setFiles] = useState<ParsedFile[]>([]);
  const [currentGameId, setCurrentGameId] = useState<string | null>(initialSelectedIdOverride ?? null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [listAnimating, setListAnimating] = useState<boolean>(false);
  const uid = auth?.currentUser?.uid ?? '';
  const routeOverrideRef = useRef(initialSelectedIdOverride);
  const routeSelectionAppliedRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [f, current] = await Promise.all([
          loadResources('games'),
          initialSelectedIdOverride
            ? Promise.resolve(null)
            : uid ? firestoreApi.getCurrent(uid) : Promise.resolve(null),
        ]);
        if (!mounted) return;
        setFiles(f);
        setCurrentGameId(initialSelectedIdOverride ?? current?.currentGame ?? null);
      } catch (err) {
        console.error('Failed to load games', err);
        if (mounted) setFiles([]);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false };
  }, [uid]);

  // Sort: current game first, then others ascending by title
  const sortedFiles = [...files].sort((a, b) => {
    if (a.id === currentGameId) return -1;
    if (b.id === currentGameId) return 1;
    return a.title.localeCompare(b.title);
  });
  const items = toListItems(sortedFiles);

  const handleSelect = async (gameId: string) => {
    if (!uid) return;
    try {
      // animate list while reordering
      setListAnimating(true);
      await firestoreApi.setCurrentGame(uid, gameId);
      setCurrentGameId(gameId);
      updateResourceRoute('games', gameId);
      // keep animation briefly for the transition
      setTimeout(() => setListAnimating(false), 360);
    } catch (err) {
      console.error('Failed to set current game', err);
      setListAnimating(false);
    }
  };

  // If a navigation requested a specific game to be selected, apply it once the files/current are loaded
  React.useEffect(() => {
    if (routeOverrideRef.current !== initialSelectedIdOverride) {
      routeOverrideRef.current = initialSelectedIdOverride;
      routeSelectionAppliedRef.current = false;
    }
    if (initialSelectedIdOverride && files.length && !routeSelectionAppliedRef.current) {
      routeSelectionAppliedRef.current = true;
      handleSelect(initialSelectedIdOverride).then(() => clearInitialSelection?.());
    }
  }, [initialSelectedIdOverride, files]);

  // don't unmount detail while loading; parent will show a card-level loader

  return (
    <ListDetailView
      title={"Games"}
      items={items}
      initialSelectedId={currentGameId ?? undefined}
      onSelect={handleSelect}
      detailLoading={loading || detailLoading}
      menuLoading={loading}
      listAnimating={listAnimating}
      renderDetail={(it) => {
        const file = files.find((f) => f.id === it.id);
        return file && uid ? <GameDetailView key={it.id} file={file} uid={uid} gameId={it.id} onLoadingChange={setDetailLoading} parentLoading={loading || detailLoading} /> : <Typography color="text.secondary">No details available.</Typography>;
      }}
    />
  );
}

export function SeriesView({ initialSelectedIdOverride, clearInitialSelection }: { initialSelectedIdOverride?: string; clearInitialSelection?: () => void }) {
  const [files, setFiles] = useState<ParsedFile[]>([]);
  const [currentSeriesId, setCurrentSeriesId] = useState<string | null>(initialSelectedIdOverride ?? null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [listAnimating, setListAnimating] = useState<boolean>(false);
  const uid = auth?.currentUser?.uid ?? '';
  const routeOverrideRef = useRef(initialSelectedIdOverride);
  const routeSelectionAppliedRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [f, current] = await Promise.all([
          loadResources('series'),
          initialSelectedIdOverride
            ? Promise.resolve(null)
            : uid ? firestoreApi.getCurrent(uid) : Promise.resolve(null),
        ]);
        if (!mounted) return;
        setFiles(f);
        setCurrentSeriesId(initialSelectedIdOverride ?? current?.currentSeries ?? null);
      } catch (err) {
        console.error('Failed to load series', err);
        if (mounted) setFiles([]);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false };
  }, [uid]);

  // Sort: current series first, then others ascending by title
  const sortedFiles = [...files].sort((a, b) => {
    if (a.id === currentSeriesId) return -1;
    if (b.id === currentSeriesId) return 1;
    return a.title.localeCompare(b.title);
  });
  const items = toListItems(sortedFiles);

  const handleSelect = async (seriesId: string) => {
    if (!uid) return;
    try {
      setListAnimating(true);
      await firestoreApi.setCurrentSeries(uid, seriesId);
      setCurrentSeriesId(seriesId);
      updateResourceRoute('series', seriesId);
      setTimeout(() => setListAnimating(false), 360);
    } catch (err) {
      console.error('Failed to set current series', err);
      setListAnimating(false);
    }
  };

  React.useEffect(() => {
    if (routeOverrideRef.current !== initialSelectedIdOverride) {
      routeOverrideRef.current = initialSelectedIdOverride;
      routeSelectionAppliedRef.current = false;
    }
    if (initialSelectedIdOverride && files.length && !routeSelectionAppliedRef.current) {
      routeSelectionAppliedRef.current = true;
      handleSelect(initialSelectedIdOverride).then(() => clearInitialSelection?.());
    }
  }, [initialSelectedIdOverride, files]);

  // don't unmount detail while loading; parent will show a card-level loader

  return (
    <ListDetailView
      title={"Series"}
      items={items}
      initialSelectedId={currentSeriesId ?? undefined}
      onSelect={handleSelect}
      detailLoading={loading || detailLoading}
      menuLoading={loading}
      listAnimating={listAnimating}
      renderDetail={(it) => {
        const file = files.find((f) => f.id === it.id);
        return file && uid ? <SeriesDetailView key={it.id} file={file} uid={uid} seriesId={it.id} onLoadingChange={setDetailLoading} parentLoading={loading || detailLoading} /> : <Typography color="text.secondary">No details available.</Typography>;
      }}
    />
  );
}
