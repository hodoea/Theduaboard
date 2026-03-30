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
    uploadPhoto,
    getAIStarter,
  };
}

export { useGetTavle };
