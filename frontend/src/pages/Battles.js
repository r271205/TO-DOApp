import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FiLayers, FiCheck, FiX, FiClock, FiZap } from 'react-icons/fi';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { battleService } from '../services/battleService';
import { friendsService } from '../services/friendsService';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../lib/queryClient';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import RankBadge from '../components/ui/RankBadge';

const Battles = () => {
  const { user } = useAuth();
  const userId = user?._id || user?.id;
  const queryClient = useQueryClient();
  const [opponentId, setOpponentId] = useState('');
  const [title, setTitle] = useState('7-Day Productivity Duel');
  const [durationDays, setDurationDays] = useState(7);
  const [inviting, setInviting] = useState(false);

  const { data: battles = [], isLoading: loadingBattles } = useQuery({
    queryKey: queryKeys.battles(userId),
    queryFn: () => battleService.getBattles().then((res) => res.data.battles || []),
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
  });

  const { data: friendsData, isLoading: loadingFriends } = useQuery({
    queryKey: queryKeys.friends(userId),
    queryFn: () => friendsService.getFriends().then((res) => res.data),
    enabled: Boolean(userId),
    staleTime: 2 * 60 * 1000,
  });

  const friends = useMemo(() => friendsData?.friends || [], [friendsData]);

  useEffect(() => {
    if (!opponentId && friends.length > 0) {
      setOpponentId(friends[0].id);
    }
  }, [friends, opponentId]);

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!opponentId) {
      toast.error('Add a friend first to challenge them!');
      return;
    }
    setInviting(true);
    try {
      await battleService.inviteBattle({ opponentId, title, durationDays });
      toast.success('Battle invitation sent!');
      queryClient.invalidateQueries({ queryKey: queryKeys.battles(userId) });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to send battle invite');
    } finally {
      setInviting(false);
    }
  };

  const handleRespond = async (id, action) => {
    try {
      await battleService.respondBattle(id, action);
      toast.success(action === 'accept' ? 'Battle started!' : 'Battle declined');
      queryClient.invalidateQueries({ queryKey: queryKeys.battles(userId) });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  if (loadingBattles && loadingFriends && battles.length === 0) {
    return <div className="h-80 bg-card rounded-2xl animate-pulse" />;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-3xl font-extrabold flex items-center gap-2">
          <FiLayers className="text-neon-purple" /> 1v1 Productivity Battles
        </h1>
        <p className="text-sm text-text-muted">
          Challenge friends to head-to-head productivity duels scored fairly on XP, completion rate, consistency, and focus.
        </p>
      </div>

      {/* Challenge a Friend Form */}
      <Card className="space-y-4">
        <h2 className="text-lg font-bold">Issue a Battle Challenge</h2>
        {friends.length === 0 ? (
          <p className="text-sm text-text-muted">
            You need at least one accepted friend in your Squad before initiating a 1v1 Battle.
          </p>
        ) : (
          <form onSubmit={handleInvite} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <Select
              label="Select Opponent"
              value={opponentId}
              onChange={(e) => setOpponentId(e.target.value)}
              options={friends.map((f) => ({ value: f.id, label: `${f.name} (@${f.username})` }))}
            />
            <Input
              label="Battle Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <Select
              label="Duration"
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value))}
              options={[
                { value: 3, label: '3 Days (+60 Bonus XP)' },
                { value: 7, label: '7 Days (+120 Bonus XP)' },
                { value: 14, label: '14 Days (+120 Bonus XP)' },
              ]}
            />
            <Button type="submit" loading={inviting} icon={FiZap}>
              Send Challenge
            </Button>
          </form>
        )}
      </Card>

      {/* Battle Cards */}
      {battles.length === 0 ? (
        <Card className="text-center py-12">
          <p className="text-text-muted">No battles yet. Challenge a friend above to start competing!</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {battles.map((b) => {
            const isOpponent = b.opponent?._id === user?.id || b.opponent?._id === user?._id;
            const cScore = b.challengerStats?.score || 0;
            const oScore = b.opponentStats?.score || 0;
            const totalScore = cScore + oScore || 1;
            const cPct = Math.round((cScore / totalScore) * 100);

            return (
              <Card
                key={b._id}
                className={`space-y-4 ${
                  b.status === 'active'
                    ? 'border-primary/50 shadow-neon-purple-sm'
                    : b.status === 'completed'
                    ? 'border-success/30'
                    : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-extrabold">{b.title}</h3>
                    <p className="text-xs text-text-muted flex items-center gap-1.5">
                      <FiClock className="w-3.5 h-3.5" />
                      {b.durationDays} days •{' '}
                      {b.status === 'active'
                        ? `Ends ${formatDistanceToNow(new Date(b.endDate), { addSuffix: true })}`
                        : `Status: ${b.status}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="info" size="sm">Winner: +{b.bonusXP} XP</Badge>
                    <Badge
                      variant={
                        b.status === 'active'
                          ? 'warning'
                          : b.status === 'completed'
                          ? 'success'
                          : b.status === 'rejected'
                          ? 'danger'
                          : 'default'
                      }
                      size="sm"
                      className="uppercase"
                    >
                      {b.status}
                    </Badge>
                  </div>
                </div>

                {/* VS Arena */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center p-4 rounded-2xl bg-surface/80 border border-white/10">
                  {/* Challenger */}
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center font-bold text-white">
                      {b.challenger?.name?.charAt(0)?.toUpperCase() || 'P'}
                    </div>
                    <div>
                      <p className="font-bold text-sm">{b.challenger?.name}</p>
                      <RankBadge rank={b.challenger?.rank || 'Bronze'} size="sm" />
                      {b.challengerStats && (
                        <p className="text-xs text-accent font-stats font-bold mt-1">
                          Score: {cScore} ({b.challengerStats.completedTasks} tasks • {b.challengerStats.completionRate}%)
                        </p>
                      )}
                    </div>
                  </div>

                  {/* VS Badge */}
                  <div className="text-center">
                    <motion.div
                      animate={{ scale: [1, 1.07, 1] }}
                      transition={{ repeat: Infinity, duration: 2.2 }}
                      className="inline-flex px-4 py-1.5 rounded-full bg-gradient-to-r from-primary to-accent text-white font-label font-extrabold text-sm shadow-neon-purple-sm"
                    >
                      VS
                    </motion.div>
                    {b.status === 'completed' && (
                      <p className="text-xs font-bold text-success mt-2">
                        {b.isDraw
                          ? 'Draw!'
                          : `Winner: ${b.winner === b.challenger?._id ? b.challenger?.name : b.opponent?.name}`}
                      </p>
                    )}
                  </div>

                  {/* Opponent */}
                  <div className="flex items-center md:justify-end gap-3">
                    <div className="md:text-right">
                      <p className="font-bold text-sm">{b.opponent?.name}</p>
                      <RankBadge rank={b.opponent?.rank || 'Bronze'} size="sm" />
                      {b.opponentStats && (
                        <p className="text-xs text-neon-purple font-stats font-bold mt-1">
                          Score: {oScore} ({b.opponentStats.completedTasks} tasks • {b.opponentStats.completionRate}%)
                        </p>
                      )}
                    </div>
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-accent to-primary flex items-center justify-center font-bold text-white">
                      {b.opponent?.name?.charAt(0)?.toUpperCase() || 'P'}
                    </div>
                  </div>
                </div>

                {(b.status === 'active' || b.status === 'completed') && (
                  <div className="space-y-1">
                    <div className="h-2.5 w-full rounded-full bg-secondary/40 overflow-hidden flex">
                      <div className="h-full bg-accent transition-all duration-500" style={{ width: `${cPct}%` }} />
                      <div className="h-full bg-primary transition-all duration-500 flex-1" />
                    </div>
                  </div>
                )}

                {b.status === 'pending' && isOpponent && (
                  <div className="flex gap-2">
                    <Button size="sm" icon={FiCheck} onClick={() => handleRespond(b._id, 'accept')}>
                      Accept Duel
                    </Button>
                    <Button size="sm" variant="danger" icon={FiX} onClick={() => handleRespond(b._id, 'reject')}>
                      Decline
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};

export default Battles;
