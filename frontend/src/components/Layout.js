import React, { useState, useEffect, useMemo } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  FiHome,
  FiCalendar,
  FiCheckSquare,
  FiBarChart2,
  FiAward,
  FiUser,
  FiSettings,
  FiTarget,
  FiLogOut,
  FiMenu,
  FiUsers,
  FiTrendingUp,
  FiBell,
  FiCheck,
  FiTrash2,
  FiSearch,
  FiShield,
  FiGitBranch,
  FiStar,
  FiCrosshair,
  FiLayers,
  FiChevronLeft,
  FiChevronRight,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { notificationService } from '../services/notificationService';
import { searchService } from '../services/searchService';
import { friendsService } from '../services/friendsService';
import { queryKeys, prefetchRoute } from '../lib/queryClient';
import { FRAME_STYLES, ACCESSORY_ICONS } from '../utils/cosmetics';
import RankBadge from './ui/RankBadge';

const NAVIGATION = [
  { name: 'Dashboard', href: '/dashboard', icon: FiHome },
  { name: 'My Missions', href: '/tasks', icon: FiCheckSquare },
  { name: 'Calendar', href: '/calendar', icon: FiCalendar },
  { name: 'Boss Battle', href: '/boss-battle', icon: FiCrosshair },
  { name: 'Skill Tree', href: '/skill-tree', icon: FiGitBranch },
  { name: 'Season Pass', href: '/season-pass', icon: FiStar },
  { name: 'Leaderboard', href: '/leaderboard', icon: FiTrendingUp },
  { name: 'Friends', href: '/friends', icon: FiUsers },
  { name: '1v1 Battles', href: '/battles', icon: FiLayers },
  { name: 'Achievements', href: '/badges', icon: FiAward },
  { name: 'Analytics', href: '/statistics', icon: FiBarChart2 },
  { name: 'Focus Mode', href: '/focus', icon: FiTarget },
  { name: 'Armory', href: '/armory', icon: FiShield },
  { name: 'Profile', href: '/profile', icon: FiUser },
  { name: 'Settings', href: '/settings', icon: FiSettings },
];

const MOBILE_BOTTOM_NAV = [
  { name: 'Home', href: '/dashboard', icon: FiHome },
  { name: 'Missions', href: '/tasks', icon: FiCheckSquare },
  { name: 'Boss', href: '/boss-battle', icon: FiCrosshair },
  { name: 'Ranks', href: '/leaderboard', icon: FiTrendingUp },
  { name: 'Profile', href: '/profile', icon: FiUser },
];

