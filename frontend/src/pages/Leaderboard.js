import React, { useState, useEffect, memo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiSearch,
  FiTrendingUp,
  FiChevronLeft,
  FiChevronRight,
  FiArrowUp,
  FiArrowDown,
  FiClock,
  FiAlertCircle,
  FiUserPlus,
} from 'react-icons/fi';
import { formatDistanceToNow } from 'date-fns';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { leaderboardService } from '../services/leaderboardService';
import { friendsService } from '../services/friendsService';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../lib/queryClient';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import RankBadge from '../components/ui/RankBadge';

const CATEGORIES = [
  { id: 'global', label: 'Global' },
  { id: 'friends', label: 'Friends' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'all-time', label: 'All-Time' },
  { id: 'consistent', label: 'Most Consistent' },
];

const RankMovement = ({ change }) => {
  if (change === null || change === undefined) {
    return <span className="text-[10px] text-accent font-semibold">NEW</span>;
  }
  if (change > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs text-success font-semibold">
        <FiArrowUp className="w-3 h-3" /> {change}
      </span>
    );
  }
  if (change < 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs text-danger font-semibold">
        <FiArrowDown className="w-3 h-3" /> {Math.abs(change)}
      </span>
    );
  }
  return <span className="text-xs text-text-muted">—</span>;
};

const LeaderboardRow = memo(({ player, xpValue, onSelect }) => (
  <div
    onClick={() => onSelect(player.userId)}
    className={`px-4 sm:px-6 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 cursor-pointer transition-colors ${
      player.isCurrentUser ? 'bg-primary/15 border-l-4 border-primary' : 'hover:bg-white/5'
    }`}
  >
    <div className="flex items-center gap-3 min-w-0 flex-1">
      <div className="w-10 text-center flex-shrink-0">
        <p className="text-sm font-stats font-bold">#{player.position}</p>
        <RankMovement change={player.rankChange} />
      </div>
      {player.avatar ? (
        <img
          src={player.avatar}
          alt={player.name}
          width={40}
          height={40}
          loading="lazy"
          className="w-10 h-10 rounded-full object-cover border border-white/15 flex-shrink-0"
        />
      ) : (
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center font-bold text-white flex-shrink-0">
          {player.name?.charAt(0)?.toUpperCase() || 'P'}
        </div>
      )}
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-bold text-sm truncate">{player.name}</p>
          {player.isCurrentUser && <Badge variant="info" size="sm">You</Badge>}
        </div>
        <p className="text-xs text-text-muted truncate">@{player.username} • Level {player.level}</p>
      </div>
    </div>

    <div className="flex items-center gap-4 sm:gap-6 flex-wrap">
      <RankBadge rank={player.rank} size="sm" />
      <div className="text-right">
        <p className="text-sm font-stats font-bold text-accent">{xpValue} XP</p>
        <p className="text-[11px] text-text-muted">{player.tasksCompleted} missions</p>
      </div>
      <div className="text-right min-w-[48px]">
        <p className="text-sm font-stats font-bold text-warning">🔥 {player.currentStreak}</p>
        <p className="text-[11px] text-text-muted">streak</p>
      </div>
    </div>
  </div>
));

LeaderboardRow.displayName = 'LeaderboardRow';

