// Re-exporting and wrapping hooks to satisfy architecture requirements
// and add any localized configuration/invalidation logic if needed.
import {
  useCreateTavle,
  useGetTavle,
  useAddTile,
  useUploadBilde,
  useGetSetningsstarter,
  getGetTavleQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

export function useBursdagstavler() {
  const queryClient = useQueryClient();

  const createBoard = useCreateTavle();
  const addTile = useAddTile({
    mutation: {
      onSuccess: (_, variables) => {
        // Invalidate the specific board query when a tile is added
        queryClient.invalidateQueries({
          queryKey: getGetTavleQueryKey(variables.slug),
        });
      },
    },
  });

  const uploadPhoto = useUploadBilde();
  const getAIStarter = useGetSetningsstarter();

  return {
    createBoard,
    addTile,
    uploadPhoto,
    getAIStarter,
  };
}

// Re-export the query hook for direct component usage
export { useGetTavle };
