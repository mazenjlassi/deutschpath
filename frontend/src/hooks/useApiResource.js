import { useCallback, useEffect, useState } from 'react';

export default function useApiResource(fetcher) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [reloadIndex, setReloadIndex] = useState(0);

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: null }));

    Promise.resolve()
      .then(fetcher)
      .then((data) => {
        if (active) setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (active) setState({ data: null, loading: false, error });
      });

    return () => {
      active = false;
    };
  }, [fetcher, reloadIndex]);

  const reload = useCallback(() => setReloadIndex((index) => index + 1), []);

  const setData = useCallback((updater) => {
    setState((current) => ({
      ...current,
      data: typeof updater === 'function' ? updater(current.data) : updater,
    }));
  }, []);

  return { ...state, reload, setData };
}
