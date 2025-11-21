
import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Store } from '../services/store';
import { CaseStatus } from '../types';
import { FileCheck, Clock, AlertOctagon, Files } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<{
    total: number;
    approved: number;
    pending: number;
    rejected: number;
    draft: number;
    dataByStatus: any[];
  }>({ total: 0, approved: 0, pending: 0, rejected: 0, draft: 0, dataByStatus: [] });

  useEffect(() => {
    const loadStats = async () => {
      const cases = await Store.getExpedientes();
      const total = cases.length;
      const approved = cases.filter(c => c.status === CaseStatus.APPROVED).length;
      const pending = cases.filter(c => c.status === CaseStatus.PENDING_REVIEW).length;
      const rejected = cases.filter(c => c.status === CaseStatus.REJECTED).length;
      const draft = cases.filter(c => c.status === CaseStatus.DRAFT).length;

      setStats({
        total,
        approved,
        pending,
        rejected,
        draft,
        dataByStatus: [
          { name: 'Aprobados', value: approved, color: '#10B981' },
          { name: 'En Revisión', value: pending, color: '#F59E0B' },
          { name: 'Rechazados', value: rejected, color: '#EF4444' },
          { name: 'Borradores', value: draft, color: '#6B7280' },
        ]
      });
    };
    loadStats();
  }, []);

  const StatCard = ({ title, value, icon: Icon, color }: any) => (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-500 font-medium mb-1">{title}</p>
        <h3 className="text-2xl font-bold text-gray-800">{value}</h3>
      </div>
      <div className={`p-3 rounded-full ${color} bg-opacity-10`}>
        <Icon className={`w-6 h-6 ${color.replace('bg-', 'text-')}`} />
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <h2 className="text-2xl font-bold text-gray-800">Resumen Operativo DICRI</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Expedientes" value={stats.total} icon={Files} color="text-blue-600 bg-blue-600" />
        <StatCard title="Aprobados" value={stats.approved} icon={FileCheck} color="text-emerald-600 bg-emerald-600" />
        <StatCard title="Pendientes de Revisión" value={stats.pending} icon={Clock} color="text-amber-500 bg-amber-500" />
        <StatCard title="Rechazados" value={stats.rejected} icon={AlertOctagon} color="text-red-500 bg-red-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Distribución de Casos</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.dataByStatus}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats.dataByStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Estado de Procesamiento</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.dataByStatus}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip cursor={{fill: 'transparent'}} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {stats.dataByStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
