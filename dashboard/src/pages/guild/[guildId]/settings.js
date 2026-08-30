import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Settings, Shield, Hash, FileCode, Star, Save, Check } from 'lucide-react';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardDescription } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Tabs } from '../../../components/ui/Tabs';
import { useToast } from '../../../components/ui/Toast';
import api from '../../../lib/api';

export default function SettingsPage() {
  const router = useRouter();
  const { guildId } = router.query;
  const { success, error } = useToast();

  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [settings, setSettings] = useState({
    ticketCategory: '',
    logChannelId: '',
    transcriptChannelId: '',
    staffRoleIds: [],
    adminRoleIds: [],
    globalTicketLimit: 3,
    cooldownMinutes: 5,
    enableFeedback: true,
  });

  const [channels, setChannels] = useState({ textChannels: [], categories: [] });
  const [roles, setRoles] = useState([]);

  useEffect(() => {
    async function loadData() {
      if (!guildId) return;
      try {
        const [settingsRes, channelsRes, rolesRes] = await Promise.all([
          api.get(`/settings/guild/${guildId}`),
          api.get(`/guilds/${guildId}/channels`),
          api.get(`/guilds/${guildId}/roles`),
        ]);

        if (settingsRes.data?.settings) {
          setSettings(settingsRes.data.settings);
        }
        setChannels(channelsRes.data || { textChannels: [], categories: [] });
        setRoles(rolesRes.data?.roles || []);
      } catch (err) {
        console.error('Failed to load settings:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [guildId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/settings/guild/${guildId}`, settings);
      success('Server settings saved successfully!');
    } catch (err) {
      error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const toggleStaffRole = (roleId) => {
    const current = settings.staffRoleIds || [];
    if (current.includes(roleId)) {
      setSettings({ ...settings, staffRoleIds: current.filter((id) => id !== roleId) });
    } else {
      setSettings({ ...settings, staffRoleIds: [...current, roleId] });
    }
  };

  const tabs = [
    { id: 'general', label: 'General & Limits', icon: Settings },
    { id: 'roles', label: 'Staff Roles & Perms', icon: Shield },
    { id: 'logging', label: 'Logs & Transcripts', icon: Hash },
    { id: 'feedback', label: 'Customer Feedback', icon: Star },
  ];

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Server Settings</h1>
          <p className="text-xs text-text-secondary mt-1">
            Configure global bot rules, staff role permissions, logging channels, and feedback options.
          </p>
        </div>

        <Button size="sm" onClick={handleSave} loading={saving} icon={Save}>
          Save Changes
        </Button>
      </div>

      {/* Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* 1. General Tab */}
      {activeTab === 'general' && (
        <Card className="max-w-3xl space-y-5">
          <CardHeader>
            <CardTitle>General Ticket Configurations</CardTitle>
            <CardDescription>Global limits and categories applied across all panels.</CardDescription>
          </CardHeader>

          <div className="space-y-4 text-xs">
            <Select
              label="Default Ticket Category Channel"
              value={settings.ticketCategory || ''}
              onChange={(e) => setSettings({ ...settings, ticketCategory: e.target.value })}
              options={[
                { label: 'None (Root Category)', value: '' },
                ...channels.categories.map((c) => ({ label: `📁 ${c.name}`, value: c.id })),
              ]}
              helperText="Tickets will be created inside this Discord category by default"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Global Open Ticket Limit Per User"
                type="number"
                value={settings.globalTicketLimit || 3}
                onChange={(e) =>
                  setSettings({ ...settings, globalTicketLimit: parseInt(e.target.value, 10) || 1 })
                }
                helperText="Maximum concurrent active tickets a single member can have open"
              />

              <Input
                label="Cooldown Between Tickets (Minutes)"
                type="number"
                value={settings.cooldownMinutes || 0}
                onChange={(e) =>
                  setSettings({ ...settings, cooldownMinutes: parseInt(e.target.value, 10) || 0 })
                }
                helperText="Time a user must wait after closing a ticket before opening another"
              />
            </div>
          </div>
        </Card>
      )}

      {/* 2. Roles & Permissions Tab */}
      {activeTab === 'roles' && (
        <Card className="max-w-3xl space-y-5">
          <CardHeader>
            <CardTitle>Authorized Staff & Admin Roles</CardTitle>
            <CardDescription>Members holding these roles gain full ticket view, claim, and close permissions.</CardDescription>
          </CardHeader>

          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-96 overflow-y-auto pr-1">
              {roles.map((role) => {
                const isSelected = (settings.staffRoleIds || []).includes(role.id);
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => toggleStaffRole(role.id)}
                    className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-primary/10 border-primary/50 text-text-primary'
                        : 'bg-surface-secondary border-border text-text-secondary hover:border-border-light'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: role.color !== '#000000' ? role.color : '#94A3B8' }}
                      />
                      <span className="font-semibold truncate">{role.name}</span>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-primary shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>
      )}

      {/* 3. Logging & Transcripts Tab */}
      {activeTab === 'logging' && (
        <Card className="max-w-3xl space-y-5">
          <CardHeader>
            <CardTitle>Audit Log & Transcript Channels</CardTitle>
            <CardDescription>Designate channels where ticket lifecycle events and transcripts are posted.</CardDescription>
          </CardHeader>

          <div className="space-y-4 text-xs">
            <Select
              label="Staff Action & Audit Log Channel"
              value={settings.logChannelId || ''}
              onChange={(e) => setSettings({ ...settings, logChannelId: e.target.value })}
              options={[
                { label: 'Disabled (No logging)', value: '' },
                ...channels.textChannels.map((c) => ({ label: `# ${c.name}`, value: c.id })),
              ]}
              helperText="Logs when tickets are opened, claimed, closed, transferred, or deleted"
            />

            <Select
              label="HTML Transcript Archive Channel"
              value={settings.transcriptChannelId || ''}
              onChange={(e) => setSettings({ ...settings, transcriptChannelId: e.target.value })}
              options={[
                { label: 'Disabled (No transcript archive)', value: '' },
                ...channels.textChannels.map((c) => ({ label: `# ${c.name}`, value: c.id })),
              ]}
              helperText="Sends complete HTML transcript files upon ticket closure"
            />
          </div>
        </Card>
      )}

      {/* 4. Feedback Tab */}
      {activeTab === 'feedback' && (
        <Card className="max-w-3xl space-y-5">
          <CardHeader>
            <CardTitle>Customer Satisfaction Feedback</CardTitle>
            <CardDescription>Collect 1-5 star ratings and reviews when tickets are resolved.</CardDescription>
          </CardHeader>

          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between p-4 rounded-xl bg-surface-secondary border border-border">
              <div>
                <span className="font-semibold text-text-primary block">Enable Star Rating on Close</span>
                <span className="text-[11px] text-text-muted mt-0.5 block">
                  Prompts users with ⭐ buttons when a staff member closes their ticket.
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.enableFeedback}
                onChange={(e) => setSettings({ ...settings, enableFeedback: e.target.checked })}
                className="w-5 h-5 rounded bg-surface border-border text-primary focus:ring-primary"
              />
            </div>
          </div>
        </Card>
      )}
    </DashboardLayout>
  );
}
