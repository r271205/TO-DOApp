const SkillProgress = require('../models/SkillProgress');
const User = require('../models/User');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');

const SKILL_TREES = [
  {
    id: 'coding',
    name: 'Coding',
    icon: '💻',
    color: '#22D3EE',
    description: 'Software engineering, debugging, architecture, and technical builds.',
    categories: ['coding'],
    nodes: [
      { id: 'coding_1', title: 'Syntax Spark', tier: 1, requiredLevel: 1, xpRequired: 0, description: 'Initialize your engineering path.', rewardText: 'Unlocks Coding Skill Tree', cosmeticId: null, parent: null },
      { id: 'coding_2', title: 'Bug Hunter', tier: 2, requiredLevel: 2, xpRequired: 100, description: 'Squash bugs and ship daily code.', rewardText: '+10% Coding Focus Aura', cosmeticId: 'bg_cyber_grid', parent: 'coding_1' },
      { id: 'coding_3', title: 'System Architect', tier: 3, requiredLevel: 3, xpRequired: 250, description: 'Design clean APIs and full-stack modules.', rewardText: 'Unlocks "Coding Warrior" Title + Violet Frame', cosmeticId: 'title_coding_warrior', extraCosmeticId: 'frame_neon_violet', parent: 'coding_2' },
      { id: 'coding_4', title: 'Algorithm Knight', tier: 4, requiredLevel: 5, xpRequired: 600, description: 'Conquer complex technical challenges.', rewardText: 'Unlocks Cyber Visor Accessory', cosmeticId: 'acc_visor', parent: 'coding_3' },
      { id: 'coding_5', title: 'Cyber Grandmaster', tier: 5, requiredLevel: 8, xpRequired: 1200, description: 'Peak coding mastery and discipline.', rewardText: 'Unlocks Mythic Prism Frame', cosmeticId: 'frame_mythic_prism', parent: 'coding_4' },
    ],
  },
  {
    id: 'fitness',
    name: 'Fitness',
    icon: '🏋️',
    color: '#22C55E',
    description: 'Workouts, cardio, mobility, nutrition, and physical vitality.',
    categories: ['fitness', 'health', 'workout'],
    nodes: [
      { id: 'fitness_1', title: 'First Rep', tier: 1, requiredLevel: 1, xpRequired: 0, description: 'Step into the physical training ground.', rewardText: 'Unlocks Fitness Path', cosmeticId: null, parent: null },
      { id: 'fitness_2', title: 'Endurance Runner', tier: 2, requiredLevel: 2, xpRequired: 100, description: 'Build consistent weekly movement.', rewardText: 'Unlocks Cyber Pulse Frame', cosmeticId: 'frame_cyan_pulse', parent: 'fitness_1' },
      { id: 'fitness_3', title: 'Iron Athlete', tier: 3, requiredLevel: 3, xpRequired: 250, description: 'Train hard even when motivation dips.', rewardText: 'Unlocks Nebula Surge Backdrop', cosmeticId: 'bg_nebula_surge', parent: 'fitness_2' },
      { id: 'fitness_4', title: 'Titan Conditioning', tier: 4, requiredLevel: 5, xpRequired: 600, description: 'High-intensity physical mastery.', rewardText: 'Unlocks Plasma Aura', cosmeticId: 'acc_spark', parent: 'fitness_3' },
      { id: 'fitness_5', title: 'Apex Physique', tier: 5, requiredLevel: 8, xpRequired: 1200, description: 'Unstoppable real-life stamina.', rewardText: 'Unlocks Solar Sovereign Frame', cosmeticId: 'frame_solar_gold', parent: 'fitness_4' },
    ],
  },
  {
    id: 'learning',
    name: 'Learning',
    icon: '🧠',
    color: '#9333EA',
    description: 'Courses, studying, exam prep, research, and skill acquisition.',
    categories: ['study', 'learning'],
    nodes: [
      { id: 'learning_1', title: 'Curious Mind', tier: 1, requiredLevel: 1, xpRequired: 0, description: 'Begin deliberate study habits.', rewardText: 'Unlocks Learning Path', cosmeticId: null, parent: null },
      { id: 'learning_2', title: 'Scholar Initiate', tier: 2, requiredLevel: 2, xpRequired: 100, description: 'Retain concepts through daily drills.', rewardText: 'Unlocks Task Hunter Title', cosmeticId: 'title_task_hunter', parent: 'learning_1' },
      { id: 'learning_3', title: 'Knowledge Weaver', tier: 3, requiredLevel: 3, xpRequired: 250, description: 'Synthesize deep topics quickly.', rewardText: 'Unlocks Tactical Visor', cosmeticId: 'acc_visor', parent: 'learning_2' },
      { id: 'learning_4', title: 'Sage Tactician', tier: 4, requiredLevel: 5, xpRequired: 600, description: 'Master complex subjects under pressure.', rewardText: 'Unlocks Cyber Cyan Theme', cosmeticId: 'theme_cyber_cyan', parent: 'learning_3' },
      { id: 'learning_5', title: 'Grand Polymath', tier: 5, requiredLevel: 8, xpRequired: 1200, description: 'Elite intellectual versatility.', rewardText: 'Unlocks Arena Crown', cosmeticId: 'acc_crown', parent: 'learning_4' },
    ],
  },
  {
    id: 'reading',
    name: 'Reading',
    icon: '📚',
    color: '#F59E0B',
    description: 'Books, technical papers, essays, and deep reading.',
    categories: ['reading'],
    nodes: [
      { id: 'reading_1', title: 'Page Turner', tier: 1, requiredLevel: 1, xpRequired: 0, description: 'Start building a daily reading habit.', rewardText: 'Unlocks Reading Path', cosmeticId: null, parent: null },
      { id: 'reading_2', title: 'Lore Seeker', tier: 2, requiredLevel: 2, xpRequired: 100, description: 'Absorb chapters consistently.', rewardText: 'Unlocks Cyber Grid Backdrop', cosmeticId: 'bg_cyber_grid', parent: 'reading_1' },
      { id: 'reading_3', title: 'Chapter Commander', tier: 3, requiredLevel: 3, xpRequired: 250, description: 'Turn knowledge into action.', rewardText: 'Unlocks Neon Violet Frame', cosmeticId: 'frame_neon_violet', parent: 'reading_2' },
      { id: 'reading_4', title: 'Archivist', tier: 4, requiredLevel: 5, xpRequired: 600, description: 'Curate mental models from great books.', rewardText: 'Unlocks Dragon Vault Backdrop', cosmeticId: 'bg_dragon_vault', parent: 'reading_3' },
      { id: 'reading_5', title: 'Oracle of Wisdom', tier: 5, requiredLevel: 8, xpRequired: 1200, description: 'Lifetime reader prestige.', rewardText: 'Unlocks Legendary Player Title', cosmeticId: 'title_legendary_player', parent: 'reading_4' },
    ],
  },
  {
    id: 'personal',
    name: 'Personal Growth',
    icon: '⚡',
    color: '#B45CFF',
    description: 'Life admin, work execution, finances, mindfulness, and habits.',
    categories: ['personal', 'work', 'finance', 'shopping', 'other'],
    nodes: [
      { id: 'personal_1', title: 'Awakening', tier: 1, requiredLevel: 1, xpRequired: 0, description: 'Take control of daily life quests.', rewardText: 'Unlocks Personal Growth Path', cosmeticId: null, parent: null },
      { id: 'personal_2', title: 'Habit Builder', tier: 2, requiredLevel: 2, xpRequired: 100, description: 'Clear life admin before distractions hit.', rewardText: 'Unlocks Cyber Pulse Frame', cosmeticId: 'frame_cyan_pulse', parent: 'personal_1' },
      { id: 'personal_3', title: 'Disciplined Operator', tier: 3, requiredLevel: 3, xpRequired: 250, description: 'Execute priorities with calm focus.', rewardText: 'Unlocks Focus Master Title', cosmeticId: 'title_focus_master', parent: 'personal_2' },
      { id: 'personal_4', title: 'Momentum Master', tier: 4, requiredLevel: 5, xpRequired: 600, description: 'High consistency across all areas of life.', rewardText: 'Unlocks Consistency King Title', cosmeticId: 'title_consistency_king', parent: 'personal_3' },
      { id: 'personal_5', title: 'Ascended Self', tier: 5, requiredLevel: 8, xpRequired: 1200, description: 'Complete mastery of daily discipline.', rewardText: 'Unlocks Productivity Beast Title', cosmeticId: 'title_productivity_beast', parent: 'personal_4' },
    ],
  },
];

