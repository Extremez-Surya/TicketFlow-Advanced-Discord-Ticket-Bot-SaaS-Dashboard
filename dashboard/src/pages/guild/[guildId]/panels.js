import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Layers,
  Plus,
  Send,
  Trash2,
  Edit2,
  ChevronDown,
  Sparkles,
  Eye,
  Check,
  Hash
} from 'lucide-react';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardDescription } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Input, Textarea } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Badge } from '../../../components/ui/Badge';
import { useToast } from '../../../components/ui/Toast';
import api from '../../../lib/api';

export default function PanelsPage() {
  const router = useRouter();
  const { guildId } = router.query;
  const { success, error } = useToast();

  const [loading, setLoading] = useState(true);
  const [panels, setPanels] = useState([]);
  const [channels, setChannels] = useState([]);
  const [roles, setRoles] = useState([]);

  // Panel Modal
  const [panelModalOpen, setPanelModalOpen] = useState(false);
  const [editingPanel, setEditingPanel] = useState(null);
  const [panelForm, setPanelForm] = useState({
    name: '',
    title: 'Support & Help Desk',
    description: 'Select a department below or click the button to open a private ticket with our staff team.',
    color: '#5865F2',
    style: 'BUTTON',
    placeholder: 'Select department...',
    footerText: 'TicketFlow Support Platform',
  });

  // Publish Modal
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [targetPanelId, setTargetPanelId] = useState(null);
  const [selectedChannelId, setSelectedChannelId] = useState('');
  const [publishing, setPublishing] = useState(false);

  // Option Modal
  const [optionModalOpen, setOptionModalOpen] = useState(false);
  const [selectedPanel, setSelectedPanel] = useState(null);
  const [optionForm, setOptionForm] = useState({
    label: 'General Support',
    description: 'Help with general inquiries and community support',
    emoji: '🎫',
    welcomeMessage: 'Thank you for reaching out! A staff member will assist you shortly.',
    categoryId: '',
    defaultPriority: 'MEDIUM',
    staffRoleIds: [],
    buttonColor: 'PRIMARY',
  });

  const fetchData = async () => {
    if (!guildId) return;
    try {
      const [panelsRes, channelsRes, rolesRes] = await Promise.all([
        api.get(`/panels/guild/${guildId}`),
        api.get(`/guilds/${guildId}/channels`),
        api.get(`/guilds/${guildId}/roles`),
      ]);

      setPanels(panelsRes.data.panels || []);
      setChannels(channelsRes.data.textChannels || []);
      setRoles(rolesRes.data.roles || []);
      if (channelsRes.data.textChannels?.length > 0) {
        setSelectedChannelId(channelsRes.data.textChannels[0].id);
      }
    } catch (err) {
      console.error('Error loading panels:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [guildId]);

  const handleSavePanel = async () => {
    if (!panelForm.title) return error('Embed Title is required');
    try {
      const payload = {
        ...panelForm,
        name: panelForm.name || panelForm.title,
        panelId: editingPanel ? (editingPanel.panelId || editingPanel._id) : (panelForm.name || panelForm.title || 'panel').toLowerCase().replace(/[^a-z0-9_-]/g, '')
      };

      if (editingPanel) {
        await api.put(`/panels/guild/${guildId}/${editingPanel.panelId || editingPanel._id}`, payload);
        success('Panel updated successfully!');
      } else {
        await api.post(`/panels/guild/${guildId}`, payload);
        success('Panel created successfully!');
      }
      setPanelModalOpen(false);
      fetchData();
    } catch (err) {
      console.error('Save panel error:', err);
      error(err.response?.data?.error || 'Failed to save panel');
    }
  };

  const handleDeletePanel = async (p) => {
    if (!confirm('Are you sure you want to delete this panel?')) return;
    const targetId = typeof p === 'object' ? (p.panelId || p._id) : p;
    try {
      await api.delete(`/panels/guild/${guildId}/${targetId}`);
      success('Panel deleted');
      fetchData();
    } catch (err) {
      error(err.response?.data?.error || 'Failed to delete panel');
    }
  };

  const handlePublish = async () => {
    if (!selectedChannelId) return error('Please select a target channel');
    setPublishing(true);
    try {
      await api.post(`/panels/guild/${guildId}/${targetPanelId}/publish`, {
        channelId: selectedChannelId,
      });
      success('Panel published to Discord successfully!');
      setPublishModalOpen(false);
      fetchData();
    } catch (err) {
      error(err.response?.data?.error || 'Failed to publish panel');
    } finally {
      setPublishing(false);
    }
  };

  const handleAddOption = async () => {
    if (!optionForm.label) return error('Option label is required');
    try {
      const panelIdentifier = selectedPanel?.panelId || selectedPanel?._id;
      await api.post(`/panels/guild/${guildId}/${panelIdentifier}/options`, optionForm);
      success('Ticket Option added!');
      setOptionModalOpen(false);
      fetchData();
    } catch (err) {
      console.error('Add option error:', err);
      error(err.response?.data?.error || 'Failed to add option');
    }
  };

  const handleDeleteOption = async (panelId, optionId) => {
    try {
      await api.delete(`/panels/guild/${guildId}/${panelId}/options/${optionId}`);
      success('Option removed');
      fetchData();
    } catch (err) {
      error('Failed to remove option');
    }
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Panels & Visual Builder</h1>
          <p className="text-xs text-text-secondary mt-1">
            Build pixel-accurate Discord ticket embeds with buttons and dropdowns, then publish with 1-click.
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => {
            setEditingPanel(null);
            setPanelForm({
              name: `Support Panel #${panels.length + 1}`,
              title: 'Server Support & Assistance',
              description: 'Click a button below to connect with a support representative.',
              color: '#5865F2',
              style: 'BUTTON',
              placeholder: 'Select support category...',
              footerText: 'Powered by TicketFlow',
            });
            setPanelModalOpen(true);
          }}
          icon={Plus}
        >
          Create New Panel
        </Button>
      </div>

      {/* Panels List */}
      <div className="space-y-6">
        {panels.length > 0 ? (
          panels.map((panel) => (
            <Card key={panel._id} className="p-6 rounded-3xl space-y-5">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border/80">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-text-primary">{panel.name || panel.title}</h3>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-text-muted">
                      <Badge variant="primary" size="sm">
                        {panel.style}
                      </Badge>
                      {panel.publishedChannelId && (
                        <span className="flex items-center gap-1 text-google-green font-medium">
                          <Check className="w-3 h-3" />
                          Published to #{channels.find((c) => c.id === panel.publishedChannelId)?.name || 'channel'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="tonal"
                    size="sm"
                    onClick={() => {
                      setTargetPanelId(panel._id);
                      setPublishModalOpen(true);
                    }}
                    icon={Send}
                  >
                    Publish to Discord
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSelectedPanel(panel);
                      setOptionForm({
                        label: 'Support Inquiry',
                        description: 'General questions and help',
                        emoji: '🎫',
                        welcomeMessage: 'Welcome to your ticket! How can we assist you today?',
                        categoryId: '',
                        defaultPriority: 'MEDIUM',
                        staffRoleIds: [],
                        buttonColor: 'PRIMARY',
                      });
                      setOptionModalOpen(true);
                    }}
                    icon={Plus}
                  >
                    Add Option
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingPanel(panel);
                      setPanelForm({
                        name: panel.name || panel.title || '',
                        title: panel.title || '',
                        description: panel.description || '',
                        color: panel.color || '#1A73E8',
                        uiType: panel.uiType || 'BUTTONS',
                        placeholder: panel.placeholder || '',
                        footerText: panel.footerText || '',
                      });
                      setPanelModalOpen(true);
                    }}
                    icon={Edit2}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    className="hover:text-danger"
                    onClick={() => handleDeletePanel(panel._id)}
                    icon={Trash2}
                  />
                </div>
              </div>

              {/* Discord Visual Preview */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Options List */}
                <div className="space-y-3">
                  <span className="text-xs font-bold text-text-primary block">
                    Configured Ticket Options ({panel.options?.length || 0})
                  </span>

                  {panel.options?.length > 0 ? (
                    <div className="space-y-2">
                      {panel.options.map((opt) => (
                        <div
                          key={opt._id}
                          className="flex items-center justify-between p-3 rounded-2xl bg-surface-secondary/70 border border-border text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="text-base">{opt.emoji || '🎫'}</span>
                            <div>
                              <span className="font-bold text-text-primary block">{opt.label}</span>
                              <span className="text-[11px] text-text-muted block">{opt.description}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={opt.defaultPriority} size="sm">
                              {opt.defaultPriority}
                            </Badge>
                            <button
                              onClick={() => handleDeleteOption(panel.panelId || panel._id, opt.optionId || opt._id)}
                              className="text-text-muted hover:text-danger p-1 rounded-full cursor-pointer"
                              title="Delete Option"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 rounded-2xl bg-surface-secondary/40 border border-dashed border-border text-center text-xs text-text-muted">
                      No options added yet. Click &quot;Add Option&quot; above to add buttons/dropdown choices.
                    </div>
                  )}
                </div>

                {/* Pixel-Accurate Discord Embed Preview */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-text-muted flex items-center gap-1.5 uppercase tracking-wider">
                    <Eye className="w-3.5 h-3.5 text-google-blue" />
                    Live Discord Embed Preview
                  </span>

                  <div className="p-4 rounded-2xl bg-[#2B2D31] text-[#DBDEE1] font-sans text-xs border border-[#1E1F22] shadow-google-md space-y-3">
                    {/* Embed Box */}
                    <div
                      className="p-3.5 rounded-lg bg-[#2B2D31] border-l-4 space-y-2"
                      style={{ borderLeftColor: panel.color || '#5865F2' }}
                    >
                      <h4 className="font-bold text-white text-sm">{panel.title || 'Support Embed'}</h4>
                      <p className="text-[#949BA4] text-xs leading-relaxed whitespace-pre-wrap">
                        {panel.description || 'Click below to open a ticket.'}
                      </p>
                      {panel.footerText && (
                        <div className="text-[10px] text-[#949BA4] border-t border-[#35373C] pt-2 mt-2">
                          {panel.footerText}
                        </div>
                      )}
                    </div>

                    {/* Interactive Elements Preview */}
                    {panel.style === 'BUTTON' ? (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {panel.options?.length > 0 ? (
                          panel.options.map((opt, i) => (
                            <button
                              key={i}
                              type="button"
                              className="px-3.5 py-1.5 rounded bg-[#5865F2] hover:bg-[#4752C4] text-white font-medium text-xs flex items-center gap-1.5 shadow"
                            >
                              <span>{opt.emoji || '🎫'}</span>
                              <span>{opt.label}</span>
                            </button>
                          ))
                        ) : (
                          <button
                            type="button"
                            className="px-3.5 py-1.5 rounded bg-[#5865F2] text-white font-medium text-xs flex items-center gap-1.5"
                          >
                            <span>🎫</span>
                            <span>Open Ticket</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="p-2.5 rounded bg-[#1E1F22] border border-[#35373C] text-[#949BA4] flex items-center justify-between text-xs">
                        <span>{panel.placeholder || 'Select a support department...'}</span>
                        <ChevronDown className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          ))
        ) : (
          <Card className="p-12 text-center rounded-3xl space-y-4">
            <Layers className="w-12 h-12 text-text-muted mx-auto" />
            <div>
              <h3 className="text-base font-bold text-text-primary">No ticket panels created</h3>
              <p className="text-xs text-text-secondary mt-1">
                Create a ticket panel to publish interactive buttons directly into your Discord channels.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => {
                setEditingPanel(null);
                setPanelModalOpen(true);
              }}
              icon={Plus}
            >
              Create Your First Panel
            </Button>
          </Card>
        )}
      </div>

      {/* 1. Create/Edit Panel Modal */}
      <Modal
        isOpen={panelModalOpen}
        onClose={() => setPanelModalOpen(false)}
        title={editingPanel ? 'Edit Ticket Panel' : 'Create Ticket Panel'}
        description="Configure the visual Discord embed appearance and interaction style."
      >
        <div className="space-y-4 text-xs">
          <Input
            label="Internal Panel Name"
            value={panelForm.name}
            onChange={(e) => setPanelForm({ ...panelForm, name: e.target.value })}
            placeholder="e.g. Main Server Help Desk"
          />

          <Input
            label="Discord Embed Title"
            value={panelForm.title}
            onChange={(e) => setPanelForm({ ...panelForm, title: e.target.value })}
            placeholder="e.g. 🎫 Server Support & Applications"
          />

          <Textarea
            label="Discord Embed Description"
            value={panelForm.description}
            onChange={(e) => setPanelForm({ ...panelForm, description: e.target.value })}
            rows={3}
            placeholder="Instructions displayed inside the embed..."
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Embed Border Hex Color"
              value={panelForm.color}
              onChange={(e) => setPanelForm({ ...panelForm, color: e.target.value })}
              placeholder="#1A73E8"
            />
            <Select
              label="Interaction Layout Style"
              value={panelForm.uiType || 'BUTTONS'}
              onChange={(e) => setPanelForm({ ...panelForm, uiType: e.target.value })}
              options={[
                { label: '🔘 Interactive Buttons', value: 'BUTTONS' },
                { label: '📋 Select Menu Dropdown', value: 'SELECT_MENU' },
              ]}
            />
          </div>

          <Input
            label="Embed Footer Note"
            value={panelForm.footerText}
            onChange={(e) => setPanelForm({ ...panelForm, footerText: e.target.value })}
            placeholder="e.g. TicketFlow Support Platform"
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border mt-4">
            <Button
              variant="secondary"
              size="md"
              type="button"
              onClick={() => setPanelModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              type="button"
              onClick={handleSavePanel}
            >
              Save Panel
            </Button>
          </div>
        </div>
      </Modal>

      {/* 2. Publish to Discord Modal */}
      <Modal
        isOpen={publishModalOpen}
        onClose={() => setPublishModalOpen(false)}
        title="Publish Panel to Discord Channel"
        description="Select a text channel in your server where the bot will post this interactive embed."
      >
        <div className="space-y-4 text-xs">
          <Select
            label="Target Discord Channel"
            value={selectedChannelId}
            onChange={(e) => setSelectedChannelId(e.target.value)}
            options={channels.map((c) => ({ label: `# ${c.name}`, value: c.id }))}
          />

          <div className="p-3.5 rounded-2xl bg-surface-secondary border border-border text-[11px] text-text-secondary">
            💡 The bot will immediately send the interactive panel embed with buttons/menus into the selected channel.
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button variant="secondary" onClick={() => setPublishModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handlePublish} loading={publishing} icon={Send}>
              Publish Now
            </Button>
          </div>
        </div>
      </Modal>

      {/* 3. Add Option Modal */}
      <Modal
        isOpen={optionModalOpen}
        onClose={() => setOptionModalOpen(false)}
        title="Add Ticket Option / Category"
        description="Add a specific department (e.g. Billing, General, Bug Reports) with routing rules."
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
              <Input
                label="Emoji"
                value={optionForm.emoji}
                onChange={(e) => setOptionForm({ ...optionForm, emoji: e.target.value })}
                placeholder="🎫"
              />
            </div>
            <div className="col-span-2">
              <Input
                label="Option Label"
                value={optionForm.label}
                onChange={(e) => setOptionForm({ ...optionForm, label: e.target.value })}
                placeholder="e.g. Billing Support"
              />
            </div>
          </div>

          <Input
            label="Brief Description"
            value={optionForm.description}
            onChange={(e) => setOptionForm({ ...optionForm, description: e.target.value })}
            placeholder="e.g. Help with payments and subscriptions"
          />

          <Textarea
            label="In-Ticket Welcome Message"
            value={optionForm.welcomeMessage}
            onChange={(e) => setOptionForm({ ...optionForm, welcomeMessage: e.target.value })}
            rows={2}
            placeholder="Sent inside the private ticket channel upon creation..."
          />

          <Select
            label="Default Ticket Priority"
            value={optionForm.defaultPriority}
            onChange={(e) => setOptionForm({ ...optionForm, defaultPriority: e.target.value })}
            options={[
              { label: '🟢 Low Priority', value: 'LOW' },
              { label: '🟡 Medium Priority', value: 'MEDIUM' },
              { label: '🟠 High Priority', value: 'HIGH' },
              { label: '🔴 Urgent Priority', value: 'URGENT' },
            ]}
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button variant="secondary" onClick={() => setOptionModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleAddOption}>
              Add Option
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
