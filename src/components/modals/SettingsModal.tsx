import React, { useState } from 'react';
import { X, Save, RotateCw, Loader2, Plus, Trash2, School, TrendingUp, ChevronUp, ChevronDown } from 'lucide-react';
import { UserProfile, AppSettings, SchoolNode, EventNode, EventType } from '../../types';
import { settingsService } from '../../services/settingsService';
import { apiService } from '../../services/apiService';
import { useTranslation } from '../../i18n';

interface SettingsModalProps {
  user: UserProfile;
  onClose: () => void;
  onSaved: (msg: string) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ user, onClose, onSaved }) => {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<AppSettings>(settingsService.getSettings());
  const [activeTab, setActiveTab] = useState<'milestones'>('milestones');
  const [isSaving, setIsSaving] = useState(false);
  const [expandedSchoolId, setExpandedSchoolId] = useState<string | null>(null);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      settingsService.saveSettings(settings, user.id);
      try { await apiService.syncUser(user); } catch (e) {}
      await apiService.saveCloudSettings(user.id, settings);
      onSaved(t('settings_saved'));
      onClose();
    } catch (err) {
      onSaved(t('settings_saved') + " (Local)");
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const addSchool = () => {
    const newSchool: SchoolNode = {
      id: `sch_${Date.now()}`,
      name: t('new_school'),
      order: settings.schools.length,
    };
    setSettings({ ...settings, schools: [...settings.schools, newSchool] });
    setExpandedSchoolId(newSchool.id);
  };

  const removeSchool = (id: string) => {
    setSettings({
      ...settings,
      schools: settings.schools.filter(s => s.id !== id),
      eventNodes: settings.eventNodes.filter(n => n.schoolId !== id),
    });
  };

  const addNode = (schoolId: string) => {
    const newNode: EventNode = {
      id: `node_${Date.now()}`,
      name: t('new_event'),
      type: EventType.HOMEWORK,
      order: settings.eventNodes.filter(n => n.schoolId === schoolId).length,
      schoolId,
    };
    setSettings({ ...settings, eventNodes: [...settings.eventNodes, newNode] });
  };

  const removeNode = (id: string) => {
    setSettings({ ...settings, eventNodes: settings.eventNodes.filter(n => n.id !== id) });
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white rounded-[2rem] w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div className="flex items-center gap-4">
            <img src={user.avatar} className="w-12 h-12 rounded-full border-2 border-white shadow-sm" alt="" />
            <div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight">{t('settings')}</h3>
              <p className="text-slate-500 text-xs">
                Configuring for <span className="text-indigo-600 font-bold">{user.nickname}</span>
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="flex border-b border-slate-100 overflow-x-auto whitespace-nowrap">
          <button
            onClick={() => setActiveTab('milestones')}
            className={`flex-1 py-4 px-6 font-bold text-sm flex items-center justify-center gap-2 border-b-2 transition-all ${
              activeTab === 'milestones'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-400'
            }`}
          >
            <TrendingUp size={18} />
            {t('milestone_manage')}
          </button>
        </div>

        <div className="p-8 overflow-y-auto flex-1 space-y-6">
          {activeTab === 'milestones' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-2">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                  {t('milestone_nodes')}
                </p>
                <button
                  onClick={addSchool}
                  className="flex items-center gap-1 text-indigo-600 font-bold text-xs hover:bg-indigo-50 px-3 py-1.5 rounded-lg"
                >
                  <School size={14} />
                  {t('add_school')}
                </button>
              </div>

              <div className="space-y-4">
                {settings.schools.map((school) => (
                  <div
                    key={school.id}
                    className="border border-slate-100 rounded-[1.5rem] overflow-hidden bg-slate-50/50"
                  >
                    <div className="flex items-center justify-between p-4 bg-white border-b border-slate-100">
                      <div className="flex items-center gap-3 flex-1">
                        <button
                          onClick={() => setExpandedSchoolId(expandedSchoolId === school.id ? null : school.id)}
                          className="text-slate-400 hover:text-indigo-600"
                        >
                          {expandedSchoolId === school.id ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                        </button>
                        <input
                          type="text"
                          value={school.name}
                          onChange={(e) => {
                            const newSchools = [...settings.schools];
                            const idx = newSchools.findIndex(s => s.id === school.id);
                            newSchools[idx].name = e.target.value;
                            setSettings({ ...settings, schools: newSchools });
                          }}
                          className="bg-transparent border-none font-black text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 rounded px-1"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => addNode(school.id)}
                          className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-xl"
                        >
                          <Plus size={18} />
                        </button>
                        <button
                          onClick={() => removeSchool(school.id)}
                          className="p-2 text-rose-400 hover:bg-rose-50 rounded-xl"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>

                    {expandedSchoolId === school.id && (
                      <div className="p-4 space-y-2 animate-in slide-in-from-top-2 duration-300">
                        {settings.eventNodes
                          .filter(n => n.schoolId === school.id)
                          .map((node, nIdx) => (
                            <div
                              key={node.id}
                              className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100 group"
                            >
                              <input
                                type="text"
                                value={node.name}
                                onChange={(e) => {
                                  const newNodes = [...settings.eventNodes];
                                  const idx = newNodes.findIndex(n => n.id === node.id);
                                  newNodes[idx].name = e.target.value;
                                  setSettings({ ...settings, eventNodes: newNodes });
                                }}
                                className="flex-1 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500"
                              />
                              <select
                                value={node.type}
                                onChange={(e) => {
                                  const newNodes = [...settings.eventNodes];
                                  const idx = newNodes.findIndex(n => n.id === node.id);
                                  newNodes[idx].type = e.target.value as EventType;
                                  setSettings({ ...settings, eventNodes: newNodes });
                                }}
                                className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-[10px] outline-none"
                              >
                                {Object.values(EventType).map(et => (
                                  <option key={et} value={et}>{et}</option>
                                ))}
                              </select>
                              <button
                                onClick={() => removeNode(node.id)}
                                className="p-2 text-slate-300 hover:text-rose-600"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ))}

                        {settings.eventNodes.filter(n => n.schoolId === school.id).length === 0 && (
                          <p className="text-center text-[10px] text-slate-400 py-4 italic">
                            {t('no_nodes_yet')}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-8 bg-slate-50 flex gap-4">
          <button
            onClick={() => {
              settingsService.reset();
              setSettings(settingsService.getSettings());
              onSaved(t('reset_settings'));
            }}
            className="px-6 py-3 rounded-xl border border-slate-200 text-slate-500 font-bold hover:bg-slate-100"
          >
            <RotateCw size={18} />
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg disabled:opacity-70"
          >
            {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
            {t('save_settings')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
