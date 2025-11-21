
import React, { useEffect, useState } from 'react';
import { ArrowLeft, Save, Plus, Trash2, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { Store } from '../services/store';
import { Expediente, Indicio, User, UserRole, CaseStatus } from '../types';

interface Props {
  expedienteId?: string; // If null, creating new
  onBack: () => void;
  currentUser: User;
}

export const ExpedienteDetail: React.FC<Props> = ({ expedienteId, onBack, currentUser }) => {
  const [formData, setFormData] = useState<Partial<Expediente>>({
    caseNumber: '',
    description: '',
    status: CaseStatus.DRAFT,
    technicianId: currentUser.id,
    technicianName: currentUser.name
  });
  const [indicios, setIndicios] = useState<Indicio[]>([]);
  const [isNew, setIsNew] = useState(true);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [loading, setLoading] = useState(false);
  
  // New Indicio Form State
  const [newIndicio, setNewIndicio] = useState<Partial<Indicio>>({
    description: '', color: '', size: '', weight: '', location: ''
  });
  const [showIndicioForm, setShowIndicioForm] = useState(false);

  useEffect(() => {
    const loadDetail = async () => {
      if (expedienteId) {
        setIsNew(false);
        const existing = await Store.getExpedienteById(expedienteId);
        if (existing) {
          setFormData(existing);
          const evidence = await Store.getIndiciosByExpediente(expedienteId);
          setIndicios(evidence);
        }
      } else {
          // Auto-generate a mock case number for convenience
          setFormData(prev => ({
              ...prev,
              caseNumber: `MP-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`
          }));
      }
    };
    loadDetail();
  }, [expedienteId]);

  const handleSaveHeader = async () => {
    if (!formData.caseNumber || !formData.description) return alert('Complete los campos obligatorios');
    
    setLoading(true);
    const toSave: Expediente = {
      id: expedienteId || `case-${Date.now()}`, // Backend should handle ID usually, but we simulate for now
      caseNumber: formData.caseNumber!,
      description: formData.description!,
      createdAt: formData.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      technicianId: formData.technicianId!,
      technicianName: formData.technicianName!,
      status: formData.status || CaseStatus.DRAFT,
      rejectionReason: formData.rejectionReason,
      indiciosCount: indicios.length
    };

    try {
      const saved = await Store.saveExpediente(toSave);
      if (isNew && saved) {
         setIsNew(false);
         setFormData(saved);
         // Force a reload or navigation usually, but here we stay
      } else {
          alert('Datos generales actualizados');
      }
    } catch (e) {
      alert('Error guardando expediente');
    } finally {
      setLoading(false);
    }
  };

  const handleAddIndicio = async () => {
    if (!formData.id) return alert('Guarde el expediente primero');
    if (!newIndicio.description || !newIndicio.location) return alert('Descripción y ubicación son obligatorios');

    const indicio: Indicio = {
      id: `ind-${Date.now()}`, // Backend handles this mostly, but TS needs it
      expedienteId: formData.id!,
      description: newIndicio.description!,
      color: newIndicio.color || 'N/A',
      size: newIndicio.size || 'N/A',
      weight: newIndicio.weight || 'N/A',
      location: newIndicio.location!,
      registeredBy: currentUser.name,
      registeredAt: new Date().toISOString()
    };

    await Store.addIndicio(indicio);
    setIndicios([...indicios, indicio]);
    setNewIndicio({ description: '', color: '', size: '', weight: '', location: '' });
    setShowIndicioForm(false);
    
    // Update local count visually
    setFormData(prev => ({...prev, indiciosCount: (prev.indiciosCount || 0) + 1}));
  };

  const handleDeleteIndicio = async (id: string) => {
      if(window.confirm('¿Eliminar este indicio?')) {
          await Store.deleteIndicio(id);
          setIndicios(indicios.filter(i => i.id !== id));
          setFormData(prev => ({...prev, indiciosCount: Math.max(0, (prev.indiciosCount || 0) - 1)}));
      }
  }

  const handleStatusChange = async (newStatus: CaseStatus, reason?: string) => {
      if (!formData.id) return;
      await Store.updateCaseStatus(formData.id, newStatus, reason);
      setFormData(prev => ({...prev, status: newStatus, rejectionReason: reason}));
      setShowRejectModal(false);
      onBack(); // Return to list after major status change
  };

  const canEdit = currentUser.role === UserRole.TECHNICIAN && (formData.status === CaseStatus.DRAFT || formData.status === CaseStatus.REJECTED);
  const isCoordinator = currentUser.role === UserRole.COORDINATOR;
  const isReviewing = isCoordinator && formData.status === CaseStatus.PENDING_REVIEW;

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="flex items-center text-gray-600 hover:text-gray-900 transition">
          <ArrowLeft size={20} className="mr-2" />
          Volver a la lista
        </button>
        
        <div className="flex items-center gap-3">
           {canEdit && (
             <>
                <button 
                  onClick={handleSaveHeader} 
                  disabled={loading}
                  className="flex items-center px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
                >
                    <Save size={18} className="mr-2" />
                    {loading ? 'Guardando...' : 'Guardar Borrador'}
                </button>
                {indicios.length > 0 && (
                    <button 
                        onClick={() => handleStatusChange(CaseStatus.PENDING_REVIEW)} 
                        className="flex items-center px-4 py-2 bg-mp-blue text-white rounded-lg hover:bg-blue-800 transition shadow-sm"
                    >
                        Enviar a Revisión
                    </button>
                )}
             </>
           )}
           {isReviewing && (
               <>
                <button 
                    onClick={() => setShowRejectModal(true)}
                    className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition shadow-sm"
                >
                    <XCircle size={18} className="mr-2" />
                    Rechazar
                </button>
                <button 
                    onClick={() => handleStatusChange(CaseStatus.APPROVED)}
                    className="flex items-center px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition shadow-sm"
                >
                    <CheckCircle size={18} className="mr-2" />
                    Aprobar
                </button>
               </>
           )}
        </div>
      </div>

      {/* Rejection Alert */}
      {formData.status === CaseStatus.REJECTED && formData.rejectionReason && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
              <AlertTriangle className="text-red-600 shrink-0 mt-1" />
              <div>
                  <h4 className="font-bold text-red-800">Expediente Rechazado</h4>
                  <p className="text-red-700 mt-1">{formData.rejectionReason}</p>
              </div>
          </div>
      )}

      {/* Main Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Case Info */}
        <div className="lg:col-span-1 space-y-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h3 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">Datos del Expediente</h3>
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Número de Caso</label>
                        <input 
                            type="text" 
                            disabled={!canEdit}
                            value={formData.caseNumber}
                            onChange={e => setFormData({...formData, caseNumber: e.target.value})}
                            className="w-full p-2 border rounded-lg disabled:bg-gray-100"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Descripción del Hecho</label>
                        <textarea 
                            disabled={!canEdit}
                            value={formData.description}
                            onChange={e => setFormData({...formData, description: e.target.value})}
                            rows={4}
                            className="w-full p-2 border rounded-lg disabled:bg-gray-100"
                        />
                    </div>
                    <div className="pt-2">
                        <p className="text-xs text-gray-500">Registrado por:</p>
                        <p className="font-medium text-gray-800">{formData.technicianName}</p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-500">Estado Actual:</p>
                        <span className="inline-block mt-1 px-2 py-1 rounded text-xs font-bold bg-gray-100 text-gray-800 border border-gray-300">
                            {formData.status}
                        </span>
                    </div>
                </div>
            </div>
        </div>

        {/* Indicios List */}
        <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 min-h-[500px]">
                <div className="flex items-center justify-between mb-6 border-b pb-2">
                    <h3 className="text-lg font-bold text-gray-800">Registro de Indicios</h3>
                    {canEdit && !showIndicioForm && formData.id && (
                        <button 
                            onClick={() => setShowIndicioForm(true)}
                            className="flex items-center text-sm bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition"
                        >
                            <Plus size={16} className="mr-1" /> Agregar Indicio
                        </button>
                    )}
                </div>

                {/* Add Indicio Form */}
                {showIndicioForm && (
                    <div className="mb-6 bg-gray-50 p-4 rounded-lg border border-gray-200 animate-fade-in">
                        <h4 className="font-semibold text-gray-700 mb-3">Nuevo Indicio</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div className="md:col-span-2">
                                <label className="text-xs font-bold text-gray-500">Descripción del objeto</label>
                                <input 
                                    type="text" 
                                    className="w-full p-2 border rounded bg-white"
                                    value={newIndicio.description}
                                    onChange={e => setNewIndicio({...newIndicio, description: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-gray-500">Color</label>
                                <input 
                                    type="text" 
                                    className="w-full p-2 border rounded bg-white"
                                    value={newIndicio.color}
                                    onChange={e => setNewIndicio({...newIndicio, color: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-gray-500">Tamaño</label>
                                <input 
                                    type="text" 
                                    className="w-full p-2 border rounded bg-white"
                                    value={newIndicio.size}
                                    onChange={e => setNewIndicio({...newIndicio, size: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-gray-500">Peso</label>
                                <input 
                                    type="text" 
                                    className="w-full p-2 border rounded bg-white"
                                    value={newIndicio.weight}
                                    onChange={e => setNewIndicio({...newIndicio, weight: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-gray-500">Ubicación en escena</label>
                                <input 
                                    type="text" 
                                    className="w-full p-2 border rounded bg-white"
                                    value={newIndicio.location}
                                    onChange={e => setNewIndicio({...newIndicio, location: e.target.value})}
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setShowIndicioForm(false)} className="px-3 py-1.5 text-gray-600 text-sm">Cancelar</button>
                            <button onClick={handleAddIndicio} className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700">Guardar Indicio</button>
                        </div>
                    </div>
                )}

                {/* List */}
                <div className="space-y-3">
                    {indicios.length === 0 ? (
                        <div className="text-center py-10 text-gray-400 italic">
                            No hay indicios registrados en este expediente.
                            {!formData.id && <p className="text-xs mt-2">Guarde el expediente para comenzar a agregar evidencia.</p>}
                        </div>
                    ) : (
                        indicios.map((item, idx) => (
                            <div key={item.id} className="flex items-start p-4 bg-white border border-gray-100 rounded-lg shadow-sm hover:shadow-md transition">
                                <div className="bg-gray-100 text-gray-600 font-bold w-8 h-8 flex items-center justify-center rounded-full mr-4 shrink-0">
                                    {idx + 1}
                                </div>
                                <div className="flex-1">
                                    <h4 className="font-bold text-gray-800">{item.description}</h4>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 text-xs text-gray-600">
                                        <div><span className="font-semibold">Color:</span> {item.color}</div>
                                        <div><span className="font-semibold">Tamaño:</span> {item.size}</div>
                                        <div><span className="font-semibold">Peso:</span> {item.weight}</div>
                                        <div><span className="font-semibold">Ubicación:</span> {item.location}</div>
                                    </div>
                                </div>
                                {canEdit && (
                                    <button 
                                        onClick={() => handleDeleteIndicio(item.id)}
                                        className="ml-2 text-gray-400 hover:text-red-500 p-1"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
      </div>

      {/* Rejection Modal */}
      {showRejectModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
              <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
                  <h3 className="text-lg font-bold text-gray-800 mb-2">Rechazar Expediente</h3>
                  <p className="text-sm text-gray-600 mb-4">Por favor ingrese la justificación del rechazo para que el técnico pueda corregirlo.</p>
                  <textarea 
                    className="w-full border rounded-lg p-3 mb-4 focus:ring-2 focus:ring-red-500 outline-none"
                    rows={4}
                    placeholder="Razón del rechazo..."
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                  />
                  <div className="flex justify-end gap-3">
                      <button 
                        onClick={() => setShowRejectModal(false)}
                        className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                      >
                          Cancelar
                      </button>
                      <button 
                        onClick={() => handleStatusChange(CaseStatus.REJECTED, rejectReason)}
                        disabled={!rejectReason.trim()}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                          Confirmar Rechazo
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};