const Layout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, logout } = useAuth();
  const userId = user?.id || user?._id;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searchFocused, setSearchFocused] = useState(false);

  // Cached HUD queries (no redundant refetches on every route click!)
  const { data: notifications = [] } = useQuery({
    queryKey: queryKeys.notifications(userId),
    queryFn: () => notificationService.getNotifications().then((r) => r.data.notifications || []),
    enabled: Boolean(userId),
    staleTime: 2 * 60 * 1000,
  });

  const { data: friendsData } = useQuery({
    queryKey: queryKeys.friends(userId),
    queryFn: () => friendsService.getFriends().then((r) => r.data),
    enabled: Boolean(userId),
    staleTime: 2 * 60 * 1000,
  });

  const friendRequestsCount = (friendsData?.incomingRequests || []).length;

  // Debounced + AbortController global search
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults(null);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await searchService.search(q, controller.signal);
        setSearchResults(res.data);
      } catch (_) {}
    }, 240);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const handleMarkAllRead = async () => {
    qc.setQueryData(queryKeys.notifications(userId), (prev = []) =>
      prev.map((n) => ({ ...n, read: true }))
    );
    try {
      await notificationService.markAllAsRead();
    } catch (_) {
      qc.invalidateQueries({ queryKey: queryKeys.notifications(userId) });
    }
  };

  const handleDeleteNotification = async (id) => {
    qc.setQueryData(queryKeys.notifications(userId), (prev = []) =>
      prev.filter((n) => n._id !== id)
    );
    try {
      await notificationService.deleteNotification(id);
    } catch (_) {
      qc.invalidateQueries({ queryKey: queryKeys.notifications(userId) });
    }
  };

  const xpMax = user?.xpForNextLevel || (user?.currentLevel || 1) * 100;
  const xpPercent = Math.min(100, Math.round(((user?.currentXP || 0) / xpMax) * 100));
  const frameClass = FRAME_STYLES[user?.armory?.equippedFrame] || FRAME_STYLES.frame_default;
  const accIcon = ACCESSORY_ICONS[user?.armory?.equippedAccessory] || '';

  return (
    <div className="min-h-screen bg-background pb-16 lg:pb-0">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/70 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Fixed Gaming Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full bg-sidebar border-r border-white/10 transform transition-all duration-200 ease-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'w-20' : 'w-64'}`}
      >
        <div className="flex flex-col h-full">
          <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between gap-2">
            <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-neon-purple-sm flex-shrink-0 font-label text-white font-extrabold text-sm">
                LU
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <h1 className="text-lg font-extrabold tracking-wide gradient-text leading-none">
                    LEVELUP
                  </h1>
                  <p className="text-[9px] font-label uppercase tracking-[0.2em] text-text-muted mt-1">
                    Your Life. Your Game.
                  </p>
                </div>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="hidden lg:flex p-1.5 rounded-lg text-text-muted hover:text-white hover:bg-white/5"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <FiChevronRight className="w-4 h-4" /> : <FiChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto">
            {NAVIGATION.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  title={collapsed ? item.name : undefined}
                  onMouseEnter={() => prefetchRoute(item.href, userId)}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors duration-150 ${
                    collapsed ? 'justify-center' : ''
                  } ${
                    isActive
                      ? 'bg-gradient-to-r from-primary/90 to-secondary/90 text-white shadow-neon-purple-sm font-semibold border border-purple-400/30'
                      : 'text-text-muted hover:bg-white/5 hover:text-text-main'
                  }`}
                >
                  <item.icon className="w-4 h-4 flex-shrink-0" />
                  {!collapsed && <span className="truncate">{item.name}</span>}
                </Link>
              );
            })}
          </nav>

          <div className="p-3.5 border-t border-white/10 bg-card/50">
            <div className={`flex items-center gap-2.5 ${collapsed ? 'justify-center' : 'mb-2.5'}`}>
              <div className="relative flex-shrink-0">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    width={36}
                    height={36}
                    loading="lazy"
                    className={`w-9 h-9 rounded-full object-cover ${frameClass}`}
                  />
                ) : (
                  <div className={`w-9 h-9 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center font-bold text-white text-sm ${frameClass}`}>
                    {user?.name?.charAt(0)?.toUpperCase() || 'P'}
                  </div>
                )}
                {accIcon && <span className="absolute -top-1.5 -right-1.5 text-xs">{accIcon}</span>}
              </div>
              {!collapsed && (
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-xs truncate">Level {user?.currentLevel || 1}</p>
                  <p className="text-[11px] text-neon-purple font-medium truncate">
                    {user?.rank || 'Bronze'}
                  </p>
                </div>
              )}
            </div>

            {!collapsed && (
              <>
                <div className="flex justify-between text-[11px] font-stats text-text-muted mb-1">
                  <span>XP {user?.currentXP || 0}</span>
                  <span>{xpMax}</span>
                </div>
                <div className="h-1.5 bg-surface rounded-full overflow-hidden mb-2.5">
                  <div
                    className="h-full bg-gradient-to-r from-primary via-neon-purple to-accent transition-all duration-300"
                    style={{ width: `${xpPercent}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="flex items-center gap-2 w-full px-2.5 py-1.5 text-left text-xs text-text-muted hover:text-danger hover:bg-white/5 rounded-lg transition-colors"
                >
                  <FiLogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className={`transition-all duration-200 ${collapsed ? 'lg:ml-20' : 'lg:ml-64'}`}>
        <header className="sticky top-0 z-30 bg-surface/90 backdrop-blur-md border-b border-white/10">
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 text-text-muted hover:text-white rounded-lg hover:bg-white/5"
                aria-label="Open menu"
              >
                <FiMenu className="w-5 h-5" />
              </button>
              <div className="hidden sm:block min-w-0">
                <p className="text-[10px] font-label uppercase tracking-[0.22em] text-text-muted">
                  Welcome back, player
                </p>
                <div className="flex items-center gap-2">
                  <span className="font-heading font-bold text-base truncate">{user?.name}</span>
                  <RankBadge rank={user?.rank || 'Bronze'} size="sm" />
                </div>
              </div>
            </div>

            <div className="relative flex-1 max-w-md">
              <FiSearch className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search missions, friends, achievements..."
                className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-card border border-white/10 rounded-full text-text-main placeholder-text-muted focus:outline-none focus:border-primary/60"
              />
              {searchFocused && searchResults && searchQuery.trim().length >= 2 && (
                <div className="absolute left-0 right-0 mt-2 gaming-panel rounded-xl shadow-2xl border border-primary/30 p-3 space-y-3 z-50 max-h-80 overflow-y-auto">
                  {searchResults.missions?.length > 0 && (
                    <div>
                      <p className="text-[10px] font-label uppercase tracking-wider text-text-muted mb-1">Missions</p>
                      {searchResults.missions.map((m) => (
                        <button
                          key={m._id}
                          type="button"
                          onMouseDown={() => { navigate('/tasks'); setSearchQuery(''); }}
                          className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-white/5 text-xs flex justify-between"
                        >
                          <span className="truncate">{m.title}</span>
                          <span className="text-secondary capitalize">{m.status}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.players?.length > 0 && (
                    <div>
                      <p className="text-[10px] font-label uppercase tracking-wider text-text-muted mb-1">Players</p>
                      {searchResults.players.map((p) => (
                        <button
                          key={p._id}
                          type="button"
                          onMouseDown={() => { navigate('/friends'); setSearchQuery(''); }}
                          className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-white/5 text-xs flex justify-between"
                        >
                          <span>{p.name} (@{p.username})</span>
                          <span className="text-neon-purple">Lvl {p.currentLevel}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.achievements?.length > 0 && (
                    <div>
                      <p className="text-[10px] font-label uppercase tracking-wider text-text-muted mb-1">Achievements</p>
                      {searchResults.achievements.map((a) => (
                        <button
                          key={a._id}
                          type="button"
                          onMouseDown={() => { navigate('/badges'); setSearchQuery(''); }}
                          className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-white/5 text-xs flex justify-between"
                        >
                          <span>{a.icon} {a.name}</span>
                          <span className="text-warning">+{a.xpReward} XP</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {!searchResults.missions?.length && !searchResults.players?.length && !searchResults.achievements?.length && (
                    <p className="text-xs text-text-muted text-center py-2">No matches found</p>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/friends"
                onMouseEnter={() => prefetchRoute('/friends', userId)}
                className="relative p-2 bg-card rounded-full border border-white/10 text-text-muted hover:text-white transition-colors"
                title="Friends Activity & Requests"
              >
                <FiUsers className="w-4 h-4" />
                {friendRequestsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-accent text-[10px] font-bold text-slate-950 flex items-center justify-center">
                    {friendRequestsCount}
                  </span>
                )}
              </Link>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotificationsOpen((prev) => !prev)}
                  className="relative p-2 bg-card rounded-full border border-white/10 text-text-muted hover:text-white transition-colors"
                  aria-label="Notifications"
                >
                  <FiBell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-[10px] font-bold text-white flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] gaming-panel rounded-xl shadow-2xl border border-primary/30 overflow-hidden z-50">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                      <span className="font-semibold text-sm">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-xs text-accent hover:underline flex items-center gap-1"
                        >
                          <FiCheck className="w-3 h-3" /> Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-white/5">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-text-muted text-center py-6">No notifications yet</p>
                      ) : (
                        notifications.slice(0, 12).map((n) => (
                          <div key={n._id} className={`px-4 py-3 flex items-start gap-2 ${n.read ? 'opacity-65' : 'bg-primary/10'}`}>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold">{n.title}</p>
                              <p className="text-xs text-text-muted mt-0.5">{n.message}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteNotification(n._id)}
                              className="p-1 text-text-muted hover:text-danger"
                              aria-label="Delete notification"
                            >
                              <FiTrash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link to="/profile" onMouseEnter={() => prefetchRoute('/profile', userId)} className="relative flex-shrink-0" title="View Profile">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    width={36}
                    height={36}
                    loading="lazy"
                    className={`w-9 h-9 rounded-full object-cover ${frameClass}`}
                  />
                ) : (
                  <div className={`w-9 h-9 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center font-bold text-white text-sm ${frameClass}`}>
                    {user?.name?.charAt(0)?.toUpperCase() || 'P'}
                  </div>
                )}
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-success ring-2 ring-surface" />
              </Link>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 max-w-[1440px] mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-sidebar/95 backdrop-blur-md border-t border-white/10 flex justify-around py-2">
        {MOBILE_BOTTOM_NAV.map((item) => {
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.name}
              to={item.href}
              onMouseEnter={() => prefetchRoute(item.href, userId)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] ${
                isActive ? 'text-neon-purple font-semibold' : 'text-text-muted'
              }`}
            >
              <item.icon className="w-4 h-4" />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default Layout;
