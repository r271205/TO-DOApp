const DIFFICULTY_XP = {
  easy: 10,
  medium: 20,
  hard: 35,
  epic: 50,
};

const PRIORITY_TO_DIFFICULTY = {
  low: 'easy',
  medium: 'medium',
  high: 'hard',
  urgent: 'epic',
};

const RANK_TIERS = [
  { id: 'bronze', name: 'Bronze', minRating: 0, color: '#CD7F32', accent: '#D97706', icon: '🛡️' },
  { id: 'silver', name: 'Silver', minRating: 250, color: '#CBD5E1', accent: '#94A3B8', icon: '⚔️' },
  { id: 'gold', name: 'Gold', minRating: 750, color: '#FACC15', accent: '#EAB308', icon: '🏅' },
  { id: 'platinum', name: 'Platinum', minRating: 1500, color: '#22D3EE', accent: '#06B6D4', icon: '💠' },
  { id: 'diamond', name: 'Diamond', minRating: 3000, color: '#38BDF8', accent: '#0EA5E9', icon: '💎' },
  { id: 'master', name: 'Master', minRating: 6000, color: '#A855F7', accent: '#8B5CF6', icon: '🔮' },
  { id: 'grandmaster', name: 'Grandmaster', minRating: 10000, color: '#F43F5E', accent: '#E11D48', icon: '🔥' },
  { id: 'legend', name: 'Legend', minRating: 18000, color: '#F59E0B', accent: '#FBBF24', icon: '👑' },
];

/**
 * XP required to advance from `level` to `level + 1`.
 * Level 1 -> 100, Level 2 -> 150 (total 250), Level 3 -> 200 (total 450), Level 4 -> 250 (total 700).
 */
const xpForLevelStep = (level) => {
  const safeLevel = Math.max(1, Number(level) || 1);
  return 100 + (safeLevel - 1) * 50;
};

/**
 * Compute level and XP progress within the current level from cumulative totalXP.
 */
const computeLevelFromTotalXP = (totalXP = 0) => {
  let remaining = Math.max(0, Math.floor(Number(totalXP) || 0));
  let level = 1;
  let totalForCurrentLevel = 0;

  while (remaining >= xpForLevelStep(level)) {
    const step = xpForLevelStep(level);
    remaining -= step;
    totalForCurrentLevel += step;
    level += 1;
  }

  const xpForNextLevel = xpForLevelStep(level);
  const progressPercent = xpForNextLevel > 0
    ? Math.min(100, Math.round((remaining / xpForNextLevel) * 100))
    : 0;

  return {
    level,
    currentXP: remaining,
    xpForNextLevel,
    totalXP: Math.max(0, Math.floor(Number(totalXP) || 0)),
    totalXPForCurrentLevel: totalForCurrentLevel,
    totalXPForNextLevel: totalForCurrentLevel + xpForNextLevel,
    progressPercent,
  };
};

const getTaskDifficulty = (task) => {
  if (task?.difficulty && DIFFICULTY_XP[task.difficulty]) {
    return task.difficulty;
  }
  return PRIORITY_TO_DIFFICULTY[task?.priority] || 'medium';
};

const getTaskXP = (task) => {
  const difficulty = getTaskDifficulty(task);
  return DIFFICULTY_XP[difficulty] || 20;
};

const calculatePlayerRating = ({
  totalXP = 0,
  completedTasks = 0,
  currentStreak = 0,
  longestStreak = 0,
  productivityScore = 0,
}) => {
  return Math.max(
    0,
    Math.round(
      (Number(totalXP) || 0) +
      (Number(completedTasks) || 0) * 10 +
      (Number(currentStreak) || 0) * 20 +
      (Number(longestStreak) || 0) * 5 +
      (Number(productivityScore) || 0) * 3
    )
  );
};

const getRankInfo = (rating = 0) => {
  const safeRating = Math.max(0, Number(rating) || 0);
  let currentIndex = 0;

  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (safeRating >= RANK_TIERS[i].minRating) {
      currentIndex = i;
    }
  }

  const currentRank = RANK_TIERS[currentIndex];
  const nextRank = RANK_TIERS[currentIndex + 1] || null;
  const ratingInTier = safeRating - currentRank.minRating;
  const tierSpan = nextRank ? nextRank.minRating - currentRank.minRating : 1;
  const progressPercent = nextRank
    ? Math.min(100, Math.round((ratingInTier / tierSpan) * 100))
    : 100;

  return {
    rating: safeRating,
    currentRank,
    nextRank,
    ratingToNextRank: nextRank ? Math.max(0, nextRank.minRating - safeRating) : 0,
    progressPercent,
    tiers: RANK_TIERS,
  };
};

module.exports = {
  DIFFICULTY_XP,
  PRIORITY_TO_DIFFICULTY,
  RANK_TIERS,
  xpForLevelStep,
  computeLevelFromTotalXP,
  getTaskDifficulty,
  getTaskXP,
  calculatePlayerRating,
  getRankInfo,
};
