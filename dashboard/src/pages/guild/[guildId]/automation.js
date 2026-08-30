import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Cpu, Clock, AlertTriangle, Trash2, Bell, Check, Save } from 'lucide-react';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardDescription } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { useToast } from '../../../components/ui/Toast';
import api from '../../../lib/api';

export default function AutomationPage() {
  const router = useRouter();
  const { guildId } = router.query;
  const { success, error } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState({
    autoClose: {
      enabled: true,
      inactivityHours: 24,
      warningHours: 23,
    },
    autoDelete: {
      enabled: true,
      autoDeleteMinutes: 5,
    },
    sla: {
      enabled: true,
      slaResponseMinutes: 30,
    },
  });

  useEffect(() => {
    async function load() {
      if (!guildId) return;
      try {
        const res = await api.get(`/automation/guild/${guildId}`);
        setConfig(res.data);
      } catch (err) {
        console.error('Failed to load automation settings:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [guildId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/automation/guild/${guildId}`, config);
      success('Automation & SLA settings saved successfully!');
    } catch (err) {
      error('Failed to save automation settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Automation & SLA</h1>
          <p className="text-xs text-text-secondary mt-1">
            Automate ticket inactivity auto-closing, post-close channel deletion, and staff SLA alert triggers.
          </p>
        </div>

        <Button size="sm" onClick={handleSave} loading={saving} icon={Save}>
          Save Automation Rules
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* 1. Inactivity Auto-Close */}
        <Card className="flex flex-col justify-between">
          <div>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                <CardTitle>Inactivity Auto-Close</CardTitle>
              </div>
            </CardHeader>

            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-surface-secondary border border-border">
                <span className="font-semibold text-text-primary">Enable Auto-Close</span>
                <input
                  type="checkbox"
                  checked={config.autoClose?.enabled}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      autoClose: { ...config.autoClose, enabled: e.target.checked },
                    })
                  }
                  className="w-4 h-4 rounded bg-surface border-border text-primary focus:ring-primary"
                />
              </div>

              <Input
                label="Inactivity Duration (Hours)"
                type="number"
                value={config.autoClose?.inactivityHours}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    autoClose: { ...config.autoClose, inactivityHours: e.target.value },
                  })
                }
                helperText="Auto-close ticket if no user replies for this duration"
              />

              <Input
                label="Warning Before Close (Hours)"
                type="number"
                value={config.autoClose?.warningHours}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    autoClose: { ...config.autoClose, warningHours: e.target.value },
                  })
                }
                helperText="Send a reminder ping to the ticket creator before closing"
              />
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-border/80 text-[11px] text-text-muted">
            ⚡ Runs continuously in the background every 2 minutes.
          </div>
        </Card>

        {/* 2. Closed Ticket Auto-Delete */}
        <Card className="flex flex-col justify-between">
          <div>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-danger" />
                <CardTitle>Closed Auto-Delete</CardTitle>
              </div>
            </CardHeader>

            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-surface-secondary border border-border">
                <span className="font-semibold text-text-primary">Enable Auto-Delete</span>
                <input
                  type="checkbox"
                  checked={config.autoDelete?.enabled}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      autoDelete: { ...config.autoDelete, enabled: e.target.checked },
                    })
                  }
                  className="w-4 h-4 rounded bg-surface border-border text-primary focus:ring-primary"
                />
              </div>

              <Input
                label="Delete Delay (Minutes)"
                type="number"
                value={config.autoDelete?.autoDeleteMinutes}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    autoDelete: { ...config.autoDelete, autoDeleteMinutes: e.target.value },
                  })
                }
                helperText="Permanently remove ticket channel after being closed (0 to disable)"
              />
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-border/80 text-[11px] text-text-muted">
            📜 Transcripts are archived and saved automatically before deletion.
          </div>
        </Card>

        {/* 3. SLA First Response Reminder */}
        <Card className="flex flex-col justify-between">
          <div>
            <CardHeader>
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <CardTitle>SLA Response Alert</CardTitle>
              </div>
            </CardHeader>

            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-surface-secondary border border-border">
                <span className="font-semibold text-text-primary">Enable SLA Alert</span>
                <input
                  type="checkbox"
                  checked={config.sla?.enabled}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      sla: { ...config.sla, enabled: e.target.checked },
                    })
                  }
                  className="w-4 h-4 rounded bg-surface border-border text-primary focus:ring-primary"
                />
              </div>

              <Input
                label="SLA Target (Minutes)"
                type="number"
                value={config.sla?.slaResponseMinutes}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    sla: { ...config.sla, slaResponseMinutes: e.target.value },
                  })
                }
                helperText="Ping staff roles if no agent responds to an open ticket in time"
              />
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-border/80 text-[11px] text-text-muted">
            🔔 Pings configured staff roles directly inside the ticket channel.
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
