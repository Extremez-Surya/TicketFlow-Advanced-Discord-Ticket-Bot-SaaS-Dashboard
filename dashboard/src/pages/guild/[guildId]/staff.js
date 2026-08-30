import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Users, Star, Clock, CheckCircle2, Ticket, Award, Shield, ArrowUpRight } from 'lucide-react';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardDescription } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Skeleton } from '../../../components/ui/Skeleton';
import api from '../../../lib/api';

export default function StaffPage() {
  const router = useRouter();
  const { guildId } = router.query;
  const [loading, setLoading] = useState(true);
  const [staff, setStaff] = useState([]);

  useEffect(() => {
    async function loadStaff() {
      if (!guildId) return;
      try {
        const res = await api.get(`/staff/guild/${guildId}`);
        setStaff(res.data.staff || []);
      } catch (err) {
        console.error('Failed to load staff:', err);
      } finally {
        setLoading(false);
      }
    }
    loadStaff();
  }, [guildId]);

  return (
    <DashboardLayout>
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary">Support Staff & Team</h1>
        <p className="text-xs text-text-secondary mt-1">
          Monitor staff performance, claimed tickets, resolution rate, and customer feedback ratings.
        </p>
      </div>

      {/* Staff Roster Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-2xl" />
          ))
        ) : staff.length > 0 ? (
          staff.map((member) => (
            <Card key={member.id} className="p-5 space-y-4 hover:border-primary/50 transition-all">
              <div className="flex items-center gap-3">
                {member.avatar ? (
                  <img src={member.avatar} alt="" className="w-12 h-12 rounded-2xl object-cover border border-border" />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-primary/20 text-primary flex items-center justify-center font-bold text-base border border-primary/30">
                    {member.username.charAt(0)}
                  </div>
                )}
                <div>
                  <h3 className="font-bold text-sm text-text-primary">{member.global_name || member.username}</h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[11px] text-text-muted">@{member.username}</span>
                    {member.roles?.map((r) => (
                      <span
                        key={r.id}
                        className="text-[9px] font-bold px-1.5 py-0.2 rounded"
                        style={{ backgroundColor: `${r.color}20`, color: r.color }}
                      >
                        {r.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-3 gap-2 p-3 bg-surface-secondary/70 rounded-xl border border-border text-center">
                <div>
                  <span className="text-[10px] text-text-muted block">Open</span>
                  <span className="text-sm font-bold text-text-primary mt-0.5 block">{member.openTickets}</span>
                </div>
                <div>
                  <span className="text-[10px] text-text-muted block">Resolved</span>
                  <span className="text-sm font-bold text-emerald-400 mt-0.5 block">{member.resolvedTickets}</span>
                </div>
                <div>
                  <span className="text-[10px] text-text-muted block">Avg Reply</span>
                  <span className="text-sm font-bold text-amber-400 mt-0.5 block">{member.avgResponseMinutes}m</span>
                </div>
              </div>

              {/* Rating Footer */}
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-text-muted flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
                  Satisfaction Rating
                </span>
                <span className="font-bold text-text-primary">
                  {member.rating} / 5.0 <span className="text-[10px] text-text-muted">({member.ratingCount} reviews)</span>
                </span>
              </div>
            </Card>
          ))
        ) : (
          <div className="col-span-full py-16 text-center text-xs text-text-muted bg-surface/50 border border-border rounded-2xl">
            No active staff activity recorded yet. Staff roles configured in Server Settings will appear here once tickets are handled.
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
