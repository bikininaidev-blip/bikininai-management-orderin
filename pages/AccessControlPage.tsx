import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { AccessRole, ScopeLevel, Employee } from '../types';
import { AVAILABLE_PERMISSIONS } from '../constants';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';

const ENABLE_CREATE_ROLE = false;
const PERM_CREATE_ROLE = 'ACCESS_ROLE_CREATE';

const ScopeBadge = ({ scope }: { scope: ScopeLevel }) => {
  const base = 'inline-flex items-center rounded-md px-2 py-1 text-[11px] font-semibold uppercase';
  if (scope === 'company') return <span className={`${base} bg-purple-50 text-purple-700 border border-purple-100`}>Global (Company)</span>;
  if (scope === 'brand') return <span className={`${base} bg-blue-50 text-blue-700 border border-blue-100`}>Brand</span>;
  return <span className={`${base} bg-green-50 text-green-700 border border-green-100`}>Outlet</span>;
};

const PermissionPills = ({ permissions }: { permissions: string[] }) => {
  const shown = (permissions || []).slice(0, 3);
  const rest = (permissions || []).length - shown.length;

  return (
    <div className="flex flex-wrap gap-1 max-w-[520px]">
      {shown.map((p) => (
        <span
          key={p}
          className="text-[10px] bg-gray-50 border border-gray-200 text-gray-600 px-2 py-0.5 rounded-md"
          title={p}
        >
          {AVAILABLE_PERMISSIONS.find((ap) => ap.code === p)?.label || p}
        </span>
      ))}
      {rest > 0 && (
        <span className="text-[10px] bg-gray-50 border border-gray-200 text-gray-500 px-2 py-0.5 rounded-md">
          +{rest} more
        </span>
      )}
    </div>
  );
};

const EmptyState = ({
  title,
  subtitle,
  showAction,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle: string;
  showAction: boolean;
  actionLabel: string;
  onAction: () => void;
}) => {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm">
      <div className="p-8 md:p-10">
        <div className="border border-dashed border-gray-200 rounded-2xl min-h-[520px] flex items-center justify-center">
          <div className="text-center max-w-md px-6">
            <div className="mx-auto w-12 h-12 rounded-full bg-gray-50 border border-gray-200 flex items-center justify-center">
              <span className="text-xl">🚧</span>
            </div>
            <h2 className="mt-5 text-xl font-bold text-gray-900">{title}</h2>
            <p className="mt-2 text-sm text-gray-500">{subtitle}</p>

            {showAction && (
              <div className="mt-6 flex items-center justify-center gap-3">
                <Button onClick={onAction}>{actionLabel}</Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const AccessControlPage = () => {
  const navigate = useNavigate();
  const { activeBusiness, user } = useAuth() as any;

  const { data: roles, remove: removeRole } = useResource<AccessRole>('accessRoles');
  const { data: employees } = useResource<Employee>('employees');

  const usageMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of employees || []) {
      const rid = (e as any)?.roleId;
      if (!rid) continue;
      map[rid] = (map[rid] || 0) + 1;
    }
    return map;
  }, [employees]);

  const canCreateRole = useMemo(() => {
    if (!ENABLE_CREATE_ROLE) return false;

    const permsRaw = (user as any)?.permissions;
    const perms =
      Array.isArray(permsRaw) ? permsRaw :
      typeof permsRaw === 'string' ? permsRaw.split(',').map((s) => s.trim()).filter(Boolean) :
      [];

    return perms.includes(PERM_CREATE_ROLE);
  }, [user]);

  const handleEdit = (role: AccessRole) => navigate(`/app/access/${role.id}`);
  const handleCreate = () => navigate('/app/access/new');

  const handleDelete = async (id: string) => {
    if (confirm('Hapus role ini? User yang menggunakan role ini akan kehilangan akses.')) {
      await removeRole(id);
    }
  };

  const hasRoles = (roles || []).length > 0;

  return (
    <div className="space-y-5">
      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Akses & Role</h1>
          <p className="text-sm text-gray-500 mt-1">
            Atur peran pengguna dan batasan akses data untuk{' '}
            <span className="font-semibold text-gray-700">{activeBusiness?.name || '-'}</span>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canCreateRole && <Button onClick={handleCreate}>+ Buat Role Baru</Button>}
        </div>
      </header>

      {!hasRoles ? (
        <EmptyState
          title="Akses & Role"
          subtitle="This module is part of the Orders update."
          showAction={canCreateRole}
          actionLabel="+ Buat Role Baru"
          onAction={handleCreate}
        />
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="text-sm font-semibold text-gray-800">Daftar Role</div>
            <div className="text-xs text-gray-500">{(roles || []).length} role</div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                    Nama Role
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                    Scope (Horizontal)
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                    Izin (Vertikal)
                  </th>
                  <th className="px-6 py-3 text-center text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                    User Aktif
                  </th>
                  <th className="px-6 py-3 text-right text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                    Aksi
                  </th>
                </tr>
              </thead>

              <tbody className="bg-white divide-y divide-gray-100">
                {(roles || []).map((role) => (
                  <tr key={role.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-6 py-4">
                      <div className="text-sm font-bold text-gray-900">{role.name}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{role.description}</div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <ScopeBadge scope={role.scopeLevel} />
                    </td>

                    <td className="px-6 py-4">
                      <PermissionPills permissions={role.permissions || []} />
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-600 font-semibold">
                      {usageMap[role.id] || 0}
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleEdit(role)}
                        className="text-indigo-600 hover:text-indigo-900 mr-3"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(role.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
            <div className="text-xs text-gray-500">Terakhir diperbarui: —</div>
            <div className="flex items-center gap-2">
              <button className="text-xs text-gray-500 hover:text-gray-700" onClick={() => navigate('/app/access')}>
                Refresh
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