const mapCategoryToSkillId = (category = 'personal') => {
  const normalized = String(category).toLowerCase();
  const found = SKILL_TREES.find((s) => s.categories.includes(normalized));
  return found ? found.id : 'personal';
};

const computeSkillLevel = (xp = 0) => {
  // Progressive skill curve: L1->2: 100, L2->3: 150, L3->4: 200 ...
  let remaining = Math.max(0, Math.floor(xp));
  let level = 1;
  while (remaining >= 100 + (level - 1) * 50) {
    remaining -= 100 + (level - 1) * 50;
    level += 1;
  }
  const xpForNext = 100 + (level - 1) * 50;
  return {
    level,
    currentXP: remaining,
    xpForNext,
    progressPercent: Math.min(100, Math.round((remaining / xpForNext) * 100)),
  };
};

const ensureUserSkills = async (userId) => {
  const existing = await SkillProgress.find({ user: userId });
  const existingIds = new Set(existing.map((s) => s.skillId));

  const missing = SKILL_TREES.filter((t) => !existingIds.has(t.id)).map((t) => ({
    user: userId,
    skillId: t.id,
    xp: 0,
    level: 1,
    completedMissions: 0,
    unlockedNodes: [t.nodes[0].id],
  }));

  if (missing.length > 0) {
    await SkillProgress.insertMany(missing, { ordered: false }).catch(() => {});
  }

  return SkillProgress.find({ user: userId });
};

