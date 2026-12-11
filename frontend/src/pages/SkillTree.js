import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { FiGitBranch, FiLock, FiCheck, FiZoomIn, FiZoomOut, FiZap } from 'react-icons/fi';
import { skillService } from '../services/skillService';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from '../lib/queryClient';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import ProgressBar from '../components/ui/ProgressBar';

const SkillTree = () => {
  const { user } = useAuth();
  const userId = user?._id || user?.id;
  const [activeSkillId, setActiveSkillId] = useState('coding');
  const [selectedNode, setSelectedNode] = useState(null);
  const [zoom, setZoom] = useState(1);

  const {
    data: skills = [],
    isLoading: loading,
    isError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.skills(userId),
    queryFn: async () => {
      const res = await skillService.getSkills();
      return res.data.skills || [];
    },
    enabled: Boolean(userId),
    staleTime: 2 * 60 * 1000,
  });

  useEffect(() => {
    if (skills.length > 0 && !selectedNode) {
      const first = skills.find((s) => s.id === activeSkillId) || skills[0];
      setActiveSkillId(first.id);
      setSelectedNode(first.nodes?.[0] || null);
    }
  }, [skills, activeSkillId, selectedNode]);

  if (loading) {
    return <div className="h-80 bg-card rounded-2xl animate-pulse" />;
  }

  if (isError) {
    return (
      <Card className="p-8 text-center space-y-3">
        <p className="text-danger font-semibold">Failed to load skill trees</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold"
        >
          Retry
        </button>
      </Card>
    );
  }

  const activeSkill = skills.find((s) => s.id === activeSkillId) || skills[0];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold flex items-center gap-2">
            <FiGitBranch className="text-accent" /> RPG Skill Tree
          </h1>
          <p className="text-sm text-text-muted">
            Complete category missions to earn Skill XP, unlock branching nodes, and earn Armory cosmetics.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-card p-1.5 rounded-xl border border-white/10">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.1).toFixed(1))))}
            className="p-2 hover:bg-white/10 rounded-lg text-text-muted hover:text-white"
            title="Zoom out"
          >
            <FiZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-stats font-bold px-2">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(1))))}
            className="p-2 hover:bg-white/10 rounded-lg text-text-muted hover:text-white"
            title="Zoom in"
          >
            <FiZoomIn className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 5 Skill Category Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {skills.map((skill) => {
          const isSelected = skill.id === activeSkill?.id;
          return (
            <button
              key={skill.id}
              type="button"
              onClick={() => {
                setActiveSkillId(skill.id);
                setSelectedNode(skill.nodes?.[0] || null);
              }}
              className={`p-4 rounded-2xl border text-left transition-all ${
                isSelected
                  ? 'bg-card-secondary border-primary shadow-neon-purple-sm'
                  : 'bg-card border-white/10 hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">{skill.icon}</span>
                <Badge variant="default" size="sm">Lvl {skill.level}</Badge>
              </div>
              <h3 className="font-bold text-sm">{skill.name}</h3>
              <p className="text-[11px] text-text-muted mb-2">
                {skill.completedMissions} missions • {skill.xp} XP
              </p>
              <ProgressBar value={skill.currentXP} max={skill.xpForNext} size="sm" />
            </button>
          );
        })}
      </div>

      {activeSkill && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Branching Skill Tree Graph */}
          <Card className="lg:col-span-2 overflow-x-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <span>{activeSkill.icon}</span> {activeSkill.name} Mastery Tree
                </h2>
                <p className="text-xs text-text-muted">{activeSkill.description}</p>
              </div>
              <Badge variant="info" size="md">
                {activeSkill.currentXP} / {activeSkill.xpForNext} XP to Lvl {activeSkill.level + 1}
              </Badge>
            </div>

            <div
              className="py-6 px-2 transition-transform origin-top-left"
              style={{ transform: `scale(${zoom})` }}
            >
              <div className="flex flex-col items-center space-y-6">
                {activeSkill.nodes.map((node, idx) => {
                  const isCurrent = node.status === 'current';
                  const isDone = node.status === 'completed';
                  const isSelected = selectedNode?.id === node.id;

                  return (
                    <div key={node.id} className="flex flex-col items-center w-full max-w-md">
                      {idx > 0 && (
                        <div className="relative h-8 w-1 mb-1">
                          <div
                            className={`w-full h-full rounded-full ${
                              isDone
                                ? 'bg-gradient-to-b from-primary to-accent shadow-neon-purple-sm'
                                : isCurrent
                                ? 'bg-gradient-to-b from-primary/70 to-white/10 animate-pulse'
                                : 'bg-white/10'
                            }`}
                          />
                        </div>
                      )}

                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.03 }}
                        onClick={() => setSelectedNode(node)}
                        className={`w-full p-4 rounded-2xl border-2 text-left flex items-center justify-between gap-4 transition-all ${
                          isSelected ? 'ring-2 ring-accent/60' : ''
                        } ${
                          isDone
                            ? 'bg-primary/20 border-primary shadow-neon-purple-sm'
                            : isCurrent
                            ? 'bg-card-secondary border-accent/60 shadow-neon-cyan'
                            : 'bg-surface/60 border-white/10 opacity-65'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                              isDone
                                ? 'bg-primary text-white'
                                : isCurrent
                                ? 'bg-accent/20 text-accent border border-accent/40'
                                : 'bg-card text-text-muted'
                            }`}
                          >
                            {isDone ? <FiCheck /> : isCurrent ? <FiZap /> : <FiLock />}
                          </div>
                          <div>
                            <p className="text-xs font-label uppercase tracking-wider text-text-muted">
                              Tier {node.tier} • Lvl {node.requiredLevel}
                            </p>
                            <h4 className="font-bold text-sm">{node.title}</h4>
                            <p className="text-xs text-text-muted">{node.rewardText}</p>
                          </div>
                        </div>

                        <Badge
                          variant={isDone ? 'success' : isCurrent ? 'info' : 'default'}
                          size="sm"
                        >
                          {isDone ? 'Unlocked' : isCurrent ? 'Next' : `${node.xpRequired} XP`}
                        </Badge>
                      </motion.button>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* Selected Node Inspector */}
          <Card className="space-y-4 h-fit">
            <h3 className="text-lg font-bold">Node Details</h3>
            {selectedNode ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-surface border border-white/10 space-y-2">
                  <Badge variant={selectedNode.unlocked ? 'success' : 'default'} size="sm">
                    {selectedNode.status.toUpperCase()}
                  </Badge>
                  <h4 className="text-xl font-extrabold">{selectedNode.title}</h4>
                  <p className="text-sm text-text-muted">{selectedNode.description}</p>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between p-2.5 rounded-lg bg-surface/70">
                    <span className="text-text-muted">Required Skill Level</span>
                    <span className="font-bold">Level {selectedNode.requiredLevel}</span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-lg bg-surface/70">
                    <span className="text-text-muted">Required Skill XP</span>
                    <span className="font-bold text-accent">{selectedNode.xpRequired} XP</span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-lg bg-surface/70">
                    <span className="text-text-muted">Unlock Reward</span>
                    <span className="font-semibold text-neon-purple text-right">{selectedNode.rewardText}</span>
                  </div>
                </div>

                <div className="text-xs text-text-muted pt-2 border-t border-white/10">
                  Tip: Complete missions tagged in{' '}
                  <span className="text-text-main font-semibold">
                    {activeSkill.categories.join(', ')}
                  </span>{' '}
                  to advance this skill tree automatically!
                </div>
              </div>
            ) : (
              <p className="text-sm text-text-muted">Click any skill node to inspect requirements and rewards.</p>
            )}
          </Card>
        </div>
      )}
    </motion.div>
  );
};

export default SkillTree;
