import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  BarChart2,
  Download,
  Calendar,
  Ticket,
  Clock,
  Star,
  CheckCircle,
  TrendingUp,
  FileSpreadsheet
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardDescription } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { useToast } from '../../../components/ui/Toast';
import api from '../../../lib/api';

const COLORS = ['#5865F2', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

export default function AnalyticsPage() {
  const router = useRouter();
  const { guildId } = router.query;
  const { success, error } = useToast();

  const [period, setPeriod] = useState('30d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!guildId) return;
      try {
        const res = await api.get(`/analytics/guild/${guildId}?period=${period}`);
        setData(res.data);
      } catch (err) {
        console.error('Failed to load analytics:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [guildId, period]);

  const handleExport = (format) => {
    window.open(
      `http://localhost:4000/api/analytics/guild/${guildId}/export?format=${format}`,
      '_blank'
    );
    success(`Downloading ${format.toUpperCase()} export report...`);
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">Analytics & Intelligence</h1>
          <p className="text-xs text-text-secondary mt-1">
            Deep dive into customer satisfaction, ticket resolution velocity, and operational trends.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleExport('csv')}
            icon={FileSpreadsheet}
          >
            Export CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleExport('json')}
            icon={Download}
          >
            Export JSON
          </Button>
        </div>
      </div>

      {/* Date Filter Bar */}
      <Card className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-text-muted" />
          <span className="text-xs font-semibold text-text-secondary">Reporting Time Period:</span>
        </div>

        <div className="flex items-center gap-1 bg-surface-secondary p-1 rounded-lg border border-border">
          {['24h', '7d', '30d', '90d'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-all uppercase ${
                period === p ? 'bg-primary text-white shadow-sm' : 'text-text-muted hover:text-text-primary'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </Card>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ticket Volume Trends */}
        <Card className="p-6">
          <CardHeader>
            <CardTitle>Ticket Resolution Rate</CardTitle>
            <CardDescription>Created vs Closed tickets in this period</CardDescription>
          </CardHeader>
          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.timeSeries || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#243044" opacity={0.5} />
                <XAxis dataKey="time" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#243044', borderRadius: '12px', fontSize: '12px' }}
                />
                <Bar dataKey="created" name="Tickets Created" fill="#5865F2" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Tickets Resolved" fill="#22C55E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Category Breakdown */}
        <Card className="p-6">
          <CardHeader>
            <CardTitle>Category Distribution</CardTitle>
            <CardDescription>Breakdown by support department</CardDescription>
          </CardHeader>
          <div className="h-72 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.categoryBreakdown || []}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {(data?.categoryBreakdown || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#243044', borderRadius: '12px', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
