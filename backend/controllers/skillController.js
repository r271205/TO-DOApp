const {
  SKILL_TREES,
  computeSkillLevel,
  ensureUserSkills,
} = require('../utils/skills');

// @desc    Get player's RPG skill trees and node progression
// @route   GET /api/skills
// @access  Private
const getSkills = async (req, res) => {
  try {
    const progressDocs = await ensureUserSkills(req.user.id);
    const docMap = new Map(progressDocs.map((d) => [d.skillId, d]));

    const skills = SKILL_TREES.map((tree) => {
      const prog = docMap.get(tree.id) || { xp: 0, level: 1, completedMissions: 0, unlockedNodes: [tree.nodes[0].id] };
      const levelStats = computeSkillLevel(prog.xp || 0);
      const unlockedSet = new Set(prog.unlockedNodes || [tree.nodes[0].id]);

      let currentFound = false;
      const nodes = tree.nodes.map((node) => {
        const isUnlocked = unlockedSet.has(node.id) || (prog.xp >= node.xpRequired && levelStats.level >= node.requiredLevel);
        let status = 'locked';
        if (isUnlocked) {
          status = 'completed';
        } else if (!currentFound) {
          status = 'current';
          currentFound = true;
        }
        return {
          ...node,
          status,
          unlocked: isUnlocked,
        };
      });

      return {
        id: tree.id,
        name: tree.name,
        icon: tree.icon,
        color: tree.color,
        description: tree.description,
        categories: tree.categories,
        xp: prog.xp || 0,
        completedMissions: prog.completedMissions || 0,
        level: levelStats.level,
        currentXP: levelStats.currentXP,
        xpForNext: levelStats.xpForNext,
        progressPercent: levelStats.progressPercent,
        nodes,
      };
    });

    res.json({ success: true, skills });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getSkills };
