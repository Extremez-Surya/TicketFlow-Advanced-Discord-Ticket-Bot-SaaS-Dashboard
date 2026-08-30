import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Ban, Plus, Trash2, Search, ShieldAlert, User, Shield } from 'lucide-react';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardDescription } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Badge } from '../../../components/ui/Badge';
import { useToast } from '../../../components/ui/Toast';
import api from '../../../lib/api';

export default function BlacklistPage() {
  const router = useRouter();
  const { guildId } = router.query;
  const { success, error } = useToast();

  const [loading, setLoading] = useState(true);
  const [blacklist, setBlacklist] = useState([]);
  const [search, setSearch] = useState('');

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [newItem, setNewItem] = useState({
    targetType: 'USER',
    targetId: '',
    reason: 'Violating support rules',
  });

  const fetchBlacklist = async () => {
    if (!guildId) return;
    try {
      const res = await api.get(`/blacklist/guild/${guildId}`);
      setBlacklist(res.data.blacklist || []);
    } catch (err) {
      console.error('Failed to load blacklist:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlacklist();
  }, [guildId]);

  const handleAdd = async () => {
    if (!newItem.targetId) return error('Please enter a user ID or role ID.');
    try {
      await api.post(`/blacklist/guild/${guildId}`, newItem);
      success('Added to blacklist!');
      setModalOpen(false);
      fetchBlacklist();
    } catch (err) {
      error(err.response?.data?.error || 'Failed to blacklist');
    }
  };

  const handleRemove = async (id) => {
    try {
      await api.delete(`/blacklist/guild/${guildId}/${id}`);
      success('Removed from blacklist');
      fetchBlacklist();
    } catch (err) {
      error('Failed to remove from blacklist');
    }
  };

  const filtered = blacklist.filter(
    (item) =>
      item.targetName?.toLowerCase().includes(search.toLowerCase()) ||
      item.targetId?.includes(search) ||
      item.reason?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Blacklist Management</h1>
          <p className="text-xs text-text-secondary mt-1">
            Prevent specific abusive users or roles from creating new support tickets.
          </p>
        </div>

        <Button
          size="sm"
          variant="danger"
          icon={Plus}
          onClick={() => {
            setNewItem({
              targetType: 'USER',
              targetId: '',
              reason: 'Spamming / Policy violation',
            });
            setModalOpen(true);
          }}
        >
          Add Blacklist Entry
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
            placeholder="Search by User ID, Username, Role, or Reason..."
            className="w-full bg-surface-secondary border border-border rounded-lg pl-10 pr-4 py-2 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </Card>

      {/* Table */}
      <Card className="p-0 overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-surface-secondary/70 border-b border-border text-text-muted">
              <th className="py-3.5 px-4 font-semibold">Target</th>
              <th className="py-3.5 px-4 font-semibold">Type</th>
              <th className="py-3.5 px-4 font-semibold">Reason</th>
              <th className="py-3.5 px-4 font-semibold">Date Added</th>
              <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {filtered.length > 0 ? (
              filtered.map((item) => (
                <tr key={item._id} className="hover:bg-surface-hover/60 transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-text-primary">
                    <div className="flex items-center gap-2">
                      {item.targetType === 'USER' ? (
                        <User className="w-4 h-4 text-text-muted" />
                      ) : (
                        <Shield className="w-4 h-4 text-primary" />
                      )}
                      <span>{item.targetName}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge variant={item.targetType === 'USER' ? 'danger' : 'warning'}>
                      {item.targetType}
                    </Badge>
                  </td>
                  <td className="py-3.5 px-4 text-text-secondary">{item.reason}</td>
                  <td className="py-3.5 px-4 text-text-muted">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Trash2}
                      className="hover:text-danger"
                      onClick={() => handleRemove(item._id)}
                    >
                      Unban
                    </Button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="py-12 text-center text-xs text-text-muted">
                  No users or roles currently blacklisted.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      {/* Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Blacklist User or Role"
        description="Block ticket creation access for a user or role."
      >
        <div className="space-y-4 text-xs">
          <Select
            label="Target Scope"
            value={newItem.targetType}
            onChange={(e) => setNewItem({ ...newItem, targetType: e.target.value })}
            options={[
              { label: '👤 Single Discord User', value: 'USER' },
              { label: '🛡️ Entire Discord Role', value: 'ROLE' },
            ]}
          />

          <Input
            label="Discord User ID or Role ID"
            value={newItem.targetId}
            onChange={(e) => setNewItem({ ...newItem, targetId: e.target.value })}
            placeholder="e.g. 1299394763933618239"
            helperText="Right-click user/role in Discord and select Copy ID"
          />

          <Input
            label="Reason"
            value={newItem.reason}
            onChange={(e) => setNewItem({ ...newItem, reason: e.target.value })}
            placeholder="e.g. Abusive tickets / Spamming"
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleAdd}>
              Confirm Blacklist
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
