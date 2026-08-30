import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { HelpCircle, Plus, Edit2, Trash2, Search, ExternalLink } from 'lucide-react';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardDescription } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Input, Textarea } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { useToast } from '../../../components/ui/Toast';
import api from '../../../lib/api';

export default function FAQPage() {
  const router = useRouter();
  const { guildId } = router.query;
  const { success, error } = useToast();

  const [loading, setLoading] = useState(true);
  const [faqs, setFaqs] = useState([]);
  const [options, setOptions] = useState([]);
  const [search, setSearch] = useState('');

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState({
    optionId: '',
    title: '',
    content: '',
    link: '',
  });

  const fetchData = async () => {
    if (!guildId) return;
    try {
      const [knowRes, panelsRes] = await Promise.all([
        api.get(`/knowledge/guild/${guildId}`),
        api.get(`/panels/guild/${guildId}`),
      ]);

      setFaqs(knowRes.data.faqs || []);
      setOptions(panelsRes.data.allOptions || []);
    } catch (err) {
      console.error('Failed to load FAQ:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [guildId]);

  const handleSave = async () => {
    if (!editingFaq.optionId) return error('Please choose an option to attach the FAQ to.');
    try {
      await api.put(`/knowledge/guild/${guildId}/faq/${editingFaq.optionId}`, {
        title: editingFaq.title,
        content: editingFaq.content,
        link: editingFaq.link,
      });
      success('FAQ updated successfully!');
      setModalOpen(false);
      fetchData();
    } catch (err) {
      error('Failed to save FAQ');
    }
  };

  const filteredFaqs = faqs.filter(
    (f) =>
      f.title?.toLowerCase().includes(search.toLowerCase()) ||
      f.content?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">FAQ Knowledge Base</h1>
          <p className="text-xs text-text-secondary mt-1">
            Display self-service answers before users open tickets to deflect common questions.
          </p>
        </div>

        <Button
          size="sm"
          icon={Plus}
          onClick={() => {
            setEditingFaq({
              optionId: options[0]?.optionId || '',
              title: 'Frequently Asked Question',
              content: 'Step by step resolution instructions...',
              link: '',
            });
            setModalOpen(true);
          }}
        >
          Add FAQ Item
        </Button>
      </div>

      {/* Search Bar */}
      <Card className="p-4">
        <div className="relative">
          <Search className="absolute inset-y-0 left-0 pl-3.5 my-auto w-4 h-4 text-text-muted pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search FAQs by title or content..."
            className="w-full bg-surface-secondary border border-border rounded-lg pl-10 pr-4 py-2 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </Card>

      {/* FAQ Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredFaqs.length > 0 ? (
          filteredFaqs.map((faq) => (
            <Card key={faq.id} className="p-5 space-y-3 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-primary font-bold px-2 py-0.5 bg-primary/15 rounded-md border border-primary/20">
                    Option: {faq.label || faq.optionId}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Edit2}
                    onClick={() => {
                      setEditingFaq({
                        optionId: faq.optionId,
                        title: faq.title,
                        content: faq.content,
                        link: faq.link || '',
                      });
                      setModalOpen(true);
                    }}
                  />
                </div>
                <h3 className="text-sm font-bold text-text-primary mt-2">{faq.title}</h3>
                <p className="text-xs text-text-secondary mt-1 whitespace-pre-wrap">{faq.content}</p>
              </div>

              {faq.link && (
                <a
                  href={faq.link}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-primary hover:underline flex items-center gap-1 mt-2"
                >
                  <span>More documentation</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </Card>
          ))
        ) : (
          <div className="col-span-full py-16 text-center text-xs text-text-muted bg-surface/50 border border-border rounded-2xl">
            No FAQ entries found. Add FAQs to guide users before ticket creation!
          </div>
        )}
      </div>

      {/* Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Configure FAQ Item"
        description="Set up automatic self-service prompt before opening tickets."
      >
        <div className="space-y-4 text-xs">
          <Select
            label="Ticket Option / Department"
            value={editingFaq.optionId}
            onChange={(e) => setEditingFaq({ ...editingFaq, optionId: e.target.value })}
            options={options.map((o) => ({
              label: `${o.emoji || '🎫'} ${o.label} (${o.optionId})`,
              value: o.optionId,
            }))}
          />

          <Input
            label="FAQ Question Title"
            value={editingFaq.title}
            onChange={(e) => setEditingFaq({ ...editingFaq, title: e.target.value })}
            placeholder="e.g. How do I upgrade my plan?"
          />

          <Textarea
            label="Resolution Answer"
            rows={4}
            value={editingFaq.content}
            onChange={(e) => setEditingFaq({ ...editingFaq, content: e.target.value })}
            placeholder="Detailed answer or instructions..."
          />

          <Input
            label="Help URL / Documentation Link (Optional)"
            value={editingFaq.link}
            onChange={(e) => setEditingFaq({ ...editingFaq, link: e.target.value })}
            placeholder="https://docs.yourcommunity.com/..."
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSave}>
              Save FAQ
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
