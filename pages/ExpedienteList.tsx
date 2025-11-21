
import React, { useEffect, useState } from 'react';
import { Plus, Search, Filter, Eye, FileEdit } from 'lucide-react';
import { Store } from '../services/store';
import { Expediente, UserRole, User, CaseStatus } from '../types';

interface Props {
  onSelect: (id: string) => void;
  onCreate: () => void;
  currentUser: User;
}

export const ExpedienteList: React.FC<Props> = ({ onSelect, onCreate, currentUser }) => {
  const [cases, setCases] = useState<Expediente[]>([]);
  const [filter, setFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const data = await Store.getExpedientes();
    setCases(data.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()));
  };

  const filteredCases = cases.filter(c => {
    const matchesSearch = c.caseNumber.toLowerCase().includes(filter.toLowerCase()) || 
                          c.description.toLowerCase().includes(filter.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: CaseStatus) => {
    switch(status) {
      case CaseStatus.APPROVED: return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case CaseStatus.REJECTED: return 'bg-red-100 text-red-700 border-red-200';
      case CaseStatus.PENDING_REVIEW: return 'bg-amber-100 text-amber-700 border-amber-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Expedientes</h2>
          <p className="text-gray-500 text-sm mt-1">Gestión y seguimiento de casos DICRI</p>
        </div>
        {currentUser.role === UserRole.TECHNICIAN && (
          <button 
            onClick={onCreate}
            className="flex items-center bg-mp-blue text-white px-4 py-2 rounded-lg hover:bg-blue-800 transition shadow-sm"
          >
            <Plus size={18} className="mr-2" />
            Nuevo Expediente
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="Buscar por número de caso o descripción..." 
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 min-w-[200px]">
           <Filter size={18} className="text-gray-500" />
           <select 
            className="w-full p-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-none"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
           >
             <option value="ALL">Todos los Estados</option>
             <option value={CaseStatus.DRAFT}>{CaseStatus.DRAFT}</option>
             <option value={CaseStatus.PENDING_REVIEW}>{CaseStatus.PENDING_REVIEW}</option>
             <option value={CaseStatus.APPROVED}>{CaseStatus.APPROVED}</option>
             <option value={CaseStatus.REJECTED}>{CaseStatus.REJECTED}</option>
           </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 text-sm uppercase tracking-wider">
                <th className="p-4 font-semibold">No. Caso</th>
                <th className="p-4 font-semibold">Descripción</th>
                <th className="p-4 font-semibold">Técnico</th>
                <th className="p-4 font-semibold">Indicios</th>
                <th className="p-4 font-semibold">Estado</th>
                <th className="p-4 font-semibold">Fecha Act.</th>
                <th className="p-4 font-semibold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredCases.length > 0 ? filteredCases.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                  <td className="p-4 font-medium text-gray-900">{c.caseNumber}</td>
                  <td className="p-4 text-gray-600 max-w-xs truncate" title={c.description}>{c.description}</td>
                  <td className="p-4 text-gray-600 text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600">
                        {c.technicianName.charAt(0)}
                      </div>
                      {c.technicianName}
                    </div>
                  </td>
                  <td className="p-4 text-gray-600 text-center">{c.indiciosCount}</td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(c.status)}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-gray-500">{new Date(c.updatedAt).toLocaleDateString()}</td>
                  <td className="p-4 text-right">
                    <button 
                      onClick={() => onSelect(c.id)}
                      className="text-blue-600 hover:text-blue-800 p-2 hover:bg-blue-50 rounded-full transition"
                      title="Ver Detalles"
                    >
                      {currentUser.role === UserRole.COORDINATOR ? <Eye size={18} /> : <FileEdit size={18} />}
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-500">
                    No se encontraron expedientes con los filtros actuales.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
