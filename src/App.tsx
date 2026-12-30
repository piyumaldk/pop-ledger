import React, { useEffect, useState } from "react";
import { useTheme, alpha } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Container from "@mui/material/Container";
import Grid from '@mui/material/Grid';
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import ButtonBase from '@mui/material/ButtonBase';
import Card from '@mui/material/Card';
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Snackbar from "@mui/material/Snackbar";
import FullScreenLoader from './components/FullScreenLoader';
import MenuIconImport from '@mui/icons-material/Menu';
import CloseIconImport from '@mui/icons-material/Close';
import IconButton from '@mui/material/IconButton';
import { MobileMenuProvider, useMobileMenu } from './contexts/MobileMenuContext';
import { signInWithGoogle, auth, signOutUser, db } from "./firebase";
import ReceiptLongIconImport from '@mui/icons-material/ReceiptLong';
import AppsIconImport from '@mui/icons-material/Apps';
import SportsEsportsIconImport from '@mui/icons-material/SportsEsports';
import MovieIconImport from '@mui/icons-material/Movie';
import SpeedDial from '@mui/material/SpeedDial';
import SpeedDialAction from '@mui/material/SpeedDialAction';
import SummarizeIconImport from '@mui/icons-material/Summarize';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import { GamesView, SeriesView } from './views/SharedViews';
import SummaryDialog from './views/SummaryDialog';
import AboutDialog from './views/AboutDialog';
import firestoreApi from './services/firestoreService';
import AccountCircleIconImport from '@mui/icons-material/AccountCircle';
import RefreshIconImport from '@mui/icons-material/Refresh';
import InfoOutlinedIconImport from '@mui/icons-material/InfoOutlined';
import CodeIconImport from '@mui/icons-material/Code';
import DeleteOutlineIconImport from '@mui/icons-material/DeleteOutline';
import LogoutIconImport from '@mui/icons-material/Logout';
import GetAppIconImport from '@mui/icons-material/GetApp';
import PhoneIphoneIconImport from '@mui/icons-material/PhoneIphone';
import AndroidIconImport from '@mui/icons-material/Android';
import LaptopMacIconImport from '@mui/icons-material/LaptopMac';
import DesktopWindowsIconImport from '@mui/icons-material/DesktopWindows';
import ShareIconImport from '@mui/icons-material/Share';
import AddToHomeScreenIconImport from '@mui/icons-material/AddToHomeScreen';
import { onAuthStateChanged, User } from "firebase/auth";
import LogoSVG from './assets/LogoSVG';
import loginImage from './assets/image.png';
import { terminate } from 'firebase/firestore';
import { unwrapIcon } from './utils/iconImport';

const MenuIcon = unwrapIcon(MenuIconImport);
const CloseIcon = unwrapIcon(CloseIconImport);
const ReceiptLongIcon = unwrapIcon(ReceiptLongIconImport);
const AppsIcon = unwrapIcon(AppsIconImport);
const SportsEsportsIcon = unwrapIcon(SportsEsportsIconImport);
const MovieIcon = unwrapIcon(MovieIconImport);
const SummarizeIcon = unwrapIcon(SummarizeIconImport);
const AccountCircleIcon = unwrapIcon(AccountCircleIconImport);
const RefreshIcon = unwrapIcon(RefreshIconImport);
const InfoOutlinedIcon = unwrapIcon(InfoOutlinedIconImport);
const CodeIcon = unwrapIcon(CodeIconImport);
const DeleteOutlineIcon = unwrapIcon(DeleteOutlineIconImport);
const LogoutIcon = unwrapIcon(LogoutIconImport);
const GetAppIcon = unwrapIcon(GetAppIconImport);
const PhoneIphoneIcon = unwrapIcon(PhoneIphoneIconImport);
const AndroidIcon = unwrapIcon(AndroidIconImport);
const LaptopMacIcon = unwrapIcon(LaptopMacIconImport);
const DesktopWindowsIcon = unwrapIcon(DesktopWindowsIconImport);
const ShareIcon = unwrapIcon(ShareIconImport);
const AddToHomeScreenIcon = unwrapIcon(AddToHomeScreenIconImport);

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

function HeaderMenuToggler() {
  const { open, setOpen } = useMobileMenu();
  // we show the hamburger only when menu is closed; hide while open per your spec
  return (
    <IconButton
      edge="start"
      color="inherit"
      aria-label="open menu"
      sx={{ mr: 1, display: { xs: 'inline-flex', md: 'none' } }}
      onClick={() => setOpen(true)}
    >
      <MenuIcon />
    </IconButton>
  );
}

type RouteState = {
  page: 'home' | 'games' | 'series';
  id?: string;
  fromPath: boolean;
};

function readRoute(): RouteState {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const match = path.match(/^\/(games|series)\/([^/]+)$/);
  if (match) {
    try {
      return {
        page: match[1] as 'games' | 'series',
        id: decodeURIComponent(match[2]),
        fromPath: true,
      };
    } catch {
      return { page: match[1] as 'games' | 'series', fromPath: true };
    }
  }
  if (path === '/games' || path === '/series') {
    return { page: path.slice(1) as 'games' | 'series', fromPath: true };
  }
  return { page: 'home', fromPath: false };
}

