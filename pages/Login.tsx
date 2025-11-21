
import React, { useEffect, useState } from 'react';
import { Store } from '../services/store';
import { User } from '../types';
import { Shield } from 'lucide-react';

interface Props {
  onLogin: (user: User) => void;
}

export const Login: React.FC<Props> = ({ onLogin }) => {
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    const loadUsers = async () => {
       const data = await Store.getUsers();
       setUsers(data);
    }
    loadUsers();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border-t-4 border-mp-blue">
        <div className="flex flex-col items-center mb-8">
            <div className="bg-mp-blue p-3 rounded-full mb-4">
                <Shield className="w-10 h-10 text-mp-gold" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 text-center">DICRI</h1>
            <p className="text-gray-500 text-center text-sm">Dirección de Investigación Criminalística</p>
            <p className="text-xs text-blue-600 mt-2 font-semibold uppercase tracking-widest">Acceso al Sistema</p>
        </div>

        <div className="space-y-4">
            <p className="text-sm text-gray-600 text-center mb-4">Seleccione un rol para la demostración:</p>
            
            {users.map(user => (
                <button
                    key={user.id}
                    onClick={() => onLogin(user)}
                    className="w-full p-4 border border-gray-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 hover:shadow-md transition-all group text-left"
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-bold text-gray-800 group-hover:text-blue-700">{user.name}</p>
                            <p className="text-xs text-gray-500">{user.role}</p>
                        </div>
                        <span className="text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity">
                            →
                        </span>
                    </div>
                </button>
            ))}
        </div>

        <div className="mt-8 text-center">
            <p className="text-xs text-gray-400">Ministerio Público de Guatemala &copy; 2025</p>
            <p className="text-xs text-gray-300 mt-1">Prueba Técnica Frontend</p>
        </div>
      </div>
    </div>
  );
};
