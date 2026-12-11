const Season = require('../models/Season');
const SeasonProgress = require('../models/SeasonProgress');
const User = require('../models/User');
const XPTransaction = require('../models/XPTransaction');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');

const SEASON_REWARD_TEMPLATE = [
  { tierLevel: 1, xpRequired: 50, rewardId: 'badge_season_start', name: 'Season Initiate Badge', type: 'badge', rarity: 'common', icon: '🔰', description: 'Begin your 30-day seasonal climb.' },
  { tierLevel: 2, xpRequired: 120, rewardId: 'frame_cyan_pulse', name: 'Cyber Pulse Frame', type: 'frame', rarity: 'rare', icon: '💠', description: 'Glowing cyan tactical profile border.' },
  { tierLevel: 3, xpRequired: 200, rewardId: 'acc_visor', name: 'Tactical Visor', type: 'accessory', rarity: 'rare', icon: '🕶️', description: 'Cybernetic visor avatar crest.' },
  { tierLevel: 4, xpRequired: 300, rewardId: 'bg_cyber_grid', name: 'Cyber Grid Backdrop', type: 'theme', rarity: 'rare', icon: '🌐', description: 'Neon grid profile background.' },
  { tierLevel: 5, xpRequired: 420, rewardId: 'title_task_hunter', name: 'Task Hunter Title', type: 'title', rarity: 'rare', icon: '🎯', description: 'Equip the Task Hunter player title.' },
  { tierLevel: 7, xpRequired: 650, rewardId: 'badge_season_raider', name: 'Neon Raider Emblem', type: 'badge', rarity: 'rare', icon: '⚡', description: 'Mid-season velocity milestone.' },
  { tierLevel: 8, xpRequired: 800, rewardId: 'bg_nebula_surge', name: 'Nebula Surge Backdrop', type: 'theme', rarity: 'epic', icon: '🌌', description: 'Cosmic violet plasma profile card.' },
  { tierLevel: 10, xpRequired: 1100, rewardId: 'theme_cyber_cyan', name: 'Cyber Cyan Theme', type: 'theme', rarity: 'epic', icon: '🌊', description: 'Exclusive electric cyan accent theme.' },
  { tierLevel: 12, xpRequired: 1450, rewardId: 'frame_neon_violet', name: 'Neon Violet Frame', type: 'frame', rarity: 'epic', icon: '🟣', description: 'Animated purple neon border.' },
  { tierLevel: 15, xpRequired: 1950, rewardId: 'frame_solar_gold', name: 'Solar Sovereign Frame', type: 'frame', rarity: 'legendary', icon: '✨', description: 'Legendary gilded commander border.' },
  { tierLevel: 18, xpRequired: 2500, rewardId: 'acc_crown', name: 'Arena Crown', type: 'accessory', rarity: 'legendary', icon: '👑', description: 'Royal crown crest for elite players.' },
  { tierLevel: 20, xpRequired: 3000, rewardId: 'title_season_champion', name: 'Season Champion Title & Badge', type: 'badge', rarity: 'mythic', icon: '🏆', description: 'Mythic honor for conquering the 30-day Season Pass.' },
];

const SEASON_THEMES = [
  { name: 'Season 1: Neon Awakening', theme: 'Cyber Violet & Obsidian Arena' },
  { name: 'Season 2: Cyber Eclipse', theme: 'Electric Cyan & Quantum Horizon' },
  { name: 'Season 3: Apex Protocol', theme: 'Mythic Plasma & Solar Gold' },
];

/**
 * Automatically determine the active 30-day season anchored cleanly to calendar 30-day blocks.
 */
