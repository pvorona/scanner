import { useEffect, useRef } from 'react';

export function useStateRef<T>(initialValue: T) {
  const ref = useRef(initialValue);

  useEffect(() => {
    ref.current = initialValue;
  }, [initialValue]);

  return ref;
}
