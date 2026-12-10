import { useEffect, useState } from 'react';

type ApiDataState<T> = {
  data: T | undefined;
  loading: boolean;
  error: string | undefined;
};

export function useApiData<T>(loadData: () => Promise<T>): ApiDataState<T> {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    loadData()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'The request failed.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadData]);

  return { data, loading, error };
}
