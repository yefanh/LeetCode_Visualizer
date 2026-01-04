"use client";

import React from 'react';
import { ChevronDown, ChevronRight, Plus, Pencil, Trash2 } from 'lucide-react';

import { ALGORITHM_TYPES } from '../utils/algorithmTypes';
import { useVisualizerStore } from '../stores/visualizer-store';
import { useShallow } from 'zustand/react/shallow';

import { Button } from '@/components/ui/button';

interface SidebarProps {
  selectedTypeId: string;
  onSelectType: (typeId: string) => void;
  collapsed?: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ selectedTypeId, onSelectType, collapsed = false }) => {
  const {
    problemsByType,
    selectedProblemIdByType,
    selectProblem,
    addProblem,
    renameProblem,
    deleteProblem,
  } = useVisualizerStore(
    useShallow((s) => ({
      problemsByType: s.problemsByType,
      selectedProblemIdByType: s.selectedProblemIdByType,
      selectProblem: s.selectProblem,
      addProblem: s.addProblem,
      renameProblem: s.renameProblem,
      deleteProblem: s.deleteProblem,
    })),
  );

  const [expandedTypeId, setExpandedTypeId] = React.useState<string>(selectedTypeId);
  const [editingProblemId, setEditingProblemId] = React.useState<string | null>(null);
  const [editingTitle, setEditingTitle] = React.useState<string>('');

  React.useEffect(() => {
    setExpandedTypeId(selectedTypeId);
  }, [selectedTypeId]);

  const startRename = (problemId: string, currentTitle: string) => {
    setEditingProblemId(problemId);
    setEditingTitle(currentTitle);
  };

  const commitRename = () => {
    if (!editingProblemId) return;
    renameProblem(editingProblemId, editingTitle);
    setEditingProblemId(null);
    setEditingTitle('');
  };

  const cancelRename = () => {
    setEditingProblemId(null);
    setEditingTitle('');
  };

  return (
    <aside className={`flex h-full flex-col border-r border-slate-700 bg-slate-900 ${collapsed ? 'w-16' : 'w-72'}`}>
      <div className="flex-1 py-2 overflow-y-auto">
        {ALGORITHM_TYPES.map((type) => {
          const isSelected = selectedTypeId === type.id;
          const isExpanded = expandedTypeId === type.id && !collapsed;
          const problems = problemsByType[type.id] || [];
          const selectedProblemId = selectedProblemIdByType[type.id];

          return (
            <div key={type.id} className="mx-2 mb-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onSelectType(type.id);
                    if (!collapsed) setExpandedTypeId((prev) => (prev === type.id ? '' : type.id));
                  }}
                  title={collapsed ? type.title : undefined}
                  className={
                    `flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors text-left ` +
                    (isSelected ? 'bg-slate-800 text-white' : 'text-slate-200 hover:bg-slate-800/60')
                  }
                >
                  <span className={collapsed ? 'sr-only' : ''}>{type.title}</span>
                  {collapsed && (
                    <span className="flex h-8 w-full items-center justify-center text-xs font-semibold">
                      {type.title
                        .split(/\s+/)
                        .filter(Boolean)
                        .map((w) => w[0]?.toUpperCase())
                        .join('')
                        .slice(0, 3)}
                    </span>
                  )}
                </button>

                {!collapsed && (
                  <button
                    onClick={() => setExpandedTypeId((prev) => (prev === type.id ? '' : type.id))}
                    className="p-2 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                    title={isExpanded ? 'Collapse' : 'Expand'}
                    aria-label={isExpanded ? 'Collapse' : 'Expand'}
                  >
                    {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </button>
                )}
              </div>

              {isExpanded && (
                <div className="mt-2 rounded-lg border border-slate-700 bg-slate-950/30">
                  <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Problems</div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => addProblem({ typeId: type.id })}
                      title="Add a new problem under this type"
                      className="h-7 px-2"
                    >
                      <Plus size={14} />
                      Add
                    </Button>
                  </div>

                  <div className="py-1">
                    {problems.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-slate-500">No problems yet.</div>
                    ) : (
                      problems.map((p) => {
                        const isProblemSelected = isSelected && selectedProblemId === p.id;
                        const isEditing = editingProblemId === p.id;

                        return (
                          <div
                            key={p.id}
                            className={
                              `group flex items-center gap-2 px-2 py-1 mx-1 rounded-md ` +
                              (isProblemSelected ? 'bg-slate-800' : 'hover:bg-slate-800/60')
                            }
                          >
                            {isEditing ? (
                              <input
                                autoFocus
                                value={editingTitle}
                                onChange={(e) => setEditingTitle(e.target.value)}
                                onBlur={commitRename}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitRename();
                                  if (e.key === 'Escape') cancelRename();
                                }}
                                className="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-slate-100 outline-none focus:ring-2 focus:ring-blue-500"
                              />
                            ) : (
                              <button
                                onClick={() => {
                                  onSelectType(type.id);
                                  selectProblem(p.id);
                                }}
                                className={
                                  `flex-1 text-left text-xs px-2 py-1 rounded ` +
                                  (isProblemSelected ? 'text-white font-semibold' : 'text-slate-200')
                                }
                                title={p.title}
                              >
                                <span className="truncate block">{p.title}</span>
                              </button>
                            )}

                            {!isEditing && (
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() => startRename(p.id, p.title)}
                                  className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-slate-200"
                                  title="Rename"
                                  aria-label="Rename"
                                >
                                  <Pencil size={14} />
                                </button>
                                <button
                                  onClick={() => {
                                    if (confirm(`Delete problem "${p.title}"?`)) deleteProblem(p.id);
                                  }}
                                  className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-red-300"
                                  title="Delete"
                                  aria-label="Delete"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};

export default Sidebar;