const ensureActiveSeason = async () => {
  const epochStart = new Date(Date.UTC(2026, 11, 1, 0, 0, 0, 0)); // Dec 1, 2026 UTC
  const now = new Date();
  const msPer30Days = 30 * 24 * 60 * 60 * 1000;
  const elapsed = Math.max(0, now.getTime() - epochStart.getTime());
  const seasonIndex = Math.floor(elapsed / msPer30Days);
  const seasonNumber = seasonIndex + 1;

  const startDate = new Date(epochStart.getTime() + seasonIndex * msPer30Days);
  const endDate = new Date(startDate.getTime() + msPer30Days - 1);

  const meta = SEASON_THEMES[seasonIndex % SEASON_THEMES.length];

  let season = await Season.findOne({ seasonNumber });
  if (!season) {
    season = await Season.create({
      seasonNumber,
      name: `Season ${seasonNumber}: ${meta.name.split(': ')[1] || meta.name}`,
      theme: meta.theme,
      startDate,
      endDate,
      rewards: SEASON_REWARD_TEMPLATE,
    });
  }

  return season;
};

const computeSeasonLevel = (seasonXP = 0) => {
  let level = 1;
  for (const r of SEASON_REWARD_TEMPLATE) {
    if (seasonXP >= r.xpRequired) {
      level = Math.max(level, r.tierLevel);
    }
  }
  return Math.min(20, level);
};

const syncUserSeasonProgress = async (userId) => {
  const season = await ensureActiveSeason();
  const txAgg = await XPTransaction.aggregate([
    {
      $match: {
        user: userId,
        createdAt: { $gte: season.startDate, $lte: season.endDate },
      },
    },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);

  const seasonXP = txAgg[0]?.total || 0;
  const seasonLevel = computeSeasonLevel(seasonXP);

  let progress = await SeasonProgress.findOne({ user: userId, seasonNumber: season.seasonNumber });
  if (!progress) {
    progress = await SeasonProgress.create({
      user: userId,
      seasonNumber: season.seasonNumber,
      seasonXP,
      seasonLevel,
      claimedTiers: [],
    });
  } else if (progress.seasonXP !== seasonXP || progress.seasonLevel !== seasonLevel) {
    progress.seasonXP = seasonXP;
    progress.seasonLevel = seasonLevel;
    await progress.save();
  }

  return { season, progress };
};

const claimSeasonReward = async (userId, tierLevel) => {
  const { season, progress } = await syncUserSeasonProgress(userId);
  const reward = season.rewards.find((r) => r.tierLevel === Number(tierLevel));

  if (!reward) {
    const err = new Error('Season reward tier not found');
    err.statusCode = 404;
    throw err;
  }

  if (progress.seasonXP < reward.xpRequired) {
    const err = new Error(`Need ${reward.xpRequired} Season XP to unlock this tier`);
    err.statusCode = 400;
    throw err;
  }

  if (progress.claimedTiers.includes(reward.tierLevel)) {
    const err = new Error('Season reward already claimed');
    err.statusCode = 400;
    throw err;
  }

  const updatedProgress = await SeasonProgress.findOneAndUpdate(
    { _id: progress._id, claimedTiers: { $ne: reward.tierLevel } },
    { $addToSet: { claimedTiers: reward.tierLevel } },
    { new: true }
  );

  if (!updatedProgress) {
    const err = new Error('Season reward already claimed');
    err.statusCode = 400;
    throw err;
  }

  // Unlock cosmetic item permanently in User.armory
  await User.findByIdAndUpdate(userId, {
    $addToSet: { 'armory.unlockedItems': reward.rewardId },
  });

  await Activity.create({
    user: userId,
    type: 'season_reward',
    description: `Claimed Season ${season.seasonNumber} Tier ${reward.tierLevel}: ${reward.name}`,
    metadata: { seasonNumber: season.seasonNumber, tierLevel: reward.tierLevel, rewardId: reward.rewardId },
  });

  await Notification.create({
    user: userId,
    type: 'season',
    title: 'Season Reward Unlocked!',
    message: `You claimed "${reward.name}" from ${season.name}!`,
  });

  return { season, progress: updatedProgress, reward };
};

module.exports = {
  SEASON_REWARD_TEMPLATE,
  ensureActiveSeason,
  syncUserSeasonProgress,
  claimSeasonReward,
};
