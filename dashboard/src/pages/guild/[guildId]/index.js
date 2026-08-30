import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Ticket,
  CheckCircle2,
  Clock,
  Star,
  ArrowUpRight,
  TrendingUp,
  Activity,
  Layers,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Plus
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { motion } from 'framer-motion';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardDescription } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Skeleton } from '../../../components/ui/Skeleton';
import { useAuth } from '../../../context/AuthContext';
import { useTheme } from '../../../context/ThemeContext';
import { getSocket } from '../../../lib/socket';
import api from '../../../lib/api';

const GOOGLE_CHART_COLORS = ['#1A73E8', '#34A853', '#FBBC05', '#EA4335', '#5865F2'];

export default function OverviewPage() {
  const router = useRouter();
  const { guildId } = router.query;
  const { user } = useAuth();
  const { theme } = useTheme();

  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('7d');
  const [data, setData] = useState(null);
  const [recentTickets, setRecentTickets] = useState([]);
  const [botStatus, setBotStatus] = useState(null);

  const fetchData = async () => {
    if (!guildId) return;
    try {
      const [analyticsRes, ticketsRes, botRes] = await Promise.all([
        api.get(`/analytics/guild/${guildId}?period=${period}`),
        api.get(`/tickets/guild/${guildId}?limit=5`),
        api.get(`/guilds/${guildId}/bot-status`),
      ]);

      setData(analyticsRes.data);
      setRecentTickets(ticketsRes.data.tickets || []);
      setBotStatus(botRes.data);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [guildId, period]);

  // Real-time WebSocket updates
  useEffect(() => {
    if (!guildId) return;
    const socket = getSocket(guildId);
    if (!socket) return;

    socket.on('ticket.created', () => fetchData());
    socket.on('ticket.claimed', () => fetchData());
    socket.on('ticket.closed', () => fetchData());

    return () => {
      socket.off('ticket.created');
      socket.off('ticket.claimed');
      socket.off('ticket.closed');
    };
  }, [guildId]);

  const stats = data?.stats || {
    openTickets: 0,
    openChange: '+0%',
    resolvedToday: 0,
    resolvedChange: '+0%',
    avgResponseMinutes: 0,
    rating: 5.0,
    totalTickets: 0,
  };

  const isDark = theme === 'dark';

  return (
    <DashboardLayout>
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-google-blue uppercase tracking-wider">
              Control Console
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary mt-0.5">
            Good afternoon, {user?.global_name || user?.username || 'Admin'}
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Real-time telemetry, live tickets activity, and community support performance.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={fetchData} icon={RefreshCw}>
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => router.push(`/guild/${guildId}/panels`)}
            icon={Plus}
          >
            Create Panel
          </Button>
        </div>
      </div>

      {/* 4 Google-Style KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Open Tickets */}
        <Card className="relative overflow-hidden rounded-3xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-text-secondary">Open Tickets</span>
            <div className="p-2.5 rounded-2xl bg-google-blue/10 text-google-blue border border-google-blue/20">
              <Ticket className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-text-primary tracking-tight">
              {loading ? '-' : stats.openTickets}
            </span>
            <span className="text-[11px] font-bold text-google-green flex items-center bg-google-green/10 px-2 py-0.5 rounded-full">
              <TrendingUp className="w-3 h-3 mr-0.5" />
              Active
            </span>
          </div>
          <p className="text-[11px] text-text-muted mt-1.5 font-medium">Pending support responses</p>
        </Card>

        {/* Resolved Today */}
        <Card className="relative overflow-hidden rounded-3xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-text-secondary">Resolved Today</span>
            <div className="p-2.5 rounded-2xl bg-google-green/10 text-google-green border border-google-green/20">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-text-primary tracking-tight">
              {loading ? '-' : stats.resolvedToday}
            </span>
            <span className="text-[11px] font-bold text-google-green flex items-center bg-google-green/10 px-2 py-0.5 rounded-full">
              <TrendingUp className="w-3 h-3 mr-0.5" />
              {stats.resolvedChange}
            </span>
          </div>
          <p className="text-[11px] text-text-muted mt-1.5 font-medium">Closed in past 24 hours</p>
        </Card>

        {/* Avg Response Time */}
        <Card className="relative overflow-hidden rounded-3xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-text-secondary">Avg Response Time</span>
            <div className="p-2.5 rounded-2xl bg-google-yellow/15 text-amber-600 dark:text-google-yellow border border-google-yellow/30">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-text-primary tracking-tight">
              {loading ? '-' : `${stats.avgResponseMinutes}m`}
            </span>
            <span className="text-[11px] font-semibold text-text-muted">Target: 30m</span>
          </div>
          <p className="text-[11px] text-text-muted mt-1.5 font-medium">Ticket creation to first reply</p>
        </Card>

        {/* Satisfaction Rating */}
        <Card className="relative overflow-hidden rounded-3xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-text-secondary">Satisfaction Score</span>
            <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-text-primary tracking-tight">
              {loading ? '-' : stats.rating}
            </span>
            <span className="text-xs text-amber-500 font-bold">/ 5.0</span>
          </div>
          <p className="text-[11px] text-text-muted mt-1.5 font-medium">Customer satisfaction reviews</p>
        </Card>
      </div>

      {/* Main Grid: Chart + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ticket Volume Area Chart */}
        <Card className="lg:col-span-2 rounded-3xl">
          <CardHeader>
            <div>
              <CardTitle>Ticket Volume Telemetry</CardTitle>
              <CardDescription>Created vs Resolved tickets over time</CardDescription>
            </div>
            <div className="flex items-center gap-1 bg-surface-secondary p-1 rounded-full border border-border">
              {['24h', '7d', '30d', '90d'].map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1 text-[11px] font-bold rounded-full transition-all uppercase ${
                    period === p
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-text-muted hover:text-text-primary'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </CardHeader>

          <div className="h-72 w-full pt-2">
            {loading ? (
              <Skeleton className="h-full w-full rounded-2xl" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data?.timeSeries || []}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="createdGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1A73E8" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#1A73E8" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="resolvedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#34A853" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#34A853" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? '#2A2D37' : '#E2E7EE'}
                    opacity={0.7}
                  />
                  <XAxis dataKey="time" stroke="#80868B" fontSize={11} tickLine={false} />
                  <YAxis stroke="#80868B" fontSize={11} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#17191E' : '#FFFFFF',
                      borderColor: isDark ? '#2A2D37' : '#E2E7EE',
                      borderRadius: '16px',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    }}
                    itemStyle={{ color: isDark ? '#F1F3F4' : '#1F1F1F' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Created"
                    stroke="#1A73E8"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#createdGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    name="Resolved"
                    stroke="#34A853"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#resolvedGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Category Breakdown Donut Chart */}
        <Card className="rounded-3xl">
          <CardHeader>
            <div>
              <CardTitle>Department Distribution</CardTitle>
              <CardDescription>Breakdown by category</CardDescription>
            </div>
          </CardHeader>

          <div className="h-52 w-full flex items-center justify-center">
            {loading ? (
              <Skeleton className="h-44 w-44 rounded-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data?.categoryBreakdown || []}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {(data?.categoryBreakdown || []).map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={GOOGLE_CHART_COLORS[index % GOOGLE_CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#17191E' : '#FFFFFF',
                      borderColor: isDark ? '#2A2D37' : '#E2E7EE',
                      borderRadius: '16px',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="mt-2 space-y-2 border-t border-border/80 pt-3">
            {(data?.categoryBreakdown || []).map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{
                      backgroundColor: GOOGLE_CHART_COLORS[idx % GOOGLE_CHART_COLORS.length],
                    }}
                  />
                  <span className="text-text-secondary font-medium">{item.name}</span>
                </div>
                <span className="font-bold text-text-primary">{item.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Bottom Grid: Recent Tickets + Live Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Tickets Table */}
        <Card className="lg:col-span-2 rounded-3xl p-0 overflow-hidden">
          <div className="p-5 border-b border-border/80 flex items-center justify-between">
            <div>
              <CardTitle>Recent Support Inquiries</CardTitle>
              <CardDescription>Latest opened community tickets</CardDescription>
            </div>
            <Button
              variant="tonal"
              size="sm"
              onClick={() => router.push(`/guild/${guildId}/tickets`)}
            >
              View All
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-secondary/50 text-text-muted">
                  <th className="py-3.5 px-4 font-semibold">Ticket</th>
                  <th className="py-3.5 px-4 font-semibold">Creator</th>
                  <th className="py-3.5 px-4 font-semibold">Department</th>
                  <th className="py-3.5 px-4 font-semibold">Priority</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {loading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={6} className="py-3 px-4">
                        <Skeleton className="h-7 w-full rounded-xl" />
                      </td>
                    </tr>
                  ))
                ) : recentTickets.length > 0 ? (
                  recentTickets.map((t) => (
                    <tr
                      key={t._id}
                      onClick={() => router.push(`/guild/${guildId}/tickets?select=${t.ticketId}`)}
                      className="hover:bg-surface-hover/60 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4 font-bold text-text-primary">{t.ticketId}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          {t.user?.avatar ? (
                            <img src={t.user.avatar} alt="" className="w-5 h-5 rounded-full" />
                          ) : (
                            <div className="w-5 h-5 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[10px] font-bold">
                              {t.user?.username?.charAt(0) || 'U'}
                            </div>
                          )}
                          <span className="text-text-secondary font-medium">{t.user?.username}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-text-secondary font-medium">{t.optionId}</td>
                      <td className="py-3.5 px-4">
                        <Badge variant={t.priority}>{t.priority}</Badge>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant={t.status}>{t.status}</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right text-text-muted font-medium">
                        {new Date(t.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-text-muted">
                      No tickets opened yet. Create your first panel to get started!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Live Activity Feed */}
        <Card className="rounded-3xl">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-google-blue" />
              <CardTitle>Live Activity</CardTitle>
            </div>
            <span className="text-[10px] text-google-green font-bold px-2 py-0.5 bg-google-green/10 rounded-full border border-google-green/20">
              Live Synchronized
            </span>
          </CardHeader>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {data?.recentActivity?.length > 0 ? (
              data.recentActivity.map((act, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 text-xs p-3 rounded-2xl bg-surface-secondary/50 border border-border"
                >
                  <div className="w-2 h-2 rounded-full bg-google-blue mt-1.5 shrink-0" />
                  <div className="flex-1">
                    <p className="text-text-primary font-medium">{act.details}</p>
                    <span className="text-[10px] text-text-muted">
                      {new Date(act.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-12 text-center text-xs text-text-muted">
                No recent activity recorded yet.
              </div>
            )}
          </div>

          {/* System Health */}
          <div className="mt-4 pt-4 border-t border-border space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-text-secondary flex items-center gap-1.5 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-google-green" />
                Discord Bot Status
              </span>
              <span className="text-google-green font-bold">
                {botStatus?.status || 'ONLINE'} ({botStatus?.ping || 32}ms)
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-text-secondary font-medium">Connected Guilds</span>
              <span className="text-text-primary font-bold">{botStatus?.guildCount || 1} Server(s)</span>
            </div>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
