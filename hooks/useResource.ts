// src/hooks/useResource.ts
import { useState, useEffect, useCallback, useMemo } from 'react';
import { api, IDataClient } from '../services/api';
import { useAuth } from '../context/AuthContext';

type ApiResourceNames = keyof typeof api;

const stableStringify = (obj: any) => {
  try {
    if (!obj) return '';
    const keys = Object.keys(obj).sort();
    const normalized: Record<string, any> = {};
    for (const k of keys) normalized[k] = obj[k];
    return JSON.stringify(normalized);
  } catch {
    return JSON.stringify(obj ?? {});
  }
};

export function useResource<T extends { id: string }>(
  resourceName: ApiResourceNames,
  initialFilters: Record<string, any> = {},
  options: { autoFetch?: boolean; businessScoped?: boolean } = { autoFetch: true, businessScoped: true }
) {
  const { activeBusiness } = useAuth();
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<any>(null);

  const resource = api[resourceName] as unknown as IDataClient<T>;

  const filtersKey = useMemo(() => stableStringify(initialFilters), [initialFilters]);
  const scopedBusinessId = activeBusiness?.id;

  const buildParams = useCallback(() => {
    if (options.businessScoped === false) return { ...(initialFilters || {}) };
    if (!scopedBusinessId) return null;
    return { businessId: scopedBusinessId, ...(initialFilters || {}) };
  }, [filtersKey, options.businessScoped, scopedBusinessId]);

  const fetch = useCallback(async () => {
    // if business scoped but business not selected -> don't fetch
    if (options.businessScoped !== false && !scopedBusinessId) return;

    setLoading(true);
    setError(null);

    try {
      const params = buildParams();
      if (!params) return;

      const response = await resource.list(params);
      setData((response.data ?? []) as T[]);
      setMeta(response.meta);
    } catch (err: any) {
      setError(err?.message || 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }, [resourceName, buildParams, options.businessScoped, scopedBusinessId]);

  useEffect(() => {
    if (!options.autoFetch) return;

    if (options.businessScoped === false) {
      fetch();
      return;
    }

    if (scopedBusinessId) fetch();
  }, [fetch, options.autoFetch, options.businessScoped, scopedBusinessId]);

  const create = async (payload: Partial<T>) => {
    // if business scoped but business not selected -> block
    if (options.businessScoped !== false && !scopedBusinessId) return;

    try {
      const finalPayload =
        options.businessScoped === false ? payload : ({ ...payload, businessId: scopedBusinessId } as any);

      const response = await resource.create(finalPayload);
      const newItem = response.data as any;

      if (newItem) setData((prev) => [newItem, ...prev]);
      return newItem as T;
    } catch (err: any) {
      alert(`Gagal menambah data: ${err?.message || 'Unknown error'}`);
      throw err;
    }
  };

  const update = async (id: string, payload: Partial<T>) => {
    try {
      const response = await resource.update(id, payload);
      const updatedItem = response.data as any;
      setData((prev) => prev.map((item) => (item.id === id ? { ...item, ...(updatedItem ?? {}) } : item)));
      return updatedItem as T;
    } catch (err: any) {
      alert(`Gagal update data: ${err?.message || 'Unknown error'}`);
      throw err;
    }
  };

  const remove = async (id: string) => {
    try {
      await resource.delete(id);
      setData((prev) => prev.filter((item) => item.id !== id));
    } catch (err: any) {
      alert(`Gagal menghapus data: ${err?.message || 'Unknown error'}`);
      throw err;
    }
  };

  const deleteMany = async (ids: string[]) => {
    try {
      await resource.deleteMany(ids);
      setData((prev) => prev.filter((item) => !ids.includes(item.id)));
    } catch (err: any) {
      alert(`Gagal menghapus data: ${err?.message || 'Unknown error'}`);
      throw err;
    }
  };

  return {
    data,
    loading,
    error,
    meta,
    refresh: fetch,
    create,
    update,
    remove,
    deleteMany,
    setData
  };
}