const awardSkillXP = async (userId, taskCategory, xpAmount) => {
  const skillId = mapCategoryToSkillId(taskCategory);
  await ensureUserSkills(userId);

  const skillDoc = await SkillProgress.findOneAndUpdate(
    { user: userId, skillId },
    { $inc: { xp: Math.max(0, xpAmount), completedMissions: 1 } },
    { new: true, upsert: true }
  );

  const prevLevel = skillDoc.level || 1;
  const levelStats = computeSkillLevel(skillDoc.xp);
  skillDoc.level = levelStats.level;

  const treeDef = SKILL_TREES.find((s) => s.id === skillId);
  const unlockedSet = new Set(skillDoc.unlockedNodes || []);
  const newlyUnlockedCosmetics = [];

  if (treeDef) {
    treeDef.nodes.forEach((node) => {
      if (skillDoc.xp >= node.xpRequired && skillDoc.level >= node.requiredLevel) {
        if (!unlockedSet.has(node.id)) {
          unlockedSet.add(node.id);
          if (node.cosmeticId) newlyUnlockedCosmetics.push(node.cosmeticId);
          if (node.extraCosmeticId) newlyUnlockedCosmetics.push(node.extraCosmeticId);
        }
      }
    });
  }

  skillDoc.unlockedNodes = Array.from(unlockedSet);
  await skillDoc.save();

  if (newlyUnlockedCosmetics.length > 0) {
    await User.findByIdAndUpdate(userId, {
      $addToSet: { 'armory.unlockedItems': { $each: newlyUnlockedCosmetics } },
    });
  }

  if (skillDoc.level > prevLevel) {
    await Activity.create({
      user: userId,
      type: 'skill_level_up',
      description: `${treeDef?.name || skillId} skill reached Level ${skillDoc.level}!`,
      metadata: { skillId, level: skillDoc.level },
    });
    await Notification.create({
      user: userId,
      type: 'achievement',
      title: `${treeDef?.name || skillId} Skill Level Up!`,
      message: `Your ${treeDef?.name || skillId} skill reached Level ${skillDoc.level}!`,
    });
  }

  return { skillDoc, levelStats, newlyUnlockedCosmetics };
};

module.exports = {
  SKILL_TREES,
  mapCategoryToSkillId,
  computeSkillLevel,
  ensureUserSkills,
  awardSkillXP,
};
