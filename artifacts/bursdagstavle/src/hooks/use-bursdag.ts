// Re-exporting and wrapping hooks to satisfy architecture requirements
// and add any localized configuration/invalidation logic if needed.
import {
  useCreateTavle,
  useGetTavle,
  useAddTile,
  useRequestUploadUrl,
  useGetSetningsstarter,
  getGetTavleQueryKey,
  type Tile,
  type AddTileBody,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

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

  const requestUploadUrl = useRequestUploadUrl();
  const getAIStarter = useGetSetningsstarter();

  const uploadPhoto = async (file: File): Promise<string | null> => {
    try {
      const { uploadURL, objectPath } = await requestUploadUrl.mutateAsync({
        data: { name: file.name, size: file.size, contentType: file.type },
      });
      await fetch(uploadURL, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });
      // objectPath is like /objects/uploads/uuid — prepend /api/storage to get serving URL
      return `/api/storage${objectPath}`;
    } catch {
      return null;
    }
  };

  return {
    createBoard,
    addTile,
    uploadPhoto,
    getAIStarter,
  };
}

// Re-export the query hook for direct component usage
export { useGetTavle };
