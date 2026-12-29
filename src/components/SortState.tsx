"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { SortKey } from "@/lib/search/types";

interface SortStateValue {
  sort: SortKey;
  setSort: (sort: SortKey) => void;
}

const SortStateContext = createContext<SortStateValue | null>(null);

export function SortStateProvider({
  initialSort,
  children,
}: {
  initialSort: SortKey;
  children: ReactNode;
}) {
  const [sort, setSort] = useState(initialSort);
  const value = useMemo(() => ({ sort, setSort }), [sort]);

  return (
    <SortStateContext.Provider value={value}>
      {children}
    </SortStateContext.Provider>
  );
}

export function useSortState(): SortStateValue {
  const value = useContext(SortStateContext);
  if (!value) {
    throw new Error("useSortState precisa de SortStateProvider");
  }
  return value;
}

export function SortHiddenInput() {
  const { sort } = useSortState();
  if (sort === "relevance") {
    return null;
  }
  return <input type="hidden" name="sort" value={sort} />;
}
