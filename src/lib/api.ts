const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

type OrderParam = { column: string; ascending: boolean };
type FilterParam = { type: 'eq' | 'neq'; column: string; value: string };

class QueryBuilder<T> {
  private _table: string;
  private _filters: FilterParam[] = [];
  private _orders: OrderParam[] = [];
  private _limitVal: number | null = null;
  private _selectCols = '*';

  constructor(table: string) {
    this._table = table;
  }

  select(cols: string) {
    this._selectCols = cols;
    return this;
  }

  eq(column: string, value: string) {
    this._filters.push({ type: 'eq', column, value });
    return this;
  }

  neq(column: string, value: string) {
    this._filters.push({ type: 'neq', column, value });
    return this;
  }

  order(column: string, opts?: { ascending?: boolean }) {
    this._orders.push({ column, ascending: opts?.ascending !== false });
    return this;
  }

  limit(n: number) {
    this._limitVal = n;
    return this as unknown as Promise<{ data: T[] | null; error: string | null }>;
  }

  then(resolve: (val: { data: T[] | null; error: string | null }) => void, reject?: (err: unknown) => void) {
    return this._execute().then(resolve, reject);
  }

  async _execute(): Promise<{ data: T[] | null; error: string | null }> {
    const params = new URLSearchParams();
    for (const f of this._filters) {
      params.set(f.column, `${f.type}.${f.value}`);
    }
    for (const o of this._orders) {
      params.append('order', `${o.column}.${o.ascending ? 'asc' : 'desc'}`);
    }
    if (this._limitVal !== null) {
      params.set('limit', String(this._limitVal));
    }
    try {
      const url = `${BASE_URL}/api/${this._table}?${params.toString()}`;
      const res = await fetch(url);
      const json = await res.json();
      return { data: json.data as T[], error: json.error };
    } catch (err) {
      return { data: null, error: String(err) };
    }
  }
}

class TableClient<T extends { id: string }> {
  constructor(private table: string) {}

  select(cols = '*') {
    return new QueryBuilder<T>(this.table).select(cols);
  }

  async insert(rows: Partial<T>[]): Promise<{ data: T[] | null; error: string | null }> {
    try {
      const res = await fetch(`${BASE_URL}/api/${this.table}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rows),
      });
      const json = await res.json();
      return { data: json.data, error: json.error };
    } catch (err) {
      return { data: null, error: String(err) };
    }
  }

  update(data: Partial<T>) {
    return {
      eq: async (col: string, val: string): Promise<{ data: T[] | null; error: string | null }> => {
        if (col !== 'id') throw new Error('Only eq by id supported for update');
        try {
          const res = await fetch(`${BASE_URL}/api/${this.table}?id=${encodeURIComponent(val)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          });
          const json = await res.json();
          return { data: json.data, error: json.error };
        } catch (err) {
          return { data: null, error: String(err) };
        }
      },
    };
  }

  delete() {
    return {
      eq: async (col: string, val: string): Promise<{ data: null; error: string | null }> => {
        if (col !== 'id') throw new Error('Only eq by id supported for delete');
        try {
          const res = await fetch(`${BASE_URL}/api/${this.table}?id=${encodeURIComponent(val)}`, {
            method: 'DELETE',
          });
          const json = await res.json();
          return { data: null, error: json.error };
        } catch (err) {
          return { data: null, error: String(err) };
        }
      },
    };
  }
}

const tableCache: Record<string, TableClient<never>> = {};

export const api = {
  from<T extends { id: string }>(table: string): TableClient<T> {
    if (!tableCache[table]) {
      tableCache[table] = new TableClient<never>(table);
    }
    return tableCache[table] as TableClient<T>;
  },
};
