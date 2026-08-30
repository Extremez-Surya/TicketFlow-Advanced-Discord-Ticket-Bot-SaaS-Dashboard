import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { FileCode, Search, Download, ExternalLink, User, Calendar, CheckCircle2 } from 'lucide-react';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardDescription } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { EmptyState } from '../../../components/ui/EmptyState';
import api from '../../../lib/api';

export default function TranscriptsPage() {
  const router = useRouter();
  const { guildId } = router.query;
  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function load() {
      if (!guildId) return;
      try {
        const res = await api.get(`/tickets/guild/${guildId}`, {
          params: { status: 'CLOSED', limit: 50 },
        });
        setTickets(res.data.tickets || []);
      } catch (err) {
        console.error('Failed to load transcripts:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [guildId]);

  const filtered = tickets.filter(
    (t) =>
      t.ticketId?.toLowerCase().includes(search.toLowerCase()) ||
      t.user?.username?.toLowerCase().includes(search.toLowerCase()) ||
      t.optionId?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout>
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary">Transcript Archive</h1>
        <p className="text-xs text-text-secondary mt-1">
          Review closed ticket chat histories and HTML transcripts stored for auditing and records.
        </p>
      </div>

      {/* Search Bar */}
      <Card className="p-4">
        <div className="relative">
          <Search className="absolute inset-y-0 left-0 pl-3.5 my-auto w-4 h-4 text-text-muted pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search archived tickets by Ticket ID, user, or department..."
            className="w-full bg-surface-secondary border border-border rounded-lg pl-10 pr-4 py-2 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </Card>

      {/* Table */}
      <Card className="p-0 overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-surface-secondary/70 border-b border-border text-text-muted">
              <th className="py-3.5 px-4 font-semibold">Ticket</th>
              <th className="py-3.5 px-4 font-semibold">Creator</th>
              <th className="py-3.5 px-4 font-semibold">Department</th>
              <th className="py-3.5 px-4 font-semibold">Closed By / Staff</th>
              <th className="py-3.5 px-4 font-semibold">Closed Date</th>
              <th className="py-3.5 px-4 font-semibold text-right">Transcript</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {filtered.length > 0 ? (
              filtered.map((t) => (
                <tr key={t._id} className="hover:bg-surface-hover/60 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-text-primary">{t.ticketId}</td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-text-muted" />
                      <span>{t.user?.username || t.userId}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-text-secondary">{t.optionId}</td>
                  <td className="py-3.5 px-4 text-text-secondary">
                    {t.assignedStaff ? t.assignedStaff.username : 'Staff Member'}
                  </td>
                  <td className="py-3.5 px-4 text-text-muted">
                    {t.closedAt ? new Date(t.closedAt).toLocaleDateString() : 'Archived'}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => router.push(`/guild/${guildId}/tickets?select=${t.ticketId}`)}
                      icon={FileCode}
                    >
                      View Details
                    </Button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="py-12">
                  <EmptyState
                    icon={FileCode}
                    title="No archived transcripts"
                    description="Closed tickets with generated transcripts will appear in this archive."
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </DashboardLayout>
  );
}
