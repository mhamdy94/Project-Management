import { useState } from 'react';
import {
  Star,
  Plus,
  Search,

  Award,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Trash2,
  BarChart3,
  Settings2,
  RotateCcw,
  Save,
} from 'lucide-react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import Header from '../components/layout/Header';
import Modal from '../components/ui/Modal';
import Avatar from '../components/ui/Avatar';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/helpers';
import { getCriteriaForRole, getRoleCategoryLabel } from '../utils/evaluationCriteria';
import {
  ALL_ROLE_CATEGORIES,
  ROLE_CATEGORY_LABELS,
  BUILTIN_CRITERIA,
  getEffectiveCriteria,
  updateCriteriaForCategory,
  resetCriteriaForCategory,
  loadCustomCriteria,
  type EvalCriterion,
  type RoleCategory,
} from '../utils/evaluationCriteria';

function StarRating({ value, onChange, readonly = false }: {
  value: number;
  onChange?: (v: number) => void;
  readonly?: boolean;
}) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => onChange?.(star)}
          className={`${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110'} transition-transform`}
        >
          <Star
            size={readonly ? 14 : 20}
            className={star <= value ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}
          />
        </button>
      ))}
    </div>
  );
}

function RatingBadge({ rating }: { rating: number }) {
  const color = rating >= 4 ? 'bg-green-100 text-green-700' :
    rating >= 3 ? 'bg-blue-100 text-blue-700' :
    rating >= 2 ? 'bg-amber-100 text-amber-700' :
    'bg-red-100 text-red-700';
  return (
    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${color}`}>
      {rating.toFixed(1)}
    </span>
  );
}

export default function Evaluations() {
  const { state, getEvaluationsByMember, getEvaluationSummary, apiAddEvaluation, apiDeleteEvaluation } = useApp();
  const { currentUser, hasPermission } = useAuth();
  const { teamMembers } = state;
  const canManage = hasPermission('manage_team');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [expandedEvalId, setExpandedEvalId] = useState<string | null>(null);

  const [form, setForm] = useState({
    memberId: '',
    period: 'Q1 2026',
    quality: 3,
    timeliness: 3,
    collaboration: 3,
    communication: 3,
    initiative: 3,
    strengths: '',
    improvements: '',
    comments: '',
  });

  // Criteria management state
  const [isCriteriaModalOpen, setIsCriteriaModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<RoleCategory>('developer');
  const [editingCriteria, setEditingCriteria] = useState<EvalCriterion[]>([]);
  const [criteriaVersion, setCriteriaVersion] = useState(0); // force re-render after save

  const filteredMembers = teamMembers.filter((m) =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedMember = teamMembers.find((m) => m.id === selectedMemberId);
  const memberEvals = selectedMemberId ? getEvaluationsByMember(selectedMemberId) : [];
  const memberSummary = selectedMemberId ? getEvaluationSummary(selectedMemberId) : undefined;

  // Role-based criteria for selected member (re-evaluated when criteriaVersion changes)
  const selectedMemberCriteria = criteriaVersion >= 0 ? getCriteriaForRole(selectedMember?.role || '') : [];
  const selectedRoleCategory = getRoleCategoryLabel(selectedMember?.role || '');

  // Radar chart data for selected member
  const radarData = memberSummary ? selectedMemberCriteria.map((c) => {
    const keyMap: Record<string, number> = {
      quality: memberSummary.avgQuality,
      timeliness: memberSummary.avgTimeliness,
      collaboration: memberSummary.avgCollaboration,
      communication: memberSummary.avgCommunication,
      initiative: memberSummary.avgInitiative,
    };
    return { criterion: c.label, value: keyMap[c.key] };
  }) : [];

  // Team comparison chart
  const teamComparisonData = teamMembers.map((m) => {
    const summary = getEvaluationSummary(m.id);
    return {
      name: m.name.split(' ')[0],
      rating: summary?.avgRating || 0,
    };
  }).filter((d) => d.rating > 0);

  const openCreateModal = (memberId?: string) => {
    setForm({
      memberId: memberId || '',
      period: 'Q1 2026',
      quality: 3,
      timeliness: 3,
      collaboration: 3,
      communication: 3,
      initiative: 3,
      strengths: '',
      improvements: '',
      comments: '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.memberId) return;

    await apiAddEvaluation({
      memberId: form.memberId,
      evaluatorName: currentUser?.name || 'Unknown',
      period: form.period,
      quality: form.quality,
      timeliness: form.timeliness,
      collaboration: form.collaboration,
      communication: form.communication,
      initiative: form.initiative,
      strengths: form.strengths,
      improvements: form.improvements,
      comments: form.comments,
    });
    setIsModalOpen(false);
  };

  const handleDelete = async (evalId: string) => {
    if (window.confirm('Delete this evaluation?')) {
      await apiDeleteEvaluation(evalId);
    }
  };

  // Criteria management handlers
  const openCriteriaModal = () => {
    const criteria = getEffectiveCriteria(selectedCategory);
    setEditingCriteria(criteria.map((c) => ({ ...c })));
    setIsCriteriaModalOpen(true);
  };

  const switchCategory = (cat: RoleCategory) => {
    setSelectedCategory(cat);
    const criteria = getEffectiveCriteria(cat);
    setEditingCriteria(criteria.map((c) => ({ ...c })));
  };

  const updateCriterionField = (index: number, field: keyof EvalCriterion, value: string) => {
    setEditingCriteria((prev) => prev.map((c, i) => (i === index ? { ...c, [field]: value } : c)));
  };

  const saveCriteria = () => {
    updateCriteriaForCategory(selectedCategory, editingCriteria);
    setCriteriaVersion((v) => v + 1);
    setIsCriteriaModalOpen(false);
  };

  const resetCategory = () => {
    if (window.confirm(`Reset "${ROLE_CATEGORY_LABELS[selectedCategory]}" criteria to defaults?`)) {
      resetCriteriaForCategory(selectedCategory);
      setEditingCriteria(BUILTIN_CRITERIA[selectedCategory].map((c) => ({ ...c })));
      setCriteriaVersion((v) => v + 1);
    }
  };

  const isCustomized = (cat: RoleCategory): boolean => {
    const custom = loadCustomCriteria();
    return cat in custom;
  };

  return (
    <div className="min-h-screen">
      <Header title="Team Evaluations" subtitle="Evaluate team member performance and track growth" />

      <div className="p-4 sm:p-6 lg:p-10">
        {/* Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-8">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search members..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9! pr-4! py-2! bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 w-full sm:w-64"
            />
          </div>
          {canManage && (
            <div className="flex items-center gap-3">
              <button
                onClick={openCriteriaModal}
                className="flex items-center gap-2 px-4! py-2.5! bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium shadow-sm"
              >
                <Settings2 size={16} />
                Manage Criteria
              </button>
              <button
                onClick={() => openCreateModal()}
                className="flex items-center gap-2 px-4! py-2.5! bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium shadow-sm"
              >
                <Plus size={16} />
                New Evaluation
              </button>
            </div>
          )}
        </div>

        {/* Team Comparison Chart */}
        {teamComparisonData.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-8 mb-8">
            <h3 className="text-base font-semibold text-slate-900 mb-6">
              <BarChart3 size={16} className="inline mr-2" />
              Team Rating Comparison
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={teamComparisonData} barSize={32}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis domain={[0, 5]} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                <Bar dataKey="rating" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Avg Rating" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-8">
          {/* Members List */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">Team Members</h3>
            {filteredMembers.map((member) => {
              const summary = getEvaluationSummary(member.id);
              const evalCount = getEvaluationsByMember(member.id).length;
              return (
                <div
                  key={member.id}
                  onClick={() => setSelectedMemberId(member.id)}
                  className={`bg-white rounded-xl border p-5 cursor-pointer transition-all hover:shadow-md ${
                    selectedMemberId === member.id
                      ? 'border-blue-400 shadow-md ring-1 ring-blue-400/30'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <Avatar initials={member.avatar} size="md" />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-slate-900">{member.name}</h4>
                      <p className="text-xs text-slate-500">{member.role}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {summary ? (
                          <>
                            <StarRating value={Math.round(summary.avgRating)} readonly />
                            <RatingBadge rating={summary.avgRating} />
                          </>
                        ) : (
                          <span className="text-[11px] text-slate-400">No evaluations yet</span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] text-slate-400">{evalCount} eval{evalCount !== 1 ? 's' : ''}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Member Detail + Evaluations */}
          <div className="lg:col-span-2 space-y-6">
            {selectedMember ? (
              <>
                {/* Member Info + Rating Summary */}
                <div className="bg-white rounded-xl border border-slate-200 p-8">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-4">
                      <Avatar initials={selectedMember.avatar} size="lg" />
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">{selectedMember.name}</h3>
                        <p className="text-sm text-slate-500">{selectedMember.role} · {selectedMember.department}</p>
                        <span className="text-[11px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-medium mt-1 inline-block">
                          {selectedRoleCategory} criteria
                        </span>
                      </div>
                    </div>
                    {canManage && (
                      <button
                        onClick={() => openCreateModal(selectedMember.id)}
                        className="flex items-center gap-2 px-4! py-2! bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm font-medium"
                      >
                        <Plus size={14} />
                        Add Evaluation
                      </button>
                    )}
                  </div>

                  {memberSummary ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {/* Rating Stats */}
                      <div>
                        <div className="flex items-center gap-3 mb-6">
                          <div className="text-4xl font-bold text-slate-900">{memberSummary.avgRating.toFixed(1)}</div>
                          <div>
                            <StarRating value={Math.round(memberSummary.avgRating)} readonly />
                            <p className="text-xs text-slate-400 mt-1">
                              Based on {memberSummary.evaluationCount} evaluation{memberSummary.evaluationCount !== 1 ? 's' : ''}
                            </p>
                          </div>
                        </div>
                        <div className="space-y-3">
                          {selectedMemberCriteria.map((criterion) => {
                            const keyMap: Record<string, number> = {
                              quality: memberSummary.avgQuality,
                              timeliness: memberSummary.avgTimeliness,
                              collaboration: memberSummary.avgCollaboration,
                              communication: memberSummary.avgCommunication,
                              initiative: memberSummary.avgInitiative,
                            };
                            const value = keyMap[criterion.key];
                            return (
                              <div key={criterion.key} className="flex items-center gap-3">
                                <span className="text-xs text-slate-600 w-36 flex items-center gap-1">
                                  <span>{criterion.icon}</span>
                                  {criterion.label}
                                </span>
                                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-amber-400 rounded-full transition-all"
                                    style={{ width: `${(value / 5) * 100}%` }}
                                  />
                                </div>
                                <span className="text-xs font-semibold text-slate-700 w-8 text-right">{value.toFixed(1)}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Radar Chart */}
                      <div>
                        <ResponsiveContainer width="100%" height={250}>
                          <RadarChart data={radarData}>
                            <PolarGrid stroke="#e2e8f0" />
                            <PolarAngleAxis dataKey="criterion" tick={{ fontSize: 11, fill: '#64748b' }} />
                            <PolarRadiusAxis domain={[0, 5]} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                            <Radar
                              dataKey="value"
                              stroke="#f59e0b"
                              fill="#f59e0b"
                              fillOpacity={0.25}
                              strokeWidth={2}
                            />
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Award size={40} className="mx-auto text-slate-300 mb-3" />
                      <p className="text-sm text-slate-400">No evaluations yet for this member</p>
                      {canManage && (
                        <button
                          onClick={() => openCreateModal(selectedMember.id)}
                          className="mt-3 text-sm text-blue-500 hover:text-blue-600"
                        >
                          Create first evaluation →
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Evaluation History */}
                {memberEvals.length > 0 && (
                  <div className="bg-white rounded-xl border border-slate-200 p-8">
                    <h4 className="text-base font-semibold text-slate-900 mb-5">
                      <MessageSquare size={16} className="inline mr-2" />
                      Evaluation History
                    </h4>
                    <div className="space-y-4">
                      {memberEvals.map((ev) => (
                        <div key={ev.id} className="border border-slate-100 rounded-lg p-5">
                          <div
                            className="flex items-center justify-between cursor-pointer"
                            onClick={() => setExpandedEvalId(expandedEvalId === ev.id ? null : ev.id)}
                          >
                            <div className="flex items-center gap-3">
                              <RatingBadge rating={ev.overallRating} />
                              <div>
                                <span className="text-sm font-medium text-slate-800">{ev.period}</span>
                                <span className="text-xs text-slate-400 ml-2">
                                  by {ev.evaluatorName} · {formatDate(ev.createdAt)}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <StarRating value={Math.round(ev.overallRating)} readonly />
                              {expandedEvalId === ev.id ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                            </div>
                          </div>
                          {expandedEvalId === ev.id && (
                            <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                                {selectedMemberCriteria.map((c) => {
                                  const valMap: Record<string, number> = {
                                    quality: ev.quality,
                                    timeliness: ev.timeliness,
                                    collaboration: ev.collaboration,
                                    communication: ev.communication,
                                    initiative: ev.initiative,
                                  };
                                  return (
                                    <div key={c.key} className="text-center">
                                      <p className="text-[10px] text-slate-400 mb-1">{c.icon} {c.label}</p>
                                      <p className="text-lg font-bold text-slate-700">{valMap[c.key]}</p>
                                    </div>
                                  );
                                })}
                              </div>
                              {ev.strengths && (
                                <div>
                                  <p className="text-xs font-medium text-green-700 mb-1">💪 Strengths</p>
                                  <p className="text-xs text-slate-600">{ev.strengths}</p>
                                </div>
                              )}
                              {ev.improvements && (
                                <div>
                                  <p className="text-xs font-medium text-amber-700 mb-1">📈 Areas for Improvement</p>
                                  <p className="text-xs text-slate-600">{ev.improvements}</p>
                                </div>
                              )}
                              {ev.comments && (
                                <div>
                                  <p className="text-xs font-medium text-blue-700 mb-1">💬 Comments</p>
                                  <p className="text-xs text-slate-600">{ev.comments}</p>
                                </div>
                              )}
                              {canManage && (
                                <div className="flex justify-end">
                                  <button
                                    onClick={() => handleDelete(ev.id)}
                                    className="flex items-center gap-1 text-xs text-red-500 hover:text-red-600"
                                  >
                                    <Trash2 size={12} /> Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 p-16 text-center">
                <Award size={48} className="mx-auto text-slate-300 mb-4" />
                <p className="text-sm text-slate-400">Select a team member to view their evaluation details</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Evaluation Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="New Team Evaluation"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Team Member *</label>
              <select
                required
                value={form.memberId}
                onChange={(e) => setForm({ ...form, memberId: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              >
                <option value="">Select member...</option>
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Evaluation Period *</label>
              <select
                required
                value={form.period}
                onChange={(e) => setForm({ ...form, period: e.target.value })}
                className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              >
                <option value="Q1 2026">Q1 2026</option>
                <option value="Q2 2026">Q2 2026</option>
                <option value="Q3 2026">Q3 2026</option>
                <option value="Q4 2026">Q4 2026</option>
                <option value="Annual 2026">Annual 2026</option>
              </select>
            </div>
          </div>

          <div className="bg-slate-50 rounded-lg p-5 space-y-4">
            {(() => {
              const formMember = teamMembers.find((m) => m.id === form.memberId);
              const formCriteria = getCriteriaForRole(formMember?.role || '');
              const roleCategory = formMember ? getRoleCategoryLabel(formMember.role) : null;
              return (
                <>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-semibold text-slate-700">Performance Criteria (1-5 stars)</h4>
                    {roleCategory && (
                      <span className="text-[11px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-medium">
                        {roleCategory}
                      </span>
                    )}
                  </div>
                  {formCriteria.map((criterion) => (
                    <div key={criterion.key} className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-700">{criterion.icon} {criterion.label}</p>
                        <p className="text-[11px] text-slate-400">{criterion.desc}</p>
                      </div>
                      <StarRating
                        value={form[criterion.key as keyof typeof form] as number}
                        onChange={(v) => setForm({ ...form, [criterion.key]: v })}
                      />
                    </div>
                  ))}
                </>
              );
            })()}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Strengths</label>
            <textarea
              rows={2}
              value={form.strengths}
              onChange={(e) => setForm({ ...form, strengths: e.target.value })}
              className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 resize-none"
              placeholder="What does this member excel at?"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Areas for Improvement</label>
            <textarea
              rows={2}
              value={form.improvements}
              onChange={(e) => setForm({ ...form, improvements: e.target.value })}
              className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 resize-none"
              placeholder="Where can they improve?"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Additional Comments</label>
            <textarea
              rows={2}
              value={form.comments}
              onChange={(e) => setForm({ ...form, comments: e.target.value })}
              className="w-full px-3! py-2! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 resize-none"
              placeholder="Any other observations or feedback..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-5 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4! py-2! text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6! py-2! bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600 transition-colors"
            >
              Submit Evaluation
            </button>
          </div>
        </form>
      </Modal>

      {/* Criteria Management Modal */}
      <Modal
        isOpen={isCriteriaModalOpen}
        onClose={() => setIsCriteriaModalOpen(false)}
        title="Manage Evaluation Criteria"
        size="xl"
      >
        <div className="space-y-5">
          {/* Role Category Tabs */}
          <div className="flex flex-wrap gap-2">
            {ALL_ROLE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => switchCategory(cat)}
                className={`px-3! py-1.5! text-xs font-medium rounded-lg transition-colors ${
                  selectedCategory === cat
                    ? 'bg-blue-500 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {ROLE_CATEGORY_LABELS[cat]}
                {isCustomized(cat) && (
                  <span className="ml-1.5 w-1.5 h-1.5 bg-amber-400 rounded-full inline-block" title="Customized" />
                )}
              </button>
            ))}
          </div>

          <p className="text-xs text-slate-400">
            Each role category has 5 criteria mapped to the fixed rating keys (quality, timeliness, collaboration, communication, initiative).
            Customize labels, descriptions, and icons per role.
          </p>

          {/* Criteria Editor */}
          <div className="space-y-4">
            {editingCriteria.map((criterion, idx) => (
              <div key={criterion.key} className="bg-slate-50 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono bg-slate-200 text-slate-600 px-2 py-0.5 rounded">{criterion.key}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr_1fr] gap-3 items-start">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">Icon</label>
                    <input
                      type="text"
                      value={criterion.icon}
                      maxLength={4}
                      onChange={(e) => updateCriterionField(idx, 'icon', e.target.value)}
                      className="w-16 px-2! py-1.5! border border-slate-200 rounded-lg text-center text-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">Label</label>
                    <input
                      type="text"
                      value={criterion.label}
                      onChange={(e) => updateCriterionField(idx, 'label', e.target.value)}
                      className="w-full px-3! py-1.5! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                      placeholder="Criterion label"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">Description</label>
                    <input
                      type="text"
                      value={criterion.desc}
                      onChange={(e) => updateCriterionField(idx, 'desc', e.target.value)}
                      className="w-full px-3! py-1.5! border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                      placeholder="Short description"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-5 border-t border-slate-200">
            <button
              type="button"
              onClick={resetCategory}
              className="flex items-center gap-2 px-4! py-2! text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <RotateCcw size={14} />
              Reset to Defaults
            </button>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setIsCriteriaModalOpen(false)}
                className="px-4! py-2! text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveCriteria}
                className="flex items-center gap-2 px-6! py-2! bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600 transition-colors"
              >
                <Save size={14} />
                Save Criteria
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
