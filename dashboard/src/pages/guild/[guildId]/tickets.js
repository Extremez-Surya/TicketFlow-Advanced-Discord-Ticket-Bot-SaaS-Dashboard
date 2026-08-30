import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Ticket,
  Search,
  Filter,
  User,
  Clock,
  CheckCircle,
  AlertCircle,
  FileCode,
  Lock,
  Unlock,
  Trash2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Shield,
  HelpCircle,
  X,
  MessageSquare,
  Sparkles
} from 'lucide-react';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardDescription } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Input, Textarea } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Skeleton } from '../../../components/ui/Skeleton';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useToast } from '../../../components/ui/Toast';
import { getSocket } from '../../../lib/socket';
import api from '../../../lib/api';

export default function TicketsPage() {
  const router = useRouter();
  const { guildId, select } = router.query;
  const { success, error } = useToast();

  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, pages: 1 });

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');

  // Selected Ticket Drawer / Modal
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Close Modal
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [closeReason, setCloseReason] = useState('Resolved via dashboard');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchTickets = async (page = 1) => {
    if (!guildId) return;
    setLoading(true);
    try {
      const res = await api.get(`/tickets/guild/${guildId}`, {
        params: {
          search,
          status: statusFilter,
          priority: priorityFilter,
          page,
          limit: 15,
        },
      });

      setTickets(res.data.tickets || []);
      setPagination(res.data.pagination || { total: 0, page: 1, limit: 15, pages: 1 });

      if (select) {
        const found = res.data.tickets.find((t) => t.ticketId === select);
        if (found) loadTicketDetail(found.ticketId);
      }
    } catch (err) {
      console.error('Error fetching tickets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets(1);
  }, [guildId, statusFilter, priorityFilter]);

  // Real-time updates
  useEffect(() => {
    if (!guildId) return;
    const socket = getSocket(guildId);
    if (!socket) return;

    socket.on('ticket.created', () => fetchTickets(pagination.page));
    socket.on('ticket.claimed', () => fetchTickets(pagination.page));
    socket.on('ticket.closed', () => fetchTickets(pagination.page));
    socket.on('ticket.reopened', () => fetchTickets(pagination.page));
    socket.on('ticket.priorityChanged', () => fetchTickets(pagination.page));

    return () => {
      socket.off('ticket.created');
      socket.off('ticket.claimed');
      socket.off('ticket.closed');
      socket.off('ticket.reopened');
      socket.off('ticket.priorityChanged');
    };
  }, [guildId, pagination.page]);

  const loadTicketDetail = async (ticketId) => {
    setLoadingDetails(true);
    try {
      const res = await api.get(`/tickets/guild/${guildId}/${ticketId}`);
      setSelectedTicket(res.data);
    } catch (err) {
      error('Failed to load ticket details');
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleClaim = async () => {
    if (!selectedTicket) return;
    setActionLoading(true);
    try {
      await api.post(`/tickets/guild/${guildId}/${selectedTicket.ticketId}/claim`);
      success('Ticket claimed successfully!');
      loadTicketDetail(selectedTicket.ticketId);
      fetchTickets(pagination.page);
    } catch (err) {
      error(err.response?.data?.error || 'Failed to claim ticket');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnclaim = async () => {
    if (!selectedTicket) return;
    setActionLoading(true);
    try {
      await api.post(`/tickets/guild/${guildId}/${selectedTicket.ticketId}/unclaim`);
      success('Ticket unclaimed');
      loadTicketDetail(selectedTicket.ticketId);
      fetchTickets(pagination.page);
    } catch (err) {
      error(err.response?.data?.error || 'Failed to unclaim ticket');
    } finally {
      setActionLoading(false);
    }
  };

  const handleClose = async () => {
    if (!selectedTicket) return;
    setActionLoading(true);
    try {
      await api.post(`/tickets/guild/${guildId}/${selectedTicket.ticketId}/close`, {
        reason: closeReason,
      });
      success('Ticket closed successfully!');
      setCloseModalOpen(false);
      loadTicketDetail(selectedTicket.ticketId);
      fetchTickets(pagination.page);
    } catch (err) {
      error(err.response?.data?.error || 'Failed to close ticket');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReopen = async () => {
    if (!selectedTicket) return;
    setActionLoading(true);
    try {
      await api.post(`/tickets/guild/${guildId}/${selectedTicket.ticketId}/reopen`);
      success('Ticket reopened');
      loadTicketDetail(selectedTicket.ticketId);
      fetchTickets(pagination.page);
    } catch (err) {
      error(err.response?.data?.error || 'Failed to reopen ticket');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePriorityChange = async (newPriority) => {
    if (!selectedTicket) return;
    try {
      await api.patch(`/tickets/guild/${guildId}/${selectedTicket.ticketId}/priority`, {
        priority: newPriority,
      });
      success(`Priority set to ${newPriority}`);
      loadTicketDetail(selectedTicket.ticketId);
      fetchTickets(pagination.page);
    } catch (err) {
      error('Failed to change priority');
    }
  };

  const handleDelete = async () => {
    if (!selectedTicket || !confirm('Are you sure you want to permanently delete this ticket channel?')) return;
    try {
      await api.delete(`/tickets/guild/${guildId}/${selectedTicket.ticketId}`);
      success('Ticket deleted');
      setSelectedTicket(null);
      fetchTickets(pagination.page);
    } catch (err) {
      error('Failed to delete ticket');
    }
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Support Tickets</h1>
          <p className="text-xs text-text-secondary mt-1">
            Search, filter, assign, and manage all community tickets.
          </p>
        </div>
      </div>

      {/* Google-Style Filter Bar */}
      <Card className="p-4 rounded-3xl">
        <div className="flex flex-col md:flex-row items-center gap-3">
          {/* Search Box */}
          <div className="relative flex-1 w-full">
            <Search className="absolute inset-y-0 left-0 pl-3.5 my-auto w-4 h-4 text-text-muted pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchTickets(1)}
              placeholder="Search by Ticket ID (e.g. TICKET-000001), user, or department..."
              className="w-full bg-surface-secondary border border-border rounded-full pl-10 pr-4 py-2.5 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary shadow-inner transition-all"
            />
          </div>

          {/* Segmented Status Filter */}
          <div className="flex items-center gap-1 bg-surface-secondary p-1 rounded-full border border-border shrink-0 select-none">
            {['ALL', 'ACTIVE', 'OPEN', 'CLAIMED', 'CLOSED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 text-[11px] font-bold rounded-full transition-all ${
                  statusFilter === st
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Priority Filter */}
          <div className="w-full md:w-44 shrink-0">
            <Select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              options={[
                { label: 'All Priorities', value: 'ALL' },
                { label: '🟢 Low', value: 'LOW' },
                { label: '🟡 Medium', value: 'MEDIUM' },
                { label: '🟠 High', value: 'HIGH' },
                { label: '🔴 Urgent', value: 'URGENT' },
              ]}
            />
          </div>
        </div>
      </Card>

      {/* Tickets Table */}
      <Card className="p-0 overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-surface-secondary/70 border-b border-border text-text-muted">
                <th className="py-4 px-5 font-semibold">Ticket</th>
                <th className="py-4 px-5 font-semibold">User</th>
                <th className="py-4 px-5 font-semibold">Department</th>
                <th className="py-4 px-5 font-semibold">Priority</th>
                <th className="py-4 px-5 font-semibold">Assigned Staff</th>
                <th className="py-4 px-5 font-semibold">Status</th>
                <th className="py-4 px-5 font-semibold text-right">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="py-4 px-5">
                      <Skeleton className="h-6 w-full rounded-xl" />
                    </td>
                  </tr>
                ))
              ) : tickets.length > 0 ? (
                tickets.map((ticket) => (
                  <tr
                    key={ticket._id}
                    onClick={() => loadTicketDetail(ticket.ticketId)}
                    className="hover:bg-surface-hover/60 cursor-pointer transition-colors"
                  >
                    <td className="py-4 px-5 font-bold text-text-primary tracking-tight">
                      {ticket.ticketId}
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-2.5">
                        {ticket.user?.avatar ? (
                          <img src={ticket.user.avatar} alt="" className="w-6 h-6 rounded-full" />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[10px] font-bold">
                            {ticket.user?.username?.charAt(0) || 'U'}
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-text-primary">{ticket.user?.username}</div>
                          <div className="text-[10px] text-text-muted">{ticket.userId}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-5 text-text-secondary font-medium">
                      {ticket.optionId}
                    </td>
                    <td className="py-4 px-5">
                      <Badge variant={ticket.priority}>{ticket.priority}</Badge>
                    </td>
                    <td className="py-4 px-5">
                      {ticket.assignedStaff ? (
                        <div className="flex items-center gap-1.5 font-medium text-text-primary">
                          <span className="w-2 h-2 rounded-full bg-google-green" />
                          <span>{ticket.assignedStaff.username}</span>
                        </div>
                      ) : (
                        <span className="text-text-muted italic">Unassigned</span>
                      )}
                    </td>
                    <td className="py-4 px-5">
                      <Badge variant={ticket.status}>{ticket.status}</Badge>
                    </td>
                    <td className="py-4 px-5 text-right text-text-muted font-medium">
                      {new Date(ticket.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-16">
                    <EmptyState
                      icon={Ticket}
                      title="No tickets found"
                      description="No support tickets match your current filter criteria."
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between p-4 px-5 border-t border-border bg-surface-secondary/40">
            <span className="text-xs text-text-muted font-medium">
              Showing page {pagination.page} of {pagination.pages} ({pagination.total} total)
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => fetchTickets(pagination.page - 1)}
                icon={ChevronLeft}
              />
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page >= pagination.pages}
                onClick={() => fetchTickets(pagination.page + 1)}
                icon={ChevronRight}
              />
            </div>
          </div>
        )}
      </Card>

      {/* Ticket Details Drawer Modal */}
      <Modal
        isOpen={!!selectedTicket}
        onClose={() => setSelectedTicket(null)}
        title={selectedTicket ? `Ticket ${selectedTicket.ticketId}` : 'Ticket Details'}
        description={`Department: ${selectedTicket?.optionId || 'General'}`}
        maxWidth="max-w-3xl"
      >
        {selectedTicket && (
          <div className="space-y-6 text-xs">
            {/* Top Status Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-surface-secondary border border-border">
              <div className="flex items-center gap-2">
                <Badge variant={selectedTicket.status} size="lg">
                  {selectedTicket.status}
                </Badge>
                <Badge variant={selectedTicket.priority} size="lg">
                  {selectedTicket.priority}
                </Badge>
              </div>

              <div className="flex items-center gap-2">
                {selectedTicket.status !== 'CLOSED' ? (
                  <>
                    {selectedTicket.claimedBy ? (
                      <Button variant="secondary" size="sm" onClick={handleUnclaim} loading={actionLoading}>
                        Unclaim
                      </Button>
                    ) : (
                      <Button variant="primary" size="sm" onClick={handleClaim} loading={actionLoading}>
                        Claim Ticket
                      </Button>
                    )}
                    <Button variant="danger" size="sm" onClick={() => setCloseModalOpen(true)}>
                      <Lock className="w-3.5 h-3.5 mr-1" />
                      Close Ticket
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="secondary" size="sm" onClick={handleReopen} loading={actionLoading}>
                      <Unlock className="w-3.5 h-3.5 mr-1" />
                      Reopen
                    </Button>
                    <Button variant="danger" size="sm" onClick={handleDelete}>
                      <Trash2 className="w-3.5 h-3.5 mr-1" />
                      Delete
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Content Columns */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-6">
                {/* Form Answers */}
                {selectedTicket.formAnswers && Object.keys(selectedTicket.formAnswers).length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-bold text-text-primary text-xs uppercase tracking-wider">
                      Modal Form Responses
                    </h4>
                    <div className="p-3.5 rounded-2xl bg-surface-secondary border border-border space-y-2.5">
                      {Object.entries(selectedTicket.formAnswers).map(([q, a]) => (
                        <div key={q} className="border-b border-border/50 last:border-0 pb-2 last:pb-0">
                          <span className="text-text-muted font-medium block">{q}</span>
                          <span className="text-text-primary font-bold mt-0.5 block">{a}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Timeline */}
                <div className="space-y-3">
                  <h4 className="font-bold text-text-primary text-xs uppercase tracking-wider">
                    Ticket Timeline
                  </h4>
                  <div className="space-y-3 border-l-2 border-border ml-2 pl-4">
                    {selectedTicket.history?.map((item, idx) => (
                      <div key={idx} className="relative">
                        <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-google-blue ring-4 ring-surface" />
                        <div className="text-text-primary font-semibold">{item.details}</div>
                        <div className="text-[10px] text-text-muted">
                          {new Date(item.timestamp).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Sidebar Details */}
              <div className="space-y-4 p-4 rounded-2xl bg-surface-secondary/70 border border-border">
                <div>
                  <span className="text-text-muted font-medium block">Ticket Owner</span>
                  <div className="flex items-center gap-2 mt-1.5">
                    {selectedTicket.user?.avatar ? (
                      <img src={selectedTicket.user.avatar} alt="" className="w-7 h-7 rounded-full" />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">
                        {selectedTicket.user?.username?.charAt(0) || 'U'}
                      </div>
                    )}
                    <div>
                      <span className="font-bold text-text-primary block">{selectedTicket.user?.username}</span>
                      <span className="text-[10px] text-text-muted font-mono">{selectedTicket.userId}</span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-border pt-3">
                  <span className="text-text-muted font-medium block">Assigned Staff</span>
                  <span className="font-bold text-text-primary block mt-0.5">
                    {selectedTicket.assignedStaff ? selectedTicket.assignedStaff.username : 'None (Unassigned)'}
                  </span>
                </div>

                <div className="border-t border-border pt-3">
                  <span className="text-text-muted font-medium block">Adjust Priority</span>
                  <div className="mt-1.5">
                    <Select
                      value={selectedTicket.priority}
                      onChange={(e) => handlePriorityChange(e.target.value)}
                      options={[
                        { label: '🟢 Low', value: 'LOW' },
                        { label: '🟡 Medium', value: 'MEDIUM' },
                        { label: '🟠 High', value: 'HIGH' },
                        { label: '🔴 Urgent', value: 'URGENT' },
                      ]}
                    />
                  </div>
                </div>

                <div className="border-t border-border pt-3 space-y-1 text-[11px]">
                  <div className="flex justify-between text-text-muted">
                    <span>Created:</span>
                    <span className="text-text-primary font-semibold">
                      {new Date(selectedTicket.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {selectedTicket.closedAt && (
                    <div className="flex justify-between text-text-muted">
                      <span>Closed:</span>
                      <span className="text-text-primary font-semibold">
                        {new Date(selectedTicket.closedAt).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Close Modal */}
      <Modal
        isOpen={closeModalOpen}
        onClose={() => setCloseModalOpen(false)}
        title="Close Ticket"
        description="Provide a resolution reason for this ticket."
      >
        <div className="space-y-4">
          <Input
            label="Resolution Reason"
            value={closeReason}
            onChange={(e) => setCloseReason(e.target.value)}
            placeholder="e.g. Issue resolved / Inactivity"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCloseModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleClose} loading={actionLoading}>
              Confirm Close
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