function routePath(page: 'home' | 'games' | 'series', id?: string) {
  if (page === 'home') return '/';
  return id ? `/${page}/${encodeURIComponent(id)}` : `/${page}`;
}

function writeRoute(page: 'home' | 'games' | 'series', id?: string) {
  const path = routePath(page, id);
  if (window.location.pathname !== path) {
    window.history.pushState({}, '', path);
  }
}

function AccountMenuItem({
  icon,
  children,
  onClick,
  disabled = false,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <MenuItem sx={{ color: 'secondary.main' }} onClick={onClick} disabled={disabled}>
      <Box sx={{ display: 'flex', alignItems: 'center', mr: 1.25 }}>{icon}</Box>
      {children}
    </MenuItem>
  );
}

export default function App() {
  const [initialRoute] = useState<RouteState>(readRoute);
  const [page, setPage] = useState<'home' | 'games' | 'series'>(() => {
    if (initialRoute.fromPath) return initialRoute.page;
    try {
      const v = localStorage.getItem('pop-ledger.view');
      return (v as 'home' | 'games' | 'series') ?? 'games';
    } catch (e) {
      return 'games';
    }
  });
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [errorOpen, setErrorOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [firebaseOk, setFirebaseOk] = useState(true);
  const [fabOpen, setFabOpen] = useState(false);
  const [refreshingApp, setRefreshingApp] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installDialogOpen, setInstallDialogOpen] = useState(false);
  const [standalone, setStandalone] = useState(() =>
    window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
  const [resourceCounts, setResourceCounts] = useState<{games?: number | string, series?: number | string}>({});

  useEffect(() => {
    // If Firebase isn't initialized, onAuthStateChanged may be undefined. Guard against that.
    try {
      // @ts-ignore - auth can be null when Firebase not configured; onAuthStateChanged will throw then
      const unsub = onAuthStateChanged(auth as any, (u) => {
        setUser(u);
        setAuthLoading(false);
      });
      return () => unsub();
    } catch (err) {
      // Firebase not configured
      // eslint-disable-next-line no-console
      console.warn("Firebase not initialized; auth features disabled.", err);
      setFirebaseOk(false);
      setAuthLoading(false);
      return () => {};
    }
  }, []);

  const handleInstallClick = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (choice.outcome === 'accepted') setStandalone(true);
      return;
    }
    setInstallDialogOpen(true);
  };

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstallPrompt(null);
      setStandalone(true);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const handleSignIn = async () => {
    try {
      if (!firebaseOk) throw new Error("Firebase not configured");
      await signInWithGoogle();
    } catch (err) {
      // show a user-friendly error
      // eslint-disable-next-line no-console
      console.error("Sign in failed", err);
      setErrorMessage(String(err));
      setErrorOpen(true);
    }
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const changePage = (p: 'home' | 'games' | 'series', id?: string) => {
    try {
      localStorage.setItem('pop-ledger.view', p);
    } catch (e) {
      // ignore
    }
    setPage(p);
    writeRoute(p, id);
  };

  const [summaryOpen, setSummaryOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [navigateSelection, setNavigateSelection] = useState<{ page: 'games' | 'series'; id?: string } | null>(
    initialRoute.fromPath && initialRoute.id && (initialRoute.page === 'games' || initialRoute.page === 'series')
      ? { page: initialRoute.page, id: initialRoute.id }
      : null
  );

  useEffect(() => {
    const onPopState = () => {
      const route = readRoute();
      if (route.fromPath) {
        setPage(route.page);
        setNavigateSelection(
          route.id && (route.page === 'games' || route.page === 'series')
            ? { page: route.page, id: route.id }
            : null
        );
        return;
      }
      try {
        const saved = localStorage.getItem('pop-ledger.view');
        setPage((saved as 'home' | 'games' | 'series') ?? 'games');
      } catch {
        setPage('games');
      }
      setNavigateSelection(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
  const handleFabOpen = () => setFabOpen(true);

  const handleFabClose = () => setFabOpen(false);
  const openSummary = () => setSummaryOpen(true);
  const closeSummary = () => setSummaryOpen(false);
  const openAbout = () => setAboutOpen(true);
  const closeAbout = () => setAboutOpen(false);

  const handleMenuClose = () => setAnchorEl(null);

  const handleSignOut = async () => {
    try {
      await signOutUser();
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("Sign out failed", err);
    } finally {
      handleMenuClose();
    }
  };

  const handleHeavyRefresh = async () => {
    if (refreshingApp) return;
    setRefreshingApp(true);
    handleMenuClose();

    try {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((registration) => registration.unregister()));
      }
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map((cacheName) => caches.delete(cacheName)));
      }
      if (db) {
        await terminate(db);
      }
      localStorage.clear();
      sessionStorage.clear();
    } catch (err) {
      // A normal reload still gives the browser a chance to fetch the latest app.
      console.warn('Could not fully refresh the app cache.', err);
    } finally {
      window.location.href = `${window.location.pathname}?heavy=${Date.now()}${window.location.hash}`;
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/resources-count.json', { cache: 'no-cache' });
        if (!res.ok) throw new Error('no counts');
        const j = await res.json();
        setResourceCounts({ games: j.games ?? 0, series: j.series ?? 0 });
      } catch (err) {
        setResourceCounts({ games: 'N/A', series: 'N/A' });
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Set a CSS variable for dynamic viewport height to avoid mobile 100vh issues
    const setVh = () => {
      try {
        const vh = window.innerHeight * 0.01;
        document.documentElement.style.setProperty('--vh', `${vh}px`);
      } catch (e) {
        // ignore in non-browser environments
      }
    };
    setVh();

    window.addEventListener('resize', setVh);
    window.addEventListener('orientationchange', setVh);
    // Prefer visualViewport if available for more accurate heights
    if ((window as any).visualViewport) {
      (window as any).visualViewport.addEventListener('resize', setVh);
    }

    return () => {
      window.removeEventListener('resize', setVh);
      window.removeEventListener('orientationchange', setVh);
      if ((window as any).visualViewport) {
        (window as any).visualViewport.removeEventListener('resize', setVh);
      }
    };
  }, []);

  if (refreshingApp) {
    return <FullScreenLoader message="Heavy refresh in progress…" />;
  }

  if (authLoading) {
    return <FullScreenLoader />;
  }

  return (
    <Box sx={{
      height: 'calc(var(--vh, 1vh) * 100)',
      display: 'flex',
      flexDirection: 'column',
      pt: { xs: user ? '64px' : '0px', md: user ? '64px' : '0px' },
      overflow: 'hidden',
      position: 'relative',
      bgcolor: 'background.default',
      backgroundImage: user
        ? 'radial-gradient(circle, rgba(34,211,238,0.07) 1px, transparent 1px)'
        : 'none',
      backgroundSize: '28px 28px',
    }}>
      {user ? (
        <>
          <MobileMenuProvider>
            <AppBar position="fixed" sx={{ top: 0, zIndex: (theme) => theme.zIndex.appBar }}>
            <Toolbar sx={{ minHeight: 64, px: { xs: 1.5, md: 3 }, gap: 1 }}>
              {isMobile && (
                <HeaderMenuToggler />
              )}

              {/* Brand */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mr: { xs: 'auto', md: 2 } }}>
                <ReceiptLongIcon sx={{ color: 'primary.main', fontSize: 22 }} />
                <Typography sx={{
                  fontFamily: "'Pacifico', 'Brush Script MT', cursive",
                  fontSize: { xs: 17, md: 20 },
                  fontWeight: 400,
                  color: 'text.primary',
                  lineHeight: 1,
                  letterSpacing: '0.01em',
                }}>
                  PoPLedger
                </Typography>
              </Box>

              {/* Desktop nav tabs */}
              {!isMobile && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mr: 'auto' }}>
                  <Button
                    onClick={() => { if (summaryOpen) closeSummary(); if (aboutOpen) closeAbout(); changePage('games'); }}
                    startIcon={<SportsEsportsIcon sx={{ fontSize: 17 }} />}
                    sx={{
                      px: 2, py: 0.75, borderRadius: 3, fontSize: 14,
                      color: page === 'games' ? 'primary.main' : 'text.secondary',
                      bgcolor: page === 'games' ? 'rgba(34,211,238,0.12)' : 'transparent',
                      border: '1px solid',
                      borderColor: page === 'games' ? 'primary.main' : 'transparent',
                      fontWeight: page === 'games' ? 600 : 500,
                      '&:hover': {
                        bgcolor: 'rgba(34,211,238,0.1)',
                        borderColor: 'primary.main',
                        color: 'primary.main',
                      },
                    }}
                  >
                    Games
                  </Button>
                  <Button
                    onClick={() => { if (summaryOpen) closeSummary(); if (aboutOpen) closeAbout(); changePage('series'); }}
                    startIcon={<MovieIcon sx={{ fontSize: 17 }} />}
                    sx={{
                      px: 2, py: 0.75, borderRadius: 3, fontSize: 14,
                      color: page === 'series' ? 'primary.main' : 'text.secondary',
                      bgcolor: page === 'series' ? 'rgba(34,211,238,0.12)' : 'transparent',
                      border: '1px solid',
                      borderColor: page === 'series' ? 'primary.main' : 'transparent',
                      fontWeight: page === 'series' ? 600 : 500,
                      '&:hover': {
                        bgcolor: 'rgba(34,211,238,0.1)',
                        borderColor: 'primary.main',
                        color: 'primary.main',
                      },
                    }}
                  >
                    Series
                  </Button>
                </Box>
              )}

              {/* Theme toggle + user */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>

                <ButtonBase
                  onClick={handleMenuOpen}
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 1,
                    px: 1.25,
                    py: 0.75,
                    borderRadius: 2.5,
                    transition: 'background 0.2s ease',
                    '&:hover': { bgcolor: 'rgba(34,211,238,0.1)' },
                  }}
                  aria-label="Open account menu"
                >
                  <Avatar
                    src={user.photoURL ?? undefined}
                    alt={user.displayName ?? "User"}
                    sx={{ width: 32, height: 32, bgcolor: 'primary.main', border: '2px solid', borderColor: 'primary.main' }}
                    imgProps={{ crossOrigin: 'anonymous', referrerPolicy: 'no-referrer' }}
                  >
                    {!user.photoURL && <AccountCircleIcon sx={{ color: 'common.white', fontSize: 20 }} />}
                  </Avatar>
                  <Typography sx={{
                    fontWeight: 600,
                    fontSize: 13,
                    color: 'text.primary',
                    whiteSpace: 'nowrap',
                    display: { xs: 'none', md: 'inline-flex' },
                  }}>
                    {user.displayName ?? user.email}
                  </Typography>
                </ButtonBase>
              </Box>

              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleMenuClose}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
              >
                {isMobile && (
                  <MenuItem sx={{ pointerEvents: 'none', display: 'flex', alignItems: 'center', gap: 1, color: 'secondary.main', opacity: 1, bgcolor: 'transparent', py: 1 }}>
                    <Avatar
                      src={user.photoURL ?? undefined}
                      alt={user.displayName ?? 'User'}
                      sx={{ width: 36, height: 36, bgcolor: user.photoURL ? undefined : 'grey.700', border: '2px solid', borderColor: 'divider' }}
                      imgProps={{ crossOrigin: 'anonymous', referrerPolicy: 'no-referrer' }}
                    />

                    <Typography sx={{ fontWeight: 600, color: 'secondary.main' }}>{user.displayName ?? user.email}</Typography>
                  </MenuItem>
                )}
                {!standalone && (
                  <AccountMenuItem icon={<GetAppIcon fontSize="small" />} onClick={() => { handleMenuClose(); handleInstallClick(); }}>
                    Install app
                  </AccountMenuItem>
                )}
                <AccountMenuItem icon={<InfoOutlinedIcon fontSize="small" />} onClick={() => { setAboutOpen(true); handleMenuClose(); }}>
                  About us
                </AccountMenuItem>
                <AccountMenuItem icon={<CodeIcon fontSize="small" />} onClick={() => { window.open('https://github.com/piyumaldk/pop-ledger', '_blank', 'noopener,noreferrer'); handleMenuClose(); }}>
                  Source code
                </AccountMenuItem>
                <AccountMenuItem icon={<DeleteOutlineIcon fontSize="small" />} onClick={() => { setDeleteOpen(true); handleMenuClose(); }}>
                  Delete my data
                </AccountMenuItem>
                <AccountMenuItem icon={<RefreshIcon fontSize="small" />} onClick={handleHeavyRefresh} disabled={refreshingApp}>
                  Heavy refresh
                </AccountMenuItem>
                <AccountMenuItem icon={<LogoutIcon fontSize="small" />} onClick={handleSignOut}>
                  Log out
                </AccountMenuItem>
              </Menu>
            </Toolbar>
          </AppBar>

          <Container maxWidth={false} sx={{ marginTop: 0, px: 2, display: 'flex', justifyContent: 'center', flex: 1, minHeight: 0 }}>
            <Box sx={{ width: { xs: '100%', md: '90vw' } }}>
              {page === 'games' && (
                <GamesView
                  initialSelectedIdOverride={navigateSelection?.page === 'games' ? navigateSelection.id : undefined}
                  clearInitialSelection={() => setNavigateSelection(null)}
                />
              )}
              {page === 'series' && (
                <SeriesView
                  initialSelectedIdOverride={navigateSelection?.page === 'series' ? navigateSelection.id : undefined}
                  clearInitialSelection={() => setNavigateSelection(null)}
                />
              )}
            </Box>
          </Container>
          {/* Mobile-only SpeedDial to switch between Games/Series */}
          <SpeedDial
            ariaLabel="Switch view"
            sx={{
              position: 'fixed', right: 20, bottom: 20,
              zIndex: theme.zIndex.modal + 50,
              '& .MuiFab-primary': {
                background: 'linear-gradient(135deg, #0891b2 0%, #06b6d4 100%)',
                boxShadow: '0 4px 20px rgba(34,211,238,0.4)',
                '&:hover': {
                  boxShadow: '0 4px 28px rgba(34,211,238,0.6)',
                },
              },
            }}
            icon={<AppsIcon />}
            onOpen={handleFabOpen}
            onClose={handleFabClose}
            open={fabOpen}
            direction="up"
          >
            <SpeedDialAction
              key="games"
              icon={<SportsEsportsIcon />}
              tooltipTitle="Games"
              onClick={() => { if (summaryOpen) closeSummary(); if (aboutOpen) closeAbout(); changePage('games'); handleFabClose(); }}
            />
            <SpeedDialAction
              key="series"
              icon={<MovieIcon />}
              tooltipTitle="Series"
              onClick={() => { if (summaryOpen) closeSummary(); if (aboutOpen) closeAbout(); changePage('series'); handleFabClose(); }}
            />
            <SpeedDialAction
              key="summary"
              icon={<SummarizeIcon />}
              tooltipTitle="Summary"
              onClick={() => { if (aboutOpen) closeAbout(); if (!summaryOpen) openSummary(); else closeSummary(); handleFabClose(); }}
            />
          </SpeedDial>
          <SummaryDialog
            open={summaryOpen}
            onClose={closeSummary}
            onNavigate={(p, id) => {
              if (summaryOpen) closeSummary();
              changePage(p, id);
              if (id) setNavigateSelection({ page: p, id });
            }}
          />

          <AboutDialog
            open={aboutOpen}
            onClose={closeAbout}
            onNavigate={(p) => {
              if (aboutOpen) closeAbout();
              changePage(p);
            }}
            onOpenSummary={() => { if (aboutOpen) closeAbout(); openSummary(); }}
          />

          {/* Delete my data confirmation dialog */}
          <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)} fullWidth maxWidth="xs">
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid', borderColor: 'divider', pb: 2 }}>
              <Typography sx={{ fontWeight: 700, fontSize: '1rem', color: 'error.main' }}>Delete my data</Typography>
            </DialogTitle>
            <DialogContent sx={{ pt: 2.5 }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5, lineHeight: 1.7 }}>
                This will permanently remove all your data (games, series and the user account) and cannot be recovered. To confirm, type your email address below.
              </Typography>
              <TextField
                label="Type your email to confirm"
                value={confirmEmail}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConfirmEmail(e.target.value)}
                fullWidth
                size="small"
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={() => { setDeleteOpen(false); setConfirmEmail(''); }} disabled={deleteLoading}>Cancel</Button>
              <Button
                variant="contained"
                color="error"
                disabled={deleteLoading || confirmEmail.trim() !== (user?.email ?? '')}
                onClick={async () => {
                  if (!user) return;
                  setDeleteLoading(true);
                  try {
                    await firestoreApi.deleteAllUserData(user.uid);
                    try {
                      if (auth?.currentUser) {
                        // best-effort: attempt to delete the auth account (may fail if re-auth required)
                        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                        // @ts-ignore
                        await auth.currentUser.delete();
                      }
                    } catch (err) {
                      // ignore — we still sign out the user below
                      console.error('Failed to delete auth account', err);
                    }

                    await signOutUser();
                    setErrorMessage('All your data has been deleted. You have been signed out.');
                    setErrorOpen(true);
                  } catch (err) {
                    console.error('Failed to delete user data', err);
                    setErrorMessage('Failed to delete data. Please try again.');
                    setErrorOpen(true);
                  } finally {
                    setDeleteLoading(false);
                    setDeleteOpen(false);
                    setConfirmEmail('');
                  }
                }}
              >
                Go ahead
              </Button>
            </DialogActions>
          </Dialog>

        </MobileMenuProvider>
        </>
      ) : (
        <>
        <Box sx={{
          flex: 1,
          minHeight: 'calc(var(--vh, 1vh) * 100)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
          bgcolor: 'background.default',
        }}>
          {/* Animated gradient orbs */}
          <Box sx={{
            position: 'absolute',
            width: { xs: 400, md: 720 },
            height: { xs: 400, md: 720 },
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(34,211,238,0.18) 0%, rgba(8,145,178,0.07) 40%, transparent 70%)',
            top: '-18%', right: '-12%',
            animation: 'floatOrb1 12s ease-in-out infinite',
            pointerEvents: 'none',
          }} />
          <Box sx={{
            position: 'absolute',
            width: { xs: 300, md: 560 },
            height: { xs: 300, md: 560 },
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(139,92,246,0.16) 0%, rgba(109,40,217,0.05) 40%, transparent 70%)',
            bottom: '-5%', left: '-12%',
            animation: 'floatOrb2 9s ease-in-out infinite',
            pointerEvents: 'none',
          }} />
          <Box sx={{
            position: 'absolute',
            width: { xs: 200, md: 380 },
            height: { xs: 200, md: 380 },
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(14,165,233,0.12) 0%, transparent 70%)',
            top: '40%', left: '8%',
            animation: 'floatOrb3 7s ease-in-out infinite',
            pointerEvents: 'none',
          }} />

          {/* Dot grid pattern */}
          <Box sx={{
            position: 'absolute', inset: 0,
            backgroundImage: 'radial-gradient(circle, rgba(34,211,238,0.2) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
            pointerEvents: 'none', opacity: 0.8,
          }} />

          {/* Content */}
          {isMobile ? (
          <Box sx={{
            position: 'relative', zIndex: 1,
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            gap: { xs: 3, md: 4 },
            px: { xs: 3, md: 4 }, py: 6,
            maxWidth: 600, width: '100%',
            animation: 'fadeInUp 0.8s ease both',
          }}>
            {/* Logo */}
            <Box sx={{
              width: { xs: 110, md: 150 },
              filter: 'drop-shadow(0 0 28px rgba(34,211,238,0.45))',
              animation: 'subtlePulse 3s ease-in-out infinite',
            }}>
              <LogoSVG width="100%" />
            </Box>

            {!standalone && (
              <Button
                variant="outlined"
                startIcon={<GetAppIcon />}
                onClick={handleInstallClick}
                sx={{
                  borderColor: 'primary.main',
                  color: 'primary.main',
                  borderRadius: 3,
                  px: 2.5,
                  '&:hover': {
                    borderColor: 'primary.light',
                    background: 'rgba(34,211,238,0.08)',
                  },
                }}
              >
                Install app
              </Button>
            )}

            {/* Headline */}
            <Box sx={{ textAlign: 'center' }}>
              <Typography sx={{
                fontFamily: "'Pacifico', 'Brush Script MT', cursive",
                fontWeight: 400,
                fontSize: { xs: '2.6rem', md: '3.8rem' },
                background: 'linear-gradient(135deg, #67e8f9 0%, #22d3ee 30%, #0ea5e9 65%, #a78bfa 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                position: 'relative',
                zIndex: 5,
                marginBottom: '-18px',
                display: 'inline-block',
                overflow: 'visible',
                letterSpacing: '0.01em',
                lineHeight: 1.55,
                transform: 'translateY(-16px)',
                pb: 2,
              }}>
                PoPLedger
              </Typography>
              {!standalone && (
                <Button
                  variant="outlined"
                  startIcon={<GetAppIcon />}
                  onClick={handleInstallClick}
                  sx={{
                    mt: 3,
                    mb: 2,
                    borderColor: 'primary.main',
                    color: 'primary.main',
                    borderRadius: 3,
                    px: 2.5,
                    '&:hover': {
                      borderColor: 'primary.light',
                      background: 'rgba(34,211,238,0.08)',
                    },
                  }}
                >
                  Install app
                </Button>
              )}
              <Typography sx={{
                color: 'text.secondary',
                fontSize: { xs: '1rem', md: '1.1rem' },
                maxWidth: 480, lineHeight: 1.7, mx: 'auto',
              }}>
                Track your progress across TV series and video games with a beautiful checklist. Explore{' '}
                <Box component="span" sx={{ color: 'primary.main', fontWeight: 600 }}>{resourceCounts.games ?? '—'} games</Box>
                {' '}and{' '}
                <Box component="span" sx={{ color: 'primary.main', fontWeight: 600 }}>{resourceCounts.series ?? '—'} series</Box>
                {' '} curated just for you.
              </Typography>
              <Typography sx={{
                color: 'text.secondary',
                fontSize: '0.78rem',
                opacity: 0.7,
                mt: 1,
              }}>
                Trusted since May 2025
              </Typography>
            </Box>

            {/* Stats pills */}
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
              {[
                { icon: <SportsEsportsIcon sx={{ fontSize: 18 }} />, label: 'Games', value: resourceCounts.games ?? '—' },
                { icon: <MovieIcon sx={{ fontSize: 18 }} />, label: 'Series', value: resourceCounts.series ?? '—' },
              ].map((stat) => (
                <Box key={stat.label} sx={{
                  display: 'flex', alignItems: 'center', gap: 1.5, px: 2.5, py: 1.25, borderRadius: 3,
                  background: 'rgba(34,211,238,0.08)',
                  border: '1px solid rgba(34,211,238,0.2)',
                  backdropFilter: 'blur(8px)',
                }}>
                  <Box sx={{ color: 'primary.main' }}>{stat.icon}</Box>
                  <Box>
                    <Typography sx={{ fontSize: '1.2rem', fontWeight: 700, lineHeight: 1, color: 'primary.main' }}>{stat.value}</Typography>
                    <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary', fontWeight: 500 }}>{stat.label}</Typography>
                  </Box>
                </Box>
              ))}
            </Box>

            {/* Sign in button */}
            <Button
              variant="outlined"
              size="large"
              onClick={handleSignIn}
              sx={{
                mt: 1, px: 4, py: 1.75, borderRadius: 3, fontSize: '1rem', fontWeight: 700,
                minWidth: 260, maxWidth: '90vw',
                borderColor: 'primary.main',
                color: 'primary.main',
                background: 'transparent',
                letterSpacing: '0.01em',
                boxShadow: 'none',
                '&:hover': {
                  borderColor: 'primary.light',
                  color: 'primary.light',
                  background: alpha(theme.palette.primary.main, 0.08),
                  boxShadow: '0 0 0 1px rgba(34,211,238,0.25), 0 8px 28px rgba(34,211,238,0.18)',
                  transform: 'translateY(-2px)',
                },
              }}
            >
              <svg width="20" height="20" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: 10, flexShrink: 0 }}>
                <g fill="none">
                  <path fill="#4285F4" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.6-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.1 8.1 2.9l6-6C34 6 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.8z" />
                  <path fill="#34A853" d="M6.3 14.6l6.6 4.8C14 16.1 18.6 13 24 13c3.1 0 5.9 1.1 8.1 2.9l6-6C34 6 29.4 4 24 4 16.7 4 10.2 7.8 6.3 14.6z" />
                  <path fill="#FBBC05" d="M24 44c5.4 0 9.9-2.1 13.3-5.6l-6.3-5.2C28.9 34.6 26.6 35.5 24 35.5c-5.3 0-9.8-3.4-11.3-8h-6.6C6.1 37.1 14 44 24 44z" />
                  <path fill="#EA4335" d="M43.6 20.5H42V20H24v8h11.3c-.9 2.6-2.6 4.8-4.7 6.4l6.3 5.2C39.9 37.9 44 30.6 44 24c0-1.3-.1-2.6-.4-3.8z" />
                </g>
              </svg>
              Continue with Google
            </Button>

            {/* Caption */}
            <Typography sx={{ color: 'text.secondary', textAlign: 'center', fontSize: '0.8rem', opacity: 0.75 }}>
              Your checklist data is private to your account
              <br />
              Nothing stored without signing in
            </Typography>
          </Box>
      ) : (
            <Box sx={{
              position: 'relative',
              zIndex: 1,
              width: '100vw',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 0,
              alignItems: 'center',
              animation: 'fadeInUp 0.8s ease both',
            }}>
              <Box sx={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                px: 5,
                overflow: 'hidden',
                background: '#fefefe',
              }}>
                <Box component="img" src={loginImage} alt="PoPLedger checklist preview" sx={{
                  width: 'min(90%, 620px)',
                  height: 'auto',
                  objectFit: 'contain',
                  borderRadius: 0,
                  boxShadow: 'none',
                  filter: 'none',
                }} />
              </Box>
              <Box sx={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                px: 5,
                position: 'relative',
                overflow: 'hidden',
                backgroundColor: 'rgba(15,23,42,0.82)',
                backgroundImage: 'radial-gradient(circle, rgba(34,211,238,0.2) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
                backdropFilter: 'blur(18px)',
              }}>
              <Box sx={{
                position: 'absolute',
                width: 420,
                height: 420,
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(34,211,238,0.18) 0%, rgba(8,145,178,0.07) 40%, transparent 70%)',
                top: '-10%',
                right: '-10%',
                animation: 'floatOrb1 12s ease-in-out infinite',
                pointerEvents: 'none',
              }} />
              <Box sx={{
                position: 'absolute',
                width: 360,
                height: 360,
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(139,92,246,0.16) 0%, rgba(109,40,217,0.05) 40%, transparent 70%)',
                bottom: '-8%',
                left: '-8%',
                animation: 'floatOrb2 9s ease-in-out infinite',
                pointerEvents: 'none',
              }} />
              <Box sx={{
                position: 'absolute',
                width: 250,
                height: 250,
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(14,165,233,0.12) 0%, transparent 70%)',
                top: '42%',
                left: '8%',
                animation: 'floatOrb3 7s ease-in-out infinite',
                pointerEvents: 'none',
              }} />
              <Box sx={{
                width: '60%',
                maxWidth: 600,
                px: 3,
                position: 'relative',
                zIndex: 1,
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                gap: 3, textAlign: 'center',
              }}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <Typography sx={{
                        fontFamily: "'Pacifico', 'Brush Script MT', cursive",
                        fontWeight: 400,
                        fontSize: '3.2rem',
                        background: 'linear-gradient(135deg, #67e8f9 0%, #22d3ee 30%, #0ea5e9 65%, #a78bfa 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text',
                        position: 'relative',
                        zIndex: 5,
                        marginBottom: '-18px',
                        display: 'inline-block',
                        overflow: 'visible',
                        letterSpacing: '0.01em',
                        lineHeight: 1.55,
                        transform: 'translateY(-16px)',
                        pb: 2,
                      }}>
                        PoPLedger
                      </Typography>
                      {!standalone && (
                        <Button
                          variant="outlined"
                          startIcon={<GetAppIcon />}
                          onClick={handleInstallClick}
                          sx={{
                            mt: 3,
                            mb: 2,
                            borderColor: 'primary.main',
                            color: 'primary.main',
                            borderRadius: 3,
                            px: 2.5,
                            '&:hover': {
                              borderColor: 'primary.light',
                              background: 'rgba(34,211,238,0.08)',
                            },
                          }}
                        >
                          Install app
                        </Button>
                      )}
                    </Box>
                    <Typography sx={{
                      color: 'text.secondary',
                      fontSize: '1rem',
                      width: '40vw',
                      maxWidth: 'none',
                      lineHeight: 1.7,
                      mx: 'auto',
                    }}>
                      Track your progress across TV series and video games with a beautiful checklist. Explore{' '}
                      <Box component="span" sx={{ color: 'primary.main', fontWeight: 600 }}>{resourceCounts.games ?? '—'} games</Box>
                      {' '}and{' '}
                      <Box component="span" sx={{ color: 'primary.main', fontWeight: 600 }}>{resourceCounts.series ?? '—'} series</Box>
                      {' '} curated just for you.
                    </Typography>
                    <Typography sx={{
                      color: 'text.secondary',
                      fontSize: '0.78rem',
                      opacity: 0.7,
                      mt: 1,
                    }}>
                      Trusted since May 2025
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 2, flexWrap: 'nowrap', justifyContent: 'center' }}>
                    {[
                      { icon: <SportsEsportsIcon sx={{ fontSize: 18 }} />, label: 'Games', value: resourceCounts.games ?? '—' },
                      { icon: <MovieIcon sx={{ fontSize: 18 }} />, label: 'Series', value: resourceCounts.series ?? '—' },
                    ].map((stat) => (
                      <Box key={stat.label} sx={{
                        display: 'flex', alignItems: 'center', gap: 1, px: 2.5, py: 1.25, borderRadius: 3,
                        background: 'rgba(34,211,238,0.08)',
                        border: '1px solid rgba(34,211,238,0.2)',
                        backdropFilter: 'blur(8px)',
                      }}>
                        <Box sx={{ color: 'primary.main', display: 'flex', alignItems: 'center', lineHeight: 1 }}>{stat.icon}</Box>
                        <Typography sx={{ display: 'flex', alignItems: 'center', fontSize: '1rem', fontWeight: 700, lineHeight: 1, color: 'primary.main', whiteSpace: 'nowrap' }}>
                          {stat.value} {stat.label}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                  <Button
                    variant="outlined"
                    size="large"
                    onClick={handleSignIn}
                    sx={{
                      width: '100%', px: 3, py: 1.75, borderRadius: 3, fontSize: '1rem', fontWeight: 700,
                      borderColor: 'primary.main', color: 'primary.main', background: 'transparent',
                      '&:hover': {
                        borderColor: 'primary.light', color: 'primary.light',
                        background: alpha(theme.palette.primary.main, 0.08),
                      },
                    }}
                  >
                    <svg width="20" height="20" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: 10, flexShrink: 0 }}>
                      <g fill="none">
                        <path fill="#4285F4" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.6-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.1 8.1 2.9l6-6C34 6 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.8z" />
                        <path fill="#34A853" d="M6.3 14.6l6.6 4.8C14 16.1 18.6 13 24 13c3.1 0 5.9 1.1 8.1 2.9l6-6C34 6 29.4 4 24 4 16.7 4 10.2 7.8 6.3 14.6z" />
                        <path fill="#FBBC05" d="M24 44c5.4 0 9.9-2.1 13.3-5.6l-6.3-5.2C28.9 34.6 26.6 35.5 24 35.5c-5.3 0-9.8-3.4-11.3-8h-6.6C6.1 37.1 14 44 24 44z" />
                        <path fill="#EA4335" d="M43.6 20.5H42V20H24v8h11.3c-.9 2.6-2.6 4.8-4.7 6.4l6.3 5.2C39.9 37.9 44 30.6 44 24c0-1.3-.1-2.6-.4-3.8z" />
                      </g>
                    </svg>
                    Continue with Google
                  </Button>
                  <Typography sx={{ color: 'text.secondary', textAlign: 'center', fontSize: '0.8rem', opacity: 0.75 }}>
                    Your checklist data is private to your account
                    <br />
                    Nothing stored without signing in
                  </Typography>
                </Box>
              </Box>
              </Box>

      )}
      </Box>

      <Dialog
        open={installDialogOpen}
        onClose={() => setInstallDialogOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ borderBottom: '1px solid', borderColor: 'divider', pb: 2 }}>
          <Typography sx={{ fontWeight: 700, fontSize: '1rem', color: 'primary.main' }}>
            Install PoPLedger
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ pt: 3.5, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', p: 1.5, mt: 3, borderRadius: 2, background: alpha(theme.palette.primary.main, 0.055) }}>
            <PhoneIphoneIcon sx={{ color: 'primary.main', mt: 0.25 }} />
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: '0.95rem', mb: 0.5 }}>iPhone or iPad · Safari</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>
                Tap <ShareIcon sx={{ fontSize: 16, verticalAlign: 'text-bottom', mx: 0.25 }} /> Share, then choose <AddToHomeScreenIcon sx={{ fontSize: 16, verticalAlign: 'text-bottom', mx: 0.25 }} /> Add to Home Screen.
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', p: 1.5, borderRadius: 2, background: alpha(theme.palette.primary.main, 0.055) }}>
            <AndroidIcon sx={{ color: 'primary.main', mt: 0.25 }} />
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: '0.95rem', mb: 0.5 }}>Android · Chrome</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>
                Open the browser menu, then choose Install app or Add to Home screen.
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', p: 1.5, borderRadius: 2, background: alpha(theme.palette.primary.main, 0.055) }}>
            <LaptopMacIcon sx={{ color: 'primary.main', mt: 0.25 }} />
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: '0.95rem', mb: 0.5 }}>macOS · Safari</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>
                Choose File → Add to Dock, or Share → Add to Dock.
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', p: 1.5, borderRadius: 2, background: alpha(theme.palette.primary.main, 0.055) }}>
            <DesktopWindowsIcon sx={{ color: 'primary.main', mt: 0.25 }} />
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: '0.95rem', mb: 0.5 }}>Desktop · Chrome or Edge</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>
                Open the browser menu, choose Apps or Install app, then select Install PoPLedger.
              </Typography>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInstallDialogOpen(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={errorOpen} autoHideDuration={6000} onClose={() => setErrorOpen(false)} message={errorMessage} />
      </>
      )}
    </Box>
  );
}