const Leaderboard = () => {
  const { user } = useAuth();
  const userId = user?.id || user?._id;
  const [category, setCategory] = useState('global');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [bumpingId, setBumpingId] = useState(null);
  const [profileModal, setProfileModal] = useState({ open: false, data: null, loading: false });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 240);
    return () => clearTimeout(timer);
  }, [search]);

  const {
    data,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.leaderboard(userId, category, debouncedSearch, page),
    queryFn: () =>
      leaderboardService
        .getLeaderboard({ category, search: debouncedSearch, page, limit: 12 })
        .then((r) => r.data),
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  });

  const { data: friendsData } = useQuery({
    queryKey: queryKeys.friends(userId),
    queryFn: () => friendsService.getFriends().then((r) => r.data),
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
  });

  const friends = friendsData?.friends || [];

  const handleBump = async (friendId) => {
    setBumpingId(friendId);
    try {
      const res = await friendsService.bumpFriend(friendId);
      toast.success(res.data.message || 'Bumped!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Bump cooldown active');
    } finally {
      setBumpingId(null);
    }
  };

  const openPlayerProfile = async (targetId) => {
    setProfileModal({ open: true, data: null, loading: true });
    try {
      const res = await friendsService.getFriendProfile(targetId);
      setProfileModal({ open: true, data: res.data, loading: false });
    } catch (err) {
      setProfileModal({ open: false, data: null, loading: false });
      toast.error(err.response?.data?.message || 'This player profile is private');
    }
  };

  const podium = data?.podium || [];
  const entries = data?.entries || [];
  const currentUserEntry = data?.currentUserEntry;
  const pagination = data?.pagination || { page: 1, pages: 1, total: 0 };
  const resetInfo = data?.resetInfo;

  const displayXP = (p) => {
    if (category === 'weekly') return p.weeklyXP;
    if (category === 'monthly') return p.monthlyXP;
    return p.totalXP;
  };

  const second = podium.find((p) => p.position === 2);
  const first = podium.find((p) => p.position === 1);
  const third = podium.find((p) => p.position === 3);
  const steppedPodium = [
    second ? { player: second, height: 'h-24 sm:h-28', order: 'order-2 sm:order-1' } : null,
    first ? { player: first, height: 'h-32 sm:h-40', order: 'order-1 sm:order-2' } : null,
    third ? { player: third, height: 'h-20 sm:h-24', order: 'order-3 sm:order-3' } : null,
  ].filter(Boolean);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold flex items-center gap-2">
            <FiTrendingUp className="text-neon-purple" /> Leaderboard
          </h1>
          <p className="text-sm text-text-muted">
            Fair server-calculated player rankings across XP, difficulty, consistency, and completion rate.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-surface p-1.5 rounded-full border border-white/10">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.id);
                setPage(1);
              }}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                category === cat.id
                  ? 'bg-card-secondary text-white border border-purple-400/60 shadow-neon-purple-sm'
                  : 'text-text-muted hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between">
        {resetInfo && (category === 'weekly' || category === 'monthly') ? (
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border border-white/10 text-xs text-text-muted">
            <FiClock className="w-3.5 h-3.5 text-accent" />
            <span>
              {category === 'weekly' ? 'Weekly' : 'Monthly'} reset in{' '}
              <strong className="text-text-main">
                {formatDistanceToNow(
                  new Date(category === 'monthly' ? resetInfo.monthlyResetAt : resetInfo.weeklyResetAt)
                )}
              </strong>
            </span>
          </div>
        ) : <div />}
        {isFetching && !isLoading && (
          <span className="text-xs text-accent">Refreshing rankings...</span>
        )}
      </div>

      {error ? (
        <Card className="text-center py-10 space-y-3 border-danger/40">
          <FiAlertCircle className="w-10 h-10 text-danger mx-auto" />
          <p className="text-danger font-semibold">{error.response?.data?.message || 'Failed to load leaderboard'}</p>
          <Button size="sm" onClick={() => refetch()}>Retry</Button>
        </Card>
      ) : isLoading && !data ? (
        <div className="space-y-4">
          <div className="h-64 bg-card rounded-2xl animate-pulse" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-card rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {steppedPodium.length > 0 && !debouncedSearch && page === 1 && (
            <div className="rounded-2xl bg-[#07080D] border border-white/10 p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row items-center sm:items-end justify-center gap-4 sm:gap-2 max-w-2xl mx-auto pt-4">
                {steppedPodium.map(({ player, height, order }) => (
                  <div key={player.userId} className={`flex flex-col items-center w-full sm:w-44 ${order}`}>
                    <button
                      type="button"
                      onClick={() => openPlayerProfile(player.userId)}
                      className="group flex flex-col items-center mb-3 focus:outline-none"
                    >
                      <div
                        className={`rounded-full p-1 transition-transform group-hover:scale-105 ${
                          player.position === 1
                            ? 'w-20 h-20 ring-2 ring-purple-400 shadow-neon-purple bg-gradient-to-b from-purple-500/30 to-card'
                            : 'w-16 h-16 ring-2 ring-white/20 bg-card'
                        }`}
                      >
                        {player.avatar ? (
                          <img
                            src={player.avatar}
                            alt={player.name}
                            width={80}
                            height={80}
                            loading="lazy"
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-xl font-extrabold text-white">
                            {player.name?.charAt(0)?.toUpperCase() || 'P'}
                          </div>
                        )}
                      </div>
                      <p className="font-bold text-sm mt-2 truncate max-w-[150px]">{player.name}</p>
                      <p className="text-[11px] font-stats text-accent">
                        Lvl {player.level} • {displayXP(player)} XP
                      </p>
                    </button>

                    <div
                      className={`w-full ${height} rounded-t-xl bg-gradient-to-b from-[#1A1330] via-[#10121C] to-[#07080D] border-t-2 border-x border-purple-400/80 border-x-white/10 shadow-[0_-8px_28px_rgba(147,51,234,0.45)] flex flex-col items-center justify-center`}
                    >
                      <span className="text-3xl sm:text-4xl font-stats font-extrabold text-white/90">
                        {player.position}
                      </span>
                      <span className="text-[10px] font-label uppercase tracking-widest text-neon-purple">
                        {player.rank}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Card className="space-y-3 border-white/10">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Friends</h2>
              <Link
                to="/friends"
                className="p-2 rounded-lg bg-surface border border-white/10 text-text-muted hover:text-white"
                title="Manage Friends"
              >
                <FiUserPlus className="w-4 h-4" />
              </Link>
            </div>
            {friends.length === 0 ? (
              <p className="text-xs text-text-muted py-3">
                No friends added yet. <Link to="/friends" className="text-neon-purple underline">Find players</Link> to bump and compete!
              </p>
            ) : (
              <div className="divide-y divide-white/5">
                {friends.slice(0, 5).map((friend) => (
                  <div key={friend.id} className="py-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => openPlayerProfile(friend.id)}
                      className="flex items-center gap-3 text-left min-w-0"
                    >
                      {friend.avatar ? (
                        <img
                          src={friend.avatar}
                          alt={friend.name}
                          width={40}
                          height={40}
                          loading="lazy"
                          className="w-10 h-10 rounded-full object-cover ring-1 ring-white/15"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center font-bold text-white text-sm">
                          {friend.name?.charAt(0)?.toUpperCase() || 'P'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{friend.name}</p>
                        <p className="text-xs text-text-muted font-stats">
                          🔥 {friend.currentStreak || 0} &nbsp;•&nbsp; {friend.totalXP || 0} aura &nbsp;•&nbsp; Lvl {friend.currentLevel || 1}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={bumpingId === friend.id}
                      onClick={() => handleBump(friend.id)}
                      className="px-5 py-1.5 rounded-full text-xs font-semibold bg-surface border border-white/15 hover:border-purple-400/60 hover:bg-primary/20 transition-colors disabled:opacity-50"
                    >
                      {bumpingId === friend.id ? '...' : 'Bump'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-center">
            <div className="lg:col-span-2">
              <Input
                icon={FiSearch}
                placeholder="Search players by name or username..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {currentUserEntry && (
              <Card className="p-3.5 border-primary/40 bg-primary/10 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-label uppercase tracking-wider text-text-muted">Your Rank</p>
                  <p className="text-lg font-stats font-bold text-accent">
                    #{currentUserEntry.position} • {displayXP(currentUserEntry)} XP
                  </p>
                </div>
                <RankBadge rank={currentUserEntry.rank} size="sm" />
              </Card>
            )}
          </div>

          {entries.length === 0 ? (
            <Card className="text-center py-10">
              <p className="text-text-muted text-sm">No players matched your filter.</p>
            </Card>
          ) : (
            <Card className="p-0 overflow-hidden">
              <div className="divide-y divide-white/5">
                {entries.map((player) => (
                  <LeaderboardRow
                    key={player.userId}
                    player={player}
                    xpValue={displayXP(player)}
                    onSelect={openPlayerProfile}
                  />
                ))}
              </div>
            </Card>
          )}

          {pagination.pages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-text-muted">
                Page {pagination.page} of {pagination.pages} ({pagination.total} players)
              </p>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" disabled={pagination.page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} icon={FiChevronLeft}>
                  Prev
                </Button>
                <Button size="sm" variant="secondary" disabled={pagination.page >= pagination.pages} onClick={() => setPage((p) => p + 1)} icon={FiChevronRight}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <Modal
        isOpen={profileModal.open}
        onClose={() => setProfileModal({ open: false, data: null, loading: false })}
        title="Player Dossier"
      >
        {profileModal.loading || !profileModal.data ? (
          <div className="h-40 bg-surface rounded-xl animate-pulse" />
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-xl font-extrabold text-white">
                {profileModal.data.friend.name?.charAt(0)?.toUpperCase() || 'P'}
              </div>
              <div>
                <h3 className="font-bold text-lg">{profileModal.data.friend.name}</h3>
                <p className="text-xs text-text-muted">@{profileModal.data.friend.username}</p>
                <div className="mt-1">
                  <RankBadge rank={profileModal.data.friend.rank} size="sm" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-surface">
                <p className="text-xs text-text-muted">Level</p>
                <p className="font-stats font-bold text-lg">{profileModal.data.friend.currentLevel}</p>
              </div>
              <div className="p-3 rounded-xl bg-surface">
                <p className="text-xs text-text-muted">Total XP</p>
                <p className="font-stats font-bold text-lg text-accent">{profileModal.data.friend.totalXP}</p>
              </div>
              <div className="p-3 rounded-xl bg-surface">
                <p className="text-xs text-text-muted">Current Streak</p>
                <p className="font-stats font-bold text-lg text-warning">🔥 {profileModal.data.friend.currentStreak}d</p>
              </div>
              <div className="p-3 rounded-xl bg-surface">
                <p className="text-xs text-text-muted">Productivity Score</p>
                <p className="font-stats font-bold text-lg text-success">{profileModal.data.friend.productivityScore}%</p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </motion.div>
  );
};

export default Leaderboard;
