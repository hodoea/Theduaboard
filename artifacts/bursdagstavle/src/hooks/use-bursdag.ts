import {
  useCreateTavle,
  useGetTavle,
  useAddTile,
  useUploadBilde,
  useGetSetningsstarter,
  getGetTavleQueryKey,
  type Tile,
  type AddTileBody,
} from "@workspace/api-client-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

const LOCAL_STORAGE_KEY = "bursdagstavle_mine_tiles";

export function getMineTileIds(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addMineTileId(id: string): void {
  try {
    const existing = getMineTileIds();
    if (!existing.includes(id)) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify([...existing, id]));
    }
  } catch {
  }
}

export function removeMineTileId(id: string): void {
  try {
    const existing = getMineTileIds();
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(existing.filter((i: string) => i !== id)));
  } catch {
  }
}

async function apiFetch<T>(url: string, options: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function useBursdagstavler() {
  const queryClient = useQueryClient();

  const createBoard = useCreateTavle();
  const addTile = useAddTile({
    mutation: {
      onSuccess: (_result: Tile, variables: { slug: string; data: AddTileBody }) => {
        queryClient.invalidateQueries({
          queryKey: getGetTavleQueryKey(variables.slug),
        });
      },
    },
  });

  const updateTile = useMutation({
    mutationFn: async ({
      slug,
      tileId,
      data,
    }: {
      slug: string;
      tileId: string;
      data: { melding?: string | null; bildeUrl?: string | null; bidragsyterNavn?: string };
    }) => {
      return apiFetch<Tile>(`/api/tavler/${slug}/tiles/${encodeURIComponent(tileId)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    },
    onSuccess: (_result: Tile, variables: { slug: string; tileId: string; data: { melding?: string | null; bildeUrl?: string | null; bidragsyterNavn?: string } }) => {
      queryClient.invalidateQueries({ queryKey: getGetTavleQueryKey(variables.slug) });
    },
  });

  const deleteTile = useMutation({
    mutationFn: async ({ slug, tileId }: { slug: string; tileId: string }) => {
      return apiFetch<{ ok: boolean }>(`/api/tavler/${slug}/tiles/${encodeURIComponent(tileId)}`, {
        method: "DELETE",
      });
    },
    onSuccess: (_result: unknown, variables: { slug: string; tileId: string }) => {
      removeMineTileId(variables.tileId);
      queryClient.invalidateQueries({ queryKey: getGetTavleQueryKey(variables.slug) });
    },
  });

  const updateBanner = useMutation({
    mutationFn: async ({
      slug,
      banner_theme,
      banner_custom_url,
    }: {
      slug: string;
      banner_theme: string;
      banner_custom_url?: string | null;
    }) => {
      return apiFetch<{ ok: boolean; banner_theme: string; banner_custom_url: string | null }>(
        `/api/tavler/${slug}/banner`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ banner_theme, banner_custom_url }),
        }
      );
    },
    onSuccess: (_result: unknown, variables: { slug: string }) => {
      queryClient.invalidateQueries({ queryKey: getGetTavleQueryKey(variables.slug) });
    },
  });

  const uploadBilde = useUploadBilde();
  const getAIStarter = useGetSetningsstarter();

  const uploadPhoto = async (file: File): Promise<string | null> => {
    try {
      const result = await uploadBilde.mutateAsync({ data: { file } });
      return result.url;
    } catch {
      return null;
    }
  };

  return {
    createBoard,
    addTile,
    updateTile,
    deleteTile,
    updateBanner,
    uploadPhoto,
    getAIStarter,
  };
}

export { useGetTavle };
