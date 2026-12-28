import { useCallback, useEffect, useState } from "react";
import { dati } from "@/lib/dati";

/**
 * Legge una collezione di record filtrata lato server.
 * `reload()` viene chiamato dopo ogni salvataggio per aggiornare la lista.
 */
export function useCollection(entityName, query = {}, options = {}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const sort = options.sort || "-created_date";
  const queryKey = JSON.stringify(query);

  const fetchItems = useCallback(() => {
    return dati[entityName]
      .filter(JSON.parse(queryKey), { sort, limit: 300 })
      .then((result) => result.items || []);
  }, [entityName, queryKey, sort]);

  const reload = useCallback(async () => {
    const next = await fetchItems();
    setItems(next);
  }, [fetchItems]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchItems()
      .then((next) => {
        if (alive) setItems(next);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [fetchItems]);

  return { items, loading, reload };
}