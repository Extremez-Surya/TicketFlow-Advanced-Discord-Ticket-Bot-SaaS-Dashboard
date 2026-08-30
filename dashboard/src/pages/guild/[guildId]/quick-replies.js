import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { MessageSquare, Plus, Edit2, Trash2, Search, Copy, Check } from 'lucide-react';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardDescription } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Input, Textarea } from '../../../components/ui/Input';
import { useToast } from '../../../components/ui/Toast';
import api from '../../../lib/api';

export default function QuickRepliesPage() {
  const router = useRouter();
  const { guildId } = router.query;
  const { success, error } = useToast();

  const [loading, setLoading] = useState(true);
  const [quickReplies, setQuickReplies] = useState([]);
  const [search, setSearch] = useState('');
  const [copiedName, setCopiedName] = useState(null);

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReply, setEditingReply] = useState({
    name: '',
    content: '',
    category: 'General',
  });

  const fetchReplies = async () => {
    if (!guildId) return;
    try {
      const res = await api.get(`/knowledge/guild/${guildId}`);
      setQuickReplies(res.data.quickReplies || []);
    } catch (err) {
      console.error('Failed to load quick replies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReplies();
  }, [guildId]);

  const handleSave = async () => {
    if (!editingReply.name || !editingReply.content) {
      return error('Please provide a tag name and response content.');
    }
    try {
      await api.post(`/knowledge/guild/${guildId}/quick-replies`, editingReply);
      success(`Tag /${editingReply.name} saved!`);
      setModalOpen(false);
      fetchReplies();
    } catch (err) {
      error('Failed to save quick reply');
    }
  };

  const handleDelete = async (name) => {
    try {
      await api.delete(`/knowledge/guild/${guildId}/quick-replies/${name}`);
      success(`Tag /${name} deleted`);
      fetchReplies();
    } catch (err) {
      error('Failed to delete tag');
    }
  };

  const copyToClipboard = (text, name) => {
    navigator.clipboard.writeText(text);
    setCopiedName(name);
    setTimeout(() => setCopiedName(null), 2000);
  };

  const filtered = quickReplies.filter(
    (r) =>
      r.name?.toLowerCase().includes(search.toLowerCase()) ||
      r.content?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Quick Replies (/tag)</h1>
          <p className="text-xs text-text-secondary mt-1">
            Pre-defined canned responses that staff can insert directly into ticket channels via `/tag`.
          </p>
        </div>

        <Button
          size="sm"
          icon={Plus}
          onClick={() => {
            setEditingReply({
              name: '',
              content: '',
              category: 'General',
            });
            setModalOpen(true);
          }}
        >
          Create Tag
        </Button>
      </div>

      {/* Search */}
      <Card className="p-4">
        <div className="relative">
          <Search className="absolute inset-y-0 left-0 pl-3.5 my-auto w-4 h-4 text-text-muted pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search canned replies by tag name or response content..."
            className="w-full bg-surface-secondary border border-border rounded-lg pl-10 pr-4 py-2 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </Card>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length > 0 ? (
          filtered.map((r) => (
            <Card key={r._id} className="p-5 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
                    /tag {r.name}
                  </span>
                  <span className="text-[10px] text-text-muted">{r.category || 'General'}</span>
                </div>
                <p className="text-xs text-text-primary mt-3 whitespace-pre-wrap leading-relaxed">
                  {r.content}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-border/80">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(r.content, r.name)}
                >
                  {copiedName === r.name ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-success mr-1" />
                      <span className="text-[11px] text-success">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1" />
                      <span className="text-[11px]">Copy Text</span>
                    </>
                  )}
                </Button>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Edit2}
                    onClick={() => {
                      setEditingReply(r);
                      setModalOpen(true);
                    }}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    className="hover:text-danger"
                    onClick={() => handleDelete(r.name)}
                  />
                </div>
              </div>
            </Card>
          ))
        ) : (
          <div className="col-span-full py-16 text-center text-xs text-text-muted bg-surface/50 border border-border rounded-2xl">
            No canned quick replies found. Create snippets to accelerate staff responses!
          </div>
        )}
      </div>

      {/* Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Quick Reply"
        description="Configure a canned response for support agents."
      >
        <div className="space-y-4 text-xs">
          <Input
            label="Tag Name (Command trigger)"
            value={editingReply.name}
            onChange={(e) => setEditingReply({ ...editingReply, name: e.target.value })}
            placeholder="e.g. refund-policy"
            helperText="Staff will type /tag <name> to post this response"
          />

          <Input
            label="Category (Optional)"
            value={editingReply.category}
            onChange={(e) => setEditingReply({ ...editingReply, category: e.target.value })}
            placeholder="e.g. Billing, Technical, General"
          />

          <Textarea
            label="Response Content"
            rows={5}
            value={editingReply.content}
            onChange={(e) => setEditingReply({ ...editingReply, content: e.target.value })}
            placeholder="Type canned message here..."
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSave}>
              Save Tag
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
