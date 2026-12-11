import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FiShield, FiLock, FiCheck } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { armoryService } from '../services/armoryService';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../lib/queryClient';
import { FRAME_STYLES, BACKGROUND_STYLES, TITLE_LABELS, ACCESSORY_ICONS } from '../utils/cosmetics';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import RankBadge from '../components/ui/RankBadge';

const SLOTS = [
  { id: 'all', label: 'All Cosmetics' },
  { id: 'frame', label: 'Frames' },
  { id: 'background', label: 'Backgrounds' },
  { id: 'accessory', label: 'Accessories' },
  { id: 'title', label: 'Titles' },
  { id: 'theme', label: 'Themes' },
];

const Armory = () => {
  const { user, updateUser } = useAuth();
  const userId = user?._id || user?.id;
  const queryClient = useQueryClient();
  const [slotFilter, setSlotFilter] = useState('all');

  const { data: armoryData, isLoading: loading } = useQuery({
    queryKey: queryKeys.armory(userId),
    queryFn: async () => {
      const res = await armoryService.getArmory();
      return {
        items: res.data.items || [],
        equipped: res.data.equipped || {},
      };
    },
    enabled: Boolean(userId),
    staleTime: 3 * 60 * 1000,
  });

  const items = armoryData?.items || [];
  const equipped = armoryData?.equipped || {};

  const handleEquip = async (item) => {
    try {
      const res = await armoryService.equipItem(item.id, item.equipped);
      if (res.data.user) updateUser(res.data.user);
      toast.success(res.data.message);
      queryClient.invalidateQueries({ queryKey: queryKeys.armory(userId) });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to equip item');
    }
  };

  if (loading) {
    return <div className="h-80 bg-card rounded-2xl animate-pulse" />;
  }

  const filtered = slotFilter === 'all' ? items : items.filter((i) => i.slot === slotFilter);
  const frameClass = FRAME_STYLES[equipped.frame] || FRAME_STYLES.frame_default;
  const bgClass = BACKGROUND_STYLES[equipped.background] || BACKGROUND_STYLES.bg_obsidian;
  const titleText = TITLE_LABELS[equipped.title] || 'Beginner';
  const accIcon = ACCESSORY_ICONS[equipped.accessory] || '';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-3xl font-extrabold flex items-center gap-2">
          <FiShield className="text-primary" /> Player Armory
        </h1>
        <p className="text-sm text-text-muted">
          Customize your avatar frame, background, accessory, title, and theme with rewards earned through gameplay.
        </p>
      </div>

      {/* Live Loadout Preview */}
      <Card className={`bg-gradient-to-r ${bgClass} border-primary/40 shadow-neon-purple`}>
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="relative">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} width={96} height={96} loading="lazy" className={`w-24 h-24 rounded-full object-cover ${frameClass}`} />
            ) : (
              <div className={`w-24 h-24 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-3xl font-extrabold text-white ${frameClass}`}>
                {user?.name?.charAt(0)?.toUpperCase() || 'P'}
              </div>
            )}
            {accIcon && <span className="absolute -top-2 -right-2 text-2xl">{accIcon}</span>}
          </div>
          <div className="text-center sm:text-left space-y-1">
            <p className="text-xs font-label uppercase tracking-widest text-accent">Active Loadout Preview</p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-2xl font-extrabold">{user?.name}</h2>
              <RankBadge rank={user?.rank || 'Bronze'} size="sm" />
            </div>
            <p className="text-sm font-semibold text-neon-purple">Title: {titleText}</p>
            <p className="text-xs text-text-muted">
              Level {user?.currentLevel || 1} • {items.filter((i) => i.unlocked).length} / {items.length} Cosmetics Unlocked
            </p>
          </div>
        </div>
      </Card>

      {/* Slot Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {SLOTS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSlotFilter(s.id)}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              slotFilter === s.id
                ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-neon-purple-sm'
                : 'bg-card text-text-muted hover:text-white border border-white/10'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Cosmetic Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => (
          <Card
            key={item.id}
            hover
            className={`flex flex-col justify-between space-y-4 ${
              item.equipped
                ? 'border-primary shadow-neon-purple-sm'
                : !item.unlocked
                ? 'opacity-65'
                : ''
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-3xl">{item.icon}</span>
                <div className="flex gap-1.5">
                  <Badge variant="default" size="sm" className="uppercase">{item.slot}</Badge>
                  <Badge variant="secondary" size="sm" className="uppercase">{item.rarity}</Badge>
                </div>
              </div>
              <h3 className="font-bold text-base">{item.name}</h3>
              <p className="text-xs text-text-muted">{item.description}</p>
            </div>

            <div className="pt-3 border-t border-white/10 space-y-2">
              {!item.unlocked ? (
                <div className="flex items-center gap-2 text-xs text-text-muted bg-surface p-2.5 rounded-lg">
                  <FiLock className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{item.requirementText}</span>
                </div>
              ) : (
                <Button
                  size="sm"
                  variant={item.equipped ? 'secondary' : 'primary'}
                  className="w-full"
                  icon={item.equipped ? FiCheck : undefined}
                  onClick={() => handleEquip(item)}
                >
                  {item.equipped ? 'Equipped (Click to Unequip)' : 'Equip Cosmetic'}
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </motion.div>
  );
};

export default Armory;
